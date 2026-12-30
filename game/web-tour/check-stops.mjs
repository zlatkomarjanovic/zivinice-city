// Stands at every place the button "Prošetaj ovdje" leads to and takes a picture.
//   node heavy.mjs node web-tour/check-stops.mjs <preview of the game with window.zv> <label of a measure-tour.mjs run with stops>
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {open} from '../chrome.mjs'
const [url,from]=process.argv.slice(2),label='walk',stops=JSON.parse(readFileSync('.venv/perf/tour-'+from+'.json','utf8')).stops.sort((a,b)=>a.i-b.i)
const pics=resolve('../Deliverables/QA/perf/tour',label);mkdirSync(pics,{recursive:true})
const page=await open({name:'tour-stops',width:1280,height:720,timeout:900}),{run,sleep}=page,out=[]
try{
 await page.send('Page.navigate',{url:url+'?at='+stops[0].at.join(',')+'&tour=0&time=19:42'})
 for(const t=Date.now();!await run('!!window.zv?.test&&!document.querySelector("#boot:not([hidden])")').catch(()=>0);await sleep(500))if(Date.now()-t>300e3)throw Error('no town')
 await sleep(9000)
 for(const {i,title,at} of stops){
  await run(`(()=>{zv.moveTo(${at.join(',')});return 0})()`);await sleep(5200)
  const r=await run(`(()=>{const t=zv.test,p=t.pose();return {x:p.x,z:p.z,yaw:p.yaw,pitch:p.pitch,blocked:!!t.blocked(p.x,p.z),steps:[0,1,2,3,4,5,6,7].filter(k=>!t.blocked(p.x+Math.sin(k*.785)*1.2,p.z+Math.cos(k*.785)*1.2)).length}})()`)
  const moved=Math.hypot(r.x-at[0],r.z-at[1]),row={i,title,moved:+moved.toFixed(2),...r};out.push(row)
  const {data}=await page.send('Page.captureScreenshot',{format:'jpeg',quality:80});writeFileSync(join(pics,'walk-'+i+'.jpg'),Buffer.from(data,'base64'))
  console.log(i,title,'moved',row.moved,'blocked',r.blocked,'free',r.steps+'/8')
 }
 console.log('back',await run("document.querySelector('#tourReturn')?.getAttribute('href')"))
}catch(e){console.error(e)}
finally{writeFileSync('.venv/perf/tour-'+label+'.json',JSON.stringify(out,null,1));await page.close();process.exit()}
