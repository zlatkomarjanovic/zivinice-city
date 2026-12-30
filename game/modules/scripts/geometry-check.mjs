// Finds visible geometry faults of the finished town (../Assets/Cooked, as the game shows it) and joins
// them with the audit of the source (world-audit.mjs, ../Deliverables/world-audit.json) and with what the
// running game said (geometry-check-live.mjs, .venv/geo/live.json and walls.bin).
//   node heavy.mjs node geometry-check.mjs [--town] [--only=i,j]
// Writes ../Deliverables/geometry-check.json and VISUAL-QA-REPORT.md. Notes seen in pictures: .venv/geo/seen.json.
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {Worker} from 'node:worker_threads'
import where from './engine/cook/where.cjs'
const {floor,hypot,max,min,round,abs}=Math,json=f=>JSON.parse(readFileSync(f,'utf8'))
const began=Date.now(),city=json(where.city+'city.json'),rows=json(where.city+'mat/materials.json').rows
const live=existsSync('.venv/geo/live.json')?json('.venv/geo/live.json'):null
const kind=new Uint8Array(65536).fill(4),names=[];for(const r of rows){names[r.id]=r.name;kind[r.id]=r.class==='asphalt'||r.class==='marking'?1:r.class==='paving'?2:/^(grass|soil|gravel)$/.test(r.class)?3:r.class==='glass'?5:4}
const only=process.argv.find(a=>a.startsWith('--only='))?.slice(7).split(',').map(Number)
const TOWN=[-1060,-1460,920,1140],inTown=(x,z)=>x>TOWN[0]&&x<TOWN[2]&&z>TOWN[1]&&z<TOWN[3]
let queue=city.tiles.filter(t=>t.level===0).map(t=>[t.i,t.j]).filter(([i,j])=>only?i===only[0]&&j===only[1]:inTown(i*128+64,j*128+64)||!process.argv.includes('--town'))
const data={dir:where.city,kind,names,houses:'public-data/houses.dat',boxes:city.protos.list.map(p=>({name:p.name,box:p.box})),files:city.tiles.map(t=>[t.level+'_'+t.i+'_'+t.j,t.file]),
 wallsFile:live?.walls?'.venv/geo/walls.bin':null,walls:live?.walls,blocks:live?.D.blocks.map(b=>b[0])}
const found=[],doors=[],errors=[];let tiles=0
await Promise.all(Array.from({length:min(4,queue.length)},()=>new Promise((ok,no)=>{
 const w=new Worker(new URL('./geometry-check-tiles.mjs',import.meta.url),{workerData:data,resourceLimits:{maxOldGenerationSizeMb:900}})
 const next=()=>{const q=queue.pop();if(q)w.postMessage(q);else{w.terminate();ok()}}
 w.on('message',m=>{tiles++;if(m.error)errors.push(m.error);found.push(...m.out);doors.push(...m.doors);next()});w.on('error',no);next()
})))
// ---- can one get there? Flood over the collision of the game, from the start of the visit.
const places=[]
if(live?.walls){
 const {x0,z0,w,h,step}=live.walls,bits=readFileSync('.venv/geo/walls.bin'),got=new Uint8Array(w*h),st=new Int32Array(w*h);let n=0
 const cell=(x,z)=>{const i=floor((x-x0)/step),j=floor((z-z0)/step);return i<0||j<0||i>=w||j>=h?-1:j*w+i},free=k=>!(bits[k>>3]>>(k&7)&1)
 const s=cell(134,-288);got[s]=1;st[n++]=s
 while(n){const k=st[--n],x=k%w;for(const q of [x?k-1:-1,x<w-1?k+1:-1,k-w,k+w])if(q>=0&&q<got.length&&!got[q]&&free(q)){got[q]=1;st[n++]=q}}
 const near=(x,z,r)=>{let best=1e9;for(let dz=-r;dz<=r;dz+=step)for(let dx=-r;dx<=r;dx+=step){const k=cell(x+dx,z+dz);if(k>=0&&got[k])best=min(best,hypot(dx,dz))}return best}
 for(const [name,x,z] of live.D.places){if(!inTown(x,z))continue;const d=near(x,z,6);places.push([name,x,z,d]);if(d>1.5)found.push({cat:'PLACE_CLOSED',x:round(x*10)/10,z:round(z*10)/10,size:min(d,6),unit:'m',what:`"${name}": the nearest spot one can walk to is ${d>6?'more than 6':d.toFixed(1)} m away`})}
 // Front of a house door: 1 m out of the leaf on either side, the outside is the one with room.
 let tried=0,shut=0
 for(const [x,y,z,nx,nz,name] of doors){if(!inTown(x,z))continue;tried++;const d=min(near(x+nx*1.2,z+nz*1.2,1),near(x-nx*1.2,z-nz*1.2,1));if(d>1.5){shut++;found.push({cat:'DOOR_CLOSED',x:round(x*10)/10,z:round(z*10)/10,size:1,unit:'',what:`${name}: nobody can get within 2 m of it`})}}
 let open=0,all=0;for(let k=0;k<got.length;k++)if(free(k)){all++;open+=got[k]}
 console.log(`walk: ${(open/all*100).toFixed(1)} % of the free ground is connected with the start, ${tried} doors tried, ${shut} closed, ${places.length} places, ${places.filter(p=>p[3]>1.5).length} closed`)
 found.meta={open:open/all,tried,shut}
}
// Collision of something the game draws itself (fountain, fence, train): the scene has a box there.
if(live){const own=live.scene.filter(o=>o.on&&o.box&&o.box[4]-o.box[1]>.4&&o.box[4]-o.box[1]<40&&(o.box[3]-o.box[0])*(o.box[5]-o.box[2])<2500)
 for(let k=found.length;k--;){const f=found[k];if(f.cat==='WALL_UNSEEN'&&own.some(o=>f.x>o.box[0]-1&&f.x<o.box[3]+1&&f.z>o.box[2]-1&&f.z<o.box[5]+1))found.splice(k,1)}}
