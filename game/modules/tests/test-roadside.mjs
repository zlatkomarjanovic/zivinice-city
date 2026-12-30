// The buildings along the M-18, the filling stations with their yards, the pink station in
// Željeznička and the halls: old shells out, meshes sound, ground facing up, ways free.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from 'three'
import {streetCut} from './highway.js'
import {bridges} from './bridges.js'
import {prepareFuel,clearRoadside} from './fuel.js'
import {REPLACED,openLevel,strip} from './m18-strip.js'
import {pinkStation,pinkYard} from './pink-station.js'
import {YARDS,stationYards} from './station-yards.js'
import {halls} from './halls.js'
import {frame,inside} from './roadside-kit.js'
globalThis.document??={createElement:()=>({getContext:()=>({fillRect(){},fillText(){},measureText:()=>({width:10})})})}
const {hypot,min,max}=Math,load=n=>JSON.parse(readFileSync(new URL('../Assets/Street/'+n,import.meta.url),'utf8'))
const D=load('world.json'),G=D.grid,rows=D.blocks.map(b=>b[1])
const ground=(x,z)=>{const u=x/20+210,v=z/20+210,i=u|0,j=v|0,a=u-i,b=v-j
 return streetCut(x,z)+(G[j][i]*(1-a)+G[j][i+1]*a)*(1-b)+(G[j+1][i]*(1-a)+G[j+1][i+1]*a)*b}
const roads=structuredClone(D.roads)

// ---- preparation -------------------------------------------------------------------------
prepareFuel(D)
rows.forEach((id,i)=>assert.equal(D.blocks[i][1],id,'rows of D.blocks stay in place'))
for(const id of [...REPLACED,238964241,966829722,966829721,966830328,-4702,-156704])assert(D.retired.has(id),'still there: '+id)
const housing=load('homes.json'),walks=load('sidewalks.json'),land=load('landscape.json')
const area=q=>land.fields.reduce((s,f)=>{for(let i=0;i<f.tri.length;i+=3){const [a,b,c]=f.tri.slice(i,i+3),x=(a[0]+b[0]+c[0])/3,z=(a[1]+b[1]+c[1])/3;if(!q||q(x,z))s+=Math.abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))/2}return s},0)
const logs=(x,z)=>x>664&&x<702&&z>400&&z<464,sum=area(),n0=walks.tri.length
assert(area(logs)>1000,'the map has a crop field where the logs lie')
clearRoadside(D,housing,walks,land)
assert(area(logs)<1,'crops between the logs')
assert(sum-area()<9000,'more of the field gone than the yard')
for(const [i] of housing.links)assert(!D.retired.has(D.blocks[i]?.[1]),'entrance path of a retired house')
assert(walks.tri.length<n0&&walks.tri.length>n0*.98)
{const Y=pinkYard();for(let i=0;i<walks.tri.length;i+=3){const p=[0,1,2].map(k=>[walks.points[walks.tri[i+k]*3]/100,walks.points[walks.tri[i+k]*3+1]/100]);assert(!inside(Y,(p[0][0]+p[1][0]+p[2][0])/3,(p[0][1]+p[1][1]+p[2][1])/3),'raised pavement on the forecourt')}}
// the bench of a station: whole on the plot, gone beyond it
for(const o of Object.values(YARDS))if(o.bench){
 const f=frame(...o.at),h=(u,v,d)=>max(...D.benches.map(b=>b(...f.at(u,v),d)))
 assert(h((o.bench[0]+o.bench[1])/2,5,8)>.8);assert.equal(h(o.bench[0]-3.5,5,8),0);assert.equal(h(o.bench[1]+3.5,5,8),0)
}

