// Repaired asphalt: patches, collars round manholes and closed utility trenches (roadkit.js).
//
// A repair is cut out of one street. It follows the bends of that street, lies on the same faces
// as the road mesh and stays below every painted line. It ends before the next junction, stop
// line and crossing. Its saw cuts are never quite straight, newer ones have a sealed bitumen
// joint. A trench always leads somewhere: along the sewer from a manhole, or square across the
// street from the sewer to a gully or to the door of a house.
const {min,max,abs,hypot,floor,ceil,round}=Math
// Traffic lights with their own stop bars and crossings (signals.js), the rebuilt Bingo junction
// (bingo-cross.js) and the building site beside Oslobodjenja: x, z, radius. The last two are places
// where the base mesh lies 2 to 7 cm below the terrain it was made from, a repair would float.
const TAKEN=[[601.84,814.38,20],[589.73,612.93,20],[-581.84,-1028.9,56],[20.27,-238.54,21],
 [-481,-968,7],[813,2185,100]]
// Junctions whose stop lines and crossings belong to signals.js and bingo-cross.js alone.
export const LIGHTS=[[601.84,814.38,20],[589.73,612.93,20],[-581.84,-1028.9,53]]
// Distance of the sewer from the centre line, to the right of the drawing direction. The
// manholes of roadkit.js sit on it.
export const SEWER=.9
const LIFT=.006,SEAM=.04
// The scan of the road repeats every 4 m and has a wide crack from top to bottom. A repair closed
// the cracks, so it takes its grain from the strip between them, long side along the strip.
// SOUND has no crack at all, WIDE some hair lines.
const TILE=4,SOUND=[.16,.52],WIDE=[.16,.7]

// One street as city.py builds its asphalt: faces between stations at most 9 m apart. place(d,o)
// gives the point d metres along and o metres beside the centre line, on that face.
// fine: a street whose asphalt was laid by road-surface.py. It follows the ground everywhere, so a
// place on it needs no face, and stations every 2.5 m keep a repair on it.
export function surface(row,ground,height=.135,fine=false){
 const path=row.path,p=[path[0]],h=row.w/2,step=fine?2.5:9
 for(let i=1;i<path.length;i++){
  const a=path[i-1],b=path[i],n=ceil(hypot(a[0]-b[0],a[1]-b[1])/step)
  for(let j=1;j<=n;j++)p.push([a[0]+(b[0]-a[0])*(j/n),a[1]+(b[1]-a[1])*(j/n)])
 }
 const dirs=p.slice(1).map((b,i)=>{const a=p[i],l=max(.001,hypot(a[0]-b[0],a[1]-b[1]));return [-(b[1]-a[1])/l,(b[0]-a[0])/l]}),at=[0]
 for(let j=1;j<p.length;j++)at.push(at[j-1]+hypot(p[j][0]-p[j-1][0],p[j][1]-p[j-1][1]))
 const off=(j,s)=>{const u=dirs[max(0,j-1)],v=dirs[min(dirs.length-1,j)],x=(u[0]+v[0])/2,z=(u[1]+v[1])/2,f=s/max(.47,x*x+z*z);return [p[j][0]+x*f,p[j][1]+z*f]}
 const known=new Map(),corner=(j,s)=>{const k=j*2+(s>0);if(!known.has(k)){const [x,z]=off(j,s*h);known.set(k,[x,z,ground(x,z)+height])}return known.get(k)}
 const find=d=>{let j=1;while(j<p.length-1&&at[j]<d)j++;return j}
 return {
  row,total:at.at(-1),stations:at,
  // The faces of a very sharp bend overlap each other, nothing can lie on them.
  sharp:at.filter((_,j)=>j&&j<at.length-1&&dirs[j-1][0]*dirs[j][0]+dirs[j-1][1]*dirs[j][1]<.55),
  place(d,o){
   const j=find(d),t=(d-at[j-1])/(at[j]-at[j-1]||1),a=off(j-1,o),b=off(j,o),x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t
   if(fine)return [x,ground(x,z)+height,z]
   // Two triangles per face. The mesh always folds it from the left near to the right far corner.
   const p=corner(j-1,-1),r=corner(j,1),beside=q=>(r[0]-p[0])*(q[1]-p[1])-(r[1]-p[1])*(q[0]-p[0])
   let q=corner(j-1,1);if(beside([x,z])*beside(q)<0)q=corner(j,-1)
   const v=beside([x,z])/(beside(q)||1),X=x-p[0]-v*(q[0]-p[0]),Z=z-p[1]-v*(q[1]-p[1]),X0=r[0]-p[0],Z0=r[1]-p[1],u=(X*X0+Z*Z0)/(X0*X0+Z0*Z0||1)
   return [x,p[2]+v*(q[2]-p[2])+u*(r[2]-p[2]),z]
  },
  // Metres along the street of the point beside x,z, and how far beside, or null.
  beside(x,z,reach){
   let best=null,bd=reach
   for(let j=1;j<p.length;j++){
    const [a,b]=p[j-1],[c,e]=dirs[j-1],l=at[j]-at[j-1];if(l<.01)continue
    const u=(x-a)*e-(z-b)*c,o=(x-a)*c+(z-b)*e;if(u<0||u>l||abs(o)>=bd)continue
    bd=abs(o);best=[at[j-1]+u,o]
   }
   return best
  }
 }
}

