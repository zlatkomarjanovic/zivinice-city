// Offscreen warm-up does not require a monitor refresh. Keep the render loop and
// its observers on one clock so each new view still gets a real submitted frame.
export function startupPulse(host=globalThis){
 let queue=[],active=true
 function next(cb){
  if(!active){host.requestAnimationFrame(cb);return}
  if(queue.push(cb)!==1)return
  let fired=false
  const draw=time=>{
   if(fired)return
   fired=true
   host.clearTimeout(timer)
   host.cancelAnimationFrame(id)
   const batch=queue;queue=[]
   for(const f of batch)f(time)
  }
  const id=host.requestAnimationFrame(draw)
  // Advance covered warm-up at most one frame per 60 Hz tick even if
  // the compositor is throttled. The native callback still wins if earlier.
  const timer=host.setTimeout(()=>draw(host.performance.now()),17)
 }
 return {next,stop(){active=false}}
}
