// Review pin 77 is at (61.97, -38.61) in the promenade frame.
// Keep its depth and snap the fountain axis to the two fitted shop fronts.
export const courtS=(51.076+73.58)/2,courtV=-38.61,retired=-102003
const axes=Math.atan2(6.78,2.61)
const C=Math.cos(axes),S=Math.sin(axes)
export const courtAt=(s,v)=>[94.635+s*C+v*S,-437.2+s*S-v*C]
export const courtOrigin=courtAt(courtS,courtV)
export const courtFrame=(x,z)=>[(x-94.635)*C+(z+437.2)*S,(x-94.635)*S-(z+437.2)*C]

// Continue the promenade paving behind the shop returns, around the rear
// stairs and out to the park. The last two vertices match the west gate
// endpoints of civic-walk. Keep the height solver on this same boundary.
export const haremEdge=[[83.24,-52.41],[87.34,-52.51],[92.62,-49.19],[106.33,-63.77],
 courtFrame(67.536,-312.562),courtFrame(75.54,-290.904)]
export function haremBack(s){
 for(let i=1;i<haremEdge.length;i++){
  const [a,u]=haremEdge[i-1],[b,v]=haremEdge[i]
  if(s<=b)return u+(v-u)*(s-a)/(b-a)
 }
 return haremEdge.at(-1)[1]
}
export const haremLift=(s,v)=>v>=-64?.284:.159+.125*Math.min(1,Math.max(0,(v-haremBack(s))/5.2))
export const inHarem=(s,v)=>s>=haremEdge[0][0]&&s<=haremEdge.at(-1)[0]&&v< -13&&v>=haremBack(s)
export function haremHeight(x,z){
 if(x<65||x>135||z< -360||z> -290)return null
 const [s,v]=courtFrame(x,z)
 return inHarem(s,v)?haremLift(s,v):null
}
const footprint=courtAt(64.687,-24.596)
// The court side elevations have their own frame schedules. Do not extrude
// a second, generic trim layer through finished glass and balcony rails.
// Walk01 09:16. The Optika range has one commercial storey above the shops.
// Keep footprint 835820095 and the rounded corner 944704832 for collision, retire only its baked residential shell.
const retailKeys=new Set(['white','flat','blue','metal','vitrine','wood','sand','trim','silver','charcoal'])
function retail(x,z){
 const s=C*(x-94.635)+S*(z+437.2),v=S*(x-94.635)-C*(z+437.2)
 if(s>85.48&&s<103.6&&v>7.8&&v<21.42)return true
 return s>106.1&&s<148.7&&v>6.45&&v<33.8&&(v<21.55||s<126.8||s>138.3&&v<30.55)
}
function clearRetail(g,key){
 if(!retailKeys.has(key))return
 const {center,radius}=g.boundingSphere
 if(Math.hypot(center.x-159,center.z+326)>radius+45)return
 const a=g.attributes.position,index=g.index?.array,n=index?.length??a.count,keep=[]
 const inside=i=>retail(a.getX(i),a.getZ(i))
 for(let i=0;i<n;i+=3){
  const j=index?index[i]:i,k=index?index[i+1]:i+1,l=index?index[i+2]:i+2
  if(inside(j)&&inside(k)&&inside(l)&&Math.max(a.getY(j),a.getY(k),a.getY(l))>9.7)continue
  keep.push(j,k,l)
 }
 if(keep.length<n)g.setIndex(keep)
}
// The two baked blocks beside the court (ways 198669877 and 198669896) were
// four storeys of one pink wall under a flat lid. merak.js and court-north.js
// stand there now. The mosque end of the second block, beyond v -52.2,
// belongs to mosque-wing.js and stays. e is the overhang of awnings.
function oldCourt(s,v,e=.12,end=-52.16){
 if(s>72.2-e&&s<88.2+e&&v>end&&v< -14.8+e)return true
 if(s< -40-e||s>51.1+e||v> -13.5+e)return false
 return s>38-e?v> -58.4-e:s< -25.6+e?v> -28.5-e:v> -23.5-e
}
const courtKeys=new Set(['pink','flat','metal','vitrine','sand','wood','tile','glass','blue','trim','silver','charcoal'])
function clearCourt(g,key){
 if(!courtKeys.has(key))return 0
 const {center,radius}=g.boundingSphere,[x,z]=courtAt(25,-35)
 if(Math.hypot(center.x-x,center.z-z)>radius+80)return 0
 const a=g.attributes.position,index=g.index?.array,n=index?.length??a.count,keep=[]
 const inside=i=>a.getY(i)>6&&a.getY(i)<24&&oldCourt(...courtFrame(a.getX(i),a.getZ(i)),1.5,key==='sand'||key==='wood'?-52.6:-52.16)
 for(let i=0;i<n;i+=3){
  const j=index?index[i]:i,k=index?index[i+1]:i+1,l=index?index[i+2]:i+2
  if(inside(j)&&inside(k)&&inside(l))continue
  keep.push(j,k,l)
 }
 if(keep.length<n)g.setIndex(keep)
 return (n-keep.length)/3
}
export function fittedFront(x,z){
 if(retail(x,z))return true
 if(x>80&&x<215&&z> -480&&z< -330&&inReplaced(...courtFrame(x,z),.6))return true
 return x>20&&x<131&&z> -500&&z< -326&&oldCourt(...courtFrame(x,z),.35)
}
// Two outlines from the machine made footprint set stood in the middle of the
// boulevard as houses ("Caffe bar IN" and "Ćevabdžinica Bulevar"). Drone01 176 to
// 183 s and Walk01 634 to 694 s show the café canopies there and no house. The
// canopies are boulevard-terraces.js, the ćevabdžinica stands in the west row.
export const canopies=[-135392,-114011]
let shells=[]
// Blocks opposite the canopies: boulevard-blocks.js builds them on the same
// outlines, so their solids stay and only the baked walls go.
export const replaced=new Map([238965718,198669899,238964246].map(id=>[id,{outline:null}]))
function reach(p,s,v,e){
 let hit=false,near=Infinity
 for(let i=0,j=p.length-1;i<p.length;j=i++){
  const [a,b]=p[j],[c,d]=p[i],x=c-a,y=d-b,t=Math.max(0,Math.min(1,((s-a)*x+(v-b)*y)/(x*x+y*y||1)))
  near=Math.min(near,Math.hypot(s-a-t*x,v-b-t*y))
  if((b>v)!==(d>v)&&s<x*(v-b)/y+a)hit=!hit
 }
 return hit||near<e
}
const inReplaced=(s,v,e)=>{if(s< -4||s>84||v<12||v>106)return false;for(const {outline} of replaced.values())if(outline&&reach(outline,s,v,e))return true;return false}
export function retireHouse(D,housing,corridor){
 shells=[]
 for(const [id,row] of replaced){
  const i=D.blocks.findIndex(r=>r[1]===id)
  if(i<0)continue
  row.outline=D.blocks[i][0].map(q=>courtFrame(...q))
  for(const k of ['links','doors'])housing[k]=housing[k].filter(r=>r[0]!==i)
  corridor.facades=corridor.facades.filter(r=>r[0]!==i)
  if(!corridor.bg.includes(i))corridor.bg.push(i)
 }
 for(const id of [retired,...canopies]){
  const i=D.blocks.findIndex(r=>r[1]===id)
  if(i<0)continue
  if(!D.openSites.includes(id))D.openSites.push(id)
  if(id!==retired){(D.retired??=new Set()).add(id);shells.push(D.blocks[i][0].map(q=>courtFrame(...q)))}
  for(const k of ['links','doors'])housing[k]=housing[k].filter(r=>r[0]!==i)
  corridor.facades=corridor.facades.filter(r=>r[0]!==i)
  if(!corridor.bg.includes(i))corridor.bg.push(i)
 }
}
const floors=new Set('grass forest park plaza square water pitch road stripe path rail canopy foliage bark leaves'.split(' '))
// Walls, roof and shop front of the two false houses, 1.4 m around the outline.
function clearCanopies(g,key){
 if(floors.has(key)||!shells.length)return 0
 const {center,radius}=g.boundingSphere,[x,z]=courtAt(35,40)
 if(Math.hypot(center.x-x,center.z-z)>radius+110)return 0
 const a=g.attributes.position,index=g.index?.array,n=index?.length??a.count,keep=[]
 const box=shells.map(p=>[Math.min(...p.map(q=>q[0])),Math.max(...p.map(q=>q[0])),Math.min(...p.map(q=>q[1])),Math.max(...p.map(q=>q[1]))])
 const inside=i=>{const [s,v]=courtFrame(a.getX(i),a.getZ(i));return v> -13&&box.some(b=>s>b[0]-1.4&&s<b[1]+1.4&&v>b[2]-1.4&&v<b[3]+1.4)||inReplaced(s,v,1.25)}
 for(let i=0;i<n;i+=3){
  const j=index?index[i]:i,k=index?index[i+1]:i+1,l=index?index[i+2]:i+2
  if(inside(j)&&inside(k)&&inside(l))continue
  keep.push(j,k,l)
 }
 if(keep.length<n)g.setIndex(keep)
 return (n-keep.length)/3
}
// Called for every chunk of the baked mesh before it is drawn.
export function clearAwnings(g,key){
 clearRetail(g,key)
 clearCanopies(g,key)
 return clearCourt(g,key)
}
const finishes=new Set(['white','flat','tile','metal','wood','glass'])
export function clearHouse(g,key){
 if(!finishes.has(key))return 0
 const {center,radius}=g.boundingSphere,[x,z]=footprint
 if(Math.hypot(center.x-x,center.z-z)>radius+6.5)return 0
 const p=g.attributes.position.array,keep=[]
 for(let i=0;i<p.length;i+=9){
  const a=(p[i]+p[i+3]+p[i+6])/3-x,b=(p[i+2]+p[i+5]+p[i+8])/3-z
  if(Math.abs(.986*a-.167*b)<4.42&&Math.abs(.167*a+.986*b)<4.42)continue
  keep.push(i/3,i/3+1,i/3+2)
 }
 const removed=(p.length/3-keep.length)/3
 if(removed)g.setIndex(keep)
 return removed
}