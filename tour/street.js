// Keep one renderer and the same streamed cells throughout the visit.
let dropStart=0,departure=null
let visit='tour',dropTime=0,settle=0
const inTour=()=>visit==='tour'
window.beginWalk=()=>{
 if(!inTour())return
 departure=lastFlight?{p:cam.position.clone(),q:cam.quaternion.clone(),lens:cam.fov,elapsed:0}:null
 shortcut=null
 visit='drop'
 dropStart=dropTime=settle=0
 moveTo(bxTour,bzTour,baTour,.024)
 perspective(true)
 bank=roll=0
 cam.near=.12
 // Compile the pedestrian and street materials before descending.
 prepareTravel=true
}
window.leaveWalk=()=>{
 if(inTour())return
 for(const dialog of document.querySelectorAll('dialog[open]'))dialog.close()
 mouse.release()
 for(const key in keys)keys[key]=0
 drag=down=null;stick.x=stick.y=0;handbrake=false
 visit='tour'
 mode(false);perspective(false)
 priorYaw=undefined;lastFlight=0
 cam.near=.16
}
window.switchVehicle=()=>{if(visit==='play')enter()}
function streetCamera(dt,prepare){
 if(visit==='drop'){
  // The actor has already updated the obstacle-tested final pose.
  if(!departure&&!prepare&&settle++>=2){
   if(!dropStart)dropStart=performance.now()
   dropTime=(performance.now()-dropStart)*.001
  }
  const u=clamp(dropTime/3.6,0,1)
  const t=u*u*u*(10+u*(-15+6*u))
  const height=172*Math.pow(1-t,2)
  const reach=6*(1-t)+12*(1-t)**2
  const a=yaw-.47*(1-t)
  cam.position.x-=Math.sin(a)*reach
  cam.position.z+=Math.cos(a)*reach
  cam.position.y+=height
  const look=Math.atan2(height+1,reach+3.1)
  cam.rotation.set(T.MathUtils.lerp(cam.rotation.x,-look,1-t**4),-a,0,'YXZ')
  cam.fov=T.MathUtils.lerp(cam.fov,63,1-t)
  if(departure){
   const d=departure
   d.elapsed+=Math.min(.085,dt)
   const k=Math.min(1,d.elapsed/1.45),v=k*k*(3-2*k)
   cam.position.lerp(d.p,1-v)
   cam.position.y+=Math.sin(v*Math.PI)*49
   cam.quaternion.slerp(d.q,1-v)
   cam.fov+=(d.lens-cam.fov)*(1-v)
   if(k===1)departure=null
  }
  cam.updateProjectionMatrix();cam.updateMatrixWorld()
  sky.position.copy(cam.position)
  if(u===1){
   visit='play'
   parent.onStreet()
  }
 }
 if(visit==='play')parent.driveStatus(driving,Math.round(Math.abs(speed)*3.6),$('gear').textContent)
}
