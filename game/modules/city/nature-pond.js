// The small basin in the park behind Hotel Konjuh, and the tone of still water.
// Outline: map data, as in konjuh-park.js. Rim, depth and colour: estimated, no
// photograph or film frame of this basin has been found.
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {poolMaterial} from './pool.js'
import {registerWater} from './water-mirror.js'

export const BASIN=[[-6.3,-602.7],[-6.14,-604.5],[-5.52,-605.13],[2.9,-607.3],[10.6,-609.3],[11.33,-609.37],[12.66,-608.11],[14.08,-605.05],[13.84,-603.56],[12.74,-602.78],[6.1,-599.6],[-.5,-596.4],[-2.05,-595.88],[-3.1,-596.1],[-4.65,-596.98],[-5.28,-598.08]]
export const LEVEL=7.02

// Distance to the edge as a small picture, for the shallow water along the rim.
const SPAN=3,FIELD=[-8,-611,24,17]
export function edgeField(T,line,width=96,length=68){
 const [x0,z0,w,l]=FIELD,data=new Uint8Array(width*length),n=line.length
 for(let j=0;j<length;j++)for(let i=0;i<width;i++){
  const x=x0+(i+.5)/width*w,z=z0+(j+.5)/length*l;let d=1e9
  for(let k=0;k<n;k++){const [a,b]=line[k],[c,e]=line[(k+1)%n],t=Math.max(0,Math.min(1,((x-a)*(c-a)+(z-b)*(e-b))/((c-a)**2+(e-b)**2||1)));d=Math.min(d,Math.hypot(a+(c-a)*t-x,b+(e-b)*t-z))}
  data[j*width+i]=Math.round(255*Math.min(1,d/SPAN))
 }
 const map=new T.DataTexture(data,width,length,T.RedFormat);map.name='Bazen · voda uz rub'
 map.magFilter=map.minFilter=T.LinearFilter;map.unpackAlignment=1;map.needsUpdate=true
 return {map,box:FIELD,span:SPAN}
}

