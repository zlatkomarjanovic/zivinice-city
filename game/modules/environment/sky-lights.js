import * as T from 'three'

// The low beams of the six nearest moving cars. They are worked out on the finished picture
// (resolve.glsl), so they cost no draw call, no shadow map and no new program of a material:
// a pool of light in front of each car and, on wet asphalt, a drawn-out streak of its lamps.
export const BEAMS=6
const REACH=62
export function roadBeams(){
 const at=Array.from({length:BEAMS},()=>new T.Vector4()),to=Array.from({length:BEAMS},()=>new T.Vector4())
 const uniforms={beamCount:{value:0},beamAt:{value:at},beamTo:{value:to}},near=[]
 function update(scene,cam){
  uniforms.beamCount.value=0
  const on=scene.userData.lightState?.[17]||0,cars=scene.userData.rolling
  if(on<.02||!cars?.length)return 0
  const eye=cam.position;near.length=0
  for(const c of cars){
   const yaw=c.pyaw??c.yaw,x=c.px??c.x,z=c.pz??c.z
   if(c.off||!Number.isFinite(x+z+yaw+c.renderY))continue
   const dx=Math.sin(yaw),dz=-Math.cos(yaw),d=Math.hypot(x+dx*8-eye.x,z+dz*8-eye.z)
   if(d<REACH&&Math.abs(c.renderY-eye.y)<30)near.push([d,x,c.renderY,z,dx,dz,(c.length||4.3)/2])
  }
  near.sort((a,b)=>a[0]-b[0])
  // The seventh car takes over a place only when the sixth has faded to nothing.
  const limit=Math.min(REACH,near[BEAMS]?.[0]??REACH),n=Math.min(BEAMS,near.length)
  for(let i=0;i<n;i++){
   const [d,x,y,z,dx,dz,half]=near[i]
   at[i].set(x+dx*half,y+.66,z+dz*half,on*(1-T.MathUtils.smoothstep(d,limit*.78,limit)))
   to[i].set(dx,dz,0,0)
  }
  return uniforms.beamCount.value=n
 }
 return {uniforms,update}
}
