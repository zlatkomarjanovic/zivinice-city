// World geometry audit: looks at the FINISHED town, triangle by triangle, and lists what is wrong
// with it (BRIEF-MASTER.md section 04). Categories, limits and use: WORLD-AUDIT.md, bottom part.
//
//   node heavy.mjs node world-audit.mjs                    dump of the cook in use (cooked.json), whole map
//   --raw=<dir>            another dump with scene.json and geo.bin (world-audit-live.mjs makes one of the source)
//   --compare=<old.json>   what is solved, what remains, what is new since that report
//   --area=x0,z0,x1,z1     only this part          --only=HOUSE_ROAD,WEDGE   only these categories
//   --out=<dir> --no-files --threads=4 --notes     --notes also writes the lists of the teams
//   --map=x,z[,size]       the classes of the ground from above as a picture, with the faults on it
//   --from=<json>          write the reports and lists again without a new run
//   --probe=x,z            every surface over this point, highest first
import {readFileSync,writeFileSync,existsSync,mkdirSync,readdirSync} from 'node:fs'
import {join} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads'
import {loadDump,tileIndex,C,NAME} from './world-audit-load.mjs'
import {Tile,TILE,CELL,PAD,W,L} from './world-audit-tile.mjs'
import {check,COARSE} from './world-audit-checks.mjs'
import {Grid,box,ring,area,centroid,apart,clip,width} from './geo-math.mjs'
import where from './engine/cook/where.cjs'
const {floor,ceil,min,max,abs,hypot,round,sqrt}=Math
export const TOWN=[-1060,-1460,920,1140],MAP=[-4096,-3072,4096,3072]
const here=n=>fileURLToPath(new URL(n,import.meta.url))

