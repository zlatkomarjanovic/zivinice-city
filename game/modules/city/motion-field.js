import * as T from 'three'

// Reuse rendered rigid poses. Use bounded world-space volumes rather than
// a second geometry draw for thousands of static meshes. Thin shells, glass
// and spinning wheels share their chassis motion.
export const rigidGLSL=`
 uniform vec4 bodyCentre[5],bodyTurn[5],bodyDelta[5];
 uniform int movingCount;
 vec3 priorEye(vec3 p){
  if(movingCount==0||p.z< -35.)return p;
  vec3 w=eyeSite+eyeBasis*p;
  for(int i=0;i<5;i++){
   if(i>=movingCount)break;
   vec3 q=w-bodyCentre[i].xyz;
   if(q.y<.085||q.y>bodyCentre[i].w)continue;
   vec4 b=bodyTurn[i];
   vec2 loc=vec2(dot(b.xy,q.xz),dot(vec2(-b.y,b.x),q.xz));
   if(any(greaterThan(abs(loc),b.zw)))continue;
   vec4 d=bodyDelta[i];
   float s=sin(d.w),c=cos(d.w);
   vec2 old=vec2(c*q.x-s*q.z,s*q.x+c*q.z);
   return p+(vec3(old.x-q.x,0.,old.y-q.z)+d.xyz)*eyeBasis;
  }
  return p;
 }`

export function vehicleMotion(u){
 for(const key of ['bodyCentre','bodyTurn','bodyDelta'])u[key]={value:Array.from({length:5},()=>new T.Vector4())}
 u.movingCount={value:0}
 const poses=new WeakMap()
 let frame=0
 function track(id,x,y,z,yaw,width,length,height){
  let old=poses.get(id)
  if(!old){old={};poses.set(id,old)}
  if(old.frame===frame-1){
   const dx=old.x-x,dz=old.z-z,dy=old.y-y,turn=old.yaw-yaw
   const dist=dx*dx+dz*dz+dy*dy
   if(dist<16&&(dist>.000001||Math.abs(turn)>.0001)&&Math.cos(turn)>.81){
    const i=u.movingCount.value++
    u.bodyCentre.value[i].set(x,y,z,height)
    u.bodyTurn.value[i].set(Math.cos(yaw),Math.sin(yaw),width,length)
    u.bodyDelta.value[i].set(dx,dy,dz,turn)
   }
  }
  old.x=x;old.y=y;old.z=z;old.yaw=yaw;old.frame=frame
 }
 return (data,continuous)=>{
  frame+=continuous?1:2
  u.movingCount.value=0
  if(!data)return
  const {player,traffic}=data
  if(player.visible){
   const p=player.position
   track(player,p.x,p.y,p.z,-player.rotation.y,1.04,2.44,1.46)
  }
  for(const a of traffic){
   if(u.movingCount.value===5)break
   if(a.actor&&Number.isFinite(a.renderY))track(a.actor,a.x,a.renderY,a.z,a.yaw,a.width+.06,a.length,a.bodyHeight||1.72)
  }
 }
}
