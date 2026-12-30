// Rigid bodies with Jolt Physics (C++ as WebAssembly, jolt-physics 1.1.2, MIT).
// This file is the world itself: no three, no DOM. It runs in jolt-worker.js, in the page and in Node.
//   const w=joltWorld(Jolt,{budget:200})
//   w.area(key,{x,z,size,n,heights,boxes})   ground and walls of one square, w.drop(key)
//   w.spawn(id,{shape,mass,pose,velocity,spin,kind,foot,small})   w.remove(id)  w.push(id,impulse,at)  w.set(id,{pose,velocity,spin})
//   w.car(id,{x,y,z,yaw,vx,vz,turn,hl,hw,tall,mass})   a heavy box that something else drives
//   w.doll(id,{parts,links,...})  w.muscle(id,{aims,strength,damping})   a person, made by jolt-ragdoll.js
//   w.step(dt)   w.read(out)   w.contacts   w.losses
// Metres, kilograms, seconds, y up, quaternions x,y,z,w. A pose is [x,y,z, x,y,z,w].
export const RATE=60,FIELDS=15,STILL=1,GONE=2,FREE=4,WOKEN=8
// Rub and bounce, damping of the turn (a drum does not roll for ever), kg/m3 when no mass is given.
// Estimates from tables of building materials, not measurements.
export const KINDS={
 metal:[.42,.22,.12,900],pole:[.5,.12,.2,700],wood:[.55,.18,.15,500],concrete:[.68,.06,.12,2200],brick:[.7,.06,.15,1800],stone:[.68,.08,.18,2300],
 plastic:[.42,.32,.25,120],bin:[.45,.24,.55,90],glass:[.35,.08,.15,2400],sign:[.42,.2,.2,600],fence:[.5,.14,.2,300],car:[.45,.12,.15,350],leaf:[.8,0,1.6,60],body:[.72,.04,.1,1000],other:[.5,.15,.2,600]}
export const LAYER={STATIC:0,MOVING:1,SMALL:2,CAR:3,LIMB:4}
const {min,max,abs,hypot,sin,cos,sqrt,floor,PI}=Math
const REACH=600

