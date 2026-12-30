// Small things that a car runs into: what they are, what they weigh, how they give way.
// Only a building of brick, plaster or stone goes to collapse.js. Everything here breaks into
// what it is made of: a pole lies down, a bin rolls, a fence loses its panels, a hedge its leaves.
//
//   GOODS          the parts of the kit by name: class, mass, box, joules that tear it off
//   goodOf(name)   the entry for a placement of the town, null for what is no obstacle
//   judge(facts)   class of a polygon of the collision map, by size, height and material
//   give(k,M,v)    {holds,absorb,keep}: what the car loses, by mass and by the joint
//   solid(o)       a rigid box that flies, rolls and comes to rest
//   crashProps()   puts it into the town, used by impacts.js
// Masses and breaking energies are estimates from tables of street furniture, not measurements.
import {block} from './engine/tile-cut.js'
const {min,max,abs,hypot,sin,cos,sqrt,PI}=Math
const clamp=(v,a,b)=>min(b,max(a,v))
// what: how it gives way.
//   tumble  torn off and thrown as one piece      panel  a field of a fence, the next ones lean
//   crush   flattened, soft                       house  masonry, see collapse.js
//   hold    stays, the car takes the damage       open   nothing stands there
export const CLASS={
 bollard:{what:'tumble',mat:'metal',kg:28,joule:9e3,bits:['bar',2]},
 bollard_concrete:{what:'tumble',mat:'concrete',kg:120,joule:2.4e4,bits:['stone',9]},
 bin:{what:'tumble',mat:'metal',kg:24,joule:600,bits:['shard',7]},
 plasticbin:{what:'tumble',mat:'plastic',kg:16,joule:60,bits:['shard',5]},
 container:{what:'tumble',mat:'plastic',kg:95,joule:900,bits:['shard',10]},
 bench:{what:'tumble',mat:'wood',kg:58,joule:4e3,bits:['plank',7]},
 rack:{what:'tumble',mat:'metal',kg:30,joule:3500,bits:['bar',3]},
 table:{what:'tumble',mat:'wood',kg:22,joule:80,bits:['plank',3]},
 chair:{what:'tumble',mat:'metal',kg:5,joule:10,bits:['bar',0]},
 parasol:{what:'tumble',mat:'fabric',kg:38,joule:150,bits:['bar',2]},
 planter:{what:'tumble',mat:'concrete',kg:140,joule:900,bits:['stone',8,'leaf',8]},
 pot:{what:'tumble',mat:'clay',kg:26,joule:120,bits:['tile',7,'leaf',7]},
 cabinet:{what:'tumble',mat:'metal',kg:130,joule:1.8e4,bits:['bar',2,'shard',6],spark:true},
 board:{what:'tumble',mat:'metal',kg:110,joule:7e3,bits:['glass',14,'bar',2]},
 barrier:{what:'tumble',mat:'metal',kg:34,joule:250,bits:['bar',3]},
 pump:{what:'tumble',mat:'metal',kg:310,joule:1.6e4,bits:['shard',10,'glass',8],spark:true,station:true},
 stand:{what:'tumble',mat:'wood',kg:60,joule:500,bits:['plank',9]},
 crate:{what:'tumble',mat:'wood',kg:45,joule:400,bits:['plank',8]},
 // Goods on a pallet in the yard of a shop.
 pallet:{what:'tumble',mat:'wood',kg:480,joule:900,bits:['plank',10,'shard',14]},
 firewood:{what:'tumble',mat:'wood',kg:240,joule:900,bits:['plank',14]},
 shelter:{what:'tumble',mat:'glass',kg:420,joule:4.5e4,bits:['glass',40,'bar',8]},
 post_metal:{what:'tumble',mat:'metal',kg:42,joule:9e3,bits:['bar',2],rod:true},
 post_wood:{what:'tumble',mat:'wood',kg:38,joule:6e3,bits:['plank',5],rod:true},
 fence_metal:{what:'panel',mat:'metal',kg:46,joule:5500,bits:['bar',7]},
 fence_mesh:{what:'panel',mat:'metal',kg:17,joule:2600,bits:['bar',2]},
 fence_wood:{what:'panel',mat:'wood',kg:34,joule:2200,bits:['plank',13]},
 fence_stone:{what:'panel',mat:'concrete',kg:620,joule:3.4e4,bits:['stone',26]},
 gate:{what:'panel',mat:'metal',kg:70,joule:5e3,bits:['bar',5]},
 guardrail:{what:'panel',mat:'metal',kg:75,joule:1.3e5,bits:['bar',3]},
 pillar_garden:{what:'tumble',mat:'concrete',kg:230,joule:1.6e4,bits:['stone',14]},
 shrub:{what:'crush',mat:'leaf',kg:14,joule:350,bits:['leaf',26]},
 hedge:{what:'crush',mat:'leaf',kg:40,joule:2600,bits:['leaf',42]},
 tree_thin:{what:'tumble',mat:'wood',kg:90,joule:1.5e4,bits:['leaf',30,'plank',2],rod:true},
 tree:{what:'hold',mat:'wood',bits:['leaf',14]},
 shed:{what:'hold',mat:'metal',bits:['bar',4,'shard',4]},
 mass:{what:'hold',mat:'concrete',bits:['stone',5]},
 column:{what:'hold',mat:'concrete',bits:['stone',5]},
 house:{what:'house',mat:'masonry',bits:[]},
 none:{what:'open',mat:'',kg:0,joule:0,bits:[]}
}
// Boxes are those of the kit files: x0,y0,z0,x1,y1,z1 around the foot.
export const GOODS=[
 [/fence_blockwall/,'fence_stone',[0,0,-.18,2.5,1.76,.18]],
 [/fence_chainlink/,'fence_mesh',[0,0,-.03,2.5,1.6,.03]],
 [/fence_(metal|wrought)/,'fence_metal',[0,0,-.08,2.5,1.5,.08]],
 [/fence_(planks|timber)/,'fence_wood',[0,0,-.08,2.5,1.5,.06]],
 [/gate_pillar/,'pillar_garden',[-.25,0,-.25,.25,2.14,.25]],
 [/gate_sliding/,'gate',[0,0,-.03,4.6,1.62,.03]],[/gate_wicket/,'gate',[0,.27,-.03,1,1.41,.04]],[/gate_swing/,'gate',[-1.8,.27,-.03,1.8,1.49,.03]],
 [/yard_barrel/,'plasticbin',[-.29,0,-.29,.29,.9,.29]],[/yard_bin/,'plasticbin',[-.25,0,-.35,.25,.97,.29]],
 [/yard_clothesline/,'post_metal',[-2.03,0,-.4,2.03,2.1,.4]],[/yard_firewood/,'firewood',[-.95,0,-.35,.95,1.45,.35]],
 [/yard_pot/,'pot',[-.29,0,-.31,.29,.73,.27]],[/yard_table_set/,'table',[-.99,0,-.99,.99,.92,.99]],
 [/yard_pergola/,'stand',[-1.7,0,-1.7,1.7,2.66,1.7]],[/yard_shed/,'crate',[-1.55,0,-1.35,1.55,2.5,1.4],{kg:380,joule:1.6e4,bits:['plank',26,'bar',4]}],
 [/cafe_chair/,'chair',[-.25,0,-.27,.25,.9,.24]],[/cafe_table/,'table',[-.38,0,-.38,.38,.78,.38]],
 [/cafe_parasol/,'parasol',[-.3,0,-.3,.3,2.97,.3]],[/cafe_planter/,'planter',[-.63,0,-.24,.63,.47,.24]],
 [/cafe_menu/,'table',[-.25,0,-.29,.25,1,.29]],[/cafe_icecream/,'cabinet',[-.78,0,-.51,.66,2.1,.37]],
 [/centre_shrub/,'shrub',[-.38,0,-.36,.37,1.09,.39]],
 [/fuel_dispenser/,'pump',[-.69,0,-.37,.69,1.89,.37]],[/fuel_bin/,'bin',[-.24,0,-.24,.24,.91,.24]],[/fuel_bollard/,'bollard',[-.12,0,-.12,.12,1.01,.12]],
 [/fuel_air/,'cabinet',[-.41,0,-.25,.31,1.49,.31]],[/fuel_(fire|sand)/,'cabinet',[-.48,0,-.3,.48,1.2,.3],{kg:60,joule:900}],
 [/prop_adboard/,'board',[-.66,0,-.25,.66,2.23,.25]],[/prop_barrier/,'barrier',[-.95,0,-.45,.95,.97,.45]],
 [/prop_bench/,'bench',[-.9,0,-.3,.9,.85,.25]],[/prop_bike_rack/,'rack',[-.7,0,-.22,.7,.77,.22]],[/prop_bin/,'bin',[-.22,0,-.23,.22,.99,.23]],
 [/prop_bollard/,'bollard',[-.11,0,-.11,.11,1.03,.11]],[/prop_bus_shelter/,'shelter',[-1.7,0,-.88,1.7,2.68,.88]],
 [/prop_cabinet_small/,'cabinet',[-.31,0,-.18,.31,1.21,.19],{kg:70}],[/prop_cabinet/,'cabinet',[-.63,0,-.22,.63,1.56,.23]],
 [/prop_container/,'container',[-.76,0,-.57,.76,1.35,.58]],[/prop_recycling/,'container',[-.57,0,-.5,.57,1.21,.55]],
 [/prop_guardrail/,'guardrail',[0,0,-.23,4,.95,.08]]
]
const seen=new Map()
export function goodOf(name){
 if(!name)return null
 let g=seen.get(name)
 if(g===undefined){
  const q=GOODS.find(q=>q[0].test(name))
  g=q?{kind:q[1],box:q[2],...CLASS[q[1]],...q[3]}:null;seen.set(name,g)
 }
 return g
}
// ---- a polygon of the collision map ----
export function measure(p){
 let a=0,cx=0,cz=0,l=0,ux=1,uz=0,round=p.length>=10
 for(let i=0,j=p.length-1;i<p.length;j=i++){
  a+=p[j][0]*p[i][1]-p[i][0]*p[j][1];cx+=p[i][0];cz+=p[i][1]
  const dx=p[i][0]-p[j][0],dz=p[i][1]-p[j][1],q=hypot(dx,dz);if(q>l){l=q;ux=dx/q;uz=dz/q}
 }
 cx/=p.length;cz/=p.length
 let a0=1e9,a1=-1e9,b0=1e9,b1=-1e9,r0=1e9,r1=0
 for(const [x,z] of p){const dx=x-cx,dz=z-cz,s=dx*ux+dz*uz,t=dx*uz-dz*ux,r=hypot(dx,dz);a0=min(a0,s);a1=max(a1,s);b0=min(b0,t);b1=max(b1,t);r0=min(r0,r);r1=max(r1,r)}
 if(r0<r1*.9)round=false
 return {area:abs(a)/2,cx,cz,ux,uz,a0,a1,b0,b1,long:max(a1-a0,b1-b0),thin:min(a1-a0,b1-b0),round,r:r1}
}
// Share of each family among the surfaces that stand there. mats: [[class of the row, name, m2]]
export function family(mats){
 const f={metal:0,wood:0,masonry:0,concrete:0,leaf:0,bark:0,glass:0,plastic:0,other:0};let all=0
 for(const [cls,name,m2] of mats||[]){
  const k=/leaf|leaves|hedge|foliage|canopy_|buxus|ivy|flower|needles|bush|shrub/.test(name)||cls==='grass'?'leaf':/^(metal|metal_paint|sheet)$/.test(cls)?'metal':/^(wood|planks)$/.test(cls)?'wood':
   /^(plaster|brick|roof)$/.test(cls)?'masonry':/^(concrete|stone|paving|terrazzo|ceramic)$/.test(cls)?'concrete':cls==='bark'?'bark':cls==='glass'?'glass':/^(plastic|fabric|rubber)$/.test(cls)?'plastic':/^(asphalt|marking|soil|gravel)$/.test(cls)?null:'other'
  if(k){f[k]+=m2;all+=m2}
 }
 let main=null,best=0;for(const k in f){if(all)f[k]/=all;if(k!=='other'&&f[k]>best){best=f[k];main=k}}
 return {...f,main,all}
}
// facts: {m of measure(), tag, id, top height above the ground, mats}
export function judge({m,tag=null,id=null,top=0,mats=null}){
 if(tag)return tag
 const f=family(mats),{area,long,thin}=m,known=f.all>.02
 const small=thin<.95&&long<1.1
 if(/mesh/.test(id||'')&&thin<.75)return 'fence_mesh'
 // A basin, a stage or a low wall around something is no building.
 if(known&&top>=.12&&top<1.7&&!m.round&&area>=4&&thin>.75&&f.wood+f.plastic+f.metal<.5)return 'mass'
 // A real building: named by the map and as large as a room.
 if(area>=14&&thin>=1.9&&!m.round){
  if(known&&f.metal+f.wood+f.glass+f.plastic>.78&&f.masonry+f.concrete<.12&&area<90)return 'shed'
  return 'house'
 }
 if(known&&top<.12)return 'none'
 if(m.round||small){
  const r=m.round?m.r:long/2
  if(r<.6){
   if(f.main==='bark')return r<.17?'tree_thin':'tree'
   if(f.main==='leaf')return 'shrub'
   if(f.main==='wood')return top>1.3?'post_wood':'crate'
   if(f.main==='concrete'||f.main==='masonry')return top>2.3?'column':top>1.25?'pillar_garden':r>.36?'planter':'bollard_concrete'
   if(f.main==='plastic'&&top>1.45)return 'post_metal'
   if(f.main==='plastic')return r>.2?'plasticbin':'bollard'
   if(top>1.45||!known)return 'post_metal'
   return r>.19&&top>.5?'bin':'bollard'
  }
  if(f.main==='leaf')return 'shrub'
  if(f.main==='wood')return 'table'
  if(known&&top<1&&r<1.3&&f.concrete<.5)return 'table'
  return r<.95&&top<1.1&&known?'planter':'mass'
 }
 if(thin<.75){
  if(f.main==='leaf')return 'hedge'
  if(f.main==='wood')return long<2.6&&top<1.1?'bench':'fence_wood'
  if(f.main==='masonry'&&f.masonry>.45)return top<2.3?'fence_stone':long<2.4?'mass':'house'
  if(f.main==='concrete')return top>2.4?'mass':top<.65&&long<3.2?'planter':'fence_stone'
  if(f.main==='glass')return 'board'
  return long<1.7&&top<1.7&&known?'cabinet':'fence_metal'
 }
 if(f.main==='leaf')return 'hedge'
 if(area<3.4&&top<4&&/^hala/.test(id||''))return 'pallet'
 if(f.main==='wood')return top<1.2?'table':'stand'
 if(f.main==='masonry')return 'house'
 if(f.main==='metal'||f.main==='glass'||f.main==='plastic')return area<3.4&&top<2.4?(f.glass>.3?'board':'cabinet'):'shed'
 return area<2.4&&top<1&&known?'planter':'mass'
}
// What it costs the car: the joint takes joules, the thing takes momentum.
export function give(k,mass,speed){
 const e=.5*mass*speed*speed,joule=k.joule||0
 if(k.what==='hold'||k.what==='house'||e<joule*1.02)return {holds:true,absorb:1,keep:0}
 const share=k.rod?.45:.85,keep=sqrt(max(0,1-joule/e))*mass/(mass+(k.kg||0)*share)
 return {holds:false,absorb:clamp(1-keep*keep,0,.97),keep}
}
// ---- a rigid box ----
// Centre x,y,z, quaternion a,b,c,w, half sizes hx,hy,hz. The eight corners meet the ground one
// after the other with an impulse and friction, so it bounces, rolls, slides and lies down.
export function solid(o){return Object.assign({x:0,y:0,z:0,vx:0,vy:0,vz:0,wx:0,wy:0,wz:0,a:0,b:0,c:0,w:1,hx:.3,hy:.5,hz:.3,round:0,still:0,done:false,age:0,hits:0,thud:0},o)}
const R=new Float64Array(9)
export function turnOf(b,to=R){
 const {a,b:e,c,w}=b
 to[0]=1-2*(e*e+c*c);to[1]=2*(a*e+c*w);to[2]=2*(a*c-e*w);to[3]=2*(a*e-c*w);to[4]=1-2*(a*a+c*c);to[5]=2*(e*c+a*w);to[6]=2*(a*c+e*w);to[7]=2*(e*c-a*w);to[8]=1-2*(a*a+e*e)
 return to
}
export function spinBy(b,x,y,z,dt){
 const l=hypot(x,y,z);if(l<1e-7)return
 const h=l*dt/2,s=sin(h)/l,p=x*s,q=y*s,r=z*s,k=cos(h),{a,b:e,c,w}=b
 b.a=k*a+p*w+q*c-r*e;b.b=k*e-p*c+q*w+r*a;b.c=k*c+p*e-q*a+r*w;b.w=k*w-p*a-q*e-r*c
 const n=1/hypot(b.a,b.b,b.c,b.w);b.a*=n;b.b*=n;b.c*=n;b.w*=n
}
export function solidStep(b,dt,ground){
 if(b.done)return b
 b.age+=dt;const n=max(1,Math.ceil(min(dt,.05)/.0084)),h=min(dt,.05)/n
 // One figure for the inertia is enough for street furniture.
 const k2=(b.hx*b.hx+b.hy*b.hy+b.hz*b.hz)*2/3*.55
 for(let s=0;s<n;s++){
  b.vy-=9.81*h;b.x+=b.vx*h;b.y+=b.vy*h;b.z+=b.vz*h;spinBy(b,b.wx,b.wy,b.wz,h);turnOf(b)
  let deep=0,low=0
  for(let i=0;i<8;i++){
   const p=i&1?b.hx:-b.hx,q=i&2?b.hy:-b.hy,r=i&4?b.hz:-b.hz
   const X=R[0]*p+R[3]*q+R[6]*r,Y=R[1]*p+R[4]*q+R[7]*r,Z=R[2]*p+R[5]*q+R[8]*r,d=ground(b.x+X,b.z+Z)-(b.y+Y)
   if(d<=-.004)continue
   low++;deep=max(deep,d)
   const vx=b.vx+b.wy*Z-b.wz*Y,vy=b.vy+b.wz*X-b.wx*Z,vz=b.vz+b.wx*Y-b.wy*X;if(vy>=0)continue
   const j=-vy*(1+(vy<-1.4?.24:0))/(1+(X*X+Z*Z)/k2);if(-vy>1.2){b.hits++;b.thud=max(b.thud,-vy)}
   const v=hypot(vx,vz),rub=v>1e-5?min(j*(b.round?.3:.66),v/(1+(Y*Y+X*X*.3+Z*Z*.3)/k2))/v:0,fx=-vx*rub,fz=-vz*rub
   b.vx+=fx;b.vy+=j;b.vz+=fz
   b.wx+=(Y*fz-Z*j)/k2;b.wy+=(Z*fx-X*fz)/k2;b.wz+=(X*j-Y*fx)/k2
  }
  if(deep>0)b.y+=deep*.6
  if(low){const q=1-(b.round?.7:2.2)*h;b.wx*=q;b.wy*=q;b.wz*=q;const v=1-(b.round?1.05:.4)*h;b.vx*=v;b.vz*=v}
  const e=hypot(b.vx,b.vy,b.vz)+hypot(b.wx,b.wy,b.wz)*.4
  b.still=low>=(b.hits>60?1:2)&&e<.22?b.still+h:max(0,b.still-h*.5)
  if(b.still>.35||b.age>9){b.done=true;b.vx=b.vy=b.vz=b.wx=b.wy=b.wz=0;break}
  const w=hypot(b.wx,b.wy,b.wz);if(w>22){const q=22/w;b.wx*=q;b.wy*=q;b.wz*=q}
 }
 return b
}
// The hit itself: speed along the push, a kick upwards, a spin from the height of the bumper.
export function throwBy(b,k,nx,nz,speed,mass,random=Math.random){
 const v=speed*min(1.18,(1.25*mass)/(mass+k.kg))*(k.what==='panel'?.72:k.rod?.62:.92),up=min(4.2,speed*(.1+.09*random())*(k.kg<60?1.25:k.kg<200?.7:.3)),side=(random()-.5)*speed*.22
 b.vx=nx*v-nz*side;b.vz=nz*v+nx*side;b.vy=up
 // The bumper is half a metre up: a tall thing goes over backwards, a low one rolls forwards.
 const lever=clamp((b.hy-.5)/max(.35,hypot(b.hy,b.hx)),-.6,.9),w=clamp(v*lever*1.5/max(.4,b.hy),-13,13)
 b.wx=-nz*w+(random()-.5)*speed*.2;b.wz=nx*w+(random()-.5)*speed*.2;b.wy=(random()-.5)*speed*(k.rod?.15:.5)
 b.done=false;b.age=b.still=b.hits=b.thud=0
 return b
}

