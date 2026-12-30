// The ledger of the performance round (BRIEF-PERFORMANCE.md section 14).
//   node perf-ledger.mjs set <STATUS> <ids> "implementation, files, evidence"     ids: 12,40..45,V03,X-SH1
//   node perf-ledger.mjs add <id> <team> "title"        an optimization or fault beyond the 200 of the brief
//   node perf-ledger.mjs count | open [team]
import {readFileSync,writeFileSync,existsSync,openSync,closeSync,unlinkSync,statSync} from 'node:fs'
const file=new URL('MASTER-OPTIMIZATION-LEDGER.md',import.meta.url),store=new URL('perf-ledger.json',import.meta.url),lock=new URL('.venv/perf-ledger.lock',import.meta.url)
const STATES=['NOT STARTED','IN PROGRESS','IMPLEMENTED','VERIFIED','BLOCKED','NOT APPLICABLE'],[cmd,...a]=process.argv.slice(2)
for(let i=0;;i++){try{closeSync(openSync(lock,'wx'));break}catch{try{if(Date.now()-statSync(lock).mtimeMs>5000)unlinkSync(lock)}catch{};if(i>200)throw Error('ledger is locked');await new Promise(r=>setTimeout(r,50))}}
try{
 const rows=existsSync(store)?JSON.parse(readFileSync(store,'utf8')):[]
 if(cmd==='build'&&!rows.length){
  const text=readFileSync(new URL('BRIEF-PERFORMANCE.md',import.meta.url),'utf8'),part=text.slice(text.indexOf('8. EXTREME OPTIMIZATION'),text.indexOf('9. ARCHITECTURAL PRIORITY'))
  // the team of each number
  const team=n=>n<=20||n>=161&&n<=180&&0?'start':n<=40?'frame':n<=60?'frame':n<=80?'shader':n<=100?'frame':n<=120?'memory':n<=140?'delivery':n<=160?'frame':n<=180?'tour':'memory'
  let group='';for(const l of part.split('\n')){const g=/^([A-J])\. (.+)$/.exec(l);if(g){group=g[1];continue}const m=/^(\d+)\. (.+)$/.exec(l);if(m&&group)rows.push({id:m[1],group,team:team(+m[1]),title:m[2],state:'NOT STARTED',proof:''})}
  const more=(p,t,team,list)=>list.forEach((x,i)=>rows.push({id:p+String(i+1).padStart(2,'0'),group:t,team,title:x,state:'NOT STARTED',proof:''}))
  const sec=(a,b)=>text.slice(text.indexOf(a),text.indexOf(b)),bullets=s=>s.split('\n').filter(l=>l.startsWith('- ')).map(l=>l.slice(2))
  const ten=sec('10. VISUAL QA','11. BENCHMARK'),k=ten.indexOf('Create automated')
  more('P','place','geometry',bullets(ten.slice(0,k)));more('G','geometry check','geometry',bullets(ten.slice(k)))
  more('B','benchmark','lead',sec('11. BENCHMARK','Record:').split('\n').filter(l=>/^[A-V]\. /.test(l)).map(l=>l.slice(3)))
  more('D','removed gameplay','visitor',bullets(sec('DO NOT reintroduce','Audit the entire')))
  more('K','kept feature','visitor',bullets(sec('Visitors should be able to','This is now a tourism')))
 }
 const ids=s=>s.split(',').flatMap(x=>{const m=/^(\d+)\.\.(\d+)$/.exec(x);return m?Array.from({length:m[2]-m[1]+1},(_,i)=>String(+m[1]+i)):[x]})
 if(cmd==='set'){const [state,list,proof='']=a;if(!STATES.includes(state))throw Error('states: '+STATES.join(', '));if(/VERIFIED|BLOCKED|NOT APP|IMPLEMENTED/.test(state)&&!proof)throw Error('say what was done and where the evidence is')
  for(const id of ids(list)){const r=rows.find(r=>r.id===id);if(!r)throw Error('no row '+id);r.state=state;if(proof)r.proof=proof.replace(/\s*\n\s*/g,' ').replaceAll('|','/')}}
 if(cmd==='add'){if(rows.some(r=>r.id===a[0]))throw Error('exists');rows.push({id:a[0],group:'more',team:a[1],title:a[2],state:'NOT STARTED',proof:''})}
 const n={};for(const r of rows)n[r.state]=(n[r.state]||0)+1
 if(cmd==='open')for(const r of rows)if(!['VERIFIED','NOT APPLICABLE'].includes(r.state)&&(!a[0]||r.team===a[0]))console.log(r.id,r.state,r.title)
 if(['build','set','add'].includes(cmd)){writeFileSync(store,JSON.stringify(rows,null,0).replaceAll('},{','},\n{'))
  const T=['Id','Task','Team','Status','Implementation, files, evidence'];let out='# MASTER-OPTIMIZATION-LEDGER\n\nWritten by perf-ledger.mjs, do not edit by hand. IMPLEMENTED means it is in the code (filled from the code and the team notes, not measured one by one), VERIFIED means there is a measurement or a played check.\n\n'+STATES.map(s=>s+': '+(n[s]||0)).join(', ')+'\n';let g=null
  for(const r of rows){if(r.group!==g){g=r.group;out+='\n## '+g+'\n\n|'+T.join('|')+'|\n|'+T.map(()=>'---').join('|')+'|\n'}out+=`|${r.id}|${r.title}|${r.team}|${r.state}|${r.proof}|\n`}
  writeFileSync(file,out)}
 console.log(rows.length,'rows',JSON.stringify(n))
}finally{try{unlinkSync(lock)}catch{}}