// ---- what the source audit says
const audit=existsSync('../Deliverables/world-audit.json')?json('../Deliverables/world-audit.json'):{faults:[]}
const fitted=new Set()
for(const t of audit.faults)found.push({...t,src:1})
// ---- how visible: size, and how near the walked places of the town
const W={HOUSE_ROAD:90,TILE_HOLE:80,HOLE:60,BUILD_BUILD:35,PART_ROAD:45,FENCE_ROAD:55,TREE_ROAD:55,FENCE_DRIVE:30,HOUSE_WALK:35,GRASS_ASPHALT:40,DOUBLE:18,DOUBLE_OBJ:18,TILE_TWICE:16,ZFIGHT:14,FLOAT:20,SUNK:8,ASPHALT_ON_WALK:25,
 GRASS_ISLAND:15,GRASS_PAVING:18,GRASS_HOUSE:18,POLE_HOUSE:25,POLE_ROAD:50,TREE_HOUSE:25,WALK_ON_ROAD:12,FENCE_WALK:28,CAR_HOUSE:35,CAR_CAR:22,CAR_ROAD:14,CAR_WALK:14,WALL_UNSEEN:16,WALL_OPEN_LIVE:10,SOLID_ONLY:30,PLACE_CLOSED:60,
 DOOR_CLOSED:6,DOOR_BLOCKED:8,NO_ACCESS:12,DOOR_NOPATH:4,DOOR_HIGH:4,LEVEL_POP:8,TILE_RIM:1,WALK_END:12,ZEBRA_GRASS:22,ZEBRA_SHORT:10,GATE_NOPATH:8,TREE_PARKING:12,POLE_PARKING:10,TREE_WALK:14,SEAT_HOUSE:12,WALL_OPEN:2,STEP:4,EDGE_HIGH:5,WEDGE:4,FLIPPED:8}
const G={G01:['BUILD_BUILD','DOUBLE_OBJ'],G02:['BUILD_BUILD'],G03:['HOUSE_ROAD','PART_ROAD','HOUSE_WALK'],G04:['FENCE_ROAD','FENCE_WALK','FENCE_DRIVE'],G05:['POLE_ROAD','POLE_HOUSE','POLE_PARKING'],G06:['WALK_END','WALK_ON_ROAD','STEP','ZEBRA_GRASS'],G07:['HOLE','TILE_HOLE','SLIVER','GRASS_PAVING','WEDGE'],
 G08:['GRASS_ASPHALT','GRASS_ISLAND','ASPHALT_ON_WALK'],G09:['FLOAT','SUNK'],G10:['DOUBLE','DOUBLE_OBJ','TILE_TWICE'],G11:['ZFIGHT'],G12:['ZEBRA_SHORT','ZEBRA_GRASS','ZEBRA_CUT'],G13:['LEVEL_POP','TILE_HOLE','TILE_RIM'],G14:['WALL_UNSEEN','WALL_OPEN_LIVE','SOLID_ONLY','WALL_OPEN'],G15:['DOOR_BLOCKED','DOOR_HIGH','DOOR_NOPATH','GATE_NOPATH'],G16:['PLACE_CLOSED','DOOR_CLOSED','NO_ACCESS']}
const spot=(live?.D.places||[]).filter(p=>inTown(p[1],p[2]))
for(const f of found){let d=1e9,p='';for(const [n,x,z] of spot){const e=hypot(x-f.x,z-f.z);if(e<d){d=e;p=n}}f.near=p;f.far=round(d);f.score=round((W[f.cat]??3)*Math.sqrt(max(.2,f.size||1))*(d<60?2:d<200?1.3:1)*(inTown(f.x,f.z)?1:.15)*10)/10}
found.sort((a,b)=>b.score-a.score)
const count={};for(const f of found){const c=count[f.cat]??=[0,0];c[0]++;if(inTown(f.x,f.z))c[1]++}
const seen=existsSync('.venv/geo/seen.json')?json('.venv/geo/seen.json'):[]
const noteOf=f=>seen.find(s=>s.cat===f.cat&&hypot(s.x-f.x,s.z-f.z)<(s.r||3))
writeFileSync('../Deliverables/geometry-check.json',JSON.stringify({when:new Date().toISOString(),cook:where.sourceOf(where.city),tiles,count,walk:found.meta,places,errors,faults:found}))
writeFileSync('.venv/geo/doors.json',JSON.stringify(doors))
console.log(`${tiles} squares, ${found.length} findings, ${errors.length} errors, ${((Date.now()-began)/1e3).toFixed(0)} s`);for(const e of errors.slice(0,3))console.log(e)
console.log(Object.entries(count).sort((a,b)=>b[1][1]-a[1][1]).map(([k,v])=>k+' '+v.join('/')).join(', '))
const {report}=await import('./geometry-check-report.mjs');report({found,count,G,seen,noteOf,live,places,inTown,walk:found.meta,tiles,cook:where.sourceOf(where.city)})
