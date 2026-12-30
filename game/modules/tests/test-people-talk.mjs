// What people say: every sentence comes from voices.json with its id, fits the hour,
// the weather and the speaker, answers follow questions, and a talk with the player
// goes on with new sentences. Also the key press in the crowd itself.
import assert from 'node:assert/strict'
import * as T from 'three'
import {readFileSync} from 'node:fs'
import {lines,choose,exchange,nextLine,suits,within,placesAt,PLACES} from './people-talk.js'
import {rigs,load,settle} from './people/files.mjs'
const voices=JSON.parse(readFileSync('../Assets/Sound/voices.json')),ids=new Set(voices.lines.map(l=>l.id)),sky={winter:'winter',rain:'rain',cool:'fog',warm:'sunny',mild:'sunny'}
const kinds=[{female:true},{female:false},{female:true,elder:true},{female:false,elder:true},{child:true,female:true},{child:true,female:false}]
let said=0,quiet=0,shrugs=0
const heard=new Set()
const check=(l,who,hour,when)=>{said++;assert(ids.has(l.id));assert(within(hour,l.hour),l.id+' at '+hour);assert(!l.weather.length||l.weather.includes(sky[when]),l.id+' in '+when);assert(suits(l,who),l.id+' does not fit the person');heard.add(l.id)}
for(const [name,x,z] of [...PLACES,['street',-200,-100]])for(const when of Object.keys(sky))for(const hour of [6,9,12.5,17,21,23])for(const [k,who] of kinds.entries()){
 const a={id:k*17+hour|0,...who},mine=[]
 for(let turn=0;turn<4;turn++){const l=nextLine(a,{x,z,hour,when,turn});if(l){check(l,who,hour,when);assert(!mine.includes(l.id));mine.push(l.id);assert.equal(l.speaker,a.voice,'one person, one voice')}else{mine.length=0;shrugs++}}
 if(!mine.length&&!shrugs)quiet++
 const other=kinds[(k+1)%4],pair=exchange({...who},{...other},{x,z,hour,when,seed:k+hour})
 for(const [i,l] of pair.entries()){assert(within(hour,l.hour));assert(suits(l,i%2?other:who));heard.add(l.id)}
 if(pair[1])assert.notEqual(pair[0].speaker,pair[1].speaker,'two people, two voices')
 if(pair[2])assert.equal(pair[0].speaker,pair[2].speaker)
 if(pair[1]?.to)assert.equal(pair[1].to,pair[0].id)
}
assert.equal(quiet,0,'somebody has nothing to say')
assert(placesAt(-575,-905).includes('bingo'))
// The crowd: one passer-by, the player steps up and presses E three times.
const {walkers}=await import('./crowd.js'),{streetPeople}=await import('./street-people.js')
const {hypot,max,min}=Math
const path=(pts,w)=>{
 let total=0;const seg=[]
 for(let i=1;i<pts.length;i++){const [x,z]=pts[i-1],[a,b]=pts[i],len=hypot(a-x,b-z);if(len<.05)continue;seg.push({x,z,dx:(a-x)/len,dz:(b-z)/len,len,start:total});total+=len}
 return {total,w,seg,sample(u,s=0,out=[0,0,0]){u=max(0,min(total,u));const e=seg.find(e=>e.start+e.len>=u)||seg.at(-1);out[0]=e.x+(u-e.start)*e.dx-s*e.dz;out[1]=e.z+(u-e.start)*e.dz+s*e.dx;out[2]=Math.atan2(e.dx,-e.dz);return out}}
}
const scene=new T.Scene(),cam=new T.PerspectiveCamera(),D={roads:[],market:{night:()=>0,ambientPaths:[],vendors:[],stalls:[]}}
scene.userData.clockMinutes=13*60
const crowd=walkers({inSight:null,scene,D,neighbours:streetPeople(scene,null,rigs(),null,7,{load}),cam,ground:()=>0,footHeight:()=>0,walkable:()=>true,schools:[],blocked:()=>false,pole:()=>false,lane:()=>false,span:null,nearCar:()=>false,path,offence(){},car:{x:9e3,z:9e3,speed:0},liftGetter:()=>0,road:()=>0,traffic:[],crossers:[]})
const step=async(n,x=0,z=0)=>{for(let k=0;k<n;k++){cam.position.set(x,1.7,z);crowd.tick(1/60,x,z,0,false,false,0);if(k%10===0)await settle()}}
await step(3)
const a=scene.userData.crowd.place({known:'vendor',phase:0,pace:0,speed:0,headAngle:0,r:{total:1,sample:()=>[0,-1.8,Math.PI/2]}})
// By its number a person stays at home at some hours. This one is out all day.
for(const h=i=>{const v=Math.sin(i*43.773+861)*19518.453;return v-Math.floor(v)};h(a.id+23)<.97;)a.id++
assert(!crowd.talk(0,40,0),'nobody there, no answer')
await step(30)
assert(crowd.person(0,0,0,a.y)===a,'the vendor in front');assert(crowd.person(0,0,0,a.y-4)===null,'not through a ceiling');crowd.person(0,0,0,a.y);await step(2)
assert.equal(crowd.conversation(0,0),'E  ·  Popričaj')
const previousAge=a.child
a.child=true
assert.equal(crowd.conversation(0,0),'E  ·  Popričaj')
a.child=previousAge
const spoken=[]
// New sentences in one voice, until a shrug says that this was all.
for(let k=0;k<8;k++){
 assert(crowd.talk(0,0,0));const t=scene.userData.peopleTalk
 if(t.n!==k+1){assert.equal(a.gesture,'Shrug');break}
 assert.equal(t.speaker,a.voice);assert(t.player&&t.seconds>=1)
 assert(ids.has(t.id)&&t.actor===a&&t.n===k+1);assert.equal(crowd.conversation(0,0),t.text);spoken.push(t.text)
 await step(20);assert(a.speaking,'speaks')
}
assert(spoken.length>=2&&new Set(spoken).size===spoken.length)
assert(Math.abs(Math.cos(a.turn-Math.PI)-1)<.05,'faces the player '+a.turn)
crowd.honk(4,-4);assert(a.startled>0)
console.log('PASS talk: '+said+' answers to the player, '+'all in a voice of the same sex and age, '+heard.size+' of '+lines.length+' sentences used, '+shrugs+' shrugs. '+spoken.join(' | '))
