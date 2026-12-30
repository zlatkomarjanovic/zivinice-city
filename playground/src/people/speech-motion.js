// The voice bus has one foreground speaker. The jaw follows that take's
// decoded audio, independent of distance attenuation and render frequency.
// Only a compact energy curve is kept. No live analyzer or second decoder.
const envelopes=new WeakMap(),live=new WeakMap()
const HZ=80
function measure(buffer){
 if(!buffer?.getChannelData||!buffer.length||!buffer.sampleRate)return null
 const cached=envelopes.get(buffer)
 if(cached)return cached
 const samples=buffer.getChannelData(0),step=buffer.sampleRate/HZ
 const n=Math.ceil(samples.length/step),curve=new Float32Array(n+1)
 let peak=0
 for(let j=0;j<n;j++){
  let sum=0,k=0
  const end=Math.min(samples.length,Math.floor((j+1)*step))
  for(let i=Math.floor(j*step);i<end;i+=4){sum+=samples[i]*samples[i];k++}
  const energy=Math.sqrt(sum/Math.max(1,k))
  peak=Math.max(energy,peak)
  curve[j]=energy
 }
 // Noise gate and compression keep breaths quiet and voiced syllables visible.
 const gate=Math.max(.0015,.042*peak),range=Math.max(.009,.63*peak-gate)
 let open=0
 for(let i=0;i<n;i++){
  const target=Math.sqrt(Math.min(1,Math.max(0,(curve[i]-gate)/range)))
  open+=(target-open)*(target>open?.53:.22)
  curve[i]=open
 }
 envelopes.set(buffer,curve)
 return curve
}
export function cueVoice(actor,ctx){
 if(!actor)return
 live.set(actor,{ctx,start:ctx.currentTime,curve:null})
}
export function startVoice(actor,ctx,shot){
 if(!actor)return
 const curve=measure(shot?.src?.buffer)
 if(!curve){live.delete(actor);return}
 live.set(actor,{ctx,start:shot.start??ctx.currentTime,curve})
}
export function clearVoice(actor){
 if(actor)live.delete(actor)
}
// -1 means the line has no recording. Zero is a real pause.
export function jawAt(actor){
 const take=live.get(actor)
 if(!take)return -1
 const {curve,start,ctx}=take
 const time=ctx.currentTime-start
 if(!curve)return time<1.2?0:-1
 // The lips begin moving slightly ahead of the sound.
 const t=(time+.032)*HZ,i=Math.floor(t)
 if(i>=curve.length-1){
  if(!actor.speaking||time>curve.length/HZ+2)live.delete(actor)
  return 0
 }
 if(i<0)return 0
 return curve[i]+(curve[i+1]-curve[i])*(t-i)
}

// Short close, brief hold, slower reopen. Never synchronize the whole street.
export function blinkAt(id,t){
 const clock=t+((id*1.61803399)%1)*4
 const period=3.3+((id*7.217)%1)*1.6
 const cycle=Math.floor(clock/period)
 const phase=clock-period*cycle
 const seed=Math.sin((id+3)*17.8+cycle*7.51)*1377.21
 const offset=phase-.85-(seed-Math.floor(seed))*1.52
 const x=offset<.061?offset/.061:(.168-offset)/.089
 return x<=0?0:x>=1?1:x*x*(3-2*x)
}
