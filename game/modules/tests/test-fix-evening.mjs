// Guards the faults of the audit of 25 December: light on the boulevard, windows, car meet,
// shop awnings of old houses, dropped kerbs at Omega Home, room on narrow footways, paved drives.
//   node test-fix-evening.mjs     about 40 seconds
import assert from 'node:assert/strict'
import {full} from './geo-state.mjs'
import {openMouths} from './sidewalks.js'
import {settler,PASS} from './footway.js'
import {mouths,frame} from './omega-home-data.js'
import {height as omegaHeight,paved as omegaPaved} from './omega-home-site.js'
import {place} from './school-kit.js'
import {inside} from './geo-math.mjs'
import {beamSheet} from './meet.js'
import {driveSheet,kerbCars} from './kerb-cars.js'
import {masts} from './bingo-centre.js'
import {builder} from './centre-build.js'
import {clear} from './street-building.js'
globalThis.breathe??=async()=>{}
// A square pavement with a mouth across it: the area of the mouth is gone, the rest is untouched.
const area=d=>{let a=0;for(let i=0;i<d.tri.length;i+=3){const [p,q,r]=[0,1,2].map(k=>[d.points[3*d.tri[i+k]]/100,d.points[3*d.tri[i+k]+1]/100]);a+=Math.abs((q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]))/2}return a}
const plate={points:[0,0,28,1000,0,28,1000,200,28,0,200,28],tri:[0,1,2,0,2,3],edge:[0,-2]}
const cut=openMouths(plate,[[[4,-1],[7,-1],[7,3],[4,3]]])
assert(Math.abs(area(cut)-14)<.01,'area '+area(cut))
let kerbLine=0,flank=0
for(let i=0;i<cut.edge.length;i+=2){const a=cut.edge[i],raw=cut.edge[i+1],b=raw<0?-raw-1:raw,l=Math.hypot(cut.points[3*a]-cut.points[3*b],cut.points[3*a+1]-cut.points[3*b+1])/100;if(raw<0)kerbLine+=l;else flank+=l}
assert(Math.abs(kerbLine-7)<.01&&Math.abs(flank-4)<.01,'kerb '+kerbLine+' flank '+flank)
// Room to pass: to the kerb when that is enough, else behind the paving.
const lane={gap:(x,z)=>x},strip=w=>({paved:x=>x>0&&x<w,height:()=>.28})
const near=settler(lane,strip(1.3))(.45,0),behind=settler(lane,strip(1.05))(.4,0)
assert(near[0]<.4&&1.3-near[0]-.12>=PASS,'kerb '+near);assert(behind[0]>1.05,'behind '+behind)
assert.deepEqual(settler(lane,strip(3))(.4,0),[.4,0])
// The replayed town.
const s=await full(),{D,T,walks}=s
for(const [i,q] of mouths.entries()){
 const c=q.reduce((a,p)=>[a[0]+p[0]/q.length,a[1]+p[1]/q.length],[0,0]),p=place(frame,...c)
 assert(D.walkMouths.some(m=>inside(m,...p)),'mouth '+i)
 assert.equal(walks.height(...p),0,'raised pavement in mouth '+i)
}
s.scene.traverse(o=>{if(/pole|sign|cabinet/.test(o.name))for(const q of o.userData.placements||[])assert(!D.walkMouths.some(m=>inside(m,q[0],q[2])),o.name+' stands in a drive')})
for(const [a,b] of [[-20.5,4],[-16.2,20],[50.4,-26.5]]){const p=place(frame,a,b);assert(omegaPaved(...p),'no asphalt '+a);const h=omegaHeight(...p);assert(h>=.09&&h<.2,'step in the drive '+h)}
// Meet: lamps, light on the ground in front of the car (front is -z), three masts more.
const beam=beamSheet();assert(beam.position.filter((_,i)=>i%3===2).every(z=>z<=-2)&&Math.max(...beam.color)>.5&&beam.color.every(v=>v>=0&&v<2))
assert(beam.index.every(i=>i<beam.position.length/3));assert(masts.filter(m=>m[2]>1).length===3)
// Every drive starts at the road and ends behind the car.
const sheet=driveSheet([[0,0,0,1,3.4]],()=>0);assert(sheet.position.every(Number.isFinite));const zs=sheet.position.filter((_,i)=>i%3===2)
assert(Math.min(...zs)<-3.3&&Math.max(...zs)>2.4);assert.equal(typeof kerbCars,'function')
// Lit panes follow the evening and are dark by day.
const city={T,scene:new T.Scene(),ground:()=>0},b=builder(city,'test'),F=b.front(0,0,0,1,0);let lit=0
for(let i=0;i<200;i++){if(F.evening(i*1.7,3+i%5*2.85))lit++;F.window({u0:i*2,u1:i*2+1,h0:3,h1:4})}
assert(lit>50&&lit<115,'lit '+lit);const root=b.finish(),pane=root.children.find(o=>o.material.name==='lit_warm')
assert(pane,'no lit pane');pane.onBeforeRender();assert.equal(pane.material.emissiveIntensity,0)
const state=[];state[17]=1;city.scene.userData.lightState=state;pane.onBeforeRender();assert(pane.material.emissiveIntensity>.3)
// Old shop awnings (colour of sand) at head height go with the house, sand on the ground stays.
const sand=new T.MeshBasicMaterial(),g=new T.BufferGeometry(),flat=(x,y)=>[x,y,1,x+1,y,1,x,y,2]
g.setAttribute('position',new T.Float32BufferAttribute([...flat(-1.2,2.8),...flat(2,.05)],3));g.computeBoundingSphere()
const old=new T.Mesh(g,sand);clear({T,scene:new T.Scene(),ground:()=>0,mats:{sand},chunks:[[old,g.boundingSphere]],batchStreets:true},[[0,0],[6,0],[6,6],[0,6]])
const q=g.attributes.position.array;assert(q[0]===q[3]&&q[3]===q[6],'the awning still hangs');assert(q[9]!==q[12],'sand on the ground is gone')
console.log('PASS dropped kerbs, room on footways, '+lit+' of 200 panes lit, beams, masts and drives')
process.exit(0)