// category: [title, team that usually repairs it, weight, size that counts as full, what to do]
export const CATS={
 HOUSE_ROAD:['Building in the carriageway','roads',100,1.5,'move the road line or cut the footprint (road-overrides, refit-lots, homes)'],
 HOUSE_WALK:['Building on a footway','roads',70,1.2,'lead the footway around the building or take the building back'],
 BUILD_BUILD:['Buildings through each other','homes',75,12,'remove the map row that the module replaces, or cut the footprints'],
 PART_ROAD:['Built part in the carriageway','roads',70,1.5,'take the part back behind the kerb'],
 SOLID_ROAD:['Invisible wall on the carriageway','roads',90,4,'remove the footprint from D.blocks or open it'],
 FENCE_ROAD:['Fence in the carriageway','homes',85,1,'end the fence at the kerb'],
 GATE_ROAD:['Gate in the carriageway','homes',85,1,'move the gate to the plot line'],
 FENCE_WALK:['Fence across a footway','homes',80,2,'interrupt the fence or move it to the edge of the footway'],
 FENCE_HOUSE:['Fence runs through a building','homes',45,2.5,'end the fence at the wall'],
 FENCE_DRIVE:['Fence closes a paved entrance','homes',55,2.5,'put a gate there or leave it open'],
 FENCE_GAP:['Hole in a fence','homes',35,1.5,'close the row, set a post'],
 FENCE_END:['Fence ends in the open','homes',30,2.5,'lead the fence to the wall, the gate or the next fence'],
 GATE_NOPATH:['Gate without a path','homes',30,3,'pave the way through the gate or take the gate out'],
 POLE_ROAD:['Pole or sign in the carriageway','light',90,1,'move behind the kerb'],
 POLE_PARKING:['Pole in the middle of parking asphalt','light',50,3,'move to the edge or give it an island with a kerb'],
 POLE_HOUSE:['Pole or sign in a building','light',60,1,'move or remove'],
 POLE_WALK:['Pole leaves too little of the footway','light',45,.8,'move to the edge of the footway'],
 SEAT_ROAD:['Bench, bin or stand in the carriageway','roads',85,1,'move behind the kerb'],
 SEAT_HOUSE:['Bench or bin in a building','roads',55,1,'move or remove'],
 SEAT_WALK:['Bench, bin or kiosk blocks a footway','roads',50,.8,'move to the edge, leave 1.2 m'],
 TREE_ROAD:['Tree in the carriageway','roads',90,1,'remove or move'],
 TREE_PARKING:['Tree in asphalt without a bed','roads',35,2,'give it a tree pit with a kerb'],
 TREE_HOUSE:['Tree in a building','homes',60,1.5,'remove'],
 TREE_WALK:['Tree leaves too little of the footway','roads',40,.8,'move to the edge or widen'],
 FLOAT:['Floats above the ground','homes',55,.6,'take the height from ground(x,z) or from the surface below'],
 SUNK:['Sunk into the ground','homes',45,.6,'take the height from the surface on top'],
 DOOR_BLOCKED:['Entrance blocked','homes',70,1,'keep 1.2 m in front of the door free'],
 DOOR_HIGH:['Door above the ground without steps','homes',60,1,'build steps or lower the door'],
 DOOR_NOPATH:['Door opens onto bare grass','homes',30,1,'lead a path to it'],
 NO_ACCESS:['Building without any path','homes',35,120,'lead a path to the door'],
 STAIRS_WALL:['Stairs into a wall','homes',60,2,'turn or remove the stairs'],
 WALK_END:['Footway ends in nothing','roads',60,2,'connect it to the next way or end it at a door'],
 ZEBRA_GRASS:['Crossing into the grass','roads',75,1,'pave the landing or move the crossing'],
 ZEBRA_WALL:['Crossing into a fence or a wall','roads',85,.6,'move the crossing or open the fence'],
 ZEBRA_SHORT:['Crossing does not reach the kerb','roads',45,5,'paint it to the kerb'],
 ASPHALT_ON_WALK:['Asphalt over a footway','roads',50,12,'cut the asphalt at the footway'],
 WALK_ON_ROAD:['Footway inside the carriageway','roads',60,10,'cut the footway at the kerb line'],
 GRASS_ASPHALT:['Grass over asphalt','roads',70,8,'cut the lawn at the edge of the asphalt'],
 GRASS_PAVING:['Grass over paving','roads',55,10,'cut the lawn at the edge of the paving'],
 GRASS_ISLAND:['Scrap of grass in the asphalt','roads',55,6,'asphalt it or make an island with a kerb'],
 GRASS_HOUSE:['Lawn inside a building','homes',60,20,'cut the lawn under the floor'],
 ZFIGHT:['Two surfaces at the same height','roads',60,15,'cut one of them, or 2 cm apart'],
 ZFIGHT_WALL:['Two walls in one plane','homes',55,12,'remove the wall behind, or 3 cm apart'],
 DOUBLE:['The same surface twice','roads',35,30,'remove one of them'],
 DOUBLE_OBJ:['The same object twice','homes',30,10,'remove one of them'],
 HOLE:['Hole in the ground','roads',85,2,'close it'],
 SLIVER:['Narrow strip of ground between paved surfaces','roads',45,12,'pave it, or a green strip of at least 1.2 m with kerbs'],
 STEP:['Step between two walkable surfaces','roads',55,.5,'bring them to one height or build a kerb or steps'],
 EDGE_HIGH:['High bare edge between lawn and paving','roads',35,.8,'slope the lawn up or build a wall'],
 WEDGE:['Surface ends in a sharp point','roads',50,5,'round the corner, end the surface square'],
 FLIPPED:['Surface faces down','roads',60,10,'turn its faces'],
 EMPTY:['Empty urban ground','homes',60,1500,'give it a purpose: planting with an edge, yard, parking with bays, path'],
 CAR_ROAD:['Parked car blocks the carriageway','bingo',55,1.5,'park it in a bay'],
 CAR_WALK:['Parked car blocks a footway','bingo',55,.8,'park it in a bay'],
 CAR_HOUSE:['Parked car in a building','bingo',70,.5,'remove'],
 CAR_GRASS:['Car on the lawn','bingo',25,1,'give it a bay or remove it'],
 CAR_DOOR:['Parked car blocks a door','bingo',50,1,'move it'],
 CAR_CAR:['Two parked cars in each other','bingo',55,.4,'remove one'],
 SOLID_ONLY:['Invisible wall','homes',50,25,'remove the footprint or build the wall'],
 WALL_OPEN:['Wall without collision','homes',25,15,'add the footprint to D.blocks']
}
// Who repairs what a module builds. Modules of the whole town belong to the team of the category,
// or to the team whose places stand around the fault.
const TEAM=[
 [/^(homes|homes-dress|home-gardens|house-openings|boundaries)$/,'homes'],
 [/^(centre-|council|monte|civic|fountain|park-fountain|park-details|park-cafe|lily-park|konjuh-square|city-memorial|mosque|portico|kugla|brick-paving|flower-beds|landmark-gallery|seka|promenade|sebilj|monument|refit|bank)/,'centre'],
 [/^(alije|east|south|walk-start|public-offices|christmas|bezistan|landmark-sites|street-building|shop-street|walk-centre)/,'alije'],
 [/^(school|schools|walk-school|walk-end|church|garden$|omega-home|sites$|gater)/,'schools'],
 [/^(culture|district|konjuh|court|round-kit|hall|aden|park$|park-layout|gimnazija)/,'bkc'],
 [/^(markanova|limex|underpass|bridges|rivers|gaps)/,'north'],
 [/^(bingo|elvisa|omega|parking|fuel|hifa|pink-station|roadside|sculta|boulevard|walk-bulevar|shopkit|corridor|m18|nature)/,'bingo'],
 [/^(station|health|pijaca|rail|train)/,'stations'],
 [/^lighting$/,'light'],
 [/^(sidewalks|streets|road-|signals|sign-plan|lane-paving|footway|highway)/,'roads']
]
const teamOfModule=m=>TEAM.find(([r])=>r.test(m))?.[1]
// Teams by place: what stands within some 60 m, by the ground it covers.
function areas(S){
 const {P,R}=S,g=new Map(),own=S.owners.map(o=>{const t=teamOfModule(o);return t&&!/homes|roads|light/.test(t)&&!/^(rail|train|bridges|rivers|corridor|street-building)/.test(o)?t:null})
 for(let i=0;i<R.n;i++){const t=own[P.obj[R.part[i]]];if(!t)continue;const b=i*6,x=(R.box[b]+R.box[b+3])/2,z=(R.box[b+2]+R.box[b+5])/2,a=min(400,max(.2,(R.box[b+3]-R.box[b])*(R.box[b+5]-R.box[b+2]))),k=floor(x/32)*10007+floor(z/32);let m=g.get(k);if(!m)g.set(k,m={});m[t]=(m[t]||0)+a}
 return (x,z)=>{const s={};for(let u=-1;u<2;u++)for(let v=-1;v<2;v++){const m=g.get((floor(x/32)+u)*10007+floor(z/32)+v);if(m)for(const t in m)s[t]=(s[t]||0)+m[t]*(u||v?1:2)}const [t]=Object.entries(s).sort((a,b)=>b[1]-a[1])[0]||[];return s[t]>150?t:null}
}
export const teamOf=(cat,mods,thing,x,z,place)=>{
 if(/^(POLE|TREE)/.test(cat)&&(mods||[])[0]==='lighting')return 'light'
 for(const m of mods||[]){const t=m&&teamOfModule(m);if(t&&!(t==='roads'&&/HOUSE_WALK|EMPTY/.test(cat)))return t}
 if(/ROAD|ZEBRA/.test(cat)&&cat!=='PART_ROAD')return 'roads'
 return place?.(x,z)||CATS[cat][1]
}

