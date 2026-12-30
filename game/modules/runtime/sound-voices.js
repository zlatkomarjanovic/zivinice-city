// The Bosnian lines of ../Assets/Sound/voices.json. sound/files.mjs writes only those
// rows into sound-files.js whose recording exists, so nothing here can ask for a
// missing file. Without recordings `ready` is false and only the murmur is heard.
//   say(id,{x,y,z,who})        one line, returns its length in seconds or 0; who is the
//                              number of the person, it decides between two actors;
//                              take names the actor (the residents keep one)
//   line(tag,state,person)     a fitting line for a person, or null
import {suits,talks} from './sound-mix.js'
import {cueVoice,startVoice,clearVoice} from './speech-motion.js'
export function createVoices(engine,rows=[],{people=[]}={}){
 const byId=new Map(rows.map(r=>[r.id,r])),said=new Map(),speaker=new Map(people.map(p=>[p.id,p]))
 let until=0,turn=0,last=null,face=null
 const clip=(r,n)=>'voice:'+r.id+(n?'/'+n:'')
 for(const r of rows)r.takes.forEach((t,n)=>engine.files[clip(r,n)]={url:t.url,kind:'voice'})
 const mix=n=>Math.imul((n|0)+7,2654435761)>>>8
 const now=()=>engine.ctx.currentTime
 function say(id,{x,y=1.55,z,level=1,who=0,take,first=false,actor}={}){
  const r=byId.get(id);if(!r||now()<until&&!first)return 0
  // The player asks on: the line that is still running fades out.
  if(last)last.level=last.heard=0
  clearVoice(face);face=actor;cueVoice(actor,engine.ctx)
  last=null;const mine=turn+1
  const n=(take??mix(who)>>5)%r.takes.length,name=clip(r,n),{seconds}=r.takes[n]
  const play=()=>{
   if(mine!==turn)return null
   last=engine.shot(name,{x,y,z,level:level*({quiet:.62,normal:.8,loud:1.05}[r.loudness]||.8),...(first?{ref:5.5,far:44,bus:'voice'}:{ref:2.4,far:38})})
   if(last){startVoice(actor,engine.ctx,last);until=now()+seconds+.6}
   return last
  }
  until=now()+seconds+.6;said.set(id,++turn)
  if(!play())engine.load(name).then(b=>{if(mine===turn&&(!b||!play())){until=0;clearVoice(actor)}})
  return seconds
 }
 // The same person always gets the same voice.
 const fits=(r,p)=>{const v=speaker.get(r.speaker);if(!v)return true;if(p.child||v.age<13)return !!p.child&&v.age<13;return (p.female===undefined||(v.sex==='f')===!!p.female)&&(p.elder===undefined||(p.elder?v.age>=55:v.age<62))}
 function line(tag,state,p={}){
  const list=rows.filter(r=>suits(r,{hour:state.hour,weather:state.weatherId,month:state.month},tag)&&fits(r,p))
  if(!list.length)return null
  const ids=[...new Set(list.map(r=>r.speaker))].sort(),mine=ids.includes(p.voice)?p.voice:ids[mix(p.id)%ids.length]
  return list.filter(r=>r.speaker===mine).sort((a,b)=>(said.get(a.id)||0)-(said.get(b.id)||0))[0]
 }
 const tagOf=p=>p.atCafe||p.known==='seated'?'cafe':p.known==='vendor'||p.known==='market'?'market':p.school?'school':p.known==='square'?'square':'weather'
 function chatter(state,rng=Math.random){
  // Whoever talks to the player or to a passer-by gets the lines from the crowd.
  const e=state.ear,list=(state.people||[]).filter(p=>talks(p)&&!p.social&&!p.withPlayer&&(p.x-e.x)**2+(p.z-e.z)**2<13**2)
  if(!list.length)return 0
  const p=list[rng()*list.length|0],r=(rng()<.5||null)&&line(tagOf(p),state,p)||line('talk',state,p)||line(tagOf(p),state,p)
  if(r)p.voice??=r.speaker
  return r?say(r.id,{x:p.x,y:(p.y||0)+1.55,z:p.z,actor:p,who:p.id,take:p.take}):0
 }
 return {ready:rows.length>0,count:rows.length,say,line,chatter,get busy(){return now()<until}}
}
