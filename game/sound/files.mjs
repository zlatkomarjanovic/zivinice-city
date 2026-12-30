// Hands the finished clips to the game: node sound/files.mjs
// Every clip goes into the store of the build (Deliverables/Local/a, named after its
// content) and sound-files.js lists what exists. Spoken lines are listed only when
// their recording is there, so a missing file can never be asked for.
import fs from 'node:fs'
import {createRequire} from 'node:module'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {residentPrompts} from './resident-lines.mjs'
const root=fileURLToPath(new URL('../',import.meta.url)),sound=root+'../Assets/Sound/'
// The first actor of s24 is the voice of the player now (sound/resident-lines.mjs).
export function listing(){
 process.chdir(root)
 const {store}=createRequire(import.meta.url)(root+'asset-store.cjs')
 const put=(name,file)=>store(name,fs.readFileSync(file),file.split('.').pop()).url
 const clips=JSON.parse(fs.readFileSync(sound+'clips/clips.json','utf8')),plan=JSON.parse(fs.readFileSync(sound+'voices.json','utf8'))
 const rows=Object.entries(clips).filter(([n])=>fs.existsSync(sound+'clips/'+n+'.m4a')).map(([n,c])=>[n,{url:put('sound-'+n,sound+'clips/'+n+'.m4a'),kind:c.kind,seconds:c.seconds,...(c.cuts?{cuts:c.cuts}:{})}])
 // A role can have two actors: <id>-<role>.m4a and <id>-<role>b.m4a.
 const cuts=fs.existsSync(sound+'voices-src/cuts.json')?new Map(JSON.parse(fs.readFileSync(sound+'voices-src/cuts.json','utf8')).map(c=>[c.name,c.seconds])):new Map()
 const spoken=plan.lines.flatMap(l=>{const base=l.file.replace(/\.mp3$/,''),takes=(l.speaker==='s24'?['b']:['','b']).flatMap(t=>{const f=['.mp3','.m4a'].map(e=>sound+base+t+e).find(p=>fs.existsSync(p)&&fs.statSync(p).size>400);return f?[{url:put('voice-'+l.id+t,f),seconds:cuts.get(f.split('/').pop())||l.seconds}]:[]})
  return takes.length?[{id:l.id,speaker:l.speaker,tags:l.tags,hour:l.hour,weather:(l.weather||[]).map(w=>({sunny:'suncano',rain:'kisa',fog:'magla',winter:'zima'})[w]||w),...(l.months?{months:l.months}:{}),loudness:l.loudness,takes}]:[]})
 // The residents: one recording for each of their own sentences, in one voice.
 const own=fs.existsSync(sound+'resident-voices.json')?JSON.parse(fs.readFileSync(sound+'resident-voices.json','utf8')).lines:[]
 // A recording that nobody can ask for any more stays on the disk and out of the page.
 const seen=new Set(),asked=new Set(residentPrompts().flatMap(p=>p.ids))
 for(const l of own){
  if(seen.has(l.id)||!asked.has(l.id))continue;seen.add(l.id)
  const takes=['','b'].flatMap(t=>{const f=sound+'voices/'+l.id+t+'.m4a';return fs.existsSync(f)&&fs.statSync(f).size>400?[{url:put('voice-'+l.id+t,f),seconds:cuts.get(l.id+t+'.m4a')}]:[]})
  if(takes.length)spoken.push({id:l.id,speaker:l.speaker,tags:['resident'],hour:[0,24],weather:[],loudness:'normal',takes})
 }
 const speakers=spoken.length?plan.speakers.map(({id,sex,age})=>({id,sex,age})):[]
 return `// Written by sound/files.mjs. Do not edit: run it again after a change in ../Assets/Sound.\nexport const CLIPS={\n${rows.map(([n,r])=>` ${n}:${JSON.stringify(r)}`).join(',\n')}\n}\n// The sentences of the residents share everything but the name, the voice and the takes.\nconst own=${JSON.stringify(spoken.filter(r=>r.tags[0]==='resident').map(r=>[r.id,r.speaker,r.takes]))}\nexport const VOICES=${JSON.stringify(spoken.filter(r=>r.tags[0]!=='resident'))}.concat(own.map(([id,speaker,takes])=>({id,speaker,tags:['resident'],hour:[0,24],weather:[],loudness:'normal',takes})))\nexport const SPEAKERS=${JSON.stringify(speakers)}\n`
}
if(import.meta.url===pathToFileURL(process.argv[1]||'').href){
 const text=listing(),file=root+'sound-files.js'
 if(!fs.existsSync(file)||fs.readFileSync(file,'utf8')!==text)fs.writeFileSync(file,text)
 console.log(text.split('\n').length-6,'clips,',(text.match(/a\/voice-/g)||[]).length,'recordings')
}