// ---- shared state -------------------------------------------------------------------------------------
const FAM=/^(grass|forest|field|park|pitch|road|path|plaza|square|yard|gravel|stripe|rail)$/
// Paving that belongs to a plot, and paving where everybody walks.
const PLOT=/^(home-gardens|homes|homes-dress|street-building)$/
async function roadsOf(){
 const plain=()=>JSON.parse(readFileSync(here('../Assets/Street/world.json'),'utf8')).roads
 let roads;const say=console.log
 try{const {base}=await import('./geo-state.mjs');console.log=()=>{};roads=(await base()).D.roads}catch(e){roads=plain();console.error('roads from the map file, the replay stopped: '+String(e.message).slice(0,160))}finally{console.log=say}
 return roads.map(([kind,w,path,name,bridge])=>({kind,w,path:path.map(p=>[+p[0],+p[1]]),name:name||'',bridge:!!bridge}))
}
export async function prepare(dir,range=MAP){
 const m=512,A=loadDump(dir,{area:[max(MAP[0],range[0]-m),max(MAP[1],range[1]-m),min(MAP[2],range[2]+m),min(MAP[3],range[3]+m)]}),{P,R}=A
 const ix=tileIndex(R,range,TILE,PAD*CELL),n=A.parts,flags=k=>new Uint8Array(new SharedArrayBuffer(n))
 const base=flags(),small=flags(),foot=flags(),drive=flags(),bed=flags(),count=new Int32Array(n)
 for(let i=0;i<R.n;i++)count[R.part[i]]++
 const short=[],owners=A.objects.map(o=>o.owner),names=A.objects.map(o=>o.name)
 for(let p=0;p<n;p++){
  const o=A.objects[P.obj[p]],m=A.materials[P.mat[p]],b=P.geo[p]*6,g=A.geoBox,first=(o.name||'').split(' < ')[0]
  base[p]=o.owner==='app'&&FAM.test(m.family)||(o.owner==='bridges'||o.owner==='rivers')&&P.ground[p]<C.KERB?1:0
  small[p]=count[p]>1||hypot(g[b+3]-g[b],g[b+5]-g[b+2])<4?1:0
  const walk=P.ground[p]===C.PAVE||P.ground[p]===C.HARD&&/sidewalks|walk-|pločni/i.test(o.owner+first)
  foot[p]=walk&&!PLOT.test(o.owner)&&!(o.owner==='app'&&m.family==='yard')&&!/^(landmark-sites|street-building|school-kit|omega-mall|shopkit|bingo-centre|council|pijaca|mosque-mesh|landmark)/.test(o.owner)?1:0
  drive[p]=/^(homes|home-gardens)$/.test(o.owner)&&P.ground[p]===C.PAVE?1:0
  // Ground that is a bed or a lawn with an edge on purpose.
  bed[p]=o.owner!=='app'&&o.owner!=='bridges'&&o.owner!=='rivers'?1:0
  short.push((first?first+' ':'')+(first&&!first.includes(m.family)||!first?m.name||m.family.replace(/^.*:/,''):'')||'surface')
 }
 const open=new Set(A.logic.openSites),solids=A.logic.blocks.map(([p,id])=>({id,p:ring(p),open:open.has(id)})).filter(s=>s.p.length>2).map(s=>({...s,box:box(s.p),area:abs(area(s.p))}))
 const roads=await roadsOf()
 const parked=A.logic.parked||{},src=c=>{let best='',d=.6;for(const [k,l] of Object.entries(parked))for(const q of l||[])if(abs(q[0]-c.x)<d&&abs(q[1]-c.z)<d){best=k;d=max(abs(q[0]-c.x),abs(q[1]-c.z))}return best||'parked'}
 const cars=A.logic.cars.map(c=>({x:c.x,z:c.z,yaw:c.yaw,w:c.width>1.6?c.width/2:c.width||.92,l:c.length>3.9?c.length/2:c.length||2.2,model:c.model||c.look?.model||'car',src:src(c)}))
 const posts=[...A.logic.circles.map(([x,z,r])=>[x,z,r]),...A.logic.furniture.map(([k,x,z])=>[x,z,[1,.35,.95,.7,.25][k]||.5])]
 const S={P,R,ix,pos:A.pos,idx:A.idx,gp:A.gp,gi:A.gi,geoBox:A.geoBox,base,small,foot,drive,bed,owners,names,short,solids,roads,trees:A.trees,cars,posts}
 return {S,A}
}
export function indexes(S){
 S.solidGrid=new Grid(32);S.solids.forEach((s,i)=>S.solidGrid.add(s.box,i))
 S.roadGrid=new Grid(32);S.roads.forEach((r,i)=>{if(r.kind==='road'&&!r.bridge)for(let j=1;j<r.path.length;j++)S.roadGrid.add(box([r.path[j-1],r.path[j]],r.w/2),[i,r.path[j-1],r.path[j],r.w/2])})
 S.treeGrid=new Grid(32);S.trees.forEach((t,i)=>S.treeGrid.add([t[0],t[2],t[0],t[2]],i))
 S.postGrid=new Grid(16);for(const p of S.posts)S.postGrid.add([p[0]-p[2],p[1]-p[2],p[0]+p[2],p[1]+p[2]],p)
 S.stops=(T,k)=>{const [x,z]=T.at(k);for(const p of S.postGrid.at(x,z))if(hypot(p[0]-x,p[1]-z)<p[2]+.4)return true;return false}
 S.pairs??=[]
 return S
}
if(!isMainThread&&workerData?.audit){
 const S=indexes(workerData.audit),T=new Tile(S)
 parentPort.on('message',([tx,tz])=>{
  const t=performance.now();let c,error='';T.faults=[]
  try{T.build(tx,tz);c=check(T)}catch(e){error=e.stack}
  parentPort.postMessage({tx,tz,faults:T.faults,out:c?.out,busy:c?.busy,ms:performance.now()-t,error})
 })
}

