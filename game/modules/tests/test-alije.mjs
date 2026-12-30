// Ulica Alije Izetbegovica against the film of 28 September 2024: the pavement stays off the carriageway and out of
// the side streets, the blocks have the storeys seen, nothing placed by hand stands inside a house.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {point,locate} from './alije-data.js'
import {walks,aprons,apronAt,forecourts} from './alije-roads.js'
import {openRows,openPieces,drift} from './alije-ground.js'
import {pylons,items,tables,fridges} from './alije-dress.js'
const D=JSON.parse(readFileSync(new URL('../Assets/Street/world.json',import.meta.url))),{hypot,min,max,abs,sign}=Math
const files=await Promise.all([1,2,3,4,5].map(n=>import('./alije-'+n+'-data.js')))
const dist=(x,z,[a,b],[c,d])=>{const dx=c-a,dz=d-b,t=max(0,min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)));return hypot(a+dx*t-x,b+dz*t-z)}
const road=(x,z)=>{let d=1e9;for(const [k,w,p] of D.roads)if(k==='road')for(let j=1;j<p.length;j++)d=min(d,dist(x,z,p[j-1],p[j])-w/2);return d}
const inside=(P,x,z)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const [a,b]=P[i],[u,v]=P[j];if((b>z)!==(v>z)&&x<(u-a)*(z-b)/(v-b)+a)c=!c}return c}
// nothing flat and without a pattern is left for roadkit.js
assert.equal(aprons.length,0)
// 1. pavement
const rows=openRows(D.roads),shift=drift(D.roads);let laid=0
walks.forEach((w,k)=>{
 assert(abs(w.inner)>=3.7&&abs(w.outer)>abs(w.inner))
 rows[k].forEach((ok,i)=>{if(!ok)return;laid++
  const m=w.from+(i+.5)*.5
  for(let o=abs(w.inner)+sign(w.inner)*shift(m);o<=min(abs(w.outer),8);o+=.5){const p=point(m,sign(w.inner)*o);assert(road(p.x,p.z)>.05,`pavement at ${m}/${o*sign(w.inner)} lies on a road, `+road(p.x,p.z).toFixed(2))}
 })
 const m=(w.from+w.to)/2,p=point(m,(w.inner+w.outer)/2);assert(apronAt(p.x,p.z),'generic pavement is dropped at '+m)
})
assert(laid*.5>780,'metres of pavement '+laid*.5)
for(const f of forecourts)for(const [a,b] of openPieces(D.roads,f))assert(b>a&&a>=f.from&&b<=f.to+.01)
// 2. storeys and colours read off the film
const all=files.flatMap(f=>f.buildings),by=id=>all.find(b=>b.id===id),called=n=>all.find(b=>b.name===n)
assert.equal(called('White seven-storey block above the glass front').floors,7)
for(const id of [238961862,238961861])assert.equal(by(id).floors,6)
assert.equal(by(238964227).floors,6);assert.equal(by(238982418).floors,5)
assert.equal(all.filter(b=>b.type==='kiosk').length>=14,true)
for(const word of ['Boutique SEMCO','dilVin','Pekara','iNovine','SAMMY'])assert(JSON.stringify(all).includes(word),word)
// 3. free-standing houses and kiosks: off the road, none in another
const own=files.slice(0,3).flatMap(f=>f.buildings).filter(b=>Array.isArray(b.footprint))
for(const b of own)for(const [x,z] of b.footprint)assert(road(x,z)>.5,b.name+' reaches the carriageway '+road(x,z).toFixed(2))
const mid=P=>P.reduce((s,q)=>[s[0]+q[0]/P.length,s[1]+q[1]/P.length],[0,0])
for(const a of own)for(const b of own)if(a!==b&&a.type!=='canopy'&&b.type!=='canopy')assert(!inside(b.footprint,...mid(a.footprint)),a.name+' stands in '+b.name)
// 4. furniture
const solid=own.filter(b=>b.type!=='canopy')
for(const [m,o,n] of [...pylons.map(p=>[p.m,p.off,p.text]),...items.map(p=>[p.m,p.off,p.asset]),...fridges.map(p=>[p.m,p.off,'fridge']),...tables.map(t=>[...t,'table'])]){
 const p=point(m,o);assert(road(p.x,p.z)>.5,n+' at '+m+' stands on a road');for(const b of solid)assert(!inside(b.footprint,p.x,p.z),n+' at '+m+' stands in '+b.name)
}
for(const f of files.slice(1,3))for(const t of f.trees){const m=t.m??t.metres,o=t.off??t.offset,p=point(m,o);for(const b of solid)assert(!inside(b.footprint,p.x,p.z),'tree at '+m+' stands in '+b.name)}
console.log('Alije:',laid*.5,'m of pavement,',own.length,'free-standing,',all.length,'buildings')
// 5. the real builder: every surface faces up, the northern pavement is there and walkable, stones stay inside the street
{
 const T=await import('three'),{createCanvas}=await import('@napi-rs/canvas'),{pavement,height}=await import('./alije-ground.js')
 const before=globalThis.document;globalThis.document={createElement:()=>createCanvas(2,2)}
 const scene=new T.Scene();pavement({T,scene,ground:()=>0,D,pbr:null})
 let down=0,faces=0,stones=0
 const A=new T.Vector3(),B=new T.Vector3(),C=new T.Vector3()
 scene.traverse(o=>{
  if(o.isInstancedMesh){if(o.name==='Ivičnjaci')stones+=o.count;return}
  if(!o.isMesh)return
  const p=o.geometry.attributes.position,ix=o.geometry.index,n=ix?ix.count:p.count,at=k=>ix?ix.getX(k):k
  for(let k=0;k<n;k+=3){A.fromBufferAttribute(p,at(k));B.fromBufferAttribute(p,at(k+1)).sub(A);C.fromBufferAttribute(p,at(k+2)).sub(A);const y=B.cross(C).y;if(Math.abs(y)<1e-6)continue;faces++;if(y<0)down++}
 })
 assert(faces>500,'surfaces '+faces);assert.equal(down,0,'faces turned down '+down+' of '+faces);assert(stones>800,'kerb stones '+stones)
 for(const [m,o] of [[20,5],[55,6],[100,6],[20,-7],[80,-7]]){const p=point(m,o);assert(height(p.x,p.z)>.3,`no pavement to walk on at ${m}/${o}`)}
 globalThis.document=before
 console.log('Alije builder:',faces,'faces up,',stones,'kerb stones')
}
