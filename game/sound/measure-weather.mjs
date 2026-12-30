// Measures rain, thunder and tyres of sound-weather.js.  --wav dir writes them to listen to.
import fs from 'node:fs'
import {shower,thunder,road,GROUND,ROAD} from '../sound-weather.js'
import {rms,dB,thirds,centre,shrill,seam,swell,crest,BANDS,wav} from './analyse.mjs'
const sr=32000,dir=process.argv[2]==='--wav'&&process.argv[3],row=(name,x,ring=true)=>{const s=seam(x,sr),h=shrill(x,sr);console.log(name.padEnd(17),thirds(x,sr).map(v=>v.toFixed(0).padStart(4)).join(' '),'| centre',centre(x,sr).toFixed(0).padStart(4),'crest',crest(x,sr).toFixed(1),'swell',swell(x,sr).toFixed(1),ring?'seam '+s.burst.toFixed(2):'',' tone',h.over.toFixed(1))}
if(dir)fs.mkdirSync(dir,{recursive:true})
console.log(' '.repeat(17),BANDS.map(f=>String(f|0).padStart(4)).join(' '))
let t=performance.now()
for(const s in GROUND)for(const h of [0,1]){const x=shower(sr,s,h);row('rain '+s+' '+h,x);if(dir)wav(dir+'/rain-'+s+h+'.wav',[x],sr,fs)}
console.log('rain cooked in',(performance.now()-t|0),'ms');t=performance.now()
for(const s in ROAD){const x=road(sr,s);row('road '+s,x);if(dir)wav(dir+'/road-'+s+'.wav',[x],sr,fs)}
console.log('roads cooked in',(performance.now()-t|0),'ms');t=performance.now()
for(const [d,g] of [[350,1],[900,1],[2500,1],[6000,1],[11000,0]]){const p=thunder(sr,d,g,d);const x=p[0];let peak=0;for(const v of x)peak=Math.max(peak,Math.abs(v));row('thunder '+d,x,false);const env=[];for(let i=0;i+sr/2<=x.length;i+=sr/2)env.push(dB(rms(x,i,i+sr/2)).toFixed(0));console.log('   ',(x.length/sr).toFixed(1),'s peak',peak.toFixed(2),'every .5 s:',env.join(' '));if(dir)wav(dir+'/thunder-'+d+'.wav',p,sr,fs)}
console.log('thunder cooked in',(performance.now()-t|0),'ms')
