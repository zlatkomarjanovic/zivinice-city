// How the player's car drives. A simcade model in fixed steps of 1/120 s with four finer steps for
// the tyres inside, without rendering. SI units, +x east, +z south, yaw clockwise from north.
//
// The car is a body on four springs. Every wheel has its own ground under it, its own load, its
// own speed and its own slip:
//   load      spring, damper (bump and rebound), stabiliser, bump stop. Weight moves between the
//             wheels because the tyres push at the road and the middle of the mass lies above it.
//   slip      ratio (spinning or locked against rolling) and angle (the way it goes against the way
//             it points) share one curve that rises to a peak and falls behind it.
//   contact   a wheel that hangs carries nothing. All four in the air: the car flies.
// Understeer, oversteer, a locked axle, wheelspin, a drift and a spin are not made by hand here,
// they come out of these forces. What helps the driver stands in one place each: the steering
// filter for keys, ABS, traction control and the stability programme (c.assist).
//
// What stands in the way comes in three forms:
//   probe(x,z,yaw)       null or {kind,x,z,f,s}: a part of the car (f metres ahead, s to the
//                        right of its middle) is inside something that does not move
//   collision(x,z,yaw)   the same as a plain yes or no, for tests and tools
//   cars(h,body)         moves and hits other cars (car-bodies.js) once per step
import {specOf,torqueAt} from './car-specs.js'
import {slide as against,body as planar,rollStep} from './car-bodies.js'
const {sin,cos,tan,atan,atan2,abs,sign,hypot,exp,min,max,sqrt,PI}=Math
const clamp=(v,lo,hi)=>min(hi,max(lo,v)),lerp=(a,b,k)=>a+k*(b-a)
const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)}
export const H=1/120
const N=4,h=H/N,G=9.81,free=()=>false,paved=()=>true,flat=()=>0
// Share of the grip a tyre gives at a slip: up to a peak, then a fall. fall: how much is lost
// when it only slides. Snow and gravel lose less, wet asphalt more.
export const PEAK=.14,FALL=.22
const curve=(q,fall)=>q<1?q*(1.5-.5*q*q):1-fall*smooth(1,5,q)
export const slipCurve=(a,peak=PEAK,fall=FALL)=>sign(a)*curve(abs(a)/peak,fall)

