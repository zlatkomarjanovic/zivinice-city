// Coordinates in metres; the front of a car follows (sin yaw, -cos yaw).
// What a person on foot foresees of a car: the arc it is on (speed, curvature, braking), when
// its body gets here, and the nearest place it does not sweep that can be reached in time.
// No three and no allocation per call: the results are written into the objects handed over.
const {abs,sin,cos,hypot,max,min,atan2,sqrt,exp,PI}=Math
const wrap=a=>atan2(sin(a),cos(a))
// A car goes round a bend with about one g at most, whatever the steering wheel says.
const GRIP=10.5
// Swept centreline with a projected rectangular footprint handles reverse and
// controlled slides as well as head-on approaches. Use the velocity that
// actually reaches the wheels rather than a cone centred on the headlights.
// bend: curvature in 1/m, positive to the right. slow: braking in m/s2.
export function course(c,out={}){
 const s=sin(c.yaw),k=cos(c.yaw),u=c.u??c.speed??0,v=c.v||0
 const vx=c.vx??(s*u+k*v),vz=c.vz??(-k*u+s*v),speed=hypot(vx,vz)
 if(!Number.isFinite(speed)||speed<.22)return null
 const dx=vx/speed,dz=vz/speed,L=c.hl||c.length||c.spec?.length||2.38,W=c.hw||c.width||c.spec?.width||1.02
 const turned=Number.isFinite(s),along=turned?abs(dx*s-dz*k):1,across=turned?abs(dx*k+dz*s):0
 // In a slide the bonnet turns faster than the way does.
 const rate=c.r||0,most=GRIP/(speed*speed),bend=rate?max(-most,min(most,rate/speed*max(0,1-1.4*across))):0
 out.x=c.x;out.z=c.z;out.dx=dx;out.dz=dz;out.speed=speed;out.lead=L*along+W*across;out.side=W*along+L*across
 // In a bend the corners reach further out than the flanks.
 out.side+=min(.5,.5*out.lead*out.lead*abs(bend))
 out.bend=abs(bend)<4e-4?0:bend;out.slow=max(0,c.slow||0);out.level=c.level||0
 return out
}
// Where a point lies as the driver sees his way: s metres along the arc, w metres to its right.
export const spot={s:0,w:0}
export function track(c,x,z,out=spot){
 const u=x-c.x,v=z-c.z,f=u*c.dx+v*c.dz,w=v*c.dx-u*c.dz,b=c.bend||0
 if(!b){out.s=f;out.w=w;return out}
 const R=1/abs(b),k=b>0?1:-1,h=R-w*k
 out.s=R*atan2(f,h);out.w=k*(R-hypot(f,h));return out
}
// A bend is foreseen for a quarter turn and a bit. Nobody can tell what comes after that.
const within=(c,s)=>!c.bend||abs(s*c.bend)<1.9
// Seconds until a braking car has covered d metres, Infinity when it stands before.
function lasts(c,d){
 if(d<=0)return 0
 if(c.slow>1.2){const q=c.speed*c.speed-2*c.slow*d;return q<=0?Infinity:(c.speed-sqrt(q))/c.slow}
 return d/c.speed
}
const cover=(c,t)=>c.slow>1.2?(t=min(t,c.speed/c.slow),c.speed*t-.5*c.slow*t*t):c.speed*t
export function arrival(c,x,z,margin=.4){
 if(!c)return Infinity
 const {s,w}=track(c,x,z)
 if(s<0||abs(w)>c.side+margin||!within(c,s))return Infinity
 return lasts(c,s-c.lead-margin)
}
export function threatens(car,at,waited=0){
 if(car.disabled||car.away||abs((car.level??0)-(at.level??0))>1.65)return false
 const dx=at.x-car.x,dz=at.z-car.z
 if(dx*dx+dz*dz>250*250)return false
 const c=course(car,A)
 if(!c)return false
 // For a car that may yet turn, or straighten up, both ways count.
 const span=at.radius??4.1,bent=arrival(c,at.x,at.z,span);c.bend=0
 const eta=min(bent,arrival(c,at.x,at.z,span))
 // A long wait is not permission to step in front of an approaching car.
 return eta<min(5.4,max(3.1,span*.92+.65))-min(.4,waited*.05)
}
const A={}
// Somebody goes on as he walks now: seconds until the body of the car is where he is then.
// before: seconds he wants to have passed ahead of it. Infinity when the two never meet.
export function meeting(c,x,z,vx,vz,horizon=3.4,margin=.45,before=.7){
 if(!c)return Infinity
 for(let t=0;t<=horizon;t+=.2){
  const {s,w}=track(c,x+vx*t,z+vz*t)
  if(abs(w)>c.side+margin||!within(c,s))continue
  const d=s-cover(c,t),reach=c.lead+margin
  if(d>-reach-c.speed*.1&&d<reach+c.speed*before)return t
 }
 return Infinity
}
// ---- the nearest safe place ----
const TURN=.13
// Seconds for d metres from a standing start at most v.
export const runs=(d,v)=>d/v+TURN*(1-exp(-d/(v*TURN)))
const HEADS=24
// a: {x,z,turn}. cars: courses (n of them count). how: v, how fast this person can run; wait, how long
// until the feet move; wall, lane, clear as in crowd.js; room, metres to the side of the car that are
// needed, ease, metres more for comfort. The answer:
//  kind  'stay' already safe | 'step' a pace or two | 'run' | 'lost' nothing is quite in time, this is the best
//  x,z   the place, d metres away, reached after t seconds, slack seconds before the car gets to the way there
//  on    the place lies on the carriageway, head the direction, soon seconds until the car is here
export function escape(a,cars,n,how,out={}){
 const {v=4.6,wait=.12,wall,lane,clear,room=.45,ease=0,far=6.6,not=null}=how
 const from=!!lane?.(a.x,a.z)
 let soon=Infinity,first=null
 for(let i=0;i<n;i++){const t=arrival(cars[i],a.x,a.z,room);if(t<soon){soon=t;first=cars[i]}}
 out.kind='stay';out.x=a.x;out.z=a.z;out.d=0;out.t=0;out.over=false;out.slack=Infinity;out.on=from;out.head=a.turn||0;out.soon=soon
 if(!first)return out
 // Straight away from the line of the car first, then everything else.
 const {s:s0,w:w0}=track(first,a.x,a.z),way=atan2(first.dx,-first.dz)+(first.bend||0)*max(0,s0),side=w0>=0?1:-1
 // It will pass beside him, only too close: never through in front of it or right behind.
 const grazed=abs(w0)>first.side+.14
 let best=1e9,found=false,most=min(3,soon)*.5+.15
 // First by the rule of the kerb. When the pavement is swept and shut, over the road as well.
 for(let pass=from?1:0;pass<2&&!found;pass++)for(let k=0;k<HEADS;k++){
  const q=(k+1>>1)*(k&1?1:-1)*2*PI/HEADS,head=wrap(way+side*(PI/2+q)),hx=sin(head),hz=-cos(head)
  // This way was tried and is shut.
  if(not!==null&&abs(wrap(head-not))<.4)continue
  let slack=soon,end=soon,left=!from,x=a.x,z=a.z,reached=0,over=false
  // Fine steps at first: a post next to the shoulder is no way out.
  for(let d=.12;d<=far;d+=d<.9?.12:.24){
   const X=a.x+hx*d,Z=a.z+hz*d,on=!!lane?.(X,Z)
   if(wall(X,Z))break
   // Whoever stands on the pavement does not flee onto the road, and who left it does not go back.
   if(left&&on){if(!pass||from)break;over=true}
   if(!on){if(clear&&!clear(X,Z))break;if(!over)left=true}
   const t=wait+runs(d,v);let safe=true,dead=false
   end=Infinity
   for(let i=0;i<n;i++){
    const c=cars[i],p=track(c,X,Z)
    if(!within(c,p.s))continue
    const reach=c.lead+.34
    if(grazed&&c===first&&abs(p.w)<abs(w0)-.1){dead=true;break}
    // It has gone by here already.
    if(p.s-cover(c,t)<-reach-c.speed*.08)continue
    if(abs(p.w)<c.side+.3){
     const eta=lasts(c,p.s-reach)-t;end=min(end,eta)
     if(eta<=0)dead=true
    }
    if(abs(p.w)<c.side+room&&p.s>-reach)safe=false
   }
   if(dead){end=0;break}
   slack=min(slack,end);x=X;z=Z;reached=d
   if(!safe)continue
   // The road is a place to stand only when there is nothing better.
   const turn=abs(wrap(head-(a.turn||0)))/PI
   const cost=t+(on?1.1:0)+(over?.5:0)+(slack<.35?(.35-slack)*5:0)+turn*.22
   if(cost<best){
    best=cost;found=true
    out.over=over;out.kind=d<1.3&&slack>.55?'step':'run';out.x=X;out.z=Z;out.d=d;out.t=t;out.slack=slack;out.on=on;out.head=head
   }
   break
  }
  if(!found&&reached){
   // No way out: to the side as far as there is time for, or away in front of it.
   const m=min(1.6,abs(track(first,x,z).w)-abs(w0))+.5*min(3,end)
   if(m>most){most=m;out.over=over;out.kind='lost';out.x=x;out.z=z;out.d=reached;out.t=wait+runs(reached,v);out.slack=slack;out.on=!!lane?.(x,z);out.head=head}
  }
 }
 if(!found){if(out.kind==='stay')out.kind='lost';return out}
 // Not right at the edge of the danger, when there is room.
 const hx=sin(out.head),hz=-cos(out.head)
 for(let d=.25;d<=ease+.01;d+=.25){
  const x=out.x+hx*.25,z=out.z+hz*.25
  if(wall(x,z)||!!lane?.(x,z)!==out.on||!out.on&&clear&&!clear(x,z))break
  out.x=x;out.z=z;out.d+=.25
 }
 return out
}
// Probe the entire escape path. A pedestrian already on a sidewalk stays
// there, and an interrupted crossing may continue outward to the near kerb.
export function refuge(a,yaw,preferred,wall,lane,clear){
 const x=cos(yaw),z=sin(yaw),cross=!!lane?.(a.x,a.z)
 let best=null
 for(const sign of [preferred,-preferred]){
  let left=!cross
  for(let j=1;j<=17;j++){
   const d=j*.2,X=a.x+sign*x*d,Z=a.z+sign*z*d
   if(wall(X,Z))break
   const on=lane?.(X,Z)
   if(left&&on)break
   if(!on){left=true;if(clear&&!clear(X,Z))break}
   if(d<.55)continue
   if(!best||best.on&&!on||best.on===!!on&&sign===best.sign&&d>best.d)best={x:X,z:Z,sign,d,on:!!on}
   if(d>=2.6&&!on)break
  }
  if(best&&!best.on)break
 }
 return best
}
