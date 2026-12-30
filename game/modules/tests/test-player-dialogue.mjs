import assert from 'node:assert/strict'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {readFileSync} from 'node:fs'
import {player} from './player.js'
import {streetLife} from './people-ui.js'
import {resident} from './residents.js'

const bytes=readFileSync('../Assets/Street/player.glb'),loader=new GLTFLoader()
loader.register(()=>({name:'EXT_texture_webp',loadTexture(){return Promise.resolve(new T.Texture())}}))
const {scene:model,animations}=await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')
const node=()=>({children:[],style:{},classList:{toggle(){}},setAttribute(){},append(...a){this.children.push(...a)},replaceChildren(...a){this.children=a},querySelector(){return node()}})
globalThis.document={createElement:node}
const scene=new T.Scene(),actor=await player(scene,{model,animations})
const position=n=>model.getObjectByName(n).getWorldPosition(new T.Vector3())
const flat=()=>0,free=()=>false
const npc={id:1,resident:resident('bakir'),x:0,y:0,z:-1,voice:'s10'}
const crowd={hour:()=>14,weather:()=>'mild',hold(){},leave(){},say(){return 2},person:()=>npc}
const state={x:0,y:0,z:0,yaw:0,pitch:0,jump:0,third:true,onFoot:true}
const panel=streetLife({crowd,scene,root:node(),player:()=>state,aim(a,b,k){state.yaw+=(a-state.yaw)*k;state.pitch+=(b-state.pitch)*k}})
for(const hz of [24,60,144]){
 for(const side of [-1,1]){
  if(actor.rig.shoulder!==side)actor.rig.swap()
  state.shoulder=side;state.yaw=0;state.pitch=0
  const dt=1/hz,cam=new T.PerspectiveCamera(54,.8,.12,400)
  function tick(){
   panel.tick(dt)
   actor.tick(dt,cam,{...state,peer:panel.partner,reply:panel.reply},free,flat,flat)
  }
  for(let i=0;i<hz;i++)tick()
  assert(panel.key('KeyE'))
  for(let i=0;i<2*hz;i++)tick()
  assert.equal(panel.partner,npc)
  assert(Math.abs(actor.heading())<.03)
  const head=position('Head').project(cam),face=new T.Vector3(npc.x,1.58,npc.z).project(cam)
  assert((face.x-head.x)*side>.48&&Math.max(Math.abs(face.x),Math.abs(head.x))<.9,'both faces in frame')
  const wrist=position('RightHand')
  assert(panel.key('Digit1'))
  assert(panel.reply)
  for(let i=0;i<Math.round(.41*hz);i++)tick()
  const gesture=position('RightHand')
  assert(gesture.y-wrist.y>.12&&gesture.z-wrist.z<-.16,'raise hand toward partner')
  assert(panel.key('Escape'))
  for(let i=0;i<2*hz;i++)tick()
  assert.equal(panel.partner,null)
  assert.equal(panel.reply,null)
  assert(position('RightHand').y<1.04)
  actor.hide()
 }
}
console.log('PASS player dialogue, both shoulders, hand gesture and release at 24/60/144 Hz')

// A jump starts with a small bend at both knees. It must not move a
// planted foot or require a second delay in the animation controller.
const cam=new T.PerspectiveCamera()
for(let i=0;i<60;i++)actor.tick(1/60,cam,state,free,flat,flat)
const start=position('Hips'),foot=position('LeftToeBase')
actor.tick(1/60,cam,{...state,dip:.5},free,flat,flat)
assert(start.y-position('Hips').y>.04)
assert(position('LeftToeBase').distanceTo(foot)<.015)
console.log('PASS jump preparation with grounded feet')
