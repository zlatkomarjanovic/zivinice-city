// Engines that run in the audio thread of the browser. No loop: the shaft turns at the true speed
// and every pulse of every cylinder is made when its time comes (motor() in engine-sound.js).
//
// The text of motorShop() goes into an AudioWorklet. One node is one engine with two tracks, what
// leaves the tail pipe and what the engine bay gives off, so that the mix can put the listener
// behind the car or into its seat. Costs about 2 percent of one processor core for each engine
// (test-engine-sound.mjs measures it), on the audio thread, never in the picture.
//
// Without AudioWorklet (old browsers, the tests) startLive gives null and the voices of
// engine-sound.js play their cooked loops as before.
import {motorShop} from './engine-sound.js'
export const PROCESSOR='zv-motor'
// The class as text. test-engine-sound.mjs runs it with a stand-in for the audio thread.
export const liveText=()=>`const shop=(${motorShop})();
registerProcessor('${PROCESSOR}',class extends AudioWorkletProcessor{
 static get parameterDescriptors(){return [['rpm',800,0,12000],['load',0,0,1],['pop',0,0,1]].map(([name,defaultValue,minValue,maxValue])=>({name,defaultValue,minValue,maxValue,automationRate:'k-rate'}))}
 constructor(o){super();const {kind,seed,tune,rpm}=o.processorOptions;this.m=shop.motor(sampleRate,kind,seed,tune);this.m.set(rpm||800,0);this.on=true;this.port.onmessage=e=>{if(e.data==='end')this.on=false}}
 process(_,[[ex,en]],p){if(!this.on)return false;if(ex)this.m.run(ex,en||new Float32Array(ex.length),ex.length,p.rpm[0],p.load[0],p.pop[0]);return true}
})`
// How many engines may run at a time: the player's own and the nearest of the others.
export const liveLimit=(cores=globalThis.navigator?.hardwareConcurrency||4)=>cores>=12?6:cores>=8?4:cores>=4?2:1
export async function startLive(ctx,limit=liveLimit()){
 const Node=globalThis.AudioWorkletNode
 if(!ctx.audioWorklet?.addModule||!Node)return null
 const url=URL.createObjectURL(new Blob([liveText()],{type:'text/javascript'}))
 try{await ctx.audioWorklet.addModule(url)}catch(e){console.warn('[sound] engines from loops:',e?.message||e);return null}finally{URL.revokeObjectURL(url)}
 let count=0
 // One engine. ex and en are gains of its two tracks, connect them where they belong.
 function motor(kind,{seed=7,tune=1,rpm=800}={}){
  const node=new Node(ctx,PROCESSOR,{numberOfInputs:0,numberOfOutputs:1,outputChannelCount:[2],processorOptions:{kind,seed,tune,rpm}}),split=ctx.createChannelSplitter(2),ex=ctx.createGain(),en=ctx.createGain()
  node.connect(split);split.connect(ex,0);split.connect(en,1);count++
  const P=n=>node.parameters.get(n);let gone=false
  P('rpm').value=rpm
  return {kind,node,ex,en,
   set(rpm,load,pop=0,tau=.02){const t=ctx.currentTime;P('rpm').setTargetAtTime(rpm,t,tau);P('load').setTargetAtTime(load,t,tau);P('pop').setTargetAtTime(pop,t,.01)},
   free(){if(gone)return;gone=true;count--;node.port.postMessage('end');node.disconnect();split.disconnect();ex.disconnect();en.disconnect()}}
 }
 return {motor,limit,get count(){return count}}
}
