// Every road through every talk: no dead end, answers to choose from, no long dash, true whereabouts.
import assert from 'node:assert/strict'
import {createTalks,NEWS,spokenIds} from './dialogue.js'
import {RESIDENTS,PLACES,doing,resident,siteOf} from './residents.js'
let h=15,said=0
const texts=new Set(),memory=()=>{const m={};return {getItem:k=>m[k]??null,setItem(k,v){m[k]=v}}}
const look=t=>{assert(t.length>0&&t.length<190,t);assert(!/\u2014|undefined|NaN|\[object/.test(t),t);texts.add(t);said++}
for(const p of RESIDENTS){
 assert.equal(p.day[0][0],0,p.key);for(let i=1;i<p.day.length;i++)assert(p.day[i][0]>p.day[i-1][0],p.key)
 assert(PLACES[p.cafe]?.cafe,p.key)
 for(h=0;h<24;h+=.5)assert(siteOf(p,doing(p,h)).every(Number.isFinite),p.key+' '+h)
}
for(const [who,...rest] of NEWS){assert(resident(who),who);assert(rest.length>=3)}
const people=[...RESIDENTS.map((p,i)=>({id:900+i,resident:p,female:p.sex==='f',child:p.age<13,elder:p.age>=60,voice:p.voice,x:0,z:0})),
 ...Array.from({length:160},(_,i)=>({id:i,female:i%2===0,child:i%9===0,elder:i%7===0,school:i%11===0,voice:'s'+String(1+i%24).padStart(2,'0'),x:0,z:0}))]
for(const a of people)for(const hh of [6,9,13,16.5,21,23.5])for(let round=0;round<4;round++){
 h=hh;const talks=createTalks({hour:()=>h,memory:memory()}),s=talks.open(a)
 look(s.text);let steps=0
 while(!s.over){
  assert(s.options.length>=2||s.act||s.dry,'nothing to answer: '+s.text)
  assert(s.options.length<=4);assert.equal(new Set(s.options.map(o=>o.label)).size,s.options.length,'twice the same answer')
  for(const o of s.options)look(o.label)
  const k=steps>9?s.options.length-1:(round+steps*(1+a.id%3))%s.options.length
  const n=s.n;assert(s.choose(k));assert(s.n!==n);look(s.text)
  if(++steps>40)assert.fail('talks for ever: '+s.name)
 }
}
// The town remembers.
const talks=createTalks({hour:()=>16,memory:memory()}),b=people[0],one=talks.open(b).text,two=talks.open(b).text
assert.notEqual(one,two);assert.equal(talks.known.bakir.met,2)
// Where somebody is said to be is where the day puts them.
assert.equal(doing(resident('bakir'),9).what,'work');assert.equal(doing(resident('mujo'),15).where,'park')
assert(spokenIds.length>30)
console.log('PASS dialogue: '+RESIDENTS.length+' residents, '+texts.size+' different sentences and answers, '+said+' spoken in the test, '+spokenIds.length+' recorded openings')
