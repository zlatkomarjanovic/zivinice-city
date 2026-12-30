// Family houses of the whole town, cell by cell around the visitor or all at once for the cook.
// The houses come from the library (homes-designs.js, homes-form.js, homes-town.js), the yards from
// yard-plan.js. Only outlines that are no rectangles (about 30) and blocks of flats keep the older way
// below: a plastered skin 20 cm in front of the base wall with true reveals, windows and doors.
// All choices are fixed by the building number. Status: estimate, except the outline and the storeys.
import {yardPlan,unitOf} from './yard-plan.js'
import {kerbOf} from './road-surface.js'
import {facadeWalls,houseIndex} from './house-openings.js'
import {townHousesSteps,tiledHouseShells} from './homes-town.js'
import {makeParts,isPart} from './homes-parts.js'
const CELL=96,LOAD=175,KEEP=240,NEAR=38,SKIN=.2

const rngOf=id=>{let s=(Math.abs(id)*2654435761+12345)>>>0;return()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
const pick=(r,a)=>a[Math.floor(r()*a.length)]
const wn=(w,h)=>'house_win_'+String(Math.round(w*100)).padStart(3,'0')+'x'+String(Math.round(h*100)).padStart(3,'0')

const PAINT=['f1e8d4','ede0bd','efcfb0','e8b8a0','f2e4a6','cfdcb8','c9d9e3','f4f2ec','d4d3cf','d7a183','f0dcc8','e9d3a0']
const INSUL=['f2f2ee','e9e9e4','b9bcbe','f1c24a','e08a3c','c9694f','86a98c','7fa6c6','f4f0e6','d9d6cf']
// Wall colours read from the film, by building number.
const SEEN={944701749:'e6dcc3',944701750:'e6c9c0',944701751:'e8dcc6'}
const WEATH=['f0e6cc','e8dcc0','e4d8c4','efe3c6']
const FRAME=[0xf4f4f0,0xf4f4f0,0xf4f4f0,0xf4f4f0,0xf4f4f0,0xf4f4f0,0x7a4a26,0x7a4a26,0x3a3d40]
const SHUT=[0xf2f0e8,0xe0d6bd,0x6b4a33,0xa9adaf,0x3d4043,0x7a4a26]
const ROOM=[0x20262b,0x2b2622,0x6b6254,0xc9bfa5,0x8f99a0,0xd8d2c2,0x37312b,0xb9a98a]
const DOORC=[0xf4f4f0,0x7a4a26,0x3a3d40,0x5c3a24]
const GARC=[0xf4f4f0,0xb9bcbe,0x7a4a26,0x3d4043,0x6b8e5a]

// A full neighborhood.py gable already has a matching facade and chimney.
// Small houses often fall below the street-front density threshold.
export function detailedRoofOwners(chunks,mats,at){
 const tiles=new Set([mats.olderTile,mats.orangeTile,mats.slateTile].filter(Boolean))
 const counts=new Map(),owned=new Set()
 for(const [mesh] of chunks)if(tiles.has(mesh.material)){
  const p=mesh.geometry.attributes.position.array
  for(let j=0;j<p.length;j+=9){
   const area=Math.abs((p[j+3]-p[j])*(p[j+8]-p[j+2])-(p[j+6]-p[j])*(p[j+5]-p[j+2]))
   if(area<4)continue
   const id=at((p[j]+p[j+3]+p[j+6])/3,(p[j+2]+p[j+5]+p[j+8])/3)
   if(id<0)continue
   const count=(counts.get(id)||0)+1
   counts.set(id,count)
   if(count===4)owned.add(id)
  }
 }
 return owned
}
export function dressHomes(...a){const run=dressHomesSteps(...a);for(;;){const r=run.next();if(r.done)return r.value}}
export function* dressHomesSteps(city,houses,data,{paved,gardenTiles,fences=[]}={}){
  const {T,D,scene,ground,kit,pbr,chunks,mats}=city
  const has=n=>kit.has(n)||isPart(n)
  if(!has('house_win_090x120')||!houses||(typeof location==='undefined'?new URLSearchParams(''):new URLSearchParams(location.search)).get('nodress')==='1')return null
  if(tiledHouseShells(city))return null
  const blocks=D.blocks,N=blocks.length
  const byId=new Map();for(const row of houses)byId.set(row[0],row)
  for(const id of D.openSites||[])byId.delete(id)
  // The parish house has its own complete facade in church.js. A second skin hid it.
  byId.delete(-64407)
  // The mapped garage rows have their own shells, detached homes and yards do not belong here.
  for(const id of [238956470,238961857,944704823,944704825,238953910])byId.delete(id)
  // ---- doors of the base data (front door or garage per house) ----
  const entryOf=new Map()
  for(const r of data?.links||[]){if(!(r[10]&1))entryOf.set(r[0],{x:r[1],z:r[2],a:r[3],garage:!!(r[10]&4),drive:true})}
  for(const r of data?.doors||[])if(!entryOf.has(r[0]))entryOf.set(r[0],{x:r[1],z:r[2],a:r[3],garage:false})
  // ---- spatial hashes ----
  const polys=new Array(N),cent=new Array(N),bb=new Array(N)
  const bh=new Map(),bk=(a,b)=>a*4096+b
  for(let i=0;i<N;i++){
    if(!(i&511))yield
    let p=blocks[i][0];if(p.length>2&&p[0][0]===p.at(-1)[0]&&p[0][1]===p.at(-1)[1])p=p.slice(0,-1)
    polys[i]=p
    let cx=0,cz=0,x0=1e9,x1=-1e9,z0=1e9,z1=-1e9
    for(const [x,z] of p){cx+=x;cz+=z;x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z)}
    cent[i]=[cx/p.length,cz/p.length];bb[i]=[x0,z0,x1,z1]
    for(let a=Math.floor(x0/32);a<=Math.floor(x1/32);a++)for(let b=Math.floor(z0/32);b<=Math.floor(z1/32);b++){
      const k=bk(a,b);if(!bh.has(k))bh.set(k,[]);bh.get(k).push(i)}
  }
  const inside=(p,x,z)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){
    const [xi,zi]=p[i],[xj,zj]=p[j];if((zi>z)!==(zj>z)&&x<(xj-xi)*(z-zi)/(zj-zi)+xi)c=!c}return c}
  const taken=(x,z,self)=>{for(const i of bh.get(bk(Math.floor(x/32),Math.floor(z/32)))||[])if(i!==self&&x>=bb[i][0]&&x<=bb[i][2]&&z>=bb[i][1]&&z<=bb[i][3]&&inside(polys[i],x,z))return true;return false}
  // roads
  const rh=new Map(),segs=[]
  for(const [kind,w,pts] of D.roads){
    if(kind!=='road'||w<3)continue
    yield
    for(let i=1;i<pts.length;i++){
      const [x,z]=pts[i-1],[u,v]=pts[i],s=[x,z,u-x,v-z,w/2];segs.push(s)
      for(let a=Math.floor((Math.min(x,u)-30)/32);a<=Math.floor((Math.max(x,u)+30)/32);a++)for(let b=Math.floor((Math.min(z,v)-30)/32);b<=Math.floor((Math.max(z,v)+30)/32);b++){
        const k=bk(a,b);if(!rh.has(k))rh.set(k,[]);rh.get(k).push(s)}
    }
  }
  const roadFor=(x,z)=>{let best=null
    for(const [sx,sz,dx,dz,hw] of rh.get(bk(Math.floor(x/32),Math.floor(z/32)))||[]){
      const t=Math.max(0,Math.min(1,((x-sx)*dx+(z-sz)*dz)/(dx*dx+dz*dz||1)));const rx=sx+dx*t-x,rz=sz+dz*t-z,d=Math.hypot(rx,rz)-hw
      if(!best||d<best.d)best={d,rx,rz,w:hw*2,l:Math.hypot(rx,rz)||1}}
    return best}
  yield
  // ---- which houses we dress ----
  const mark=new Set()
  // houses that already carry detailed street fronts in the base mesh keep them
  const at=houseIndex(D),detailed=detailedRoofOwners(chunks,mats,at)
  {
    const hv=new Map(),hk=(x,z)=>Math.floor(x/10)*4096+Math.floor(z/10)
    for(const [mesh] of chunks){
      const m=mesh.material,key=Object.keys(mats).find(k=>mats[k]===m)
      if(!key||!(key==='joinery'||key.startsWith('stucco')))continue
      yield
      const a=mesh.geometry.attributes.position
      for(let i=0;i<a.count;i+=3){const k=hk(a.getX(i),a.getZ(i));hv.set(k,(hv.get(k)||0)+1)}
    }
    if(hv.size)for(let i=0;i<N;i++){
      if(!(i&511))yield
      const [x0,z0,x1,z1]=bb[i];let c=0
      for(let a=Math.floor(x0/10);a<=Math.floor(x1/10);a++)for(let b=Math.floor(z0/10);b<=Math.floor(z1/10);b++)c+=hv.get(a*4096+b)||0
      if(c>60)detailed.add(i)
    }
  }
  yield
  const gardenSites=[],dress=[]
  // Houses of three floors and small blocks of flats outside the centre had only painted walls. They
  // get the same skin, as long as the base wall is still theirs. The centre keeps its own facades.
  const tall=new Set(),painted=new Set()
  for(const w of facadeWalls(chunks,mats))for(const s of [.3,-.3]){const k=at(w.x+w.dx*w.L/2-w.dz*s,w.z+w.dz*w.L/2+w.dx*s);if(k>=0){painted.add(k);break}}
  const exclude=new Set([944706688,1004684502,455118495,835820096,198669873,198669886,198669875,238958083,198670558,238953628,238959778,835820898,198669879,238953781,238964237,835820095,944704832,238952407,238956302,198669896,944704830,944704831,944706658,944706659,944706660,944706661,944706662,944706663,944706664,
    // Their fronts, balconies and signs are modelled by hand (courtyard, school-kit, markanova, walk-start,
    // walk-end, promenade, culture, shopkit): a second house in the same place left those hanging in the air.
    238965764,238691707,238691709,238691549,238691543,238961859,238961858,238961860,238961852,944715051,944701802,944848384,658598122,944704813,238956305,944704812,944714996,944704845,944704816,944704814,944704829,238953632,944704815,944704827,1004679148,-16060])
  for(let i=0;i<N;i++){
    if(!(i&511))yield
    const row=byId.get(blocks[i][1]);if(!row||row[1]!==0&&!(row[1]===2&&painted.has(i)&&Math.hypot(cent[i][0],cent[i][1]+250)>700))continue
    const p=polys[i];if(p.length<4)continue
    const [x0,z0,x1,z1]=bb[i];if(x1-x0<3.5||z1-z0<3.5)continue
    if(city.excludeHouse?.(cent[i][0],cent[i][1]))continue
    let size=0;if(row[1]===2){tall.add(i);p.forEach(([a,b],k)=>{const [c,d]=p[(k+1)%p.length];size+=(a*d-c*b)/2})}
    // A block of flats stands on common ground, without a garden of its own.
    if(Math.abs(size)<280&&(!exclude.has(blocks[i][1])||(blocks[i][1]>=944706658&&blocks[i][1]<=944706664)))gardenSites.push(i)
    if(exclude.has(blocks[i][1])||detailed.has(i))continue
    dress.push(i);mark.add(i)
  }
  const cells=new Map()
  for(const i of dress){const k=Math.floor(cent[i][0]/CELL)+','+Math.floor(cent[i][1]/CELL);if(!cells.has(k))cells.set(k,{k,ids:[],x:(Math.floor(cent[i][0]/CELL)+.5)*CELL,z:(Math.floor(cent[i][1]/CELL)+.5)*CELL,state:0})
    cells.get(k).ids.push(i)}
  for(const i of gardenSites){const a=Math.floor(cent[i][0]/CELL),b=Math.floor(cent[i][1]/CELL),k=a+','+b;if(!cells.has(k))cells.set(k,{k,ids:[],x:(a+.5)*CELL,z:(b+.5)*CELL,state:0});(cells.get(k).yards??=[]).push(i)}
  yield
  // ---- the houses themselves ----
  const homes=yield* townHousesSteps({T,D,ground,pbr,dress,polys,cent,bb,near:(x,z)=>bh.get(bk(Math.floor(x/32),Math.floor(z/32)))||[],inside,byId,entryOf,roadFor,taken,tall})
  yield
  homes.gone=yield* homes.clearSteps(chunks,mats)
  yield
  const plan=D.yardPlan=yardPlan({D,housing:{links:data?.links||[],doors:data?.doors||[]},ground,kerb:kerbOf(D.roads),walks:scene.userData.walks,sites:gardenSites,has,fixed:fences,paved:(x,z)=>!!scene.userData.worksPaved?.(x,z),posts:()=>[...D.poles||[],...(D.signsUp||[]).map(s=>Array.isArray(s)?{x:s[0],z:s[1]}:s)]})

  yield
  // ---- materials ----
  const wall=(key,sc)=>{const m=pbr.get(key,{scale:sc});m.vertexColors=true;return m}
  const M={
    paint:wall('plaster_white',1.0001),weath:wall('plaster_weathered',1.0001),insul:wall('facade_insulation',1.0001),
    brick:wall('brick_hollow',1.0001),conc:wall('plaster_white',1.0002)
  }
  const glaze=new T.MeshStandardMaterial({color:0x26323b,roughness:.04,metalness:.55,envMapIntensity:1.6})
  const room=new T.MeshStandardMaterial({color:0xffffff,roughness:.92,metalness:0})
  const solarMat=new T.MeshStandardMaterial({color:0x14213a,roughness:.25,metalness:.6,envMapIntensity:1.2})
  const polyMat=new T.MeshStandardMaterial({color:0xdde8ea,roughness:.2,transparent:true,opacity:.55,depthWrite:false})
  const tintable=m=>{const n=m.userData?.pbr||m.name;return n==='pvc_white'||n==='metal_painted'||n==='roof_tile_red'}
  const roleOf=m=>{const n=m.name||'';return n.startsWith('house_glass')?'glass':n.startsWith('house_interior')?'room':n.startsWith('house_solar')?'solar':n.startsWith('house_poly')?'poly':tintable(m)?'frame':'none'}

  // ---- per cell storage ----
  const claimed=new Map()
  const live=new Map()    // cell key -> {group,inst:Map(name->{m:[],c:[],p:[]})}
  const root=new T.Group();root.name='Dressed houses';scene.add(root)
  const pools=new Map()
  const tmpM=new T.Matrix4(),tmpQ=new T.Quaternion(),tmpV=new T.Vector3(),tmpS=new T.Vector3(),UP=new T.Vector3(0,1,0)
  const col=new T.Color(),tmpX=new T.Vector3(),tmpZ=new T.Vector3(),tmpP=new T.Vector3()

  function build(cell){
    const G={};for(const k of Object.keys(M))G[k]={p:[],n:[],uv:[],c:[],i:[]}
    const inst=new Map()
    const add=(name,x,y,z,yaw,sx,sy,sz,frame=0xffffff,rm=0xffffff)=>{
      if(!has(name))return
      tmpM.compose(tmpV.set(x,y,z),tmpQ.setFromAxisAngle(UP,yaw),tmpS.set(sx,sy,sz))
      push(name,tmpM,frame,rm)
    }
    const push=(name,mat,frame,rm)=>{
      let s=inst.get(name);if(!s){s={m:[],c:[],p:[]};inst.set(name,s)}
      s.m.push(...mat.elements);s.c.push(frame,rm);s.p.push(mat.elements[12],mat.elements[14])
    }
    const addBasis=(name,ax,ay,az,pos,frame)=>{
      if(!has(name))return
      tmpM.makeBasis(ax,ay,az).setPosition(pos);push(name,tmpM,frame,0xffffff)
    }
    function quad(g,a,b,c,d,nx,ny,nz,u0,v0,u1,v1,tint,shade0=1,shade1=1){
      const G_=G[g],o=G_.p.length/3
      G_.p.push(...a,...b,...c,...d)
      for(let k=0;k<4;k++)G_.n.push(nx,ny,nz)
      G_.uv.push(u0,v0,u1,v0,u1,v1,u0,v1)
      const s=[shade0,shade0,shade1,shade1]
      for(let k=0;k<4;k++)G_.c.push(tint[0]*s[k],tint[1]*s[k],tint[2]*s[k])
      // orient to the given normal
      const e1=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],e2=[c[0]-a[0],c[1]-a[1],c[2]-a[2]]
      const cx=e1[1]*e2[2]-e1[2]*e2[1],cy=e1[2]*e2[0]-e1[0]*e2[2],cz=e1[0]*e2[1]-e1[1]*e2[0]
      if(cx*nx+cy*ny+cz*nz>=0)G_.i.push(o,o+1,o+2,o,o+2,o+3);else G_.i.push(o,o+2,o+1,o,o+3,o+2)
    }
    const S=homes.cell(cell.ids.filter(i=>!globalThis.__streetClaimed?.(cent[i][0],cent[i][1])),cell.x,cell.z)
    for(const q of S.parts){
      if(q.X)push(q.name,tmpM.set(q.X[0],q.Y[0],q.Z[0],q.o[0],q.X[1],q.Y[1],q.Z[1],q.o[1],q.X[2],q.Y[2],q.Z[2],q.o[2],0,0,0,1),q.c,0xffffff)
      else add(q.name,q.x,q.y,q.z,q.yaw,q.sx,q.sy,q.sz,q.c,q.r)
    }
    for(const i of cell.ids){if(homes.plans.has(i)||globalThis.__streetClaimed?.(cent[i][0],cent[i][1]))continue;try{house(i)}catch(e){console.error('[houses]',blocks[i][1],e)}}

    function house(i){
      const id=blocks[i][1],row=byId.get(id),rng=rngOf(id)
      let p=polys[i].map(q=>[q[0],q[1]])
      const [h,nn,roofk]=[row[2],Math.max(1,Math.min(4,row[3])),row[4]]
      let S=0;for(let k=0;k<p.length;k++){const q=p[(k+1)%p.length];S+=p[k][0]*q[1]-q[0]*p[k][1]}
      const area=Math.abs(S)/2
      const hipPoly=p.slice()
      if(S>0)p.reverse()
      const n=p.length,[cx,cz]=cent[i]
      const base=ground(cx,cz),top=base+h,f0=base+.14,fh=(h-.14)/nn
      // style
      const r=rng()
      const unfinished=nn>=2&&rng()<.27
      let style=r<.5?'paint':r<.6?'weath':r<.9?'insul':'block'
      if(unfinished&&(style==='insul'||style==='block'))style='paint'
      const tintHex=style==='paint'?pick(rng,PAINT):style==='weath'?pick(rng,WEATH):pick(rng,INSUL)
      const seen=SEEN[id];if(seen)style='paint'
      col.setHex(style==='block'?0xb9b9b2:parseInt(seen||tintHex,16));const gain=style==='insul'?2.1:style==='block'?1.5:1.85;const base3=[col.r*gain,col.g*gain,col.b*gain]
      const frameC=pick(rng,FRAME),shutC=pick(rng,SHUT),doorC=pick(rng,DOORC),garC=pick(rng,GARC)
      const shutter=rng()<.5,shutState=rng()
      // Age has its own dice, so that a house keeps the colour and the windows it had before.
      const old=rngOf(id*5+3),flats=tall.has(i),wear=seen?0:old()*(style==='insul'?.45:1),band=!unfinished&&style!=='block'&&nn>=2&&old()<.24
      // normals and offset outline
      const nrm=[],tan=[]
      for(let k=0;k<n;k++){const a=p[k],b=p[(k+1)%n],dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz)||1;nrm.push([-dz/L,dx/L]);tan.push([dx/L,dz/L])}
      const offs=(d)=>p.map((q,k)=>{const a=nrm[(k-1+n)%n],b=nrm[k],den=Math.max(.35,1+a[0]*b[0]+a[1]*b[1]);return [q[0]+(a[0]+b[0])/den*d,q[1]+(a[1]+b[1])/den*d]})
      const Q=offs(SKIN)
      // floor of the terrain around
      let gmin=1e9,gmax=-1e9
      for(const q of Q){const g=ground(q[0],q[1]);gmin=Math.min(gmin,g);gmax=Math.max(gmax,g)}
      const yBot=Math.min(gmin,base)-.45,plinthTop=Math.max(f0+.35,Math.min(gmax+.2,f0+1.1))
      // front edge
      let front=-1,entry=entryOf.get(i),entryU=null
      const lens=Q.map((q,k)=>Math.hypot(Q[(k+1)%n][0]-q[0],Q[(k+1)%n][1]-q[1]))
      if(entry){let bd=1e9;for(let k=0;k<n;k++){
        const dxn=Math.cos(entry.a)*nrm[k][0]+Math.sin(entry.a)*nrm[k][1];if(dxn<.7)continue
        const a=p[k],t=tan[k],u=(entry.x-a[0])*t[0]+(entry.z-a[1])*t[1],dd=Math.abs((entry.x-a[0])*nrm[k][0]+(entry.z-a[1])*nrm[k][1])
        if(dd<bd&&u>-.5&&u<lens[k]+.5){bd=dd;front=k;entryU=u}}}
      if(front<0){entry=null;let bs=1e9
        for(let k=0;k<n;k++){if(lens[k]<3)continue
          const a=p[k],t=tan[k],mx=a[0]+t[0]*lens[k]/2,mz=a[1]+t[1]*lens[k]/2,rd=roadFor(mx,mz)
          if(!rd)continue;const al=(nrm[k][0]*rd.rx+nrm[k][1]*rd.rz)/rd.l;if(al<.6||rd.d>45)continue
          const sc=rd.d-lens[k]*.05-al*3;if(sc<bs){bs=sc;front=k}}}
      if(front<0){let bl=0;for(let k=0;k<n;k++)if(lens[k]>bl){bl=lens[k];front=k}}
      // what is blind (neighbour touches the wall)
      const blind=lens.map((L,k)=>{const a=p[k],t=tan[k];for(const f of [.3,.5,.7]){
        if(taken(a[0]+t[0]*L*f+nrm[k][0]*1.1,a[1]+t[1]*L*f+nrm[k][1]*1.1,i))return true}return false})
      // ---------- roof details first (need hip geometry) ----------
      const roofInfo=roof()
      function roof(){
        let E
        if(roofk==='hip'&&p.length===4){
          E=p.map(q=>[cx+(q[0]-cx)*1.042,cz+(q[1]-cz)*1.042])
          let [a,b,c,d]=hipPoly
          if(Math.hypot(a[0]-b[0],a[1]-b[1])>Math.hypot(b[0]-c[0],b[1]-c[1]))[a,b,c,d]=[b,c,d,a]
          const m=[(a[0]+b[0])/2,(a[1]+b[1])/2],nm=[(c[0]+d[0])/2,(c[1]+d[1])/2]
          const hh=top+Math.min(3.8,Math.hypot(a[0]-b[0],a[1]-b[1])*.275)
          const rr=[m[0]+(nm[0]-m[0])*.24,m[1]+(nm[1]-m[1])*.24],ss=[m[0]+(nm[0]-m[0])*.76,m[1]+(nm[1]-m[1])*.76]
          const sc=q=>[cx+(q[0]-cx)*1.042,cz+(q[1]-cz)*1.042]
          return {hip:true,E,r:rr,s:ss,hh,corners:[a,b,c,d].map(sc)}
        }
        E=offs(SKIN+.22)
        return {hip:false,E}
      }
      // ---------- wall skin ----------
      const floorsY=k=>f0+k*fh
      const emit=(k)=>{
        const A=Q[k],B=Q[(k+1)%n],L=lens[k],t=tan[k],nm=nrm[k]
        const ops=[]
        const front_=k===front
        const P=(u,y)=>[A[0]+t[0]*u,y,A[1]+t[1]*u]
        const clampU=(u,w)=>Math.max(.55+w/2,Math.min(L-.55-w/2,u))
        const open=(u,w,y0,h_)=>{ops.push({u0:u-w/2,u1:u+w/2,y0,y1:y0+h_})}
        const dressOne=()=>{}
        // A neighbour close to the wall takes its windows, never the front door.
        const doorFree=front_&&entryU!==null&&!taken(p[k][0]+t[0]*entryU+nm[0]*1.1,p[k][1]+t[1]*entryU+nm[1]*1.1,i)
        const free=L>2.4&&(!blind[k]||doorFree)
        if(free){
          const usable=L-1.3,bays=front_?Math.max(L>5?2:1,Math.round(usable/2.7)):Math.max(1,Math.round(usable/3.3))
          const bw=usable/bays
          // entrance / garage on front
          let doorU=null,garU=null
          if(front_){
            if(entry?.garage&&entryU!==null&&L>4.4){garU=clampU(entryU,2.6)}
            else if(entryU!==null&&L>2.6)doorU=clampU(entryU,1.1)
            else doorU=clampU(L*(rng()<.5?.3:.7),1.1)
            if(garU!==null&&L>7.2){doorU=garU<L/2?clampU(L-1.0-.6,1.1):clampU(1.0+.6,1.1);if(Math.abs(doorU-garU)<2.3)doorU=null}
            else if(garU!==null)doorU=null
          }
          const slots=[]
          for(let b=0;b<bays;b++)slots.push(.65+bw*(b+.5))
          // balcony
          let balU=null,balW=0,balStyle=null
          if(front_&&nn>=2&&rng()<(flats?.85:.55)&&L>5){balW=L>7.4&&rng()<.5?3.4:2.4;balU=Math.max(.75+balW/2,Math.min(L-.75-balW/2,(doorU!==null&&doorU<L/2)?L*.68:(doorU!==null?L*.3:L/2+(rng()-.5)*L*.2)))
            balStyle=pick(rng,['iron','bars','glass','concrete','iron','concrete']);if(doorU!==null&&Math.abs(balU-doorU)<balW/2+.9)balU=null}
          // stairs on a free side
          let stairU=null,stairSide=0
          if(!front_&&nn>=2&&k===stairEdge&&L>7.6){stairSide=rng()<.5?1:-1;stairU=stairSide>0?.7:L-.7}
          for(let lv=0;lv<nn;lv++){
            const fy=floorsY(lv)
            for(let b=0;b<slots.length;b++){
              let u=slots[b]
              const w0=bw-.75
              // skip if clashing with door, garage, balcony, stairs
              const clash=(c,wc)=>c!==null&&Math.abs(u-c)<wc
              if(lv===0&&(clash(doorU,.55+.9)||clash(garU,1.3+.9)))continue
              if(lv>0&&(clash(balU,balW/2+.8)&&balU!==null)){continue}
              if(lv>0&&stairU!==null&&Math.abs(u-(stairSide>0?.7+2.5:L-.7-2.5))<2.9)continue
              let wpick
              if(front_)wpick=lv===0?pick(rng,[[1.5,1.4],[1.2,1.4],[1.8,1.4],[1.2,1.4]]):pick(rng,[[1.2,1.4],[.9,1.4],[1.5,1.4]])
              else wpick=pick(rng,[[.9,1.2],[1.2,1.4],[.9,1.4],[.6,.9],[.9,1.2]])
              let [w,hh]=wpick;while(w>w0&&w>.9){w=w===1.8?1.5:w===1.5?1.2:w===1.2?.9:.6}
              if(w>w0+.2)continue
              if(!front_&&rng()<.12)continue
              // the upstairs door at the outside stair needs its own piece of wall
              if(lv===1&&stairU!==null&&Math.abs(u-(stairSide>0?.7+5.55:L-.7-5.55))<.5+w/2+.12)continue
              const sill=fy+(wpick[1]<1?(w<.7?1.5:1.1):.95)
              const hgt=wpick[1]<1?(w<.7?.6:.9):hh
              const nameW=hgt===.6&&w===.6?wn(.6,.6):wn(w,hgt===1.2?1.2:(hgt<1?.9:1.4))
              const useW=nameW.includes('060x090')?.6:w
              const real=nameW.endsWith('060x060')?[.6,.6]:nameW.endsWith('060x090')?[.6,.9]:nameW.endsWith('090x120')?[.9,1.2]:nameW.endsWith('090x140')?[.9,1.4]:nameW.endsWith('120x140')?[1.2,1.4]:nameW.endsWith('150x140')?[1.5,1.4]:[1.8,1.4]
              open(u,real[0],sill,real[1])
              const o=ops.at(-1);o.kind='win';o.name=nameW;o.rw=real[0];o.rh=real[1];o.u=u;o.y=sill;o.lv=lv
            }
          }
          if(doorU!==null){ops.push({u0:doorU-.55,u1:doorU+.55,y0:f0,y1:f0+2.1+.02,kind:'door',u:doorU,y:f0});
            // the door unit is 1.0 wide; the reveal is 1.0
            const o=ops.at(-1);o.u0=doorU-.5;o.u1=doorU+.5;o.y1=f0+2.1}
          if(garU!==null){const gw=2.5;ops.push({u0:garU-gw/2,u1:garU+gw/2,y0:f0,y1:f0+2.1,kind:'garage',u:garU,y:f0})}
          // Taller houses carry a balcony on every floor above the entrance.
          if(balU!==null){const dw=balW>3?1.4:.9;for(let lv=1;lv<(flats?nn:2);lv++)ops.push({u0:balU-dw/2,u1:balU+dw/2,y0:floorsY(lv),y1:floorsY(lv)+2.2,kind:'bdoor',u:balU,y:floorsY(lv),dw,balW,balStyle})}
          if(stairU!==null){const du=stairSide>0?.7+5.0+.55:L-.7-5.0-.55;const o={u0:du-.5,u1:du+.5,y0:floorsY(1),y1:floorsY(1)+2.1,kind:'udoor',u:du,y:floorsY(1),side:stairSide,foot:stairSide>0?.7:L-.7};ops.push(o)}
        }
        // ---- wall quads with openings ----
        const bps=new Set([0,L]);for(const o of ops){bps.add(Math.max(0,o.u0));bps.add(Math.min(L,o.u1))}
        const U=[...bps].sort((a,b)=>a-b)
        const yTop=top
        const cuts=[plinthTop]
        if(unfinished){cuts.push(floorsY(1)-.12,floorsY(1)+.12)}
        // Splashed and damp above the plinth, dark below the gutter.
        if(wear>.2)cuts.push(plinthTop+.55)
        if(wear>.5)cuts.push(yTop-.35)
        for(let q=0;q<U.length-1;q++){
          const ua=U[q],ub=U[q+1];if(ub-ua<1e-3)continue
          const cov=ops.filter(o=>o.u0<=ua+1e-3&&o.u1>=ub-1e-3).map(o=>[o.y0,o.y1]).sort((a,b)=>a[0]-b[0])
          let y=yBot;const ranges=[]
          for(const [a,b] of cov){if(a>y+1e-3)ranges.push([y,a]);y=Math.max(y,b)}
          if(y<yTop-1e-3)ranges.push([y,yTop])
          for(const [ra,rb] of ranges){
            const ys=[ra,...cuts.filter(c=>c>ra+1e-3&&c<rb-1e-3).sort((a,b)=>a-b),rb]
            for(let s=0;s<ys.length-1;s++){
              const ya=ys[s],yb=ys[s+1],ym=(ya+yb)/2
              let g=style==='weath'?'paint':style==='block'?'conc':style
              if(ym<plinthTop)g='conc'
              else if(unfinished&&ym>floorsY(1)+.12)g='brick'
              else if(unfinished&&ym>floorsY(1)-.12)g='conc'
              const tn=g==='brick'?[1.25,1.25,1.25]:g==='conc'?[.86*base3[0]+.12,.86*base3[1]+.12,.86*base3[2]+.12]:base3
              const sh=y=>.9+.1*Math.min(1,Math.max(0,(y-base)/1.6))-(wear>.2?.3*wear*Math.max(0,1-Math.max(0,y-plinthTop)/.55):0)-(wear>.5?.2*wear*Math.max(0,1-(yTop-y)/.35):0)
              quad(g,P(ua,ya),P(ub,ya),P(ub,yb),P(ua,yb),nm[0],0,nm[1],ua,ya,ub,yb,tn,sh(ya),sh(yb))
            }
          }
        }
        // ---- traces of time and of building in stages ----
        const free_=(u,v,y0,y1)=>u>.12&&v<L-.12&&!ops.some(o=>o.u0-.22<v&&o.u1+.22>u&&o.y0-.12<y1&&o.y1+.35>y0)
        const out_=(u,y,d)=>{const q=P(u,y);return [q[0]+nm[0]*d,y,q[2]+nm[1]*d]}
        const strip=(g,u0,u1,y0,y1,d,tn)=>quad(g,out_(u0,y0,d),out_(u1,y0,d),out_(u1,y1,d),out_(u0,y1,d),nm[0],0,nm[1],u0,y0,u1,y1,tn)
        if(unfinished&&L>1.2)for(const u of [0,L-.28])for(let lv=1;lv<nn;lv++)strip('conc',u,u+.28,floorsY(lv)+.12,lv===nn-1?yTop:floorsY(lv+1)+.12,.008,[.92,.91,.88])
        if(band&&L>1.2){const y=floorsY(1);let u=0;for(const o of [...ops.filter(o=>o.y0<y+.09&&o.y1>y-.09)].sort((a,b)=>a.u0-b.u0).concat({u0:L,u1:L})){if(o.u0-u>.1)strip(style==='insul'?'insul':'paint',u,o.u0,y-.09,y+.09,.014,[1.75,1.72,1.62]);u=Math.max(u,o.u1)}}
        // Fallen plaster shows the brick, low on the wall or below the gutter.
        if(wear>.66&&(style==='paint'||style==='weath')&&L>2.2&&!blind[k])for(let s=0;s<(wear>.86?2:1);s++){
          const r0=.22+old()*.38,u=.2+r0*1.3+old()*(L-.4-r0*2.6),y=old()<.7?plinthTop+r0*.8+old()*.5:yTop-.25-r0,turn=old()*6.28,pts=[]
          if(!free_(u-r0*1.35,u+r0*1.35,y-r0,y+r0)||unfinished&&y+r0>floorsY(1)-.15)continue
          for(let q=0;q<9;q++){const a=turn+q*Math.PI*2/9,e=r0*(.62+old()*.42);pts.push([u+Math.cos(a)*e*1.3,Math.max(plinthTop+.01,Math.min(yTop-.03,y+Math.sin(a)*e))])}
          const G_=G.brick,o=G_.p.length/3
          for(const [a,b] of [[u,y],...pts]){G_.p.push(...out_(a,b,.01));G_.n.push(nm[0],0,nm[1]);G_.uv.push(a,b);G_.c.push(1.05,1.02,1)}
          for(let q=0;q<9;q++)G_.i.push(o,o+1+q,o+1+(q+1)%9)
          // Turned to the outside like the wall.
          const c=G_.p,a=o*3,b=a+3,d=a+6,e1=[c[b]-c[a],c[b+1]-c[a+1],c[b+2]-c[a+2]],e2=[c[d]-c[a],c[d+1]-c[a+1],c[d+2]-c[a+2]]
          if((e1[1]*e2[2]-e1[2]*e2[1])*nm[0]+(e1[0]*e2[1]-e1[1]*e2[0])*nm[1]<0)for(let q=G_.i.length-27;q<G_.i.length;q+=3){const m=G_.i[q+1];G_.i[q+1]=G_.i[q+2];G_.i[q+2]=m}
        }
        // reveals
        for(const o of ops){
          const dq=(u,y)=>{const pp=P(u,y);return [pp[0]-nm[0]*SKIN,pp[1],pp[2]-nm[1]*SKIN]}
          const gm=(y)=>unfinished&&y>floorsY(1)+.12?'brick':style==='insul'?'paint':style==='weath'?'paint':style==='block'?'conc':style
          const tn=[1,1,1].map((_,c)=>gm(o.y0)==='brick'?1:base3[c]*.92)
          const g=gm(o.y0)
          quad(g,P(o.u0,o.y0),dq(o.u0,o.y0),dq(o.u0,o.y1),P(o.u0,o.y1),t[0],0,t[1],0,0,SKIN,o.y1-o.y0,tn)
          quad(g,P(o.u1,o.y0),dq(o.u1,o.y0),dq(o.u1,o.y1),P(o.u1,o.y1),-t[0],0,-t[1],0,0,SKIN,o.y1-o.y0,tn)
          quad(g,P(o.u0,o.y1),dq(o.u0,o.y1),dq(o.u1,o.y1),P(o.u1,o.y1),0,-1,0,0,0,SKIN,o.u1-o.u0,tn,.8,.8)
          if(o.kind==='win'||o.kind==='bdoor'||o.kind==='udoor'||o.kind==='door'||o.kind==='garage')
            quad(g,P(o.u0,o.y0),dq(o.u0,o.y0),dq(o.u1,o.y0),P(o.u1,o.y0),0,1,0,0,0,SKIN,o.u1-o.u0,tn)
        }
        // ---- instances ----
        const yaw=Math.atan2(nm[0],nm[1])
        const at=(u,y,du=0,dd=0)=>[A[0]+t[0]*(u+du)+nm[0]*dd,y,A[1]+t[1]*(u+du)+nm[1]*dd]
        for(const o of ops){
          const [x,y,z]=at(o.u,o.y)
          D.captureOpening?.(i,o,x,y,z,yaw,front_)
          if(o.kind==='win'){
            const room_=pick(rng,ROOM)
            add(o.name,x,y,z,yaw,1,1,1,frameC,room_)
            if(shutter){
              const sx=(o.rw+.1)
              add('house_shutter_box',x,y+o.rh,z,yaw,sx,1,1,shutC)
              const st=shutState<.5?0:shutState<.8?.45:1
              const rr=o.lv===0&&front_?st:st
              if(rr>0)add('house_shutter_slats',x,y+o.rh,z,yaw,o.rw+.02,Math.min(o.rh+.04,(o.rh+.02)*rr+.05),1,shutC)
            }
          }else if(o.kind==='door'){
            const nm_='house_door_entry_'+['a','b','c'][Math.floor(rng()*3)]
            add(nm_,x,y,z,yaw,1,1,1,doorC)
            // step slab
            const lw=1.5,ld=.95,tY=f0-.02
            const bx=(dx,dd2,dy0,dy1,w,dd,g='conc')=>{
              const c0=at(o.u,0,dx,dd2)
              const hw=w/2,ho=dd
              const pts=[[-hw,0],[hw,0],[hw,ho],[-hw,ho]].map(([a,b])=>[A[0]+t[0]*(o.u+a)+nm[0]*(dd2+b)+0,A[1]+t[1]*(o.u+a)+nm[1]*(dd2+b)])
              const gc=[.78,.78,.76]
              const [p0,p1,p2,p3]=pts
              quad(g,[p0[0],dy1,p0[1]],[p1[0],dy1,p1[1]],[p2[0],dy1,p2[1]],[p3[0],dy1,p3[1]],0,1,0,0,0,w,dd,gc)
              quad(g,[p3[0],dy0,p3[1]],[p2[0],dy0,p2[1]],[p2[0],dy1,p2[1]],[p3[0],dy1,p3[1]],nm[0],0,nm[1],0,dy0,w,dy1,gc)
              quad(g,[p0[0],dy0,p0[1]],[p3[0],dy0,p3[1]],[p3[0],dy1,p3[1]],[p0[0],dy1,p0[1]],-t[0],0,-t[1],0,dy0,dd,dy1,gc)
              quad(g,[p1[0],dy0,p1[1]],[p2[0],dy0,p2[1]],[p2[0],dy1,p2[1]],[p1[0],dy1,p1[1]],t[0],0,t[1],0,dy0,dd,dy1,gc)
            }
            const gOut=ground(...at(o.u,0,0,1.2).filter((_,q)=>q!==1))
            bx(0,0,Math.min(gOut,tY)-.3,tY,lw,ld)
            // As many steps as the ground needs.
            for(let s=1;s<7&&gOut<tY-.17*s-.1;s++)bx(0,ld+.3*(s-1),Math.min(gOut,tY-.17*s)-.3,tY-.17*s,lw+.1,s>1?.3:.32)
            const cr=rng()
            if(cr<.5)add('house_canopy_flat',x,y+2.45,z,yaw,1,1,1)
            else if(cr<.72)add('house_canopy_gable',x,y+2.5,z,yaw,1,1,1)
            if(rng()<.6)add('house_lamp',...at(o.u,y+2.0,.85,0),yaw,1,1,1)
            if(rng()<.65)add('house_meterbox',...at(o.u,y+.2,-1.25,0),yaw,1,1,1)
          }else if(o.kind==='garage'){
            add(rng()<.5?'house_door_garage_a':'house_door_garage_b',x,y,z,yaw,(o.u1-o.u0)/2.5,1,1,garC)
            // apron and a drop kerb
            const w=o.u1-o.u0+.4
            const a1=[A[0]+t[0]*(o.u-w/2)+nm[0]*.0,A[1]+t[1]*(o.u-w/2)],a2=[A[0]+t[0]*(o.u+w/2),A[1]+t[1]*(o.u+w/2)]
            const b1=[a1[0]+nm[0]*.7,a1[1]+nm[1]*.7],b2=[a2[0]+nm[0]*.7,a2[1]+nm[1]*.7]
            const y1=f0-.02
            quad('conc',[a1[0],y1,a1[1]],[a2[0],y1,a2[1]],[b2[0],y1,b2[1]],[b1[0],y1,b1[1]],0,1,0,0,0,w,.7,[.8,.8,.78])
          }else if(o.kind==='bdoor'){
            add(o.dw>1?'house_bdoor_140':'house_bdoor_090',x,y,z,yaw,1,1,1,frameC,pick(rng,ROOM))
            const bn='house_balcony_'+o.balStyle+'_'+(o.balW>3?'34':'24')
            add(bn,x,y,z,yaw,1,1,1)
            if(shutter)add('house_shutter_box',x,y+2.2,z,yaw,o.dw+.1,1,1,shutC)
            // pillars under big balconies are not modelled; keep the soffit plain
          }else if(o.kind==='udoor'){
            add('house_door_entry_c',x,y,z,yaw,1,1,1,doorC)
            add(o.side>0?'house_stairs_ext_r':'house_stairs_ext_l',...at(o.foot,f0-.14+(gmin<f0-.5?0:0),0,0).map((v,q)=>q===1?Math.min(base,gmin+.4):v),yaw,1,(floorsY(1)-Math.min(base,gmin+.4))/3.2,1)
            add('house_canopy_flat',x,y+2.45,z,yaw,1,1,1)
          }
        }
        // accessories on blind-free walls
        if(!front_&&free&&!blind[k]){
          if(rng()<.28)add('house_ac_unit',...at(L*(.2+rng()*.6),f0+1.9,0,0),yaw,1,1,1)
          if(rng()<.22&&nn>=1)add('house_dish',...at(L*(.25+rng()*.5),f0+(nn>=2?floorsY(1)-f0+1.6:2.4),0,0),yaw,1,1,1)
        }
      }
      // stairs on the longest non-front, non-blind edge
      let stairEdge=-1
      if(nn>=2&&rng()<.14){let bl=0;for(let k=0;k<n;k++)if(k!==front&&!blind[k]&&lens[k]>bl&&lens[k]>7.6){bl=lens[k];stairEdge=k}}
      for(let k=0;k<n;k++)emit(k)
      // ---------- eaves ----------
      const E=roofInfo.E,ef=top-.02
      const eNorm=[]
      for(let k=0;k<n;k++){const a=E[k],b=E[(k+1)%n],dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz)||1;eNorm.push({L,t:[dx/L,dz/L],n:[-dz/L,dx/L]})}
      const fasC=pick(rng,[[.30,.2,.14],[.95,.95,.92],[.24,.26,.28],[.30,.2,.14]])
      for(let k=0;k<n;k++){
        const a=E[k],b=E[(k+1)%n],q0=Q[k],q1=Q[(k+1)%n],en=eNorm[k]
        // soffit
        const y=top-.1
        quad('conc',[q0[0],y,q0[1]],[q1[0],y,q1[1]],[b[0],y,b[1]],[a[0],y,a[1]],0,-1,0,0,0,en.L,.5,fasC.map(v=>v*.8))
        // fascia
        quad('conc',[a[0],top-.2,a[1]],[b[0],top-.2,b[1]],[b[0],top+.04,b[1]],[a[0],top+.04,a[1]],en.n[0],0,en.n[1],0,0,en.L,.24,fasC)
        // gutter
        const yawE=Math.atan2(en.n[0],en.n[1]),segs=Math.max(1,Math.round(en.L/3))
        for(let s=0;s<segs;s++){
          const u0=en.L*s/segs
          add('house_gutter',a[0]+en.t[0]*u0+en.n[0]*.0,top-.04,a[1]+en.t[1]*u0,yawE,en.L/segs,1,1,0xf4f4f0)
        }
      }
      // downpipes at two corners
      const dpCorners=[front,(front+2)%n].filter((v,q,arr)=>arr.indexOf(v)===q)
      for(const k of dpCorners){
        const e=eNorm[k],q0=Q[k],ex=q0[0]+tan[k][0]*.3,ez=q0[1]+tan[k][1]*.3
        const g=ground(ex,ez),hgt=top-g-.12
        add('house_downpipe',ex,g,ez,Math.atan2(nrm[k][0],nrm[k][1]),1,hgt/3.28,1)
      }
      // ridge caps, chimney, solar
      if(roofInfo.hip){
        const [a,b,c,d]=roofInfo.corners,{r:rr,s:ss,hh}=roofInfo
        const line=(x0,y0,z0,x1,y1,z1)=>{
          const dir=new T.Vector3(x1-x0,y1-y0,z1-z0),L=dir.length();if(L<.3)return
          dir.divideScalar(L)
          const up=new T.Vector3(0,1,0),zv=new T.Vector3().crossVectors(dir,up).normalize(),yv=new T.Vector3().crossVectors(zv,dir).normalize()
          const cnt=Math.max(1,Math.round(L/1.5))
          for(let s=0;s<cnt;s++){
            const f=s/cnt
            addBasis('house_ridge',dir.clone().multiplyScalar(L/cnt),yv,zv.clone().multiplyScalar(1),new T.Vector3(x0+(x1-x0)*f,y0+(y1-y0)*f,z0+(z1-z0)*f),0xffffff)
          }
        }
        line(rr[0],hh,rr[1],ss[0],hh,ss[1])
        line(rr[0],hh,rr[1],a[0],top,a[1]);line(rr[0],hh,rr[1],b[0],top,b[1])
        line(ss[0],hh,ss[1],c[0],top,c[1]);line(ss[0],hh,ss[1],d[0],top,d[1])
        if(rng()<.78){
          const f=pick(rng,[.2,.35,.7,.85]),cxp=rr[0]+(ss[0]-rr[0])*f,czp=rr[1]+(ss[1]-rr[1])*f
          const yc=ground(cxp,czp)>0?hh:hh
          add('house_chimney_'+pick(rng,['a','a','b','c']),cxp+(rng()-.5)*.4,yc-.15,czp+(rng()-.5)*.4,Math.atan2(ss[0]-rr[0],ss[1]-rr[1]),1,1,1,0xffffff)
        }
      }else if(rng()<.82){
        const q=Q[(front+1)%n]
        add('house_chimney_'+pick(rng,['a','b']),q[0]*.7+cx*.3,top-.3,q[1]*.7+cz*.3,0,1,1,1)
      }
    }
    // Fences, gates and everything in the gardens come from one plan (yard-plan.js).
    for(const i of cell.yards||[])try{
      const Y=plan.yard(i)
      for(const l of Y.lines){
        const [x,z]=l.a,[u,v]=l.b,len=Math.hypot(u-x,v-z),y0=ground(x,z)-.03,y1=ground(u,v)-.03,k=len/unitOf(l.kind)
        if(!(len>.05))continue
        // The panel follows the slope, its posts stay upright.
        const dx=(u-x)/len,dz=(v-z)/len,c=l.kind==='plant_hedge_1m'||l.kind==='gate_swing'?.5:0 // models with their origin in the middle
        addBasis(l.kind,tmpX.set(dx*k,(y1-y0)/len*k,dz*k),UP,tmpZ.set(-dz,0,dx),tmpP.set(x+(u-x)*c,y0+(y1-y0)*c,z+(v-z)*c),0xffffff)
      }
      for(const q of Y.items){const k=q.scale||1;add(q.name,q.x,ground(q.x,q.z)-.02,q.z,q.yaw,k,k,k)}
      // The forest draws a tree with a card far away, like every other tree.
      for(const [name,x,z,turn,k] of Y.trees)if(has(name)){const row=[name,x,ground(x,z),z,turn,k];if(!scene.userData.plantTree?.(...row))add(...row,k,k)}
    }catch(e){console.error('[yard]',blocks[i][1],e)}
    // ---- finish geometry ----
    const group=new T.Group()
    for(const [k,g] of Object.entries(G)){
      if(!g.i.length)continue
      const geo=new T.BufferGeometry()
      geo.setAttribute('position',new T.Float32BufferAttribute(g.p,3));geo.setAttribute('normal',new T.Float32BufferAttribute(g.n,3))
      geo.setAttribute('uv',new T.Float32BufferAttribute(g.uv,2));geo.setAttribute('color',new T.Float32BufferAttribute(g.c,3))
      geo.setIndex(g.i);geo.computeBoundingSphere()
      const mesh=new T.Mesh(geo,M[k]);mesh.receiveShadow=true;mesh.castShadow=false;mesh.name='Dressed '+k
      group.add(mesh)
    }
    for(const [k,g] of Object.entries(S.G)){
      if(!g.i.length)continue
      const mesh=new T.Mesh(homes.geometry(g),homes.material(k));mesh.receiveShadow=true;mesh.castShadow=true;mesh.name='Dressed '+k;group.add(mesh)
    }
    root.add(group)
    return {group,inst}
  }

  const own=makeParts(T,pbr,{glass:glaze,room,solar:solarMat})
  // ---- instance pools (one InstancedMesh per kit part and level of detail) ----
  const frameCol=new T.Color(),roomCol=new T.Color()
  function pool(name,lod){
    const key=name+'|'+lod;let P=pools.get(key);if(P)return P
    P=[];pools.set(key,P)
    for(const part of isPart(name)?own(name):kit.meshes(name,lod)){
      const mats=Array.isArray(part.material)?part.material:[part.material]
      const m0=mats[0],role=part.role||roleOf(m0)
      let material=m0
      if(role==='glass')material=glaze;else if(role==='room')material=room;else if(role==='solar')material=solarMat;else if(role==='poly')material=polyMat
      const mesh=new T.InstancedMesh(part.geometry,material,64)
      mesh.count=0;mesh.frustumCulled=false;mesh.castShadow=false;mesh.receiveShadow=true
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      mesh.setColorAt(0,col.setHex(0xffffff));mesh.instanceColor.setUsage(T.DynamicDrawUsage)
      mesh.name='House part '+name
      root.add(mesh);P.push({mesh,part,role,cap:64})
    }
    return P
  }
  const big=new Set(['house_balcony','house_stairs','house_canopy','house_chimney'])
  function grow(e,need){
    if(need<=e.cap)return
    let cap=e.cap;while(cap<need)cap*=2
    const old=e.mesh,mesh=new T.InstancedMesh(old.geometry,old.material,cap)
    mesh.frustumCulled=false;mesh.castShadow=old.castShadow;mesh.receiveShadow=true
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.setColorAt(0,col.setHex(0xffffff));mesh.instanceColor.setUsage(T.DynamicDrawUsage);mesh.name=old.name
    root.remove(old);old.dispose();root.add(mesh);e.mesh=mesh;e.cap=cap
  }
  const pm=new T.Matrix4(),im=new T.Matrix4()
  let dirty=true,lastX=1e9,lastZ=1e9
  function rebuild(px,pz){
    dirty=false;lastX=px;lastZ=pz
    // gather
    const want=new Map()
    for(const c of live.values())for(const [name,s] of c.inst){
      const cnt=s.p.length/2
      for(let q=0;q<cnt;q++){
        const near=(s.p[2*q]-px)**2+(s.p[2*q+1]-pz)**2<NEAR*NEAR
        const key=name+'|'+(near&&!name.startsWith('tree_')?0:1)
        let l=want.get(key);if(!l){l=[];want.set(key,l)}
        l.push(s,q)
      }
    }
    for(const [key,P] of pools)if(!want.has(key))for(const e of P){e.mesh.count=0;e.mesh.visible=false}
    for(const [key,l] of want){
      const [name,lod]=key.split('|');const P=pool(name,+lod)
      const cnt=l.length/2
      for(const e of P){
        grow(e,cnt);const mesh=e.mesh
        for(let q=0;q<cnt;q++){
          const s=l[2*q],j=l[2*q+1]
          im.fromArray(s.m,j*16);pm.multiplyMatrices(im,e.part.matrix)
          mesh.setMatrixAt(q,pm)
          if(e.role==='frame'||e.role==='room'){col.setHex(s.c[2*j+(e.role==='frame'?0:1)])}else col.setHex(0xffffff)
          mesh.setColorAt(q,col)
        }
        mesh.userData.checkInstances=true
        mesh.count=cnt;mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true
        mesh.castShadow=+lod===0&&[...big].some(b=>name.startsWith(b))
        mesh.visible=true
      }
    }
  }
  function unload(c){
    const l=live.get(c.k);if(!l)return
    root.remove(l.group);l.group.traverse(o=>{if(o.isMesh)o.geometry.dispose()})
    live.delete(c.k);c.state=0;dirty=true;const m=distant?.get(c.k);if(m)m.visible=true
  }
  // Beyond the loaded cells the same houses stand as plain bodies. They are made on the first call, so the
  // streamed town, which puts this manager to rest, and the cook never pay for them.
  let distant=null
  function horizon(){
    distant=new Map();const g=new T.Group();g.name='Dressed far';root.add(g)
    for(const c of cells.values()){const m=homes.farMesh(c.ids,c.x,c.z);if(m){g.add(m);distant.set(c.k,m)}}
  }
  let shown=true
  function tick(x,z,alt=0){
    const show=alt<150
    if(!distant)horizon()
    if(show!==shown){shown=show;for(const o of root.children)if(o.name!=='Dressed far')o.visible=show;for(const [k,m] of distant)m.visible=!show||!live.has(k)}
    if(!show)return
    // unload far cells
    for(const c of cells.values())if(c.state&&Math.hypot(c.x-x,c.z-z)>KEEP)unload(c)
    // load nearest missing cell (one per call)
    let best=null,bd=1e9
    for(const c of cells.values()){
      if(c.state)continue
      const d=Math.hypot(c.x-x,c.z-z);if(d<LOAD+CELL*.7&&d<bd){bd=d;best=c}}
    if(best){
      const r=build(best);live.set(best.k,r);best.state=1;dirty=true;const m=distant.get(best.k);if(m)m.visible=false
    }
    if(dirty||(x-lastX)**2+(z-lastZ)**2>14*14)rebuild(x,z)
  }
  const gardens=gardenTiles?.(city,{gardenSites,cent,plan})
  // For engine/cook: every cell once and in a fixed order. A fence between two houses goes to
  // the house that is built first, so the walk that loads cells must not decide it. Each cell
  // is released when the caller asks for the next one, the whole town would not fit in memory.
  function* bake(){
    for(const c of cells.values())if(c.state)unload(c)
    claimed.clear()
    for(const k of [...cells.keys()].sort()){
      const c=cells.get(k),r=build(c)
      yield {key:k,x:c.x,z:c.z,group:r.group,inst:r.inst}
      root.remove(r.group);r.group.traverse(o=>{if(o.isMesh)o.geometry.dispose()})
    }
    claimed.clear();dirty=true
  }
  // parts(name): geometry, material, offset and colour role of a kit part at full detail.
  return {root,tick,gardens,has:i=>mark.has(i),count:dress.length,homes,bake,parts:name=>pool(name,0)}
}
