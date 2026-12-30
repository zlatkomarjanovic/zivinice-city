// People behind their houses: they hang out washing, dig, chop wood, stand at the grill, sweep, sit in the
// sun, wash something, and children play. The yards of team ground come in D.yardSpots ({x,z,yaw,act});
// the others come from the real clotheslines, beds and free corners of the town (folk-yard-data.js).
// Only near the player, never made where somebody is looking, one decision at a time.
import './folk-moves.js'
import {isMinor} from './street-acts.js'
import {J} from './body-rig.js'
import {X0,Z0,YARDS} from './folk-yard-data.js'
const {sin,cos,abs,min,max,hypot,atan2,floor,PI}=Math
const hash=i=>{const v=sin(i*43.773+861)*19518.453;return v-floor(v)},wrap=a=>atan2(sin(a),cos(a))
export const MANY=9,CELL=48,FAR=88
// The share of the houses with somebody outside behind them. h 0 to 24.
const CURVE=[[0,0],[5.5,0],[7,.16],[9,.36],[11,.42],[13,.28],[15,.4],[17,.55],[19,.48],[21,.24],[22.5,.05],[24,0]]
export function yardShare(h,when='mild',season='summer'){
 let k=1;while(k<CURVE.length-1&&CURVE[k][0]<h)k++
 const [a,b]=CURVE[k-1],[c,d]=CURVE[k];let v=b+(d-b)*(h-a)/(c-a)
 if(when==='rain')v*=.06;else if(when==='winter')v*=.3;else if(when==='cool')v*=.6;else if(when==='warm'&&h>12&&h<16)v*=.6
 return max(0,min(1,v*({spring:1.15,summer:1,autumn:.9,winter:.5}[season]||1)))
}
// name: hours, seasons, wants dry weather, who: f woman, m man, e elder, a anybody, c child.
export const WORKS={
 hang:{h:[8,17],s:'spring summer autumn',who:'f',w:1.1},dig:{h:[7,19],s:'spring summer autumn',who:'a',w:1},chop:{h:[8,18],s:'autumn winter spring',who:'m',w:1.1},
 grill:{h:[13,21.5],s:'spring summer',who:'m',w:.8},sweep:{h:[7,20],s:'spring summer autumn winter',who:'a',w:.9},sit:{h:[9,22],s:'spring summer autumn',who:'e',w:1.2},
 rub:{h:[9,19],s:'spring summer autumn',who:'a',w:.4},play:{h:[10,20.5],s:'spring summer autumn winter',who:'c',w:.9}}
