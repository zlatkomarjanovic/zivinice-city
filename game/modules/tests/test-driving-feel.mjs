// A drive through everything a car has to do, with the keys of a player, in numbers: town, hard
// braking, slalom, a fast sweep, a held drift, a lost car, rain, snow, a kerb, a crest, a wall, the
// trunk road at full speed. Then the same drives at 30, 60 and 144 pictures a second, the camera and
// what the tyres leave behind.
import assert from 'node:assert/strict'
import {createCar,groundGrip,ASSIST} from './car-physics.js'
import {specOf} from './car-specs.js'
import {highwayLevel} from './highway.js'
import {carCamera} from './car-camera.js'
import {wheelCue,wheelPoint} from './car-cues.js'
import {slide,follow,go} from './driver-keys.mjs'
const {abs,max,min,sin,cos,hypot,PI}=Math,H=1/120,DEG=180/PI,f=(v,n=1)=>(+v).toFixed(n)
const log=(name,text)=>console.log('       '+name.padEnd(22)+text)
const make=(model='golf4',kmh=0,o={},assist=1)=>{const c=createCar({spec:specOf(model),...o});c.assist=assist;c.reset(0,0,0);c.u=c.speed=kmh/3.6;return c}
// The key goes up when the car stands, else it would drive backwards.
const brake=c=>[c.speed>.25?-1:0,0]
const on=(kind,wet=0,snow=0)=>{const g=groundGrip(kind,wet,snow,{});return {surface:()=>g}}
assert.deepEqual(ASSIST.length,3)