// ---- meshes ------------------------------------------------------------------------------
const span=bridges({T,D,scene:new T.Scene(),ground,chunks:[],mats:{road:{},stripe:{},path:{},metal:{},rail:{}},tex:{}})
openLevel(D)
const count={}
function sound(name,r,limit){
 let n=0
 for(const g of r.groups)g.root.traverse(m=>{
  if(!m.isMesh)return
  const key=m.name.split(' | ').at(-1),p=m.geometry.attributes.position,q=m.geometry.attributes.normal;n+=m.geometry.index.count/3
  for(const v of p.array)if(!Number.isFinite(v))assert.fail(name+' has a broken vertex in '+m.name)
  if(key==='asph'||key==='pave')for(let i=0;i<q.count;i++)assert(q.getY(i)>-.5,name+' ground faces down in '+m.name)
 })
 assert(n>1000&&n<limit,name+' '+n+' triangles');count[name]=n
}
const first=D.blocks.length
const shops=strip({T,D,scene:new T.Scene(),ground},span.land);sound('M-18',shops,95000)
const pink=pinkStation({T,D,scene:new T.Scene()},ground);sound('IN VIVO',pink,60000)
const levels=new Map(Object.entries(YARDS).map(([k,o])=>{const f=frame(...o.at);return [k,{level:(u,v)=>ground(...f.at(u,v))+.12}]}))
const yards=stationYards({T,D,scene:new T.Scene()},levels);sound('yards',yards,20000)
const c=load('corridor-graded.json'),tri=[];for(const f of c.facades)for(let i=0;i<f[8].length;i+=3)tri.push(f[8].slice(i,i+3))
const o=(a,b,x,z)=>(b[0]-a[0])*(z-a[1])-(b[1]-a[1])*(x-a[0]),box=tri.map(t=>[min(...t.map(q=>q[0])),max(...t.map(q=>q[0])),min(...t.map(q=>q[1])),max(...t.map(q=>q[1]))])
const paved=(x,z)=>tri.some(([a,b,d],i)=>{const q=box[i];if(x<q[0]||x>q[1]||z<q[2]||z>q[3])return false;const s=[o(a,b,x,z),o(b,d,x,z),o(d,a,x,z)];return s.every(v=>v<.01)||s.every(v=>v>-.01)})
const works=halls({T,D,scene:new T.Scene(),ground},c.facades,paved);sound('halls',works,290000)
assert(works.report.length>=65,'halls '+works.report.length)
assert(new Set(works.report.map(r=>r.type)).size===4,'four building types')
assert(works.report.reduce((s,r)=>s+r.gates,0)>100)

// ---- ways stay free ------------------------------------------------------------------------
// No new solid of the halls, yards or shops stands on the axis of a mapped road. The drive
// over the pink forecourt (1072) is a rough line on the map that cuts the corner of an island.
let steps=0
const fresh=D.blocks.slice(first).filter(([,id])=>/^(m18|pumpa|hala|fuel)-/.test(id)&&!/level/.test(id)).map(([p,id])=>({p,id,b:[min(...p.map(q=>q[0])),max(...p.map(q=>q[0])),min(...p.map(q=>q[1])),max(...p.map(q=>q[1]))]}))
// halls themselves keep their mapped outline, their row carries the number of the map
const own=new Set(works.report.map(r=>'hala-'+r.id))
roads.forEach((r,i)=>{if(r[0]!=='road'||i===1072)return
 for(let k=1;k<r[2].length;k++){const [a,b]=r[2][k-1],[x,z]=r[2][k],n=Math.ceil(hypot(x-a,z-b)/1.5)
  for(let j=0;j<=n;j++){const u=a+(x-a)*j/n,v=b+(z-b)*j/n;steps++;for(const s of fresh)if(!own.has(s.id)&&u>s.b[0]&&u<s.b[1]&&v>s.b[2]&&v<s.b[3])assert(!inside(s.p,u,v),s.id+' stands on road '+i+' at '+[u,v].map(q=>q.toFixed(1)))}}})
console.log('PASS '+REPLACED.length+' shells of the M-18 replaced, '+works.report.length+' halls, '+Object.values(YARDS).length+' station yards, triangles '+Object.entries(count).map(q=>q.join(' ')).join(', ')+', '+steps+' road points free')
