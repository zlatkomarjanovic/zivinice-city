// The row of shops under the arches (centre-arches.js) and the front of the secondary school.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
import {campusFinish,schoolAxis} from './campus-finish.js'
import {centreArches,column,world,local,front,bays,last,parapets} from './centre-arches.js'
import {place} from './school-kit.js'
import {prepareSchools} from './schools.js'

const D=JSON.parse(readFileSync('../Assets/Street/world.json')),scene=new T.Scene()
prepareSchools(D)
const drawn=[],pen=new Proxy({},{get:(_,k)=>k==='fillText'?t=>drawn.push(t):k==='measureText'?()=>({width:10}):()=>undefined,set:()=>true})
globalThis.document={createElement:()=>({getContext:()=>pen})}
const ground=()=>8.2,city={T,scene,D,ground}
const row=centreArches(city),campus=campusFinish(city)
scene.updateMatrixWorld(true)
assert(!row.root.userData.live,'the row is part of the cooked town')
for(const t of ['HAME','TR HANI','A & M','KISELJAK'])assert(drawn.includes(t),t)
const p=(u,d)=>world(u,d)
const cast=(a,b,h,target)=>{const o=new T.Vector3(a[0],8.2+h,a[1]),v=new T.Vector3(b[0],8.2+h,b[1]).sub(o);return new T.Raycaster(o,v.clone().normalize(),0,v.length()).intersectObject(target,true)}
const F=row.Y-8.2
// 19 arches in the straight front and one in the bent end; the middle of each is open at head height
// and closed over its crown, every column stands on its place.
assert.equal(bays,20)
const crown=[]
for(let i=0;i<19;i++){
 const u=(column(i,true)+column(i+1))/2
 assert(!cast(p(u,.2),p(u,-.5),F+1.75,row.root).length,'arch '+i+' is open')
 assert(cast(p(u,.5),p(u,-.5),F+2.92,row.root).length,'arch '+i+' has a crown')
 assert(cast(p(column(i),.5),p(column(i),-.5),F+1.2,row.root).length,'column '+i)
 crown.push(u)
}
for(let i=1;i<19;i++)assert(crown[i]-crown[i-1]>1.9&&crown[i]-crown[i-1]<2.45)
// Parapets touch without a gap from end to end, high and low parts change.
for(let i=1;i<parapets.length;i++)assert(Math.abs(parapets[i][0]-parapets[i-1][3])<.02,'parapet '+i)
// Raised floor: one level under the arches, steps, nothing on the pavement beyond.
assert(Math.abs(row.height(...p(20,-1))-F)<1e-9);assert.equal(row.height(...p(20,2)),null);assert.equal(row.height(...p(20,-6)),null)
const [u,d]=local(...p(12.3,-1.1));assert(Math.abs(u-12.3)<1e-9&&Math.abs(d+1.1)<1e-9)
// Collision: shops solid behind the glass, the walk between the columns and the fronts stays passable.
const inside=(q,x,z)=>{let c=false;for(let i=0,j=q.length-1;i<q.length;j=i++){const [a,b]=q[i],[e,f]=q[j];if((b>z)!==(f>z)&&x<(e-a)*(z-b)/(f-b)+a)c=!c}return c}
const mine=D.blocks.filter(([,id])=>id===238961850||String(id).startsWith('arches-')),hit=(u,d)=>mine.some(([q])=>inside(q,...p(u,d)))
assert.equal(mine.filter(([,id])=>id===238961850).length,1);assert(hit(20,-4)&&hit(column(5),0)&&!hit(1.2,-1))
for(let u=.8;u<last-1;u+=.25)assert(!hit(u,-.8),'walk at '+u)
assert(front.back<-2&&front.rear<-8)
for(const h of [1.15,1.86,2.45])assert.equal(cast(place(schoolAxis,-1.612,27),place(schoolAxis,-1.612,1),h,campus.root).length,0)
const roof=place(schoolAxis,-1.612+3.01,14.67)
assert(new T.Raycaster(new T.Vector3(roof[0],13,roof[1]),new T.Vector3(0,-1,0),0,2).intersectObject(campus.root,true).length)
console.log('PASS 20 arches with double columns, open walk, steps, parapets, signs, collision, school entrance')