export function joltWorld(J,{budget=200,bodies=1024,sleepAfter=.5,sleepBelow=.05}={}){
 // ---- layers ----
 const L=LAYER,pairs=new J.ObjectLayerPairFilterTable(5)
 for(const [a,b] of [[1,0],[1,1],[1,2],[1,3],[1,4],[2,0],[2,3],[4,0],[4,3],[4,4]])pairs.EnableCollision(a,b)
 const still=new J.BroadPhaseLayer(0),loose=new J.BroadPhaseLayer(1),phases=new J.BroadPhaseLayerInterfaceTable(5,2)
 phases.MapObjectToBroadPhaseLayer(0,still);for(let k=1;k<5;k++)phases.MapObjectToBroadPhaseLayer(k,loose)
 const settings=new J.JoltSettings();settings.mMaxBodies=bodies;settings.mMaxBodyPairs=8192;settings.mMaxContactConstraints=6144;settings.mMaxWorkerThreads=0
 settings.mObjectLayerPairFilter=pairs;settings.mBroadPhaseLayerInterface=phases;settings.mObjectVsBroadPhaseLayerFilter=new J.ObjectVsBroadPhaseLayerFilterTable(phases,2,pairs,5)
 const jolt=new J.JoltInterface(settings);J.destroy(settings)
 const system=jolt.GetPhysicsSystem(),iface=system.GetBodyInterface(),earth=J.JoltInterface.prototype.sGetFixedToWorldBody()
 {const s=system.GetPhysicsSettings();s.mTimeBeforeSleep=sleepAfter;s.mPointVelocitySleepThreshold=sleepBelow;system.SetPhysicsSettings(s)}
 const DYNAMIC=J.EMotionType_Dynamic,FIXED=J.EMotionType_Static,ON=J.EActivation_Activate,OFF=J.EActivation_DontActivate
 // ---- small helpers: one object each, used again and again ----
 const v3=new J.Vec3(0,0,0),v3b=new J.Vec3(0,0,0),r3=new J.RVec3(0,0,0),q4=new J.Quat(0,0,0,1)
 const V=(x,y,z)=>{v3.Set(x,y,z);return v3},W=(x,y,z)=>{v3b.Set(x,y,z);return v3b},P=(x,y,z)=>{r3.Set(x-ox,y,z-oz);return r3},Q=(x,y,z,w)=>{const l=1/(hypot(x,y,z,w)||1);q4.Set(x*l,y*l,z*l,w*l);return q4}
 // Numbers of 32 bits are fine near the origin only, so the origin follows the visitor while nothing lies about.
 let ox=0,oz=0,placed=false
 const areas=new Map(),list=new Map(),cars=new Map(),dolls=new Map(),order=[],contacts=[],losses=[],gone=[],lost=[]
 let rest=0,time=0,count=0,h=1/RATE
 const made=s=>{const r=s.Create();if(r.HasError()){const e=r.GetError().c_str();r.Clear();J.destroy(s);throw Error('[jolt] shape '+e)}const q=r.Get();q.AddRef();r.Clear();J.destroy(s);return q}

 // ---- shapes ----
 const least=.02
 function shapeOf(s){
  if(s.box){const [a,b,c]=s.box.map(v=>max(least,abs(v))),r=min(.04,min(a,b,c)*.45);const q=new J.BoxShape(V(a,b,c),r);q.AddRef();return q}
  if(s.sphere){const q=new J.SphereShape(max(least,s.sphere));q.AddRef();return q}
  // Along y: radius, half the length of the straight part.
  if(s.capsule){const q=new J.CapsuleShape(max(.01,s.capsule[1]),max(least,s.capsule[0]));q.AddRef();return q}
  if(s.cylinder){const [r,b]=s.cylinder,q=new J.CylinderShape(max(least,b),max(least,r),min(.03,r*.4,b*.4));q.AddRef();return q}
  if(s.hull){const g=new J.ConvexHullShapeSettings();for(let k=0;k+2<s.hull.length;k+=3)g.mPoints.push_back(V(s.hull[k],s.hull[k+1],s.hull[k+2]));g.mMaxConvexRadius=.02;return made(g)}
  if(s.compound){
   const g=new J.StaticCompoundShapeSettings(),own=[]
   for(const c of s.compound){const q=shapeOf(c),t=c.turn||[0,0,0,1],a=c.at||[0,0,0];own.push(q);g.AddShapeShape(V(...a),Q(...t),q,0)}
   const r=made(g);for(const q of own)q.Release();return r
  }
  throw Error('[jolt] unknown shape')
 }
 // The box around it, for the floor below and for what is small.
 function sizeOf(s){
  if(s.box)return s.box.map(abs);if(s.sphere)return [s.sphere,s.sphere,s.sphere];if(s.capsule)return [s.capsule[0],s.capsule[0]+s.capsule[1],s.capsule[0]];if(s.cylinder)return [s.cylinder[0],s.cylinder[1],s.cylinder[0]]
  const o=[0,0,0];if(s.hull)s.hull.forEach((v,k)=>{o[k%3]=max(o[k%3],abs(v))});if(s.compound)for(const c of s.compound){const q=sizeOf(c),m=c.turn&&abs(c.turn[3])<.999?hypot(...q):0,a=c.at||[0,0,0];for(let k=0;k<3;k++)o[k]=max(o[k],abs(a[k])+(m||q[k]))}
  return o
 }

 // ---- the still world ----
 const heightAt=(x,z)=>{
  for(const a of areas.values()){
   const u=(x-a.x)/a.step,v=(z-a.z)/a.step;if(u<0||v<0||u>a.n-1||v>a.n-1)continue
   const i=min(a.n-2,floor(u)),j=min(a.n-2,floor(v)),p=u-i,q=v-j,H=a.heights,k=j*a.n+i
   return (H[k]*(1-p)+H[k+1]*p)*(1-q)+(H[k+a.n]*(1-p)+H[k+a.n+1]*p)*q
  }
  return null
 }
 function fixed(shape,x,y,z){
  const s=new J.BodyCreationSettings(shape,P(x,y,z),Q(0,0,0,1),FIXED,L.STATIC);s.mFriction=.75;s.mRestitution=.05
  const b=iface.CreateBody(s);J.destroy(s);shape.Release();if(!J.getPointer(b))throw Error('[jolt] too many bodies')
  b.SetUserData(0);iface.AddBody(b.GetID(),OFF);return b
 }
 // heights: n by n, rows along x. boxes: [x,y,z middle, half x,y,z, turn about y] one after the other.
 function area(key,{x,z,size,n,heights,boxes=[]}){
  if(!placed||!list.size&&!dolls.size&&hypot(x-ox,z-oz)>REACH)rebase(x+size/2,z+size/2,key)
  drop(key)
  const step=size/(n-1),g=new J.HeightFieldShapeSettings(),a={x,z,size,n,step,heights,bodies:[]}
  g.mOffset.Set(0,0,0);g.mScale.Set(step,1,step);g.mSampleCount=n;g.mBlockSize=4;g.mHeightSamples.resize(n*n)
  const at=J.getPointer(g.mHeightSamples.data())>>2;J.HEAPF32.set(heights,at)
  a.bodies.push(fixed(made(g),x,0,z))
  if(boxes.length){
   const c=new J.StaticCompoundShapeSettings(),mx=x+size/2,mz=z+size/2
   const lone=boxes.length===7
   for(let k=0;k+6<boxes.length;k+=7){
    const q=new J.BoxShape(W(max(.03,boxes[k+3]),max(.03,boxes[k+4]),max(.03,boxes[k+5])),.02);q.AddRef()
    c.AddShapeShape(V(boxes[k]-mx,boxes[k+1],boxes[k+2]-mz),Q(0,sin(boxes[k+6]/2),0,cos(boxes[k+6]/2)),q,0)
    // A compound of one is refused by some builds: a second one deep below.
    if(lone)c.AddShapeShape(V(0,-900,0),Q(0,0,0,1),q,0)
    q.Release()
   }
   a.bodies.push(fixed(made(c),mx,0,mz))
  }
  areas.set(key,a);a.boxes=boxes.length/7
 }
 function drop(key){const a=areas.get(key);if(!a)return;areas.delete(key);for(const b of a.bodies){iface.RemoveBody(b.GetID());iface.DestroyBody(b.GetID())}}
 // The squares that go with the old origin are told, so that they are sent again.
 function rebase(x,z,but){for(const k of [...areas.keys()]){if(k!==but)lost.push(k);drop(k)}for(const k of [...cars.keys()])uncar(k);ox=Math.round(x);oz=Math.round(z);placed=true}

 // ---- bodies ----
 function create(shape,{mass,inertia,pose,velocity=[0,0,0],spin=[0,0,0],layer,kind='other',swift=false,dofs=0,gravity=1,damp=.04}){
  const k=KINDS[kind]||KINDS.other,s=new J.BodyCreationSettings(shape,P(pose[0],pose[1],pose[2]),Q(pose[3]||0,pose[4]||0,pose[5]||0,pose[6]??1),DYNAMIC,layer)
  s.mFriction=k[0];s.mRestitution=k[1];s.mAngularDamping=k[2];s.mLinearDamping=damp;s.mGravityFactor=gravity;s.mMaxAngularVelocity=30;s.mMaxLinearVelocity=90
  s.mLinearVelocity.Set(...velocity);s.mAngularVelocity.Set(...spin)
  if(swift)s.mMotionQuality=J.EMotionQuality_LinearCast
  if(dofs)s.mAllowedDOFs=dofs
  const m=s.mMassPropertiesOverride
  if(inertia){s.mOverrideMassProperties=J.EOverrideMassProperties_MassAndInertiaProvided;m.mMass=mass;const I=m.mInertia;for(let c=0;c<3;c++)I.SetColumn4(c,vec4(inertia[3*c],inertia[3*c+1],inertia[3*c+2],0));I.SetColumn4(3,vec4(0,0,0,1))}
  else{s.mOverrideMassProperties=J.EOverrideMassProperties_CalculateInertia;m.mMass=mass}
  const b=iface.CreateBody(s);J.destroy(s);shape.Release()
  if(!J.getPointer(b))throw Error('[jolt] too many bodies')
  return b
 }
 let v4=null;const vec4=(x,y,z,w)=>{v4??=new J.Vec4(0,0,0,0);v4.Set(x,y,z,w);return v4}
 function volume(s){return s.box?8*s.box[0]*s.box[1]*s.box[2]:s.sphere?4.19*s.sphere**3:s.capsule?PI*s.capsule[0]**2*(2*s.capsule[1]+1.33*s.capsule[0]):s.cylinder?2*PI*s.cylinder[0]**2*s.cylinder[1]:s.compound?s.compound.reduce((n,c)=>n+volume(c),0):.1}
 function spawn(id,o){
  if(list.has(id))remove(id)
  // The oldest that lies still gives its place, else the oldest of all. It stays drawn where it is.
  while(order.length>=budget){let k=order.findIndex(b=>!b.body.IsActive()&&!b.keep);if(k<0)k=0;const b=order[k];gone.push(b.id);remove(b.id)}
  const size=sizeOf(o.shape),kind=o.kind||'other',mass=max(.05,o.mass||volume(o.shape)*(KINDS[kind]||KINDS.other)[3]),v=o.velocity||[0,0,0]
  const small=o.small??max(...size)<.13
  const body=create(shapeOf(o.shape),{mass,pose:o.pose,velocity:v,spin:o.spin,kind,layer:small?L.SMALL:L.MOVING,swift:min(...size)*2<hypot(...v)/RATE*1.5||min(...size)<.05,damp:o.drag})
  const b={id,body,mass,size,low:min(...size),kind,born:time,foot:null,still:false,seen:-1,told:0,keep:!!o.keep,held:0}
  body.SetUserData(++count);index.set(count,b);b.serial=count
  iface.AddBody(body.GetID(),ON);list.set(id,b);order.push(b)
  if(o.foot)plant(b,o.foot)
  return b
 }
 const index=new Map()
 function remove(id){
  const b=list.get(id);if(!b)return
  if(b.foot)unfoot(b)
  list.delete(id);index.delete(b.serial);order.splice(order.indexOf(b),1);iface.RemoveBody(b.body.GetID());iface.DestroyBody(b.body.GetID())
 }
 // ---- the joint at the foot of a pole ----
 // at: the place in the world. force N and torque Nm that it bears. stay: how much the bent steel
 // still holds after that (N), so the pole lies down about its foot instead of flying off. bent: broken from the start.
 function plant(b,{at,force=6e4,torque=2e4,stay=0,bent=false}){
  b.foot={at,force,torque,stay,joint:null,bent:false}
  if(bent)return bend(b)
  // A joint with no freedom that says what it bears (the fixed one of the library does not).
  const s=new J.SwingTwistConstraintSettings();s.mSpace=J.EConstraintSpace_WorldSpace;s.mPosition1=s.mPosition2=P(...at);s.mTwistAxis1=s.mTwistAxis2=V(0,1,0);s.mPlaneAxis1=s.mPlaneAxis2=V(1,0,0)
  s.mNormalHalfConeAngle=s.mPlaneHalfConeAngle=s.mTwistMinAngle=s.mTwistMaxAngle=0
  b.foot.joint=joined(s,J.SwingTwistConstraint,earth,b.body)
 }
 function joined(s,Kind,a,b){const c=J.castObject(s.Create(a,b),Kind);J.destroy(s);c.AddRef();system.AddConstraint(c);return c}
 function unjoin(c){system.RemoveConstraint(c);c.Release()}
 function unfoot(b){if(b.foot?.joint)unjoin(b.foot.joint);b.foot=null}
 function bend(b){
  const f=b.foot;if(f.joint)unjoin(f.joint);f.joint=null
  if(!f.stay||f.bent){b.foot=null;b.free=true;return}
  const s=new J.PointConstraintSettings();s.mSpace=J.EConstraintSpace_WorldSpace;s.mPoint1=s.mPoint2=P(...f.at)
  f.bent=b.free=true;f.joint=joined(s,J.PointConstraint,earth,b.body)
 }
 function feet(){
  for(const b of order){
   const f=b.foot;if(!f?.joint||!b.body.IsActive())continue
   const p=f.joint.GetTotalLambdaPosition(),force=hypot(p.GetX(),p.GetY(),p.GetZ())/h
   if(f.bent){if(force>f.stay)bend(b);continue}
   const torque=hypot(f.joint.GetTotalLambdaTwist(),f.joint.GetTotalLambdaSwingY(),f.joint.GetTotalLambdaSwingZ())/h
   if(force>f.force||torque>f.torque)bend(b)
  }
 }
 function push(id,impulse,at){const b=list.get(id);if(!b)return;const i=b.body.GetID();iface.ActivateBody(i);at?iface.AddImpulse(i,V(...impulse),P(...at)):iface.AddImpulse(i,V(...impulse))}
 function set(id,{pose,velocity,spin}){
  const b=list.get(id);if(!b)return;const i=b.body.GetID()
  if(pose)iface.SetPositionAndRotation(i,P(pose[0],pose[1],pose[2]),Q(pose[3],pose[4],pose[5],pose[6]),ON);if(velocity)iface.SetLinearVelocity(i,V(...velocity));if(spin)iface.SetAngularVelocity(i,V(...spin))
  iface.ActivateBody(i)
 }

 // ---- cars: driven by car-physics.js, heavy here ----
 // The bonnet, the windscreen and the roof from the side, so a person or a pole comes over it.
 function carShape(hl,hw,tall){
  const wedge=p=>{const o=[];for(const s of [-1,1])for(const [y,z,k=1] of p)o.push(s*hw*k,y,z);return o},g=.26
  if(tall)return {compound:[{hull:wedge([[g,-hl],[tall*.42,-hl],[tall,-hl+.45],[tall,hl],[g,hl]])},{hull:wedge([[g,-hl+.1],[.5,-hl+.1],[g,hl-.1],[.5,hl-.1]])}]}
  return {compound:[{hull:wedge([[g,-hl+.12,.9],[.62,-hl,.94],[.94,-hl+1.1],[.98,hl-.9],[.7,hl],[g,hl-.12]])},{hull:wedge([[.8,-hl+1],[1.42,-hl+1.95,.82],[1.42,hl-1.6,.82],[.8,hl-.85]])}]}
 }
 function car(id,c){
  let k=cars.get(id)
  if(c===null)return uncar(id)
  const key=[c.hl,c.hw,c.tall||0].map(v=>v.toFixed(2)).join()
  if(k&&k.key!==key){uncar(id);k=null}
  if(!k){
   const dofs=J.EAllowedDOFs_TranslationX|J.EAllowedDOFs_TranslationZ|J.EAllowedDOFs_RotationY
   const body=create(shapeOf(carShape(c.hl,c.hw,c.tall)),{mass:c.mass||1450,pose:[c.x,c.y,c.z,0,sin(-c.yaw/2),0,cos(c.yaw/2)],layer:L.CAR,kind:'car',dofs,gravity:0,damp:0,swift:false})
   body.SetAllowSleeping(false);k={id,body,key,mass:c.mass||1450,car:true,hit:false};body.SetUserData(++count);index.set(count,k);k.serial=count;iface.AddBody(body.GetID(),ON);cars.set(id,k)
  }
  // yaw of the game: 0 looks to -z, grows to the right; about y that is the other way round.
  const i=k.body.GetID();iface.SetPositionRotationAndVelocity(i,P(c.x,c.y,c.z),Q(0,sin(-c.yaw/2),0,cos(c.yaw/2)),V(c.vx,0,c.vz),W(0,-(c.turn||0),0));iface.ActivateBody(i)
  k.vx=c.vx;k.vz=c.vz;k.w=-(c.turn||0);k.hit=false;k.age=0;return k
 }
 function uncar(id){const k=cars.get(id);if(!k)return;cars.delete(id);index.delete(k.serial);iface.RemoveBody(k.body.GetID());iface.DestroyBody(k.body.GetID())}

 // ---- who touches whom, how hard ----
 const listener=new J.ContactListenerJS()
 listener.OnContactValidate=()=>J.ValidateResult_AcceptAllContactsForThisBodyPair
 const user=p=>index.get(J.wrapPointer(p,J.Body).GetUserData())
 function touched(p1,p2,m,fresh){
  const a=user(p1),b=user(p2)
  if(a?.car||b?.car){const c=a?.car?a:b,o=c===a?b:a;if(o&&(o.doll||time-o.born>.3))c.hit=true}
  if(!fresh||!a&&!b)return
  const A=J.wrapPointer(p1,J.Body),B=J.wrapPointer(p2,J.Body),M=J.wrapPointer(m,J.ContactManifold),N=M.mWorldSpaceNormal,nx=N.GetX(),ny=N.GetY(),nz=N.GetZ()
  const at=M.GetWorldSpaceContactPointOn1(0),x=at.GetX(),y=at.GetY(),z=at.GetZ()
  let vn=0
  for(const [body,s] of [[A,1],[B,-1]]){
   if(body.IsStatic())continue
   const v=body.GetLinearVelocity(),vx=v.GetX(),vy=v.GetY(),vz=v.GetZ(),w=body.GetAngularVelocity(),wx=w.GetX(),wy=w.GetY(),wz=w.GetZ(),c=body.GetCenterOfMassPosition(),rx=x-c.GetX(),ry=y-c.GetY(),rz=z-c.GetZ()
   vn+=s*((vx+wy*rz-wz*ry)*nx+(vy+wz*rx-wx*rz)*ny+(vz+wx*ry-wy*rx)*nz)
  }
  if(vn<.8)return
  const o=a||b,big=a&&b?a.mass<b.mass?a:b:o;if(contacts.length>63||time-(big.told??-1)<.08&&vn<(big.loud||0)*1.3)return
  big.told=time;big.loud=vn
  // An estimate: closing speed times the mass that takes part. A corner carries about half of a body.
  const mass=a&&b?a.mass*b.mass/(a.mass+b.mass):o.mass
  if(o.doll)o.doll.blow=max(o.doll.blow,vn);if(b?.doll)b.doll.blow=max(b.doll.blow,vn)
  contacts.push({a:a?.id??0,b:b?.id??0,x:x+ox,y,z:z+oz,nx,ny,nz,speed:vn,impulse:mass*vn*.5,kind:big.kind||'other',car:!!(a?.car||b?.car)})
 }
 listener.OnContactAdded=(a,b,m)=>touched(a,b,m,true)
 listener.OnContactPersisted=(a,b,m)=>{if(cars.size)touched(a,b,m,false)}
 listener.OnContactRemoved=()=>{}
 system.SetContactListener(listener)

 // ---- people, see jolt-ragdoll.js for the figures ----
 // parts: {mass,half,radius,dir,pose,velocity,spin,inertia}, links: {a,b,ra,rb, axis.. of hinge or cone}
 function doll(id,o){
  undoll(id)
  const d={id,parts:[],links:[],asleep:false,blow:0,time:0,quiet:0,damping:0}
  const filter=new J.GroupFilterTable(o.parts.length)
  for(const [a,b] of o.apart)filter.DisableCollision(min(a,b),max(a,b))
  o.parts.forEach((p,i)=>{
   // The capsule lies along dir in the axes of the part.
   const [x,y,z]=p.dir,t=y<-.9999?[1,0,0,0]:[z,0,-x,1+y],shape=shapeOf({compound:[{capsule:[p.radius,p.half],turn:t},...(p.more||[])]})
   const body=create(shape,{mass:p.mass,inertia:tensor(p),pose:p.pose,velocity:p.velocity,spin:p.spin,layer:L.LIMB,kind:'body',damp:.05})
   const k={id,body,mass:p.mass,doll:d,part:i,kind:'body',born:time};body.SetUserData(++count);index.set(count,k);k.serial=count
   const g=body.GetCollisionGroup();g.SetGroupFilter(filter);g.SetGroupID(count-i);g.SetSubGroupID(i)
   iface.AddBody(body.GetID(),ON);d.parts.push(k)
  })
  for(const l of o.links){
   const a=d.parts[l.a].body,b=d.parts[l.b].body
   let c
   if(l.hinge){
    const s=new J.HingeConstraintSettings();s.mSpace=J.EConstraintSpace_LocalToBodyCOM
    s.mPoint1.Set(...com(a,l.ra));s.mPoint2.Set(...com(b,l.rb));s.mHingeAxis1.Set(...l.axis1);s.mHingeAxis2.Set(...l.axis2);s.mNormalAxis1.Set(...l.normal1);s.mNormalAxis2.Set(...l.normal2);s.mLimitsMin=-l.half;s.mLimitsMax=l.half
    s.mMaxFrictionTorque=l.friction||0;motor(s.mMotorSettings,l.power);c=joined(s,J.HingeConstraint,a,b);c.SetMotorState(J.EMotorState_Position)
   }else{
    const s=new J.SwingTwistConstraintSettings();s.mSpace=J.EConstraintSpace_LocalToBodyCOM
    s.mPosition1.Set(...com(a,l.ra));s.mPosition2.Set(...com(b,l.rb));s.mTwistAxis1.Set(...l.axis1);s.mTwistAxis2.Set(...l.axis2);s.mPlaneAxis1.Set(...l.normal1);s.mPlaneAxis2.Set(...l.normal2)
    s.mNormalHalfConeAngle=s.mPlaneHalfConeAngle=l.cone;s.mTwistMinAngle=-l.twist;s.mTwistMaxAngle=l.twist;s.mMaxFrictionTorque=l.friction||0;motor(s.mSwingMotorSettings,l.power);motor(s.mTwistMotorSettings,l.power)
    c=joined(s,J.SwingTwistConstraint,a,b);c.SetSwingMotorState(J.EMotorState_Position);c.SetTwistMotorState(J.EMotorState_Position)
   }
   d.links.push({...l,c,now:l.cone})
  }
  dolls.set(id,d);return d
 }
 const tensor=({across:a,along:b,dir:d})=>{const o=[];for(let c=0;c<3;c++)for(let r=0;r<3;r++)o.push((r===c?a:0)+(b-a)*d[r]*d[c]);return o}
 const com=(body,p)=>{const c=body.GetShape().GetCenterOfMass();return [p[0]-c.GetX(),p[1]-c.GetY(),p[2]-c.GetZ()]}
 function motor(m,power){m.mSpringSettings.mFrequency=2.2;m.mSpringSettings.mDamping=1;m.mMinTorqueLimit=-power;m.mMaxTorqueLimit=power}
 // aims: a quaternion of every joint, part b seen from part a. strength 0..1.
 function muscle(id,{aims,strength=0}){
  const d=dolls.get(id);if(!d)return
  d.links.forEach((l,k)=>{
   const top=l.power*strength
   if(l.hinge){const m=l.c.GetMotorSettings();m.mMinTorqueLimit=-top;m.mMaxTorqueLimit=top;l.c.SetTargetAngle(max(-l.half,min(l.half,aims[k][4])))}
   else{for(const m of [l.c.GetSwingMotorSettings(),l.c.GetTwistMotorSettings()]){m.mMinTorqueLimit=-top;m.mMaxTorqueLimit=top}l.c.SetTargetOrientationBS(Q(aims[k][0],aims[k][1],aims[k][2],aims[k][3]))}
  })
 }
 function kick(id,part,impulse,at){const d=dolls.get(id);if(!d)return;const i=d.parts[part].body.GetID();iface.ActivateBody(i);at?iface.AddImpulse(i,V(...impulse),P(...at)):iface.AddImpulse(i,V(...impulse));d.quiet=0}
 function speedUp(id,speeds){const d=dolls.get(id);if(!d)return;d.parts.forEach((p,k)=>iface.AddLinearVelocity(p.body.GetID(),V(speeds[3*k],speeds[3*k+1],speeds[3*k+2])));d.quiet=0}
 function undoll(id){const d=dolls.get(id);if(!d)return;dolls.delete(id);for(const l of d.links)unjoin(l.c);for(const p of d.parts){index.delete(p.serial);iface.RemoveBody(p.body.GetID());iface.DestroyBody(p.body.GetID())}}
 function calm(d,dt){
  d.time+=dt;let fast=0
  for(const p of d.parts){const v=p.body.GetLinearVelocity();fast=max(fast,hypot(v.GetX(),v.GetY(),v.GetZ()))}
  // A pose beyond a limit comes back into it by and by.
  for(const l of d.links)if(!l.hinge&&l.now>l.most){l.now=max(l.most,l.now-dt*1.6);l.c.SetNormalHalfConeAngle(l.now);l.c.SetPlaneHalfConeAngle(l.now)}
  d.quiet=fast<.17+min(.4,max(0,d.time-2)*.11)?d.quiet+dt:0
  d.asleep=d.quiet>.4||d.time>8&&fast<.9
  if(d.asleep)for(const p of d.parts)iface.DeactivateBody(p.body.GetID())
 }

 // ---- time ----
 function step(dt){
  contacts.length=losses.length=0
  dt=min(.1,max(0,dt||0));rest+=dt;let n=min(5,floor(rest*RATE+1e-6));rest-=n/RATE;if(n===5)rest=min(rest,1/RATE)
  for(const c of cars.values()){c.age+=dt;if(c.age>.4){uncar(c.id)}}
  for(let k=0;k<n;k++){jolt.Step(h,1);time+=h;feet()}
  if(n){
   for(const c of cars.values())if(c.hit){const v=c.body.GetLinearVelocity(),x=v.GetX()-c.vx,z=v.GetZ()-c.vz,w=c.body.GetAngularVelocity().GetY()-c.w;if(hypot(x,z)>.004||abs(w)>.004)losses.push({id:c.id,x,z,turn:-w});c.vx+=x;c.vz+=z;c.w+=w;c.hit=false}
   // Nothing falls through the ground or out of the squares that are there.
   for(const b of order){
    if(!b.body.IsActive())continue
    const p=b.body.GetPosition(),x=p.GetX()+ox,y=p.GetY(),z=p.GetZ()+oz,g=heightAt(x,z)
    if(g===null){iface.SetLinearVelocity(b.body.GetID(),V(0,0,0));iface.SetAngularVelocity(b.body.GetID(),V(0,0,0));iface.DeactivateBody(b.body.GetID())}
    else if(y<g-.12){rescued++;iface.SetPosition(b.body.GetID(),P(x,g+b.low+.02,z),ON);iface.SetLinearVelocity(b.body.GetID(),V(0,0,0))}
   }
   for(const d of dolls.values()){
    // Somebody who lies is pushed by a car: he moves again.
    if(d.asleep&&d.told&&d.parts[0].body.IsActive()){d.asleep=d.told=false;d.quiet=0;d.time=min(d.time,4)}
    if(!d.asleep)calm(d,n*h)
   }
  }
  return n
 }
 let rescued=0
 // What moved since the last time, FIELDS numbers each: id, place, turn, speed, spin, flags.
 // Between two steps the bodies are drawn on their way: a step moves by its last speed.
 function row(out,o,id,body,flags,back){
  const p=body.GetPosition(),x=p.GetX(),y=p.GetY(),z=p.GetZ(),q=body.GetRotation();let a=q.GetX(),b=q.GetY(),c=q.GetZ(),w=q.GetW()
  const v=body.GetLinearVelocity(),vx=v.GetX(),vy=v.GetY(),vz=v.GetZ(),s=body.GetAngularVelocity(),X=s.GetX(),Y=s.GetY(),Z=s.GetZ()
  if(back){const f=-back/2,e=a,g=b,i=c,j=w;a+=f*(X*j+Y*i-Z*g);b+=f*(Y*j+Z*e-X*i);c+=f*(Z*j+X*g-Y*e);w-=f*(X*e+Y*g+Z*i);const l=1/hypot(a,b,c,w);a*=l;b*=l;c*=l;w*=l}
  out[o]=id;out[o+1]=x+ox-vx*back;out[o+2]=y-vy*back;out[o+3]=z+oz-vz*back;out[o+4]=a;out[o+5]=b;out[o+6]=c;out[o+7]=w;out[o+8]=vx;out[o+9]=vy;out[o+10]=vz;out[o+11]=X;out[o+12]=Y;out[o+13]=Z;out[o+14]=flags
 }
 function read(out){
  let n=0;const most=floor(out.length/FIELDS),back=max(0,h-rest)
  for(const id of gone){if(n<most){out.fill(0,n*FIELDS,n*FIELDS+FIELDS);out[n*FIELDS]=id;out[n*FIELDS+14]=GONE;n++}}
  gone.length=0
  for(const b of order){
   const on=b.body.IsActive();if(!on&&b.still)continue
   if(n>=most)break
   row(out,n*FIELDS,b.id,b.body,(on?0:STILL)|(b.free?FREE:0)|(on&&b.still?WOKEN:0),on?back:0);b.still=!on;n++
  }
  return n
 }
 // People: 7 numbers for each part, in the order of the parts.
 function people(){
  const out=[]
  for(const d of dolls.values()){
   if(d.asleep&&d.told)continue
   const a=new Float32Array(d.parts.length*7),back=d.asleep?0:max(0,h-rest),t=new Float32Array(FIELDS);let touching=false
   d.parts.forEach((p,k)=>{row(t,0,0,p.body,0,back);a.set(t.subarray(1,8),k*7)})
   const v=d.parts[2].body.GetLinearVelocity(),u=d.parts[0].body.GetLinearVelocity()
   out.push({id:d.id,parts:a,asleep:d.asleep,blow:d.blow,chest:[v.GetX(),v.GetY(),v.GetZ()],speed:hypot(u.GetX(),u.GetY(),u.GetZ())});d.blow=0;d.told=d.asleep
  }
  return out
 }
 // For the tests: energy of the bodies above the level 0.
 function energy(only=null){
  let e=0
  const one=(body,m)=>{
   const p=body.GetCenterOfMassPosition().GetY(),v=body.GetLinearVelocity(),s=v.GetX()**2+v.GetY()**2+v.GetZ()**2,w=body.GetAngularVelocity(),X=w.GetX(),Y=w.GetY(),Z=w.GetZ();e+=m*9.81*p+.5*m*s
   if(!body.IsActive()||X*X+Y*Y+Z*Z<1e-9)return
   const I=body.GetInverseInertia(),c=[0,1,2].map(k=>{const q=I.GetColumn3(k);return [q.GetX(),q.GetY(),q.GetZ()]})
   const [A,D,G]=c[0],[B,E,H]=c[1],[C,F,K]=c[2],det=A*(E*K-F*H)-B*(D*K-F*G)+C*(D*H-E*G)||1
   const x=((E*K-F*H)*X+(C*H-B*K)*Y+(B*F-C*E)*Z)/det,y=((F*G-D*K)*X+(A*K-C*G)*Y+(C*D-A*F)*Z)/det,z=((D*H-E*G)*X+(B*G-A*H)*Y+(A*E-B*D)*Z)/det
   e+=.5*(X*x+Y*y+Z*z)
  }
  for(const b of order)if(!only||only===b.id)one(b.body,b.mass)
  for(const d of dolls.values())for(const p of d.parts)one(p.body,p.mass)
  return e
 }
 function clear(){for(const k of [...list.keys()])remove(k);for(const k of [...dolls.keys()])undoll(k);for(const k of [...cars.keys()])uncar(k);gone.length=0}
 function dispose(){clear();for(const k of [...areas.keys()])drop(k);J.destroy(jolt)}
 return {area,drop,spawn,remove,push,set,car,uncar,doll,undoll,muscle,kick,speedUp,step,read,people,energy,clear,dispose,heightAt,contacts,losses,lost,list,dolls,areas,cars,
  get active(){return system.GetNumActiveBodies(J.EBodyType_RigidBody)},get size(){return order.length},get rescued(){return rescued},get time(){return time},get memory(){return J.HEAPU8.length}}
}
