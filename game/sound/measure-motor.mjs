// Measures the running engines of engine-sound.js.
//   node sound/measure-motor.mjs --norm     the levels for `norm` in KIND, written into engine-sound.js
//   node sound/measure-motor.mjs            spectrum, brightness, shrillness of every kind
//   node sound/measure-motor.mjs --wav dir  a drive through the gears of every kind as wav files
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
import {motor,KIND} from '../engine-sound.js'
import {rms,dB,thirds,centre,shrill,BANDS,wav} from './analyse.mjs'
const sr=32000,arg=process.argv.slice(2),STEPS=6
export function render(kind,rpm,load,seconds=1,seed=7,tune=1){const m=motor(sr,kind,seed,tune),n=sr*(seconds+.4),a=new Float32Array(n),b=new Float32Array(n);m.set(rpm,load);m.run(a,b,n,rpm,load);return [a.subarray(sr*.4),b.subarray(sr*.4)]}
const main=process.argv[1]===fileURLToPath(import.meta.url)
if(main&&arg[0]==='--norm'){
 const file=fileURLToPath(new URL('../engine-sound.js',import.meta.url));let text=fs.readFileSync(file,'utf8')
 for(const kind in KIND){
  const K=KIND[kind];delete K.norm;const N=[[],[]]
  for(const load of [0,1])for(let i=0;i<STEPS;i++){
   // A little to both sides, so that one resonance does not set the level.
   const rpm=K.idle+(K.red-K.idle)*i/(STEPS-1),all=[.96,1,1.04].map(f=>render(kind,rpm*f,load,1.2));for(const c of [0,1])N[c].push(Math.round(10*Math.log10(all.reduce((s,r)=>s+rms(r[c])**2,0)/3)))
  }
  const row=new RegExp('(\\n  '+kind+':\\{.*?,turbo:[\\d.]+)(,norm:\\[\\[.*?\\]\\])?\\}');if(!row.test(text))throw Error(kind)
  text=text.replace(row,(_,a)=>a+',norm:'+JSON.stringify(N)+'}');console.log(kind,JSON.stringify(N))
 }
 fs.writeFileSync(file,text)
}else if(main&&arg[0]==='--wav'){
 fs.mkdirSync(arg[1],{recursive:true})
 for(const kind in KIND){
  const K=KIND[kind],m=motor(sr,kind),ex=[],en=[],out=(s,r,l,pop=0)=>{const n=Math.round(s*sr),a=new Float32Array(n),b=new Float32Array(n);m.run(a,b,n,r,l,pop);ex.push(a);en.push(b)}
  m.set(K.idle,.05);out(2,K.idle,.05);let r=K.idle*1.4
  for(const top of [.95,.95,.95]){out(.25,r,1);out(top===.95?2.6:3,K.red*.95,1);out(.16,K.red*.8,.03);r=K.red*.62;out(.12,r,.3)}
  out(1.5,K.red*.6,.35);out(3.2,K.idle*1.5,0,K.rasp>1?.6:0);out(1.5,K.idle,.05)
  const join=l=>{const x=new Float32Array(l.reduce((s,v)=>s+v.length,0));let o=0;for(const v of l){x.set(v,o);o+=v.length}return x},a=join(ex),b=join(en);wav(arg[1]+'/'+kind+'.wav',[a.map((v,i)=>v*1.3+b[i]*.5),a.map((v,i)=>v*1.3+b[i]*.5)],sr,fs)
 }
}else if(main){
 console.log('                 '+BANDS.map(f=>String(f|0).padStart(4)).join(' '))
 for(const kind in KIND){const K=KIND[kind];for(const f of [0,.35,.9])for(const l of [0,1]){const rpm=Math.round(K.idle+(K.red-K.idle)*f),[a,b]=render(kind,rpm,l,2),x=a.map((v,i)=>v+b[i]*.5),h=shrill(x,sr);console.log(kind.padEnd(6),String(rpm).padStart(4),l,' ',thirds(x,sr).map(v=>v.toFixed(0).padStart(4)).join(' '),'| centre',centre(x,sr).toFixed(0),'Hz  ex',dB(rms(a)).toFixed(1),'en',dB(rms(b)).toFixed(1),' above 6k',h.over.toFixed(1),'dB at',h.at|0,'level',h.level.toFixed(0))}}
}