// Other names for the same thing.
const NAMES={washcar:'rub',washing:'hang',laundry:'hang',ves:'hang',garden:'dig',wood:'chop',log:'chop',bbq:'grill',rostilj:'grill',broom:'sweep',bench:'sit',chair:'sit',table:'sit',car:'rub',wash:'rub',children:'play',kids:'play',ball:'play'}
export const workName=n=>WORKS[n]?n:NAMES[n]||''
export function workFor(seed,h,when,season,only='',room=true){
 const list=Object.entries(WORKS).filter(([k,w])=>(only?k===only:k!=='hang'&&k!=='dig'&&(room||k!=='play'))&&h>=w.h[0]&&h<w.h[1]&&w.s.includes(season)&&!(when==='rain')&&!(when==='winter'&&!['sweep','chop','play'].includes(k)))
 let sum=0;for(const [,w] of list)sum+=w.w
 let left=hash(seed*1.31+floor(h/3))*sum
 for(const [k,w] of list)if((left-=w.w)<=0)return k
 return list.at(-1)?.[0]||''
}
// The places: worked out from the cooked town (folk-yards.mjs), and those of D.yardSpots if there are any.
const KIND=['','','hang','dig']
export function createYards(D={}){
 const cells=new Map(),all=[],put=s=>{all.push(s);const k=floor(s.x/CELL)*8192+floor(s.z/CELL);if(!cells.has(k))cells.set(k,[]);cells.get(k).push(s)}
 const b=Uint8Array.from(atob(YARDS),c=>c.charCodeAt(0))
 for(let i=0;i<b.length;i+=6){const kind=b[i+5];put({n:100000+i/6,x:X0+(b[i]|b[i+1]<<8)/5,z:Z0+(b[i+2]|b[i+3]<<8)/5,yaw:wrap(b[i+4]/255*2*PI),act:KIND[kind],real:kind>1,room:kind===1})}
 ;(D.yardSpots||[]).forEach((s,i)=>{const act=workName(s.act);if(act&&Number.isFinite(s.x+s.z))put({n:i+1,x:s.x,z:s.z,yaw:s.yaw||0,act,real:true,room:true})})
 return {all,near(x,z,r){const out=[],I=floor(x/CELL),K=floor(z/CELL),m=Math.ceil(r/CELL);for(let i=I-m;i<=I+m;i++)for(let k=K-m;k<=K+m;k++)for(const s of cells.get(i*8192+k)||[])if((s.x-x)**2+(s.z-z)**2<r*r)out.push(s);return out}}
}
export function yardLife({parkedAt=null,D,T=null,scene=null,cast=null,acts,ground=()=>0,floorAt=ground,blocked=()=>false,lane=()=>false,hour=()=>12,weather=()=>'mild',season=()=>'summer',inSight=()=>false}){
 const yards=createYards(D),active=[],rested=new Map();let time=0,next=0,near=[],scan=0
 const props=T&&scene?yardProps(T,scene,floorAt):null
 const slot=()=>floor(hour()/2.5)
 const wants=s=>{const h=hour(),w=weather(),e=season(w);return hash(s.n*7.13+slot()*3.7)<yardShare(h,w,e)?workFor(s.n,h,w,e,s.act,s.room):''}
 // A parked car close to a yard gets washed: he stands at its side. parkedAt(x,z) lists the cars near a point.
 const cars=new Map()
 function washers(x,z){
  if(!parkedAt)return
  const yard=near.slice();if(cars.size>200)cars.clear()
  for(const y of yard.slice(0,24))for(const c of parkedAt(y.x,y.z)||[]){
   if(c.bus||c.disabled||abs(c.vx||0)+abs(c.vz||0)>.1||hypot(c.x-y.x,c.z-y.z)>13)continue
   const n=200000+(abs(Math.round(c.x*4))*31+abs(Math.round(c.z*4)))%70000
   let s=cars.get(n);if(!s){const o=(c.width||1)+.5;cars.set(n,s={n,x:c.x+cos(c.yaw)*o,z:c.z+sin(c.yaw)*o,yaw:wrap(c.yaw-PI/2),act:'rub',real:true,car:c})}
   if(!near.includes(s)&&!s.car.disabled&&hypot(s.x-x,s.z-z)<FAR&&hash(n)<.3)near.push(s)
  }
 }
 function person(s,work,k=0){
  const who=WORKS[work].who,a={id:800000+(s.n%90000)*2+k,x:s.x,z:s.z,y:floorAt(s.x,s.z),turn:s.yaw,speed:1.1,pace:0,anim:0,phase:0,lateral:0,delay:0,known:'yard',activity:'',distanceWalked:0,
   part:who==='c'?'child':who==='e'?'elder':undefined,r:{total:1,sample:()=>[a.x,a.z,a.turn]}}
  // Whoever chops wood or hangs out washing is grown up.
  if(cast)for(let q=0;q<14;q++){a.body=undefined;cast.bodyOf(a);if(who==='c'||who==='e'||!isMinor(a)&&!['police','waiter','guard','medic','doctor','delivery'].includes(a.body.role)&&(who==='a'||(who==='f')===!!a.female))break;a.id+=180000}
  if(who!=='c'&&isMinor(a))return null
  const act=acts.begin(a);if(!act)return null
  act.extra=true;act.body.turn=a.turn=s.yaw;return {a,act}
 }
 function start(s,work){
  const all=[];for(let k=0;k<(work==='play'?2:1);k++){const p=person({...s,x:s.x+k*1.3,z:s.z},work,k);if(p)all.push(p)}
  if(!all.length)return
  const e={s,work,all,t:hash(s.n)*4,ball:{x:s.x,z:s.z}}
  for(const p of all){acts.set(p.act,'yard');p.act.done=()=>{p.gone=true};if(work!=='play'){p.act.owns=true;p.act.w=1;p.act.body.play(work,{over:.01})}}
  active.push(e);props?.put(e)
 }
 function stop(e){props?.take(e);active.splice(active.indexOf(e),1);for(const p of e.all)if(!p.gone&&p.act.mode==='yard'){p.act.done=null;acts.release(p.a)}}
 function tick(dt,x,z,air=false){
  time+=dt
  if(time>scan){scan=time+.9;near=air?[]:yards.near(x,z,FAR);if(!air)washers(x,z)}
  if(time>next&&near.length&&active.length<MANY){
   next=time+.16;const s=near[floor(time*37)%near.length]
   if(!active.some(e=>e.s===s)&&!(rested.get(s.n)>time)){const d=hypot(s.x-x,s.z-z),work=d>16&&!s.shut&&(d>74||!inSight({x:s.x,z:s.z,y:floorAt(s.x,s.z)}))?wants(s):'';if(work&&(blocked(s.x,s.z)||lane(s.x,s.z)))s.shut=true;else if(work)start(s,work);else if(d>16&&!wants(s))rested.set(s.n,time+20)}
   if(rested.size>400)rested.clear()
  }
  for(let i=active.length-1;i>=0;i--){
   const e=active[i],d=hypot(e.s.x-x,e.s.z-z),here=e.all.filter(p=>!p.gone&&p.act.mode==='yard')
   if(!here.length){rested.set(e.s.n,time+420);props?.take(e,true);active.splice(i,1);continue}
   if(d>FAR+22||d>12&&(e.asked||0)<time&&(e.asked=time+3,wants(e.s)!==e.work)&&!inSight({x:e.s.x,z:e.s.z,y:here[0].a.y})){stop(e);continue}
   e.t+=dt
   for(const p of here){
    const {a,act}=p,b=act.body,held=a.withPlayer>acts.time
    if(e.work==='play'){play(e,p,dt,held,x,z);continue}
    // Somebody speaks to him: the tool rests, he turns round.
    if(held!==p.held){p.held=held;if(e.work!=='sit')b.play(held?'stand':e.work,{over:.35})}
    const aim=held?(e.work==='sit'?e.s.yaw+max(-.7,min(.7,wrap(atan2(x-a.x,a.z-z)-e.s.yaw))):atan2(x-a.x,a.z-z)):e.s.yaw
    b.turn=wrap(b.turn+max(-3*dt,min(3*dt,wrap(aim-b.turn))))
   }
   props?.tick(e,here)
  }
 }
 // Two children and a ball, inside a few metres.
 function play(e,p,dt,held,x,z){
  const {a,act}=p,k=e.all.indexOf(p);a.vx=a.vz=0
  if(held){a.pace*=Math.exp(-dt*7);act.speed=0;a.turn=wrap(a.turn+max(-4*dt,min(4*dt,wrap(atan2(x-a.x,a.z-z)-a.turn))));return}
  const beat=floor(e.t/2.6),mine=beat%2===k,b=e.ball
  if(k===0){const f=(e.t%2.6)/2.6,A=e.all[beat%2].a,B=e.all[1-beat%2]?.a||A;b.x=A.x+(B.x-A.x)*min(1,f*1.6);b.z=A.z+(B.z-A.z)*min(1,f*1.6);b.h=.11+abs(sin(min(1,f*1.6)*PI))*.7}
  const t=hash(e.s.n+beat*3.1+k)*2*PI,r=1.6+hash(beat+k*7)*1.2,tx=e.s.x+(k?1:-1)*1.3+sin(t)*r*.6,tz=e.s.z+cos(t)*r*.6
  if(mine&&e.t%2.6<.9){a.pace*=Math.exp(-dt*7);return}
  acts.steer(act,dt,tx,tz,2.1,.35)
 }
 return {tick,active,yards,reset(){while(active.length)stop(active[0]);rested.clear();near=[];next=scan=0},
  // Ground of a yard, without the pavement that people elsewhere stand on.
  at(x,z){for(const e of active)if((e.s.x-x)**2+(e.s.z-z)**2<49)return true;return false},share:yardShare}
}
// The few things they need, one mesh each: standing in the yard, and one in the hands.
function yardProps(T,scene,floorAt){
 const mat=new T.MeshLambertMaterial({vertexColors:true}),stock=new Map(),up=new T.Vector3(0,1,0),d=new T.Vector3()
 function build(parts){
  const p=[],n=[],c=[],tone=new T.Color(),m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler()
  for(const [kind,size,at,colour,turn=[0,0,0]] of parts){
   let g=kind==='box'?new T.BoxGeometry(...size):kind==='ball'?new T.SphereGeometry(size[0],14,10):new T.CylinderGeometry(size[0],size[1],size[2],size[3]||10)
   g=g.toNonIndexed();g.applyMatrix4(m.compose(new T.Vector3(...at),q.setFromEuler(e.set(...turn)),new T.Vector3(1,1,1)))
   tone.setHex(colour);const k=g.attributes.position.count;p.push(...g.attributes.position.array);n.push(...g.attributes.normal.array);for(let i=0;i<k;i++)c.push(tone.r,tone.g,tone.b);g.dispose()
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));return g
 }
 const WOOD=0x8a6a48,BARK=0x54412f,CUT=0xc7a578,IRON=0x5a5f63,CLOTH=[0xd9d6cc,0x5b7590,0xa85a4c,0xe4e1d6,0x6f8a6c]
 const logs=[];for(let r=0;r<3;r++)for(let i=0;i<5-r;i++)logs.push(['cyl',[.075,.08,.42,8],[-1.35+i*.16+r*.08,.08+r*.14,.1],i%2?BARK:CUT,[PI/2,0,0]])
 const SET={
  chop:()=>[['cyl',[.2,.22,.42,14],[0,.21,-.62],BARK],['cyl',[.195,.195,.012,14],[0,.426,-.62],CUT],['cyl',[.06,.07,.3,8],[0,.58,-.62],CUT],...logs],
  dig:()=>[['box',[2.6,.07,1.1],[0,.03,-.95],0x4b3a2a],...[-1,-.6,-.2,.2,.6,1].map(x=>['ball',[.09],[x,.12,-1.22],0x587a3c])],
  hang:()=>[['cyl',[.03,.035,1.95],[-1.5,.97,-.46],IRON],['cyl',[.03,.035,1.95],[1.5,.97,-.46],IRON],['box',[3,.008,.008],[0,1.86,-.46],0xb9bdb8],...[-1.15,-.72,.62,1.1].map((x,i)=>['box',[.34+.08*(i%2),.62-.1*(i%3),.014],[x,1.56+.05*(i%3),-.46],CLOTH[i]]),['cyl',[.24,.19,.26,12],[.25,.13,-.42],0x7c93a4],['ball',[.16],[.25,.24,-.42],CLOTH[3]]],
  grill:()=>[['cyl',[.27,.2,.16,16],[0,.84,-.52],0x2c2e30],['cyl',[.262,.262,.012,16],[0,.925,-.52],0x77797a],...[0,2.1,4.2].map(t=>['cyl',[.012,.012,.8,6],[sin(t)*.17,.4,-.52+cos(t)*.17],IRON]),...[-.1,0,.1].map(x=>['box',[.05,.035,.2],[x,.95,-.52],0x7b4a30]),['box',[.55,.03,.45],[.85,.7,-.45],WOOD],['box',[.04,.7,.04],[.62,.35,-.28],WOOD],['box',[.04,.7,.04],[1.08,.35,-.62],WOOD]],
  sit:()=>[['box',[.44,.04,.42],[0,.42,.03],WOOD],['box',[.44,.46,.035],[0,.68,.25],WOOD],...[[-.19,-.15],[.19,-.15],[-.19,.21],[.19,.21]].map(([x,z])=>['box',[.036,.42,.036],[x,.21,z],BARK]),['cyl',[.26,.26,.03,16],[.72,.56,-.2],0xd6d0c2],['cyl',[.025,.03,.55,8],[.72,.28,-.2],IRON],['cyl',[.032,.026,.05,10],[.68,.6,-.24],0xf0eee6]],
  rub:()=>[['box',[1.5,.05,.9],[0,.78,-.72],WOOD],...[[-.68,-.36],[.68,-.36],[-.68,-1.08],[.68,-1.08]].map(([x,z])=>['box',[.05,.76,.05],[x,.38,z],BARK]),['cyl',[.16,.12,.26,12],[.95,.13,-.2],0x4b7aa0]],
  play:()=>[['ball',[.11],[0,0,0],0xb8382f]],sweep:()=>[]}
 // Along y, the end that works at the bottom.
 const HAND={
  chop:()=>[['cyl',[.016,.018,.8,8],[0,.12,0],WOOD],['box',[.035,.09,.19],[0,-.25,-.05],IRON]],dig:()=>[['cyl',[.016,.017,1.25,8],[0,.25,0],WOOD],['box',[.2,.27,.02],[0,-.48,0],IRON]],
  sweep:()=>[['cyl',[.013,.014,1.35,8],[0,.12,0],WOOD],['box',[.34,.16,.06],[0,-.6,0],0xa98d52]]}
 const mesh=(kind,table)=>{const list=stock.get(kind)||[];stock.set(kind,list);let m=list.pop();if(!m){m=new T.Mesh(build(table()),mat);m.name='Yard '+kind;m.castShadow=m.receiveShadow=true;scene.add(m)}m.visible=true;return m}
 const back=(kind,m)=>{if(!m)return;m.visible=false;stock.get(kind).push(m)}
 const A=[0,0,0],B=[0,0,0]
 return {
  put(e){const s=e.s;if(e.work!=='sweep'&&!(s.real&&['hang','dig','rub'].includes(e.work))){e.set=mesh(e.work,SET[e.work]);e.set.position.set(s.x,floorAt(s.x,s.z),s.z);e.set.rotation.set(0,-s.yaw,0)}if(HAND[e.work])e.hand=mesh('hand-'+e.work,HAND[e.work])},
  take(e){if(e.set)back(e.work,e.set);if(e.hand)back('hand-'+e.work,e.hand);e.set=e.hand=null},
  tick(e,here){
   if(e.work==='play'&&e.set){e.set.position.set(e.ball.x,floorAt(e.ball.x,e.ball.z)+(e.ball.h||.11),e.ball.z);return}
   if(!e.hand)return
   const b=here[0].act.body;b.joint(J.handL,A);b.joint(J.handR,B);d.set(B[0]-A[0],B[1]-A[1],B[2]-A[2]);if(d.lengthSq()<.004)d.set(0,1,0);d.normalize()
   e.hand.position.set((A[0]+B[0])/2,(A[1]+B[1])/2,(A[2]+B[2])/2);e.hand.quaternion.setFromUnitVectors(up,d);if(e.work==='chop')e.hand.rotateY(-b.turn)
  }}
}