// Ground against dry asphalt. [grip, lost when wet, lost under snow, how much it holds the wheels
// back, slip at the peak, fall behind it, roughness in metres]
export const GROUND={asphalt:[1,.24,.57,0,1,.22,.0011],gravel:[.72,.08,.3,.16,2,.1,.0065],grass:[.6,.15,.22,.34,1.8,.13,.011]}
export function groundGrip(kind,wet=0,snow=0,to={}){
 const g=GROUND[kind]||GROUND.asphalt,s=clamp(snow||0,0,1),w=clamp(wet||0,0,1)*(1-.6*s)
 to.grip=g[0]-g[1]*w-g[2]*s;to.soft=g[3]*(1+.3*w)+.11*s;to.kind=kind;to.wet=w;to.snow=s
 to.peak=lerp(g[4],2.1,s*.8);to.fall=lerp(g[5]+.07*w,.1,s);to.rough=g[6]+.0035*s
 return to
}
// A little more grip across than along at town speed, so that a corner can be taken with keys.
// On the open road it is the grip of the real tyre.
export const bite=v=>1.24-.26*smooth(9,32,v)
// What helps the driver, switched in the game: 0 nothing, 1 the car's own ABS and traction control
// with a stability programme that only catches big slides, 2 all of it, tight.
export const ASSIST=['Bez pomoći','Sport','Puna pomoć']
// The springs of a car follow from how far its body leans and dives (car-specs.js).
const known=new WeakMap()
function chassis(s){
 let q=known.get(s);if(q)return q
 const m=s.mass,L=s.base,w=s.width*.79,hc=s.hg*L,kp=m*hc/s.pitch,kr=m*hc/s.roll,total=min(kp/(L*L/4),m*150)
 const kf=total*s.front/2,kb=total*(1-s.front)/2,bars=max(.25*kr,kr-total*w*w)
 const mf=m*s.front/2,mb=m*(1-s.front)/2,f=(k,o)=>2*sqrt(k*o)
 const low=s.roll<.006
 q={m,L,w,hc,a:s.a,b:s.b,Ix:m*(.16+.36*w*w),Iy:m*s.k2*.96,Iz:m*s.k2,
  k:[kf,kf,kb,kb],rest:[mf*G,mf*G,mb*G,mb*G],bump:[f(kf,mf)*s.bump,f(kf,mf)*s.bump,f(kb,mb)*s.bump,f(kb,mb)*s.bump],
  rebound:[f(kf,mf)*s.rebound,f(kf,mf)*s.rebound,f(kb,mb)*s.rebound,f(kb,mb)*s.rebound],
  bar:[bars*s.bias/(4*w*w),bars*(1-s.bias)/(4*w*w)],
  droop:low?.075:.098,travel:low?.058:.078,stop:m*G*8,
  f:[s.a,s.a,-s.b,-s.b],s:[-w,w,-w,w],mid:-(L/2-s.a),
  // Turning parts, brought to the hub: a wheel, and the engine through the gears (per ratio²).
  wheel:.0075*m*s.radius*s.radius*1.05,engine:1.35*s.radius*s.radius,
  // Antilock brakes can be stronger than the tyre. Old ones are just as strong as a dry road
  // takes: full pressure on a wet one locks the wheels.
  brake:(s.abs?s.brake*12.25:s.grip*G*.89)*m*s.radius,share:clamp(s.front+s.hg*(s.abs?.94:s.grip*.87)+(s.abs?0:.018),.45,.87)}
 known.set(s,q);return q
}
// Numbers of one moment that a picture needs, kept twice to draw between two steps.
const X=0,Z=1,YAW=2,Y=3,PITCH=4,ROLL=5,HEAVE=6,BP=7,BR=8,CAM=9,DROP=10,TURN=14,STEER=18,SIZE=19
export function createCar({collision=free,probe=null,surface=null,onRoad=paved,ground=flat,strike,cars=null,spec=specOf('m4',{base:2.857,length:2.38,width:1.02,radius:.34})}={}){
 let remaining=0,direction=1,hold=0,lastInput=0,cooldown=0,pedal=0,lastHit=null,pressure=0
 let restUp=0,shiftAt=0,since=9,boost=0,stuck=0,uOut=0,vOut=0,over9=0,fresh=true,tick=0,offFor=0,flying=0,thud=0,tcCut=1,seat=0,wheel=0,calm=0
 // The body: height of the middle of its mass above where it rests, its nose and its lean.
 let y=0,yv=0,th=0,thv=0,ph=0,phv=0,axF=0,ayF=0,gp=0,gr=0,Q=chassis(spec)
 const f4=()=>new Float64Array(4)
 const om=f4(),al=f4(),load=f4(),raw=f4(),gf=f4(),gv=f4(),off=f4(),mu=f4(),peak=f4(),fall=f4(),soft=f4(),climb=f4(),absK=f4(),kap=f4(),rho=f4(),esc=f4(),turnW=f4(),drv=f4(),brk=f4(),hang=f4(),rub=f4()
 const was=new Float64Array(SIZE),now=new Float64Array(SIZE)
 const on={grip:1,soft:0,peak:1,fall:FALL,rough:0,kind:'asphalt',wet:0},beside={grip:.62,soft:.38,peak:1.8,fall:.13,rough:0,kind:'grass',wet:0}
 const B=planar({})
 const at=probe||((x,z,yaw)=>collision(x,z,yaw)?{kind:'wall',x,z,whole:true}:null)
 // Per wheel, front left, front right, rear left, rear right: load in N, slip against the peak,
 // height above the ground, angle, ground under it. For marks, smoke, sound and the drawn wheels.
 const c={reset,step,use,spec,events:0,assist:1,kerb:null,placed:true,load4:load,slip4:rho,skid4:rub,drop:new Float64Array(4),turns:new Float64Array(4),air4:hang,soft4:soft}
 // Another car under the same driver.
 function use(next){c.spec=spec=next;Q=chassis(next);return c}
 function reset(x=0,z=0,yaw=0){
  remaining=0;pedal=0;lastHit=null;direction=1;hold=0;lastInput=0;cooldown=0;pressure=0
  shiftAt=0;since=9;boost=0;stuck=0;uOut=vOut=0;over9=0;fresh=true;tick=0;offFor=flying=thud=0;tcCut=1;seat=0;wheel=0;calm=0
  yv=th=thv=ph=phv=axF=ayF=gp=gr=0
  for(const a of [om,al,off,climb,kap,rho,esc,turnW,drv,brk,hang,rub,gv,soft])a.fill(0)
  absK.fill(1);mu.fill(1);peak.fill(1);fall.fill(FALL);load.set(Q.rest)
  restUp=0
  Object.assign(c,{over:0,overV:0,x,z,yaw,cameraYaw:yaw,speed:0,u:0,v:0,r:0,steer:0,
   airborne:false,airPitch:0,airRoll:0,verticalSpeed:0,rideHeight:0,landing:0,wheelAngle:0,wheelAngleR:0,roll:0,pitch:0,heave:0,drifting:false,slip:0,braking:false,handbrake:0,
   onRoad:true,soft:0,impact:0,gear:1,grade:0,grip:1,airLift:0,smash:0,surface:'asphalt',
   rpm:spec.idle,load:0,throttle:0,boost:0,shifting:false,squeal:0,squealF:0,squealR:0,spin:0,axs:0,ays:0,ax:0,ay:0,crash:0,crashes:0,scrape:0,shake:0,kick:0,
   understeer:0,oversteer:0,unsettled:0,abs:false,tc:false,esc:false,sx:x,sz:z,syaw:yaw})
  stand(x,z,yaw);record(now);was.set(now);show(0)
  return c
 }
 // Puts the body on its springs over the ground at a place.
 function stand(x,z,yaw){
  const s=sin(yaw),k=cos(yaw),L=Q.L/2
  for(let i=0;i<4;i++){const f=i<2?L:-L,q=Q.s[i],g=under(x+s*f+k*q,z-k*f+s*q);raw[i]=gf[i]=Number.isFinite(g)?g:0}
  plane();th=gp;ph=gr;y=(gf[0]+gf[1]+gf[2]+gf[3])/4+(Q.L/2-Q.a)*gp;yv=thv=phv=0;off.fill(0)
 }
 // Slopes of the ground plane under the wheels.
 function plane(){gp=(gf[0]+gf[1]-gf[2]-gf[3])/(2*Q.L);gr=(gf[1]+gf[3]-gf[0]-gf[2])/(4*Q.w)}
 // The road, and beside it the pavement when the game tells its height (c.kerb).
 function under(x,z){
  const g=ground(x,z);if(!c.kerb)return g
  const p=c.kerb(x,z);return p>g&&p<g+.42?p:g
 }
 function step(seconds,throttle=0,steering=0,brake=false){
  if(!(seconds>0))seconds=0
  remaining+=min(seconds,.1)
  if(!Number.isFinite(throttle))throttle=0
  if(!Number.isFinite(steering))steering=0
  while(remaining+1e-10>=H){
   was.set(now)
   advance(clamp(throttle,-1,1),clamp(steering,-1,1),!!brake)
   record(now);remaining-=H
  }
  // The picture shows the car between the last two steps, so it moves evenly at any frame rate.
  if(remaining<1e-9)remaining=0
  show(clamp(remaining/H,0,1))
  return c
 }
 function record(o){
  const {L,w}=Q,mid=y+Q.mid*th
  // Where the wheels stand, or hang when the ground is gone.
  let p=0,q=0,m=0
  for(let i=0;i<4;i++){const e=hang[i]>0?gf[i]+hang[i]:gf[i];drv[i]=e;m+=e;p+=i<2?e:-e;q+=i&1?e:-e}
  m/=4;p/=2*L;q/=4*w
  o[X]=c.x;o[Z]=c.z;o[YAW]=c.yaw;o[Y]=m;o[PITCH]=atan(p);o[ROLL]=atan(q)
  o[HEAVE]=clamp(mid-m,-.13,.13);o[BP]=clamp(th-o[PITCH],-.2,.2);o[BR]=clamp(ph-o[ROLL],-.3,.3);o[CAM]=c.cameraYaw
  for(let i=0;i<4;i++){o[DROP+i]=clamp(drv[i]-m-(i<2?L/2:-L/2)*p-Q.s[i]*q,-.16,.16);o[TURN+i]=turnW[i]}
  o[STEER]=c.steer
 }
 function show(t){
  const e=i=>was[i]+(now[i]-was[i])*t
  c.sx=e(X);c.sz=e(Z);c.syaw=e(YAW);c.rideHeight=e(Y);c.airPitch=e(PITCH);c.airRoll=e(ROLL)
  c.heave=e(HEAVE);c.pitch=e(BP);c.roll=e(BR);c.view=e(CAM);c.wheelsAt=e(STEER)
  for(let i=0;i<4;i++){c.drop[i]=e(DROP+i);c.turns[i]=e(TURN+i)%(2*PI)}
  c.wheelAngle=c.turns[0];c.wheelAngleR=c.turns[2]
 }
 function gearbox(vWheel,spun,thr,sliding,brake){
  since+=H;if(shiftAt>0)shiftAt=max(0,shiftAt-H)
  if(direction<0){c.gear=-1;return spec.ratio[0]*.96}
  if(c.gear<1||vWheel<.6&&!thr)c.gear=1
  const n=spec.gears,ratio=spec.ratio,rpm=g=>vWheel/spec.radius*ratio[g-1]*30/PI
  if(!shiftAt&&since>.32){
   const up=spec.redline*(thr>.82?.972:.43+.5*thr),down=spec.redline*(brake?.44:sliding?.3:.2+.4*thr)
   const now=rpm(c.gear),turning=max(now,spun/spec.radius*ratio[c.gear-1]*30/PI)
   over9=turning>spec.redline*.99?over9+H:0
   // In a slide the gear stays, a shift would let go of the rear axle.
   if(c.gear<n&&!brake&&(now>up&&(!sliding||now>spec.redline*.97)||over9>.45&&rpm(c.gear+1)>spec.idle*1.1)){c.gear++;shiftAt=spec.shift;since=0;over9=0}
   else if(c.gear>1&&now<down&&rpm(c.gear-1)<spec.redline*(c.gear===2?.6:sliding?.75:.9)){
    let g=c.gear-1
    // Kick down goes straight to the gear that pulls.
    while(g>1&&thr>.82&&rpm(g)<spec.redline*.5&&rpm(g-1)<spec.redline*(g===2?.58:.86))g--
    c.gear=g;shiftAt=spec.shift*.8;since=0
   }
  }
  return ratio[c.gear-1]
 }
 // ---- what is under the four wheels ----
 function take(to,from,road){
  if(!from){to.grip=road?1:.62;to.soft=road?0:.38;to.kind=road?'asphalt':'grass';to.peak=road?1:1.8;to.fall=road?FALL:.13;to.rough=0;to.wet=0;return}
  to.grip=from.grip;to.soft=from.soft;to.kind=from.kind;to.peak=from.peak??1;to.fall=from.fall??FALL;to.rough=from.rough||0;to.wet=from.wet||0
 }
 function sense(x,z,yaw,speed){
  // How fast a wheel can rise or fall: with the slope it is on, and an edge on top of that. The
  // tyre rolls over a kerb in about a twentieth of a second.
  const s=sin(yaw),k=cos(yaw),L=Q.L/2,most=(abs(gp)*speed*1.15+min(3.1,.5+.45*speed))*H
  let away=0,jump=0
  // The kind of ground changes slowly, the search for a path in the grass is not cheap.
  if(tick++%6===0){take(on,surface?.(x,z,true),true);take(beside,surface?.(x,z,false),false)}
  let roads=0
  for(let i=0;i<4;i++){
   const f=i<2?L:-L,q=Q.s[i],wx=x+s*f+k*q,wz=z-k*f+s*q,road=onRoad(wx,wz),o=road?on:beside
   if(road)roads++
   // Standing water lifts a fast tyre.
   const float=o.wet>.3?1-.24*o.wet*smooth(21,40,speed):1
   mu[i]=lerp(mu[i],o.grip*float,.16);peak[i]=lerp(peak[i],o.peak,.16);fall[i]=lerp(fall[i],o.fall,.16);soft[i]=lerp(soft[i],o.soft,.12)
   let g=under(wx,wz);if(!Number.isFinite(g))g=raw[i]
   // The floor of another level (bridge, underpass, garage) is no cliff: the car goes over to it
   // when all wheels are there.
   if(abs(g-raw[i])>.9&&!(c.airborne&&g<raw[i]))off[i]-=g-raw[i]
   raw[i]=g;g+=off[i]
   if(off[i]){away++;jump+=off[i]}
   if(o.rough)g+=o.rough*(sin(wx*2.9+wz*.7)*.5+sin(wz*3.7-wx*1.3)*.35+sin((wx+wz)*6.3)*.18)
   // A tyre rolls over an edge, it does not jump up on it.
   // One that hangs in the air has nothing to roll over and meets the road where it is.
   const gap=g-gf[i],go=hang[i]>.03?clamp(gap,-.4,.4):clamp(gap,-most,most)
   climb[i]=gap>most+.012&&!off[i]?min(1,gap*9):0
   gv[i]=go/H
  }
  if(away){
   offFor+=H;const mean=jump/4
   if(away===4&&max(...off)-min(...off)<.3||offFor>.4){
    y-=mean;now[Y]-=mean;was[Y]-=mean
    for(let i=0;i<4;i++){gf[i]=raw[i];gv[i]=0;off[i]=0}
    offFor=0
   }
  }else offFor=0
  c.onRoad=roads>=2;const m=c.onRoad?on:beside
  c.surface=m.kind;c.grip=(mu[0]+mu[1]+mu[2]+mu[3])/4;c.soft=(soft[0]+soft[1]+soft[2]+soft[3])/4
 }
 function advance(input,turn,hand){
  let {x,z,yaw,u,v,r}=c
  const {m,L,w,hc,a,b}=Q,R=spec.radius,help=c.assist
  cooldown-=H
  c.smash*=exp(-H*4.6);c.crash*=exp(-H*9);c.landing*=exp(-H*10);c.kick*=exp(-H*9);thud-=H
  // On its side or its roof the car only slides, and after a while it is put on its wheels again.
  const lying=rollStep(c,H)
  if(lying&&abs(c.overV)<.05&&abs(c.speed)<.6){restUp+=H;if(restUp>2.4){c.overV=-sign(c.over)*(abs(c.over)>2?6.4:3.3);restUp=0}}else restUp=0
  // Somebody else gave the car a new speed: the wheels already turn with it.
  if(abs(u-uOut)>.6||abs(v-vOut)>.6){for(let i=0;i<4;i++){om[i]=u/R;al[i]=0}if(!c.airborne)yv+=gp*(u-uOut)}
  const speed=hypot(u,v),forward=abs(u),way=u<0?-1:1
  sense(x,z,yaw,speed);plane()
  const grip=c.grip,g=spec.g*grip
  if(abs(input)<.04)input=0
  turn=sign(turn)*max(0,(abs(turn)-.028)/.972)
  if(lastHit){
   const d=hypot(x-lastHit.x,z-lastHit.z)
   if(d>18||d>.53&&(sign(input)!==lastHit.pedal||abs(turn)>.12))lastHit=null
  }
  // The opposite pedal brakes, then selects reverse or first after a short hold.
  // A fresh press at a stop selects either gear immediately. Holding the
  // brake through a stop leaves a short window to release it. Never shift
  // across a sideways slide just because longitudinal speed passed zero.
  const requested=sign(input)
  if(!input||requested===direction||speed>=.23||hand||c.airborne)hold=0
  else{
   hold+=H
   if(hold>(help===2?.26:.16)||speed<.08&&requested!==lastInput){
    direction=requested;hold=shiftAt=pedal=pressure=0;tcCut=1
   }
  }
  lastInput=requested
  const stopping=input!==0&&sign(input)!==direction
  // A key is only on or off. The foot behind it needs a moment.
  pedal=stopping||!input?lerp(pedal,0,1-exp(-H*24)):lerp(pedal,abs(input),1-exp(-H*13))
  if(pedal<.002)pedal=0
  c.braking=stopping||hand
  c.handbrake=lerp(c.handbrake,Number(hand),hand?.1:.12)
  if(c.handbrake<.004)c.handbrake=0
  const hb=c.handbrake
  // Slip angle of the rear axle: how far the tail is out. Against the turn it is negative.
  const tail=forward>1.2||abs(v)>1.2?atan2(v-b*r,max(forward,2.5)):0,beta=atan2(v,max(forward,2.5))
  const sliding=abs(tail)>.17&&speed>4,caught=turn*tail>.02

  // ---- engine and gears ----
  const back=spec.rear,axleF=(om[0]+om[1])*.5,axleR=(om[2]+om[3])*.5,turnV=max(0,((1-back)*axleF+back*axleR)*direction*R)
  const ratio=gearbox(forward,turnV,pedal,sliding,stopping),coupled=turnV/R*ratio*30/PI
  const launch=spec.idle+(spec.redline*.44-spec.idle)*pedal
  const engine=max(spec.idle,launch,coupled),cut=shiftAt>0
  boost=lerp(boost,pedal>.2&&engine>spec.redline*.16?min(1,pedal*2.4):0,1-exp(-H/(pedal>boost?max(.02,spec.lag):.12)))
  const charge=spec.lag?.58+.42*boost:1,limited=clamp((spec.redline*1.012-coupled)/(spec.redline*.02),0,1)
  const fade=clamp((spec.top/3.6+1.2-forward)/2.4,0,1)*(direction<0?clamp((10-forward)/2,0,1):1)
  // Traction control holds the power back while a driven wheel spins. In the middle setting a
  // rear driven car may step out, and a driver who catches it with the wheel keeps the power.
  const mean=i=>(kap[i]*(load[i]+80)+kap[i+1]*(load[i+1]+80))/(load[i]+load[i+1]+160),spun=max(back<1?mean(0):0,back?mean(2):0)
  const guard=help===2||help&&spec.tc>=.3,antilock=help===2||help&&spec.abs
  if(guard){
   const wide=help===1&&back>.5&&pedal>.5?sliding?caught?.55:.3*(1-smooth(.22,.42,abs(tail))):.13*smooth(.55,.95,abs(turn))*smooth(26,14,forward):0,lim=spec.kp*(help===2?1.1:1.25+1.6*(1-spec.tc))*(peak[0]+peak[2])*.5+wide
   tcCut=clamp(tcCut+(spun>lim?-H*(9+60*min(.5,spun-lim)):H*4.5),.06,1)
  }else tcCut=1
  c.tc=guard&&tcCut<.8&&pedal>.1&&speed>.8
  // Reserve grip on the driven axle as the corner tightens. Ease back
  // onto power as lateral load falls. Sport retains its power slides.
  const corner=help===2&&!hand?smooth(3,8,speed)*smooth(.42,.99,abs(ayF)/max(1,g*bite(speed))):0
  const pull=1-corner*(.28+.4*back)
  const drive=cut||stopping?0:pedal*torqueAt(spec,engine)*charge*limited*fade*ratio*.89*tcCut*pull*(1-hb)
  // A closed throttle lets the engine slow the car, more in a low gear.
  const lift=pedal<.06&&!cut&&!stopping&&forward>.6&&hb<.5?(.05+.13*min(1,engine/spec.redline))*spec.torque*ratio:0
  // Within the time of a shift the engine falls (or climbs) evenly to the speed of the next gear.
  if(cut&&direction>0)c.rpm+=(clamp(coupled,spec.idle,spec.redline*1.02)-c.rpm)*H/(shiftAt+H)
  else c.rpm=lerp(c.rpm,clamp(engine,spec.idle,spec.redline*1.02),1-exp(-H*(coupled>launch?34:11)))
  c.load=lerp(c.load,cut?.05:stopping?0:pedal*(.35+.65*tcCut),1-exp(-H*22));c.throttle=pedal;c.boost=boost;c.shifting=cut
  const inertia=Q.wheel+0,carried=Q.engine*ratio*ratio*(cut||stopping||hb>.5?0:1)
  const IF=inertia+carried*(1-back)*.5,IR=inertia+carried*back*.5

  // ---- brakes ----
  // Pressure builds over several steps and goes at once when the driver lifts.
  // Without antilock the foot gives way a little in a bend.
  const push=abs(input)*(antilock||!help?1:1-.3*abs(turn))
  pressure=stopping?lerp(pressure,push,1-exp(-H*(push>pressure?26:51))):lerp(pressure,0,1-exp(-H*51))
  if(pressure<.002)pressure=0
  const straight=clamp(1-abs(turn)*5,0,1)*(sliding?0:1),help2=hb*straight*.24*Q.brake
  brk[0]=brk[1]=(pressure*Q.brake+help2)*Q.share*.5;brk[2]=brk[3]=pressure*Q.brake*(1-Q.share)*.5
  const lock=hb*hb*Q.rest[2]*R*1.65*spec.grip

  // ---- steering ----
  // Speed takes angle away: a full key asks for what the bend needs at the limit of the grip and
  // a little more. When the tail is out, the key against it points the wheels where the car
  // really goes and beyond, and without a key the wheels find half of that way by themselves.
  // How much the car looks after the driver: all of it with full help. In the middle setting less
  // in a car without a stability programme, and less and less above 100 km/h.
  const aid=help===2?1:help?(spec.esc?.92:.5)*lerp(1,.3,smooth(27,44,speed)):0
  const lat=max(1.5,(help?g:spec.g)*bite(speed)),full=min(.6,L*lat/max(1,u*u)+spec.ap*lerp(1,(peak[0]+peak[1])*.5,.7)*.62)
  // A key is all or nothing, hands are not: at speed the wheel is wound on over a third of a
  // second, so a tap is a small correction. It comes back faster than it goes.
  const quick=smooth(8,36,forward),counter=turn*tail>.02,correcting=turn*c.steer<0||counter
  const unwinding=abs(turn)<abs(wheel)||turn*wheel<0||counter
  const street=help===2&&!hand
  const sweep=street?.085+.085*smooth(1,6,forward)+.14*smooth(7,26,forward):.065+.3*quick
  const wind=unwinding?1/(street?.043+.036*quick:.06+.06*quick):1/sweep
  wheel+=clamp(turn-wheel,-wind*H,wind*H)
  // Between two taps of a drift the wheels wait. Hands off for longer: they bring the car straight.
  calm=turn?0:calm+H
  const out=sign(tail)*max(0,abs(tail)-spec.ap*.55)*(direction>0&&u>0?smooth(3,7,speed):0),same=turn*out>0
  const own=help===2?.9:help?.74:.5,follow=turn&&same?1:!turn?lerp(.6,1.05,aid*(help===1&&back>.5&&pedal>.5?lerp(.4,1,smooth(.35,.95,calm)):1)):help?own*lerp(help===2?.85:.6,1.4,smooth(.2,.42,abs(tail))):own*.5
  // The more the tail is out, the less a key into the bend is believed, but with no help at all.
  // In a slide the key only asks for a little more or less around that balance.
  const span=lerp(full,min(full,same?.08:.19),smooth(.1,.3,abs(out)))
  // Fine corrections on a tap, full lock when parking. At road speed
  // leave some tyre capacity for braking and steering out of a bend.
  const range=street?1-(u<0?.38*smooth(2,8,forward):.14*smooth(5,14,forward)):1
  let want=clamp(wheel*lerp(street?.43:help===2?.53:.72,1,abs(wheel))*span*range+out*follow,-.74,.74)
  // Hands feel when the front starts to push and turn no further into it, a key does not. How far
  // past the peak of the tyre it may go depends on the help.
  if(turn&&u>4){const go=atan2(v+a*r,u),far=spec.ap*(peak[0]+peak[1])*.5*(help===2?1.2:help?1.5:2.6)*lerp(1.6,1,smooth(4,8,u));want=turn>0?min(want,max(go+far,-.5)):max(want,min(go-far,.5))}
  const release=street&&(correcting||!turn)
  const response=release?34:correcting?26:!turn?22:lerp(24,17,quick),rate=release?lerp(6.2,3.2,quick):lerp(4.4,correcting?2.8:1.9,quick)
  c.steer+=clamp((want-c.steer)*(1-exp(-H*response)),-rate*H,rate*H)
  const d=c.steer
  // In a tight bend the inner wheel turns more than the outer one, as the steering rods make it.
  const td=tan(d),dl=atan(td/(1+w*td/L)),dr=atan(td/(1-w*td/L)),sl=sin(dl),cl=cos(dl),sr=sin(dr),cr=cos(dr)

  // ---- stability programme ----
  // It brakes one wheel: outside at the front when the tail comes, inside at the back when the
  // front does not follow. The middle setting waits until the slide is large.
  esc.fill(0);c.esc=false
  const wanted=clamp(u*tan(d)/L,-lat/max(1,forward),lat/max(1,forward))
  if((help===2||help&&spec.esc)&&speed>6&&u>0&&hb<.3){
   const edge=help===2?.075:.24,turnTail=smooth(edge,edge+.12,abs(tail))*(tail*r<0?1:.25)*(help===1&&back>.5&&pedal>.6?caught?.2:.35+.75*smooth(.28,.46,abs(tail)):1)
   const lazy=help===2?smooth(.16,.5,abs(wanted-r))*(abs(wanted)>abs(r)?1:0)*.4:0
   if(turnTail>.02){esc[r>0?0:1]=turnTail*(help===2?.8:.62)*load[r>0?0:1]*R*mu[0]*spec.grip;c.esc=turnTail>.2}
   if(lazy>.02){esc[wanted>0?3:2]=lazy*load[wanted>0?3:2]*R*mu[2]*spec.grip}
  }

  // A slide grows and dies a little slower than in a bare model, so that a person with keys and
  // a screen has the time that a driver takes from the seat. It changes no direction by itself.
  const ease=lerp(1.1,turn?2.5:3.4,aid)*smooth(.08,.28,abs(tail))*(direction>0&&u>0?smooth(4,8,speed):0)*(hb>.3?.35:1)

  // ---- four finer steps: springs, tyres, wheels ----
  const s0=sin(yaw),k0=cos(yaw);let vx=u*s0+v*k0,vz=-u*k0+v*s0,psi=yaw,axS=0,ayS=0,contact=0,fell=0
  const cda=.5*1.2*spec.cda/m,res=.12+2.2*c.soft,mb=bite(speed),sport=(1-back)
  const lsdR=back?max(spec.lsd,guard?.32:0):0,lsdF=sport&&guard?.32:0
  const steady=speed<.12&&(!input||stopping||hand)
  c.abs=false
  const wasAir=c.airborne
  for(let n=0;n<N;n++){
   const sy=sin(psi),cy=cos(psi);u=vx*sy-vz*cy;v=vx*cy+vz*sy
   let Fx=0,Fy=0,Mz=0,Mp=0,Mr=0,Fn=0,many=0
   // Compression of each spring, positive when pressed.
   for(let i=0;i<4;i++){gf[i]+=gv[i]*h;hang[i]=0}
   // A locking differential takes from the wheel that spins and gives to its neighbour, more than
   // the bend itself asks for. Traction control does the same with the brake, on any axle.
   const bend=-r*2*w/R,lockR=lsdR&&hb<.5?clamp((om[2]-om[3]+bend)*.35,-1,1)*lsdR*(abs(drive*back)*.85+60*m/1500):0
   const lockF=lsdF?clamp((om[0]-om[1]+bend)*.35,-1,1)*lsdF*abs(drive*sport)*.85:0
   const p0=gf[0]-(y+a*th-w*ph),p1=gf[1]-(y+a*th+w*ph),p2=gf[2]-(y-b*th-w*ph),p3=gf[3]-(y-b*th+w*ph)
   for(let i=0;i<4;i++){
    const press=i===0?p0:i===1?p1:i===2?p2:p3,mate=i===0?p1:i===1?p0:i===2?p3:p2,front=i<2,fi=Q.f[i],si=Q.s[i]
    if(press<-Q.droop||lying){
     // It hangs. The wheel turns on by itself.
     hang[i]=lying?0:-Q.droop-press;load[i]=0;rho[i]*=.99;kap[i]=0
     const T=front?drive*(1-back)*.5*direction:drive*back*.5*direction
     om[i]=clamp(om[i]+T*h/(front?IF:IR),-190,190)
     const stop=(brk[i]*absK[i]+(front?0:lock))*h/inertia;om[i]=abs(om[i])<=stop?0:om[i]-sign(om[i])*stop
     continue
    }
    const pv=gv[i]-(yv+fi*thv+si*phv),q=abs(pv),dv=sign(pv)*(q<.32?q:.32+(q-.32)*.3)
    let F=Q.rest[i]+Q.k[i]*press+Q.bar[front?0:1]*(press-max(-Q.droop,mate))+(pv>0?Q.bump[i]:Q.rebound[i])*dv
    if(press>Q.travel){const e=press-Q.travel;F+=Q.stop*(e+e*e*16)*(pv>0?1:.3)}
    F=max(0,F)*min(1,(press+Q.droop)/.022)
    load[i]=F;Fn+=F;many++
    // ---- the tyre ----
    const c1=i===0?cl:i===1?cr:1,s1=i===0?sl:i===1?sr:0,uw=u-r*si,vw=v+r*fi,ul=uw*c1+vw*s1,vl=vw*c1-uw*s1,low=max(abs(ul),2.6)
    al[i]+=(vl/low-al[i])*min(1,h*(abs(ul)+4)/.3)
    const grit=spec.grip*mu[i]*clamp(1-spec.wear*(F/(m*G*.25)-1),.62,1.16)*(front?1:spec.tail),X1=min(F,m*G*.62)*grit,kp=spec.kp*peak[i],ap=spec.ap*peak[i],sy1=al[i]/ap
    // The power, split by the differential. A locked one takes from the faster wheel.
    let T=front?drive*sport*.5:drive*back*.5;T*=direction
    if(lift)T-=sign(om[i])*(front?lift*sport:lift*back)*.5*min(1,abs(om[i])*.5)
    T+=i===0?-lockF:i===1?lockF:i===2?-lockR:lockR
    // Antilock: the pressure of this wheel falls before it stands still.
    let stop=brk[i]+esc[i]
    if(antilock&&(brk[i]>0||esc[i]>0)){
     // Slip is stored in gear direction, not world direction.
     const deep=-kap[i]*direction*way
     absK[i]=clamp(absK[i]+h*(speed>1.6?clamp((1.12-deep/kp)*26,-34,14):14),.05,1);if(absK[i]<.9&&brk[i]>0&&speed>2)c.abs=true
     stop*=absK[i]
    }else absK[i]=min(1,absK[i]+h*8)
    if(!front)stop+=lock
    const I=front?IF:IR
    let k1=(om[i]*R-ul)/low,q1=k1/kp,rh=hypot(q1,sy1),cv=rh>1e-6?curve(rh,fall[i])/rh:1.5
    // Implicit in the speed of the wheel: the tyre is far stiffer than the step is short.
    // A wheel held by the handbrake keeps some of its way: the tail comes round, it does not snap.
    if(!front&&hb&&q1*way<-4.5){rh=hypot(4.5,sy1);cv=curve(rh,fall[i])/rh;q1=-4.5*way}
    const stiff=X1*cv/kp/low*R*R,Fs=X1*cv*q1
    let next=om[i]+h*(T-Fs*R)/(I+h*stiff)
    const hold=stop*h/(I+h*stiff);next=abs(next)<=hold?0:next-sign(next)*hold
    om[i]=clamp(next,-400,400)
    k1=(om[i]*R-ul)/low;q1=k1/kp;if(!front&&hb)q1=way>0?max(q1,-4.5):min(q1,4.5);rh=hypot(q1,sy1);cv=rh>1e-6?curve(rh,fall[i])/rh:1.5
    kap[i]=clamp(k1,-3,3)*(direction<0?-1:1);rho[i]=rh
    const fl=X1*cv*q1,ft=-X1*mb*cv*sy1
    let X2=fl*c1-ft*s1,Y2=fl*s1+ft*c1
    // An edge in the way takes speed, and on one side only it pulls at the car.
    if(climb[i]&&speed>.4)X2-=way*F*.5*climb[i]
    Fx+=X2;Fy+=Y2;Mz+=fi*Y2-si*X2;Mp+=F*fi;Mr+=F*si
   }
   contact+=many
   const share=Fn/m
   let ax=Fx/m-share*gp-cda*u*speed,ay=Fy/m-share*gr-cda*v*speed
   axS+=ax+share*gp;ayS+=ay+share*gr
   vx+=(ax*sy+ay*cy)*h;vz+=(-ax*cy+ay*sy)*h;r+=(Mz/Q.Iz+(ease&&many>2?ease*(ay/max(6,speed)-r):0))*h;psi+=r*h
   yv+=(share-G)*h;thv+=(Mp+Fx*hc)/Q.Iy*h;phv+=(Mr+Fy*hc)/Q.Ix*h
   // In the air the body keeps turning as it left the road, and the wind holds it a little to its way.
   if(!many&&!lying){thv+=((clamp(yv/max(9,abs(u)),-.4,.4)*.7*way-th)*2.2-thv*1.1)*h;phv-=(ph*1.6+phv*.9)*h}
   y+=yv*h+(many?0:.5*G*h*h);th+=thv*h;ph+=phv*h
  }
  const touch=contact/(4*N);axS/=N;ayS/=N
  const s=sin(psi),k=cos(psi);u=vx*s-vz*k;v=vx*k+vz*s
  // Rolling, and mud and grass that hold the wheels.
  const resist=(lying?5.4:(res+(input?0:.12))*touch)*H,moving=hypot(u,v)
  if(lying||!touch&&!c.airborne){const e=moving>resist?1-resist/moving:0;u*=e;v*=e;r*=exp(-H*1.6)}
  else u=sign(u)*max(0,abs(u)-resist)
  if((stopping||hand)&&u*way<=0&&abs(u)<.4)u=0
  if(steady&&touch>.5){u=v=r=0;om.fill(0);al.fill(0)}
  // The body never sinks through the road, and a wreck lies on it.
  if(lying){y=(gf[0]+gf[1]+gf[2]+gf[3])/4;yv=0;th=gp;ph=gr;thv=phv=0}
  else for(let i=0;i<4;i++){
   const deep=gf[i]-(y+Q.f[i]*th+Q.s[i]*ph)-.135
   if(deep>0){const q=yv+Q.f[i]*thv+Q.s[i]*phv;fell=max(fell,-q);y+=deep*.5;const up=min(gv[i],abs(gp)*speed+.5);if(q<up)yv+=(up-q)*.6}
  }
  if(!Number.isFinite(y+yv+th+thv+ph+phv+u+v+r)){stand(x,z,yaw);u=v=r=0;om.fill(0);al.fill(0)}
  // Two wheels in the air and still going over: from here it falls on its side.
  if(!lying&&!c.over&&touch>0&&abs(ph-gr)>.5){c.over=ph-gr;c.overV=phv;ph=gr;phv=0}
  flight(touch,wasAir,speed)
  c.r=clamp(r,-4.5,4.5);r=c.r

  // ---- the world ----
  const S=sin(yaw),K=cos(yaw),cs=cos(psi-yaw),sn=sin(psi-yaw)
  // The speed is kept against the road, the body turned under it.
  B.x=x;B.z=z;B.yaw=yaw;B.vx=(u*cs-v*sn)*S+(u*sn+v*cs)*K;B.vz=-(u*cs-v*sn)*K+(u*sn+v*cs)*S;B.r=(psi-yaw)/H;if(steady&&touch>.5)B.r=0
  B.mass=m;B.k2=spec.k2;B.length=spec.length;B.width=spec.width
  const turned=B.r
  c.impact*=.91;c.scrape*=.9
  stuck=0
  against(B,H,at,hitWall)
  if(B.stuck)stuck=1
  if(cars)cars(H,B,c)
  // What a hit did to the turning counts, else the last of the fine steps does.
  const nextYaw=c.yaw=B.yaw;c.x=B.x;c.z=B.z;c.r=B.r===turned?r:B.r
  c.u=B.vx*sin(nextYaw)-B.vz*cos(nextYaw);c.v=B.vx*cos(nextYaw)+B.vz*sin(nextYaw)
  if(abs(c.u)<1e-7)c.u=0
  if(abs(c.v)<1e-9)c.v=0
  uOut=c.u;vOut=c.v
  c.speed=hypot(c.u,c.v)*(c.u<0?-1:1)
  c.slip=atan2(c.v,max(2,abs(c.u)));c.ax=axS;c.ay=ayS;axF=lerp(axF,axS,.1);ayF=lerp(ayF,ayS,.1);c.axs=axF;c.ays=ayF
  c.grade=lerp(c.grade,clamp(gp,-.32,.32),.15)
  const rear=abs(atan2(c.v-c.r*b,max(2,abs(c.u)))),nose=abs(atan2(c.v+c.r*a,max(2,abs(c.u)))-c.steer)
  c.drifting=touch>.3&&!lying&&c.speed>5&&rear>(c.drifting?.13:.2)*max(1,(peak[2]+peak[3])*.4)&&(rho[2]+rho[3])*.5>.95
  // Which end gives way, 0 to 1. For the sound and for the tests.
  c.understeer=touch>.3&&speed>4?smooth(1.1,2.2,nose/(spec.ap*peak[0]))*smooth(0,.12,nose-rear):0
  c.oversteer=touch>.3&&speed>4?smooth(1.1,2.2,rear/(spec.ap*peak[2]))*smooth(0,.12,rear-nose):0
  c.unsettled=lerp(c.unsettled,smooth(.05,.28,rear)*smooth(9,22,speed)*(touch>.3?1:0),.2)
  // Rubber cries when it slides, by the load on it and the speed over the ground.
  let cryF=0,cryR=0,wild=0
  for(let i=0;i<4;i++){
   const over=load[i]>60?smooth(1.02,2.4,rho[i]):0,way=max(abs(c.u)*min(1,abs(al[i])+abs(kap[i])),abs(kap[i])*2.6),q=over*smooth(.35,3.2,way)*clamp(1-soft[i]*3,0,1)
   rub[i]=lerp(rub[i],q,.2);const e=q*min(1.6,load[i]/(m*G*.25));if(i<2)cryF+=e;else cryR+=e
   if((i<2?sport:back)&&kap[i]>wild)wild=kap[i]
  }
  const dry=smooth(.35,.8,grip)
  c.squeal=lerp(c.squeal,clamp((cryF+cryR)*.42,0,1)*dry,.13)
  // Front and rear apart: a front that pushes sounds different from a tail that slides.
  c.squealF=lerp(c.squealF,clamp(cryF*.6,0,1)*dry,.13);c.squealR=lerp(c.squealR,clamp(cryR*.6,0,1)*dry,.13)
  c.spin=lerp(c.spin,clamp(wild,0,1),.3)
  for(let i=0;i<4;i++)turnW[i]-=om[i]*H
  // How rough the ride is, for the camera, the wheel and the sound: speed of the springs.
  const jolt=min(3,abs(yv-(gv[0]+gv[1]+gv[2]+gv[3])/4)+abs(thv)*.8+abs(phv)*.5)*(touch?1:.2)
  c.shake=lerp(c.shake,jolt,jolt>c.shake?.35:.06)
  if(fell>2)c.landing=max(c.landing,fell)
  // A kerb is heard and felt.
  const edge=max(climb[0],climb[1],climb[2],climb[3])
  if(edge>.55&&speed>4&&thud<=0){thud=.22;c.kick=min(1,edge*speed/16);c.crash=max(c.crash,min(3.4,.8+speed*.11));c.crashes++}
  // The view leads into the slide and a little into the bend.
  const trail=c.u>0?clamp(c.slip*.66,-.5,.5)+clamp(c.r*.17,-.16,.16)*smooth(3,12,speed):0
  c.cameraYaw=lerp(c.cameraYaw,c.yaw+trail,1-exp(-H*8.5))
 }
 // Off the ground, and back on it.
 function flight(touch,wasAir,speed){
  let clear=99;for(let i=0;i<4;i++)clear=min(clear,hang[i])
  flying=touch<=0&&clear>0?flying+H:0
  if(flying>.02&&clear>.006&&!c.over)c.airborne=true
  else if(touch>0){
   if(wasAir){
    const down=max(0,(gv[0]+gv[1]+gv[2]+gv[3])/4-seat)
    c.landing=max(c.landing,min(14,down));c.kick=max(c.kick,min(1,down*.14))
    if(down>7.5){c.crash=max(c.crash,min(9,down-3));c.crashes++}
    else if(down>1.6&&thud<=0){thud=.3;c.crash=max(c.crash,min(4.2,.9+down*.35));c.crashes++}
   }
   c.airborne=false
  }
  seat=yv
  c.airLift=c.airborne?clear:0;c.verticalSpeed=yv
 }
 // Something fixed was touched: the car stops at it.
 function hitWall(hit,px,pz,nx,nz,impact){
  if(impact<=.8){c.scrape=max(c.scrape,min(1,hypot(B.vx,B.vz)/14)*.6);return null}
  const fresh=cooldown<=0&&(!lastHit||nx*lastHit.nx+nz*lastHit.nz<.53||hypot(B.x-lastHit.x,B.z-lastHit.z)>1.55)
  if(!fresh)return null
  const result=strike?strike({speed:impact}):null
  feel(result?.severity??impact,nx,nz)
  return result
 }
 // The shock of a hit. n points out of the car. The metal stays as it was.
 function feel(severity,nx,nz){
  if(!(severity>.6))return
  c.crash=max(c.crash,severity);c.crashes++
  c.impact=max(c.impact,severity)
  const s=sin(c.yaw),k=cos(c.yaw),a=nx*k+nz*s,b=nz*k-nx*s
  // The body dives over the springs on the side that was stopped and comes up at the other.
  const blow=min(1,severity/16);thv+=b*blow*1.5;phv-=a*blow*1.7;yv+=clamp((severity-7)*.06,0,1.1)
  if(severity<=1.9)return
  lastHit={x:B.x,z:B.z,nx,nz,pedal:pedal?direction:0};cooldown=.14
  c.smash=max(c.smash,clamp((severity-1.8)/16,0,1))
  c.events++
 }
 c.feel=feel
 return reset()
}
