// The cut bushes of the first town data (material foliage): nine domes of some 30 flat
// faces in the beds of the boulevard and boxes beside gates. Here real shrubs with leaves (shrubs.js) take their places.
import {shrubField} from './shrubs.js'
// Connected parts of a geometry as [x, z, foot, length, height, width, direction, corners].
export function domes(geometry){
 const p=geometry.attributes.position,ix=geometry.index?.array||Array.from({length:p.count},(_,i)=>i),ids=new Map(),of=new Int32Array(p.count)
 for(let i=0;i<p.count;i++){const k=Math.round(p.getX(i)*200)+','+Math.round(p.getY(i)*200)+','+Math.round(p.getZ(i)*200);if(!ids.has(k))ids.set(k,ids.size);of[i]=ids.get(k)}
 const up=Int32Array.from({length:ids.size},(_,i)=>i),find=a=>{while(up[a]!==a){up[a]=up[up[a]];a=up[a]}return a}
 for(let i=0;i<ix.length;i+=3){const a=find(of[ix[i]]);up[find(of[ix[i+1]])]=a;up[find(of[ix[i+2]])]=a}
 const parts=new Map()
 for(const i of ix){
  const r=find(of[i]);if(!parts.has(r))parts.set(r,[1e9,1e9,1e9,-1e9,-1e9,-1e9]);const b=parts.get(r)
  for(let k=0;k<3;k++){const v=k?k===1?p.getY(i):p.getZ(i):p.getX(i);b[k]=Math.min(b[k],v);b[3+k]=Math.max(b[3+k],v)}
 }
 // The long side of a part is the direction in which it is widest.
 const points=new Map();for(const i of ix){const r=find(of[i]);if(!points.has(r))points.set(r,new Map());points.get(r).set(of[i],i)}
 return [...parts].map(([r,b])=>{
  const list=[...points.get(r).values()];let best=[-1,0,0]
  for(let k=0;k<36;k++){
   const c=Math.cos(k*Math.PI/36),s=Math.sin(k*Math.PI/36);let a0=1e9,a1=-1e9,b0=1e9,b1=-1e9
   for(const i of list){const u=p.getX(i)*c+p.getZ(i)*s,v=p.getZ(i)*c-p.getX(i)*s;a0=Math.min(a0,u);a1=Math.max(a1,u);b0=Math.min(b0,v);b1=Math.max(b1,v)}
   const area=(a1-a0)*(b1-b0);if(best[0]<0||area<best[0]-1e-6)best=[area,a1-a0>=b1-b0?k*Math.PI/36:k*Math.PI/36+Math.PI/2,Math.max(a1-a0,b1-b0),Math.min(a1-a0,b1-b0)]
  }
  return [(b[0]+b[3])/2,(b[2]+b[5])/2,b[1],best[2],b[4]-b[1],best[3],best[1],list.length]
 })
}
// Hides the old meshes and plants. Returns tick(x,z,alt) or null, then the old ones stay.
export function plantMounds(city){
 const old=(city.chunks||[]).map(c=>c[0]).filter(m=>m.material===city.mats?.foliage&&m.material);if(!old.length)return null
 const field=shrubField(city,'Grmlje i živice'),cos=Math.cos,sin=Math.sin
 for(const m of old)for(const [x,z,y,length,h,width,turn,corners] of domes(m.geometry)){
  if(length<.5||h<.2)continue
  if(corners>12){
   // A bed of the boulevard: one kind around a taller middle, by turns.
   const n=Math.round(x+z),ring=['spirea','barberry','buxus'][Math.abs(n)%3],r=width/2
   field.add('buxus',x,y,z,h*1.18,n,1.2)
   for(let k=0;k<7;k++){const a=k*Math.PI*2/7+n;field.add(ring,x+cos(a)*r*.62,y,z+sin(a)*r*.62,h*(.74+.08*(k%3)),a,1)}
  }else{
   const n=Math.max(2,Math.round(length/(h*.62)))
   for(let k=0;k<n;k++){const u=(k+.5)/n*length-length/2;field.add('buxus',x+cos(turn)*u,y,z+sin(turn)*u,h*1.12,k*2.4,.95)}
  }
 }
 const tick=field.finish();if(!tick)return null
 for(const m of old){m.visible=false;m.userData.replaced=m.userData.live=true}
 return tick
}
