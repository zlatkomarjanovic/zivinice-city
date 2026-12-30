import voices from '../Assets/Sound/voices.json' with {type:'json'}

// What people say, and when. The text comes from ../Assets/Sound/voices.json, the
// list of the sound work: every sentence keeps its id, so a voice can be played as
// soon as its file exists. Chosen by place, hour, weather and by who speaks.
const hash=i=>{const v=Math.sin(i*43.773+861)*19518.453;return v-Math.floor(v)}
const speakers=new Map(voices.speakers.map(s=>[s.id,s])),byId=new Map(voices.lines.map(l=>[l.id,l]))
export const lines=voices.lines
// Places in metres, x east and z south, with the radius in which people talk about them.
export const PLACES=[
 ['bingo',-575,-905,80],['carmeet',-588,-898,34],['school',-433,-748,75],['school',185,-65,60],
 ['market',116.9,90.5,34],['bus',-52,175,48],['mosque',145,-292,38],['square',132,-368,60],['cafe',40,-268,34],['football',-128,-708,48]
]
export function placesAt(x,z){
 const out=[]
 for(const [name,a,b,r] of PLACES)if((a-x)**2+(b-z)**2<r*r)out.push(name)
 return out
}
export const within=(h,[from,to])=>from<=to?h>=from&&h<to:h>=from||h<to
const WEATHER={winter:'winter',rain:'rain',cool:'fog',warm:'sunny',mild:'sunny'}
// Would this person say it: man or woman, child, grown-up or old. Every role has a
// recorded voice, so a line never goes to somebody it does not fit.
export const suits=(line,who)=>speaks(speakers.get(line.speaker),who)
function speaks(s,who){
 if(!s||!who)return true
 // Before the voice breaks a boy and a girl sound alike, both read both roles.
 if(who.child||s.age<13)return !!who.child&&s.age<13
 return (s.sex==='f')===!!who.female&&(who.elder?s.age>=55:s.age<62)
}
const now=(l,hour,when)=>(!l.weather.length||l.weather.includes(WEATHER[when]||'sunny'))&&within(hour,l.hour)
// voice: only lines of this role. Without it any role that fits the person.
export function choose({who,tags,hour=12,when='mild',seed=0,used,answer,voice,not}){
 const list=lines.filter(l=>now(l,hour,when)&&!used?.has(l.id)&&(voice?l.speaker===voice:l.speaker!==not&&suits(l,who))&&(answer?l.to===answer:!l.to&&l.tags.some(t=>tags.includes(t))))
 return list.length?list[Math.floor(hash(seed)*list.length)]:null
}
// The role a person speaks with. It stays: nobody changes the voice in the middle of a
// talk. Chosen among the roles that have something to say here and now.
function voiceOf(a,{tags,hour,when}){
 const own=id=>lines.filter(l=>l.speaker===id&&!l.to&&now(l,hour,when)&&l.tags.some(t=>tags.includes(t)))
 if(a.voice&&own(a.voice).length)return a.voice
 const rows=voices.speakers.filter(s=>speaks(s,a)).map(s=>({id:s.id,n:own(s.id).length})).filter(r=>r.n)
 for(const good of [r=>r.n>=3,r=>r.n===2,()=>true]){const list=rows.filter(good);if(list.length)return a.voice=list[Math.floor(hash(a.id*7.3+1)*list.length)].id}
 return null
}
export const ROLES=voices.speakers
// The role for a talk with the player. It is kept, like the voice of voiceOf.
export function roleFor(a){
 if(speakers.has(a.voice))return a.voice
 const rows=voices.speakers.filter(s=>speaks(s,a)),list=rows.length?rows:voices.speakers.filter(s=>(s.sex==='f')===!!a.female&&s.age>=13)
 return a.voice=list[Math.floor(hash((a.id||1)*7.3+1)*list.length)].id
}
// Two people on the pavement: a sentence, its answer, and something after that.
export function exchange(a,b,{x,z,hour,when,seed}){
 const here=placesAt(x,z).filter(t=>t!=='carmeet'||hour>=20||hour<1),sky={winter:'snow',rain:'rain',cool:'fog',warm:'heat'}[when]
 const tags=here.length&&hash(seed+3)<.65?here:hash(seed+4)<.45&&sky?[sky,'weather']:hour<10?['morning','work','talk']:['football','work','weather','talk']
 const used=new Set(),out=[]
 const add=(l,who)=>{if(l){used.add(l.id);out.push(l);who.voice=l.speaker}return l}
 const say=(who,tags,seed,o)=>who.voice&&who.voice!==o?.not&&choose({who,tags,hour,when,seed,used,voice:who.voice})||choose({who,tags,hour,when,seed,used,...o})
 const first=add(say(a,tags,seed)||say(a,['weather','work','talk'],seed),a)
 if(!first)return out
 if(add(choose({who:b,hour,when,seed:seed+1,used,answer:first.id})||say(b,[...tags,'weather','talk'],seed+1,{not:first.speaker}),b))
  add(choose({who:a,tags:[...tags,'weather','talk','work','football'],hour,when,seed:seed+2,used,voice:a.voice}),a)
 return out
}
// A talk with the player. Every press of the key brings the next sentence: a greeting
// first, then the place, then the weather and whatever else is on the mind.
export function nextLine(a,{x,z,hour,when,turn}){
 const here=placesAt(x,z).filter(t=>t!=='carmeet'||hour>=20||hour<1),sky={winter:'snow',rain:'rain',cool:'fog',warm:'heat'}[when],used=a.said??=new Set()
 const order=turn===0?[hour<10?['morning']:['player'],['player']]:turn%3===1?[here,['talk'],['weather']]:turn%3===2?[[sky,'weather'],['talk'],['work','football']]:[['work','football'],['talk'],here]
 const all=[...here,'player','talk','weather','work','football',...(sky?[sky]:[]),...(hour<10?['morning']:[])]
 const voice=voiceOf(a,{tags:all,hour,when})
 if(voice)for(const tags of [...order,all]){
  if(!tags.length)continue
  const l=choose({who:a,tags:tags.filter(Boolean),hour,when,seed:a.id*3.1+turn*7.7,used,voice})
  if(l){used.add(l.id);return l}
 }
 used.clear()
 return null
}
export const lineOf=id=>byId.get(id)
