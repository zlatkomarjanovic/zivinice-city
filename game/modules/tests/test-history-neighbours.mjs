import * as T from 'three'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {refitMap} from './refit-lots.js'
import {numbered} from './hud-map.js'
import {historySites} from './history-sites.js'
import {neighbours} from './history-neighbours.js'
import {historicalBuild} from './history-build.js'

const D=JSON.parse(readFileSync('../Assets/Street/world.json'))
D.houseHeight=numbered(D.blocks)
refitMap(D)
function ground(x,z){
 const u=x/20+210,v=z/20+210,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j
 const at=r=>(1-a)*D.grid[r][i]+a*D.grid[r][i+1]
 return (1-b)*at(j)+b*at(j+1)
}
function hits([x,z,w,d,yaw],p,margin=0,closed=true){
 const c=Math.cos(yaw),s=Math.sin(yaw)
 w+=margin;d+=margin
 let a=(p[0][0]-x)*c-(p[0][1]-z)*s,b=(p[0][1]-z)*c+(p[0][0]-x)*s
 for(let i=1;i<p.length+(closed?1:0);i++){
  const [X,Z]=p[i%p.length],u=(X-x)*c-(Z-z)*s,v=(Z-z)*c+(X-x)*s
  if(Math.abs(u+a)<w*2+Math.abs(u-a)&&Math.abs(v+b)<d*2+Math.abs(v-b)&&Math.abs(a*v-b*u)<w*Math.abs(v-b)+d*Math.abs(u-a))return true
  a=u;b=v
 }
 return false
}
const corners=([x,z,w,d,a])=>[[-w,-d],[w,-d],[w,d],[-w,d]].map(([u,v])=>[x+Math.cos(a)*u+Math.sin(a)*v,z-Math.sin(a)*u+Math.cos(a)*v])
// Check the settled 16:9 camera during the build. The trajectory is
// mirrored from history-view. This tests the frustum, not occlusion.
function inFrame(s,year,mesh){
 const camera=new T.PerspectiveCamera(54,16/9,.12,3300),eye=camera.position.fromArray(s.eye),target=new T.Vector3(...s.target)
 const age=(2026-year)/(2026-s.from),h=ground(s.x,s.z)
 eye.sub(target).multiplyScalar(1+age*.29).add(target);eye.y+=h+age*(s.id==='konjuh'?38:7);target.y+=h
 if(s.id==='kugla'){
  const k=Math.max(0,Math.min(1,(1983-year)/5)),p=k*k*(3-2*k)
  eye.sub(target).multiplyScalar(1+.62*p).add(target);target.y-=17.2*p
 }
 target.y-=eye.distanceTo(target)*.065;camera.lookAt(target);camera.updateMatrixWorld();mesh.updateMatrixWorld()
 const f=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
 return f.intersectsBox(mesh.boundingBox.clone().applyMatrix4(mesh.matrixWorld))
}
const scene=new T.Scene(),issues=[],matrix=new T.Matrix4()
for(const site of historySites){
 const builds=historicalBuild({T,scene,site,ground})
 const n=neighbours({T,scene,D,site,ground}),lots=n.root.children
 if(site.id==='grad'){assert.equal(lots.length,0);n.dispose();continue}
 if(site.id==='dzamija'){
  // Detached blocks have bay windows outside their map outlines. Removing
  // just the walls left those windows suspended over an empty lot.
  const blocks=[238964237,238964231,835820095,944704832]
  assert.equal(lots.length,0)
  for(const id of blocks){
   const [p]=D.blocks.find(([,way])=>way===id)
   for(const b of builds.bounds)assert.ok(!hits(b,p,2.5),'mosque cuts exterior of '+id)
  }
  // The attached wing belongs to the primary construction sequence.
  const x=site.x-23.7*Math.cos(.354)+7*Math.sin(.354)
  const z=site.z+23.7*Math.sin(.354)+7*Math.cos(.354)
  assert.ok(builds.bounds.some(([u,v])=>Math.hypot(u-x,v-z)<1.5))
  for(const year of [1992,1995.4,1998,2001.47,2002,2004,2026,1994]){
   n.set(year)
   assert.equal(n.bounds.length,0)
   assert.ok(!n.root.visible)
  }
  n.dispose();builds.dispose();assert.equal(scene.children.length,0)
  console.log(site.id,'attached wing kept, four background blocks intact')
  continue
 }
 assert.ok(lots.length>=2&&lots.length<=4,site.id)
 n.set(1800)
 assert.equal(n.bounds.length,lots.length)
 const bounds=n.bounds.slice()
 for(const [i,mesh] of lots.entries()){
  const id=Number(mesh.name.split(' ')[1]),rect=bounds[i],label=site.id+' '+id
  const [start,end]=mesh.userData.estimate
  assert.ok(end>start&&end<2026)
  assert.ok(mesh.userData.periodStage&&mesh.castShadow)
  for(const [p,other] of D.blocks)if(other!==id&&hits(rect,p))issues.push(label+' cuts '+other)
  for(const [kind,width,p] of D.roads)if(kind==='road'&&p.length>1&&hits(rect,p,width/2,false))issues.push(label+' cuts road')
  for(const b of builds.bounds)if(hits(rect,corners(b))||hits(b,corners(rect)))issues.push(label+' cuts landmark')
  n.set(start-.1);assert.ok(!mesh.visible&&n.bounds.includes(rect))
  n.set(start);assert.ok(mesh.visible&&mesh.count>0&&mesh.count<20)
  n.set((start+end)/2);const mid=mesh.count
  assert.ok(mid>10&&mid<mesh.instanceMatrix.count)
  n.set(end-.001);assert.equal(mesh.count,mesh.instanceMatrix.count)
  const box=new T.Box3()
  mesh.computeBoundingBox();box.copy(mesh.boundingBox)
  if(!inFrame(site,(start+end)/2,mesh))issues.push(label+' off camera')
  if(Math.max(-box.min.x,box.max.x)>rect[2]||Math.max(-box.min.z,box.max.z)>rect[3])issues.push(label+' escapes lot')
  for(let k=0;k<mesh.count;k++){
   mesh.getMatrixAt(k,matrix)
   assert.ok(matrix.determinant()>0)
  }
  n.set(end);assert.ok(!mesh.visible&&!n.bounds.includes(rect))
  n.set((start+end)/2);assert.equal(mesh.count,mid)
 }
 n.set(2026);assert.ok(!n.root.visible&&!n.bounds.length)
 n.set(1800);assert.equal(n.bounds.length,lots.length)
 n.dispose();n.dispose();builds.dispose();assert.equal(scene.children.length,0)
 console.log(site.id,lots.length,'plots',lots.reduce((s,o)=>s+o.instanceMatrix.count,0),'members')
}
assert.deepEqual(issues,[])
