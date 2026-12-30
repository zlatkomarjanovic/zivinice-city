// The depth of a talk: what stands between the two, what was said last time, work, season, news,
// stories. dialogue.js asks here first (open) and for more things to say (items).
import {WORK,NOW,STORIES,ADVICE,CHILD_ADVICE,GRUDGE,JOINED,LABELS,WARMED,COLD,COLDA,say} from './folk-lines.js'
import {freshNews,dayWords} from './town-news.js'
const hash=i=>{const v=Math.sin(i*43.773+861)*19518.453;return v-Math.floor(v)}
export const kindOf=p=>p.age<13?'d':p.age<19?'s':p.age>=60?'o':'r'
export const fits=(who,p)=>who.includes(kindOf(p))||p.age>=19&&who.includes(p.sex==='f'?'w':'m')
const within=(h,[a,b])=>a<b?h>=a&&h<b:h>=a||h<b
export function nearAdvice(x,z,h,weather){
 if(Math.hypot(x+626,z+855)<106)return ['Šta ima na ovom parkingu?',(h>=18||h<5?'Već je mrak. Pazi na ljude kraj auta. ':'')+'Ovo je južni parking kod Binga. Vozi polako, ljudi nose kese i guraju kolica.']
 if(x>101&&x<198&&z> -106&&z< -20)return ['Kuda do škole?',(weather==='kisa'?'Skloni se pod nadstrešnicu. ':'')+'Od Alije Izetbegovića skreni na široki prilaz između klupa. Vodi do ulaza u Mješovitu.']
 if(x>0&&x<93&&z> -120&&z< -20)return ['Gdje je parking Doma zdravlja?','Uz južno krilo. Pazi kad prelaziš prilaz, tu vozači izlaze iz parkinga.']
 if(x>52&&x<148&&z> -454&&z< -382)return ['Gdje da nađem Bakirinja?','Na Bulevaru je, na otvorenom ispred kafića. Slobodno mu priđi i pozdravi ga.']
 return null
}
export function createDepth({mind,town=null,you=()=>'m',season=()=>'summer',now=()=>Date.now()/1000,today=()=>Date.now()}){
 const pick=(l,n)=>l[Math.floor(hash(n)*l.length)%l.length]
 function tools(c){
  const {p,s,tell}=c,key=p.key,T=(t,x)=>{let v=say(t,p.sex==='f'?'f':'m',you());if(x)for(const k in x)v=v.replaceAll('{'+k+'}',x[k]);return v.charAt(0).toUpperCase()+v.slice(1)}
  function rows(list,x,last=false){
   const out=(list||[]).map(([label,answer,more,effect])=>({label:T(label,x),go(){
    const over=done(effect)||last
    tell(T(answer,x),over?[]:Array.isArray(more)?rows(more,x):null,{act:over?effect||'end':''});if(over)s.over=true}}))
   if(out.length===1)out.push({label:'Nego, drugo sam htio pitati.'.replace('htio',you()==='f'?'htjela':'htio'),go(){tell(c.ask,null)}})
   return out
  }
  // What an answer changes between the two. True when the talk is over with it.
  function done(e){
   switch(e){
    case 'sorry':mind.settle(key);mind.deed(key,'sorry');return false
    case 'warm':mind.nudge(key,.4);return false
    case 'cold':mind.nudge(key,-.1);return false
    case 'end':return true
   }
   return false
  }
  return {T,rows,key}
 }
 // The first words, when something is on the heart. True when it said them.
 function open(c){
  const {p,tell}=c,{T,rows,key}=tools(c),n=(c.a.id||1)+(mind.of(key).met||0)*3.3
  if(c.kid&&!c.live)return false
  if(c.shady)return false
  const g=mind.open(key)
  if(g&&GRUDGE[g.what]){tell(T(GRUDGE[g.what].t[Math.min(GRUDGE[g.what].t.length-1,mind.count(key,g.what)-1)]),rows(GRUDGE[g.what].a));return true}
  if(mind.like(key)<=-2.6){tell(T(pick(COLD,n)),rows(COLDA));return true}
  const r=mind.of(key)
  // Asks about what they spoke of last time.
  if(r.th&&now()-r.th[1]>45&&WORK[r.th[0]]?.later){const w=WORK[r.th[0]];r.th=null;mind.save();const [t,...a]=w.later;tell(T(t),rows(a));return true}
  return false
 }
 // More to talk about, the most fitting first: [{key,label,go}].
 function items(c){
  const {p,a,s,tell,kid,live}=c,{T,rows,key}=tools(c),out=[],r=mind.of(key),seed=(a.id||1)*1.7+key.length
  const has=id=>mind.has(key,id),put=(k,label,go)=>out.push({key:k,label,go})
  if(c.shady)return out
  // Real news of the town (town-news.js), as long as it is fresh. Everybody begins with another one.
  const real=kid?[]:freshNews(today()).filter(q=>fits(q.who,p)&&!has('v-'+q.id)),paper=real[Math.floor(hash(seed+11)*real.length)]
  if(paper)put('v-'+paper.id,'Šta ima u vijestima?',()=>{mind.told(key,'v-'+paper.id);tell(T(paper.t),rows([...paper.a,['A koji je danas dan?','Danas je '+dayWords(today())]]))})
  const tip=nearAdvice(a.x,a.z,c.h,c.weather)
  if(tip&&!kid)put('local-directions',tip[0],()=>tell(tip[1],null))
  const w=WORK.findIndex(q=>q.job.test(p.job||'')),story=STORIES.filter(q=>fits(q.who,p)),mine=story.length?story[Math.floor(hash(seed+3)*story.length)]:null
  const part=mine?mine.parts.findIndex((_,i)=>!has('p-'+mine.id+i)):-1
  const begin=()=>{const q=mine.parts[part];mind.told(key,'p-'+mine.id+part);tell(T(q[0]),rows(q.slice(1)))}
  if(part>0)put('p-'+mine.id+part,LABELS.more.replace('{t}',mine.title),begin)
  if(w>=0&&!has('w-'+w))put('w-'+w,kid||p.age<19?LABELS.schoolwork:LABELS.work,()=>{mind.told(key,'w-'+w);if(WORK[w].later){mind.of(key).th=[w,Math.round(now())];mind.save()}tell(T(WORK[w].t),rows(WORK[w].a))})
  const when=season(c.weather),now_=NOW.filter(q=>fits(q.who,p)&&!has('o-'+q.id)&&(!q.s||q.s===when)&&(!q.w||q.w===c.weather)&&(!q.h||within(c.h,q.h))&&(!q.at||c.here.includes(q.at)))
   .sort((q,z)=>(z.at?4:0)+(z.w?2:0)+(z.h?1:0)+hash(seed+z.id.length)-((q.at?4:0)+(q.w?2:0)+(q.h?1:0)+hash(seed+q.id.length)))[0]
  if(now_)put('o-'+now_.id,LABELS.now,()=>{mind.told(key,'o-'+now_.id);tell(T(now_.t),rows(now_.a))})
  else if(part===0)put('p-'+mine.id+0,LABELS.now,begin)
  const nc=!kid&&town?.newcomer();if(nc&&!has('j-'+nc.name))put('j-'+nc.name,'Vidiš li ko je novi u gradu?',()=>{mind.told(key,'j-'+nc.name);tell(T(JOINED[0],{n:nc.name}),rows(JOINED.slice(1)))})
  if(live){const l=kid?ADVICE.slice(0,3):ADVICE.filter(q=>fits(q.who,p)&&!has('s-'+ADVICE.indexOf(q))),q=l[Math.floor(hash(seed+s.turns)*l.length)]
   if(q&&!(kid&&has('s-d')))put('advice',LABELS.advice,()=>tell(kid?'Meni savjet?! Pitaj!':c.ask,[{label:q.q,go(){mind.told(key,kid?'s-d':'s-'+ADVICE.indexOf(q));tell(T(kid?CHILD_ADVICE:q.t),null)}},{label:'Ma ništa, zaboravi.',go(){tell(c.ask,null)}}]))}
  if(s.turns>=4&&mind.like(key)>=0)put('warm',LABELS.warm,()=>{mind.deed(key,'friendly');tell(T(pick(WARMED,seed)),[],{act:'end'});s.over=true})
  return out
 }
 return {open,items}
}
