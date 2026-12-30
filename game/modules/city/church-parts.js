// Measured frame of the parish church and the small mesh batch its modules share.
// Metres, u east, y up, v south, origin in the middle of the nave. The numbers come
// from eight frames of the owner's drone film (camera fit over all of them, most marks
// within 3 pixels at 1920). Scale from a parked car of known wheelbase, two house
// outlines and the map: 5 percent or better.
export const F=1.61
export const shell={
 apex:F+16.33,          // tip of the copper, without the cross
 hip:9.2,eave:F-.21,    // square of the four low corners and their eaves
 foot:7.43,             // where a gable rake meets the eaves, from the middle of the wall
 nose:11.13,ridge:F+9.22,// outer end of each gable ridge
 // The same ridge at the pyramid, lower than the nose: it rises outward, as the owner asked.
 // The film gives 8.87 within a few centimetres. 8.75 keeps the rise visible from the street.
 inner:F+8.75,
 wall:9.12,lining:8.98  // outer and inner face of all four walls
}
// How far from the middle the ridge meets the pyramid.
shell.fold=(shell.apex-shell.inner)*shell.hip/(shell.apex-shell.eave)
// Before December 2026, estimated from two photographs. The gables were 1.75 m apart in
// height and the ridges climbed 1.67 m. Kept to compare, or to go back.
export const before={apex:17.84,noseNorthSouth:14.145,noseEastWest:12.393,noseOut:[10.304,11.052],eave:1.741,hip:10.544,
 tower:[-12.6,11.9,30.108],cross:[-6.311,13.374,11.009],house:[24.6,6.8],shelter:[16.993,21.801],
 driveway:[[-19.1,-21.13],[-19.1,14.7],[-16.6,18.3],[-12.3,19.2],[-6.7,19.2]],
 benches:[-8.84,-1.287,5.439,10.362],beds:[-5.15,2.54,7.99]}
