// Rooms to walk into: the door leads in, till, bed and seats can be reached, nothing stands in
// the way or outside the walls, all materials exist, the doors lie in the outlines of the town.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {plan} from './room-enter.js'
import {enterSites} from './room-sites.js'
const json=f=>JSON.parse(readFileSync(new URL('../Assets/'+f,import.meta.url)))
const rows=new Set(json('Cooked/city/mat/materials.json').rows.map(r=>r.name)),D=json('Street/world.json')
// The rows of fuel.js and the front of the health centre without their pictures.
const src=readFileSync(new URL('./fuel.js',import.meta.url),'utf8'),mall=readFileSync(new URL('./bingo-levels.js',import.meta.url),'utf8')
const num=/origin=(\[[^\]]+\]),angle=(-?[\d.]+)/.exec(mall),part=src.slice(src.indexOf('const vivo='),src.indexOf('// Remove only generic'))
const stations=new Function('mallOrigin','mallAngle',part.replace('export ','')+';return sites')(JSON.parse(num[1]),+num[2])
const a=[66.4,-68.5],b=[52,-106.7],l=Math.hypot(b[0]-a[0],b[1]-a[1]),t=Math.atan2(a[1]-b[1],b[0]-a[0]),health={x:a[0],z:a[1],c:Math.cos(t),s:Math.sin(t),l}
export const list=enterSites({blocks:D.blocks,ground:()=>0,stations,health})
const count={};for(const s of list)count[s.kind]=(count[s.kind]||0)+1
console.log(count);assert.equal(count.station,8);assert(count.home>=6&&count.cafe===2&&count.school===1&&count.health===1&&count.shop===1&&count.market===1)
for(const s of list){
 assert(s.a1-s.a0>5&&s.depth>5,`${s.id} ${s.a0} ${s.a1} ${s.depth}`)
 const p=plan(s),t0=performance.now();let n=0,worst=0
 if(s.kind==='cafe'){
  assert(p.lights.length>=2&&p.lights.length<=5)
  for(const l of p.lights){
   const [a,d]=p.local(l.x,l.z)
   if(Math.abs(l.y-s.y-1.91)<.001)assert(Math.abs(d-s.depth+1.75)<.001&&Math.abs(a-s.a0-2.05)<.001)
   else assert(Math.abs(l.y-s.y-1.81)<.001&&p.seats.some(q=>Math.hypot(q.table[0]-l.x,q.table[1]-l.z)<.001),'light under table pendant')
  }
 }
 if(s.kind==='school'){
  const hall=p.lights.map(l=>p.local(l.x,l.z)).filter(([,d])=>Math.abs(d-1.75)<.01)
  assert(hall.some(([a])=>Math.abs(a-s.door.a)<3),'school entrance hall has no working fixture')
  assert(hall.every(([a])=>Math.abs((a-s.a0-1.5)/3-Math.round((a-s.a0-1.5)/3))<.001))
 }
 for(const f of p.tasks){const q=performance.now(),m=f();worst=Math.max(worst,performance.now()-q);n+=m.count;for(const t of m.tri){assert(rows.has(t.mid),s.id+' material '+t.mid);assert(t.p.flat().every(Number.isFinite))}}
 // walk in from the street, steps of a hand
 const h=.1,seen=new Set(),key=(i,j)=>i*4096+j,todo=[[0,-10]];seen.add(key(0,-10))
 while(todo.length){const [i,j]=todo.pop();for(const [u,v] of [[1,0],[-1,0],[0,1],[0,-1]]){const I=i+u,J=j+v;if(seen.has(key(I,J))||!p.free(I*h,J*h))continue;seen.add(key(I,J));todo.push([I,J])}}
 const area=seen.size*h*h,near=(q,r)=>[...seen].some(k=>{const j=((k%4096)+4096)%4096,J=j>2048?j-4096:j,I=(k-J)/4096;return Math.hypot(I*h-q.a,J*h-q.d)<r})
 console.log(s.id.padEnd(24),(s.a1-s.a0).toFixed(1)+' x '+s.depth.toFixed(1),'parts',p.tasks.length,'tris',n,'walk',area.toFixed(1),'seats',p.seats.length,'solids',p.solids.length)
 for(const q of p.spots)assert(near(q,q.type==='clerk'?2.6:.6),`${s.id} ${q.type} out of reach`)
 for(const q of p.solids)assert(q[0]>s.a0-.35&&q[1]<s.a1+.35&&q[2]>-.4&&q[3]<s.depth+.35,`${s.id} ${q[4]} stands outside ${q}`)
 for(let i=0;i<p.solids.length;i++)for(let j=0;j<i;j++){const A=p.solids[i],B=p.solids[j],u=Math.min(A[1],B[1])-Math.max(A[0],B[0]),v=Math.min(A[3],B[3])-Math.max(A[2],B[2]);if(u>.12&&v>.12&&!/chair|stool|bar end|wall/.test(A[4]+B[4]))assert.fail(`${s.id}: ${A[4]} in ${B[4]} ${A} | ${B}`)}
 assert(area>9,s.id+' '+area);if(s.kind==='home')assert(seen.size*h*h>14)
}
console.log('rooms to walk into ok')
