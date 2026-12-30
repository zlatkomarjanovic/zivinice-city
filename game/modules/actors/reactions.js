// Short things people of the street say when a car just missed them (nearmiss), and the one word
// while it is still coming (cry). Mild swearing as it is heard in the street; no insults about
// faith, people or origin. The ids are kept: recordings are made for them.
// sex: m, f or any. age: young, adult, elder or any.
import {ROLES,roleFor} from './people-talk.js'
import {VOICES} from './sound-files.js'
import {saidId} from './residents.js'
export const REACTIONS=[
 {id:'re-near-1',situation:'nearmiss',sex:'m',age:'adult',text:'Koči, bolan, koči! Ko je tebi dao vozačku?!'},
 {id:'re-near-2',situation:'nearmiss',sex:'any',age:'any',text:'Ubićeš nekoga, budalo!'},
 {id:'re-near-3',situation:'nearmiss',sex:'f',age:'adult',text:'Manijače! Zapisala sam ti tablice!'},
 {id:'re-near-4',situation:'nearmiss',sex:'m',age:'young',text:'Uuu, jebote, za dlaku!'},
 {id:'re-near-5',situation:'nearmiss',sex:'any',age:'elder',text:'Polako, đavole, ovo nije pista!'},
 {id:'re-near-6',situation:'nearmiss',sex:'f',age:'young',text:'Ma jesi li ti normalan, skoro me zgazi!'},
 // While the car is still coming there is time for one word. Everything else is said afterwards.
 {id:'re-cry-1',situation:'cry',sex:'any',age:'any',text:'Auto!'},
 {id:'re-cry-2',situation:'cry',sex:'any',age:'any',text:'Pazi!'},
 {id:'re-cry-3',situation:'cry',sex:'any',age:'adult',text:'Skloni se!'},
 {id:'re-cry-4',situation:'cry',sex:'any',age:'young',text:'Bježi!'}
]
// ---- voices ----
// Everybody speaks with one of the 24 roles (people-talk.js). A role has one line of its own
// for every situation, so that whoever is pushed swears in the voice he talks with.
const ageBand=n=>n>=60?'elder':n<30?'young':'adult'
export function roleReactions(role){
 const i=ROLES.findIndex(r=>r.id===role),r=ROLES[i],out=new Map();if(!r||r.age<13)return out
 for(const [situation,list] of rows){
  const own=list.filter(l=>(l.sex==='any'||l.sex===r.sex)&&(l.age==='any'||l.age===ageBand(r.age)))
  if(own.length)out.set(situation,own[(i*7+situation.length)%own.length])
 }
 return out
}
const recorded=new Map(VOICES.map(r=>[r.id,r])),table=new Map()
const voiced=(key,l)=>{const r=l&&recorded.get(saidId(key,l.text));return r?{...l,id:r.id,speaker:r.speaker,seconds:r.takes[0].seconds}:null}
function inVoice(situation,a){
 const role=roleFor(a)
 if(!table.has(role))table.set(role,roleReactions(role))
 return voiced(role,table.get(role).get(situation))
}
const rows=new Map();for(const r of REACTIONS){if(!rows.has(r.situation))rows.set(r.situation,[]);rows.get(r.situation).push(r)}
export const ageOf=a=>a.elder?'elder':(a.resident?.age??(a.body?.age==='young'?25:40))<30?'young':'adult'
// A line that suits the person. The narrower one is more likely, and nothing is said twice in a row.
let last=''
export function reaction(situation,a,seed=Math.random()){
 const sex=a?.female?'f':'m',age=a?ageOf(a):'adult',list=(rows.get(situation)||[]).filter(r=>(r.sex==='any'||r.sex===sex)&&(r.age==='any'||r.age===age))
 if(!list.length)return null
 const spoken=a?inVoice(situation,a):null;if(spoken)return spoken
 const own=list.filter(r=>r.id!==last),pick=own.length?own:list,weight=r=>1+(r.sex!=='any')+(r.age!=='any')*2
 let t=(seed-Math.floor(seed))*pick.reduce((n,r)=>n+weight(r),0)
 for(const r of pick){t-=weight(r);if(t<0){last=r.id;return r}}
 last=pick[0].id;return pick[0]
}
