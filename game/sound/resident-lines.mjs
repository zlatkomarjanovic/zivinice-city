// What the residents say, as one recording per person.
//   node sound/resident-lines.mjs        writes ../Assets/Sound/resident-voices.json
//   node sound/resident-lines.mjs print  the prompts for the speech service as JSON
// The texts come from residents.js: the mood, the stories and every reply. The id holds a
// hash of the text, so a changed sentence loses its recording instead of saying the old one.
import fs from 'node:fs'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {RESIDENTS,saidId,sentencesOf} from '../residents.js'
import {CAST} from './cast.mjs'
import {ME,playerLines,streetLines,aroundLines} from '../dialogue.js'
import {roleReactions} from '../reactions.js'
export const FILE=fileURLToPath(new URL('../../Assets/Sound/resident-voices.json',import.meta.url))
// Directions of their own where the one of the role does not fit the person.
const HOW={
 dzoni:'[low voice] [slowly] [suspicious]',sjena:'[whispering] [coldly]',zeka:'[quickly] [slyly]',kiki:'[tired] [slurring] [quietly]',
 suki:'[tired] [quietly]',hoda:'[muttering] [absent-minded]',zlatko:'[friendly] [relaxed]',adnan:'[quickly] [cheerful]',bakir:'[cheerful] [young voice]',
 jasmina:'[calm] [dry humour]',
 huso:'[elderly voice] [gently] [slowly]',ivana:'[warmly] [curious]',emir:'[happy] [tired]',selma:'[softly] [friendly]',nedim:'[young voice] [relaxed]'
}
// The player: Branimir, chosen by the owner. Nobody else in the town has this voice.
export const PLAYER={voice:'WxQSzlR1UORgKEiMk1n4',name:'Branimir',role:ME,how:'[relaxed] [friendly] [conversational]',most:40}
function playerPrompts(){
 const all=playerLines(),out=[]
 for(let i=0;i<all.length;i+=PLAYER.most){
  const texts=all.slice(i,i+PLAYER.most)
  out.push({who:ME+out.length,role:ME,take:'a',voice:PLAYER.voice,name:PLAYER.name,ids:texts.map(t=>saidId(ME,t)),texts,text:PLAYER.how+' '+texts.join('\n[long pause]\n')})
 }
 return out
}
// Everybody else: the small talk of the 24 roles, by both of their actors, then what they
// shout when something happens to them. And what the residents say around their stories.
const block=(who,key,role,take,actor,how,texts)=>({who,role,take,suffix:who!==key&&take==='b'?'b':'',voice:actor[0],name:actor[1],ids:texts.map(t=>saidId(key,t)),texts,text:how+' '+texts.join('\n[long pause]\n')})
const AGE=how=>(how.match(/\[(elderly|young|childlike) voice\] ?/)||[''])[0]
export function streetPrompts(){
 const out=[]
 for(const [role,[how,...takes]] of Object.entries(CAST))takes.forEach((actor,k)=>{
  const take=role==='s24'?'b':'ab'[k],talk=streetLines(role),shout=[...roleReactions(role).values()].map(l=>l.text)
  out.push(block(role+take+'1',role,role,take,actor,how,talk))
  if(shout.length)out.push(block(role+take+'2',role,role,take,actor,AGE(how)+'[angry] [loudly]',shout))
 })
 for(const r of RESIDENTS){const [how,...takes]=CAST[r.voice],texts=aroundLines(r);out.push(block(r.key+'0',r.key+'0',r.voice,'ab'[r.take||0],takes[r.take||0],HOW[r.key]||how,texts));out.at(-1).ids=texts.map(t=>saidId(r.key,t))}
 return out
}
export function residentPrompts(){
 return RESIDENTS.map(r=>{
  const [how,...takes]=CAST[r.voice],[voice,name]=takes[r.take||0],texts=sentencesOf(r)
  return {who:r.key,role:r.voice,take:'ab'[r.take||0],voice,name,ids:texts.map(t=>saidId(r.key,t)),texts,text:(HOW[r.key]||how)+' '+texts.join('\n[long pause]\n')}
 }).concat(playerPrompts(),streetPrompts())
}
if(import.meta.url===pathToFileURL(process.argv[1]||'').href){
 const P=residentPrompts()
 if(process.argv[2]==='print')console.log(P.map(p=>`## ${p.who} ${p.voice} ${p.name}\n${p.text}`).join('\n'))
 else fs.writeFileSync(FILE,JSON.stringify({lines:P.flatMap(p=>p.ids.map((id,k)=>({id,who:p.who,speaker:p.role,text:p.texts[k]})))},null,1))
 console.error(P.length,'people',P.reduce((a,p)=>a+p.ids.length,0),'sentences',P.reduce((a,p)=>a+p.text.length,0),'letters',new Set(P.map(p=>p.voice)).size,'voices',new Set(P.flatMap(p=>p.ids)).size,'ids')
}
