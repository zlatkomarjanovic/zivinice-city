// The permanent task list of the master brief (BRIEF-MASTER.md, 27 December 2026).
//   node master-tasks.mjs build               first list out of the brief (refuses when the list exists)
//   node master-tasks.mjs set <status> <ids> [proof]   status: TODO DOING I T V X BLOCKED
//        ids: 05-012 or 05-012..05-020 or 05-* , several with a comma
//   node master-tasks.mjs count               totals per status and per section
//   node master-tasks.mjs open [section]      what is not finished
// One line per task: - [ ] **05-012** text · team · proof: ...
import {readFileSync,writeFileSync,existsSync,mkdirSync,rmdirSync,statSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const FILE='MASTER-TASKS.md',MARK={TODO:' ',DOING:'~',I:'I',T:'T',V:'V',X:'X',BLOCKED:'!'},NAME=Object.fromEntries(Object.entries(MARK).map(([k,v])=>[v,k]))
const TEAM={'00':'voditelj','01':'voditelj','02':'voditelj','03':'svi + 13','04':'01','05':'01','06':'02','07':'02','08':'03','09':'03','10':'04','11':'04','12':'03','13':'05','14':'03','15':'06','16':'06','17':'07','18':'08','19':'09','20':'09','21':'09','22':'10','23':'10','24':'10','25':'11','26':'11','27':'03 + 04','28':'12','29':'13','30':'13','31':'13','32':'voditelj','33':'voditelj','34':'voditelj','35':'voditelj'}
const PRIORITY={'19':'P0','05':'P0','04':'P0','06':'P0','07':'P0','08':'P0','09':'P0','10':'P0','11':'P0','12':'P0','13':'P0','14':'P0','15':'P0','16':'P0','17':'P0','28':'P0','29':'P0','20':'P1','18':'P1','22':'P1','23':'P1','24':'P1','25':'P1','26':'P1','21':'P1','27':'P1'}
const LINE=/^- \[(.)\] \*\*(\d\d-\d{3}[a-z]?)\*\* (.*)$/
const [,,cmd,...args]=process.argv
// Many teams write to the list: one at a time.
if(cmd==='set'){
 const lock='.venv/master-tasks.lock'
 for(let i=0;;i++){
  try{mkdirSync(lock);break}catch{}
  try{if(Date.now()-statSync(lock).mtimeMs>15e3)rmdirSync(lock)}catch{}
  if(i>400)throw Error('the list is locked')
  await new Promise(r=>setTimeout(r,50+Math.random()*80))
 }
 process.on('exit',()=>{try{rmdirSync(lock)}catch{}})
}
if(cmd==='build'){
 if(existsSync(FILE)&&!args.includes('--again'))throw Error(FILE+' exists')
 const parts=readFileSync('BRIEF-MASTER.md','utf8').split(/\n=+\n(\d\d)\. (.+)\n=+\n/),out=[]
 out.push('# Živinice 3D | MASTER-TASKS','','Svaki zahtjev iz [BRIEF-MASTER.md](BRIEF-MASTER.md) ima svoj red. Red se ne briše i ne spaja. Mijenja se samo alatom `node master-tasks.mjs`.','',
  'Statusi: `[ ]` TODO, `[~]` IN PROGRESS, `[I]` IMPLEMENTED, `[T]` TECHNICALLY VERIFIED, `[V]` VISUALLY VERIFIED, `[X]` COMPLETED, `[!]` BLOCKED.',
  'IMPLEMENTED nije COMPLETED. Vizuelni zadatak traži sliku iz igre, gameplay stvarno ponašanje, performanse izmjeren broj.','')
 let total=0
 for(let i=1;i<parts.length;i+=3){
  const id=parts[i],title=parts[i+1],lines=parts[i+2].split('\n').map(l=>l.trim()),items=[];let head='',n=0
  out.push(`## ${id}. ${title}`,'',`Tim: ${TEAM[id]}${PRIORITY[id]?' · prioritet '+PRIORITY[id]:''}`,'')
  const bullet=l=>/^(- |\d+\. )/.test(l),next=k=>{for(k++;k<lines.length;k++)if(lines[k])return lines[k];return ''}
  const add=text=>items.push(text)
  for(let k=0;k<lines.length;k++){
   const l=lines[k];if(!l)continue
   if(bullet(l)){add((head?head+' → ':'')+l.replace(/^(- |\d+\. )/,'').replace(/\.$/,''));continue}
   if(bullet(next(k))){head=l.replace(/[.:]$/,'');continue}
   head=''
   add(l.replace(/\.$/,''))
  }
  for(const text of items){
   const no=`${id}-${String(++n).padStart(3,'0')}`
   // A sentence with several demands: one row for each of them.
   const [lead,rest]=text.includes(' → ')?[text.split(' → ')[0]+' → ',text.split(' → ').slice(1).join(' → ')]:['',text]
   const bits=rest.split(/, (?=[^,]{4,})| i (?=[a-zčćžšđ]{4,}[^,]*$)/).map(s=>s.trim()).filter(s=>s.length>3)
   const list=bits.length>=3&&rest.length<420&&!/^(Moguće|Nemoj|Ne )/.test(rest)
   if(!list){out.push(`- [ ] **${no}** ${text}`);total++}
   else bits.forEach((b,j)=>{out.push(`- [ ] **${no}${String.fromCharCode(97+j)}** ${lead}${j?bits[0].split(' ').slice(0,3).join(' ')+' … ':''}${b}`);total++})
  }
  out.push('')
 }
 writeFileSync(FILE,out.join('\n')+'\n');console.log('tasks',total)
}else{
 const text=readFileSync(FILE,'utf8').split('\n'),rows=text.map((l,i)=>{const m=LINE.exec(l);return m&&{i,mark:m[1],id:m[2],text:m[3]}}).filter(Boolean)
 if(cmd==='set'){
  const [status,ids,...proof]=args,mark=MARK[status];if(mark===undefined)throw Error('status '+status)
  let n=0
  for(const want of ids.split(',')){
   const [a,b]=want.split('..')
   for(const r of rows){
    const hit=a.endsWith('*')?r.id.startsWith(a.slice(0,-1)):b?r.id.slice(0,6)>=a.slice(0,6)&&r.id.slice(0,6)<=b.slice(0,6)&&r.id.slice(0,2)===a.slice(0,2):r.id===a||r.id.slice(0,6)===a
    if(!hit)continue
    r.mark=mark;if(proof.length)r.text=r.text.replace(/ · dokaz: .*$/,'')+' · dokaz: '+proof.join(' ');text[r.i]=`- [${mark}] **${r.id}** ${r.text}`;n++
   }
  }
  if(!n)throw Error('no task '+ids)
  writeFileSync(FILE,text.join('\n'));console.log(n+' set to '+status)
 }else if(cmd==='open'){for(const r of rows)if(!/[VX]/.test(r.mark)&&(!args[0]||r.id.startsWith(args[0])))console.log(`[${r.mark}] ${r.id} ${r.text.slice(0,200)}`)}
 else{const all={},by={};for(const r of rows){all[NAME[r.mark]]=(all[NAME[r.mark]]||0)+1;const s=by[r.id.slice(0,2)]??={};s[NAME[r.mark]]=(s[NAME[r.mark]]||0)+1}
  console.log(rows.length,JSON.stringify(all));if(args[0]!=='short')for(const [k,v] of Object.entries(by))console.log(k,JSON.stringify(v))}
}
