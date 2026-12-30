// Steam, smoke, fire, sparks and glow of a crash: one pool of soft discs that is made while the
// town loads, so nothing has to be compiled in the moment of the hit.
//   fx.puff(kind,x,y,z,{n,size,vx,vy,vz,life,wide,strength,wait})   kind of KINDS
//   fx.sparks(x,y,z,nx,nz,n)    short bright streaks that bounce
//   fx.burn(id,at,{size,seconds,smoke})   at() gives {x,y,z} or null when it is over
//   fx.step(dt)
const {min,max,sin,cos,hypot,PI}=Math
export const KINDS={
 //        colour by day, at night, how it glows, rises, spreads, slows down
 steam:{day:[.86,.88,.9],night:[.05,.055,.06],rise:1.5,grow:2.6,drag:1.4,alpha:.34},
 smoke:{day:[.05,.05,.052],night:[.008,.008,.009],rise:2.1,grow:3.1,drag:.9,alpha:.55},
 haze:{day:[.3,.29,.28],night:[.03,.03,.03],rise:1.1,grow:2.4,drag:1.1,alpha:.36},
 fire:{day:[5.2,1.7,.3],night:[4.2,1.3,.2],rise:2.6,grow:1.25,drag:1.7,alpha:.85,glow:true},
 flash:{day:[11,6.4,2.6],night:[9,4.6,1.7],rise:1.2,grow:1.9,drag:3.2,alpha:.95,glow:true},
 spark:{day:[9,4.6,1.3],night:[7,3.2,.8],rise:0,grow:0,drag:.3,alpha:1,glow:true,falls:true}
}
export function crashFx({T,scene,ground,night=()=>0,most=150}){
 const size=64,data=new Uint8Array(size*size*4),ember=new Uint8Array(size*size*4);let seed=7
 const r=()=>{seed=seed*16807%2147483647;return seed/2147483647}
 const bump=Array.from({length:11},()=>[r()*1.2-.6,r()*1.2-.6,.22+r()*.34])
 for(let i=0;i<size*size;i++){
  const x=(i%size+.5)/32-1,y=(Math.floor(i/size)+.5)/32-1,d=hypot(x,y);let s=0;for(const [u,v,w] of bump)s+=max(0,1-((x-u)**2+(y-v)**2)/w**2)**2
  data.set([255,255,255,255*min(1,s*.6)*max(0,1-d*d)**1.2],i*4);ember.set([255,255,255,255*max(0,1-d)**1.6],i*4)
 }
 const texture=d=>{const t=new T.DataTexture(d,size,size);t.magFilter=t.minFilter=T.LinearFilter;t.needsUpdate=true;return t}
 const soft=texture(data),point=texture(ember),pool=[],fires=new Map()
 for(let k=0;k<most;k++){
  const s=new T.Sprite(new T.SpriteMaterial({map:soft,transparent:true,depthWrite:false,rotation:k*2.1}));s.name='Crash effect';s.visible=false;scene.add(s)
  pool.push({s,age:1,life:1,wait:0,kind:null})
 }
 let next=0,alive=false
 // Smoke must not push out the flames: the next free place first, then the oldest smoke.
 function spare(){
  for(let k=0;k<most;k++){const p=pool[(next+k)%most];if(p.age>=1){next=(next+k+1)%most;return p}}
  let old=pool[0];for(const p of pool)if(!p.kind.glow&&p.age>old.age)old=p
  return old
 }
 function puff(name,x,y,z,{n=1,size=1,vx=0,vy=0,vz=0,life=2,wide=.3,strength=1,wait=0}={}){
  const kind=KINDS[name];if(!kind||!Number.isFinite(x+y+z))return
  for(let k=0;k<n;k++){
   const p=spare(),a=Math.random()*2*PI,q=Math.random(),s=p.s,m=s.material
   p.kind=kind;p.x=x+cos(a)*q*wide;p.z=z+sin(a)*q*wide;p.y=y+Math.random()*wide*.6;p.vx=vx+cos(a)*q*wide*1.4;p.vz=vz+sin(a)*q*wide*1.4;p.vy=vy+kind.rise*(.5+Math.random()*.6)
   p.age=0;p.life=life*(.7+Math.random()*.6);p.wait=wait+Math.random()*.06*(n>3?2:1);p.size=size*(.7+Math.random()*.6);p.strength=strength;p.turn=(Math.random()-.5)*(kind.falls?0:1.2)
   const map=kind.falls?point:soft;if(m.map!==map)m.map=map
   const way=kind.glow?T.AdditiveBlending:T.NormalBlending;if(m.blending!==way)m.blending=way
   s.visible=false
  }
  alive=true
 }
 function sparks(x,y,z,nx=0,nz=0,n=14){
  for(let k=0;k<n;k++){const v=3+Math.random()*7;puff('spark',x,y,z,{size:.035+Math.random()*.03,vx:-nx*v*.5+(Math.random()-.5)*v,vz:-nz*v*.5+(Math.random()-.5)*v,vy:1+Math.random()*4,life:.35+Math.random()*.4,wide:.1})}
 }
 function burn(id,at,{size=1,seconds=30,smoke=1}={}){fires.set(id,{at,size,left:seconds,all:seconds,smoke,next:0})}
 function step(dt){
  if(!(dt>0))return
  dt=min(dt,.1)
  for(const [id,f] of fires){
   f.left-=dt;f.next-=dt
   if(f.left<=0){fires.delete(id);continue}
   if(f.next>0)continue
   const p=f.at();if(!p){fires.delete(id);continue}
   const k=min(1,f.left/f.all*2.2)*f.size;f.next=.11
   if(p.far)continue
   puff('fire',p.x,p.y,p.z,{size:.75*k+.15,life:.55+.2*k,wide:.5*k})
   if(Math.random()<.55)puff('smoke',p.x,p.y+.9*k,p.z,{size:1.1*k+.3,life:3.4+k,wide:.5*k,vy:.7,strength:f.smoke})
  }
  if(!alive)return
  alive=false;const n=min(1,max(0,night()))
  for(const p of pool){
   if(p.age>=1){if(p.s.visible)p.s.visible=false;continue}
   alive=true;if(p.wait>0){p.wait-=dt;continue}
   const {kind,s}=p,m=s.material;p.age=min(1,p.age+dt/p.life)
   const d=1-min(1,kind.drag*dt);p.vx*=d;p.vz*=d
   if(kind.falls){p.vy-=9.81*dt;const g=ground(p.x,p.z)+.02;if(p.y+p.vy*dt<g){p.y=g;p.vy=Math.abs(p.vy)*.35}}else p.vy=p.vy*d+kind.rise*.35*dt
   p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt
   s.visible=true;s.position.set(p.x,p.y,p.z);s.scale.setScalar(p.size*(1+kind.grow*Math.sqrt(p.age)));m.rotation+=p.turn*dt
   const a=kind.alpha*p.strength*min(1,p.age*(kind.glow?14:7))*(1-p.age)**(kind.glow?.8:1.4);m.opacity=min(1,a)
   const c=kind.day,e=kind.night,cool=kind.glow?1-.75*p.age:1;m.color.setRGB((c[0]*(1-n)+e[0]*n)*cool,(c[1]*(1-n)+e[1]*n)*cool*cool,(c[2]*(1-n)+e[2]*n)*cool*cool)
  }
 }
 function clear(){fires.clear();for(const p of pool){p.age=1;p.s.visible=false}alive=false}
 return {puff,sparks,burn,step,clear,fires,get busy(){return alive||fires.size>0},put:id=>fires.delete(id)}
}
