// Opt-in repeatable scroll through all nineteen stops. Use actual displayed
// frame intervals, including shader and streaming stalls, for all percentiles.
if(new URLSearchParams(location.search).has('benchmark')){
 const hud=document.createElement('output')
 hud.id='flightMetrics'
 hud.style.cssText='position:absolute;bottom:5px;left:6px;max-width:97%;color:white;background:#18212dcc;border-radius:8px;padding:5px;font:11px monospace;z-index:9;pointer-events:none'
 $('#stage').append(hud)
 const hook=window.frameTime
 let begin,previous,time=0,done=false,segment=-1,stats=[],orbit=[],flight=[],cost=[],history=[],startup
 const summary=a=>{
  if(!a.length)return ''
  const q=a.slice().sort((a,b)=>a-b)
  return (1000*a.length/a.reduce((s,n)=>s+n,0)).toFixed(1)+' fps, median '+q[q.length>>1].toFixed(1)+' ms, P95 '+q[Math.floor(.95*q.length)].toFixed(1)+' ms, worst '+Math.round(q.at(-1))+' ms'
 }
 window.frameTime=(stamp,cpu,detail)=>{
  hook(stamp,cpu,detail)
  if(done||!ready)return
  const now=performance.now()
  if(!startup)startup=Math.round(now)
  if(!begin){if(window.syncWave()<1)return;begin=previous=now;return}
  const dt=now-previous
  previous=now
  const group=time<4000?0:1
  ;(group?flight:orbit).push(dt)
  const idx=group?Math.min(18,Math.floor((time-4000)/3000)+1):0
  if(segment!==idx){segment=idx;stats.push([])}
  stats.at(-1).push(dt)
  cost.push(cpu)
  time+=Math.min(150,dt)
  const progress=Math.min(18,Math.max(0,(time-4000)/3000))
  if(time<60500)scrollTo(0,max()*progress/18)
  else done=true
  if(done||history.length===0||now-history.at(-1)[0]>2500){
   const p=api().document.querySelector('#renderStats')
   if(p?.dataset.draws)history.push([Math.round(now),idx,p.dataset.breakdown,JSON.parse(p.dataset.draws).slice(0,4)])
   hud.textContent=(done?'DONE':'Flying '+idx)+' · '+innerWidth+'x'+innerHeight+' · Load '+startup+' ms · Orbit '+summary(orbit)+' · Tour '+summary(flight)
   hud.title=JSON.stringify({perStop:stats.map(summary),history,cost:summary(cost),gpu:p?.title,peaks:p?.dataset.peaks,resources:p?.dataset.gl,spikes:detail})
  }
 }
}
