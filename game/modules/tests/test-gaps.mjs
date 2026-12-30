// Guards the repairs of the GAPS round (24 December 2026).
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {full} from './geo-state.mjs'
import {Batch} from './street-building-geo.js'
import {benches,bins,racks,houses} from './gaps.js'
const errors=[],old=console.error;console.error=(...a)=>errors.push(a.join(' '))
const s=await full(),{T,scene,ground}=s,D=s.D||s.city.D
console.error=old
assert(!errors.some(e=>/gaps/.test(e)),errors.filter(e=>/gaps/.test(e)).join('\n'))
// A face whose first corners fall together used to vanish: open roofs.
{const b=new Batch(T,[0,0]);b.poly([[0,1,0],[0,1,0],[4,1,0],[4,1,4],[0,1,4]],'#fff',[0,1,0]);assert(b.triangles===2&&b.n[1]>.99,'face lost with doubled corners')}
const names=new Set();scene.traverse(o=>names.add(o.name))
for(const h of houses)assert(names.has('Zgrada · '+h.name),'missing '+h.name)
const root=scene.getObjectByName('Ulična oprema · II. ulica i Maršala Tita');assert(root,'street furniture missing')
// Furniture stays off every lane and out of every house.
const lane=(x,z)=>{let m=1e9;for(const [k,w,p] of D.roads){if(k!=='road')continue;for(let i=1;i<p.length;i++){const [a,b]=p[i-1],[u,v]=p[i],dx=u-a,dz=v-b,t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)));m=Math.min(m,Math.hypot(a+dx*t-x,b+dz*t-z)-w/2)}}return m}
const inside=(p,x,z)=>{let h=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const [a,b]=p[i],[c,d]=p[j];if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)h=!h}return h}
for(const [x,z] of [...benches,...bins,...racks]){assert(lane(x,z)>1.5,'in a lane '+[x,z]);assert(!D.blocks.some(([p])=>inside(p,x,z)),'in a house '+[x,z])}
// Fences that stood in a lane.
for(const [p,id] of D.blocks)if(/^(school-hall-fence|health-fence|walk-end)/.test(id)){let q=[0,0];for(const [a,b] of p){q[0]+=a/p.length;q[1]+=b/p.length}if(/school-hall-fence|health-fence/.test(id))for(const [a,b] of p)assert(lane(a,b)>-.05,id+' in a lane '+[a,b])}
// Paving tones that glared at noon.
for(const f of ['paving.js','promenade.js','parking.js','sites.js','walk-centre.js','sidewalks.js'])assert(!/(setHex|color:|Color)\(?0xd9dce0/i.test(readFileSync(new URL('./'+f,import.meta.url),'utf8')),f+' uses the glaring stone tone again')
console.log('PASS gaps',houses.length,'houses',benches.length,'benches',bins.length,'bins',racks.length,'stands')
process.exit(0)