// ---- checks over the whole town ---------------------------------------------------------------------------
async function buildings(S){
 const out=[]
 const {ShapeUtils,Vector2}=await import('./node_modules/three/build/three.module.js'),live=S.solids.filter(s=>!s.open&&s.area>=9),grid=new Grid(24)
 const tris=s=>s.tris??=ShapeUtils.triangulateShape(s.p.map(q=>new Vector2(q[0],q[1])),[]).map(t=>t.map(i=>s.p[i]))
 live.forEach((s,i)=>grid.add(s.box,i))
 live.forEach((a,i)=>{for(const j of grid.near(a.box)){
  const b=live[j];if(j<=i||apart(a.box,b.box))continue
  let s=0;const pts=[];for(const t of tris(a))for(const u of tris(b)){const c=clip(t,u);if(c.length>2){const k=abs(area(c));if(k>1e-6){s+=k;pts.push(...c)}}}
  if(s<.6)continue
  const d=width(pts);if(d<.25)continue
  const x=pts.reduce((t,q)=>t+q[0],0)/pts.length,z=pts.reduce((t,q)=>t+q[1],0)/pts.length
  out.push({x,z,size:s,deep:d,a:S.solids.indexOf(a),b:S.solids.indexOf(b)})
 }})
 return out
}
// The same model at the same place twice.
function doubles(S,out){
 const {P,R}=S,seen=new Map(),m=R.m,list=new Map()
 for(let i=0;i<R.n;i++){
  const p=R.part[i];if(S.base[p])continue
  const o=i*16,k=P.geo[p]+'|'+P.from[p]+'|'+[0,2,5,8,10,12,13,14].map(q=>round(m[o+q]*100)).join(),was=seen.get(k)
  if(was===undefined){seen.set(k,i);continue}
  const b=i*6,x=(R.box[b]+R.box[b+3])/2,z=(R.box[b+2]+R.box[b+5])/2,size=hypot(R.box[b+3]-R.box[b],R.box[b+4]-R.box[b+1],R.box[b+5]-R.box[b+2]);if(size<.3)continue
  const a=S.owners[P.obj[R.part[was]]],c=S.owners[P.obj[p]],q=[a,c,S.names[P.obj[p]],round(x/12),round(z/12)].join('|'),l=list.get(q)
  if(l){l.n++;l.size+=size}else list.set(q,{n:1,size,x,z,a,c,name:S.names[P.obj[p]].split(' < ')[0].replace('House part ','')||S.short[p]})
 }
 for(const l of list.values())out({cat:'DOUBLE_OBJ',x:l.x,z:l.z,size:l.size,unit:'m',mods:[...new Set([l.a,l.c])],what:`${l.n} x ${l.name} drawn twice at the same place`})
}
// Bare lawn between buildings. One cell per metre.
function empty(S,grid,busy,ix,out){
 const w=ix.nx*COARSE,h=ix.nz*COARSE,n=w*h,near=new Uint8Array(n),near2=new Uint8Array(n)
 // Share of buildings and paving within 60 m says where the town is.
 const sum=f=>{const s=new Float64Array((w+1)*(h+1));for(let z=0;z<h;z++){let r=0;for(let x=0;x<w;x++){r+=f(z*w+x);s[(z+1)*(w+1)+x+1]=s[z*(w+1)+x+1]+r}}return s}
 const built=sum(i=>grid[i]===4?1:0),hard=sum(i=>grid[i]===2||grid[i]===3?1:0)
 const share=(s,x,z,r)=>{const a=max(0,x-r),b=min(w,x+r+1),c=max(0,z-r),d=min(h,z+r+1);return (s[d*(w+1)+b]-s[c*(w+1)+b]-s[d*(w+1)+a]+s[c*(w+1)+a])/((b-a)*(d-c))}
 // Things fill the ground around them: trees 4 m, other things 2.5 m, paving and walls 1.5 m.
 const mask=new Uint8Array(n);for(let i=0;i<n;i++)mask[i]=grid[i]===1?1:0
 const blot=(x,z,r)=>{for(let v=-ceil(r);v<=r;v++)for(let u=-ceil(r);u<=r;u++)if(u*u+v*v<=r*r){const a=x+u,b=z+v;if(a>=0&&b>=0&&a<w&&b<h)mask[b*w+a]=0}}
 for(let z=0;z<h;z++)for(let x=0;x<w;x++){const i=z*w+x;if(busy[i])blot(x,z,busy[i]===2?4:2.5)
  else if(grid[i]>1&&(x&&grid[i-1]===1||x<w-1&&grid[i+1]===1||z&&grid[i-w]===1||z<h-1&&grid[i+w]===1))blot(x,z,1.5)}
 const seen=new Uint8Array(n),stack=[]
 for(let s=0;s<n;s++)if(mask[s]&&!seen[s]){
  stack.length=0;stack.push(s);seen[s]=1;const cells=[]
  while(stack.length){const i=stack.pop();cells.push(i);const x=i%w;for(const k of [x?i-1:-1,x<w-1?i+1:-1,i-w,i+w])if(k>=0&&k<n&&mask[k]&&!seen[k]){seen[k]=1;stack.push(k)}}
  if(cells.length<170)continue
  // Only the part that lies in the town counts.
  const town=cells.filter(i=>{const x=i%w,z=floor(i/w);return share(built,x,z,60)>.13&&share(hard,x,z,60)+share(built,x,z,60)>.3})
  if(town.length<170)continue
  let sx=0,sz=0;for(const i of town){sx+=i%w;sz+=floor(i/w)}sx/=town.length;sz/=town.length
  let at=town[0],d=1e9;for(const i of town){const e=hypot(i%w-sx,floor(i/w)-sz);if(e<d){d=e;at=i}}
  const real=round(town.length*1.35)
  out({cat:'EMPTY',x:ix.x0+at%w+.5,z:ix.z0+floor(at/w)+.5,size:real,unit:'m2',mods:['app'],what:`about ${real} m2 of bare lawn without tree, path, bed, fence or furniture`})
 }
}

