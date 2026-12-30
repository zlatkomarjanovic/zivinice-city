// The doors that open by themselves, and that no cook can glue them shut again.
//   node test-doors.mjs
// On 25 December 2026 the leaves of the mosque and of the church stood still: the walk of the
// cook had never come near them, so it took them for walls and the town hid the moving ones.
import * as T from 'three'
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {doorBell,swing,movingDoor} from './doors.js'
import {createReplacer,identity} from './engine/identity.js'
{
 const scene=new T.Scene(),bell=doorBell(scene,1,2,3),heard=[];let n=0
 const at=a=>{bell(a);const e=scene.userData.doorEvent;if(e&&e.n!==n){n=e.n;heard.push(e.open)}}
 for(const a of [0,.01,.05,.4,1,1,.9,.5,.3,.2,.1,.3,.34,.6,.2,0,0,.05])at(a)
 assert.deepEqual(heard,[true,false,true,false,true],'once per opening and closing');assert.deepEqual([scene.userData.doorEvent.x,scene.userData.doorEvent.y,scene.userData.doorEvent.z],[1,2,3])
 let v=0,t=0,most=0;while(v<1&&t<5){const o=v;v=swing(v,1,1/60);most=Math.max(most,(v-o)*60);t+=1/60;assert(v>=o)}
 assert(t>.4&&t<1.6&&most<=2.61,'about a second, never a jump: '+t.toFixed(2)+' s')
 console.log('PASS bell and swing, open after',t.toFixed(2),'s')
}
{
 // Whoever moves a door marks it. The town keeps marked things even when the list of the cook names them.
 for(const [f,n] of [['portico.js',1],['church.js',1],['mosque-wing.js',1]])assert.equal(readFileSync(f,'utf8').split('movingDoor(').length-1,n,f+' marks its leaves')
 assert(/userData\.live/.test(readFileSync('engine/town.js','utf8'))&&/userData\.live/.test(readFileSync('engine/cook/export.js','utf8')),'the town and the cook ask for the mark')
 const scene=new T.Scene(),make=()=>{const g=new T.Group();g.name='Kapija';g.add(new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial()));return g},still=make(),door=movingDoor(make());door.position.x=3;scene.add(still,door);scene.updateMatrixWorld(true)
 const live=o=>{for(let p=o;p;p=p.parent)if(p.userData.live)return true;return false}
 createReplacer([still,door].map(g=>identity(g.children[0]))).take(scene,{keep:live})
 assert.equal(still.children[0].layers.mask,0);assert.notEqual(door.children[0].layers.mask,0)
 console.log('PASS marked leaves stay')
}
{
 // The portal itself: shut from afar, open at the door, back again, with its events.
 const canvas=()=>({width:1,height:1,style:{},getContext:()=>new Proxy({},{get:(o,k)=>k==='createImageData'||k==='getImageData'?(w,h)=>({data:new Uint8ClampedArray(4*w*h||4)}):k==='measureText'?()=>({width:1}):()=>({addColorStop(){}}),set:()=>true})})
 globalThis.document??={createElement:canvas}
 const {portico}=await import('./portico.js'),scene=new T.Scene(),root=portico({T,scene,D:{blocks:[]}},7.856,3.89),leaves=root.children.filter(o=>o.name==='Kapija')
 assert.equal(leaves.length,2);let heard=0;const step=(v,alt=1.7)=>{for(let i=0;i<120;i++)root.userData.gates(0,v,1/60,alt)}
 step(-30);assert(leaves.every(l=>l.rotation.y===0));step(-15);assert(leaves.every(l=>Math.abs(l.rotation.y)>1.3));assert.equal(Math.sign(leaves[0].rotation.y),-Math.sign(leaves[1].rotation.y))
 const e=scene.userData.doorEvent;assert(e.open&&Math.hypot(e.x-103.1,e.z+311.5)<1.5,'the sound is at the door '+[e.x,e.z]);heard=e.n
 step(-30);assert(leaves.every(l=>l.rotation.y===0));assert.equal(scene.userData.doorEvent.open,false);assert.equal(scene.userData.doorEvent.n,heard+1)
 step(-15,60);assert(leaves.every(l=>l.rotation.y===0),'nobody opens it from 60 m above')
 console.log('PASS portal')
}
{
 // The finished tiles: no closed leaf is left in the doorways.
 const dir='../Assets/Cooked/city/';if(existsSync(dir+'city.json')){
  const edits=(await import('./engine/edits.js')).default,cook=JSON.parse(readFileSync(dir+'city.json')).source.hash
  const names=JSON.parse(readFileSync(dir+'replaced.json')).list.length
  if(cook===edits.cook){const n=edits.tris.length;assert(n>100,'boxes of the leaves');console.log('PASS this cook has the leaves, engine/edits.js takes them out')}
  else assert(names)
 }
}
