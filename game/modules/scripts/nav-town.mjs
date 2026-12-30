// What a walker may step on in the whole town, for the bake (nav-bake.mjs) and its test.
// The rules are not written a second time: blocked() and walkable() are cut out of app.js and
// run on the town of geo-state.mjs. Fences are only pictures for the player (he passes them),
// a resident should not, so they come in here as lines of their own (yard-check.mjs).
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {join} from 'node:path'
import {full,SOURCE} from './geo-state.mjs'
import {kerbs} from './road-surface.js'
import {yardState,grid,inPoly} from './yard-check.mjs'
import {AREA} from './nav-format.js'
const {hypot,floor,ceil,min,max,abs,PI}=Math
const PAVED=['hall','market','markana','skolaWalk','omegaBlock','tcOmega','firstBlock','lastBlock','walkFilm','parkWalk','trgovina','eastSide','art','parkArea','works','konjuh','parish','railway','walks','mainStreet','strip','campus','court','district','yards']
const off=(l,x,z)=>{const dx=l.b[0]-l.a[0],dz=l.b[1]-l.a[1],t=max(0,min(1,((x-l.a[0])*dx+(z-l.a[1])*dz)/(dx*dx+dz*dz||1)));return hypot(l.a[0]+dx*t-x,l.a[1]+dz*t-z)}
export async function navTown(){
 const s=await full({want:[...new Set([...PAVED,'waterways','mall','span'])]}),{D,T,span,walks,crossing,housingData}=s
 const lines=readFileSync(join(SOURCE,'app.js'),'utf8').split(/\r?\n/)
 const cut=(from,to)=>{const a=lines.findIndex(l=>l.startsWith(from)),b=to?lines.findIndex((l,i)=>i>a&&l.startsWith(to)):a+1;if(a<0||b<0)throw Error('nav-town: app.js no longer has the line "'+(a<0?from:to)+'"');return lines.slice(a,b).join('\n')}
 const load=f=>import(pathToFileURL(join(SOURCE,f)).href)
 const {pavingHeight}=await load('civic-walk.js'),{crossings}=await load('alije-roads.js'),{point}=await load('alije-data.js'),site=/import\s*\{[^}]*\bsite\b[^}]*\}\s*from\s*'\.\/([^']+)'/.exec(lines.join('\n'))
 const names={D,Pi:PI,pavingHeight,furnishings:s.furnishings||{placements:[]},mall:s.mall,hall:s.hall,court:s.court,railway:s.railway}
 if(site)names.site=(await load(site[1])).site
 for(const n of PAVED)names[n]=s[n]?.paved||n==='hall'||n==='court'||n==='railway'||n==='mainStreet'?s[n]||{}:{paved:()=>false}
 names.crossing=crossing;for(const n of ['hall','court','railway'])names[n]=s[n]
 const code='let driving=false,openings=null,inside=null\n'+cut('const solids=new Map()','let parkedM4')+'\nlet parkedM4=null\n'+cut('// Occupy fitted','const streetSigns')+'\n'+cut('function flatten(','function blocked(')+'\n'+cut('function blocked(','function safe(')+'\n'+cut('const walkable=')+'\nreturn {blocked,walkable,solids,cell}'
 const own=new Function(...Object.keys(names),code)(...Object.values(names)),{blocked,walkable}=own
 // ---- fences and gates
 const fences=grid(8),pieces=[],put=(l,r)=>{l.r=r;pieces.push(l);const q=r+.8;fences.add(l,min(l.a[0],l.b[0])-q,min(l.a[1],l.b[1])-q,max(l.a[0],l.b[0])+q,max(l.a[1],l.b[1])+q)}
 const quiet=console.error;console.error=()=>{}
 let yard={lines:[]};try{yard=await yardState(s)}finally{console.error=quiet}
 for(const l of yard.lines)if(!l.gate)put({a:l.a,b:l.b,kind:l.kind},.05)
 // The short walls beside the gates of the drives (homes.js).
 for(const [,x,z,angle,step,rx,rz,w,,,,gate,left,right] of housingData.links)if(gate>0){
  const ex=x+Math.cos(angle)*step,ez=z+Math.sin(angle)*step,L=hypot(rx-ex,rz-ez)||1,ux=(rx-ex)/L,uz=(rz-ez)/L,gx=rx-ux*gate,gz=rz-uz*gate
  for(const [side,m] of [[-1,left],[1,right]])if(m){const o=side*(w*.5+.32),e=o+side*m;put({a:[gx+o*uz,gz-o*ux],b:[gx+e*uz,gz-e*ux],kind:'gate wall'},.1)}
 }
 // The mapped fences as they were built: the lowest rail of every piece.
 const M=new T.Matrix4(),e=M.elements
 s.scene.traverse(o=>{if(!o.isInstancedMesh||o.name!=='Ograde · OSM')return
  for(let i=0;i<o.count;i++){o.getMatrixAt(i,M);const l=hypot(e[4],e[5],e[6]);if(hypot(e[0],e[1],e[2])>.03&&hypot(e[0],e[1],e[2])<.05&&abs(e[5])<l*.7)put({a:[e[12]-e[4]/2,e[14]-e[6]/2],b:[e[12]+e[4]/2,e[14]+e[6]/2],kind:'mapped'},.04)}})
 const fenced=(x,z,r)=>{for(const l of fences.at(x,z))if(off(l,x,z)<l.r+r)return true;return false}
 // ---- houses, for "yard" and for the test
 const houses=grid(16),open=new Set(D.openSites),R=11
 for(const [p,id] of D.blocks){if(open.has(id)||p.length<3)continue;const xs=p.map(q=>q[0]),zs=p.map(q=>q[1]);houses.add({p,id,b:[min(...xs),min(...zs),max(...xs),max(...zs)]},min(...xs)-R,min(...zs)-R,max(...xs)+R,max(...zs)+R)}
 const inHouse=(x,z)=>houses.at(x,z).some(h=>x>h.b[0]&&x<h.b[2]&&z>h.b[1]&&z<h.b[3]&&inPoly(h.p,x,z))
 const homely=(x,z)=>houses.at(x,z).some(h=>x>h.b[0]-R&&x<h.b[2]+R&&z>h.b[1]-R&&z<h.b[3]+R)
 // Trunks outside the paving. On paving the town may have moved the tree.
 const trunks=grid(8);for(const [x,z] of D.trees)trunks.add([x,z],x-.4,z-.4,x+.4,z+.4)
 // ---- rails
 const rails=grid(16);for(const [kind,,p] of D.roads)if(kind==='rail')for(let i=1;i<p.length;i++)rails.add({a:p[i-1],b:p[i]},min(p[i-1][0],p[i][0])-3,min(p[i-1][1],p[i][1])-3,max(p[i-1][0],p[i][0])+3,max(p[i-1][1],p[i][1])+3)
 const kerb=kerbs.get(D.roads),wet=s.waterways?.wet||(()=>false)
 // What the ground is: 0 nothing for feet, else AREA. low: on the ground, not on the deck above it.
 const zebra=grid(16);for(const c of crossings){const p=point(c.metres,0);zebra.add({m:c.metres},p.x-12,p.z-12,p.x+12,p.z+12)}
 const onZebra=(x,z)=>zebra.at(x,z).some(({m})=>{const p=point(m,0),q=point(m,1),u=q.x-p.x,v=q.z-p.z,l=hypot(u,v)||1,a=((x-p.x)*u+(z-p.z)*v)/l,b=((x-p.x)*v-(z-p.z)*u)/l;return abs(a)<10&&abs(b)<1.9})
 function area(x,z){
  // The footways of the game count their streets as paved too, so the asphalt is asked first.
  if(crossing.paved(x,z)?!crossing.isFootway(x,z):kerb.gap(x,z)<0)return onZebra(x,z)?AREA.crossing:AREA.street
  if(walkable(x,z))return AREA.paved
  for(const t of trunks.at(x,z))if((t[0]-x)**2+(t[1]-z)**2<.1)return 0
  for(const l of rails.at(x,z))if(off(l,x,z)<2)return AREA.rail
  return homely(x,z)?AREA.yard:AREA.open
 }
 return {s,D,span,ground:s.ground,blocked,walkable,wet,area,fenced,inHouse,pieces,fences,kerb,trunks:D.trees,land:(x,z)=>span.land(x,z),off}
}