// 1. Town: pull away, 50 km/h, a right angle at a crossing, stop at a line. Nothing slides.
{
 const c=make('golf4');let slip=0,lat=0,squeal=0,lean=0;const see=c=>{slip=max(slip,abs(Math.atan2(c.v-c.r*c.spec.b,max(3,abs(c.u)))));lat=max(lat,abs(c.ay)/9.81);squeal=max(squeal,c.squeal);lean=max(lean,abs(c.roll))}
 let t50=0;go(c,6,(c,t)=>[c.speed<50/3.6?1:.2,0],(c,t)=>{see(c);if(!t50&&c.speed>50/3.6)t50=t})
 go(c,3,c=>[c.speed>28/3.6?-.6:.15,0],see);const at=c.speed*3.6;slip=squeal=0
 let turn=0;go(c,4,(c,t)=>[c.speed<26/3.6?.5:0,c.yaw<1.55-c.r*.18?1:0],(c,t)=>{see(c);if(!turn&&c.yaw>1.4)turn=t})
 go(c,3,c=>[c.speed>.2?-.7:0,0],see)
 assert(t50>2.5&&t50<4.5,'to 50 in '+t50);assert(turn>.8&&turn<2.6,'right angle in '+turn+' yaw '+c.yaw+' at '+at);assert(slip<.16&&!c.drifting&&squeal<.55,'calm in town '+slip+' '+squeal);assert(abs(c.yaw-PI/2)<.2,'straight again '+c.yaw);assert(abs(c.speed)<.1)
 assert(lean>.012&&lean<.1,'leans '+lean)
 log('town','0 to 50 in '+f(t50)+' s, right angle at '+f(at,0)+' km/h in '+f(turn)+' s, tail '+f(slip*DEG)+' degrees, leans '+f(lean*DEG))
}
// 2. Full brakes from 130 on a dry road: the nose dives, ABS works, the car stays straight and still steers.
{
 const c=make('golf4',130);let dive=0,abs2=0,peak=0;go(c,6,brake,c=>{dive=min(dive,c.pitch);abs2+=c.abs?H:0;peak=max(peak,-c.ax/9.81)});const dry=-c.z
 assert(abs(c.x)<.01&&dive<-.02&&abs2>.5&&peak>.85&&dry>60&&dry<82,'brakes '+[c.x,dive,abs2,peak,dry])
 const swerve=make('golf4',110);go(swerve,1.6,(c,t)=>[-1,t<.8?1:-1]);assert(swerve.x>1.5&&abs(swerve.slip)<.25,'steers under full brakes '+swerve.x)
 const old=make('golf2',110);let locked=0;go(old,1.6,()=>[-1,0],c=>{if(abs(c.slip4[0])>4)locked+=H})
 const dead=make('golf2',110,on('asphalt',1),0);go(dead,1.6,(c,t)=>[-1,t<.8?1:-1]);assert(abs(dead.x)<swerve.x*.6,'locked wheels do not steer '+dead.x)
 log('hard braking','130 to 0 in '+f(dry)+' m, '+f(peak,2)+' g, nose down '+f(-dive*DEG)+' degrees, ABS '+f(abs2)+' s. Swerve while braking '+f(swerve.x)+' m, with locked wheels '+f(dead.x)+' m')
}
// 3. Slalom 18 m at 60 km/h: a driver with keys gets through, the load moves from side to side.
{
 const line=[];for(const m of ['golf4','m4','q7']){
  const c=make(m,60),path=z=>z<-20?1.6*sin((-z-20)*PI/18*.5*2/2):0,keys=follow(path);let miss=0,shift=0,lean=0;const goal=60/3.6
  go(c,9,c=>[c.speed<goal?.6:0,keys(c)],(c,t)=>{if(t>2)miss=max(miss,abs(c.x-path(c.z)));shift=max(shift,abs(c.load4[0]+c.load4[2]-c.load4[1]-c.load4[3])/max(1,c.load4[0]+c.load4[1]+c.load4[2]+c.load4[3]));lean=max(lean,abs(c.roll))})
  assert(miss<1.7&&abs(c.slip)<.3,m+' slalom '+miss);assert(shift>.25,m+' load moves '+shift);line.push(m+' misses the line by '+f(miss)+' m, '+f(shift*100,0)+'% of the weight changes side, leans '+f(lean*DEG))
 }
 log('slalom',line.join('; '))
}
// 4. A sweep at 120 and 160: a held key asks for more than the tyres give, the front runs wide first.
{
 const line=[];for(const [m,v] of [['golf4',120],['m4',160]]){
  const c=make(m,v);let g=0,wide=0,slip=0;go(c,2.4,c=>[c.speed<v/3.6?.5:.1,1],c=>{g=max(g,abs(c.ay)/9.81);wide=max(wide,c.understeer);slip=max(slip,abs(c.slip))})
  assert(g>.8&&g<1.45&&slip<.35,m+' sweep '+g+' '+slip);line.push(m+' '+v+' km/h '+f(g,2)+' g, understeer '+f(wide,2)+', tail '+f(slip*DEG)+' degrees')
 }
 // On the power out of a bend the rear driven car pushes its tail out, the front driven one its nose.
 const rear=make('e46',70,{},0),front=make('golf4',70,{},0);let over=0,under=0;go(rear,1.4,()=>[1,1],c=>{over=max(over,c.oversteer)});go(front,1.4,()=>[1,1],c=>{under=max(under,c.understeer)});let nose=0;go(front,.1,()=>[1,1],c=>{nose=max(nose,c.oversteer)})
 assert(over>.8&&nose<.2,'power: rear '+over+' front '+nose)
 log('fast sweep',line.join('; ')+'. Power in the bend: E46 oversteer '+f(over,2)+', Golf '+f(nose,2))
}
// 5. A drift held for five seconds needs power, angle and countersteer. Take one away and it ends.
{
 const line=[];for(const m of ['e46','m4','e34','merc']){
  const start=()=>go(make(m,62),.55,(c,t)=>[0,1,t>.1]);let c=start(),low=9,high=0,against=0,time=0
  go(c,5.4,slide(.42),(c,t)=>{if(c.drifting)time+=H;if(c.steer<-.03)against+=H;if(t>1.5){low=min(low,-c.slip);high=max(high,-c.slip)}})
  assert(time>3.8&&low>.08&&high<.75&&against>1.5&&c.speed>6,m+' drift '+[time,low,high,against,c.speed])
  c=start();go(c,1.8,()=>[0,0]);assert(abs(c.slip)<.1&&!c.drifting,m+' without power '+c.slip)
  c=start();go(c,1.2,slide(.42));go(c,1.6,()=>[1,0]);assert(abs(c.slip)<.3,m+' hands off '+c.slip)
  line.push(m+' '+f(time)+' s at '+f(low*DEG,0)+' to '+f(high*DEG,0)+' degrees, '+f(against)+' s countersteer')
 }
 const c=go(make('e46',62,{},0),.55,(c,t)=>[0,1,t>.1]);let most=0;go(c,2.5,()=>[1,1],c=>{most=max(most,abs(c.slip))});assert(most>1.1,'no countersteer and no help '+most)
 log('drift',line.join('; ')+'. Without countersteer and help it turns round: '+f(most*DEG,0)+' degrees')
}
// 6. Lost: at 150 the wheel is thrown from left to right. With the help of the car it slides, without it is gone.
{
 const flick=(m,v,a,w=0)=>{const c=make(m,v,on('asphalt',w),a);let q=0;go(c,4,(c,t)=>[0,t<.5?-1:t<1.4?1:0],c=>{if(abs(c.speed)>4)q=max(q,abs(c.slip))});return q*DEG}
 const line=[];for(const m of ['golf4','e46','zastava']){
  const slow=flick(m,60,1),sport=flick(m,150,1),none=flick(m,150,0),full=flick(m,150,2);assert(slow<14&&sport>slow&&none>sport&&none>30&&full<=sport+3,m+' '+[slow,sport,none,full])
  line.push(m+' 60 km/h '+f(slow,0)+', 150: '+f(full,0)+' full help, '+f(sport,0)+' Sport, '+f(none,0)+' none')
 }
 log('loss of control',line.join('; ')+' (degrees)')
}
// 7. and 8. Wet asphalt and snow: longer stops, wider bends, spinning wheels, still drivable.
{
 const stop=(m,s,a)=>{const c=make(m,100,s,a);go(c,16,brake);return -c.z},bend=(m,s)=>{const c=make(m,50,s);let way=0,yaw=0;go(c,4,c=>[c.speed<50/3.6?.4:0,1],(c,t)=>{if(t>1.5){way+=c.speed*H;yaw+=c.r*H}});return way/yaw}
 const dry=on('asphalt'),wet=on('asphalt',1),snow=on('asphalt',0,1),S=[dry,wet,snow].map(s=>stop('golf4',s)),R=[dry,wet,snow].map(s=>bend('golf4',s))
 assert(S[1]>S[0]*1.2&&S[2]>S[0]*1.7&&S[2]<120,'stops '+S);assert(R[1]>R[0]*1.1&&R[2]>R[0]*1.7,'bends '+R)
 const away=(s,a)=>{const c=make('e46',0,s,a);let spin=0;go(c,3,()=>[1,0],c=>{spin=max(spin,c.spin)});return [c.speed*3.6,spin]},grip=away(snow,1),wild=away(snow,0);assert(wild[1]>grip[1]&&grip[0]>12,'pull away on snow '+grip+' '+wild)
 log('wet and snow','100 to 0: dry '+f(S[0],0)+', wet '+f(S[1],0)+', snow '+f(S[2],0)+' m. Bend at 50: '+R.map(r=>f(r,0)).join(', ')+' m. E46 on snow after 3 s '+f(grip[0],0)+' km/h, wheelspin '+f(grip[1],2)+', without help '+f(wild[0],0)+' and '+f(wild[1],2))
}
// 9. A kerb of 14 cm at 40 km/h, straight and with one side only: a jolt, no jump, the car stays in hand.
{
 const both=make('golf4',40,{ground:(x,z)=>z<-10?.14:0});let kick=0,lift=0,move=0,shake=0;go(both,2,()=>[.2,0],c=>{kick=max(kick,c.kick);lift=max(lift,c.airLift);move=max(move,abs(c.heave));shake=max(shake,c.shake)})
 const one=make('golf4',40,{ground:(x,z)=>z<-10&&x>0?.14:0});let lean=0,travel=0;go(one,2,()=>[.2,0],c=>{lean=max(lean,abs(c.airRoll)+abs(c.roll));travel=max(travel,...c.drop.map(abs))})
 assert(kick>.4&&lift<.05&&move>.015&&shake>.8&&both.crashes>=1,'kerb '+[kick,lift,move,shake]);assert(abs(one.x)<1.2&&abs(one.yaw)<.12&&lean>.02&&travel>.008,'one side '+[one.x,one.yaw,lean,travel])
 log('kerb 14 cm','jolt '+f(kick,2)+', body moves '+f(move*100)+' cm on its springs, wheels leave the road by '+f(lift*100)+' cm. One side: leans '+f(lean*DEG)+' degrees, yaw '+f(one.yaw*DEG)+', single wheels travel '+f(travel*100)+' cm')
}
// 10. A crest: at 50 the wheels stay down, at 130 the car flies, lands on its springs and drives on.
{
 const hill=(x,z)=>14+1.5*cos(.11*min(PI/.11,abs(z+30))),run=v=>{const c=make('golf4',v,{ground:hill});let up=0,air=0,down=0,press=0;go(c,4,()=>[.3,0],c=>{up=max(up,c.airLift);if(c.airborne)air+=H;down=max(down,c.landing);press=min(press,c.heave)});return {up,air,down,press,c}}
 const slow=run(50),fast=run(130);assert(slow.up===0&&fast.up>1&&fast.air>.6&&fast.down>3&&fast.press<-.03&&!fast.c.airborne&&abs(fast.c.heave)<.02,'crest '+[slow.up,fast.up,fast.air,fast.down,fast.press])
 log('crest','50 km/h stays down, 130 km/h flies '+f(fast.up)+' m high for '+f(fast.air)+' s, lands with '+f(fast.down)+' m/s, springs '+f(-fast.press*100)+' cm')
}
// 11. A wall at 60 km/h, head on and at a shallow angle.
{
 const wall=(px)=>({probe:(x,z,yaw)=>{const s=sin(yaw),k=cos(yaw);for(const [a,b] of [[2.1,-.85],[2.1,.85],[-2.1,-.85],[-2.1,.85]]){const X=x+s*a+k*b,Z=z-k*a+s*b;if(px(X,Z))return {kind:'wall',x:X,z:Z,f:a,s:b}}return null}})
 const head=make('golf4',60,wall((X,Z)=>Z<-20));go(head,3,()=>[0,0]);const side=make('golf4',60,wall((X,Z)=>X>2));side.yaw=.18;go(side,1.4,()=>[.2,0])
 assert(!head.damage&&!head.dents&&abs(head.speed)<4&&head.z>-20.5,'head on '+[head.speed,head.z]);assert(side.speed>9,'along the wall '+side.speed)
 log('wall at 60 km/h','Along it: still '+f(side.speed*3.6,0)+' km/h')
}
// 12. The trunk road M-18 with its real heights at full speed: no hop, no wobble, a tap is a small correction.
{
 const line=[];for(const m of ['golf4','m4']){
  const c=make(m,0,{ground:(_,z)=>highwayLevel(3890-z)});let shake=0,air=0,yaw=0;const top=specOf(m).vt||250
  go(c,75,()=>[1,0]);const v=c.speed*3.6;go(c,4,()=>[1,0],c=>{shake=max(shake,c.shake);if(c.airborne)air+=H})
  const y0=c.yaw;go(c,.12,()=>[1,1]);go(c,1.5,()=>[1,0],c=>{yaw=max(yaw,abs(c.yaw-y0))});assert(v>185&&air===0&&yaw*DEG<3&&abs(c.slip)<.04,m+' full speed '+[v,air,yaw*DEG,c.slip,top])
  line.push(m+' '+f(v,0)+' km/h, a tap turns '+f(yaw*DEG)+' degrees')
 }
 log('trunk road',line.join('; '))
}
// The same drive at 30, 60 and 144 pictures a second: way, end speed and drawn pose agree.
{
 const drive=hz=>{const c=make('e46',0,{ground:(x,z)=>.6*sin(z*.05)});const k=[];for(let i=0,n=12*hz;i<n;i++){const t=i/hz;c.step(1/hz,t<5?1:t<6?-1:.8,t>=3&&t<3.5?1:t>=6&&t<7?-1:0,t>=7&&t<7.5);if((i+1)%hz===0)k.push([c.x,c.z,c.speed,c.yaw])}return {k,c}}
 const base=drive(60),end=base.c;let gap=0,way=0;for(let i=1;i<base.k.length;i++)way+=hypot(base.k[i][0]-base.k[i-1][0],base.k[i][1]-base.k[i-1][1])
 for(const hz of [30,144]){const o=drive(hz);o.k.forEach((a,i)=>{gap=max(gap,hypot(a[0]-base.k[i][0],a[1]-base.k[i][1]),abs(a[2]-base.k[i][2]))});assert(abs(o.c.speed-end.speed)<1e-6&&abs(o.c.sx-end.sx)<1e-6)}
 assert(gap<1e-6,'pictures change the way '+gap);log('30, 60, 144 FPS','after '+f(way,0)+' m and 12 s: difference '+gap.toExponential(1)+' m, end speed '+f(end.speed*3.6,2)+' km/h each')
 // An uneven clock moves the drawn car evenly: no step is longer than its time.
 const c=make('m4',120);let jerk=0,last=c.sz,rest=0;for(let i=0;i<600;i++){const dt=[.0069,.0083,.0121,.0168,.0071][i%5];c.step(dt,.3,0);if(i>30)jerk=max(jerk,abs((last-c.sz)/dt-c.speed));last=c.sz}
 assert(jerk<.2,'the picture stutters by '+jerk+' m/s')
}
// The camera: more lens with speed, back under power, near and down under brakes, up in the air late,
// the same at every frame rate, and no single picture that jumps.
{
 const film=(hz,calm)=>{
  const c=make('m4'),cam=carCamera({height:()=>0}),o={fov:[],back:[],nod:[],side:[],jump:0,turn:0};let old=null
  for(let i=0,n=10*hz;i<n;i++){const t=i/hz;c.step(1/hz,t<6?1:-1,t>=4&&t<4.5?1:t>=4.5&&t<5?-1:0);cam.follow(c,1/hz,{alt:3.33,calm})
   const p=[cam.back,cam.side,cam.fov,cam.y+cam.rise,cam.grade+cam.nod,cam.roll];if(old&&t>.1)o.jump=max(o.jump,abs(p[0]-old[0])*hz/20,abs(p[2]-old[2])*hz/120);old=p
   if((i+1)%(hz/2)===0){o.fov.push(cam.fov);o.back.push(cam.back);o.nod.push(cam.nod);o.side.push(cam.side)}}
  return o}
 const a=film(60),b=film(30),d=film(144),q=film(60,true);let gap=0;for(const o of [b,d])o.fov.forEach((v,i)=>{gap=max(gap,abs(v-a.fov[i]),abs(o.back[i]-a.back[i])*4)})
 assert(gap<1.2,'camera depends on the frame rate '+gap);assert(a.jump<1,'camera jumps '+a.jump)
 const fast=max(...a.fov),far=a.back[2],near=min(...a.back.slice(12,16)),dip=min(...a.nod.slice(12,16)),swing=max(...a.side.map(abs))
 assert(fast-61>14&&far>7.6&&near<far-1&&dip<-.012&&swing>.12,'camera '+[fast,far,near,dip,swing]);assert(max(...q.nod.map(abs))<.4*max(...a.nod.map(abs)),'calm view')
 log('camera','lens 61 to '+f(fast)+' degrees, distance '+f(far)+' m under power and '+f(near)+' m under brakes, dips '+f(-dip*DEG)+' degrees, swings out '+f(swing,2)+' m; 30 to 144 FPS differ by '+f(gap,2))
}
// What the wheels show: smoke and marks from the wheels that slide, spray in rain, snow, dust, soil.
{
 const cue=(c,i,w)=>wheelCue(c,i,w,{}),drift=go(go(make('e46',62),.55,(c,t)=>[0,1,t>.1]),2.5,slide(.42));const r=cue(drift,2),fr=cue(drift,0);assert(r.kind==='smoke'&&r.rate>8&&r.mark>.3&&fr.mark<r.mark,'drift marks '+[r.rate,r.mark,fr.mark])
 const calm=go(make('golf4',50),1,()=>[.3,0]);assert(cue(calm,0).rate===0&&cue(calm,3).mark===0);const wet=go(make('golf4',100,on('asphalt',1)),1,()=>[.3,0]);assert(cue(wet,2,{wet:1}).kind==='spray'&&cue(wet,2,{wet:1}).rate>12)
 const snow=go(make('golf4',50,on('asphalt',0,1)),1,()=>[.3,0]);assert(cue(snow,0,{snow:1}).kind==='snow'&&cue(snow,0,{snow:1}).mark>.2);const off=go(make('golf4',40,{...on('grass'),onRoad:()=>false}),1,()=>[1,0]);assert(cue(off,1).kind==='grass'&&cue(off,1).mark>.1)
 const p=wheelPoint(calm,1);assert(abs(p[0]-calm.sx-calm.spec.width*.79)<.05&&p[2]<calm.sz)
 const lock=make('zastava',70,{},0);go(lock,.5,()=>[0,0,true]);assert(cue(lock,2).mark>.3&&cue(lock,0).mark===0,'the handbrake marks the road behind only '+cue(lock,2).mark)
 log('wheels','drift: rear smoke '+f(r.rate,0)+' a second, mark '+f(r.mark,2)+' rear, '+f(fr.mark,2)+' front; spray at 100 km/h '+f(cue(wet,2,{wet:1}).rate,0)+' a second')
}
// Engine sound: revolutions fall evenly within a shift and never jump.
{
 const c=make('m4');let most=0,last=c.rpm,shifts=0,g=1;go(c,12,()=>[1,0],c=>{most=max(most,abs(c.rpm-last));last=c.rpm;if(c.gear!==g){shifts++;g=c.gear}});assert(shifts>3&&most<900,'revolutions jump by '+most)
 log('gears',shifts+' shifts in 12 s, largest step of the revolutions '+f(most,0)+' in 1/120 s')
}
console.log('PASS feel: town, brakes, slalom, sweep, drift, loss, wet, snow, kerb, crest, wall, trunk road, frame rates, camera, tyres')