// The finished asphalt is triangulated independently of the terrain. Project the
// final vertices, including the seal, onto the upper face at each location.
function asphalt(chunks,road){
 const cells=new Map()
 for(const [mesh] of chunks||[]){
  if(mesh.material!==road)continue
  const g=mesh.geometry,p=g.attributes.position.array,ix=g.index?.array
  for(let i=0;i<(ix?ix.length:p.length/3);i+=3){
   const a=3*(ix?ix[i]:i),b=3*(ix?ix[i+1]:i+1),c=3*(ix?ix[i+2]:i+2)
   const x=p[a],z=p[a+2],u=p[b]-x,v=p[b+2]-z,r=p[c]-x,s=p[c+2]-z,det=u*s-v*r
   if(abs(det)<1e-6)continue
   const face={p,a,b,c}
   for(let j=floor(min(x,x+u,x+r)/8);j<=floor(max(x,x+u,x+r)/8);j++)
    for(let k=floor(min(z,z+v,z+s)/8);k<=floor(max(z,z+v,z+s)/8);k++){
     const id=j*8192+k
     if(!cells.has(id))cells.set(id,[])
     cells.get(id).push(face)
    }
  }
 }
 if(!cells.size)return null
 return (x,z)=>{
  let top=-Infinity
  for(const {p,a,b,c} of cells.get(floor(x/8)*8192+floor(z/8))||[]){
   const u=p[b]-p[a],v=p[b+2]-p[a+2],r=p[c]-p[a],s=p[c+2]-p[a+2]
   const dx=x-p[a],dz=z-p[a+2],det=u*s-v*r,t=(dx*s-dz*r)/det,w=(u*dz-v*dx)/det
   if(t>-.001&&w>-.001&&t+w<1.001)top=max(top,p[a+1]*(1-t-w)+p[b+1]*t+p[c+1]*w)
  }
  return top
 }
}

