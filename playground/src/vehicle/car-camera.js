// The camera behind the player's car and the head of the driver on the seat. Numbers only, so that
// a test can drive with it (test-driving-feel.mjs).
//   const cam=carCamera({blocked,height})     blocked(x,z) a wall, height(x,z) the road surface
//   cam.follow(car,dt,{angle,alt,calm})       once per picture, after car.step
//   cam.back side y fov grade nod roll sway   what app.js puts into the real camera
//   cam.head {x,y,z,pitch,roll}, cam.seatFov  the same for the view from the seat (car-play.js)
//
// It hangs behind the car like a weight on springs: the car runs away from it when it pulls and
// comes near when it brakes, it swings out in a bend and dives and lifts with the car. All springs
// are solved exactly for any time step, so 30 and 144 pictures a second show the same movement.
const {sin,cos,exp,abs,min,max,sqrt,PI}=Math
const clamp=(v,lo,hi)=>min(hi,max(lo,v)),smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)}
// A spring towards a goal without overshoot, w: how stiff (1/s). s: [place, speed].
export function glide(s,goal,w,dt){
 const d=s[0]-goal,t=(s[1]+w*d)*dt,e=exp(-w*dt);s[0]=goal+(d+t)*e;s[1]=(s[1]-w*t)*e;return s[0]
}
// A spring that swings out, w: how fast, z: how damped (0 to 1), around zero.
export function swing(s,w,z,dt){
 const k=w*sqrt(1-z*z),e=exp(-z*w*dt),c=cos(k*dt),n=sin(k*dt),a=s[0],b=(s[1]+z*w*a)/k
 s[0]=e*(a*c+b*n);s[1]=e*((b*k-z*w*a)*c-(a*k+z*w*b)*n);return s[0]
}
// The lens by speed: wider early, and it never stands still up to the top speed.
export const lens=v=>61+26*(1-exp(-((abs(v)/31)**1.35)))
export const distance=(length,v)=>3.5+length*1.62-.85*(1-exp(-((abs(v)/34)**2)))
export function carCamera({blocked=()=>false,height=()=>0}={}){
 const back=[7,0],pull=[0,0],side=[0,0],fov=[63,0],nod=[0,0],roll=[0,0],bump=[0,0],hx=[0,0],hz=[0,0],hp=[0,0],rough=[0,0],seatLens=[66,0]
 let y=0,grade=0,rate=9,clock=0,kick=0
 const c={fresh:true,back:7,side:0,y:0,fov:63,grade:0,nod:0,roll:0,sway:0,rise:0,seatFov:68,head:{x:0,y:0,z:0,pitch:0,roll:0},follow}
 function follow(car,dt,{angle=car.view??car.cameraYaw,alt=3.33,calm=false}={}){
  const s=sin(angle),k=cos(angle),X=car.sx,Z=car.sz,v=abs(car.speed),L=car.spec.length,fast=min(1,v/40),soft=calm?.35:1
  const ax=clamp(car.axs??car.ax,-13,11),ay=clamp(car.ays??car.ay,-13,13)
  // Where the car stands on the road, or flies above it.
  const road=car.rideHeight,want=distance(L,v)
  const top=road+alt-.12+max(0,L-2.6)*.42-.36*fast*fast,fresh=c.fresh
  if(fresh){
   c.fresh=false;back[0]=want;fov[0]=lens(v);y=top;rate=9;kick=car.kick||0;clock=0
   for(const q of [pull,side,nod,roll,bump,hx,hz,hp,rough])q[0]=q[1]=0
   back[1]=fov[1]=seatLens[1]=0;seatLens[0]=66+13*(1-exp(-((v/36)**1.4)))
  }
  glide(back,want,want>back[0]?3.2:6,dt)
  // The weight of the camera: 0.9 g leaves it nearly a metre behind, full brakes bring it nearer.
  glide(pull,clamp(ax*(ax>0?.1:.062),-.7,.92)*soft,4.4,dt)
  glide(side,-clamp(ay*.034,-.36,.36)*soft*smooth(3,14,v),4.2,dt)
  // Follow the lens including its lateral swing. Sample the endpoint too.
  // Constrain the spring itself so a wall cannot release a stored metre
  // of acceleration pull in a single frame when it leaves the view.
  const reach=max(0,back[0]+pull[0]),dx=-s*reach+k*side[0],dz=k*reach+s*side[0]
  // Probe through the safety gap as well. Probing only up to the
  // shortened spring alternates between clearing and hitting the wall.
  const length=Math.hypot(dx,dz),end=1+.14/max(.14,length)
  const count=max(1,Math.ceil(length*end*2))
  let fraction=1
  for(let i=1;i<=count;i++){
   const t=i*end/count
   if(!blocked(X+dx*t,Z+dz*t))continue
   let lo=(i-1)*end/count,hi=t
   for(let n=0;n<4;n++){const m=(lo+hi)/2;if(blocked(X+dx*m,Z+dz*m))hi=m;else lo=m}
   fraction=clamp(lo-.1/max(.1,length),0,1)
   if(fraction===1)break
   back[0]=reach*fraction-pull[0];back[1]=min(0,back[1])
   break
  }
  c.back=reach*fraction;c.side=side[0]*fraction
  const slope=car.airborne?car.airPitch*.48:clamp((road-height(X+dx*fraction,Z+dz*fraction))*.065,-.17,.17)
  if(fresh)grade=slope
  glide(fov,lens(v)+(clamp(ax*(ax>0?.42:.24),-2.6,3)+(car.boost||0)*(car.load||0)*1.3)*soft,3.6,dt)
  glide(nod,clamp(ax*(ax>0?.0019:.0026),-.03,.018)*soft,6.5,dt)
  glide(roll,-((car.roll||0)*.34+ay*.0011)*soft,5.5,dt)
  // In the air the camera stays behind for a moment, so that one sees the car rise and fall.
  rate+=((car.airborne?4.6:9)-rate)*(1-exp(-dt*6))
  y+=(top-y)*(1-exp(-dt*rate));grade+=(slope-grade)*(1-exp(-dt*8))
  // A kerb or a landing gives one push that swings out within half a second.
  const hit=car.kick||0;if(hit>kick+.04)bump[1]-=(hit-kick)*1.5*soft
  kick=hit;swing(bump,19,.34,dt)
  // Fine shaking from the road: nothing at walking pace, a breath of it on asphalt at speed,
  // clearly on gravel and grass. Three tones that never meet, all slower than 15 Hz.
  clock=(clock+dt)%1000
  const force=calm?0:smooth(5,40,v)*(.3+.5*min(1.4,car.shake||0))+min(1,(car.soft||0)*2.6)*smooth(2,14,v)*.85
  glide(rough,car.airborne?0:min(1.7,force),9,dt)
  const q=rough[0],a=sin(clock*2*PI*7.3),b=sin(clock*2*PI*11.7+1.1),d=sin(clock*2*PI*4.1+2.3)
  c.fov=fov[0];c.y=y;c.rise=bump[0]*.5+q*.0045*(a*.6+b*.4)
  c.grade=grade;c.nod=nod[0]+bump[0]*.05+q*.00125*(b*.6+d*.6);c.roll=roll[0]+q*.0011*(d*.7+a*.4);c.sway=q*.0007*(a*.5+d*.6)
  // The head on the seat: it goes on when the car stops and stays behind when it pulls.
  glide(hz,clamp(ax*.0062,-.062,.05)*soft,9,dt);glide(hx,-clamp(ay*.0052,-.05,.05)*soft,9,dt);glide(hp,clamp(ax*.0021,-.022,.016)*soft,8,dt)
  c.head.x=hx[0];c.head.z=hz[0];c.head.y=bump[0]*.22+q*.0028*(a*.6+b*.5);c.head.pitch=hp[0]+bump[0]*.06+q*.0011*b;c.head.roll=-hx[0]*.32+q*.0009*d
  c.seatFov=glide(seatLens,66+13*(1-exp(-((v/36)**1.4)))+clamp(ax*.2,-1.4,1.6)*soft,7,dt)
  return c
 }
 return c
}