export function crashProps({T,scene,ground,walls,ids=new Map(),throwBits,dust,tell,standing=()=>null,random=Math.random}){
 const town=()=>scene.userData.town?.carve?scene.userData.town:null
 const known=new WeakMap(),sizes=new WeakMap(),gone=new Map(),bodies=[],old=[],holes=[],M=new T.Matrix4(),home=new T.Matrix4()
 let serial=0,names=null,from=null
 const size=p=>{let m=sizes.get(p);if(!m)sizes.set(p,m=measure(p));return m}
 // What stands inside a polygon now, read from the tiles.
 // notes: rows of numbers from the worker (mason.js), without them the tiles are asked at once.
 function facts(poly,m,notes=null){
  const t=town(),near=[],sum=new Map();let top=0
  const y=ground(m.cx,m.cz)
  if(!t?.survey)return {top:0,mats:null}
  if(!names&&t.rows){names=[];for(const r of t.rows())names[r.id]=[r.class,r.name]}
  const note=(mid,area,lo,hi,cx,cz)=>{
   if(hi<y+.16)return
   const dx=cx-m.cx,dz=cz-m.cz,a=dx*m.ux+dz*m.uz,b=dx*m.uz-dz*m.ux;if(a<m.a0-.3||a>m.a1+.3||b<m.b0-.3||b>m.b1+.3)return
   sum.set(mid,(sum.get(mid)||0)+min(area,30));if(lo<y+2.6)top=max(top,min(12,hi-y))
  }
  if(notes)for(let k=0;k<notes.length;k+=6)note(...notes.subarray(k,k+6));else t.survey(boxOf(m,y),note)
  for(const [mid,m2] of sum){const q=names?.[mid];if(q)near.push([...q,m2])}
  return {top,mats:near}
 }
 function boxOf(m,y){
  const s=min(1,2/max(.1,(m.a1-m.a0)/2)),w=[];for(const a of [m.a0,m.a1])for(const b of [m.b0,m.b1])w.push([m.cx+m.ux*a*s+m.uz*b,m.cz+m.uz*a*s-m.ux*b])
  return [min(...w.map(q=>q[0]))-.12,y-.5,min(...w.map(q=>q[1]))-.12,max(...w.map(q=>q[0]))+.12,y+12,max(...w.map(q=>q[1]))+.12]
 }
 // What stands in front of a fast car is looked at before the hit. Asked again until the worker has it.
 const asked=new WeakSet()
 function prepare(poly){
  const m=size(poly),t=town();if(poly.prop||m.area>=90||known.has(poly)||asked.has(poly)||!t?.mason)return
  const wait=t.mason.inspect(boxOf(m,ground(m.cx,m.cz)));if(!wait)return
  asked.add(poly);wait.then(l=>{asked.delete(poly);if(l&&!known.has(poly))classOf(poly,l)}).catch(error=>console.error('[crash] thing ahead',error))
 }
 function classOf(poly,notes=null){
  let c=known.get(poly);if(c)return c
  const m=size(poly),id=ids.get(poly)??null
  // Large ones need no look at their surfaces, except huts of sheet metal.
  const f=poly.prop||m.area>=90?{top:3,mats:null}:facts(poly,m,notes),kind=judge({m,tag:poly.prop||null,id,...f})
  c={kind,...CLASS[kind],top:f.top,m};if(f.mats||poly.prop||m.area>=90)known.set(poly,c)
  return c
 }
 function nearest(x,z){
  let best=null,d=.9
  for(const p of walls(x,z)||[]){
   if(p.length<3)continue
   const m=size(p),dx=x-m.cx,dz=z-m.cz,reach=hypot(m.long,m.thin)+1;if(dx*dx+dz*dz>reach*reach)continue
   let q=1e9,inn=false
   for(let i=0,j=p.length-1;i<p.length;j=i++){const [a,b]=p[i],[c,e]=p[j],u=c-a,v=e-b,t=clamp(((x-a)*u+(z-b)*v)/(u*u+v*v||1),0,1);q=min(q,hypot(x-a-t*u,z-b-t*v));if((b>z)!==(e>z)&&x<u*(z-b)/v+a)inn=!inn}
   if(inn)q=0
   if(q<d&&!open(p,x,z)){d=q;best=p}
  }
  return best
 }
 const place=(b,e)=>{
  // turn about the first place of the centre, then to where the centre is now
  turnOf(b);const q=R,X=b.x0,Y=b.y0,Z=b.z0
  if(b.yaw0){
   // It starts turned like the thing itself, and only the turn since then counts.
   const k=cos(b.yaw0),s=sin(b.yaw0);for(let i=0;i<3;i++){const u=q[i],w=q[6+i];q[i]=u*k+w*s;q[6+i]=w*k-u*s}
  }
  if(b.crush)for(let i=3;i<6;i++)q[i]*=b.hy/b.tall
  e.set([q[0],q[1],q[2],0,q[3],q[4],q[5],0,q[6],q[7],q[8],0,b.x-(q[0]*X+q[3]*Y+q[6]*Z),b.y-(q[1]*X+q[4]*Y+q[7]*Z),b.z-(q[2]*X+q[5]*Y+q[8]*Z),1])
 }
 const mat=new Float64Array(16)
 function pose(b){
  place(b,mat)
  if(b.thing){b.thing.matrix.set(mat);b.thing.flush()}
  else if(b.at){
   // Placements turn about their own foot.
   const {x,y,z}=b.at,e=mat,twelve=[e[0],e[1],e[2],e[4],e[5],e[6],e[8],e[9],e[10],e[0]*x+e[4]*y+e[8]*z+e[12]-x,e[1]*x+e[5]*y+e[9]*z+e[13]-y,e[2]*x+e[6]*y+e[10]*z+e[14]-z]
   town()?.tip?.(x,z,twelve)
  }
 }
 function bits(k,x,z,nx,nz,speed,y,h){
  for(let i=0;i<k.bits.length;i+=2)throwBits(k.bits[i],Math.round(k.bits[i+1]*clamp(speed/14,.4,1.4)),x,y,z,nx,nz,speed,h)
  if(k.mat==='concrete'||k.mat==='clay')dust(x,y+.3,z,3,.8,{life:1.7,strength:.3})
 }
 function add(b){b.x0=b.x;b.y0=b.y;b.z0=b.z;b.from=from;bodies.push(b);while(bodies.length>60){const o=bodies.shift();o.done=true;old.push(o)}return b}
 // ---- a placement of the kit ----
 // Asked for many points of a car in every small step, so it only looks into a grid.
 function find(x,z){return town()?.thing?.(x,z,gone)||null}
 function knock(p,{nx,nz,speed,mass}){
  const k=goodOf(p.name),q=give(k,mass,speed);if(q.holds)return null
  const [x0,y0,z0,x1,y1,z1]=k.box,s=p.s||1,hx=(x1-x0)/2*s,hy=(y1-y0)/2,hz=(z1-z0)/2,a=(x0+x1)/2*s,c=(z0+z1)/2
  // u: the local x axis in the world, the local z axis stands across it
  const X=p.x+p.ux*a-p.uz*c,Z=p.z+p.uz*a+p.ux*c,yaw=Math.atan2(-p.uz,p.ux)
  const b=solid({x:X,y:p.y+(y0+y1)/2+.02,z:Z,hx,hy,hz,round:/bin|barrel|pot/.test(p.name)?1:0,at:p,b:sin(yaw/2),w:cos(yaw/2),yaw0:yaw,tall:hy})
  add(b)
  throwBy(b,k,nx,nz,speed,mass,random)
  if(k.what==='crush'){b.crush=true;b.vx*=.35;b.vz*=.35;b.vy*=.2}
  gone.set(p,b);bits(k,X,Z,nx,nz,speed,p.y+.3,min(1.4,y1))
  if(k.what==='panel')lean(p,nx,nz,speed)
  if(k.spark)b.spark=true
  return {absorb:q.absorb,level:1,kind:k.kind,mat:k.mat,station:k.station,x:X,z:Z}
 }
 // The fields beside a broken one hang over.
 function lean(p,nx,nz,speed){
  const g=goodOf(p.name),L=(g.box[3]-g.box[0])*(p.s||1)
  for(const e of [-.35,L+.35]){
   const q=find(p.x+p.ux*e,p.z+p.uz*e);if(!q||goodOf(q.name).what!=='panel')continue
   const side=(-p.uz*nx+p.ux*nz)>0?1:-1,a=clamp(speed*.022,.08,.42)*(.7+random()*.5)*side,b=solid({x:q.x,y:q.y,z:q.z,at:q,done:true});b.x0=b.x;b.y0=b.y;b.z0=b.z
   // over about the axis along the fence
   b.a=sin(a/2)*q.ux;b.c=sin(a/2)*q.uz;b.w=cos(a/2);b.from=from;pose(b);leaning.push(b)
  }
 }
 const leaning=[]
 // ---- a polygon ----
 function strike(poly,c,{x,z,nx,nz,speed,mass}){
  const m=c.m,y=ground(x,z)
  if(c.what==='open'){holes.push({poly,m,from,a0:m.a0-1,a1:m.a1+1});return {absorb:.004,level:1,kind:'none',mat:''}}
  const q=give(c,mass,speed),bumper=y+.45
  if(q.holds){
   if(speed>5){bits(c,x,z,-nx,-nz,speed*.35,bumper,.5);tell(c.mat==='metal'?'pole':'wall',x,y+.6,z,.5*mass*speed*speed*.4)}
   return false
  }
  // A long fence loses the part that was hit, a short thing goes as a whole.
  const dx=x-m.cx,dz=z-m.cz,at=clamp(dx*m.ux+dz*m.uz,m.a0,m.a1),whole=m.a1-m.a0<3.3,wide=whole?0:clamp(1.15+speed*.035,1.2,2.3)
  let a0=whole?m.a0:max(m.a0,at-wide),a1=whole?m.a1:min(m.a1,at+wide)
  if(!whole&&m.a1-a1<.7)a1=m.a1;if(!whole&&a0-m.a0<.7)a0=m.a0
  const h=clamp(c.top||1.2,.3,12),n=c.what==='panel'||c.what==='crush'?max(1,Math.round((a1-a0)/1.5)):1,t=town()
  holes.push({poly,m,from,a0:a0-(a0===m.a0?.6:0),a1:a1+(a1===m.a1?.6:0)})
  for(let i=0;i<n;i++){
   const p0=a0+(a1-a0)*i/n,p1=a0+(a1-a0)*(i+1)/n,mid=(p0+p1)/2,b0=m.b0-.14,b1=m.b1+.14,B=(b0+b1)/2
   const X=m.cx+m.ux*mid+m.uz*B,Z=m.cz+m.uz*mid-m.ux*B,g=ground(X,Z),hx=(p1-p0)/2,hz=max(.05,(m.b1-m.b0)/2)
   const yaw=Math.atan2(-m.uz,m.ux),hy=max(.12,h/2),b=add(solid({x:X,y:g+h/2+.03,z:Z,hx:max(.05,hx),hy,hz,b:sin(yaw/2),w:cos(yaw/2),yaw0:yaw,tall:hy,round:m.round?1:0,id:'prop '+(++serial)}))
   throwBy(b,{...c,kg:c.kg/(n>1?n:1)},nx,nz,speed*(n>1?.72+.4*random():1),mass,random)
   if(c.rod){b.vy*=.4;b.wy*=.3}
   if(c.what==='crush'){b.crush=true;b.vx*=.3;b.vz*=.3;b.vy*=.2}
   if(t?.carve){
    // across of the frame runs along the thing: across=dx*nz-dz*nx with n=(-uz,ux)
    const f={x:m.cx,y:g,z:m.cz,nx:-m.uz,nz:m.ux},v=block(f,p0-(i?0:.12),p1+(i<n-1?0:.12),.03,h+.35,-b1,-b0)
    t.carve(b.id,{vols:[v],take(list,where){if(list.length&&!b.dead){b.thing=t.loose(b.id,{list,...where},1);b.thing.n=1;pose(b)}}})
   }
  }
  bits(c,x,z,nx,nz,speed,bumper-.2,min(1.3,h));if(c.spark)bodies.at(-1).spark=true
  return {absorb:q.absorb,level:1,kind:c.kind,mat:c.mat,station:c.station,poly,x,z}
 }
 // null: this is a building, impacts.js goes on. false: it holds.
 function hit(e){
  from={x:e.x,z:e.z}
  const thing=find(e.x,e.z);if(thing)return knock(thing,e)||false
  const poly=nearest(e.x,e.z);if(!poly)return null
  const m=size(poly)
  // A post of the kit inside the square that the map keeps for it: the post is what breaks.
  if(m.area<4){
   const p=find(m.cx,m.cz);if(p){const a=knock(p,e);if(a)holes.push({poly,m,from,a0:m.a0-1,a1:m.a1+1});return a||false}
   const s=standing(m.cx,m.cz);if(s)return {post:s}
  }
  const c=classOf(poly);if(c.what==='house')return null
  return strike(poly,c,e)
 }
 function open(poly,X,Z){
  for(let k=0;k<holes.length;k++){
   const h=holes[k];if(h.poly!==poly)continue
   const a=(X-h.m.cx)*h.m.ux+(Z-h.m.cz)*h.m.uz;if(a>h.a0+.1&&a<h.a1-.1||h.a1-h.a0>h.m.a1-h.m.a0+.9)return true
  }
  return false
 }
 function step(dt){
  let busy=false
  for(const b of bodies){
   if(b.done)continue
   busy=true;solidStep(b,dt,ground)
   if(b.crush)b.hy=max(.12,b.hy*(1-min(.5,dt*3)))
   pose(b)
   if(b.thud>2.2&&!b.told){b.told=true;dust(b.x,ground(b.x,b.z)+.1,b.z,1,.5,{wide:.6,rise:.3,life:1.3,strength:.24})}
   town()?.shade?.([b.x-2,b.y-2,b.z-2,b.x+2,b.y+2,b.z+2])
  }
  return busy
 }
 // Something that lies there already is pushed on by a car.
 function push(x,z,vx,vz,r=1.35,mass=1500){
  const v=hypot(vx,vz);if(v<1.6)return
  for(const b of bodies){
   if(!b.done||b.dead||b.crush)continue
   const dx=b.x-x,dz=b.z-z,d=hypot(dx,dz);if(d>r+min(1,max(b.hx,b.hz))||dx*vx+dz*vz<0||abs(b.y-ground(b.x,b.z))>1.6)continue
   b.done=false;b.age=5;b.still=0;b.vx=vx*.85;b.vz=vz*.85;b.vy=.5+random()*v*.08;b.wx=(random()-.5)*v*.6;b.wz=(random()-.5)*v*.6;b.wy=(random()-.5)*v*.5
  }
 }
 function restore(){
  const all=[...bodies,...old,...leaning];for(const b of all)away(b)
  bodies.length=old.length=leaning.length=holes.length=0;gone.clear()
 }
 function away(b){
  const t=town();b.dead=true;b.done=true
  if(b.id){t?.mend?.(b.id);b.thing?.dispose()}else if(b.at){gone.delete(b.at);t?.tip?.(b.at.x,b.at.z)}
 }
 // Whole again near the place of one blow.
 function mend(x,z,r=2.5){
  const near=q=>q.from&&hypot(q.from.x-x,q.from.z-z)<r
  for(const list of [bodies,old,leaning])for(let i=list.length-1;i>=0;i--)if(near(list[i])){away(list[i]);list.splice(i,1)}
  for(let i=holes.length-1;i>=0;i--)if(near(holes[i]))holes.splice(i,1)
 }
 return {hit,find,knock,classOf,facts,size,nearest,open,step,push,restore,mend,bodies,holes,get count(){return gone.size+holes.length}}
}
