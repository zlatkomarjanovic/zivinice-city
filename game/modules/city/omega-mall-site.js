// Ground, planting, lamps and café furniture around TC Omega.
import {inside} from './school-kit.js'
import {addFixture,addPost} from './fixture-lights.js'
import {frame,BASE,LEVEL,paving,asphalt,lawns,bays,trees,conifers,bushes,local} from './omega-mall-data.js'
const {hypot,ceil,max,PI,cos,sin,abs}=Math
const lamps=[[-24.2,-33.6],[33.9,-47.2],[27.6,-48.2],[18.9,-48.4],[2.2,-47.2],[-6.2,-26.4],[-6.4,-1.6]].filter(([s])=>s> -12)
// The baked town has three things here that the general clearing leaves alone: the awning of the old
// shell (it is made of the ground material sand) and the path and square under the new paving.
export function tidy({chunks=[],mats={},ground}){
 const keys=new Map(['sand','path','plaza','park'].map(k=>[mats[k],k]).filter(([m])=>m));let count=0
 for(const [mesh,sphere] of chunks){
  const key=keys.get(mesh.material);if(!key||hypot(sphere.center.x-108,sphere.center.z+500)>sphere.radius+50)continue
  const pos=mesh.geometry.attributes.position,a=pos.array,index=mesh.geometry.index?.array,n=(index?index.length:a.length/3)/3;let changed=false
  for(let i=0;i<n;i++){
   const v=[0,1,2].map(k=>index?index[i*3+k]:i*3+k),mid=k=>(a[v[0]*3+k]+a[v[1]*3+k]+a[v[2]*3+k])/3,x=mid(0),z=mid(2),[s,t]=local(x,z)
   if(s< -6||s>58||t< -48||t>16)continue
   if(key==='sand'?!(s> -2&&s<43.5&&t> -41.5&&t<2&&mid(1)>ground(x,z)+1.8):!paving.some(p=>inside(p,s,t))&&!inside(asphalt,s,t))continue
   if(index){index[i*3+1]=index[i*3+2]=index[i*3]}else{a.copyWithin(v[1]*3,v[0]*3,v[0]*3+3);a.copyWithin(v[2]*3,v[0]*3,v[0]*3+3)}
   changed=true;count++
  }
  if(changed){if(index)mesh.geometry.index.needsUpdate=true;else pos.needsUpdate=true}
 }
 return count
}
export function surround(city,K,{far}){
 const {kit,scene}=city,{poly,box,bar,tube,ball,pave,fine,g,at}=K
 const on=(s,t,h=0)=>g(s,t)+h
 for(const p of paving)pave('slab',p,LEVEL.paving,{step:2.5,skirt:'kerb'})
 pave('asphalt',asphalt,LEVEL.asphalt,{step:2.5,skirt:'kerb'})
 for(const p of lawns)pave('lawn',p,LEVEL.lawn,{step:2.5})
 // Kerbs: raised round the lawns, flush where paving meets asphalt.
 const rim=(line,h,w=.14)=>{for(let i=0;i<line.length-1;i++){
  const [a,b]=line[i],[c,d]=line[i+1],n=max(1,ceil(hypot(c-a,d-b)/2.5))
  for(let k=0;k<n;k++){const p=[a+(c-a)*k/n,b+(d-b)*k/n],q=[a+(c-a)*(k+1)/n,b+(d-b)*(k+1)/n];bar('kerb',[p[0],on(...p,h-.2),p[1]],[q[0],on(...q,h-.2),q[1]],w,.4,k===0||k===n-1)}
 }}
 for(const p of lawns)rim([...p,p[0]],.24)
 rim([[3.2,-45],[20.2,-45],[21.2,-53.8],[25.2,-53.8],[26.5,-45],[46,-45],[55.3,-42.6]],.2)
 rim([[-4.3,-21],[0,-21]],.17);rim([[44,-14.25],[44,1.2],[50,7.6]],.2);rim([[-12.4,13.6],[30,14.6],[36,13.4],[50,13]],.22);rim([[41.5,-14.2],[44,-14.2]],.17)
 // Bay lines, worn.
 const line=(p,q,w=.1)=>{const l=hypot(q[0]-p[0],q[1]-p[1]),x=-(q[1]-p[1])/l*w/2,z=(q[0]-p[0])/l*w/2,n=ceil(l/.8)
  for(let k=0;k<n;k++){const m=[p[0]+(q[0]-p[0])*k/n,p[1]+(q[1]-p[1])*k/n],r=[p[0]+(q[0]-p[0])*(k+1)/n,p[1]+(q[1]-p[1])*(k+1)/n];poly('line',[[m[0]-x,m[1]-z],[m[0]+x,m[1]+z],[r[0]+x,r[1]+z],[r[0]-x,r[1]-z]].map(([s,t])=>[s,on(s,t,LEVEL.asphalt+.014),t]),[0,1,0])}}
 for(const t of [2.75,5.55,8.35,11.15]){line([0,t],[5,t]);line([5,t-.35],[5,t+.35])}
 for(let i=0;i<=7;i++){const s=16.4+2.55*i;line([s,.6],[s,5.5])}
 // Yellow round planters with a small thuja each, guarding the bays at the west end.
 const pots=conifers.map(([s,t],i)=>({s,t,y:on(s,t,t>11.4?LEVEL.asphalt:LEVEL.asphalt)}))
 for(const {s,t,y} of pots){
  const rings=[[.23,0],[.31,.12],[.36,.3],[.36,.5],[.32,.55]],n=24
  for(let k=0;k<rings.length-1;k++)for(let i=0;i<n;i++){
   const p=(r,h,j)=>[s+r*cos(2*PI*j/n),y+h,t+r*sin(2*PI*j/n)],[r,h]=rings[k],[R,H]=rings[k+1],m=2*PI*(i+.5)/n
   poly('pot',[p(r,h,i),p(r,h,i+1),p(R,H,i+1),p(R,H,i)],[cos(m),k===3?.6:0,sin(m)])
  }
  poly('soil',K.ring(s,t,.31,n).map(([a,b])=>[a,y+.5,b]),[0,1,0])
 }
 // White globes on brown poles, 3.2 m high as in the film.
 for(const [s,t] of lamps){
  const y=on(s,t,.05);tube('pole',[[s,y,t],[s,y+3,t]],.055,8,false);tube('pole',[[s,y,t],[s,y+.25,t]],.1,8);tube('pole',[[s,y+2.95,t],[s,y+3.05,t]],.11,8);ball('globe',s,y+3.28,t,.24,{n:20,m:14})
  const [x,z]=at(s,t);addFixture(scene,{x,y:BASE+y+3.1,z},0xffe6bd,11,5);addPost(scene,{x,y:BASE+y+3.28,z})
 }
 // Concrete benches with dark slats beside the front walk.
 for(const [s,t] of [[10.5,-45.9],[15,-45.9],[30.5,-45.9],[37,-45.9],[-5.6,-24.4]]){
  const y=on(s,t,LEVEL.paving-.05)
  for(const k of [-1,1])box('slab',s+k*.72-.09,y-.1,t-.23,s+k*.72+.09,y+.4,t+.23,'b')
  fine(()=>{for(let i=0;i<4;i++)box('slat',s-.9,y+.4,t-.21+i*.11,s+.9,y+.44,t-.13+i*.11,'b')});box('slat',s-.88,y+.36,t-.2,s+.88,y+.4,t+.2)
 }
 // Two tall flags at the east end of the front (front photograph).
 for(const [s,key] of [[31.2,'flag'],[35.4,'flag']]){
  const t=-46.4,y=on(s,t);tube('steel',[[s,y,t],[s,y+7.2,t]],.045,8,false);box('steel',s-.95,y+7.08,t-.02,s,y+7.12,t+.02)
  for(const k of [-1,1])poly(key,[[s-.92,y+3.4,t+.004*k],[s-.05,y+3.4,t+.004*k],[s-.05,y+7.08,t+.004*k],[s-.92,y+7.08,t+.004*k]],[0,0,k])
 }
 // Tapered stone planters with clipped balls close off the café, as in the film.
 for(const t of [-41.3,-40.1,-38.9,-37.7,-36.5,-35.3]){
  const s=1.4,y=on(s,t,LEVEL.paving),n=12
  for(let i=0;i<n;i++){const p=(r,h,j)=>[s+r*cos(2*PI*j/n),y+h,t+r*sin(2*PI*j/n)],m=2*PI*(i+.5)/n;poly('stone',[p(.13,0,i),p(.13,0,i+1),p(.2,.72,i+1),p(.2,.72,i)],[cos(m),0,sin(m)])}
  ball('clipped',s,y+.8,t,.23,{n:12,m:6,sy:.8})
 }
 if(!kit)return 0
 const has=n=>kit.has(n),size=new Map(),tall=n=>{if(!size.has(n)){const b=new city.T.Box3().setFromObject(kit.get(n));size.set(n,max(.1,b.max.y))}return size.get(n)}
 const sets=new Map(),put=(name,s,t,h,turn=0,scale=1)=>{if(!has(name))return false;const [x,z]=at(s,t);if(!sets.has(name))sets.set(name,[]);sets.get(name).push([x,BASE+h,z,turn+Math.atan2(frame.s,frame.c),scale]);return true}
 trees.forEach(([kind,s,t,h],i)=>put('tree_'+kind,s,t,on(s,t),i*2.4,h/(has('tree_'+kind)?tall('tree_'+kind):1)))
 pots.forEach(({s,t,y},i)=>put('tree_thuja_a',s,t,y+.48,i*1.9,(.95+.35*abs(sin(i*2.3)))/(has('tree_thuja_a')?tall('tree_thuja_a'):1)))
 for(const [i,[kind,s,t,r]] of bushes.entries()){
  if(kind==='ball')put('tree_juniper_a',s,t,on(s,t),i*1.7,r)
  // Clipped red bushes: the crown of the kit's red plum, its trunk below the lawn.
  else if(!put('tree_redplum_a',s,t,on(s,t,-.62),i*2.1,r*.52))ball('redbush',s,on(s,t,r*.8),t,r,{n:16,m:10,sy:.85})
 }
 // Café on the north-west corner: tables below the two cream parasols.
 for(const [i,[s,t]] of [[4,-39],[6.3,-39],[4,-36.9],[6.3,-36.9],[6.4,-34.6],[4,-32.6],[6.3,-32.6],[4,-30.4],[6.3,-30.4]].entries()){
  const y=on(s,t,LEVEL.paving);put('cafe_table_square',s,t,y,i*.1)
  for(const k of [0,1,2,3]){const a=k*PI/2+.12*sin(i*3+k);put('cafe_chair_rattan',s+sin(a)*.7,t+cos(a)*.7,y,a+PI)}
 }
 put('prop_bin',1.3,-43.2,on(1.3,-43.2,LEVEL.paving));put('prop_adboard',19.4,-46.6,on(19.4,-46.6))
 // The film from the lot shows the grey back of this sign.
 // It stands on private ground beside no mapped street, so it keeps its measured place.
 put('prop_sign_noentry',-5.2,9.4,on(-5.2,9.4,.1),PI,.86)
 for(const [name,rows] of sets){
  const tree=name.startsWith('tree_'),chair=/^cafe/.test(name)
  try{far.add(kit.field(name,rows,{cell:60,near:tree?[55,140]:[22,50],far:tree?(name==='tree_thuja_a'?220:520):chair?110:160,castShadow:!chair,placed:true}).group)}catch(e){console.error('[omega-mall]',name,e)}
 }
 return sets.size
}
export const lampSpots=lamps
