// Kerbside cars: clear of every driving lane, of junction mouths and of each
// other, the same on every visit, and dense near the centre.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {kerbCars} from './kerb-cars.js'
const D=JSON.parse(readFileSync('../Assets/Street/world.json')),{hypot,sin,cos,abs,max,min}=Math
const path=(pts,w)=>{
 let total=0;const seg=[]
 for(let i=1;i<pts.length;i++){const [x,z]=pts[i-1],[a,b]=pts[i],len=hypot(a-x,b-z);if(len<.05)continue;seg.push({x,z,dx:(a-x)/len,dz:(b-z)/len,len,start:total});total+=len}
 return {total,seg,sample(u,s=0){u=max(0,min(total,u));const e=seg.find(e=>e.start+e.len>=u)||seg.at(-1);return [e.x+(u-e.start)*e.dx-s*e.dz,e.z+(u-e.start)*e.dz+s*e.dx,Math.atan2(e.dx,-e.dz)]}}
}
const wall=(x,z)=>x>200&&x<230&&z>-300&&z<-200
const options={roads:D.roads,path,blocked:wall,pole:()=>false,walkable:()=>false,taken:()=>false,ground:()=>0,level:()=>false}
const t=performance.now(),cars=kerbCars(options),ms=performance.now()-t
assert(cars.length>250&&cars.length<=330,'cars '+cars.length)
assert.deepEqual([...kerbCars(options)],[...cars])
let lane=9,pair=9
const ways=D.roads.filter(([k,w,p,,b])=>k==='road'&&!b&&w>=4.4)
for(const [i,[x,z,yaw]] of cars.entries()){
 for(const [u,v] of [[0,0],[2.2,.9],[2.2,-.9],[-2.2,.9],[-2.2,-.9]])assert(!wall(x+sin(yaw)*u+cos(yaw)*v,z-cos(yaw)*u+sin(yaw)*v),'in a wall')
 if(i>=cars.marked)for(const [,w,p] of ways)for(let k=1;k<p.length;k++){
  const [a,b]=p[k-1],l=hypot(p[k][0]-a,p[k][1]-b);if(!l)continue
  const dx=(p[k][0]-a)/l,dz=(p[k][1]-b)/l,s=(x-a)*dx+(z-b)*dz
  if(s<0||s>l)continue
  lane=min(lane,abs((x-a)*dz-(z-b)*dx)-w*.218)
 }
 for(let j=0;j<i;j++)pair=min(pair,hypot(cars[j][0]-x,cars[j][1]-z))
}
// The same streets with a pavement on both sides and houses behind it. Cars
// leave the kerb there: in front of the houses of narrow residential streets,
// never on the lawns along the wide ones.
const [cx,cz]=[-20,-330],town=D.roads.filter(([,,p])=>p.some(([x,z])=>hypot(x-cx,z-cz)<420))
const lines=town.filter(([k,w,p,,b])=>k==='road'&&!b&&w>=3)
const edge=(x,z)=>{
 let best=99,width=0
 for(const [,w,p] of lines)for(let k=1;k<p.length;k++){
  const [a,b]=p[k-1],dx=p[k][0]-a,dz=p[k][1]-b,q=max(0,min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1))),d=hypot(a+q*dx-x,b+q*dz-z)-w/2
  if(d<best){best=d;width=w}
 }
 return [best,width]
}
const homes=kerbCars({...options,roads:town,level:(x,z)=>edge(x,z)[0]<1.6,blocked:(x,z)=>edge(x,z)[0]>8.5})
const yards=homes.slice(homes.marked)
assert(yards.length>20,'cars in front of houses '+yards.length)
for(const [x,z] of yards){const [d,w]=edge(x,z);assert(d>=1.6&&w<=5.5,'car '+d.toFixed(1)+' m off a street '+w+' m wide')}
assert(lane>1.98,'too close to a lane '+lane);assert(pair>2.1,'cars overlap '+pair)
console.log('PASS '+cars.length+' kerbside cars ('+cars.marked+' in marked bays), '+yards.length+' in front of houses once there are pavements, '+lane.toFixed(2)+' m from the nearest lane centre, '+pair.toFixed(2)+' m apart, '+ms.toFixed(0)+' ms')
