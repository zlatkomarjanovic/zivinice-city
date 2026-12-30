// World units: metres, seconds and radians. Never derive a step from
// animation time: a blocked body and a waiting body both have planted feet.
const {abs,min,max,sin,cos,atan2,exp}=Math
const wrap=x=>atan2(Math.sin(x),cos(x))
const clamp=(x,a,b)=>min(b,max(a,x))
function smooth(x){
 const t=clamp(x,0,1)
 return t*t*(3-2*t)
}

// Correct the path clock with THIS frame's interval. Applying the previous
// frame's delay to a new interval used to pull stopped walkers backwards.
export function tickPath(a,dt){
 a.delay+=dt*(1-(a.pathRate??a.pace))
}
export function blendStep(a,dt,distance,elapsed,continuous){
 if(!(dt>0)&&a.gait!==undefined)return
 const v=continuous&&dt>0?distance/dt:(a.speed||0)*a.pace
 const weight=smooth((v-.035)/.49)
 if(!continuous||a.gait===undefined)a.gait=weight
 else a.gait+=(weight-a.gait)*(1-exp(-min(elapsed,.15)*(weight>a.gait?13:10)))
}

// At an about-face let the planted foot turn the body first. A heading
// close to +/-pi must keep the same turn direction on either side of a bend.
export function turnAlong(a,face,elapsed,continuous){
 if(!continuous||!Number.isFinite(a.turn)){a.turn=face;a.yawRate=0;return}
 if(!(elapsed>0))return
 let delta=wrap(face-a.turn)
 const rate=a.yawRate||0
 if(abs(delta)>3.02&&delta*rate<0&&abs(rate)>.45)delta-=Math.sign(delta)*2*Math.PI
 const fast=a.jogger?4.35:3.85
 const desired=clamp(delta*8,-fast,fast)
 const next=rate+clamp(desired-rate,-31*elapsed,31*elapsed)
 const move=next*elapsed
 if(abs(move)>=abs(delta)&&move*delta>=0){a.turn+=delta;a.yawRate=0}
 else{a.turn+=move;a.yawRate=next}
}
export function pathRate(a,pace,bearing,elapsed,roams){
 // Crossings must stay clear. Outside a crossing, decelerate before turning
 // and restart when the torso actually points down the new leg.
 const forward=roams&&!a.onRoad&&Number.isFinite(a.turn)?cos(bearing-a.turn):1
 const target=pace*smooth((forward+.16)/.94)
 const speed=max(.55,a.speed||1)
 const change=target-a.pace
 const brake=5.4
 a.pace+=clamp(change*(1-exp(-elapsed*(change<0?11:6))),-brake*elapsed/speed,3.5*elapsed/speed)
 if(a.pace<.006&&target===0)a.pace=0
 return a.pace
}

const radius=a=>a.child?.43:a.carries==='cart'?.66:.525
const separate=(a,feet)=>a.hidden||a.act?.owns||feet-a.y>(a.child?1.08:1.47)||a.y-feet>1.55

// Predict the first shoulder contact along this frame's travel. Keep
// collision checks themselves pure: axis retries must not fire impacts.
export function shoulderContact(near,key){
 const bump={strength:0,side:0}
 let peer=null,age=1,force=0,side=0
 function reset(){peer=null;age=1;bump.strength=force=0}
 function step(dt,s,input,motion,feet,time){
  age+=dt
  const S=sin(s.yaw),C=cos(s.yaw),f=input.forward||0,l=input.side||0
  const length=Math.hypot(f,l),vx=motion.vx,vz=motion.vz,speed=Math.hypot(vx,vz)
  if(length>.08&&dt>0){
   const ux=(l*C+f*S)/length,uz=(l*S-f*C)/length
   const along=max(0,vx*ux+vz*uz),reach=along*dt+.074
   const i=Math.floor(s.x/2.4),j=Math.floor(s.z/2.4)
   let hit=null,best=reach,off=0
   for(let u=i-1;u<=i+1;u++)for(let v=j-1;v<=j+1;v++){
    const list=near.get(key(u,v))
    if(!list)continue
    for(const a of list){
     const dx=a.x-s.x,dz=a.z-s.z,d=dx*ux+dz*uz,r=radius(a)
     if(d<=0||d>reach+r||separate(a,feet))continue
     const cross=dz*ux-dx*uz
     if(abs(cross)>=r)continue
     const gap=d-Math.sqrt(r*r-cross*cross)
     if(gap<best){best=gap;off=cross;hit=a}
    }
   }
   if(hit){
    const first=peer!==hit||age>.49
    // Keep one passing side even through a perfectly head-on contact.
    if(first)side=abs(off)>.018?-Math.sign(off):1
    const dx=s.x-hit.x,dz=s.z-hit.z,d=Math.hypot(dx,dz)||1
    const nx=dx/d,nz=dz/d
    const closing=max(0,((hit.vx||0)-vx)*nx+((hit.vz||0)-vz)*nz)
    const severity=smooth((closing-.7)/6)*smooth(speed/2.6)
    if(first){
     age=0;peer=hit;force=severity
     bump.side=side
     if(severity>.03){
      hit.bracedAt=time;hit.braced=severity
      hit.braceX=-nx*.55+uz*side*.8;hit.braceZ=-nz*.55-ux*side*.8
      hit.braceOffset=undefined
     }
    }
    // Rotate the normal toward a free shoulder near dead centre. A pure
    // normal impulse there would stop all motion on every held-key frame.
    const bias=.47*max(0,1-abs(off)/radius(hit))*side
    const bx=nx-uz*bias,bz=nz+ux*bias,b=Math.hypot(bx,bz)
    if(along>.15)motion.deflect(bx/b,bz/b,.92)
    const tx=side*nz,tz=-side*nx
    const steer=min(1,length)*(.49+.51*min(1,abs(off)/radius(hit)))
    input.forward=(tx*S-tz*C)*steer;input.side=(tx*C+tz*S)*steer
   }
  }
  bump.strength=force*smooth(age/.075)*(1-smooth((age-.075)/.36))
  return bump.strength>.001?bump:null
 }
 return {step,reset}
}

// Only the player's own steps use this. A glancing contact allows motion
// along the tangent, and an overlap at spawn never prevents backing out.
export function blocksStep(near,key,x,z,nx,nz,feet){
 const i=Math.floor(nx/2.4),j=Math.floor(nz/2.4)
 for(let u=i-1;u<=i+1;u++)for(let v=j-1;v<=j+1;v++){
  const list=near.get(key(u,v))
  if(!list)continue
  for(const a of list){
   if(separate(a,feet))continue
   const r=radius(a)
   const dx=nx-a.x,dz=nz-a.z,d2=dx*dx+dz*dz
   if(d2<r*r&&d2<(x-a.x)**2+(z-a.z)**2-1e-9)return true
  }
 }
 return false
}