// free(x,z): may there be a repair at all. fittings: per street index the manholes, gullies and
// ends of garden walks as [x,z,kind,row], row is the place of the iron model (settle below).
// painted: stop lines and crossings of roadkit.js as [x,z,radius]. even(x,z): the asphalt there is
// the plain face of surface(). put(points,triangles): points [x,y,z,r,g,b,u,v]. Returns one record
// per repair for the tests.
export function repairs({ways,chunks,road,area,ground,hash,free,even,fittings,painted,lined,settle,fine=()=>false},put){
 const list=[],lines=new Map(),deck=asphalt(chunks,road)
 for(const q of painted){const k=floor(q[0]/16)*4096+floor(q[1]/16);if(!lines.has(k))lines.set(k,[]);lines.get(k).push(q)}
 const marked=(x,z)=>{
  for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const [a,b,r] of lines.get((floor(x/16)+i)*4096+floor(z/16)+j)||[])if(hypot(a-x,b-z)<r)return true
  return false
 }
 for(const way of ways){
  if(way.w<4.7)continue
  const row=area.list[way.i],s=surface(way,ground,.135,fine(way.i)),h=way.w/2,i=way.i,near=[]
  for(const [x,z,kind,iron] of fittings.get(i)||[]){const q=s.beside(x,z,h+7);if(q)near.push([...q,kind,iron])}
  near.sort((a,b)=>a[0]-b[0])
  // Painted edges stay on old asphalt. Without them the repair may reach the edge of the road.
  const rim=lined(i)?h-.3:h-.03
  const open=(d,o)=>{
   if(d<.6||d>s.total-.6||s.sharp.some(b=>abs(b-d)<9))return false
   const [x,,z]=s.place(d,o)
   return free(x,z)&&!TAKEN.some(([a,b,r])=>hypot(a-x,b-z)<r)&&!marked(x,z)&&!area.depth(x,z,row,{more:1.3,back:h+1.3})
  }
  const clear=(d,a,b)=>open(d,a)&&open(d,(a+b)/2)&&open(d,b)
  let last=-9
  // The longest free piece round d, at most len long.
  const reach=(d,a,b,back,ahead)=>{
   if(!clear(d,a,b))return null
   let u=d,v=d
   while(u>d-back&&clear(max(d-back,u-.5),a,b))u=max(d-back,u-.5)
   while(v<d+ahead&&clear(min(d+ahead,v+.5),a,b))v=min(d+ahead,v+.5)
   return u<last+.8?null:[u,v]
  }
  // rows of [d left, o left, d right, o right] along the street, or across it.
  function lay(rows,tone,seam,record){
   const pts=[],tris=[],q=rows.length,joint=.3+.08*hash(floor(rows[0][0]*7),i,91)
   const side=k=>{const v=rows.flatMap(r=>[r[k],r[k+2]]);return [min(...v)-SEAM,max(...v)+SEAM]},[d0,d1]=side(0),[o0,o1]=side(1)
   // Across the grain strip lies the narrow side: along the street for a trench that crosses it.
   const from=record.across?d0:o0,wide=(record.across?d1-d0:o1-o0),strip=wide<(SOUND[1]-SOUND[0])*TILE?SOUND:WIDE
   const size=max(TILE,wide/(strip[1]-strip[0])),u0=strip[0]+(strip[1]-strip[0]-wide/size)*hash(floor(d0*5),i,98),v0=hash(floor(d0*5),i,99)
   const add=(d,o,t)=>{const [x,y,z]=s.place(d,o),[a,b]=record.across?[d,o]:[o,d];pts.push([x,y+LIFT,z,...t,u0+max(0,min(wide,a-from))/size,v0+b/size]);return pts.length-1}
   const A=rows.map(r=>add(r[0],r[1],tone)),B=rows.map(r=>add(r[2],r[3],tone))
   for(let k=1;k<q;k++)tris.push([A[k-1],B[k-1],B[k]],[A[k-1],B[k],A[k]])
   if(seam){
    const dark=[joint,joint,joint*1.03],cd=rows.reduce((n,r)=>n+r[0]+r[2],0)/q/2,co=rows.reduce((n,r)=>n+r[1]+r[3],0)/q/2
    const ring=[...rows.map((r,k)=>[r[0],r[1],k]),...rows.map((r,k)=>[r[2],r[3],k]).reverse()]
    const inner=ring.map(([d,o])=>add(d,o,dark)),outer=ring.map(([d,o,k])=>{
     // Every corner moves out from the middle; the points of a long side only sideways.
     const end=k===0||k===q-1,D=record.across||end?Math.sign(d-cd)*SEAM:0
     return add(d+D,max(-h,min(h,o+Math.sign(o-co)*SEAM)),dark)
    })
    for(let k=0;k<ring.length;k++){const n=(k+1)%ring.length;tris.push([inner[k],outer[k],outer[n]],[inner[k],outer[n],inner[n]])}
   }
   for(const t of tris){const [a,b,c]=t.map(k=>pts[k]);if((b[0]-a[0])*(c[2]-a[2])-(c[0]-a[0])*(b[2]-a[2])>0)t.reverse()}
   if(deck)for(const p of pts){
    const y=deck(p[0],p[2])
    if(!Number.isFinite(y))return false
    p[1]=y+LIFT
   }
   put(pts,tris)
   last=max(last,...rows.map(r=>max(r[0],r[2])))
   for(const f of near)if(f[3]&&f[0]>d0-.35&&f[0]<d1+.35&&f[1]>o0-.35&&f[1]<o1+.35)f[4]=true
   list.push({way:i,...record,tone:tone[0],seam,d:[min(...rows.map(r=>min(r[0],r[2]))),max(...rows.map(r=>max(r[0],r[2])))],
    ring:[...A,...B.reverse()].map(k=>[pts[k][0],pts[k][1]-LIFT,pts[k][2]]),triangles:tris.length})
   return true
  }
  // Young asphalt is dark and a little blue, the binder bleaches to the warm grey of the road.
  const shade=(r,fresh)=>{const v=fresh?.44+.14*r:.78+.2*r;return fresh?[v,v,v*1.05]:[v,v,v*(1.03-.03*r)]}
  // Along the street, from u to v, with a corner at every station so that it bends with the road.
  function along(u,v,a,b,seed,record,fresh,seam){
   const at=[u,...s.stations.filter(d=>d>u+.6&&d<v-.6),v]
   if(at.length===2&&v-u>4.5)at.splice(1,0,(u+v)/2)
   const wob=(k,n)=>(hash(floor(seed*10),k*7+n,83)-.5)
   const rows=at.map((d,k)=>{const end=k===0||k===at.length-1;return [d+(end?wob(k,0)*.12:0),max(-rim,a+wob(k,1)*.11),d+(end?wob(k,2)*.12:0),min(rim,b+wob(k,3)*.11)]})
   return lay(rows,shade(hash(floor(seed),i,84),fresh),seam,record)
  }
  // Square across the street between two distances from the centre line.
  function across(d,a,b,wide,seed,record,fresh,seam){
   for(const e of [-wide/2-.1,0,wide/2+.1])for(let o=a;;o=min(b,o+.8)){if(!open(d+e,o))return false;if(o>=b)break}
   if(d-wide/2<last+.8||b-a<.9)return false
   const wob=n=>(hash(floor(seed*10),n,85)-.5)*.09
   return lay([[d-wide/2+wob(1),a,d+wide/2+wob(2),a+wob(3)],[d-wide/2+wob(4),b,d+wide/2+wob(5),b]],shade(hash(floor(seed),i,86),fresh),seam,{...record,across:true})
  }
  function trench(d,r,seed){
   const pick=near.filter(f=>abs(f[0]-d)<24&&f[0]>last).sort((a,b)=>abs(a[0]-d)-abs(b[0]-d)),wide=.55+.25*hash(floor(seed),i,87),fresh=hash(floor(seed),i,88)<.2,seam=fresh||hash(floor(seed),i,97)<.45
   const holes=pick.filter(f=>f[2]==='manhole')
   for(const f of hash(floor(seed),i,89)<.42?[...holes,...pick]:pick){
    if(f[2]==='manhole'){
     const len=5+r*6,way=hash(floor(seed),i,90)<.5?-1:1
     for(const dir of [way,-way]){
      const span=reach(f[0],SEWER-wide/2,SEWER+wide/2,dir<0?len:.5,dir<0?.5:len)
      if(span&&span[1]-span[0]>3.5)return along(...span,SEWER-wide/2,SEWER+wide/2,seed,{kind:'trench',why:'manhole'},fresh,seam)
     }
     continue
    }
    const edge=h-.04,start=SEWER-wide/2
    if(f[1]>0?across(f[0],start,edge,wide,seed,{kind:'trench',why:f[2]},fresh,seam):across(f[0],-edge,SEWER+wide/2,wide,seed,{kind:'trench',why:f[2]},fresh,seam))return true
   }
   return false
  }
  let d=8+hash(i,61)*40
  while(d<s.total){
   const [x,,z]=s.place(d,0),r=hash(floor(x),floor(z),71)
   if(!free(x,z)||r<.35){d+=30;continue}
   if(!open(d,0)){d+=20;continue}
   const seed=x*3.1+z*7.7
   if(r>.8&&trench(d,r,seed)){d+=60*(.6+r*.8);continue}
   // An old cover got new asphalt round it more often than any other spot of the street.
   const cover=near.find(f=>f[2]==='manhole'&&abs(f[0]-d)<16&&f[0]>last),wide=1.2+r*.8,fresh=hash(floor(seed),i,92)<.1
   let at=d,o=(hash(floor(x),floor(z),72)-.5)*(way.w-2.2),len=1.6+r*2.4,kind='patch'
   if(cover&&hash(floor(seed),i,93)<.45){at=cover[0]+(hash(floor(seed),i,94)-.5)*.3;o=SEWER+(hash(floor(seed),i,95)-.5)*.2;len=1.3+.5*r;kind='collar'}
   let a=o-min(wide,kind==='collar'?1.55:9)/2,b=o+min(wide,kind==='collar'?1.55:9)/2
   if(b>rim-.35)b=rim;if(a<.35-rim)a=-rim
   const span=reach(at,a,b,len/2,len/2)
   if(!span||span[1]-span[0]<1.2){d+=20;continue}
   // A cover is either inside a repair or well outside it.
   if(kind==='patch'&&near.some(f=>f[2]==='manhole'&&f[0]>span[0]-.5&&f[0]<span[1]+.5&&f[1]>a-.5&&f[1]<b+.5)){d+=12;continue}
   along(...span,a,b,seed,{kind,why:kind==='collar'?'manhole':'worn'},fresh,fresh||hash(floor(seed),i,96)<(kind==='collar'?.5:.2))
   d+=60*(.6+r*.8)
  }
  // Covers and gratings were set level on the terrain, so on a slope or a cambered face half of the
  // iron sank into the asphalt. They lie in the face of the road, and rise with new asphalt round them.
  for(const [d,o,,iron,raised] of near)if(iron){
   const sample=(d,o)=>{
    const p=s.place(d,o),y=deck?.(p[0],p[2])
    if(Number.isFinite(y))p[1]=y
    return p
   }
   const [x,y,z]=sample(d,o);if(!even(x,z)||abs(o)>h)continue
   const a=sample(d-.25,o),b=sample(d+.25,o),e=sample(d,o-.2),f=sample(d,o+.2)
   settle(iron,y+(raised?LIFT+.002:0),cross([b[0]-a[0],b[1]-a[1],b[2]-a[2]],[f[0]-e[0],f[1]-e[1],f[2]-e[2]]))
  }
 }
 return list
}
// The upward normal of a face, length 1.
function cross([a,b,c],[u,v,w]){const x=b*w-c*v,y=c*u-a*w,z=a*v-b*u,l=(hypot(x,y,z)||1)*(y<0?-1:1);return [x/l,y/l,z/l]}

