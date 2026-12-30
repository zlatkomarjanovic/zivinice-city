// Track a fixed submission. Later scenery, cars and network players cannot
// invalidate an already rendered image of the spawn.
export function entryPacing(gl,frame){
 let serial=frame,draws=0,sync=null,submitted=0
 function reset(){
  if(sync)gl.deleteSync(sync)
  sync=null;draws=0
 }
 function finish(){
  if(gl.isContextLost?.())throw Error('Prekinuta je veza s grafičkim uređajem.')
  // Fallback for a failed marker only. Avoid a blocking read on normal frames.
  gl.finish()
  return !gl.isContextLost?.()
 }
 function tick(now,id){
  if(gl.isContextLost?.())return false
  if(sync){
   const result=gl.clientWaitSync(sync,0,0)
   if(result===gl.WAIT_FAILED)return finish()
   if(result!==gl.TIMEOUT_EXPIRED)return true
   if(now-submitted<1800)return false
   if(gl.getSyncParameter?.(sync,gl.SYNC_STATUS)===gl.SIGNALED&&gl.SIGNALED!==undefined)return true
   return finish()
  }
  if(id===serial)return false
  serial=id
  if(++draws<3)return false
  sync=gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE,0)
  if(!sync)return finish()
  submitted=now
  gl.flush()
  return false
 }
 return {tick,reset,get submitted(){return !!sync}}
}
