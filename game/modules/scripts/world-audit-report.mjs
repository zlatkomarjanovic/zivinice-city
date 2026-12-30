// Reports of world-audit.mjs: world-audit.json, world-audit.csv, WORLD-AUDIT.md and the lists of the teams.
import {writeFileSync,readFileSync,existsSync,mkdirSync} from 'node:fs'
import {join,relative} from 'node:path'
const TEAMS=['roads','homes','centre','alije','schools','bkc','north','bingo','stations','light']
const n1=v=>(Math.round(v*10)/10).toFixed(1),n0=v=>Math.round(v)
// The worst ones, but not one category alone, and only one of many equal neighbours.
export function choose(list,total,each,cats){
 const n={},out=[],near=[]
 for(const f of list){
  if(out.length>=total)break
  if((n[f.cat]||0)>=each)continue
  const twin=out.find(o=>o.cat===f.cat&&o.mods[0]===f.mods[0]&&Math.hypot(o.x-f.x,o.z-f.z)<14)
  if(twin){twin.around=(twin.around||0)+1;continue}
  n[f.cat]=(n[f.cat]||0)+1;out.push({...f})
 }
 return out
}
// Where to stand to see it: 8 m south, looking down to the north.
const view=f=>{const d=f.cat==='EMPTY'?24:8;return `--at=${n1(f.x)},${n1(f.z+d)},0,-0.78,${d}`}
export function write(list,{dir,source,raw,seconds,change,cats,notes,here}){
 mkdirSync(dir,{recursive:true})
 const town=list.filter(f=>f.town),when=new Date().toISOString().slice(0,16).replace('T',' ')
 const slim=f=>{const {score,...r}=f;return {score,...r}}
 writeFileSync(join(dir,'world-audit.json'),JSON.stringify({when,source,raw,seconds:Math.round(seconds),count:list.length,town:town.length,faults:list.map(slim)}).replaceAll('},{"score"','},\n{"score"'))
 const q=v=>/[",;\n]/.test(v=String(v??''))?'"'+v.replaceAll('"','""')+'"':v
 writeFileSync(join(dir,'world-audit.csv'),'\ufeff'+['score,category,title,x,z,size,unit,modules,team,in town,what,what to do',...list.map(f=>[f.score,f.cat,cats[f.cat][0],f.x,f.z,f.size,f.unit,f.mods.join('+'),f.team,f.town?1:0,f.what,cats[f.cat][4]].map(q).join(','))].join('\r\n'))
 const by={};for(const f of list){const c=by[f.cat]??={all:0,town:0,mods:{}};c.all++;if(f.town){c.town++;const m=f.mods[0]||'-';c.mods[m]=(c.mods[m]||0)+1}}
 const top=c=>Object.entries(by[c].mods).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([m,n])=>`${m} ${n}`).join(', ')
 const worst=choose(town,150,14,cats),file=here('./WORLD-AUDIT.md'),keep=existsSync(file)?readFileSync(file,'utf8').split('<!-- by hand -->')[1]:''
 const rows=['# World audit: what is wrong with the finished town','',
  `Written by \`world-audit.mjs\` on ${when} UTC from the geometry of the cook \`${source?.hash||source}\` (${Math.round(seconds)} s). ${list.length} faults on the whole map, ${town.length} inside the town (x -1060..920, z -1460..1140). Every one with place, size, module and team: \`../Deliverables/world-audit.json\` and \`.csv\`.`,'']
 if(change)rows.push(`Compared with the report before: ${change.solved.length} solved, ${change.stay.length} remain, ${change.fresh.length} new.`,'')
 rows.push('## Counts','','| Category | What | Town | Whole map | Modules (town) |','|---|---|---:|---:|---|',...Object.keys(cats).map(c=>by[c]?`| ${c} | ${cats[c][0]} | ${by[c].town} | ${by[c].all} | ${top(c)} |`:`| ${c} | ${cats[c][0]} | 0 | 0 | |`),'')
 rows.push('## The 150 worst','','At most 14 of one category. "+3" means three more of the same kind within 14 m. Look at one with `node look.mjs audit --tiles --settle=9000 '+view({x:0,z:0})+'` (8 m south of it, looking down).','','| # | x, z | Category | Size | Module | Team | What | What to do |','|---:|---|---|---:|---|---|---|---|',...worst.map((f,i)=>`| ${i+1} | ${n1(f.x)}, ${n1(f.z)} | ${f.cat}${f.around?' +'+f.around:''} | ${n1(f.size)} ${f.unit} | ${f.mods.join(', ')||'?'} | ${f.team} | ${f.what.replaceAll('|','/')} | ${cats[f.cat][4]} |`),'')
 writeFileSync(file,rows.join('\n')+'\n<!-- by hand -->'+(keep||'\n'))
 if(notes)for(const t of TEAMS){
  const mine=town.filter(f=>f.team===t),l=choose(mine,40,7,cats),p=here('./.venv/notes/'+t+'.md'),was=existsSync(p)?readFileSync(p,'utf8'):''
  const count={};for(const f of mine)count[f.cat]=(count[f.cat]||0)+1
  const text=['<!-- world-audit: this block is replaced by every run, write answers below it -->',`## from audit (${when} UTC): the worst ${l.length} of ${mine.length} geometry faults in your area`,'',
   'Measured on the finished triangles of the last cook, so what you changed since is not in it. Each number is checked by rule, not by eye: look before you change (`node look.mjs '+t+' --near --fresh --at=x,z+8,0,-0.78,8`). A false alarm: one line into .venv/notes/audit.md. All of yours: ../Deliverables/world-audit.csv, column team.','',
   'In total: '+Object.entries(count).sort((a,b)=>b[1]-a[1]).map(([c,n])=>`${cats[c][0]} ${n}`).join(', ')+'.','',
   ...l.map((f,i)=>`${i+1}. (${n1(f.x)}, ${n1(f.z)}) ${f.cat}${f.around?' +'+f.around+' near':''}, ${f.mods.join('+')||'module unknown'}: ${f.what}. Do: ${cats[f.cat][4]}.`),'<!-- /world-audit -->'].join('\n')
  const a=was.indexOf('<!-- world-audit:'),b=was.indexOf('<!-- /world-audit -->')
  writeFileSync(p,a>=0&&b>a?was.slice(0,a)+text+was.slice(b+21):was+(was&&!was.endsWith('\n')?'\n':'')+(was?'\n':'')+text+'\n')
 }
 console.log(`written: ${file}, ${join(dir,'world-audit.json')}, .csv${notes?', .venv/notes/*.md':''}`)
}