// The asphalt of the base mesh, so that a repair has the grain of the road round it. It is found
// by its colour in the material list of the map. Without scans the tone alone has to do.
// The finish 'road' lets a repair follow the drift from warm to cool grey and get wet like the road.
// Cracks, stains and bleaching (surfaces.js) belong to the old asphalt, scannedSurface keeps them off.
// The cook (engine/cook) knows neither, it takes the tone from its own row for roads and the scan
// by the name of the mesh.
export function repairMaterial(T,scene,D){
 const [hex,image]=D.materials?.road||[];let road=null
 if(image)scene.traverse(o=>{const m=o.material;if(!road&&o.isMesh&&m?.map&&m.aoMap&&m.color.getHexString()===hex)road=m})
 // Mean albedo of a repair at tone 1, measured on photos of the road beside it, and of the scan.
 const cook=!!globalThis.bakeStart;if(cook)road=null
 const albedo=cook?[.095,.093,.102]:[.125,.1145,.096],mean=[.1056,.1032,.0923]
 const m=new T.MeshStandardMaterial({vertexColors:true,roughness:road?1:.93,side:T.DoubleSide,
  // The road is drawn with -0.4/-7 and the lines of the base mesh with -0.4/-10 (app.js). Between
  // the two the repair covers the road and never a line, also seen at a low angle from far away.
  polygonOffset:true,polygonOffsetFactor:-.4,polygonOffsetUnits:-8.5})
 m.color.setRGB(...albedo.map((v,i)=>road?v/mean[i]:v))
 if(road){
  m.map=road.map;m.roughnessMap=road.roughnessMap||null
  if(road.normalMap){m.normalMap=road.normalMap;m.normalScale=new T.Vector2(.7,.7)}
 }
 if(!cook){m.userData.cityFinish='road';m.userData.scannedSurface='repair'}
 m.name='Repaired asphalt'
 return m
}
