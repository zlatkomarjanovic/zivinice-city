// What the tyres of the player's car leave behind and throw up, wheel by wheel, and the motes
// that pass the eye at speed. Two draw calls: one strip of marks on the ground, one cloud of
// soft quads. What happens at a wheel is decided in wheelCue(), numbers only, for the tests.
//   const cues=carCues({scene,night})   cues.tick(dt,car,driving,cam,{wet,snow,calm})
import * as T from 'three'
const {sin,cos,tan,abs,min,max,hypot,random}=Math
const clamp=(v,lo,hi)=>min(hi,max(lo,v)),smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)}
// The point where wheel i (front left, front right, rear left, rear right) meets the ground.
export function wheelPoint(car,i,to=[0,0,0]){
 const s=sin(car.syaw),k=cos(car.syaw),f=(i<2?.5:-.5)*car.spec.base,q=(i&1?1:-1)*car.spec.width*.79
 to[0]=car.sx+s*f+k*q;to[2]=car.sz-k*f+s*q;to[1]=car.rideHeight+f*tan(car.airPitch||0)+q*tan(car.airRoll||0)+(car.drop?.[i]||0)
 return to
}
const TONE={
 smoke:[.80,.80,.80],spray:[.70,.74,.78],snow:[.93,.95,.98],gravel:[.56,.49,.39],grass:[.36,.30,.20],
 rubber:[.022,.021,.021],soil:[.13,.095,.055],stone:[.24,.21,.17],rut:[.34,.37,.41]
}
// What one wheel does at this moment.
//   puff: kind, per second, size, strength, life; mark: tone and strength 0 to 1; clods per second
export function wheelCue(car,i,{wet=0,snow=0}={},o={}){
 o.kind='';o.rate=o.size=o.alpha=o.life=o.mark=o.clods=0;o.tone=TONE.rubber
 const v=abs(car.speed),load=car.load4[i]/(car.spec.mass*9.81*.25)
 if(car.airborne||car.over||load<.05)return o
 const soft=car.soft4[i]-.11*snow,off=soft>.09,slide=smooth(1.05,3.2,car.slip4[i])*smooth(.8,4,max(v,abs(car.spin||0)*5)),rub=car.skid4[i]*min(1.3,load)
 if(snow>.25){
  o.kind='snow';o.rate=(smooth(3,20,v)*15+slide*26)*snow;o.size=.3+slide*.2;o.alpha=(.2+.22*slide)*snow;o.life=.75
  o.tone=off?TONE.soil:TONE.rut;o.mark=v>.4?min(.75,(.34+.35*slide)*snow):0;o.clods=slide*7*snow
 }else if(off){
  const gravel=car.surface==='gravel',dry=1-.85*wet
  o.kind=gravel?'gravel':'grass';o.rate=(smooth(3,18,v)*(gravel?17:5)+slide*(gravel?26:16))*dry;o.size=gravel?.42:.32;o.alpha=(gravel?.24:.17)*(.6+.4*slide)*dry;o.life=gravel?1.5:1
  o.tone=gravel?TONE.stone:TONE.soil;o.mark=v>.4?min(.7,(gravel?.12:.2)+.45*slide+.12*wet):0;o.clods=slide*(gravel?22:16)
 }else if(wet>.25){
  // The rear wheels run in the wake of the front ones and throw the most.
  o.kind='spray';o.rate=smooth(7,27,v)*wet*(i<2?9:20);o.size=.26+.012*min(40,v);o.alpha=.17*wet*(.5+.5*smooth(9,33,v));o.life=.6
  o.mark=rub*.2
 }else{
  o.kind='smoke';o.rate=rub>.22?6+26*rub:0;o.size=.3+.16*rub;o.alpha=.1+.24*rub;o.life=.85+.9*rub
  o.mark=rub>.08?min(.72,.1+.62*rub):0
 }
 return o
}
function softDisc(){
 const size=64,data=new Uint8Array(size*size*4)
 for(let i=0;i<size*size;i++){
  const x=(i%size+.5)/32-1,y=(Math.floor(i/size)+.5)/32-1,d=max(0,1-x*x-y*y),n=.8+.12*sin(9*x+5*y+1)+.08*cos(8*y-5*x)
  data.set([255,255,255,255*min(1,n*d*d*1.1)],i*4)
 }
 const t=new T.DataTexture(data,size,size);t.magFilter=t.minFilter=T.LinearFilter;t.needsUpdate=true;return t
}
const quads=n=>{const ix=new Uint32Array(n*6);for(let i=0;i<n;i++)ix.set([0,1,2,2,1,3].map(k=>k+i*4),i*6);return new T.BufferAttribute(ix,1)}
export function carCues({scene,night=()=>0,marks=1500,puffs=170,motes=46}){
 // ---- marks on the ground ----
 const ground=new T.BufferGeometry(),place=new T.BufferAttribute(new Float32Array(marks*12),3).setUsage(T.DynamicDrawUsage),ink=new T.BufferAttribute(new Float32Array(marks*16),4).setUsage(T.DynamicDrawUsage)
 ground.setAttribute('position',place);ground.setAttribute('color',ink);ground.setIndex(quads(marks));ground.setDrawRange(0,0)
 const strip=new T.Mesh(ground,new T.MeshBasicMaterial({name:'Tyre marks',vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}))
 strip.name='Tyre marks';strip.frustumCulled=false;strip.visible=false;scene.add(strip)
 let used=0,next=0
 const last=[0,1,2,3].map(()=>({on:false,x:0,y:0,z:0,ax:0,az:0,m:0}))
 function mark(i,car,o,p){
  const e=last[i],m=o.mark,w=.058+car.spec.width*.052
  if(m<.04&&!(e.on&&e.m>.04)){e.on=false;return}
  const dx=p[0]-e.x,dz=p[2]-e.z,d=hypot(dx,dz)
  if(e.on&&d<.16)return
  const nx=d>.01?-dz/d*w:cos(car.syaw)*w,nz=d>.01?dx/d*w:sin(car.syaw)*w,y=p[1]+.014
  if(e.on&&d<3.2){
   const a=place.array,c=ink.array,q=next*12,r=next*16,A=e.m,B=m<.04?0:m
   a.set([e.x-e.ax,e.y,e.z-e.az,e.x+e.ax,e.y,e.z+e.az,p[0]-nx,y,p[2]-nz,p[0]+nx,y,p[2]+nz],q)
   for(let k=0;k<4;k++){c[r+k*4]=o.tone[0];c[r+k*4+1]=o.tone[1];c[r+k*4+2]=o.tone[2];c[r+k*4+3]=k<2?A:B}
   place.addUpdateRange(q,12);ink.addUpdateRange(r,16);place.needsUpdate=ink.needsUpdate=true
   next=(next+1)%marks;used=min(marks,used+1);ground.setDrawRange(0,used*6);strip.visible=true
  }
  e.on=m>=.04;e.x=p[0];e.y=y;e.z=p[2];e.ax=nx;e.az=nz;e.m=m
 }
 // ---- clouds, clods and motes ----
 const total=puffs+motes,air=new T.BufferGeometry(),pos=new T.BufferAttribute(new Float32Array(total*12),3).setUsage(T.DynamicDrawUsage),col=new T.BufferAttribute(new Float32Array(total*16),4).setUsage(T.DynamicDrawUsage),uv=new Float32Array(total*8)
 for(let i=0;i<total;i++)uv.set([0,0,1,0,0,1,1,1],i*8)
 air.setAttribute('position',pos);air.setAttribute('color',col);air.setAttribute('uv',new T.BufferAttribute(uv,2));air.setIndex(quads(total));air.setDrawRange(0,0)
 const cloud=new T.Mesh(air,new T.MeshBasicMaterial({name:'Tyre smoke and spray',map:softDisc(),vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide}))
 cloud.name='Tyre smoke and spray';cloud.frustumCulled=false;cloud.visible=false;scene.add(cloud)
 const pool=Array.from({length:puffs},()=>({age:1})),flecks=Array.from({length:motes},()=>({x:1e9,y:0,z:0,a:0}))
 let at=0,alive=0,fell=0
 function throwUp(tone,x,y,z,vx,vy,vz,size,grow,alpha,life,falls){
  const p=pool[at=(at+1)%puffs];p.age=0;p.life=life;p.x=x;p.y=y;p.z=z;p.vx=vx;p.vy=vy;p.vz=vz;p.size=size;p.grow=grow;p.alpha=alpha;p.tone=tone;p.falls=falls;p.turn=random()*6.3;p.floor=y-.02
 }
 const due=[0,0,0,0],dirt=[0,0,0,0],O={},P=[0,0,0]
 let n=0
 const right=new T.Vector3(),up=new T.Vector3()
 function quad(x,y,z,ax,ay,az,bx,by,bz,r,g,b,a){
  const q=pos.array,c=col.array,i=n*12,j=n*16
  q[i]=x-ax-bx;q[i+1]=y-ay-by;q[i+2]=z-az-bz;q[i+3]=x+ax-bx;q[i+4]=y+ay-by;q[i+5]=z+az-bz
  q[i+6]=x-ax+bx;q[i+7]=y-ay+by;q[i+8]=z-az+bz;q[i+9]=x+ax+bx;q[i+10]=y+ay+by;q[i+11]=z+az+bz
  for(let k=0;k<4;k++){c[j+k*4]=r;c[j+k*4+1]=g;c[j+k*4+2]=b;c[j+k*4+3]=a}
  n++
 }
 function tick(dt,car,driving,cam,weather={}){
  const {wet=0,snow=0,rain=0,calm=false}=weather,dark=clamp(night(),0,1),day=1-.93*dark
  dt=min(.1,max(0,dt))
  strip.material.color.setScalar(day)
  if(!driving)for(const e of last)e.on=false
  else if(dt>0){
   const s=sin(car.syaw),k=cos(car.syaw),vx=car.u*s+car.v*k,vz=-car.u*k+car.v*s
   const down=car.landing>2.4&&fell<=0&&!car.airborne;fell=down?.5:fell-dt
   for(let i=0;i<4;i++){
    const o=wheelCue(car,i,weather,O);wheelPoint(car,i,P);mark(i,car,o,P)
    due[i]=min(3,due[i]+o.rate*dt);if(!o.rate)due[i]=0
    // Behind the tyre, and carried along a little.
    const drag=o.kind==='spray'||o.kind==='snow'?.42:.2,tone=TONE[o.kind]||TONE.smoke
    while(due[i]>=1){
     due[i]--;const b=random()*.35+.2,j=random()-.5
     throwUp(tone,P[0]-s*b+k*j*.16,P[1]+.1+random()*.12,P[2]+k*b+s*j*.16,vx*drag+(random()-.5)*1.1,.35+random()*.7+(o.kind==='spray'?.6:0),vz*drag+(random()-.5)*1.1,o.size*(.75+random()*.5),o.kind==='smoke'?3.2:2.6,o.alpha*(.7+random()*.5),o.life*(.8+random()*.4),0)
    }
    dirt[i]=min(3,dirt[i]+o.clods*dt);if(!o.clods)dirt[i]=0
    while(dirt[i]>=1){dirt[i]--;const back=1.5+random()*3.5;throwUp(snow>.25?TONE.snow:TONE.soil,P[0],P[1]+.08,P[2],vx*.45-s*back+(random()-.5)*2,1.4+random()*2.6,vz*.45+k*back+(random()-.5)*2,.02+random()*.028,0,.9,.9,9.81)}
    // The dust of a landing.
    if(down)for(let q=0;q<4;q++){const a=random()*6.3,r=1+random()*1.6;throwUp(wet>.25?TONE.spray:snow>.25?TONE.snow:car.soft4[i]>.1?TONE.grass:TONE.gravel,P[0],P[1]+.12,P[2],vx*.3+cos(a)*r,.4+random()*.5,vz*.3+sin(a)*r,.34,2.6,.2,.9,0)}
   }
  }
  // ---- draw what lives ----
  n=0;alive=0
  if(!cam)return
  right.setFromMatrixColumn(cam.matrixWorld,0);up.setFromMatrixColumn(cam.matrixWorld,1)
  for(const p of pool){
   if(p.age>=1)continue
   p.age=min(1,p.age+dt/p.life);alive++
   if(p.falls){p.vy-=p.falls*dt;if(p.y+p.vy*dt<p.floor){p.y=p.floor;p.vx*=.4;p.vz*=.4;p.vy=abs(p.vy)*.25}}
   else{const d=Math.exp(-dt*2.1);p.vx*=d;p.vz*=d;p.vy=p.vy*d+.35*dt}
   p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt
   const r=p.size*(1+p.grow*Math.sqrt(p.age))*.5,c=cos(p.turn+p.age*.7)*r,q=sin(p.turn+p.age*.7)*r,a=p.falls?p.alpha*(1-smooth(.75,1,p.age)):p.alpha*min(1,p.age*9)*(1-p.age)**1.35
   quad(p.x,p.y,p.z,right.x*c+up.x*q,right.y*c+up.y*q,right.z*c+up.z*q,up.x*c-right.x*q,up.y*c-right.y*q,up.z*c-right.z*q,p.tone[0]*day,p.tone[1]*day,p.tone[2]*day,a)
  }
  // Motes in the air stand still in the town. At speed they draw a line for as long as the eye
  // needs for one look. Never in the middle of the picture, never in front of the car.
  const v=driving?hypot(car.u,car.v):0,strength=calm?0:smooth(17,50,v)*.2*(1-.6*dark)*(1-.7*rain)
  if(strength>.004){
   const s=sin(car.syaw),k=cos(car.syaw),wx=(car.u*s+car.v*k)/v,wz=(-car.u*k+car.v*s)/v,long=.06+v*.017,C=cam.position
   for(const f of flecks){
    let rx=f.x-C.x,rz=f.z-C.z,ahead=rx*wx+rz*wz,aside=-rx*wz+rz*wx
    if(ahead<-1||ahead>64||abs(aside)>16){
     const first=f.x>1e8;ahead=first?random()*60:44+random()*18;aside=(random()<.5?-1:1)*(2.6+random()**1.6*9)
     f.x=C.x+wx*ahead-wz*aside;f.z=C.z+wz*ahead+wx*aside;f.y=car.rideHeight+.25+random()**1.4*4.4;rx=f.x-C.x;rz=f.z-C.z
    }
    const ry=f.y-C.y,d=hypot(rx,ry,rz)||1,a=strength*smooth(62,34,d)*smooth(1.4,4,d);if(a<.004)continue
    // Across the line and across the look.
    let ux=-wz*ry,uy=wz*rx-wx*rz,uz=wx*ry;const m=hypot(ux,uy,uz)||1,w=(.007+d*.0007)/m
    quad(f.x,f.y,f.z,wx*long*.5,0,wz*long*.5,ux*w,uy*w,uz*w,.86*day,.86*day,.83*day,a)
   }
  }
  air.setDrawRange(0,n*6);cloud.visible=n>0
  if(n){pos.clearUpdateRanges();col.clearUpdateRanges();pos.addUpdateRange(0,n*12);col.addUpdateRange(0,n*16);pos.needsUpdate=col.needsUpdate=true}
 }
 function clear(){used=next=0;ground.setDrawRange(0,0);strip.visible=cloud.visible=false;for(const p of pool)p.age=1;for(const e of last)e.on=false}
 return {tick,clear,strip,cloud,get marks(){return used},get alive(){return alive}}
}
