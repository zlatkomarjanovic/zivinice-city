// Pictures and values from the one open copy of the game (look-host.mjs).
//   node look.mjs <folder> S01 S02 S1* all            views of qa-views.json
//   node look.mjs <folder> --at=x,z,yaw,pitch[,alt] [--at=..] --name=test
//        --hours=0..24 --season=spring|summer|autumn|winter --weather=suncano|kisa|magla|zima --hud
//   node look.mjs --run="js" | --file=script.js        value of an expression in the page
//   --fresh        everything saved until now has to be in the picture (new build when needed)
//   --near         the town as the modules build it now (what the next cook will hold)
//   --tiles        the streamed town of the last cook, for lighting, materials, engine and game code
//   --sheet        all pictures of this call also on one sheet: <folder>/<name>-sheet.jpg
//   --stop
// Pictures: ../Deliverables/QA/<folder>/<name>.jpg. alt 0 is on foot. yaw 0 north, pi/2 east.
import {request} from 'node:http'
import {readFileSync,existsSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
const a=process.argv.slice(2),flag=k=>a.find(v=>v.startsWith('--'+k+'='))?.slice(k.length+3),rest=a.filter(v=>!v.startsWith('--')),port=+(flag('port')||8771)
const once=(path,v)=>new Promise((ok,no)=>{const q=request({host:'127.0.0.1',port,path,method:'POST'},r=>{let t='';r.on('data',d=>t+=d);r.on('end',()=>{const j=JSON.parse(t);r.statusCode===200?ok(j):no(Error(j.error))})});q.on('error',no);q.end(JSON.stringify(v||{}))})
// The copy may be started again while somebody waits: ask again, for up to 20 minutes.
const call=async(path,v)=>{for(let i=0;;i++)try{return await once(path,v)}catch(e){if(path[1]!=='s'||path==='/state'||path==='/stop'||!e.code||i>400)if(path!=='/run'||!e.code||i>400)throw e;await new Promise(r=>setTimeout(r,3000))}}
const leave=code=>setTimeout(()=>process.exit(code),80)
async function main(){
 if(a.includes('--stop'))return call('/stop').catch(()=>{})
 for(let i=0;;i++){const s=await call('/state').catch(()=>null);if(s&&(s.work||!/--(fresh|near|tiles)/.test(a.join(' '))))break;if(i%60===0)console.error('waiting for the open copy of the game');if(i>1500)throw Error('No working copy is open, tell the lead');await new Promise(r=>setTimeout(r,1000))}
 const base={since:a.includes('--fresh')?Date.now():0,...a.includes('--near')?{mode:'near'}:a.includes('--tiles')?{mode:'tiles'}:{}}
 const code=flag('file')?readFileSync(flag('file'),'utf8'):flag('run')
 if(code!==undefined){console.log((JSON.stringify((await call('/run',{...base,code})).value,null,1)||'undefined').slice(0,+(flag('max')||6000)));return}
 const [folder,...ids]=rest,out='../Deliverables/QA/'+folder+'/',known=existsSync('qa-views.json')?JSON.parse(readFileSync('qa-views.json','utf8')):{}
 const over={};for(const k of ['hours','settle','alt'])if(flag(k)!==undefined)over[k]=+flag(k);for(const k of ['season','weather'])if(flag(k)!==undefined)over[k]=flag(k);if(a.includes('--hud'))over.hud=true
 const jobs=[],at=a.filter(v=>v.startsWith('--at=')),name=flag('name')||'v'
 at.forEach((v,i)=>{const [x,z,yaw,pitch,alt]=v.slice(5).split(',').map(Number);jobs.push([name+(at.length>1?i:''),{x,z,yaw,pitch,alt}])})
 for(const id of ids)for(const k of Object.keys(known))if(k===id||id==='all'||id.endsWith('*')&&k.startsWith(id.slice(0,-1)))jobs.push([k,known[k]])
 const files=[],told=new Set()
 for(const [k,v] of jobs){const r=await call('/shot',{...v,...over,...base,file:out+k+'.jpg'});files.push(r.file);for(const o of r.old||[])if(!told.has(o.file)){told.add(o.file);console.log('NOTE '+o.file+' is broken in the live tree, the picture shows its last good version: '+o.why)};console.log(k,r.mode,'build '+r.build,[r.pose.x,r.pose.z,r.pose.yaw,r.pose.pitch,r.pose.alt].map(n=>+n.toFixed(2)).join(','),(r.errors||[]).join(' | '))}
 if(a.includes('--sheet')&&files.length){
  const f=out+name+'-sheet.jpg',py=`import sys\nfrom PIL import Image\nf=sys.argv[2:];n=len(f);c=1 if n==1 else 2 if n<5 else 3;w=1600//c;h=w*9//16;s=Image.new('RGB',(c*w,-(-n//c)*h))\nfor i,p in enumerate(f):s.paste(Image.open(p).resize((w,h)),(i%c*w,i//c*h))\ns.save(sys.argv[1],quality=88)`
  spawnSync('.venv/Scripts/python.exe',['-c',py,f,...files],{stdio:'inherit'});console.log('sheet '+f)
 }
}
main().then(()=>leave(0),e=>{console.error(e.message);leave(1)})