// ---- run ------------------------------------------------------------------------------------------------------
export async function audit({dir,range=MAP,threads=5,log=()=>{},walls=true}={}){
 const t0=performance.now(),times={},lap=n=>{times[n]=round(performance.now()-t0);log(`${(times[n]/1e3).toFixed(1)} s  ${n}`)}
 const {S,A}=await prepare(dir,range);lap(`${A.R.n} pieces, ${A.parts} materials, ${(A.pos.length/3e6).toFixed(1)} M vertices`)
 const {ix}=S,faults=[],out=r=>{const w=TILE*ix.nx,h=TILE*ix.nz;if(r.x>=ix.x0&&r.z>=ix.z0&&r.x<ix.x0+w&&r.z<ix.z0+h)faults.push({...r,x:round(r.x*100)/100,z:round(r.z*100)/100,size:round(r.size*100)/100})}
 // Tiles with neither a street nor a building have nothing to check.
 const sg=new Grid(TILE);S.solids.forEach(s=>sg.add(s.box,1));S.roads.forEach(r=>{for(let i=1;i<r.path.length;i++)sg.add(box([r.path[i-1],r.path[i]],3),1)})
 const jobs=[];for(let z=0;z<ix.nz;z++)for(let x=0;x<ix.nx;x++){const a=ix.x0+x*TILE,b=ix.z0+z*TILE;if([...sg.near([a+.1,b+.1,a+TILE-.1,b+TILE-.1])].length)jobs.push([x,z,ix.at[z*ix.nx+x+1]-ix.at[z*ix.nx+x]])}
 jobs.sort((a,b)=>b[2]-a[2])
 const w=ix.nx*COARSE,h=ix.nz*COARSE,grid=new Uint8Array(w*h),busy=new Uint8Array(w*h),errors=[];let done=0,next=0
 S.pairs=await buildings(S);doubles(S,out);lap('buildings and doubles')
 await Promise.all(Array.from({length:min(threads,jobs.length)},()=>new Promise((ok,no)=>{
  const k=new Worker(new URL(import.meta.url),{workerData:{audit:S},resourceLimits:{maxOldGenerationSizeMb:900}}),go=()=>next<jobs.length?k.postMessage(jobs[next++]):k.terminate().then(ok)
  k.on('message',m=>{
   if(m.error)errors.push(m.tx+','+m.tz+' '+m.error)
   for(const f of m.faults)faults.push(f)
   if(m.out)for(let v=0;v<COARSE;v++){const a=(m.tz*COARSE+v)*w+m.tx*COARSE;grid.set(m.out.subarray(v*COARSE,v*COARSE+COARSE),a);busy.set(m.busy.subarray(v*COARSE,v*COARSE+COARSE),a)}
   done++;if(done%400===0)log(`${done} of ${jobs.length} tiles`);go()
  });k.on('error',no);go()
 })));lap(`${jobs.length} tiles`)
 empty(S,grid,busy,ix,out);lap('empty ground')
 if(errors.length)console.error(errors.length+' tiles failed: '+errors[0])
 return {S,A,faults:finish(faults,S),times,grid,errors}
}
// Join what the borders of the tiles cut, name the team, weigh and sort.
function finish(list,S){
 const g=new Grid(8),out=[],place=areas(S)
 for(const f of list.sort((a,b)=>b.size-a.size)){
  let twin=null;for(const o of g.near([f.x-6,f.z-6,f.x+6,f.z+6]))if(o.cat===f.cat&&o.what.split(' ')[0]===f.what.split(' ')[0]&&(o.id??0)===(f.id??0)&&(o.thing||'')===(f.thing||'')&&hypot(o.x-f.x,o.z-f.z)<(/ZFIGHT|GRASS|ASPHALT|DOUBLE|SLIVER|STEP|EDGE|WALK|HOUSE_|PART/.test(f.cat)?6:.8)){twin=o;break}
  if(twin){twin.more=(twin.more||0)+1;continue}
  g.add([f.x,f.z,f.x,f.z],f);out.push(f)
 }
 for(const f of out){
  const [,,weight,full]=CATS[f.cat],inTown=f.x>=TOWN[0]&&f.x<=TOWN[2]&&f.z>=TOWN[1]&&f.z<=TOWN[3],d=hypot(f.x,f.z+420)
  f.town=inTown;f.mods=(f.mods||[]).filter(Boolean);f.team=teamOf(f.cat,f.mods,f.thing,f.x,f.z,place)
  f.key=`${f.cat}@${round(f.x)},${round(f.z)}`
  f.score=round(weight*(.35+.65*min(1,f.size/full))*(d<450?1.25:inTown?1:.45)*(f.cat==='EMPTY'&&f.size>6000?.6:1)*10)/10
 }
 return out.sort((a,b)=>b.score-a.score)
}
export function compare(now,old){
 const g=new Map();for(const f of old){const k=f.cat;if(!g.has(k))g.set(k,new Grid(8));g.get(k).add([f.x,f.z,f.x,f.z],f)}
 const used=new Set(),fresh=[],stay=[]
 for(const f of now){let best=null,d=4;for(const o of g.get(f.cat)?.near([f.x-4,f.z-4,f.x+4,f.z+4])||[])if(!used.has(o)){const e=hypot(o.x-f.x,o.z-f.z);if(e<d){d=e;best=o}}if(best){used.add(best);stay.push(f)}else fresh.push(f)}
 return {solved:old.filter(f=>!used.has(f)),stay,fresh}
}

