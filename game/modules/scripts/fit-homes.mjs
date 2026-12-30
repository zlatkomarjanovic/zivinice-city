// Only rectangular domestic footprints whose existing doorway, height,
// garden and mapped path fit a model. Do not change civic or named frontages.
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {oskova} from './mobility.js'
import {streetCut} from './highway.js'
import {setRelief} from './relief.js'
import {unpack} from './engine/tile-worker.js'
import {grid,inPoly} from './yard-check.mjs'
import {roadSurface} from './road-surface.js'
import {json} from './geo-state.mjs'
import {gzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
// The finished cook in use (cooked.json), or --city=city-2. Run it after every cook: the houses belong to
// one version of the tiles and stay away in any other (engine/city.js).
const root=createRequire(import.meta.url)('./engine/cook/where.cjs').city
const {min,max,hypot,sin,cos,abs,floor,round}=Math
const data=f=>JSON.parse(readFileSync(f))
const d=json('world'),h=json('homes-graded'),catalogue=data('.venv/house-library.json')
setRelief(json('relief'))
function ground(x,z){
 const u=max(0,min(419.999,x/20+210)),v=max(0,min(419.999,z/20+210)),i=floor(u),j=floor(v),a=u-i,b=v-j,g=d.grid
 return oskova(x,z)+streetCut(x,z)+(g[j][i]*(1-a)+g[j][i+1]*a)*(1-b)+(g[j+1][i]*(1-a)+g[j+1][i+1]*a)*b
}
const kerb=roadSurface(d,json('sidewalks').road),local=data('.venv/residential-local.json')
const houses=new Map(local.windows),exclude=new Set([...d.openSites,...h.omit]),lots=grid()
const yard=grid(),candidates=new Map()
for(const [i,[p]] of d.blocks.entries()){
 const x=p.map(q=>q[0]),z=p.map(q=>q[1])
 lots.add(i,min(...x),min(...z),max(...x),max(...z))
}
for(const [x,z] of [...d.trees,...local.ornaments])yard.add([x,z],x,z,x,z)
for(const l of [...local.original,...local.plots]){
 if(l.gate)continue
 const [[x,z],[X,Z]]=[l.a,l.b],n=Math.ceil(hypot(X-x,Z-z)*3)
 for(let i=0;i<=n;i++){const u=x+(X-x)*i/n,v=z+(Z-z)*i/n;yard.add([u,v],u,v,u,v)}
}
const count={}
// Some houses have a measured entrance, but no separate driveway polyline.
// The outward axis is only used for checking the entrance apron. It never
// invents a through route, moves the real door or changes a driveway.
const links=new Set(h.links.map(q=>q[0]))
const foot=h.doors.filter(q=>!links.has(q[0])).map(([i,x,z,a,y,height])=>[i,x,z,a,0,x+3*cos(a),z+3*sin(a),0,y,height,0])
for(const [i,x,z,a,step,X,Z,walk,y,height,flags] of [...h.links,...foot]){
 const [p,id]=d.blocks[i]
 if(!houses.has(i)||p.length<4||flags&4||exclude.has(id)||hypot(x,z)<365||hypot(x-X,z-Z)<2.9)continue
 const c=cos(a),s=sin(a)
 let cx=p.reduce((r,q)=>r+q[0]/p.length,0),cz=p.reduce((r,q)=>r+q[1]/p.length,0)
 // Extra survey points on straight walls must not bias the centroid.
 if(p.length!==4){
  const us=p.map(([x,z])=>-s*x+c*z),vs=p.map(([x,z])=>c*x+s*z)
  const u=(min(...us)+max(...us))/2,v=(min(...vs)+max(...vs))/2
  cx=c*v-s*u;cz=s*v+c*u
 }
 const relative=(x,z)=>[-s*(x-cx)+c*(z-cz),c*(x-cx)+s*(z-cz)]
 const pts=p.map(q=>relative(...q)),w=2*max(...pts.map(([u])=>u)),depth=2*max(...pts.map(([,v])=>v))
 const [door,front]=relative(x,z)
 if(w<5.8||w>14.55||depth<5.95||depth>15.2||abs(front-depth/2)>.18)continue
 const corner=(u,v)=>pts.some(([a,b])=>abs(a-u)<.13&&abs(b-v)<.13)
 if(![-1,1].every(r=>[-1,1].every(t=>corner(r*w/2,t*depth/2))))continue
 if(pts.some(([u,v])=>min(abs(abs(u)-w/2),abs(abs(v)-depth/2))>.13))continue
 const ii=floor(cx/128),jj=floor(cz/128)
 if(p.some(([x,z])=>min(x-ii*128,z-jj*128,(ii+1)*128-x,(jj+1)*128-z)<2.7))continue
 const choices=[]
 const n=height>5?2:1
 const legacy=links.has(i)&&p.length===4&&w>=6.1&&w<=14.1&&depth>=6.4&&depth<=14.8&&pts.every(([u,v])=>abs(abs(u)-w/2)<=.13&&abs(abs(v)-depth/2)<=.13)
 for(const [k,m] of catalogue.models.entries()){
  if(m.n!==n)continue
  const sw=w/m.w,sd=depth/m.d,error=abs(m.entry*sw-door)
  if(sw<.71||sw>1.42||sd<.71||sd>1.42||error>.79)continue
  choices.push([k,error+abs(1-sw)*1.6+abs(1-sd)*1.4,legacy&&sw>=.76&&sw<=1.32&&sd>=.77&&sd<=1.32&&error<=.68])
 }
 if(!choices.length)continue
 const all=[...lots.box(cx-17,cz-17,cx+17,cz+17)].filter(j=>j!==i)
 const busy=(u,v)=>{const x=cx-u*s+v*c,z=cz+u*c+v*s;return kerb.gap(x,z)<.38||all.some(j=>inPoly(d.blocks[j][0],x,z))}
 if(pts.some(([u,v])=>busy(u*1.08,v*1.08)))continue
 const key=ii+'_'+jj
 if(!candidates.has(key))candidates.set(key,[])
 candidates.get(key).push({i,cx,cz,door,w,depth,c,s,y,n,choices,relative,busy,key})
 count[n]=(count[n]||0)+1
}
console.log('Rectangle candidates',count,candidates.size)

// Repeated parts by name: their numbers change with every cook.
const manifest=data(root+'city.json'),part=manifest.protos.list.map(p=>/^House part house_/.test(p.name)),entry=manifest.protos.list.map(p=>/^House part house_door_entry_/.test(p.name)),mat=data(root+'mat/materials.json').rows
// City-2 groups roof skins and trim under numbered PBR materials. Only retire
// contained pieces above the slab of a verified dwelling, never street furniture.
const houseFinish=/^town_(?:wood_planks|aluminium|concrete(?:_blocks)?|roof_tile_(?:red|aged)|roof_metal_seam|metal_painted|metal|tile_porcelain|river_stones|fabric_awning|metal_corrugated)_\d+$/
const canRemove=m=>/^(roof_|brick_|town_(plaster|facade|brick|stucco|joinery|stone|trim|metal$|ivory|silver|charcoal|wood$|white$|glass|plastic_homes|cream|canopy|plastic$|apricot|cement|masonry)|render_|wall_|window_|glass_)/.test(mat[m].name)
const histogram={},pool=[],seen=new Set()
const rejected={}
let reads=0
for(const [key,list] of candidates){
 const file=root+'0/'+key+'.zt'
 if(!existsSync(file))continue
 const t=await unpack(readFileSync(file)),p=new Uint16Array(t.vertex),ix=t.wide?new Uint32Array(t.index):new Uint16Array(t.index)
 reads++
 // A tile-wide scan, then select by vertex triples and clearance around each lot.
 const tris=grid(12)
 const xs=new Float64Array(t.verts),ys=new Float64Array(t.verts),zs=new Float64Array(t.verts)
 for(let v=0;v<t.verts;v++){
  xs[v]=t.base[0]+p[v*12]*t.step;ys[v]=t.base[1]+p[v*12+1]*t.stepY;zs[v]=t.base[2]+p[v*12+2]*t.step
 }
 for(let a=0;a<ix.length;a+=3){
  const v=ix[a];tris.add(a,xs[v],zs[v],xs[v],zs[v])
 }
 for(const lot of list){
  const {cx,cz,w,depth,c,s,y,door,relative,busy}=lot
  const inset=(x,z,pad=1)=>{const [u,v]=relative(x,z);return abs(u)<w*.5+pad&&abs(v)<depth*.5+pad}
  const doors=[],rows=[]
  for(const set of t.sets)if(part[set.proto]){
   const m=set.matrix
   for(let a=0;a<m.length;a+=12){
    const x=m[a+9],z=m[a+11]
    if(!inset(x,z,1.78))continue
    if(entry[set.proto])doors.push([x,m[a+10],z])
    rows.push([set.proto,a/12])
   }
  }
  if(!doors.length||doors.some(([x,Y,z])=>{const [u,v]=relative(x,z);return abs(u-door)>.48||abs(v-depth*.5)>.54||abs(Y-y)>.54}))continue
  const bottom=doors[0][1]-.14
  const nearby=[...yard.box(cx-14,cz-14,cx+14,cz+14)].map(q=>relative(...q))
  const safe=(u,v)=>!nearby.some(([x,z])=>abs(x-u)<1.62&&z>depth*.5+.1&&z<depth*.5+v+.22)
  const floors=d.blocks[lot.i][0].map(([x,z])=>ground(x,z))
  const slope=max(...floors)-min(...floors)
  if(slope>1.55)continue
  const plinth={}
  const options=lot.choices.filter(([id])=>{
   const m=catalogue.models[id],u=m.entry*w/m.w,v=(m.porch+.64)*depth/m.d
   const Y=ground(cx-s*u+c*(depth/2+v),cz+c*u+s*(depth/2+v))+.17
   if(Y-min(...floors)>1.48||max(...floors)-Y>.345)return false
   // A deeper masonry footing follows an exposed downhill wall, keeping
   // the landing level. A low garage or a steep entrance stays bespoke.
   if(Y-min(...floors)>.81||slope>.82){
    const foot=max(.89,Y-min(...floors)+.15)
    if(Y-foot<t.base[1]||[-1.1,0,1.1].some(dx=>abs(ground(cx-s*(u+dx)+c*(depth/2+v),cz+c*(u+dx)+s*(depth/2+v))+.17-Y)>.1))return false
    plinth[id]=Math.ceil(foot*100)*.01
   }
   return safe(u,v)&&[-1.4,0,1.4].every(d=>!busy(u+d,depth/2+v))
  })
  if(!options.length)continue
  const cuts=[];let conflict=false
  let high=0,low=0
  for(const a of tris.box(cx-15,cz-15,cx+15,cz+15)){
   const m=p[ix[a]*12+3],A=ix[a],B=ix[a+1],C=ix[a+2]
   if(!inset(xs[A],zs[A],1.6)||!inset(xs[B],zs[B],1.6)||!inset(xs[C],zs[C],1.6)){
    // Do not cut through a neighbour's roof to fit a new wall.
    const midY=(ys[A]+ys[B]+ys[C])/3-bottom
    if(midY>.6&&midY<14&&inset((xs[A]+xs[B]+xs[C])/3,(zs[A]+zs[B]+zs[C])/3,0)&&houseFinish.test(mat[m].name))conflict=true
    continue
   }
   const top=max(ys[A],ys[B],ys[C])
   if(top<bottom-1.5||top>bottom+16)continue
   const trim=houseFinish.test(mat[m].name)&&top>bottom+.12&&
    [A,B,C].every(i=>ys[i]>=bottom-1.5)
   if(!canRemove(m)&&!trim){
    if(top>bottom+.65&&inset(xs[A],zs[A],.38)&&!/grass/.test(mat[m].name)){conflict=true;const name=mat[m].name;rejected[name]=(rejected[name]||0)+1}
    if(top>bottom+.75)histogram[mat[m].name]=(histogram[mat[m].name]||0)+1
    continue
   }
   if(top>bottom+2)high++
   if(top<bottom+.7)low++
   cuts.push(a/3)
  }
  if(conflict||high<25||cuts.length<50||seen.has(lot.i))continue
  seen.add(lot.i)
  cuts.sort((a,b)=>a-b)
  const runs=[]
  for(const i of cuts){const r=runs.at(-1);if(r&&r[0]+r[1]===i)r[1]++;else runs.push([i,1])}
  pool.push({...lot,choices:options,plinth,bottom,rows,runs,verts:t.verts,tris:t.tris})
 }
}
console.log('blocked',Object.entries(rejected).sort((a,b)=>b[1]-a[1]).slice(0,15));console.log('fits',reads,pool.length,Object.entries(histogram).sort((a,b)=>b[1]-a[1]).slice(0,23))
writeFileSync('.venv/fits.json',JSON.stringify(pool))

// Allocate rarer profiles first, then favour the closest fit and avoid
// repeating a design on adjacent lots. Keep a hard triangle ceiling per tile.
const uses=new Array(100).fill(0),used=new Set(),addresses={},budget={},positions=[]
const studio=Array.from({length:100},()=>[])
const regular=lot=>lot.choices.filter(([id,,old])=>old&&!lot.plinth[id])
for(const lot of pool)for(const [id,cost] of lot.choices)studio[id].push({lot,cost})
function install(lot,id){
 const m=catalogue.models[id],key=lot.key
 if(used.has(lot.i)||(budget[key]||0)+m.triangles>37500)return false
 if(positions.some(p=>p.id===id&&hypot(p.x-lot.cx,p.z-lot.cz)<95))return false
 used.add(lot.i)
 positions.push({id,x:lot.cx,z:lot.cz})
 budget[key]=(budget[key]||0)+m.triangles
 const {cx,cz,c,s,w,depth,bottom,rows,runs,verts,tris}=lot
 const q=v=>round(v*1e5)/1e5
 const u=m.entry*w/m.w,v=depth/2+(m.porch+.64)*depth/m.d
 const originY=ground(cx-s*u+c*v,cz+c*u+s*v)+.17
 const pack=addresses[key]??={verts,tris,sites:[]}
 pack.sites.push({id,foot:lot.plinth[id],x:q(cx),z:q(cz),c:q(c),s:q(s),w:q(w),d:q(depth),y:q(originY),rows,runs})
 uses[id]++
 return true
}
const order=studio.map((_,id)=>id).sort((a,b)=>studio[a].length-studio[b].length)
for(const list of studio)list.sort((a,b)=>a.cost-b.cost)
for(const id of order)for(let i=0;i<2;i++)studio[id].some(({lot})=>install(lot,id))
for(const lot of pool){
 if(used.has(lot.i))continue
 const cost=([id,v])=>v+.025*uses[id]+.005*(budget[lot.key]||0)/1000
 regular(lot).sort((a,b)=>cost(a)-cost(b)).some(([id])=>install(lot,id))
}
console.log('Original assignment',used.size)
for(const lot of pool){
 if(used.has(lot.i))continue
 lot.choices.sort((a,b)=>a[1]-b[1]).some(([id])=>install(lot,id))
}
console.log('Assigned',used.size,'sites',Object.keys(addresses).length,'tiles',uses.filter(Boolean).length,'models',min(...uses),max(...uses),'missing',order.filter(i=>!uses[i]))
assert(uses.every(n=>n>=2))
// Close neighbours can share trim in the cook. A shared triangle or part
// belongs to one removal list only, regardless of the order of the sites.
for(const group of Object.values(addresses)){
 const removed=new Set(),parts=new Set()
 for(const p of group.sites){
  const runs=[]
  for(const [start,n] of p.runs)for(let i=start;i<start+n;i++){
   if(removed.has(i))continue
   removed.add(i)
   const last=runs.at(-1)
   if(last&&last[0]+last[1]===i)last[1]++
   else runs.push([i,1])
  }
  p.runs=runs
  p.rows=p.rows.filter(row=>{
   const key=row.join(':')
   if(parts.has(key))return false
   parts.add(key);return true
  })
 }
}
const blob=gzipSync(JSON.stringify({cook:manifest.source.hash,version:manifest.hash,...catalogue,addresses}),{level:8})
const hash=createHash('sha256').update(blob).digest('hex').slice(0,16)
writeFileSync('public-data/houses.dat',blob)
writeFileSync('house-file.js',"// Generated by fit-homes.mjs\nexport const houseFile='houses-"+hash+".dat'\n")
console.log(blob.length)
