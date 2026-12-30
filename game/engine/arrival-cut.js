// The regular frame loop keeps running while the destination replaces the previous block.
// A link or an upload deferred on this frame means some walls have not been drawn yet.
export function arrivalCut(town,gate,x,z,now){
 const controller=new AbortController(),radius=Math.min(80,town.city.profile.enter[0])
 let groundReady=false,clean=0,closed=false,finish
 const done=new Promise(resolve=>{finish=resolve})
 const previous=gate&&[gate.load,gate.flight]
 if(gate){gate.load=Math.max(gate.load,1600000);gate.flight=Math.max(gate.flight,12)}
 town.ready(x,z,radius,{local:true,detail:radius,signal:controller.signal})
  .then(ok=>{groundReady=ok}).catch(e=>console.warn('[travel] tiles',e))
 function close(){
  if(closed)return
  closed=true
  controller.abort()
  if(gate)[gate.load,gate.flight]=previous
  finish()
 }
 function frame(time){
  if(closed)return true
  const stats=gate?.enabled&&gate.stats
  clean=groundReady&&(!stats||!stats.skipped&&!stats.later)?clean+1:0
  // Keep navigation usable even on a failed network request.
  if(clean>=2||time-now>=6000)close()
  return closed
 }
 return {frame,close,done}
}