async function main(){
 const arg=n=>process.argv.find(a=>a.startsWith('--'+n+'='))?.slice(n.length+3),flag=n=>process.argv.includes('--'+n)
 const dir=arg('raw')||where.raw,only=arg('only')?.split(',')
 const round128=(v,f)=>f(v/TILE)*TILE
 if(arg('from'))return again(arg('from'))
 let range=arg('area')?.split(',').map(Number)
 if(arg('map')||arg('probe')){const [x,z,s=0]=(arg('map')||arg('probe')).split(',').map(Number);range=[round128(x-s/2,floor),round128(z-s/2,floor),round128(x+s/2+1,ceil),round128(z+s/2+1,ceil)]}
 range=range?[round128(range[0],floor),round128(range[1],floor),round128(range[2],ceil),round128(range[3],ceil)]:MAP
 if(arg('probe'))return probe(dir,range,...arg('probe').split(',').map(Number))
 const r=await audit({dir,range,threads:+(arg('threads')||5),log:t=>console.log(t)})
 let list=r.faults;if(only)list=list.filter(f=>only.includes(f.cat))
 const count={};for(const f of list){const c=count[f.cat]??={all:0,town:0};c.all++;if(f.town)c.town++}
 console.table(Object.fromEntries(Object.entries(CATS).filter(([k])=>count[k]).map(([k,v])=>[k,{what:v[0],...count[k]}])))
 console.log(`${list.length} faults, ${list.filter(f=>f.town).length} in town, ${(performance.now()/1e3).toFixed(0)} s, ${(process.memoryUsage().rss/2**30).toFixed(1)} GB`)
 if(arg('map')){indexes(r.S);const {draw}=await import('./world-audit-map.mjs');console.log(await draw(r.S,range,list,arg('map').split(',').map(Number),arg('file')||here('../Deliverables/world-audit-map.png')))}
 for(const f of list.slice(0,+(arg('show')||(arg('area')||arg('map')?60:30))))console.log(String(f.score).padStart(6),f.cat.padEnd(14),`${f.x}, ${f.z}`.padEnd(20),(f.mods.join('+')||'-').padEnd(24),f.what)
 let change=null
 if(arg('compare')){
  const old=JSON.parse(readFileSync(arg('compare'),'utf8')).faults.filter(f=>!only||only.includes(f.cat));change=compare(list,old)
  const t={};for(const [k,l] of Object.entries(change))for(const f of l)(t[f.cat]??={solved:0,stay:0,fresh:0})[k]++
  console.table(t);console.log(`solved ${change.solved.length}, remaining ${change.stay.length}, new ${change.fresh.length}`)
  for(const f of change.fresh.slice(0,40))console.log('new',f.cat,`${f.x}, ${f.z}`,f.mods.join('+'),f.what)
 }
 if(!flag('no-files')&&range===MAP&&!only){const {write}=await import('./world-audit-report.mjs');write(list,{dir:arg('out')||here('../Deliverables'),source:r.A.source,raw:dir,seconds:r.times['empty ground']/1e3,change,cats:CATS,notes:flag('notes'),here})}
}
// Reports again from a finished world-audit.json.
async function again(file){
 const o=JSON.parse(readFileSync(file,'utf8')),{write}=await import('./world-audit-report.mjs'),out=process.argv.find(a=>a.startsWith('--out='))?.slice(6)
 write(o.faults,{dir:out||here('../Deliverables'),source:o.source,raw:o.raw,seconds:o.seconds,cats:CATS,notes:process.argv.includes('--notes'),here})
}
async function probe(dir,range,x,z){
 const {S}=await prepare(dir,range);indexes(S);const T=new Tile(S);T.build(0,0);const i=T.cell(x,z),s=T.solid[i]
 console.log(`land ${T.terr[i].toFixed(3)}, top ${NAME[T.tc[i]]} ${T.ty[i].toFixed(3)}`)
 for(let k=0;k<T.LN[i];k++){const p=T.LP[i*L+k];console.log(' ',T.LY[i*L+k].toFixed(3),NAME[S.P.ground[p]].padEnd(7),S.owners[S.P.obj[p]].padEnd(18),S.short[p],'offset '+S.P.poly[p])}
 if(T.mark[i]>=0)console.log('  mark',S.short[T.mark[i]])
 if(s>=0)console.log('  footprint',S.solids[s].id,S.solids[s].open?'(open)':'')
 if(T.lane[i]>=0)console.log('  carriageway',T.lane[i],S.roads[T.lane[i]].name,'depth',T.depth[i].toFixed(2),'of',S.roads[T.lane[i]].w)
 for(const [n,a] of [['built',T.obs],['thing',T.thing]])if(a[i]>=0)console.log('  '+n,S.owners[S.P.obj[S.R.part[a[i]]]],S.names[S.P.obj[S.R.part[a[i]]]])
}
if(isMainThread&&process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await main()
