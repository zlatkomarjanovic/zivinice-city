// TC Omega without a graphics card: outline against the map and the photographs, faces, budgets,
// walls down to the ground, ways round the house, the retired shell and the bays.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
import {place,plan,inside} from './school-kit.js'
import {MALL,frame,BASE,TOP,hall,east,terrace,panel,frontAt,solids,paving,asphalt,lawns,bays,trees,surface,height,paved,prepareOmegaMall} from './omega-mall-data.js'
import {omegaMall} from './omega-mall.js'
const D=JSON.parse(readFileSync('../Assets/Street/world.json','utf8'))
const ground=(x,z)=>{const u=x/20+210,v=z/20+210,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,at=r=>(1-a)*D.grid[r][i]+a*D.grid[r][i+1];return (1-b)*at(j)+b*at(j+1)}
globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},fillText(){}})})}
// The mall is the outline the photographs were solved on, not one of the guessed footprints.
const map=D.blocks.find(b=>b[1]===MALL)[0].map(p=>plan(frame,...p))
const near=(s,t,d)=>map.some(([a,b])=>Math.hypot(a-s,b-t)<d)
assert(near(0,0,.2)&&near(35.44,0,.2)&&near(9.65,-39.47,.2)&&near(41.5,-32.6,.2))
const row=D.blocks.findIndex(b=>b[1]===MALL),links={doors:[[row,1],[row+1,1]],links:[[row,2]],facades:[[row,3]]}
prepareOmegaMall(D,links);prepareOmegaMall(D,links)
assert.equal(links.doors.length,1);assert.equal(links.links.length+links.facades.length,0);assert(D.retired.has(MALL),'old shell still stands')
// The awning of the old shell is made of the ground material sand and used to hang round the new walls.
const cloth=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute([[20,3,1],[24,3,1],[22,2.8,0],[20,0,30],[24,0,30],[22,0,31]].flatMap(([s,h,t])=>{const [x,z]=place(frame,s,t);return [x,ground(x,z)+h,z]}),3)),sand=new T.MeshStandardMaterial();cloth.computeBoundingSphere()
const before=D.blocks.length,scene=new T.Scene(),o=omegaMall({D,T,scene,chunks:[[new T.Mesh(cloth,sand),cloth.boundingSphere]],ground,tex:{},mats:{sand}})
{const a=cloth.attributes.position,same=i=>[0,1,2].every(k=>a.array[i*3+k]===a.array[i*3+3+k]);assert(same(0),'old awning still hangs');assert(!same(3),'ground cleared with the awning')}
let far=0,near_=0,calls=0,bad=0,low=Infinity,high=-Infinity
for(const g of [o.group,o.detail])for(const m of g.children){
 const p=m.geometry.attributes.position,n=m.geometry.attributes.normal;calls++
 if(g===o.group)far+=p.count/3;else near_+=p.count/3
 for(let i=0;i<p.count;i+=3){
  const v=k=>new T.Vector3().fromBufferAttribute(p,i+k),a=v(0),c=v(1).sub(a).cross(v(2).sub(a))
  if(c.length()>1e-7&&c.dot(new T.Vector3().fromBufferAttribute(n,i))<0)bad++
 }
 for(let i=0;i<p.count;i++)assert(Number.isFinite(p.getX(i)+p.getY(i)+p.getZ(i)),m.name)
 if(/yellow|maroon$/.test(m.name))for(let i=0;i<p.count;i++){low=Math.min(low,p.getY(i)-BASE);high=Math.max(high,p.getY(i)-BASE)}
}
console.log({far,near:near_,calls})
assert.equal(bad,0,'faces with the wrong side out');assert(far<46000&&near_<34000&&calls<95)
assert(Math.abs(high-TOP)<.3,'roof edge at '+high)
for(const [s,t] of map)assert(BASE-1<ground(...place(frame,s,t))-.1,'floating at '+s+' '+t)
// The front leans back by 2.3 m, the sign panel lies under the terrace.
assert(Math.abs(frontAt(TOP)-frontAt(hall.low)-2.3)<.05);assert(panel.top<=terrace.floor&&panel.w>terrace.w&&panel.e<terrace.e)
const letters=o.group.children.find(m=>m.name.endsWith('· letter')),box=new T.Box3().setFromObject(letters),size=box.getSize(new T.Vector3())
assert(Math.hypot(size.x,size.z)>4.6&&Math.hypot(size.x,size.z)<5.6,'sinsay sign '+Math.hypot(size.x,size.z));assert(box.min.y-BASE>5.4&&box.max.y-BASE<8)
// ---- walking ----
const walls=D.blocks.slice(before).map(b=>b[0]);assert.equal(walls.length,solids.length)
const free=(s,t,r=.3)=>{const [x,z]=place(frame,s,t);return !walls.some(p=>inside(p,x,z)||[0,1,2,3,4,5,6,7].some(k=>inside(p,x+r*Math.cos(k*Math.PI/4),z+r*Math.sin(k*Math.PI/4))))}
const way=(l,n)=>{for(let i=0;i<l.length-1;i++)for(let k=0;k<=30;k++){const s=l[i][0]+(l[i+1][0]-l[i][0])*k/30,t=l[i][1]+(l[i+1][1]-l[i][1])*k/30;assert(free(s,t),n+' blocked at '+s.toFixed(1)+' '+t.toFixed(1))}}
way([[-3.2,12],[-3.2,-22],[3.2,-25],[3.2,-44],[36,-44],[43,-35.5],[43,-13],[36.4,-13],[36.4,1],[-3,1.2]],'round the house')
for(const [s,t] of [[20,-20],[3,-5],[3.5,-19],[-1,-10],[38,-20],[34,-1],[12,-39]])assert(!free(s,t,.05),'open wall at '+s+' '+t)
for(const [s,t] of [[-3.2,0],[5,-30],[20,-43],[23,-50],[43,-20]]){const [x,z]=place(frame,s,t);assert(paved(x,z)&&height(x,z)>0,'no floor at '+s+' '+t)}
assert.equal(height(0,0),null)
// Floors never leave a step above 0.12 m between two surfaces.
for(const list of [paving,[asphalt],lawns])for(const p of list)for(const [s,t] of p){const h=[[.3,0],[-.3,0],[0,.3],[0,-.3]].map(([a,b])=>surface(s+a,t+b)).filter(v=>v!==null);assert(Math.max(...h)-Math.min(...h)<.12)}
// ---- things on the plot ----
for(const b of bays){assert.equal(surface(b.s,b.t),.1,'bay off the asphalt');assert(free(b.s,b.t,1),'bay in a wall')}
for(const [,s,t] of trees)assert(free(s,t,.8)&&(surface(s,t)===null||surface(s,t)===.13),'tree on paving at '+s+' '+t)
for(const [x,z] of D.trees){const [s,t]=plan(frame,x,z);assert(!(s>-4&&s<45&&t>-46&&t<14),'generated tree in the plot')}
// Everything of this team stays inside the agreed ground.
for(const p of [...paving,asphalt])for(const q of p){const [x,z]=place(frame,...q);assert(x>82.9&&x<151&&z>-549&&z<-456.5,'outside the agreed ground '+q)}
o.tick({x:108,z:-500,y:9},1);assert(letters.material.emissiveIntensity>1);o.tick({x:900,z:0,y:9},0);assert(!o.detail.visible)
console.log('TC Omega ok')
