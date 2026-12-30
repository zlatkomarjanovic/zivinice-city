// Rooms to walk into: filling station shops, cafés, a shop, a market, the health centre, a
// school and homes. Pure plans, Node can run them (test-room-enter.mjs). room-live.js sets them up.
//
//   plan(site) -> {kind,F,floor,box,door,vols,tasks,solids,spots,seats,lights,panes,leaf}
// site: {id,kind,name,x,z,nx,nz,y,a0,a1,depth,h,door:{a,w,h},glaze,pumps,staff}
//   x,z a point of the front at floor level y, nx,nz the way in, a runs along (nz,-nx), so to
//   the left of somebody who comes in. a0..a1 and depth are the free inside of the building.
import {block,mesher} from './engine/tile-cut.js'
import {ONE,frame,sub,box,soft,tube,text,seeded,tone} from './room-base.js'
import {furniture} from './rooms.js'
const {min,max,abs,round,floor,ceil,hypot,PI}=Math
export const RADIUS=.3
// One sheet of wall from p to q (a,d), seen from the side that lies left of the way p to q
// (n=(-ud,ua)). holes: [from,to,low,high] along the way.
export function sheet(m,F,p,q,y0,y1,f,holes=[],open=150){
 const l=hypot(q[0]-p[0],q[1]-p[1]),ua=(q[0]-p[0])/l,ud=(q[1]-p[1])/l,at=(t,y,o=0)=>F.P(p[0]+ua*t-ud*o,y,p[1]+ud*t+ua*o)
 const quad=(t0,t1,a,b,mid,tint,o=0)=>{if(t1-t0>.002&&b-a>.002)m.quad(at(t0,a,o),at(t1,a,o),at(t1,b,o),at(t0,b,o),mid,tint||ONE,open)}
 const cut=[0,l];for(const h of holes)cut.push(h[0],h[1]);cut.sort((a,b)=>a-b)
 const upto=f.upto?y0+f.upto:y1
 for(let i=1;i<cut.length;i++){
  const t0=cut[i-1],t1=cut[i];if(t1-t0<.002)continue
  const mid=(t0+t1)/2,here=holes.filter(h=>mid>h[0]&&mid<h[1]).sort((a,b)=>a[2]-b[2]);let y=y0
  const fill=(a,b)=>{const c=min(b,upto);if(c>a)quad(t0,t1,a,c,f.wall,f.tint);if(b>max(a,upto))quad(t0,t1,max(a,upto),b,f.over||f.wall,f.upto?ONE:f.tint)}
  for(const h of here){fill(y,h[2]);y=h[3]}
  fill(y,y1);if(f.upto&&f.trim&&!here.some(h=>h[2]<upto&&h[3]>upto))quad(t0,t1,upto-.02,upto+.025,'plastic_white',f.trim,.008)
  if(!here.some(h=>h[2]<=y0+.05))quad(t0,t1,y0,y0+.09,f.skirt||'wood_painted_white',f.skirtTint,.012)
 }
}
// A wall between two rooms, seen from both sides, with the frames of its doors.
// leaf: 1 or -1, the side to which its doors stand open.
function partition(m,F,p,q,y1,f,g,holes=[],leaf=0,wood='wood_oak'){
 const l=hypot(q[0]-p[0],q[1]-p[1]),ua=(q[0]-p[0])/l,ud=(q[1]-p[1])/l,T=.055,o=k=>[[p[0]-ud*k,p[1]+ua*k],[q[0]-ud*k,q[1]+ua*k]]
 const [a,b]=o(T),[c,d]=o(-T);sheet(m,F,a,b,0,y1,f,holes);sheet(m,F,d,c,0,y1,g,holes.map(h=>[l-h[1],l-h[0],h[2],h[3]]))
 const along=abs(ua)>.5
 // a box by the way along the wall and the way out of it
 const slab=(t0,t1,y0,y1,o0,o1,mid,tint,round)=>{const A=[p[0]+ua*t0-ud*o0,p[0]+ua*t1-ud*o1].sort((x,y)=>x-y),D=[p[1]+ud*t0+ua*o0,p[1]+ud*t1+ua*o1].sort((x,y)=>x-y);round?soft(m,F,...A,y0,y1,...D,round,mid,tint):box(m,F,...A,y0,y1,...D,mid,tint)}
 for(const [t0,t1,,high] of holes){
  if(leaf){const w=t1-t0-.06,k=leaf*T,e=leaf*(T+w);slab(t0-.03,t0+.012,.012,high-.055,k,e,wood,ONE,.006);slab(t0+.012,t0+.016,.3,.95,k+leaf*w*.18,k+leaf*w*.82,wood,tone(.86));slab(t0+.012,t0+.016,1.1,high-.25,k+leaf*w*.18,k+leaf*w*.82,wood,tone(.86))
   for(const o of [-.05,.012])slab(t0+o,t0+o+.022,1.0,1.02,e-leaf*.05,e-leaf*.16,'metal_chrome',ONE,.004)}
  for(const o of [T,-T-.012])if(t1+.24<l)slab(t1+.14,t1+.22,1.06,1.14,o,o+.012,'plastic_white',[140,140,136])
  for(const t of [t0,t1])along?box(m,F,p[0]+ua*t-.03,p[0]+ua*t+.03,0,high,p[1]-T-.02,p[1]+T+.02,'wood_painted_white'):box(m,F,p[0]-T-.02,p[0]+T+.02,0,high,p[1]+ud*t-.03,p[1]+ud*t+.03,'wood_painted_white')
  const lo=min(t0,t1),hi=max(t0,t1),A=[p[0]+ua*lo,p[0]+ua*hi].sort((x,y)=>x-y),D=[p[1]+ud*lo,p[1]+ud*hi].sort((x,y)=>x-y)
  along?box(m,F,A[0],A[1],high-.05,high,p[1]-T-.02,p[1]+T+.02,'wood_painted_white'):box(m,F,p[0]-T-.02,p[0]+T+.02,high-.05,high,D[0],D[1],'wood_painted_white')
 }
}
// Half width and depth of a piece by what was made, measured once.
const sizes=new Map(),FLAT=frame({x:0,y:0,z:0,nx:0,nz:1})
export function sizeOf(name,args=[]){
 const key=name+args.join();if(sizes.has(key))return sizes.get(key)
 const m=mesher(),b=[1e9,-1e9,1e9,-1e9];furniture[name](m,FLAT,seeded(name),...args)
 for(const t of m.tri)for(const p of t.p){if(p[1]<.06||p[1]>1.7)continue;b[0]=min(b[0],p[0]);b[1]=max(b[1],p[0]);b[2]=min(b[2],p[2]);b[3]=max(b[3],p[2])}
 const o={n:m.count,box:b[0]<b[1]?b:null};sizes.set(key,o);return o
}
const WHITE={wall:'render_smooth_white'},WARD={wall:'render_smooth_white',tint:[116,132,128],upto:1.25,trim:[84,108,106],over:'render_smooth_white',skirt:'plastic_grey'},SCHOOL={wall:'render_smooth_white',tint:[122,126,102],upto:1.3,trim:[120,92,58],over:'render_smooth_white',skirt:'wood_oak'},
 BROWN={wall:'render_sand',tint:[122,106,86],skirt:'wood_walnut'},TILES={wall:'tile_white',upto:2,over:'render_smooth_white',skirt:'tile_grey'}
