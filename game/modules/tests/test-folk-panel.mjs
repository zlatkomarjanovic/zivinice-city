// Visitor conversations must release the speaker, including interrupted replies.
import assert from 'node:assert/strict'
import * as T from 'three'
const made=[];const node=()=>{const n={children:[],style:{},hidden:false,classList:{toggle(){}},setAttribute(){},append(...a){this.children.push(...a)},replaceChildren(...a){this.children=a},querySelector(q){return (this.q||={})[q]||=node()}};made.push(n);return n}
globalThis.document={createElement:node};globalThis.localStorage=undefined
const {streetLife}=await import('./people-ui.js'),{streetActs}=await import('./street-acts.js'),{createMind}=await import('./folk-mind.js'),{random}=await import('./traffic-sim.js')
const bag=new Map(),store={getItem:k=>bag.get(k)??null,setItem:(k,v)=>bag.set(k,v)}
const DT=1/30,mind=createMind(store),keyOf=a=>'p'+a.id,said=[]
const acts=streetActs({floor:()=>0,wall:()=>false,rng:random(4),inSight:()=>false,mind:{like:a=>mind.like(keyOf(a)),times:()=>0,deed:(a,w)=>mind.deed(keyOf(a),w)}})
let ids=20;const man=(o={})=>({id:++ids,x:0,z:-1,y:0,turn:0,speed:1.3,pace:0,voice:'s3',body:{age:'adult',role:'town'},...o})
let who=null,sat=null;const p={x:0,z:0,yaw:0,onFoot:true,sleeping:false},people=[]
const crowd={hour:()=>15,weather:()=>'mild',openAir:()=>true,hold(a,s){a.withPlayer=acts.time+s},leave(a){a.withPlayer=0},say(a,t){said.push(t);return 1},person:()=>who,people,shown:people,seats:[],acts,mind,locals:{service:{state:''},take(){},free(){},seatNear:()=>null,find:()=>null}}
const root=node(),ui=streetLife({crowd,scene:new T.Scene(),root,player:()=>p,sit(s){sat=s;p.x=s.x;p.z=s.z},stand(){sat=null}})
const list=()=>root.children[0].q['.answers'].children,run=s=>{for(let i=0;i<s/DT;i++){acts.tick(DT,people);ui.tick(DT)}},labels=()=>list().map(b=>b.children[1])
const through=()=>{for(let k=0;k<40&&ui.open;k++){if(k===0)ui.key('Digit1');else if(k===1)run(5);else if(labels().length){list().at(-1).onclick();run(4)}run(1.4)}assert(!ui.open,'the talk ends')}

assert.equal(ui.shove,undefined)
assert.equal(ui.link,undefined)
for(const stop of ['away','floor','car','hidden','busy','escape']){
 who=man();people.splice(0,people.length,who)
 assert(ui.greet());assert(ui.open&&who.withPlayer>acts.time)
 assert(labels().length>=2)
 let selected
 list().forEach((b,k)=>{b.scrollIntoView=()=>{selected=k}})
 globalThis.matchMedia=()=>({matches:false})
 ui.key('ArrowRight');assert.equal(selected,1)
 ui.key('ArrowLeft');assert.equal(selected,0)
 ui.key('ArrowDown');assert.equal(selected,list().length>2?2:1)
 globalThis.matchMedia=()=>({matches:true})
 ui.key('ArrowUp');assert.equal(selected,list().length>2?1:0)
 delete globalThis.matchMedia
 ui.key('Digit1');const count=said.length
 if(stop==='away')p.x=6
 if(stop==='floor')p.y=3
 if(stop==='car')p.onFoot=false
 if(stop==='hidden')who.hidden=true
 if(stop==='busy')who.act={mode:'busy'}
 if(stop==='escape')ui.key('Escape')
 ui.tick(4)
 assert(!ui.open&&!who.withPlayer,stop);assert.equal(said.length,count,stop)
 if(stop==='busy'||stop==='hidden'){assert(!ui.greet());assert(!ui.key('KeyE'));assert.equal(ui.hint(),'')}
 Object.assign(p,{x:0,y:0,onFoot:true})
}
for(let n=0;n<14;n++){
 who=man({known:'seated',sat:true,seatHeight:.46});people.splice(0,people.length,who)
 assert(ui.key('KeyE'));run(.2)
 assert(!labels().some(l=>/slobodno|sjesti/.test(l)))
 through();assert(!sat&&!who.withPlayer);assert(who.sat)
}
assert.equal(mind.deed('p0','hit'),null)
const a=who=man(),first=[]
people.splice(0,people.length,a)
for(let n=0;n<2;n++){assert(ui.key('KeyE'));run(.2);first.push(said.at(-1));if(a.gesture==='Nod')assert(a.gestureUntil>a.gestureAt);through();run(5)}
assert.notEqual(first[0],first[1])
mind.save();assert(bag.get('zv-ljudi').length<40000)
assert.equal(createMind(store).of(keyOf(a)).met,2)
// An approaching or dodging actor in front must not mask a neighbour.
const {walkers}=await import('./crowd.js')
const street=walkers({scene:new T.Scene(),D:{roads:[]}})
const neighbour=man({known:'yard',z:-1.2})
acts.begin(neighbour,'yard')
const visitor=acts.spawn({x:0,z:-.7,seed:2})
visitor.goal={x:0,z:-.7,v:1,lookX:0,lookZ:-3}
street.shown.push(visitor.a,neighbour)
const target=()=>street.person(0,0,0,0)
assert.equal(target(),neighbour)
who=neighbour;assert(ui.greet());run(.1);assert(ui.open&&neighbour.listening)
neighbour.sayUntil=acts.time+.25;run(.1);assert(neighbour.speaking&&!neighbour.listening)
acts.release(neighbour);run(.1);assert(!ui.open)
assert.equal(target(),null,'ordinary go actions stay busy')
visitor.venue=true
assert.equal(target(),visitor.a)
who=visitor.a;assert(ui.key('KeyE'));run(.7)
assert(ui.open&&who.listening&&Math.cos(who.turn)<-.8,'clerk turns to visitor')
acts.set(visitor,'back');run(.1);assert(!ui.open&&!who.withPlayer)
const extras=[visitor.a.id]
for(let k=1;k<=7;k++)extras.push(acts.spawn({x:k,z:0,seed:k===7?1:2}).a.id)
assert.equal(new Set(extras).size,8,'changing venue seeds cannot reuse an active body')
console.log('PASS visitor panel: 6 interruptions, 14 seated talks, repeat visit, yard, venue and unique extras')
