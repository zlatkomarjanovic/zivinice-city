// Geometry batch of the Prva škola block: school, chapel, park and the houses beside them.
// Every surface is planar, faces the side named by its hint, carries one texture metre per
// metre and is merged into one mesh for each finish and layer. That survives the tile export.
// Local axes: s along, y up (absolute height), t outward.
import {softFaces,worthIt} from './soft-box.js'
const {hypot,cos,sin,PI,ceil,round,max,min,abs,floor}=Math
// Colours are read from the drone film of 2026 and the street film, divided by white window
// frames in the same light. Names say what the surface is, not where a colour came from.
const finishes={
 peach:['plaster_painted',{color:'#cca89d'}],peachLow:['plaster_painted',{color:'#b99d92'}],
 spandrel:['plaster_painted',{color:'#aea8ae'}],strip:['concrete',{color:'#8d8a89'}],gable:['concrete_weathered',{color:'#8f8b8b'}],
 infill:['plaster_painted',{color:'#ddd3cf'}],plinth:['concrete_weathered',{color:'#8d8781'}],
 redSheet:['metal_painted',{color:'#783328',roughness:.62}],redRib:['metal_painted',{color:'#823c30',roughness:.62}],redCap:['metal_painted',{color:'#8a463a',roughness:.62}],
 greySheet:['metal_painted',{color:'#b3b0ac'}],paleSheet:['metal_painted',{color:'#d3d5d6'}],rustSheet:['metal_rusty',{color:'#654c42',metalness:0,roughness:.92}],
 whiteSheet:['metal_painted',{color:'#dadcdc'}],shedSheet:['metal_painted',{color:'#9a9794',roughness:.8}],
 fascia:['plaster_painted',{color:'#c8c2bd'}],canopyRim:['plaster_painted',{color:'#c4b7a9'}],flatRoof:['concrete_weathered',{color:'#77746f'}],
 pond:['concrete',{color:'#4c4a47',roughness:.35}],column:['plaster_painted',{color:'#c2b087'}],gym:['plaster_painted',{color:'#cdc5c5'}],
 gymLow:['plaster_weathered',{color:'#aca5a3',scale:1.5}],chimney:['concrete_weathered',{color:'#83766c'}],
 frame:['pvc_white',{color:0xe3e4e1}],steel:['metal_galvanized',{color:'#a4a7a8'}],pipe:['metal_painted',{color:'#4a4240'}],
 iron:['iron_black',{color:0x303234}],soffit:['plaster_white',{color:'#b9b4ae'}],room:['paint',{color:0x1b1d20,roughness:1}],
 curtain:['paint',{color:0xaebbc0,roughness:.95}],curtainRed:['paint',{color:0x53262a,roughness:.95}],glass:['glass',{}],
 sill:['metal_painted',{color:'#b9b8b4'}],sillDark:['metal_painted',{color:'#5d534d'}],letters:['paint',{color:0x26282b,roughness:.6}],
 beige:['plaster_painted',{color:'#c5aa96'}],beigeLow:['plaster_weathered',{color:'#a98f79'}],
 tile:['roof_tile_red',{color:'#ab5f43'}],tileDark:['roof_tile_red',{color:'#6e4238'}],tileChapel:['roof_tile_red',{color:'#995440'}],
 asphalt:['asphalt_worn',{color:'#77736f'}],asphaltDark:['asphalt_patched',{color:'#4b4949'}],asphaltMark:['asphalt_worn',{color:'#605d5a'}],stain:['asphalt_worn',{color:'#8b6a4c'}],
 paving:['paver_grey',{color:'#625d58'}],slab:['concrete',{color:'#b0a497'}],slabOld:['concrete_weathered',{color:'#988d82'}],
 kerb:['curb_concrete',{color:'#a5a19a'}],step:['concrete',{color:'#b7a893'}],lawn:['grass_lawn',{color:'#53602f'}],earth:['earth',{}],
 gravel:['gravel',{color:'#8f8980'}],rock:['concrete_weathered',{color:'#7c7468',normalScale:1.6}],stones:['river_stones',{color:'#7b756b'}],
 line:['paint',{color:0xc4bd9e,roughness:.9}],lineYellow:['paint',{color:0xa98f45,roughness:.9}],lineBlue:['asphalt_worn',{color:'#5d7488'}],
 yellow:['metal_painted',{color:'#ad964b'}],yellowWall:['plaster_painted',{color:'#c0a65c'}],brown:['metal_painted',{color:'#5c4538'}],
 picket:['metal_painted',{color:'#cfd0c8'}],bench:['wood_planks',{color:'#80624b'}],white:['plaster_white',{color:'#dcdbd5'}],
 flagBlue:['fabric_awning',{color:'#2f4f8c'}],flagWhite:['fabric_awning',{color:'#d8d8d6'}],flagYellow:['fabric_awning',{color:'#d8b32c'}],
 hoopBlue:['metal_painted',{color:'#3d5c8c'}],orange:['metal_painted',{color:'#b8532e'}],net:['fabric_awning',{color:'#d0d0ca'}],
 // The lawn and the two thuja rows throw much green on the chapel in the game, the photograph has
 // neutral paint. Its two colours lean half way against that.
 chapelCream:['plaster_painted',{color:'#e8d1c4'}],chapelWhite:['plaster_painted',{color:'#e8dce2'}],
 cream:['plaster_painted',{color:'#e2d3b2'}],recess:['plaster_painted',{color:'#e4e0d4'}],maroon:['plaster_painted',{color:'#74392f'}],
 granite:['tile_porcelain',{color:'#7a4038',roughness:.3}],carved:['paint',{color:0xd9cfb4,roughness:.7}],door:['wood_natural',{color:'#4b2f22'}],
 verge:['metal_painted',{color:'#c7c6c1'}],rust:['metal_rusty',{color:'#6d4a37',metalness:0}],blue:['paint',{color:0x2c5794,roughness:.4}],
 pink:['plaster_painted',{color:'#d0bfbc'}],band:['plaster_painted',{color:'#c49a97'}],roofWine:['metal_painted',{color:'#6b2c28',roughness:.6}],
 ribWine:['metal_painted',{color:'#753731',roughness:.6}],fasciaBrown:['wood_painted',{color:'#4b3a33'}],ramp:['concrete',{color:'#93493f'}],
 stoneWall:['plaster_painted',{color:'#b7b1a8'}],terrace:['tile_porcelain',{color:'#b3aca2'}],seamDark:['metal_painted',{color:'#595c62'}],
 shopFrame:['aluminium',{color:0x494c50}],balcony:['plaster_painted',{color:'#bdb5ab'}],terraceDark:['tile_porcelain',{color:'#5b4a43'}],plastic:['plastic',{color:0x3d6db0}],lamp:['plastic',{color:0xe4e3dc}],
 // Parking beside the gym, the AMK building and the balloon hall of the secondary school.
 lot:['asphalt_worn',{color:'#6f6c68'}],dirt:['earth',{color:'#7d6c5b'}],dirtDry:['gravel',{color:'#8a7d6e'}],wallWhite:['plaster_painted',{color:'#dfe3e6'}],
 membrane:['fabric_awning',{color:'#eef0ef',roughness:.6}],membraneSeam:['fabric_awning',{color:'#d9dcdb'}],membraneGreen:['fabric_awning',{color:'#12604a'}],greenDark:['metal_painted',{color:'#1d5a41'}],greenRail:['metal_painted',{color:'#4c7f3f'}],
 membraneOld:['fabric_awning',{color:'#c7d0d3'}],membraneTeal:['fabric_awning',{color:'#7fa0a3'}],
 // Dom zdravlja (health-centre.js).
 brownRail:['wood_painted',{color:'#5a3228'}],concrete:['concrete_weathered',{color:'#a39e94'}],darkRubber:['plastic',{color:0x17181a,roughness:.9}],red:['metal_painted',{color:'#a3202a'}],wallCream:['plaster_painted',{color:'#d8cfb5'}],
 anthracite:['metal_painted',{color:'#363b45'}],green:['metal_painted',{color:'#4c8a3d'}],flatPale:['concrete_weathered',{color:'#b9b3a6'}],
 // Rooms seen through the glass (school-rooms.js).
 roomWall:['plaster_painted',{color:'#d8d2c0'}],roomLow:['plaster_painted',{color:'#9db0a3'}],roomFloor:['wood_planks',{color:'#8d6f50'}],roomTile:['tile_porcelain',{color:'#a49c90'}],
 roomCeil:['plaster_white',{color:'#dedcd4'}],board:['paint',{color:0x26463a,roughness:.7}],deskTop:['wood_natural',{color:'#b08c5e'}],cork:['paint',{color:0xa07a4e,roughness:1}],lampOff:['plastic',{color:0xd9d9d4}],
 lampIn:['plastic',{color:0xf2f1ea}],
 plasticGreen:['plastic',{color:0x3f6b4a}],leafDark:['paint',{color:0x2f4527,roughness:1}],machine:['pvc_white',{color:0xd9d8d3}]
}
const flat=new Set(['room','curtain','curtainRed','glass'])
// Lamps burn at night only. Their glass is one material for the whole town part, and schools.js
// hands it the hour of the light. What they light up comes from addFixture (fixture-lights.js),
// so a room whose lamps are off is as dark as the night outside.
const glowing={lamp:[0xf1ede1,0xffe0b0,2.3],lampIn:[0xf4f3ec,0xfff1d8,2.6]},burning=new WeakMap()
function glow(city,key){
 let all=burning.get(city.scene);if(!all)burning.set(city.scene,all=new Map())
 if(!all.has(key)){
  const [color,emissive]=glowing[key],m=new city.T.MeshStandardMaterial({color,emissive,emissiveIntensity:0,roughness:.45})
  m.name='school '+key;m.userData.cityFinish='plastic';all.set(key,m)
 }
 return all.get(key)
}
export function burn(city,night){for(const [key,m] of burning.get(city.scene)||[])m.emissiveIntensity=night*glowing[key][2]}
export function finishOf(city){
 const {T,pbr}=city,own=new Map()
 return key=>{
  if(glowing[key]&&city.scene)return glow(city,key)
  const [name,opts]=finishes[key]
  if(pbr?.get)return pbr.get(name,opts)
  // Headless tests run without the scans.
  if(!own.has(key)){
   const m=new T.MeshStandardMaterial({color:opts.color??0x808080,roughness:opts.roughness??.8})
   if(key==='glass'){m.transparent=true;m.opacity=.3}
   m.name=key;own.set(key,m)
  }
  return own.get(key)
 }
}
// Regular frame of a building: origin in the plan and the turn of its s axis (counter clockwise).
export const turned=(x,z,a)=>({x,z,c:cos(a),s:sin(a)})
export const place=(f,s,t)=>[f.x+s*f.c+t*f.s,f.z-s*f.s+t*f.c]
export const plan=(f,x,z)=>[(x-f.x)*f.c-(z-f.z)*f.s,(x-f.x)*f.s+(z-f.z)*f.c]
export function inside(p,x,z){
 let on=false
 for(let i=0,j=p.length-1;i<p.length;j=i++){
  const [a,b]=p[j],[u,v]=p[i]
  if((b>z)!==(v>z)&&x<a+(z-b)*(u-a)/(v-b))on=!on
 }
 return on
}
// Thin collision outline of a fence run, a list of quads in world metres.
export function runs(f,pts,w=.14){
 return pts.slice(1).map((b,i)=>{
  const a=pts[i],l=hypot(b[0]-a[0],b[1]-a[1])||1,x=(b[0]-a[0])/l*w/2,z=(b[1]-a[1])/l*w/2
  return [[a[0]-x+z,a[1]-z-x],[b[0]+x+z,b[1]+z-x],[b[0]+x-z,b[1]+z+x],[a[0]-x-z,a[1]-z+x]].map(p=>place(f,...p))
 })
}
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const unit=a=>{const l=hypot(...a)||1;return [a[0]/l,a[1]/l,a[2]/l]}
const mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k)
// Keep the part of a flat polygon where v(point)>=0.
function cut(points,v){
 const out=[]
 for(let i=0;i<points.length;i++){
  const a=points[i],b=points[(i+1)%points.length],p=v(a),q=v(b)
  if(p>=-1e-9)out.push(a)
  if(p*q<-1e-14)out.push(mix(a,b,p/(p-q)))
 }
 return out
}
// Height of the survey grid without the later cuts and banks.
function surveyed({grid},x,z){
 const u=x/20+210,v=z/20+210,i=floor(u),j=floor(v),a=u-i,b=v-j,row=q=>(1-a)*q[i]+a*q[i+1]
 return (1-b)*row(grid[j])+b*row(grid[j+1])
}
const soilOrGlass=/^(glass|room|curtain|curtainRed|line|asphalt|lot|lawn|earth|gravel|paving|dirt)/
export function kit(city,f){
 const {T,ground}=city,sets=new Map()
 let near=0,up=0
 const at=(s,t)=>place(f,s,t),g=(s,t)=>ground(...at(s,t))-up
 // The film was solved on the survey grid. The game raises the banks of the Oskova on top of it
 // (mobility.js), here by up to 1.9 m, and a building goes up as one body, as in geo-seat.js.
 // seat(s,t) lifts all that follows by the raise at that point. g() stays the local ground.
 const seat=(s,t)=>{const [x,z]=at(s,t);up=ground(x,z)-surveyed(city.D,x,z);return up}
 // Everything drawn in fine() belongs to the group that is hidden from afar.
 const fine=job=>{const old=near;near=1;job();near=old}
 function vertex(set,q,n,h,v){
  set.p.push(f.x+q[0]*f.c+q[2]*f.s,q[1]+up,f.z-q[0]*f.s+q[2]*f.c)
  set.n.push(n[0]*f.c+n[2]*f.s,n[1],-n[0]*f.s+n[2]*f.c)
  set.u.push(dot(q,h),dot(q,v))
 }
 function poly(key,pts,out,bend=null){
  if(pts.length<3)return
  const origin=pts[0]
  let nx=0,ny=0,nz=0
  for(let i=1;i<pts.length-1;i++){
   const a=pts[i],b=pts[i+1],x=a[0]-origin[0],y=a[1]-origin[1],z=a[2]-origin[2]
   const u=b[0]-origin[0],v=b[1]-origin[1],w=b[2]-origin[2]
   nx+=y*w-z*v;ny+=z*u-x*w;nz+=x*v-y*u
  }
  const length=hypot(nx,ny,nz)
  if(length<1e-9)return
  let n=[nx/length,ny/length,nz/length]
  // The frame of (s,y,t) is right handed, so the winding follows the normal.
  if(out&&dot(n,out)<0){n=n.map(v=>-v);pts=pts.slice().reverse();bend=bend&&bend.slice().reverse()}
  const h=abs(n[1])>.985?[1,0,0]:unit(cross([0,1,0],n)),v=abs(n[1])>.985?[0,0,1]:cross(n,h)
  const id=key+(near?'|1':'|0')
  let set=sets.get(id)
  if(!set)sets.set(id,set={key,near,p:[],n:[],u:[]})
  // Write convex fans directly. Only a dented outline needs triangulation.
  const a=pts[0]
  for(let i=1;i<pts.length-1;i++){
   const b=pts[i],c=pts[i+1],x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2]
   const r=c[0]-a[0],s=c[1]-a[1],t=c[2]-a[2]
   if((y*t-z*s)*n[0]+(z*r-x*t)*n[1]+(x*s-y*r)*n[2]>=-1e-9)continue
   const flatten=pts.map(q=>new T.Vector2(dot(q,h),dot(q,v)))
   const tris=T.ShapeUtils.triangulateShape(flatten,[]).map(([a,b,c])=>(dot(cross(sub(pts[b],pts[a]),sub(pts[c],pts[a])),n)>0)?[a,b,c]:[a,c,b])
   for(const tri of tris)for(const j of tri)vertex(set,pts[j],bend?bend[j]:n,h,v)
   return
  }
  for(let i=1;i<pts.length-1;i++){
   vertex(set,pts[0],bend?bend[0]:n,h,v)
   vertex(set,pts[i],bend?bend[i]:n,h,v)
   vertex(set,pts[i+1],bend?bend[i+1]:n,h,v)
  }
 }
 // Box from corner to corner. skip: n s e w t b.
 function box(key,s,y,t,S,Y,Z,skip=''){
  const w=S-s,h=Y-y,d=Z-t
  if(!soilOrGlass.test(key)&&worthIt(w,h,d)&&y-g(s+w/2,t+d/2)<3.2){
   const side={s:'z+',n:'z-',e:'x+',w:'x-',t:'y+',b:'y-'}
   for(const q of softFaces(w,h,d,undefined,[...skip].map(k=>side[k])))poly(key,q.p.map(([a,b,c])=>[s+w/2+a,y+h/2+b,t+d/2+c]),[0,1,2].map(k=>q.n.reduce((v,m)=>v+m[k],0)),q.n)
   return
  }
  const q=[[ 's',[0,0,1],[[s,y,Z],[S,y,Z],[S,Y,Z],[s,Y,Z]]],['n',[0,0,-1],[[s,y,t],[S,y,t],[S,Y,t],[s,Y,t]]],
   ['e',[1,0,0],[[S,y,t],[S,y,Z],[S,Y,Z],[S,Y,t]]],['w',[-1,0,0],[[s,y,t],[s,y,Z],[s,Y,Z],[s,Y,t]]],
   ['t',[0,1,0],[[s,Y,t],[S,Y,t],[S,Y,Z],[s,Y,Z]]],['b',[0,-1,0],[[s,y,t],[S,y,t],[S,y,Z],[s,y,Z]]]]
  for(const [id,out,pts] of q)if(!skip.includes(id))poly(key,pts,out)
 }
 // Straight bar between two points, w across and h in the upright direction.
 function bar(key,a,b,w,h=w,ends=true){
  const d=unit(sub(b,a)),x=unit(abs(d[1])>.95?[1,0,0]:cross([0,1,0],d)),y=cross(d,x)
  const p=(o,i,j)=>o.map((v,k)=>v+x[k]*i*w/2+y[k]*j*h/2),c=[[-1,-1],[1,-1],[1,1],[-1,1]]
  for(let i=0;i<4;i++){const m=c[i],n=c[(i+1)%4];poly(key,[p(a,...m),p(a,...n),p(b,...n),p(b,...m)],x.map((v,k)=>v*(m[0]+n[0])+y[k]*(m[1]+n[1])))}
  if(ends){poly(key,c.map(q=>p(b,...q)),d);poly(key,c.map(q=>p(a,...q)),d.map(v=>-v))}
 }
 function tube(key,pts,r,sides=8,ends=true){
  sides=max(sides,r<.012?8:14)
  for(let k=0;k<pts.length-1;k++){
   const a=pts[k],b=pts[k+1],d=unit(sub(b,a)),x=unit(abs(d[1])>.95?[1,0,0]:cross([0,1,0],d)),y=cross(d,x)
   const p=(o,i)=>o.map((v,j)=>v+r*(x[j]*cos(2*PI*i/sides)+y[j]*sin(2*PI*i/sides)))
   for(let i=0;i<sides;i++){const m=2*PI*(i+.5)/sides;poly(key,[p(a,i),p(a,i+1),p(b,i+1),p(b,i)],x.map((v,j)=>v*cos(m)+y[j]*sin(m)),[i,i+1,i+1,i].map(q=>x.map((v,j)=>v*cos(2*PI*q/sides)+y[j]*sin(2*PI*q/sides))))}
   if(ends)for(const [o,w] of [[a,-1],[b,1]])poly(key,Array.from({length:sides},(_,i)=>p(o,i)),d.map(v=>v*w))
  }
 }
 // Low sphere for lamps and clipped balls, sy squeezes it in height.
 function ball(key,s,y,t,r,{n=12,m=7,sy=1}={}){
  const p=(i,j)=>{const a=2*PI*i/n,b=PI*j/m;return [s+r*Math.sin(b)*cos(a),y+r*sy*cos(b),t+r*Math.sin(b)*sin(a)]}
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){
   const c=p(i+.5,j+.5),q=j===0?[p(i,0),p(i,1),p(i+1,1)]:j===m-1?[p(i,j),p(i,m),p(i+1,j)]:[p(i,j),p(i,j+1),p(i+1,j+1),p(i+1,j)]
   poly(key,q,[c[0]-s,(c[1]-y)/sy,c[2]-t])
  }
 }
 // Prism over a plan outline.
 function prism(key,outline,y,Y,{top=key,bottom=false}={}){
  let area=0
  outline.forEach(([a,b],i)=>{const [c,d]=outline[(i+1)%outline.length];area+=a*d-c*b})
  outline.forEach(([a,b],i)=>{
   const [c,d]=outline[(i+1)%outline.length],w=area>0?1:-1
   poly(key,[[a,y,b],[c,y,d],[c,Y,d],[a,Y,b]],[(d-b)*w,0,(a-c)*w])
  })
  const tris=T.ShapeUtils.triangulateShape(outline.map(([a,b])=>new T.Vector2(a,b)),[])
  for(const t of tris){
   if(top)poly(top,t.map(i=>[outline[i][0],Y,outline[i][1]]),[0,1,0])
   if(bottom)poly(key,t.map(i=>[outline[i][0],y,outline[i][1]]),[0,-1,0])
  }
 }
 // Wall from a to b with the open air on the right hand of the walker.
 // W(u,y,o) is a point u along, o in front of it. Holes are cut for real.
 function wall(key,a,b,y,Y,holes=[],{skin}={}){
  const l=hypot(b[0]-a[0],b[1]-a[1]),d=[(b[0]-a[0])/l,(b[1]-a[1])/l],out=[-d[1],0,d[0]]
  const W=(u,h,o=0)=>[a[0]+d[0]*u-d[1]*o,h,a[1]+d[1]*u+d[0]*o]
  if(city.schoolTiles)return {W,l,d,out,key}
  const cuts=[0,l,...holes.flatMap(q=>[q.u,q.U])].filter(u=>u>=0&&u<=l).sort((m,n)=>m-n).filter((u,i,q)=>!i||u-q[i-1]>1e-6)
  for(let i=0;i<cuts.length-1;i++){
   const u=cuts[i],U=cuts[i+1],mid=(u+U)/2
   let low=y
   const put=(m,n)=>{
    if(n-m<1e-6)return
    const levels=[m,...(skin||[]).map(q=>q[0]).filter(v=>v>m+1e-6&&v<n-1e-6),n]
    for(let j=0;j<levels.length-1;j++){
     const h=(levels[j]+levels[j+1])/2,k=(skin||[]).find(q=>h<q[0])
     poly(k?k[1]:key,[W(u,levels[j]),W(U,levels[j]),W(U,levels[j+1]),W(u,levels[j+1])],out)
    }
   }
   for(const q of holes.filter(q=>q.u<mid&&q.U>mid).sort((m,n)=>m.y-n.y)){put(low,q.y);low=q.Y}
   put(low,Y)
  }
  const face={W,l,d,out,key}
  for(const q of holes)if(q.arch){
   // Masonry between the square cut and the arch itself.
   const line=archLine(q)
   for(let i=0;i<line.length-1;i++)if(q.Y-min(line[i][1],line[i+1][1])>1e-6)
    poly(q.arch===true?key:q.arch,[W(...line[i]),W(...line[i+1]),W(line[i+1][0],q.Y),W(line[i][0],q.Y)],out)
  }
  return face
 }
 // Points of an arch, left to right. rise is the height of the curved part.
 function archLine(q,pad=0,n=12){
  const w=(q.U-q.u)/2-pad,mid=(q.u+q.U)/2,rise=(q.rise??(q.U-q.u)/2)-pad,base=q.Y-pad-rise
  return Array.from({length:n+1},(_,i)=>{
   const x=2*i/n-1
   // Pointed: two arcs that meet in the middle.
   const h=q.point?rise*(1-abs(x)**1.75):rise*Math.sqrt(max(0,1-x*x))
   return [mid+x*w,base+h]
  })
 }
 const holeRing=(q,pad=0)=>q.arch?[[q.u+pad,q.y+pad],[q.U-pad,q.y+pad],...archLine(q,pad).reverse()]:[[q.u+pad,q.y+pad],[q.U-pad,q.y+pad],[q.U-pad,q.Y-pad],[q.u+pad,q.Y-pad]]
 function ringFaces(F,key,ring,o,i,inward=true){
  ring.forEach((p,k)=>{
   const q=ring[(k+1)%ring.length],m=[(p[0]+q[0])/2,(p[1]+q[1])/2],c=ring.reduce((a,r)=>[a[0]+r[0]/ring.length,a[1]+r[1]/ring.length],[0,0])
   const w=inward?1:-1,h=[(c[0]-m[0])*w,(c[1]-m[1])*w],dx=q[0]-p[0],dy=q[1]-p[1],s=(-dy*h[0]+dx*h[1])>0?1:-1
   poly(key,[F.W(...p,o),F.W(...q,o),F.W(...q,i),F.W(...p,i)],[F.d[0]*-dy*s,dx*s,F.d[1]*-dy*s])
  })
 }
 // Glazed opening: reveal, frame, bars, pane and a dark room with a curtain behind it.
 // pattern: cross, or a number of upright bars, top adds a light above that height share.
 function window(F,q,{depth=.13,reveal=F.key,pattern=1,cross=0,frame='frame',w=.062,sill='sill',lip=.055,curtain='',room=.55,open=false,bars=true}={}){
  const {W,out}=F,ring=holeRing(q),inner=holeRing(q,w)
  const o=-depth
  ringFaces(F,reveal,ring,0,o)
  // Frame: front ring and the inner edge that casts the thin shadow on the pane.
  ring.forEach((p,i)=>{const j=(i+1)%ring.length;poly(frame,[W(...p,o),W(...ring[j],o),W(...inner[j],o),W(...inner[i],o)],out)})
  ringFaces(F,frame,inner,o,o-.045)
  const pane=o-.045
  for(const p of [inner])poly('glass',p.map(r=>W(...r,pane)),out)
  const top=u=>{
   if(!q.arch)return q.Y-w
   const l=archLine(q,w)
   for(let i=0;i<l.length-1;i++)if(u<=l[i+1][0])return l[i][1]+(l[i+1][1]-l[i][1])*(u-l[i][0])/(l[i+1][0]-l[i][0])
   return q.Y-w
  }
  if(bars){
   const V=(u,y,Y)=>{
    const a=u-w*.42,b=u+w*.42
    poly(frame,[W(a,y,o+.004),W(b,y,o+.004),W(b,Y,o+.004),W(a,Y,o+.004)],out)
    fine(()=>{for(const [e,k] of [[a,-1],[b,1]])poly(frame,[W(e,y,o+.004),W(e,Y,o+.004),W(e,Y,pane),W(e,y,pane)],[F.d[0]*k,0,F.d[1]*k])})
   }
   for(let i=1;i<=pattern;i++){const u=q.u+(q.U-q.u)*i/(pattern+1);V(u,q.y+w,top(u))}
   for(const k of cross?[].concat(cross):[]){
    const y=q.y+(q.Y-q.y)*k
    poly(frame,[W(q.u+w,y-w*.4,o+.003),W(q.U-w,y-w*.4,o+.003),W(q.U-w,y+w*.4,o+.003),W(q.u+w,y+w*.4,o+.003)],out)
    fine(()=>{for(const [h,m] of [[y-w*.4,-1],[y+w*.4,1]])poly(frame,[W(q.u+w,h,o+.003),W(q.U-w,h,o+.003),W(q.U-w,h,pane),W(q.u+w,h,pane)],[0,m,0])})
   }
  }
  // open: a real room lies behind the pane (school-rooms.js), only the cloth hangs there.
  if(room){
   const back=pane-room,r=holeRing({...q,arch:false},w*.5)
   if(!open){poly('room',r.map(p=>W(...p,back)),out);ringFaces(F,'room',r,pane-.01,back)}
   if(curtain){
    // Drawn cloth with shallow folds, a third of a metre behind the pane.
    const [k,from,to]=curtain,u=q.u+w+(q.U-q.u-2*w)*from,U=q.u+w+(q.U-q.u-2*w)*to,n=max(2,round((U-u)/.17))
    for(let i=0;i<n;i++){
     const a=u+(U-u)*i/n,b=u+(U-u)*(i+1)/n,e=i%2?.05:0
     poly(k,[W(a,q.y+w,pane-.12-e),W(b,q.y+w,pane-.17+e),W(b,q.Y-w,pane-.17+e),W(a,q.Y-w,pane-.12-e)],out)
    }
   }
  }
  if(sill)fine(()=>{
   const a=q.u-.05,b=q.U+.05,y=q.y
   poly(sill,[W(a,y+.012,o),W(b,y+.012,o),W(b,y-.012,lip),W(a,y-.012,lip)],[0,1,0])
   poly(sill,[W(a,y-.012,lip),W(b,y-.012,lip),W(b,y-.045,lip),W(a,y-.045,lip)],out)
   poly(sill,[W(a,y-.045,0),W(b,y-.045,0),W(b,y-.045,lip),W(a,y-.045,lip)],[0,-1,0])
   for(const [e,k] of [[a,-1],[b,1]])poly(sill,[W(e,y-.045,0),W(e,y-.045,lip),W(e,y-.012,lip),W(e,y+.012,0)],[F.d[0]*k,0,F.d[1]*k])
  })
 }
 // One plane of a sheet roof with raised ribs running down the slope.
 // rib material and pitch are free, thick closes the edge against the sky.
 function sheet(key,pts,{rib=key,pitch=.35,high=.032,width=.05,soffit='',thick=.05,skin}={}){
  let n=[0,0,0]
  for(let i=1;i<pts.length-1;i++){const w=cross(sub(pts[i],pts[0]),sub(pts[i+1],pts[0]));n=n.map((v,k)=>v+w[k])}
  n=unit(n);if(n[1]<0)n=n.map(v=>-v)
  if(city.schoolTiles)return n
  const h=abs(n[1])>.9999?[1,0,0]:unit(cross([0,1,0],n)),lo=min(...pts.map(p=>dot(p,h))),hi=max(...pts.map(p=>dot(p,h)))
  poly(key,pts,n)
  if(soffit)poly(soffit,pts.map(p=>[p[0],p[1]-thick,p[2]]),n.map(v=>-v))
  const c=pts.reduce((a,p)=>a.map((v,k)=>v+p[k]/pts.length),[0,0,0])
  if(thick)pts.forEach((p,i)=>{
   const q=pts[(i+1)%pts.length],m=mix(p,q,.5)
   poly(rib,[p,q,[q[0],q[1]-thick,q[2]],[p[0],p[1]-thick,p[2]]],sub(m,c))
  })
  if(pitch)fine(()=>{
   const count=ceil((hi-lo)/pitch)
   for(let i=0;i<count;i++){
    const m=lo+(i+.5)*(hi-lo)/count
    const strip=cut(cut(pts,p=>dot(p,h)-(m-width/2)),p=>m+width/2-dot(p,h))
    if(strip.length<3)continue
    // The strip runs with the slope: a flat top and two flanks.
    const left=strip.filter(p=>dot(p,h)<m),right=strip.filter(p=>dot(p,h)>=m)
    const span=q=>{const a=q.reduce((x,y)=>y[1]>x[1]?y:x),b=q.reduce((x,y)=>y[1]<x[1]?y:x);return [a,b]}
    if(left.length<2||right.length<2)continue
    const [a,b]=span(left),[c0,d]=span(right),up=(p,k)=>p.map((v,j)=>v+n[j]*high+h[j]*k*width*.28)
    poly(rib,[up(a,1),up(b,1),up(d,-1),up(c0,-1)],n)
    poly(rib,[a,b,up(b,1),up(a,1)],h.map((v,j)=>-v+n[j]*.5))
    poly(rib,[c0,d,up(d,-1),up(c0,-1)],h.map((v,j)=>v+n[j]*.5))
   }
  })
  return n
 }
 // Ridge or hip cap: two narrow slopes over the line.
 function cap(key,a,b,w=.16,drop=.07){
  const d=unit(sub(b,a)),x=unit(cross([0,1,0],d)),q=(o,k)=>o.map((v,j)=>v+x[j]*k*w-(j===1?drop:0))
  const A=[a[0],a[1]+.05,a[2]],B=[b[0],b[1]+.05,b[2]]
  for(const k of [-1,1])poly(key,[A,B,q(B,k),q(A,k)],[x[0]*k,1,x[2]*k])
 }
 // Half round gutter from a to b, hung below the eave line, with brackets.
 function gutter(key,a,b,r=.075){
  const d=unit(sub(b,a)),x=unit(cross([0,1,0],d)),p=(o,k)=>{const m=PI*k/6;return o.map((v,j)=>v+x[j]*r*cos(m)-(j===1?r*sin(m):0))}
  for(let i=0;i<6;i++){
   const m=PI*(i+.5)/6,o=x.map((v,j)=>v*cos(m)-(j===1?sin(m):0)),q=[p(a,i),p(a,i+1),p(b,i+1),p(b,i)]
   poly(key,q,o)
   fine(()=>poly(key,q.map(v=>v.map((c,j)=>c-o[j]*.006)),o.map(v=>-v)))
  }
  for(const [o,k] of [[a,-1],[b,1]])poly(key,Array.from({length:7},(_,i)=>p(o,i)),d.map(v=>v*k))
 }
 function downpipe(key,s,t,out,top,foot,r=.05){
  // out: unit vector away from the wall, the pipe swings back under the eave.
  const [x,z]=out,p=(y,o)=>[s+x*o,y,t+z*o]
  tube(key,[p(top,.42),p(top-.34,.1),p(foot+.22,.1),p(foot+.06,.24)],r,7,false)
  fine(()=>{for(let y=foot+.9;y<top-.6;y+=2)tube(key,[p(y,.1),p(y+.05,.1)],r*1.35,7)})
 }
 // Interlocking clay tiles laid on a slope given by its lower edge a, b and upper edge A, B.
 function tiles(key,a,b,A,B,{w=.24,l=.34}={}){
  const n0=max(1,round(hypot(...sub(b,a))/w)),m=max(1,round(hypot(...sub(A,a))/l))
  const n=(()=>{const v=unit(cross(sub(b,a),sub(A,a)));return v[1]<0?v.map(c=>-c):v})()
  const P=(i,j,h)=>mix(mix(a,b,i),mix(A,B,i),j).map((v,k)=>v+n[k]*h)
  // Profile of one tile across: a flat pan and a round roll.
  const roll=[[0,.012],[.16,.045],[.32,.045],[.48,.012],[1,.008]]
  for(let j=0;j<m;j++)for(let i=0;i<n0;i++)for(let k=0;k<4;k++){
   const [x,h]=roll[k],[X,H]=roll[k+1],u=(i+x)/n0,U=(i+X)/n0,v=j/m,V=(j+1)/m
   poly(key,[P(u,v,h+.03),P(U,v,H+.03),P(U,V,H),P(u,V,h)],n)
   poly(key,[P(u,v,h+.03),P(U,v,H+.03),P(U,v,-.01),P(u,v,-.01)],sub(a,A))
  }
 }
 // Ground cover that follows the terrain. Outline in the plan, level above ground.
 // skirt closes the edge downward, so nothing floats on a slope.
 function pave(key,outline,level,{step=4,skirt=''}={}){
  const x0=min(...outline.map(p=>p[0])),x1=max(...outline.map(p=>p[0])),z0=min(...outline.map(p=>p[1])),z1=max(...outline.map(p=>p[1]))
  const nx=max(1,ceil((x1-x0)/step)),nz=max(1,ceil((z1-z0)/step))
  const h=typeof level==='function'?level:(s,t)=>g(s,t)+level
  const tris=T.ShapeUtils.triangulateShape(outline.map(([a,b])=>new T.Vector2(a,b)),[])
  for(const t of tris){
   const tri=t.map(i=>[outline[i][0],0,outline[i][1]])
   for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
    const a=x0+(x1-x0)*i/nx,b=x0+(x1-x0)*(i+1)/nx,c=z0+(z1-z0)*j/nz,d=z0+(z1-z0)*(j+1)/nz
    let p=cut(cut(cut(cut(tri,q=>q[0]-a),q=>b-q[0]),q=>q[2]-c),q=>d-q[2])
    // The four corners of a cell are not in one plane: draw it as triangles.
    p=p.map(q=>[q[0],h(q[0],q[2]),q[2]])
    for(let k=1;k<p.length-1;k++)poly(key,[p[0],p[k],p[k+1]],[0,1,0])
   }
  }
  if(skirt)edge(skirt,outline,h,.35)
 }
 function edge(key,outline,h,deep){
  let area=0
  outline.forEach(([a,b],i)=>{const [c,d]=outline[(i+1)%outline.length];area+=a*d-c*b})
  outline.forEach(([a,b],i)=>{
   const [c,d]=outline[(i+1)%outline.length],w=area>0?1:-1,n=max(1,ceil(hypot(c-a,d-b)/4))
   for(let k=0;k<n;k++){
    const p=[a+(c-a)*k/n,b+(d-b)*k/n],q=[a+(c-a)*(k+1)/n,b+(d-b)*(k+1)/n],y=h(...p),Y=h(...q)
    poly(key,[[p[0],y-deep,p[1]],[q[0],Y-deep,q[1]],[q[0],Y,q[1]],[p[0],y,p[1]]],[(d-b)*w,0,(a-c)*w])
   }
  })
 }
 // Kerb stone line along the ground, metre stones with open joints when near.
 function kerb(key,pts,w=.12,high=.27,low=-.1){
  for(let i=0;i<pts.length-1;i++){
   const [a,b]=pts[i],[c,d]=pts[i+1],l=hypot(c-a,d-b),n=max(1,round(l)),e=.006/l
   for(let k=0;k<n;k++){
    const u=k/n+e,v=(k+1)/n-e,p=[a+(c-a)*u,b+(d-b)*u],q=[a+(c-a)*v,b+(d-b)*v]
    const y=g(...p)+(high+low)/2,Y=g(...q)+(high+low)/2
    bar(key,[p[0],y,p[1]],[q[0],Y,q[1]],w,high-low,k===0||k===n-1)
   }
  }
 }
 const round_=(s,t,r,n=24,from=0,to=2*PI)=>Array.from({length:n+(to-from<6.28?1:0)},(_,i)=>{const a=from+(to-from)*i/n;return [s+r*cos(a),t+r*sin(a)]})
 function finish(body,detail,material,name){
  let count=0
  for(const {key,near,p,n,u} of sets.values()){
   const geo=new T.BufferGeometry()
   for(const [id,v,size] of [['position',p,3],['normal',n,3],['uv',u,2]])geo.setAttribute(id,new T.Float32BufferAttribute(v,size))
   const m=new T.Mesh(geo,material(key))
   m.name=name+' · '+key;m.castShadow=!flat.has(key)&&!near;m.receiveShadow=key!=='glass'
   ;(near?detail:body).add(m);count+=p.length/9
  }
  sets.clear()
  return count
 }
 // Preserve construction coordinates, callbacks, lighting and the collision
 // layout without allocating vertices already in this town's tiles.
 if(city.schoolTiles){
  const skip=()=>{}
  return {f,at,g,seat,lift:()=>up,fine,wall,archLine,sheet,ring:round_,sets,finish:()=>0,
   poly:skip,box:skip,bar:skip,tube:skip,ball:skip,prism:skip,window:skip,ringFaces:skip,
   cap:skip,gutter:skip,downpipe:skip,tiles:skip,pave:skip,edge:skip,kerb:skip}
 }
 return {f,at,g,seat,lift:()=>up,fine,poly,box,bar,tube,ball,prism,wall,window,ringFaces,archLine,sheet,cap,gutter,downpipe,tiles,pave,edge,kerb,ring:round_,finish,sets}
}
