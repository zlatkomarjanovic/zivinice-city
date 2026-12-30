import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createMap,buildTown,inRadar,lens,palette} from './hud-map.js'
import {connections} from './mobility.js'
import {ShapeUtils,Vector2} from 'three'

const world=JSON.parse(readFileSync('../Assets/Street/world.json','utf8'))
const network=JSON.parse(readFileSync('../Assets/Street/network.json','utf8'))
const options={lanes:connections(world,network),blocks:world.blocks,triangulate:p=>ShapeUtils.triangulateShape(p.map(([x,z])=>new Vector2(x,z)),[])}
const g=buildTown(options)
let r
do r=g.next();while(!r.done)
const {data,index}=r.value,f=new Float32Array(data)
let old=0,now=0,rejected=0
for(const [x,z] of [[0,-270],[-94,-315],[122,-803],[227,387]])for(const range of [150,290,860])for(let turn=0;turn<8;turn++){
 const a=Math.sin(turn*.785),b=Math.cos(turn*.785),M=lens(range),R=range*2.7
 for(const layer of index)for(const [cell,q] of layer){
  const i=cell%34,j=Math.floor(cell/34)
  if(i<Math.floor((x-R+4250)/250)||i>Math.floor((x+R+4250)/250)||
   j<Math.floor((z-R+3250)/250)||j>Math.floor((z+R+3250)/250))continue
  old+=q[1]
  if(inRadar(q,M,[x,z,a,b])){now+=q[1];continue}
  // Independently project every vertex in a rejected cell. Require a common
  // separating plane so even a triangle spanning the entire screen is kept.
  let mask=15
  for(let n=q[0]*4,end=n+q[1]*4;n<end;n+=4){
   const u=f[n]-x,v=f[n+2]-z,h=f[n+1]*1.45,t=u*a-v*b
   const X=M[0]*(u*b+v*a),Y=M[5]*h+M[9]*t+M[13],W=M[7]*h+M[11]*t+M[15]
   mask&=(X<-W?1:0)|(X>W?2:0)|(Y<-W?4:0)|(Y>W?8:0)
  }
  assert(mask,'visible triangle at '+cell);rejected++
 }
}
assert(now>0&&now<old)
console.log('96 views:',old,'vertices before,',now,'after,',rejected,'cells outside the picture')
// The transparent canvas must keep moving when the town behind it is stationary.
let clears=0,overlays=0
const stub=new Proxy({getShaderParameter:()=>true,getProgramParameter:()=>true,createBuffer:()=>({}),
 clear:()=>clears++,clearRect:()=>overlays++,createProgram:()=>({})},{get:(o,k)=>o[k]??(()=>{})})
const doc={createElement:()=>({addEventListener(){},getContext:()=>stub})}
const map=createMap({...options,lanes:[],blocks:[[[[0,0],[30,0],[30,30],[0,30]],1]],doc})
map.resize(300)
while(!map.build()){}
const state={x:5,z:22,view:0,colours:palette()}
map.draw(state);map.draw({...state,heading:.8,marks:[{kind:'pin',x:8,z:30}]})
assert.equal(clears,1);assert.equal(overlays,2)
map.resize(360);map.draw(state)
state.colours=palette({night:1});map.draw(state);map.draw(state)
state.x++;map.draw(state)
map.setWay({points:[{x:0,z:0,s:0},{x:0,z:22,s:22}]});map.draw(state)
map.draw({...state,s:5});map.setWay(null);map.draw(state)
assert.equal(clears,7)
console.log('PASS replay, overlays, size, palette, travel and route invalidation')