// Height of the gable plane over a point, p along the wall, q outward from the middle.
export function gable(p,q){
 const {ridge,nose,inner,fold,foot,eave,hip}=shell,rise=(ridge-inner)/(nose-fold)
 return inner+rise*(q-fold)+(eave-inner-rise*(hip-fold))*Math.abs(p)/foot
}
export const pyramid=d=>shell.apex-(shell.apex-shell.eave)*d/shell.hip
// Cut a flat polygon at a plane: axis 0 to 2, keep the side where sign*(value-limit)<=0.
export function trim(points,axis,sign,limit){
 const out=[]
 for(let i=0;i<points.length;i++){
  const a=points[i],b=points[(i+1)%points.length],p=sign*(a[axis]-limit),q=sign*(b[axis]-limit)
  if(p<=1e-9)out.push(a)
  if(p*q<-1e-18)out.push(a.map((n,k)=>n+(b[k]-n)*p/(p-q)))
 }
 return out
}
// Flat polygon moved inward by w, for frames. Works for the convex outlines used here.
export function inset(points,w){
 const n=points.length,line=points.map((a,i)=>{
  const b=points[(i+1)%n],l=Math.hypot(b[0]-a[0],b[1]-a[1]),nx=-(b[1]-a[1])/l,ny=(b[0]-a[0])/l
  return [nx,ny,nx*a[0]+ny*a[1]+w]
 })
 return points.map((_,i)=>{
  const [a,b,c]=line[(i+n-1)%n],[d,e,f]=line[i],t=a*e-b*d
  return [(c*e-b*f)/t,(a*f-c*d)/t]
 })
}
// Triangles by material, one mesh each, with a texture metre for every metre of surface.
export function batch(T,materialOf){
 const sets=new Map(),e1=new T.Vector3(),e2=new T.Vector3(),n=new T.Vector3()
 function poly(key,...pts){
  if(pts.length<3)return
  if(!sets.has(key))sets.set(key,{p:[],n:[],u:[]})
  const s=sets.get(key)
  n.set(0,0,0)
  for(let i=1;i<pts.length-1;i++){
   e1.set(...pts[i]).sub(e2.set(...pts[0]))
   const w=new T.Vector3(...pts[i+1]).sub(e2);n.add(e1.cross(w))
  }
  if(n.lengthSq()<1e-12)return
  n.normalize()
  const x=Math.abs(n.x),y=Math.abs(n.y),z=Math.abs(n.z)
  const uv=y>.8?p=>[p[0],p[2]]:x>z?p=>[-p[2]*Math.sign(n.x),p[1]]:p=>[p[0]*Math.sign(n.z),p[1]]
  for(let i=1;i<pts.length-1;i++)for(const p of [pts[0],pts[i],pts[i+1]]){s.p.push(...p);s.n.push(n.x,n.y,n.z);s.u.push(...uv(p))}
 }
 // Box between two corners. at turns the local corner into the church frame, skip names
 // faces nobody can see: any of 'n s e w t b'.
 function box(key,a,b,{skip='',at=p=>p}={}){
  const [x,y,z]=a,[X,Y,Z]=b,q=(...i)=>i.map(([i,j,k])=>at([i?X:x,j?Y:y,k?Z:z]))
  if(!skip.includes('s'))poly(key,...q([0,0,1],[1,0,1],[1,1,1],[0,1,1]))
  if(!skip.includes('n'))poly(key,...q([1,0,0],[0,0,0],[0,1,0],[1,1,0]))
  if(!skip.includes('e'))poly(key,...q([1,0,1],[1,0,0],[1,1,0],[1,1,1]))
  if(!skip.includes('w'))poly(key,...q([0,0,0],[0,0,1],[0,1,1],[0,1,0]))
  if(!skip.includes('t'))poly(key,...q([0,1,1],[1,1,1],[1,1,0],[0,1,0]))
  if(!skip.includes('b'))poly(key,...q([0,0,0],[1,0,0],[1,0,1],[0,0,1]))
 }
 // Upright prism from an outline in plan, counter clockwise seen from above (u,-v).
 function prism(key,outline,y,Y,{bottom=false,top=true}={}){
  const n=outline.length,lo=outline.map(p=>[p[0],y,p[1]]),hi=outline.map(p=>[p[0],Y,p[1]])
  for(let i=0;i<n;i++){const j=(i+1)%n;poly(key,lo[i],lo[j],hi[j],hi[i])}
  if(top)poly(key,...hi)
  if(bottom)poly(key,...lo.reverse())
 }
 // Flat bar between two points, square to the axis it runs along.
 function bar(key,a,b,w,h=w){
  const A=new T.Vector3(...a),B=new T.Vector3(...b),d=B.clone().sub(A).normalize()
  const s=Math.abs(d.y)>.95?new T.Vector3(1,0,0):new T.Vector3(0,1,0).cross(d).normalize(),t=d.clone().cross(s).normalize()
  const at=(o,i,j)=>o.clone().addScaledVector(s,i*w/2).addScaledVector(t,j*h/2).toArray()
  const c=[[-1,-1],[1,-1],[1,1],[-1,1]]
  for(let i=0;i<4;i++){const [p,q]=[c[i],c[(i+1)%4]];poly(key,at(A,...p),at(A,...q),at(B,...q),at(B,...p))}
  poly(key,...c.map(p=>at(B,...p)));poly(key,...c.map(p=>at(A,...p)).reverse())
 }
 function finish(layer,prefix=''){
  const out=[]
  for(const [key,s] of sets){
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(s.p,3))
   g.setAttribute('normal',new T.Float32BufferAttribute(s.n,3))
   g.setAttribute('uv',new T.Float32BufferAttribute(s.u,2))
   const m=new T.Mesh(g,materialOf(key));m.name=prefix+key
   m.castShadow=m.receiveShadow=true;layer.add(m);out.push(m)
  }
  sets.clear();return out
 }
 return {poly,box,prism,bar,finish,sets}
}
// Finishes of the yard, the tower and the houses. Colours are read from sunlit and shaded
// parts of the drone film and divided by its light (the tower paint is the white reference).
const finishes={
 render:['plaster_white',{color:'#d3d4d2'}],panel:['plaster_painted',{color:'#c9ccca'}],
 cream:['plaster_white',{color:'#dcd6c9'}],soffit:['plaster_white',{color:'#cfc8ba'}],
 paint:['plaster_painted',{color:'#d5d7d8',normalScale:.25,detail:.3}],frame:['pvc_white',{color:0xe4e5e2}],
 joint:['iron_black',{color:0x3a3d3e,roughness:.9}],iron:['iron_black',{color:0x35383a}],tube:['metal_galvanized',{color:'#a9adaf'}],
 slate:['tile_porcelain',{color:'#494845',roughness:.78,scale:.62}],slateDark:['tile_porcelain',{color:'#3f3e3b',scale:.5}],
 deck:['concrete_weathered',{color:'#665f58'}],plinth:['concrete',{color:'#85837c'}],
 wall:['concrete_weathered',{color:'#9a9a93',scale:.5}],slab:['concrete',{color:'#8f8c86'}],
 lining:['plaster_white',{color:'#ece6da'}],verge:['wood_painted',{color:'#dedbd2'}],leaf:['pvc_white',{color:0xdfe0dc}],sill:['metal_painted',{color:'#cfd1d0'}],mat:['rubber',{}],
 coping:['concrete',{color:'#bdbab1'}],glass:['glass_dark',{}],sheet:['metal_corrugated',{color:'#b9bdbf'}],
 bronze:['metal_painted',{color:'#5b5140'}],timber:['wood_natural',{color:'#6d4a35'}],bench:['wood_planks',{color:'#4b4038'}],
 tiles:['roof_tile_red',{color:'#75362c'}],garageTile:['roof_tile_red',{color:'#9a5237'}],garageDark:['roof_tile_aged',{color:'#5f443b'}],
 garageWall:['plaster_painted',{color:'#c9d0d4'}],garageHeap:['roof_tile_aged',{color:'#7d6355'}],garageDoor:['wood_painted',{color:'#64232a'}],ridgeTile:['roof_tile_red',{color:'#7a4137'}],shelterTile:['roof_tile_red',{color:'#7d3329'}],
 outside:['glass_dark',{transparent:false,opacity:1}],paved:['concrete_weathered',{color:'#77746f'}],drive:['asphalt_worn',{color:'#726d69'}],driveEdge:['asphalt_worn',{color:'#726d69'}],curb:['curb_concrete',{color:'#98948b',side:2}],
 brick:['brick_red',{color:'#8a3f35'}],white:['plaster_white',{color:'#dcdcd8'}],band:['plaster_painted',{color:'#8b98a1'}],
 lilac:['plaster_white',{color:'#cfcdd6'}],fascia:['wood_painted',{color:'#3f3530'}],
 stoneRough:['concrete_blocks',{color:'#8c857b'}],soil:['earth',{}],statue:['metal_painted',{color:'#3f3a33'}]
}
export function finishOf(city){
 const {T,pbr}=city,own=new Map()
 return key=>{
  const [name,opts]=finishes[key]
  if(pbr?.get)return pbr.get(name,opts)
  // Headless tests run without the scans.
  if(!own.has(key)){const m=new T.MeshStandardMaterial({color:opts.color??0x808080,roughness:opts.roughness??.8});m.name=key;own.set(key,m)}
  return own.get(key)
 }
}
