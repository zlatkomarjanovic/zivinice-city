// Keys while somebody speaks: 1 to 6 or the arrows and E answer, Esc ends it.
import {createTalks,ownLine,ME} from './dialogue.js'
import {PLACES} from './residents.js'
import {createMind} from './folk-mind.js'
import {createDepth} from './folk-talk.js'
import {townNews} from './folk-town.js'
import {worldEvents} from './world-events.js'
import {availableToTalk as available} from './street-acts.js'
const {hypot}=Math
export function streetLife({crowd,scene,root,player,aim=()=>{}}){
 const memory=(()=>{try{return globalThis.localStorage}catch{return null}})(),mind=crowd.mind||createMind(memory),town=townNews()
 const you=()=>self?.gender==='f'?'f':'m'
 let self=null
 worldEvents().on('character',c=>{self=c})
 const talks=createTalks({hour:crowd.hour,when:crowd.weather,mind,depth:createDepth({mind,town,you,season:w=>town.season(w)})})
 const box=document.createElement('div');box.id='talkPanel';box.className='float';box.hidden=true;box.setAttribute('role','dialog');box.setAttribute('aria-label','Razgovor')
 box.innerHTML='<div class="who"><strong></strong><span></span></div><p aria-live="polite"></p><div class="answers" role="group" aria-label="Odgovori"></div>'
 root.append(box)
 const [name,role,words,list]=['strong','span','p','.answers'].map(q=>box.querySelector(q))
 let open=null,pick=0,time=0,shutAt=0
 function show(o){
  open=o;pick=0;after=null;box.hidden=false;name.textContent=o.name;role.textContent=o.role||'';words.textContent=o.text
  list.replaceChildren(...o.options.map((q,i)=>{
   const b=document.createElement('button');b.type='button';const k=document.createElement('kbd')
   k.textContent=i+1;b.setAttribute('aria-keyshortcuts',String(i+1));b.append(k,q.label)
   b.onclick=()=>choose(i);b.onpointermove=()=>mark(i);b.onfocus=()=>mark(i);return b}))
  list.hidden=!o.options.length;list.scrollTop=words.scrollTop=0;mark(0,true)
 }
 function mark(i,force=false){
  if(!force&&i===pick)return
  pick=i
  for(let k=0;k<list.children.length;k++){
   const b=list.children[k]
   b.classList.toggle('on',k===i)
   b.setAttribute('aria-current',k===i?'true':'false')
  }
 }
 function navigate(code){
  const n=open.options.length
  if(!n||after)return
  const cols=n>1&&!globalThis.matchMedia?.('(max-width:560px)').matches?2:1
  const vertical=code==='ArrowUp'||code==='ArrowDown'
  const forward=code==='ArrowRight'||code==='ArrowDown'
  let next=pick+(forward?1:-1)*(vertical?cols:1)
  if(vertical){
   const col=pick%cols
   if(next<0)next=col+cols*Math.floor((n-1-col)/cols)
   if(next>=n)next=col
   if(next===pick&&n>1)next=(pick+(forward?1:n-1))%n
  }
  mark((next+n)%n)
  const button=list.children[pick]
  if(list.contains?.(globalThis.document?.activeElement))button.focus({preventScroll:true})
  button.scrollIntoView?.({block:'nearest',inline:'nearest'})
 }
 function close(){
  if(!open)return
  const w=open.who,end=open.end;open=null;after=null;box.hidden=true;shutAt=0
  if(w)crowd.leave(w)
  end?.()
 }
 // The answer is said aloud before anything follows from it, in the player's own voice.
 let voiced=0,after=null
 function speak(label){
  const l=ownLine(ME,label),p=player();if(!l)return 0
  scene.userData.peopleTalk={n:'ja'+(++voiced),id:l.id,text:l.text,speaker:ME,actor:{id:0,take:0},x:p.x,y:(p.eye??(p.y??0)+1.6),z:p.z,at:time,seconds:l.seconds,player:true}
  return l.seconds
 }
 function choose(i){
  if(after){const go=after.go;after=null;go();return}
  const o=open?.options[i];if(!o)return
  const seconds=speak(o.label);if(!seconds){o.go();return}
  name.textContent='Ti';role.textContent='';words.textContent=scene.userData.peopleTalk.text
  list.hidden=true
  if(open.who){
   // A quick reply can interrupt a much longer NPC line. End that turn
   // immediately so the listener's lips and gestures do not keep talking.
   const w=open.who
   w.sayUntil=0;w.speaking=false;w.listening=true
   if(w.gesture==='Nod'||w.gesture==='Wave')w.gestureUntil=0
   crowd.hold(w,seconds+3)
  }
  after={at:time+seconds+.56,go:o.go}
 }
 const say=(who,t,line)=>who?crowd.say(who,t,line):1.5
 // ---- talking ----
 function talk(a){
  crowd.hold(a,9)
  const s=talks.open(a)
  const turn=()=>{
   const seconds=say(a,s.text,s.line)
   if(s.turns===1&&!a.atCafe&&!a.sat&&!s.who.resident?.shady){
    // Use the speaker's clock so the greeting finishes even without a reply.
    a.gesture='Nod';a.gestureAt=Number.isFinite(a.sayUntil)?a.sayUntil-seconds:time
    a.gestureUntil=a.gestureAt+1.25
   }
   show({who:a,name:s.name,role:s.role,text:s.text,options:s.over?[]:s.options.map((o,k)=>({label:o.label,go(){s.choose(k);turn()}}))})
   if(s.act==='odlazi')a.dismissed=true
   if(s.over)shutAt=time+Math.max(1.6,seconds)
  }
  turn()
 }
 function use(){
  if(open){choose(pick);return true}
  const p=player();if(!p.onFoot)return false
  const a=crowd.person(p.x,p.z,p.yaw,p.y)
  if(available(a)){talk(a);return true}
  return false
 }
 // True when the key belongs to the talk and nothing else should act on it.
 function key(code){
  if(open){
   const n=/^(?:Digit|Numpad)([1-9])$/.exec(code)
   if(n){choose(n[1]-1);return true}
   if(/^Digit0$/.test(code))return true
   if(code==='ArrowDown'||code==='ArrowUp'||code==='ArrowLeft'||code==='ArrowRight'){navigate(code);return true}
   if(code==='Enter'||code==='KeyE'){if(open.options.length)choose(pick);else close();return true}
   if(code==='Escape'){close();return true}
  }
  if(code==='KeyE')return use()
  return false
 }
 function tick(dt){
  time+=dt
  if(crowd.locals&&!crowd.locals.town)crowd.locals.town=town
  if(!open)return
  const p=player()
  if(open?.who){
   const w=open.who
   // Release the speaker before a queued answer or camera turn can fire.
   if(!p.onFoot||!available(w)||hypot(w.x-p.x,w.z-p.z)>4.4||Math.abs((w.y??0)-(p.y??w.y??0))>2.3){close();return}
  }
  if(after&&time>=after.at){const go=after.go;after=null;go()}
  // Look the other in the face, a small child from above.
  if(open?.who){
   const w=open.who,d=hypot(w.x-p.x,w.z-p.z),face=(w.y??p.y??0)+(w.sat?1.18:w.child?1.12:1.58)
   // Orbit toward the free side of the frame. In first person look directly at the speaker.
   const offset=p.third?(p.shoulder??1)*Math.atan2(.83+.12*d,Math.max(.65,d)):0
   const elevation=Math.atan2(face-(p.eye??(p.y??0)+1.62),Math.max(.6,d)+(p.third?2.25:0))
   if(d>.03)aim(Math.atan2(w.x-p.x,p.z-w.z)-offset,elevation,1-Math.exp(-dt*6))
  }
  if(open){
   if(open.who&&!shutAt)crowd.hold(open.who,2.5)
   if(shutAt&&time>shutAt)close()
  }
 }
 // A click on somebody in front is the start of a talk.
 function greet(){
  const p=player();if(open||!p.onFoot)return false
  const a=crowd.person(p.x,p.z,p.yaw,p.y);if(!available(a))return false
  talk(a);return true
 }
 function hint(){
  if(open)return ' '
  const p=player()
  if(!p.onFoot)return ''
  const a=crowd.person(p.x,p.z,p.yaw,p.y)
  return available(a)?'E  ·  Razgovaraj':''
 }
 return {key,greet,town,mind,tick,hint,close,get open(){return !!open},get partner(){return open?.who??null},
  get reply(){return after&&scene.userData.peopleTalk?.player?scene.userData.peopleTalk.actor:null},talks,talk,places:PLACES}
}
