// Mirror camera, budget and light patterns of the still waters.
import fs from 'node:fs'
import {easeSun} from './cascade.js'
import * as T from 'three'
import assert from 'node:assert/strict'
import {mirrorCamera,outlineOnScreen,intervalFor,registerWater,unseen} from './water-mirror.js'
import {pond,shore,edgeField,LEVEL} from './nature-pond.js'
const close=(a,b,e,m)=>assert(Math.abs(a-b)<e,m+': '+a+' '+b)
{
 const cam=new T.PerspectiveCamera(58,16/9,.06,9000);cam.position.set(3,8.7,-590);cam.rotation.set(-.3,.4,0,'YXZ');cam.updateMatrixWorld()
 const h=7.02,rect=[-.6,-.9,.7,.1],m=mirrorCamera(new T.PerspectiveCamera(),cam,h,rect),pv=new T.Matrix4().multiplyMatrices(m.projectionMatrix,m.matrixWorldInverse),main=new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
 assert(m.matrixWorld.determinant()>.999,'a rotation, faces keep their side')
 const put=(M,x,y,z)=>{const v=new T.Vector4(x,y,z,1).applyMatrix4(M);return [v.x/v.w,v.y/v.w,v.z/v.w,v.w]}
 for(const [x,z] of [[2,-603],[-4,-600],[6,-606]]){
  const a=put(main,x,h,z),b=put(pv,x,h,z)
  // A point of the surface stays in its place, turned left to right, inside the crop.
  close(b[0],(2*-a[0]-(rect[2]+rect[0]))/(rect[2]-rect[0]),1e-3,'x');close(b[1],(2*a[1]-(rect[3]+rect[1]))/(rect[3]-rect[1]),1e-3,'y')
  close(b[2],-1,2e-2,'the surface is the near plane')
  assert(put(pv,x,h-.4,z)[2]<-1,'what lies below the water is cut off')
  const up=put(pv,x,h+3,z);assert(up[2]>-1&&up[2]<1,'what stands above it is kept')
 }
 // A thing above the water shows where the reflected ray of the main view meets it.
 const eye=cam.position,p=new T.Vector3(1,h,-604),r=p.clone().sub(eye).normalize();r.y*=-1
 const q=p.clone().addScaledVector(r,9),a=put(pv,p.x,p.y,p.z),b=put(pv,q.x,q.y,q.z)
 close(a[0],b[0],1e-3,'reflected x');close(a[1],b[1],1e-3,'reflected y')
 console.log('PASS mirror camera, cut plane and crop')
}
{
 const cam=new T.PerspectiveCamera(60,1,.1,100);cam.updateMatrixWorld()
 const M=new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse),sq=(x,y,z)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>new T.Vector3(x+a,y,z+b))
 assert(outlineOnScreen(M,sq(0,-1,-8)));assert.equal(outlineOnScreen(M,sq(0,-1,8)),null);assert.equal(outlineOnScreen(M,sq(60,-1,-8)),null)
 const under=outlineOnScreen(M,sq(0,-1,-.9));assert.equal(under[1],-1)
 assert.deepEqual([.5,2,2.2,5,40].map(c=>intervalFor(c,2.1)),[1,1,1,3,8])
 console.log('PASS outline on the screen and budget')
}
{
 const line=shore(),f=edgeField(T,line),[x0,z0,w,l]=f.box,at=(x,z)=>f.map.image.data[Math.floor((z-z0)/l*68)*96+Math.floor((x-x0)/w*96)]/255*f.span
 for(const [x,z] of line){assert(x>x0&&x<x0+w&&z>z0&&z<z0+l,'the picture covers the basin');assert(at(x,z)<.3)}
 assert(at(4,-603)>2.5,'deep in the middle')
 const scene=new T.Scene(),p=pond({T,scene,ground:()=>6.9}),[plane]=scene.userData.waterPlanes
 assert.equal(scene.userData.waterPlanes.length,1);assert.equal(plane.level,LEVEL);assert.equal(plane.mesh.name,'Bazen · voda');assert(p.root)
 registerWater(scene,plane.mesh,1,[]);assert.equal(scene.userData.waterPlanes.length,2)
 console.log('PASS depth along the rim')
}
{
 // The gathering of light in numbers: what one place gets, another one misses.
 const wave=(x,z)=>[.018*Math.sin(18*x+7*z)+.012*Math.sin(-10*x+21*z+1),.007*Math.sin(18*x+7*z)+.025*Math.sin(-10*x+21*z+1)],reach=.36
 let sum=0,n=0,top=0
 for(let i=0;i<220;i++)for(let j=0;j<220;j++){
  const q=[i*.011,j*.011];let s=wave(...q);const x=[q[0]+reach*s[0],q[1]+reach*s[1]];s=wave(...x)
  const y=[q[0]+reach*s[0],q[1]+reach*s[1]],e=.011,c=wave(...y),a=wave(y[0]+e,y[1]),b=wave(y[0],y[1]+e)
  const v=Math.min(4.6,1/Math.max(.17,Math.abs((1-reach*(a[0]-c[0])/e)*(1-reach*(b[1]-c[1])/e)-reach*reach*(a[1]-c[1])*(b[0]-c[0])/e/e)))
  sum+=v;n++;top=Math.max(top,v)
 }
 assert(sum/n>.85&&sum/n<1.25,'mean '+sum/n);assert(top>1.25,'bright lines '+top)
 console.log('PASS gathered light, mean',(sum/n).toFixed(2),'most',top.toFixed(2))
}
{
 // What the mirror leaves out, and what it must keep.
 const world=new T.Scene(),box=(size,x,name='')=>{const m=new T.Mesh(new T.BoxGeometry(size,size,size));m.position.x=x;m.name=name;return m}
 const far=new T.Group();far.add(box(.3,200),box(.4,210));const mixed=new T.Group();mixed.add(box(.3,200),box(30,200))
 const lamp=new T.Group();lamp.add(box(.2,150),new T.PointLight());const near=box(.3,5),grass=box(9,5,'Vlati')
 world.add(far,mixed,lamp,near,grass);world.updateMatrixWorld()
 const out=unseen(world,new T.Vector3())
 assert.deepEqual(new Set(out),new Set([far,mixed.children[0],lamp.children[0],grass]))
 console.log('PASS mirror leaves out only what is tiny')
}
{
 // The running clock: the sun of the shadow maps follows in small parts and arrives.
 const at=m=>{const a=m/1440*Math.PI*2;return new T.Vector3(Math.sin(a)*.8,.6,Math.cos(a)*.8).normalize()},now=at(780)
 let most=0
 for(let m=781;m<800;m++)for(let k=0;k<240;k++){const was=now.clone();easeSun(now,at(m),1/60);most=Math.max(most,was.distanceTo(now))}
 assert(most<1e-4,'step '+most);assert(now.distanceTo(at(799))<3e-3,'behind '+now.distanceTo(at(799)))
 easeSun(now,at(1000),1/60);assert(now.distanceTo(at(1000))<1e-9,'a new hour is there at once')
 console.log('PASS sun of the shadows follows the clock, largest step',(most*1e3).toFixed(3),'mrad')
}
if(fs.existsSync('.venv/sky-render.wasm')){
 // The sky in parts is the sky.
 const {instance:{exports:g}}=await WebAssembly.instantiate(fs.readFileSync('.venv/sky-render.wasm'),{gpu:{draw(){}}})
 g.light(800,0);const read=p=>new Uint16Array(g.memory.buffer,p,64*64*4).slice(),whole=read(g.sky())
 g.light(500,0);g.sky();g.light(800,0)
 for(let top=64;top>0;top-=3)g.sky_rows(top,3)
 assert.deepEqual(read(g.sky_rows(0,0)),whole);console.log('PASS sky table in parts')
}
