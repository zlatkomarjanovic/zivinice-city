// Memory and the depth of the talks: node test-folk-talk.mjs
import assert from 'node:assert/strict'
import {createMind,KEEP,MOST,DEEDS} from './folk-mind.js'
import {createDepth} from './folk-talk.js'
import {createTalks} from './dialogue.js'
import {townNews} from './folk-town.js'
import {createEvents} from './world-events.js'
import {RESIDENTS,resident} from './residents.js'
import {newLines,NOW,WORK,say} from './folk-lines.js'
const store=()=>{const m=new Map();return {m,getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v))}}
const bad=/undefined|NaN|\[object|\u2014|[{}\[\]]/
// 1. Memory: old data stay valid, broken data do no harm, the size is bounded, old crimes are forgotten.
{
 const s=store();s.setItem(KEEP,'{"bakir":{"met":3,"used":["q0"]},"lejla":{"met":2,"used":[],"like":-4,"d":[["hit",900],["talked",950]]},"x":5,"y":{"met":"a","d":7}}');let t=1000;const now=()=>t
 let m=createMind(s,{now});assert.equal(m.of('bakir').met,3);assert(m.has('bakir','q0')&&!m.known.x&&!m.open('y'))
 assert.deepEqual(m.of('lejla').d,[['talked',950]]);assert.equal(m.like('lejla'),0,'an old blow is forgotten')
 m.deed('bakir','near');assert.equal(m.open('bakir').what,'near');assert(m.like('bakir')<0)
 t+=5000;m=createMind(s,{now});assert.equal(m.open('bakir').what,'near','kept over a reload');assert(m.open('bakir').ago>=5000)
 m.settle('bakir');assert(!m.open('bakir'))
 for(let i=0;i<400;i++){t++;m.deed('p'+i,'talked');for(let k=0;k<12;k++){t+=100;m.deed('p7',k%2?'talked':'near')}}
 assert(Object.keys(m.known).length<=MOST+1);assert(m.of('p7').d.length<=DEEDS);assert(m.known.bakir?.met===3,'who matters is not forgotten')
 assert(s.getItem(KEEP).length<60000,'small');const shut={getItem(){throw 1},setItem(){throw 1}};createMind(shut).deed('a','near')
 console.log('PASS   memory: kept, bounded ('+s.getItem(KEEP).length+' letters)')
}
// 2. The new sentences: marked as not recorded, of good size, right for whoever says them.
{
 const l=newLines();assert(l.length>400&&l.every(x=>x.recorded===false))
 for(const x of l){assert(x.text.length<170,x.text);for(const me of ['m','f'])for(const you of ['m','f'])assert(!/undefined|\u2014|[\[\]|]/.test(say(x.text,me,you)),x.text)}
 const wrong=/\b(?:sam|Sam) (?:ti )?(?:\p{Ll}+(?:ao|eo|io|šao))\b|\b\p{L}+(?:ao|io) sam\b/u
 for(const p of RESIDENTS.filter(p=>p.sex==='f'))for(const w of WORK)if(w.job.test(p.job))for(const t of [w.t,...w.a.map(a=>a[1])])assert(!wrong.test(say(t,'f')),p.name+': '+say(t,'f'))
 for(const w of NOW)if(!/^m$|^o?m$/.test(w.who))assert(!wrong.test(say(w.t,'f')),say(w.t,'f'))
 console.log('PASS   '+l.length+' new sentences, none too long, forms fit the speaker')
}
// 3. Every way through a talk: no dead end, no broken text, for everybody, in every state.
const world=({h=11,when='mild',season='summer',t0=1e6,events=createEvents({clock:()=>t0*1000})}={})=>{
 const s=store(),mind=createMind(s,{now:()=>w.t})
 const w={t:t0,h,when,s,mind,events,people:[]}
 w.town=townNews({events,now:()=>w.t})
 w.talks=createTalks({hour:()=>w.h,when:()=>w.when,memory:s,mind,depth:createDepth({mind,town:w.town,season:()=>season,now:()=>w.t})})
 return w
}
let texts=0;const seen=new Set()
function check(s,label=''){
 assert(s.text&&!bad.test(s.text),label+': '+s.text);assert(s.text.length<190,s.text);seen.add(s.text);texts++
 if(s.over)return
 assert(s.options.length>=(s.dry?1:2)&&s.options.length<=6,label+' '+s.options.length+' at '+s.text)
 const l=s.options.map(o=>o.label);assert.equal(new Set(l).size,l.length,l.join('|'));for(const o of l)assert(o&&!bad.test(o)&&o.length<90,o)
}
const ambient=[{id:501,known:'vendor'},{id:502,known:'seated',elder:true},{id:503,known:'group',female:true},{id:504,known:'seated',female:true},{id:505,child:true},{id:506,known:'post',part:'police'}]
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647
{
 let talks=0,most=0
 for(const [when,season,h] of [['mild','spring',8],['warm','summer',14],['rain','autumn',19],['winter','winter',10],['cool','autumn',23]])for(const who of [...RESIDENTS.map((r,i)=>({id:i+1,resident:r})),...ambient])for(const mood of ['','near','friendly','cold']){
  const w=world({h,when,season}),a={x:117,z:90,...who},key=who.resident?.key||'p'+who.id;w.people.push(a)
  if(mood==='cold')w.mind.nudge(key,-4);else if(mood)w.mind.deed(key,mood)
  w.t+=100
  for(let round=0;round<2;round++){
   const s=w.talks.open(a);check(s,key+' '+mood);talks++
   let n=0;while(!s.over&&n++<70){const k=n>45?s.options.length-1:Math.floor(rnd()*s.options.length);assert(s.choose(k));check(s,key)}
   assert(s.over,'ends: '+key);most=Math.max(most,n);w.t+=200
  }
 }
 console.log('PASS   '+talks+' talks to their end, '+texts+' sentences said, '+seen.size+' different, longest '+most+' turns')
}
// 4. A car came too close yesterday: he brings it up, an apology settles it, next time he does not start with it again.
{
 const w=world(),a={id:1,resident:resident('bakir'),x:0,z:0};w.mind.deed('bakir','near');w.t+=500
 let s=w.talks.open(a);assert.match(s.text,/retrovizor/);const was=w.mind.like('bakir');s.choose(0);assert(w.mind.like('bakir')>was&&!w.mind.open('bakir'));while(!s.over)s.choose(s.options.length-1)
 w.t+=500;s=w.talks.open(a);assert.doesNotMatch(s.text,/retrovizor/)
 console.log('PASS   a car too close, an apology')
}
// 5. Work once, asked about at the next meeting.
{
 const w=world(),a={id:1,resident:resident('edin'),x:0,z:0};let s=w.talks.open(a);s.options.find(o=>/posao/.test(o.label)).go();check(s);const f=/ptića/.test(s.text);assert(f,s.text);while(!s.over)s.choose(s.options.length-1)
 w.t+=600;s=w.talks.open(a);assert.match(s.text,/lupanje/);console.log('PASS   second meeting: "'+s.text+'"')
}
process.exit(0)