// Closed soft curve through the corners of the map.
export function shore(points=BASIN,steps=5){
 const out=[],n=points.length
 for(let i=0;i<n;i++){
  const [a,b,c,d]=[-1,0,1,2].map(k=>points[(i+k+n)%n])
  for(let s=0;s<steps;s++){
   const t=s/steps
   // Straight sides stay nearly straight, the corners are rounded.
   const u=[0,1].map(k=>b[k]*(1-t)+c[k]*t),v=[0,1].map(k=>.5*(2*b[k]+(c[k]-a[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t*t+(3*b[k]-a[k]-3*c[k]+d[k])*t*t*t))
   out.push([0,1].map(k=>u[k]*.45+v[k]*.55))
  }
 }
 return out
}
export function pond(city){
 const {T,scene,ground,mats,pbr,grade=ground}=city
 // Ponds on the edge of the town lay on the map like sheets of turquoise paper.
 // Still water here is a dark olive that mirrors the sky.
 if(mats?.water){mats.water.color.set(0x37483c);mats.water.roughness=.16;mats.water.metalness=0;mats.water.envMapIntensity=.9}
 const root=new T.Group();root.name='Park · bazen';scene.add(root)
 const line=shore(),n=line.length
 const area=line.reduce((s,[x,z],i)=>{const [a,b]=line[(i+1)%n];return s+x*b-a*z},0),turn=area>0?1:-1
 // Outward direction at every point.
 const out=line.map((p,i)=>{const [a,b]=line[(i+n-1)%n],[c,d]=line[(i+1)%n],l=Math.hypot(c-a,d-b)||1;return [(d-b)/l*turn,-(c-a)/l*turn]})
 const at=(i,r)=>[line[i][0]+out[i][0]*r,line[i][1]+out[i][1]*r]
 const geo=(p,u,x)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(x);g.computeVertexNormals();return g}
 // Rim: inner wall, rounded edge, coping, outer face down into the lawn.
 const profile=[[-.02,-.30],[-.02,.085],[.02,.12],[.40,.125],[.44,.10],[.45,null]]
 const pos=[],uv=[],idx=[];let run=0
 for(let i=0;i<=n;i++){
  const k=i%n;if(i)run+=Math.hypot(line[k][0]-line[(i-1)%n][0],line[k][1]-line[(i-1)%n][1])
  let across=0
  profile.forEach(([r,h],j)=>{
   const [x,z]=at(k,r),y=h===null?Math.min(LEVEL+.02,ground(x,z)-.25):LEVEL+h
   if(j)across+=Math.hypot(r-profile[j-1][0],.12)
   pos.push(x,y,z);uv.push(run,across)
   if(i&&j){const a=(i-1)*profile.length+j-1,b=a+1,c=i*profile.length+j-1,d=c+1;turn>0?idx.push(a,c,b,b,c,d):idx.push(a,b,c,b,d,c)}
  })
 }
 const stone=pbr?.has?.('curb_concrete')?pbr.get('curb_concrete',{color:0x8f8b80,side:T.DoubleSide}):new T.MeshStandardMaterial({color:0xaaa79c,roughness:.9,side:T.DoubleSide})
 const rim=new T.Mesh(geo(pos,uv,idx),stone);rim.name='Bazen · ivica';rim.castShadow=rim.receiveShadow=true;root.add(rim)
 // Dark joints between the coping stones, every metre.
 const joints=[]
 for(let i=0,sum=0,next=.5;i<n;i++){
  const [a,b]=line[i],[c,d]=line[(i+1)%n],l=Math.hypot(c-a,d-b)
  for(;next<sum+l;next+=1){const t=(next-sum)/l,x=a+(c-a)*t+out[i][0]*.21,z=b+(d-b)*t+out[i][1]*.21;joints.push(new T.BoxGeometry(.012,.006,.40).rotateY(Math.atan2(out[i][0],out[i][1])).translate(x,LEVEL+.1245,z))}
  sum+=l
 }
 const seams=new T.Mesh(mergeGeometries(joints),new T.MeshStandardMaterial({color:0x4c4a44,roughness:1}));seams.name='Bazen · fuge';seams.receiveShadow=true;root.add(seams)
 const shape=new T.Shape(line.map(([x,z])=>new T.Vector2(x,-z))),plane=new T.ShapeGeometry(shape).rotateX(-Math.PI/2).translate(0,LEVEL,0)
 // Estimated: a hand's breadth of water over silt at the wall, a metre further in.
 const water=poolMaterial(T,scene.userData.surfaceTime||{value:0},{...edgeField(T,line),shallow:.16,deep:1.1,slope:2.1,colour:new T.Color().setRGB(.185,.165,.105),clear:.055});water.color.setRGB(.050,.047,.021);water.roughness=.09;water.envMapIntensity=.85
 const sheet=new T.Mesh(plane,water);sheet.name='Bazen · voda';sheet.receiveShadow=true;root.add(sheet)
 registerWater(scene,sheet,LEVEL,line.filter((_,i)=>i%3===0))
 // A few leaves drift in the lee corner.
 let s=77;const R=()=>(s=s*16807%2147483647)/2147483647,leaves=[]
 for(let i=0;i<46;i++){
  const k=Math.floor((.62+.25*R()*R())*n)%n,[x,z]=at(k,-.12-1.7*R()*R()),g=driftLeaf(T,i,.045+.03*R()).rotateY(R()*6.28).translate(x,LEVEL+.008+R()*.004,z)
  const c=new T.Color([0x9a7a35,0x7c5a2c,0x8d8a3c][i%3]),a=new Float32Array(g.attributes.position.count*3);for(let j=0;j<a.length;j+=3)a.set([c.r,c.g,c.b],j)
  g.setAttribute('color',new T.BufferAttribute(a,3));leaves.push(g)
 }
 const drift=new T.Mesh(mergeGeometries(leaves),new T.MeshStandardMaterial({vertexColors:true,roughness:.8,side:T.DoubleSide}));drift.name='Bazen · lišće';drift.receiveShadow=true;root.add(drift)
 return {root,line,level:LEVEL}
}
// A fallen leaf that floats: pointed outline, stalk, hollow along the rib, its edge curled up.
function driftLeaf(T,i,size){
 const p=[],ix=[],rows=[[-1.7,.03],[-1.15,.05],[-.95,.45],[-.4,.86+.1*(i%3)],[.25,.8],[.9,.46],[1.35,.17],[1.7,.01]]
 rows.forEach(([z,w],r)=>{for(const e of [-1,0,1])p.push((e*w+.12*Math.sin(z*1.4+i))*size,(e?.16*w+.05*Math.sin(i+r*e):0)*size,z*size);if(r)for(const e of [0,1]){const a=3*(r-1)+e;ix.push(a,a+3,a+1,a+1,a+3,a+4)}})
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(p.length/3*2),2));g.setIndex(ix);g.computeVertexNormals();return g
}
