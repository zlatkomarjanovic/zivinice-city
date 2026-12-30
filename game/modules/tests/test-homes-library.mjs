// The house library: 100 different designs, and all family houses of the town built from it.
//   node test-homes-library.mjs            (about half a minute, no browser)
import assert from 'node:assert'
import {createRequire} from 'node:module'
import {base} from './geo-state.mjs'
import {DESIGNS} from './homes-designs.js'
import {buildHouse,makeSink,ringOf} from './homes-form.js'
import {partNames,partData,isPart} from './homes-parts.js'
import {townHouses} from './homes-town.js'
import {existsSync} from 'node:fs'
export async function town(){
 const s=await base(),{D,T,ground}=s,houses=createRequire(import.meta.url)('./boundaries.cjs').readBoundaries().fences.find(f=>f&&f.houses).houses
 const byId=new Map(houses.map(r=>[r[0],r])),blocks=D.blocks,polys=[],cent=[],bb=[],bh=new Map(),bk=(a,b)=>a*4096+b
 blocks.forEach(([p0],i)=>{const p=p0.length>2&&p0[0][0]===p0.at(-1)[0]&&p0[0][1]===p0.at(-1)[1]?p0.slice(0,-1):p0;polys[i]=p;const X=p.map(v=>v[0]),Z=p.map(v=>v[1]);cent[i]=[X.reduce((a,b)=>a+b,0)/p.length,Z.reduce((a,b)=>a+b,0)/p.length];const b=bb[i]=[Math.min(...X),Math.min(...Z),Math.max(...X),Math.max(...Z)];for(let a=Math.floor(b[0]/32);a<=Math.floor(b[2]/32);a++)for(let c=Math.floor(b[1]/32);c<=Math.floor(b[3]/32);c++){const k=bk(a,c);if(!bh.has(k))bh.set(k,[]);bh.get(k).push(i)}})
 const inside=(p,x,z)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const [a,b]=p[i],[u,v]=p[j];if((b>z)!==(v>z)&&x<(u-a)*(z-b)/(v-b)+a)c=!c}return c},near=(x,z)=>bh.get(bk(Math.floor(x/32),Math.floor(z/32)))||[]
 const taken=(x,z,self)=>near(x,z).some(i=>i!==self&&x>=bb[i][0]&&x<=bb[i][2]&&z>=bb[i][1]&&z<=bb[i][3]&&inside(polys[i],x,z))
 const rh=new Map();for(const [kind,w,pts] of D.roads){if(kind!=='road'||w<3)continue;for(let i=1;i<pts.length;i++){const [x,z]=pts[i-1],[u,v]=pts[i];for(let a=Math.floor((Math.min(x,u)-30)/32);a<=Math.floor((Math.max(x,u)+30)/32);a++)for(let b=Math.floor((Math.min(z,v)-30)/32);b<=Math.floor((Math.max(z,v)+30)/32);b++){const k=bk(a,b);if(!rh.has(k))rh.set(k,[]);rh.get(k).push([x,z,u-x,v-z,w/2])}}}
 const roadFor=(x,z)=>{let best=null;for(const [a,b,dx,dz,hw] of rh.get(bk(Math.floor(x/32),Math.floor(z/32)))||[]){const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1))),rx=a+dx*t-x,rz=b+dz*t-z,l=Math.hypot(rx,rz);if(!best||l-hw<best.d)best={d:l-hw,rx,rz,w:hw*2,l:l||1}}return best}
 const entryOf=new Map();for(const r of s.housingData?.links||[])entryOf.set(r[0],{x:r[1],z:r[2],a:r[3],garage:!!(r[10]&4)});for(const r of s.housingData?.doors||[])if(!entryOf.has(r[0]))entryOf.set(r[0],{x:r[1],z:r[2],a:r[3],garage:false})
 const open=new Set(D.openSites),dress=[],tall=new Set();blocks.forEach(([p,id],i)=>{const r=byId.get(id);if(!r||open.has(id)||r[1]!==0&&!(r[1]===2&&Math.hypot(cent[i][0],cent[i][1]+250)>700))return;if(polys[i].length<4||bb[i][2]-bb[i][0]<3.5||bb[i][3]-bb[i][1]<3.5)return;if(r[1]===2)tall.add(i);dress.push(i)})
 const homes=townHouses({T,D,ground,pbr:null,dress,polys,cent,bb,near,inside,byId,entryOf,roadFor,taken,tall})
 return {...s,homes,dress,polys,cent,bb,near,inside,taken,byId}
}
if(process.argv[1].endsWith('test-homes-library.mjs')){
 // ---- the designs ----
 assert.equal(DESIGNS.length,100);assert.equal(new Set(DESIGNS.map(d=>d.name)).size,100)
 const form=d=>JSON.stringify([d.fl,d.roof,d.ridge,d.pitch,d.zabat,d.dor,d.bal,d.log,d.split,d.raw,d.shop,d.stairs,d.porch,d.rail,d.clad,d.wood,d.sur,d.quoin,d.socle,d.gar,d.raise])
 assert.equal(new Set(DESIGNS.map(form)).size,100,'every design has a form of its own, not only a colour')
 assert(new Set(DESIGNS.map(d=>d.type)).size>=12)
 for(const n of partNames())for(const q of partData(n)){assert(q.i.length&&q.p.every(Number.isFinite)&&q.n.every(Number.isFinite),n);assert(Math.max(...q.i)<q.p.length/3,n)}
 // ---- the town ----
 const {homes,dress,ground}=await town(),t0=performance.now(),used=new Set(),parts=new Map();let tris=0,built=0,doors=0,wins=0,low=0,bad=[],farTris=0
 for(const p of homes.plans.values()){
  const S=makeSink(p.ring[0]),r=buildHouse(p,p.design,S);if(!r){bad.push(p.id);continue}
  built++;used.add(p.design.n);if(r.door)doors++;wins+=r.openings.filter(o=>o.kind==='win').length
  for(const [m,g] of Object.entries(S.G)){tris+=g.i.length/3;for(const v of g.p)if(!Number.isFinite(v)){bad.push(p.id+' '+m);break}}
  for(const q of S.parts){parts.set(q.name,(parts.get(q.name)||0)+1);const o=q.o||[q.x,q.y,q.z];if(!o.every(Number.isFinite))bad.push(p.id+' '+q.name)}
 }
 const ms=performance.now()-t0;for(const p of homes.plans.values()){const S=makeSink(p.ring[0]);S.far=true;buildHouse(p,p.design,S);for(const g of Object.values(S.G))farTris+=g.i.length/3}
 for(const n of parts.keys())assert(isPart(n)||existsSync('../Assets/Kit/'+n+'.glb'),'no part '+n)
 console.log({asked:dress.length,built,bad:bad.length,first:bad.slice(0,5),designs:used.size,doors,windows:wins,triangles:Math.round(tris/built),far:Math.round(farTris/built),parts:Math.round([...parts.values()].reduce((a,b)=>a+b,0)/built),seconds:+(ms/1000).toFixed(1),farSeconds:+((performance.now()-t0-ms)/1000).toFixed(1)})
 console.log([...parts].sort((a,b)=>b[1]-a[1]).slice(0,60).map(([k,v])=>k+' '+v).join(', '))
 // ---- neighbours ----
 const L=homes.list.filter(h=>homes.plans.has(h.i)),cells=new Map(),k=(a,b)=>a*8192+b;for(const h of L){const c=k(Math.floor(h.x/60),Math.floor(h.z/60));if(!cells.has(c))cells.set(c,[]);cells.get(c).push(h)}
 let same=0,pairs=0;for(const h of L)for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(const q of cells.get(k(Math.floor(h.x/60)+a,Math.floor(h.z/60)+b))||[])if(q.i>h.i&&Math.hypot(q.x-h.x,q.z-h.z)<40){pairs++;if(homes.plans.get(q.i).design===homes.plans.get(h.i).design)same++}
 console.log({pairsWithin40m:pairs,sameDesign:same,use:homes.used.join(' ')})
 assert.equal(bad.length,0);assert(built>dress.length*.98);assert(used.size===100,'designs in use '+used.size);assert(same<pairs*.004)
 console.log('homes library ok')
}
