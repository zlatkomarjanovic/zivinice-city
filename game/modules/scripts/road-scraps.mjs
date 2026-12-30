// Scraps of the old mapped footpaths beside the new streets. The base mesh draws footpaths as
// their own faces. Where a street now runs with round corners, a few of them were left as white
// wedges of one to ten square metres in the grass, joined to nothing.
//   node road-scraps.mjs           writes ../Assets/Street/road-scraps.json
//   node road-scraps.mjs --print   list only
// Rule: a group of joined path faces under 10 m2, less than 1 m from the asphalt, and more than
// 1.5 m from every building (a short walk to a door stays). road-overrides.js leaves them out.
import {writeFileSync} from 'node:fs'
import {full,ASSETS} from './geo-state.mjs'
import {join} from 'node:path'
globalThis.breathe??=async()=>{}
const {hypot,min,max,abs,round,floor}=Math
globalThis.ZV_SCRAPS=false
const state=await full(),kerb=state.scope.roadFit.laid,C=12,cells=new Map(),T=[],at=new Map()
for(const [p] of state.D.blocks)p.forEach((q,i)=>{const r=p[(i+1)%p.length],n=max(1,hypot(r[0]-q[0],r[1]-q[1])/3|0);for(let k=0;k<n;k++){const x=q[0]+(r[0]-q[0])*k/n,z=q[1]+(r[1]-q[1])*k/n,c=floor(x/C)*8192+floor(z/C);if(!cells.has(c))cells.set(c,[]);cells.get(c).push([q,r])}})
const wall=(x,z)=>{let d=9;for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const [[a,b],[e,f]] of cells.get((floor(x/C)+i)*8192+floor(z/C)+j)||[]){const u=e-a,v=f-b,t=max(0,min(1,((x-a)*u+(z-b)*v)/(u*u+v*v||1)));d=min(d,hypot(a+u*t-x,b+v*t-z))}return d}
for(const [o] of state.chunks)if(o.material.name==='path'){const p=o.geometry.attributes.position,ix=o.geometry.index,m=ix?ix.count:p.count;for(let i=0;i<m;i+=3)T.push([0,1,2].map(q=>{const a=ix?ix.getX(i+q):i+q;return [p.getX(a),p.getZ(a)]}))}
const par=T.map((_,i)=>i),find=a=>{while(par[a]!==a)a=par[a]=par[par[a]];return a}
T.forEach((t,i)=>t.forEach(q=>{const k=round(q[0]*50)+','+round(q[1]*50),j=at.get(k);if(j===undefined)at.set(k,i);else par[find(i)]=find(j)}))
const groups=new Map();T.forEach((t,i)=>{const r=find(i),c=groups.get(r)||{a:0,g:9,w:9,t:[]};c.a+=abs((t[1][0]-t[0][0])*(t[2][1]-t[0][1])-(t[1][1]-t[0][1])*(t[2][0]-t[0][0]))/2;for(const q of t){c.g=min(c.g,kerb.gap(...q));c.w=min(c.w,wall(...q))}c.t.push(t);groups.set(r,c)})
const out=[...groups.values()].filter(c=>c.a<10&&c.g<1&&c.w>1.5)
console.log(groups.size,'groups of path faces,',out.length,'scraps,',round(out.reduce((s,c)=>s+c.a,0)),'m2,',out.reduce((s,c)=>s+c.t.length,0),'faces;',out.slice(0,8).map(c=>c.t[0][0].map(v=>round(v)).join()+' '+c.a.toFixed(1)).join(' | '))
if(!process.argv.includes('--print'))writeFileSync(join(ASSETS,'Street','road-scraps.json'),JSON.stringify(out.flatMap(c=>c.t.filter(t=>abs((t[1][0]-t[0][0])*(t[2][1]-t[0][1])-(t[1][1]-t[0][1])*(t[2][0]-t[0][0]))>.0004).map(t=>t.flat().map(v=>round(v*1000)/1000)))))
