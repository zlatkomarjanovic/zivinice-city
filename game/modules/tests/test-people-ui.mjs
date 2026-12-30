// The panel: opens with E, answers with the keys, and never seizes a chair or opens the cafe service.
import assert from 'node:assert/strict'
import * as T from 'three'
const node=()=>({children:[],style:{},classList:{toggle(){}},setAttribute(){},append(...a){this.children.push(...a)},replaceChildren(...a){this.children=a},querySelector(){return node()}})
globalThis.document={createElement:node}
globalThis.localStorage=undefined
const {streetLife}=await import('./people-ui.js'),{resident}=await import('./residents.js')
const bakir={id:1,resident:resident('bakir'),x:0,z:-1,voice:'s10'},waiter={id:2,service:true,x:1,z:0},said=[]
const p={x:0,z:0,yaw:0,onFoot:true};let state='',who=bakir,sat=null
const service={get state(){return state},waiter,call(){state='come'},order(k){state='fetch';this.what=k},leave(){state=''}}
const chair={x:3,y:0,z:0,angle:0,h:.45,table:[3,0,-.75]}
const crowd={hour:()=>15,weather:()=>'mild',hold(){},leave(){},say(a,t){said.push(t);return 2},person:()=>who,locals:{service,take(){},free(){},seatNear:()=>who?null:chair}}
const scene=new T.Scene(),ui=streetLife({crowd,scene,root:node(),player:()=>p,sit(s){sat=s;p.x=s.x},stand(){sat=null}})
assert(ui.key('KeyE'));assert(ui.open);assert(!ui.key('KeyW'))
bakir.sayUntil=50;bakir.speaking=true
let first=said.length;assert(ui.key('Digit1'));assert.equal(said.length,first,'the player speaks first');assert(scene.userData.peopleTalk.id.startsWith('r-igrac'))
assert.ok(bakir.listening&&!bakir.speaking&&!bakir.sayUntil,'an interrupted speaker listens to the reply')
for(let k=0;k<30;k++)ui.tick(.1);assert.equal(said.length,first+1)
for(let k=0;k<6;k++){assert(ui.key('Digit1'));ui.tick(.5)}
assert(said.length>=4);assert(ui.key('Escape'));assert(!ui.open);assert(!ui.key('Digit3'),'digits travel again')
who=null;assert.equal(ui.hint(),'');assert(!ui.key('KeyE'));assert.equal(sat,null)
assert.equal(scene.children.length,0,'no player drinks added to the scene')
for(const key of ['shove','sitDown','evict','getUp'])assert(!(key in ui),key)
state='ask';ui.tick(.1);assert(!ui.open)
state='served';ui.tick(.1);assert(!ui.open);assert.equal(sat,null)
who=bakir;assert.match(ui.hint(),/Razgovaraj/)
p.onFoot=false;assert(!ui.key('KeyE'));assert.equal(ui.hint(),'');p.onFoot=true
who=null;assert(!ui.greet());who=bakir;assert(ui.greet()&&ui.open,'a click on a person starts the talk');assert(!ui.greet());ui.key('Escape')
console.log('PASS people-ui: '+said.length+' sentences')
process.exit(0)