export function plan(site){
 const {kind,a0,a1,depth:D,h:H,door}=site,c={x:site.x,y:site.y,z:site.z,nx:site.nx,nz:site.nz},F=frame(c),r=seeded(site.id),front=kind==='clothes'?.1:site.glaze||kind==='station'?.02:.26
 const tasks=[],solids=[],spots=[],seats=[],lights=[],panes=[],walls=[],rooms=[]
 const step=f=>tasks.push(()=>{const m=mesher();f(m);return m})
 const world=(a,d)=>[c.x+a*c.nz+d*c.nx,c.z-a*c.nx+d*c.nz]
 const yawOf=(da,dd)=>{const [x,z]=world(da,dd);return Math.atan2(x-c.x,c.z-z)}
 const spot=(type,a,d,da=0,dd=1,more={})=>{const [x,z]=world(a,d);const s={type,a,d,x,z,y:c.y,yaw:yawOf(da,dd),...more};spots.push(s);return s}
 // Sets a piece up and keeps the ground it covers. The size is that of the made shape, known
 // from the first time (sizeOf). The shape itself is made in its step.
 const queue=[]
 const put=(name,a,d,q=0,{y=0,free=false,args=[]}={})=>{
  const z=sizeOf(name,args),b=z.box
  if(!free&&b){const [p,s]=q===0?[[b[0],b[1]],[b[2],b[3]]]:q===2?[[-b[1],-b[0]],[-b[3],-b[2]]]:q===1?[[-b[3],-b[2]],[b[0],b[1]]]:[[b[2],b[3]],[-b[1],-b[0]]];solids.push([a+p[0],a+p[1],d+s[0],d+s[1],name])}
  const seed=site.id+tasks.length+'/'+queue.length;queue.push({n:z.n,make:m=>furniture[name](m,sub(F,a,y,d,q),seeded(seed),...args)})
 }
 const lamp=(a,d,hex=0xfff1dc,power=1.7,radius=6,y=H-.12)=>{const [x,z]=world(a,d);lights.push({x,y:c.y+y,z,hex,power,radius})}
 const panel=(m,a,d,w=.6,e=.09,mid='light_cool')=>box(m,F,a-w,a+w,H-.07,H-.004,d-e,d+e,{side:'plastic_white',under:mid},ONE,220)
 // Choose from the same grid used to draw the ceiling. Build the layout
 // once, so unloading and rebuilding a room cannot duplicate the lights.
 const rowOf=(start,end,delta)=>{const row=[];for(let a=start;a<end;a+=delta)row.push(a);return row}
 function fittings(cols,rows,material='light_cool'){
  const points=cols.flatMap(a=>rows.map(d=>[a,d])),free=points.slice()
  return {
   draw(m){for(const [a,d] of points)panel(m,a,d,.6,.09,material)},
   light(a,d,...power){
    if(!free.length)return
    let best=0,dist=Infinity
    for(let i=0;i<free.length;i++){
     const [x,z]=free[i],r=(x-a)**2+(z-d)**2
     if(r<dist){best=i;dist=r}
    }
    const [x,z]=free.splice(best,1)[0]
    lamp(x,z,...power)
   }
  }
 }
 const pendant=(m,a,d,low=1.75)=>{tube(m,F,a,low+.24,H,d,.006,'plastic_black',ONE,130,.006,6);tube(m,F,a,low,low+.24,d,.17,'paint_metal_black',ONE,150,.05,20);tube(m,F,a,low-.014,low+.01,d,.07,'light_warm',ONE,240,.07,12)}
 const ground=(m,A0,A1,d0,d1,mid,tint=ONE,open=150)=>{const n=max(1,round((A1-A0)/3)),k=max(1,round((d1-d0)/3));for(let i=0;i<n;i++)for(let j=0;j<k;j++){const u=A0+(A1-A0)*i/n,v=A0+(A1-A0)*(i+1)/n,s=d0+(d1-d0)*j/k,t=d0+(d1-d0)*(j+1)/k,o=max(90,open+(s<1?40:0)-8*j);m.quad(F.P(u,0,t),F.P(v,0,t),F.P(v,0,s),F.P(u,0,s),mid,tint,o)}}
 // Hung ceiling with the lines of its panels in public rooms, a plain one with a cove elsewhere.
 const grid=kind!=='cafe'&&kind!=='home'
 const ceiling=(m,A0,A1,d0,d1,mid='render_smooth_white')=>{
  const q=(u,v,s,t,y,mid,tint)=>m.quad(F.P(u,y,s),F.P(v,y,s),F.P(v,y,t),F.P(u,y,t),mid,tint,150);q(A0,A1,d0,d1,H,mid,ONE)
  if(grid){const g=[116,116,112];for(let a=ceil(A0/.6)*.6;a<A1;a+=.6)q(a-.008,a+.008,d0,d1,H-.003,'plastic_white',g);for(let d=ceil(d0/.6)*.6;d<d1;d+=.6)q(A0,A1,d-.008,d+.008,H-.0035,'plastic_white',g)}
  else if(d1-d0>.5){const c=.05;box(m,F,A0,A1,H-c,H,d0,d0+c,'wood_painted_white',ONE,150,'B');box(m,F,A0,A1,H-c,H,d1-c,d1,'wood_painted_white',ONE,150,'B');box(m,F,A0,A0+c,H-c,H,d0,d1,'wood_painted_white');box(m,F,A1-c,A1,H-c,H,d0,d1,'wood_painted_white')}
 }
 // Four walls of one room. sides: which of them it draws itself (B back, L low a, R high a, S street).
 const shell=(A0,A1,d0,d1,f,floorMid,{sides='BLRS',holes={},tint,over='render_smooth_white',look={}}={})=>{
  step(m=>{ground(m,A0,A1,d0,d1,floorMid,tint);ceiling(m,A0,A1,d0,d1,over)})
  step(m=>{const g=k=>look[k]||f
   if(sides.includes('B'))sheet(m,F,[A1,d1],[A0,d1],0,H,g('B'),(holes.B||[]).map(h=>[A1-h[1],A1-h[0],h[2],h[3]]))
   if(sides.includes('S'))sheet(m,F,[A0,d0],[A1,d0],0,H,g('S'),(holes.S||[]).map(h=>[h[0]-A0,h[1]-A0,h[2],h[3]]))
   if(sides.includes('L'))sheet(m,F,[A0,d1],[A0,d0],0,H,g('L'),(holes.L||[]).map(h=>[d1-h[1],d1-h[0],h[2],h[3]]))
   if(sides.includes('R'))sheet(m,F,[A1,d0],[A1,d1],0,H,g('R'),(holes.R||[]).map(h=>[h[0]-d0,h[1]-d0,h[2],h[3]]))})
 }
 const between=(p,q,f,g,holes=[],leaf=-1,wood)=>{
  step(m=>partition(m,F,p,q,H,f,g,holes,leaf,wood))
  const l=hypot(q[0]-p[0],q[1]-p[1]),ua=(q[0]-p[0])/l,ud=(q[1]-p[1])/l;let t=0
  for(const h of [...holes.filter(h=>h[2]<.1).sort((a,b)=>a[0]-b[0]),[l,l]]){if(h[0]-t>.02){const A=[p[0]+ua*t,p[0]+ua*h[0]],E=[p[1]+ud*t,p[1]+ud*h[0]];solids.push([min(...A)-.06,max(...A)+.06,min(...E)-.06,max(...E)+.06,'wall'])}t=h[1]}
 }
 const doorHole=[door.a-door.w/2,door.a+door.w/2,0,door.h]
 // Everything of the pieces that were put since the last call, a few in each step.
 const flush=()=>{let l=[],n=0;const end=()=>{if(l.length){const k=l;step(m=>{for(const q of k)q.make(m)})}l=[];n=0};for(const q of queue.splice(0)){if(n&&n+q.n>6200)end();l.push(q);n+=q.n}end()}
 const mat=(m,a,w=.75)=>{soft(m,F,a-w,a+w,0,.014,front+.12,front+.95,.006,'rubber_black')}
 // A door frame in the front and the reveal of the opening.
 const entrance=(steel='paint_metal_anthracite')=>step(m=>{
  const {a,w,h}=door
  for(const s of [-1,1])box(m,F,a+s*(w/2+.03)-.03,a+s*(w/2+.03)+.03,0,h+.06,-.09,front+.03,steel);box(m,F,a-w/2,a+w/2,h,h+.06,-.09,front+.03,steel);box(m,F,a-w/2,a+w/2,-.06,.004,-.2,front+.02,'metal_aluminium');mat(m,a)
 })
 // Glazing of a shop front that this file makes itself: posts, sill, header, clear panes.
 const glazing=()=>{
  const top=min(H-.12,2.62),n=max(3,round((a1-a0)/1.7));const g=[a0,door.a-door.w/2-.03,door.a+door.w/2+.03,a1]
  step(m=>{for(const [u,v] of [[g[0],g[1]],[g[2],g[3]]]){const k=max(1,round((v-u)/((a1-a0)/n)));for(let i=0;i<=k;i++){const a=u+(v-u)*i/k;box(m,F,a-.028,a+.028,0,top,-.05,.03,'paint_metal_anthracite')}box(m,F,u,v,0,.3,-.045,.02,'paint_metal_anthracite');box(m,F,u,v,top-.05,top,-.05,.03,'paint_metal_anthracite')}
   box(m,F,a0,a1,top,H,-.03,.02,'render_smooth_white')})
  panes.push([g[0],g[1],.3,top-.05,-.01],[g[2],g[3],.3,top-.05,-.01],[door.a-door.w/2,door.a+door.w/2,door.h+.06,top-.05,-.01]);return top
 }
 const windows=(list,name='window',f={})=>{for(const [a,...args] of list)put(name,a,front,2,{free:true,args})}

 if(kind==='station'||kind==='shop'||kind==='market'){
  const S=kind==='station',floorMid=kind==='shop'?'tile_beige':'tile_grey'
  // The till stands where there is more room beside the door.
  const side=(a1-door.a)>(door.a-a0)?1:-1,edge=side>0?a1:a0,till=edge-side*1.72
  shell(a0,a1,front,D,WHITE,floorMid,{sides:'BLR',tint:kind==='shop'?ONE:[150,140,124]});if(site.glaze)glazing();entrance()
  const cols=max(2,round((a1-a0)/3)),gridLights=fittings(Array.from({length:cols},(_,i)=>a0+(a1-a0)*(i+.5)/cols),rowOf(1.3,D-.6,2.2))
  step(m=>{gridLights.draw(m)
   if(S)box(m,F,a0,a1,2.84,H,-.02,.1,'render_smooth_white')
   // colours of the house as a band over the wall behind the till
   box(m,F,a0+.01,a1-.01,H-.38,H-.12,D-.03,D-.005,'plastic_white',site.colour||[134,62,52]);text(m,F,S?'Hvala na posjeti':'Svježe svaki dan',(a0+a1)/2,H-.32,D-.034,.13,'render_smooth_white',[142,142,140])})
  for(let i=0,n=max(2,round((a1-a0)/4));i<n;i++)gridLights.light(a0+(a1-a0)*(i+.5)/n,D*.5,0xf4f6ff,1.9,7)
  put('till',till,D-1.32,0);put(kind==='shop'?'shelfwall':'smokes',till,D-.03,0);if(kind==='shop')put('scale',till+.95,D-1.32,0,{free:true})
  const clerk=spot('clerk',till-side*.1,D-.72,0,-1);spot('till',till,D-2.55,0,1,{clerk})
  // cold drinks along the back wall, then the door to the rooms of the staff
  let a=till-side*1.55;const lim=side>0?a0+.05:a1-.05,room=()=>(a-lim)*side
  put('door',a-side*.5,D-.02,0,{args:['SAMO OSOBLJE','plastic_grey']});a-=side*1.12
  if(kind==='shop'){if(room()>1.36){put('fridge',a-side*.68,D-.02,0);a-=side*1.4}while(room()>2.02){put('fruitstand',a-side*1.01,D-.02,0);a-=side*2.02}}
  while(kind!=='shop'&&room()>1.36){put('fridge',a-side*.68,D-.02,0);a-=side*1.36}
  // side wall far from the till: toilet, coffee, ice cream
  const far=side>0?a0:a1,q=side>0?1:-1
  let d=D-1.35;const wallRoom=n=>d-n>front+1
  if(wallRoom(1.1)){put('door',far+q*.01,d-.5,q,{args:['WC','wood_painted_white']});d-=1.15}
  if(kind==='shop'){while(wallRoom(2)){put('fruitstand',far+q*.02,d-1,q);d-=2.04}}
  else if(wallRoom(1.8)){put(kind==='market'?'bread':'coffeebar',far+q*.02,d-.95,q);if(kind!=='market')spot('coffee',far+q*1.45,d-.95,-q,0);d-=2.3}
  if(wallRoom(1.95)&&kind!=='shop'){put('freezer',far+q*.02,d-1,q);d-=2}
  // shelves that stand free, in rows towards the back, clear of door and till
  const back=D-1.95,first=front+1.25,rows=max(0,floor((back-first)/2.02))
  for(let u=far+q*2.35;(edge-u)*side>3.35;u+=q*2.05){if(abs(u-door.a)<1.35)continue;for(let k=0;k<rows;k++)put(kind==='shop'?'fruitrack':'rack',u-.43,first+1+k*2.02,1)}
  // papers by the window, a bin, a plant
  if((edge-door.a)*side>3.4)put(kind==='market'?'shelfwall':'machine',edge-side*.02,front+1.5+(kind==='market'?0:.1),-q)
  put('bin',door.a-side*(door.w/2+.4),front+.5,2)
  for(const u of [.3,.55])put('poster',far+q*.012,front+.6,q,{free:true,args:u<.5?['AKCIJA',[132,64,40]]:['KAFA 1,50',[70,60,50]]});flush()
 }else if(kind==='clothes'){
  // Department store: rails and tables on both sides of the way to the till, boards along the walls.
  shell(a0,a1,front,D,{wall:'render_smooth_white',skirt:'wood_oak'},'tile_porcelain',{sides:'BLR',tint:[142,136,126],look:{B:{wall:'render_smooth_white',tint:[118,112,104],skirt:'wood_oak'}}});entrance('pvc_white')
  const gridLights=fittings(rowOf(a0+1.6,a1-1,2.7),rowOf(1.5,D-.6,2.6),'light_warm')
  step(m=>{gridLights.draw(m);box(m,F,-1.25,1.25,0,.006,front+1,D-3,'fabric_linen',[96,92,88]);text(m,F,'NOVA KOLEKCIJA',0,2.35,D-.012,.2,'metal_brass');text(m,F,'KABINE',a1-1.75,2.4,D-.012,.12,'plain_dark')})
  for(let a=a0+2.6;a<a1-1.5;a+=4.6)for(const d of [2.6,D-2.6])gridLights.light(a,d,0xfff0da,1.9,7)
  put('till',0,D-1.32,0);const clerk=spot('clerk',-.1,D-.72,0,-1);spot('till',0,D-2.55,0,1,{clerk})
  put('fitting',a1-1.75,D-.02,0);for(let a=2.75;a<a1-4.6;a+=2.44)put('clotheswall',a,D-.02,0);for(let a=-2.75;a>a0+1.25;a-=2.44)put('clotheswall',a,D-.02,0)
  for(const [e,q] of [[a0,1],[a1,-1]])for(let d=1.9;d<D-(q<0?3:1.7);d+=2.44)put('clotheswall',e+q*.02,d,q)
  for(const s of [-1,1]){put('foldtable',s*2.55,1.95,0);put('mannequin',s*4.3,1.35,2)
   for(let a=2.55;a<(s>0?a1:-a0)-1.7;a+=2.15)for(let d=3.6,k=0;d<D-1.9;d+=1.75,k++)if(!(s>0&&a>a1-4.4&&d>D-3.2))put((round(a*7)+k)%4===3?'foldtable':'clothesrail',s*a,d,0)}
  flush()
 }else if(kind==='cafe'){
  shell(a0,a1,front,D,BROWN,'wood_planks_dark',{sides:'BLR',look:{B:{wall:'brick_reclaimed',skirt:'wood_walnut'}}});if(site.glaze)glazing();else shell(a0,a1,front,front+.01,BROWN,'wood_planks_dark',{sides:'S',holes:{S:[doorHole]}});entrance('wood_walnut')
  const w=a1-a0,bar=w>7?a0+2.2:(a0+a1)/2,over=a0+2.05
  put('backbar',over,D-.02,0);put('bar',over,D-1.3,0);solids.push([a0,a0+.25,D-1.4,D,'bar end'])
  for(let k=0;k<4;k++){put('stool',over-1.25+k*.85,D-2.05,0)}
  const waiter=spot('clerk',over+.3,D-.86,0,-1,{waiter:true});spot('till',over+.85,D-2.7,0,1,{clerk:waiter,cafe:true})
  spot('stand',over-1.0,D-2.85,.2,1)
  const taken=[]
  for(let u=a0+1.15;u<a1-.95;u+=2.25)for(let d=front+1.35;d<D-(u<over+3?3.7:1.05);d+=2.2){
   if(abs(u-door.a)<1.45&&d<front+2.4)continue
   put('cafetable',u,d,0);taken.push([u,d])
   for(const s of [-1,1]){put('cafechair',u+s*.86,d,s>0?-1:1);const [x,z]=world(u+s*.64,d);seats.push({x,z,y:c.y,h:.48,yaw:yawOf(-s,0),table:[...world(u,d)],site:site.id})}
  }
  step(m=>{for(const [u,d] of taken)pendant(m,u,d,1.85);for(let k=0;k<3;k++)pendant(m,over-1.1+k*1.1,D-1.75,1.95)
   text(m,F,'KAFA · ČAJ · SOKOVI',a1-2.45,1.95,D-.024,.13,'render_smooth_white');text(m,F,'Kafa 1,50 KM',a1-2.45,1.62,D-.02,.09,'render_smooth_white');text(m,F,'Čaj 1,00 KM',a1-2.45,1.42,D-.02,.09,'render_smooth_white');text(m,F,'Sok 2,50 KM',a1-2.45,1.22,D-.02,.09,'render_smooth_white')})
  // Spread the fixture budget across the room, underneath actual shades.
  for(let i=0,n=min(4,taken.length);i<n;i++){
   const [u,d]=taken[floor((i+.5)*taken.length/n)]
   lamp(u,d,0xffd9a6,1.5,5,1.81)
  }
  lamp(over,D-1.75,0xffd9a6,1.9,5,1.91)
  put('door',a1-.6,D-.02,0,{args:['WC','wood_walnut']});put('coats',a1-.02,min(D-1.6,front+3.4),-1);put('plant',a1-.4,front+.55,2);flush()
 }else if(kind==='health'){
  const hall=min(4.6,D*.5),mid=.2,B=D
  shell(a0,a1,front,hall,WARD,'terrazzo',{sides:'LRS',holes:{S:[doorHole]},tint:[134,138,130]});entrance('pvc_white')
  shell(a0,mid,hall,B,{...WARD,wall:'tile_white',tint:ONE},'terrazzo',{sides:'LB',tint:[134,138,130]});shell(mid,a1,hall,B,WARD,'terrazzo',{sides:'RB',tint:[134,138,130]})
  const L=(a0+mid)/2-.6,R=(mid+a1)/2+.9
  between([a1,hall],[a0,hall],WARD,{...WARD,wall:'tile_white',tint:ONE},[[a1-R-.5,a1-R+.5,0,2.1],[a1-L-.5,a1-L+.5,0,2.1]]);between([mid,hall],[mid,B],{...WARD,wall:'tile_white',tint:ONE},WARD)
  put('reception',a0+1.25,2.15,1);spot('clerk',a0+.62,2.15,1,0);put('cabinet',a0+.6,hall-.08,0)
  put('dispenser',a1-.05,hall-.95,-1);put('clock',mid+.35,hall-.06,0,{y:2.35,free:true});put('waiting',a1-.05,1.65,-1,{args:[4]});put('waiting',mid+.35,hall-.08,0,{args:[4]});put('plant',a1-.35,hall-.12,0)
  put('poster',a0+.75+1.2,hall-.07,0,{free:true,args:['PERITE RUKE',[70,110,132]]});put('poster',a1-.7,hall-.07,0,{free:true,args:['CIJEPLJENJE',[70,120,84]]})
  windows([-3.4,3.4].map(k=>[door.a+k*1.25,1]).filter(([a])=>a>a0+1.2&&a<a1-1.2))
  // surgery on the right, the ward where one wakes on the left
  put('couch',a1-.06,hall+1.6,-1);put('glasscase',a1-1.1,B-.02,0);put('sink',a1-.02,B-.75,-1);put('scales',mid+.45,B-.05,0);put('desk',mid+1.75,B-.05,0);put('poster',a1-2,B-.02,0,{free:true,args:['SRCE',[132,60,60]]})
  put('couch',a0+.06,B-1.2,1);put('couch',a0+.06,B-3.1,1);put('glasscase',mid-.65,B-.02,0);put('sink',L-.1,B-.02,0);put('bin',L+.55,B-.05,0);put('window',(a0+mid)/2-1.9,B-.02,0,{free:true})
  // rails where the wall is free, a board by the entrance, lines on the floor that lead the way
  {const u=a0+3.3,v=L-.65;if(v-u>.9)put('handrail',(u+v)/2,hall-.055,0,{free:true,args:[(v-u)/2]});const e=R+.65,g=a1-.75;if(g-e>.9)put('handrail',(e+g)/2,hall-.055,0,{free:true,args:[(g-e)/2]})}
  put('pinboard',a1-.012,hall-2.05,-1,{free:true,args:[.5,'OBAVIJESTI']})
  step(m=>{for(const [to,mid,t,o] of [[L,'plastic_red',[134,48,44],-.12],[R,'plastic_green',[62,112,84],.12]]){const s=door.a+o,e=hall-.9,lo=min(s,to)-.04,hi=max(s,to)+.04;box(m,F,s-.04,s+.04,0,.004,front+1,e,mid,t);box(m,F,lo,hi,0,.004,e-.04,e+.04,mid,t);box(m,F,to-.04,to+.04,0,.004,e,hall-.06,mid,t)}})
  spot('wake',a0+1.55,B-1.95,.4,-1);spot('look',L,hall+.7,0,1)
  const gridLights=fittings(rowOf(a0+1.6,a1-.8,2.6),[hall*.5])
  step(m=>{gridLights.draw(m);for(const [a,d] of [[L,(hall+B)/2],[R,(hall+B)/2]])panel(m,a,d,.6,.3)
   text(m,F,'PRIJEM PACIJENATA',L-1.95,2.28,hall-.07,.12,'plain_dark',[60,96,82]);text(m,F,'AMBULANTA 1',R,2.2,hall-.07,.12,'plain_dark',[60,96,82]);text(m,F,'HITNA POMOĆ',L,2.2,hall-.07,.12,'plastic_red')
   // curtain rail between the beds
   box(m,F,a0+.1,a0+2.1,2.05,2.08,B-2.17,B-2.14,'metal_aluminium');for(let k=0;k<9;k++)soft(m,F,a0+.15+k*.07,a0+.23+k*.07,.35,2.05,B-2.19+.03*(k%2),B-2.13+.03*(k%2),.025,'fabric_linen',[112,136,132])})
  for(const a of [a0+2,a1-2])gridLights.light(a,hall*.5,0xf4f8ff,1.7);for(const a of [L,R])lamp(a,(hall+B)/2,0xf4f8ff,1.8);flush()
 }else if(kind==='council'){
  // Town hall: a hall with two counters and a row of chairs, the registry and a meeting room behind.
  const hall=5,mid=1,B=D,L=-1.45,R=2.4,LOOK={wall:'render_smooth_white',tint:[132,128,118],skirt:'wood_walnut'}
  shell(a0,a1,front,hall,LOOK,'stone_granite_grey',{sides:'LRS',holes:{S:[doorHole]}});entrance('metal_aluminium')
  shell(a0,mid,hall,B,LOOK,'parquet',{sides:'LB'});shell(mid,a1,hall,B,LOOK,'parquet',{sides:'RB'})
  between([a1,hall],[a0,hall],LOOK,LOOK,[[a1-R-.5,a1-R+.5,0,2.05],[a1-L-.5,a1-L+.5,0,2.05]]);between([mid,hall],[mid,B],LOOK,LOOK)
  put('teller',a1-1.25,2.6,-1);spot('clerk',a1-.62,2.6,-1,0)
  put('waiting',a0+.05,2.2,1,{args:[4]});put('waiting',.48,hall-.08,0,{args:[2]});put('plant',a0+.4,hall-.45,0)
  put('poster',a0+.012,3.85,1,{free:true,args:['OGLASI',[70,96,140]]});put('poster',.48,hall-.07,0,{free:true,args:['RADNO VRIJEME',[70,96,140]]})
  put('desk',-2.6,B-.05,0);put('desk',-.4,B-.05,0);put('cabinet',a0+.03,hall+1.2,1);put('window',-1.5,B-.02,0,{free:true})
  put('meeting',3.95,B-.2,0);put('shelf',mid+.62,B-.03,0);put('map',a1-.02,6.4,-1,{free:true})
  const gridLights=fittings(rowOf(a0+1.4,a1-.8,2.4),[1.5,3.6])
  step(m=>{gridLights.draw(m);panel(m,(a0+mid)/2,(hall+B)/2);panel(m,(mid+a1)/2,(hall+B)/2)
   text(m,F,'GRAD ŽIVINICE',.48,2.1,hall-.07,.13,'metal_brass');text(m,F,'MATIČNI URED',L,2.13,hall-.07,.1,'plain_dark');text(m,F,'SALA ZA SASTANKE',R+.05,2.13,hall-.07,.1,'plain_dark')
   // a runner from the door to the counters
   box(m,F,-.8,.8,0,.01,front+1,hall-.9,'fabric_linen',[84,46,44])})
  for(const a of [a0+2.2,a1-2.4])gridLights.light(a,hall*.5,0xfff4e2,1.8);lamp((a0+mid)/2,(hall+B)/2,0xfff4e2,1.5);lamp((mid+a1)/2,(hall+B)/2,0xfff4e2,1.5);spot('look',L,hall-.9,0,1);flush()
 }else if(kind==='school'){
  const hall=3.5,mid=site.split??(a0+a1)/2-.6,B=D
  shell(a0,a1,front,hall,SCHOOL,'terrazzo',{sides:'LRS',holes:{S:[doorHole]}});entrance('plastic_white')
  shell(a0,mid,hall,B,SCHOOL,'parquet',{sides:'LB'});shell(mid,a1,hall,B,{wall:'render_smooth_white',skirt:'wood_oak'},'parquet',{sides:'RB'})
  const dl=mid-1,dr=mid+1.1
  between([a1,hall],[a0,hall],SCHOOL,SCHOOL,[[a1-dr-.48,a1-dr+.48,0,2.1],[a1-dl-.48,a1-dl+.48,0,2.1]]);between([mid,hall],[mid,B],SCHOOL,{wall:'render_smooth_white',skirt:'wood_oak'})
  // classroom: board on the wall to the low side, rows of desks towards it
  const cd=(hall+B)/2;put('board',a0+.02,cd,1);put('teacher',a0+2.35,cd+1.1,1,{});put('map',a0+1.6,B-.02,0,{free:true})
  for(let u=a0+4.15;u<mid-1.65;u+=1.42)for(const d of [cd-1.45,cd+.35,cd+2.1])if(d+.62<B-.05&&d-.62>hall+.3)put('pupil',u,d,-1)
  put('shelf',mid-.75,B-.03,0);put('window',a0+4.2,B-.02,0,{free:true,args:[1.3]})
  // office of the staff
  put('desk',mid+1.4,B-.05,0);put('desk',a1-.05,hall+1.6,-1);put('cabinet',a1-.6,B-.03,0);put('cabinet',a1-1.5,B-.03,0);put('plant',a1-.4,hall+.4,-1);put('window',(mid+a1)/2+.6,B-.02,0,{free:true})
  if(a1-mid>6&&B-hall>5.5)put('meeting',mid+4.2,B-2,0);put('pinboard',mid+.07,cd+.4,1,{free:true,args:[.9,'RASPORED SATI']});put('clock',mid+3.1,B-.012,0,{y:2.35,free:true})
  put('pinboard',mid-.07,cd-.2,-1,{free:true,args:[1.2]});put('clock',a0+.012,cd+2.45,1,{y:2.4,free:true});put('bin',a0+.5,hall+.5,1)
  put('pinboard',a0+.012,1.8,1,{free:true,args:[1.1,'NAŠA ŠKOLA']});put('clock',(dl+dr)/2,hall-.065,0,{y:2.3,free:true})
  // corridor: coat hooks between the doors, a glass case with cups, benches
  for(let u=dl-1.65;u>a0+1.05;u-=2.25)put('hooks',u,hall-.07,0);if(a1-dr>3.2)put('lockers',dr+1.75,hall-.07,0);if(a1-dr>5)put('glasscase',dr+3.5,hall-.07,0)
  put('gymbench',a0+.04,1.8,1);put('radiator',door.a+3.4<a1-1?door.a+3.4:door.a-3.4,front+.01,2);put('poster',a1-.012,1.7,-1,{free:true,args:['ZDRAVA HRANA',[80,120,60]]})
  const w=[];for(let u=a0+1.3;u<a1-1;u+=2.4)if(abs(u-door.a)>door.w/2+1.05)w.push([u,.9]);windows(w)
  const corridor=rowOf(a0+1.5,a1-.8,3),classroom=fittings(rowOf(a0+2,mid-1,2.6),[cd-1.3,cd+1.3])
  step(m=>{for(const a of corridor)panel(m,a,hall*.5);classroom.draw(m);panel(m,(mid+a1)/2,cd)
   text(m,F,'UČIONICA 1',dl,2.24,hall-.07,.12,'plain_dark');text(m,F,'ZBORNICA',dr,2.24,hall-.07,.12,'plain_dark')})
  for(let i=0;i<corridor.length;i+=2)lamp(corridor[i],hall*.5,0xfff6e6,1.6)
  classroom.light((a0+mid)/2-1.5,cd-1.3,0xfff6e6,1.9,7);classroom.light((a0+mid)/2+2,cd+1.3,0xfff6e6,1.7,7);lamp((mid+a1)/2,cd,0xfff6e6,1.5)
  spot('look',mid-1.1,cd,-1,0);flush()
 }else if(kind==='home'){
  // Hall in the middle, living room and bedroom on one side, kitchen and bath on the other.
  const W=[[128,124,112],[118,128,116],[132,120,108],[116,124,132]],t=W[floor(r()*4)],P={wall:'render_smooth_white',tint:t,skirt:'wood_oak'},f=r()<.5?-1:1
  const h0=door.a-.95,h1=door.a+.95,B=D,cutL=min(B-3,4.9),cutK=min(B-2.4,4.6),wood=r()<.5?'parquet':'parquet_herringbone'
  const room=(lo,hi,d0,d1,look,fl,s,more={})=>shell(lo,hi,d0,d1,look,fl,{sides:s,...more})
  room(h0,h1,front,B,{wall:'render_smooth_white',skirt:'wood_oak'},'tile_beige','BS',{holes:{S:[doorHole]}});entrance('wood_oak_dark')
  // the side of the living room is the wider one
  const wide=h0-a0>a1-h1?-1:1,lo=wide<0?a0:h1,hi=wide<0?h0:a1,LO=wide<0?h1:a0,HI=wide<0?a1:h0,out=wide<0?'L':'R',Out=wide<0?'R':'L',at=k=>wide<0?lo+k:hi-k,At=k=>wide<0?HI-k:LO+k,q=wide<0?1:-1
  room(lo,hi,front,cutL,P,wood,out+'S');room(lo,hi,cutL,B,{...P,tint:W[(floor(r()*3)+1)%4]},wood,out+'B');between([hi,cutL],[lo,cutL],P,P)
  room(LO,HI,front,cutK,{wall:'render_smooth_white',skirt:'tile_grey'},'tile_beige',Out+'S');room(LO,HI,cutK,B,TILES,'tile_grey',Out+'B');between([HI,cutK],[LO,cutK],{wall:'render_smooth_white',skirt:'tile_grey'},TILES)
  const inner=wide<0?h0:h1,Inner=wide<0?h1:h0,g=[[2.2-front-.45,2.2-front+.45,0,2.05],[cutL+.75-front-.42,cutL+.75-front+.42,0,2.05]],G=[[2.2-front-.45,2.2-front+.45,0,2.05],[cutK+.75-front-.4,cutK+.75-front+.4,0,2.05]]
  // seen from the left of the way: towards the back that is the low side
  const hallLook={wall:'render_smooth_white',skirt:'wood_oak'};between([inner,front],[inner,B],wide<0?P:hallLook,wide<0?hallLook:P,g,wide<0?1:-1,'wood_painted_white');between([Inner,front],[Inner,B],wide<0?hallLook:{wall:'render_smooth_white',skirt:'tile_grey'},wide<0?{wall:'render_smooth_white',skirt:'tile_grey'}:hallLook,G,wide<0?-1:1,'wood_painted_white')
  const lw=hi-lo,cx=(lo+hi)/2,kw=HI-LO,kx=(LO+HI)/2
  put('sofa',at(.04),(front+cutL)/2+.1,q);put('television',inner-q*-0+(wide<0?-.08:.08),(front+cutL)/2+1.25<cutL-.8?(front+cutL)/2+1.25:(front+cutL)/2+.6,-q);put('table',at(1.55),(front+cutL)/2+.1,q)
  if(lw>3.4){put('armchair',at(1.6),cutL-.1,0)}put('plant',at(.4),front+.5,2);put('curtain',cx,front,2,{free:true,args:[min(.9,lw/2-.6)]});put('canvas',at(.02),(front+cutL)/2+.1,q,{free:true})
  if(lw>4.3)put('sideboard',at(3),cutL-.08,0);put('picture',at(lw>4.3?3:2.6),cutL-.07,0,{free:true});put('picture',inner+q*.07,3.75,q,{free:true});put('picture',Inner-q*.07,3.55,-q,{free:true});put('canvas',at(1.15),B-.015,0,{free:true})
  put('bed',at(1.15),B-.04,0);put('night',at(2.35),B-.04,0);if(B-cutL>3.6&&lw>3.6)put('wardrobe',at(.03),cutL+.85,q)
  put('kitchen',kx-.2*q*-1,cutK-.1,0);put('stove',At(.02),front+1.1+.35,-q);if(kw>2.7)put('dining',kx+(wide<0?.35:-.35),2.3,0);put('curtain',kx,front,2,{free:true,args:[min(.6,kw/2-.6),1.05,2.15,[136,132,122]]})
  put('bath',At(1.25),B-.04,0);put('coats',door.a+.0,B-.02,0);put('picture',door.a,B-.018,0,{free:true})
  step(m=>{
   const c1=[[120,52,44],[60,74,104],[128,110,80],[70,92,72]][floor(r()*4)],d=(front+cutL)/2+.1,A=at(1.75);box(m,F,A-1,A+1,0,.012,d-1.35,d+1.35,'fabric_linen',c1);box(m,F,A-.86,A+.86,.012,.015,d-1.21,d+1.21,'fabric_linen',c1.map(v=>min(190,v*1.35|0)));box(m,F,A-.7,A+.7,.015,.017,d-1.05,d+1.05,'fabric_linen',c1);box(m,F,door.a-.35,door.a+.35,0,.01,1.4,min(B-1,5),'fabric_linen',c1.map(v=>v*.9|0))
   for(const [a,e] of [[cx,d],[cx,(cutL+B)/2],[kx,2.3],[door.a,2.6]]){
    tube(m,F,a,H-.4,H,e,.006,'plastic_black',ONE,130,.006,6)
    tube(m,F,a,H-.62,H-.4,e,.2,'fabric_linen',[138,130,110],220,.09,20)
    tube(m,F,a,H-.634,H-.615,e,.16,'light_warm',ONE,230,.16,12)
   }
   box(m,F,kx-.3,kx+.3,H-.06,H-.004,(cutK+B)/2-.1,(cutK+B)/2+.1,{side:'plastic_white',under:'light_warm'})
  })
  lamp(cx,(front+cutL)/2+.1,0xffe2b8,1.5,5.4,H-.66);lamp(cx,(cutL+B)/2,0xffe2b8,1.1,5,H-.66);lamp(kx,2.3,0xffe8c8,1.4,5,H-.66);lamp(kx,(cutK+B)/2,0xfff4e4,1.1,4);lamp(door.a,2.6,0xffe2b8,1,4,H-.66);spot('look',door.a,2.2,wide<0?-1:1,.3);flush()
 }
 const vols=[block(c,a0-.03,a1+.03,-.12,H+.04,front-.005,D+.02),block(c,door.a-door.w/2-.04,door.a+door.w/2+.04,.005,door.h+.05,-.3,front+.05)]
 for(const v of site.cuts||[])vols.push(block(c,...v))
 if(site.glaze)vols.push(block(c,a0-.03,a1+.03,.03,min(H-.12,2.62),-.12,front+.05))
 // Free for somebody of RADIUS, a frame of its own for speed.
 const inRoom=(a,d,by=RADIUS)=>a>a0+by&&a<a1-by&&d>front+by*.6&&d<D-by,inDoor=(a,d)=>abs(a-door.a)<door.w/2-.16&&d>-(site.porch||1.1)&&d<front+by0
 const by0=.7
 const local=(X,Z)=>{const x=X-c.x,z=Z-c.z;return [x*c.nz-z*c.nx,x*c.nx+z*c.nz]}
 const free=(a,d,by=RADIUS)=>{if(inDoor(a,d))return true;if(!inRoom(a,d,by))return false;for(const s of solids)if(a>s[0]-by*.8&&a<s[1]+by*.8&&d>s[2]-by*.8&&d<s[3]+by*.8)return false;return true}
 return {site,kind,c,F,front,box:[a0,a1,front,D,H],door,vols,tasks,solids,spots,seats,lights,panes,world,local,free,within:(a,d)=>a>a0&&a<a1&&d>0&&d<D||inDoor(a,d)}
}
