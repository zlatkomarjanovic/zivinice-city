// gate.js: what is not linked stays out of the frame, and new geometry goes to the card in
// portions, nearest first, until everything is there.
import assert from 'node:assert/strict'
import * as T from 'three'
import {installGate,weight,programGate,linkProbe} from './gate.js'
{
 let lost=false,calls=0,ok=false
 const stalled={program:{},isReady:()=>false}
 const probe=linkProbe({LINK_STATUS:2,isContextLost:()=>lost,
  getProgramParameter(p,k){assert.equal(p,stalled.program);assert.equal(k,2);calls++;return ok}})
 assert.equal(probe(stalled,0),false)
 assert.equal(probe(stalled,9999),false)
 lost=true
 assert.equal(probe(stalled,10000),false)
 assert.equal(calls,0)
 lost=false
 assert.equal(probe(stalled,10001),false)
 ok=true
 assert.equal(probe(stalled,10100),false)
 assert.equal(probe(stalled,20001),true)
 assert.equal(probe(stalled,21000),true)
 assert.equal(calls,2)
}
{
 let reads=0
 const p={program:{},isReady:()=>false}
 const cold=linkProbe({getProgramParameter(){reads++;return true}},30000)
 assert.equal(cold(p,0),false)
 assert.equal(cold(p,15999),false)
 assert.equal(reads,0)
 assert.equal(cold(p,30000),true)
 assert.equal(reads,1)
}
const props=new WeakMap(),properties={get(o){if(!props.has(o))props.set(o,{});return props.get(o)}}
const scene=new T.Scene(),cam=new T.PerspectiveCamera(),drawn=[]
const list={opaque:[],transmissive:[],transparent:[],finish(){}}
let items=[]
const renderer={properties,renderLists:{get:()=>list},domElement:{addEventListener(){},removeEventListener(){}},getRenderTarget:()=>null,setRenderTarget(){},getActiveCubeFace:()=>0,getActiveMipmapLevel:()=>0,
 render(){list.opaque=items.slice();list.finish();drawn.push(list.opaque.map(i=>i.object.name))},
 compile(o){o.traverse(q=>{const p=properties.get(q.material);if(p.currentProgram)return;p.currentProgram={ok:!!q.material.isMeshDepthMaterial,isReady(){return this.ok},getUniforms(){},getAttributes(){}};p.__version=q.material.version})}}
const thing=(name,n,z,linked=true,morphs=0)=>{
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3))
 if(morphs)g.morphAttributes.position=Array.from({length:morphs},()=>g.attributes.position)
 const m=new T.MeshBasicMaterial(),o=new T.Mesh(g,m);o.name=name;o.castShadow=true
 if(linked)properties.get(m).currentProgram={isReady:()=>true,getUniforms(){},getAttributes(){}}
 return {object:o,geometry:g,material:m,z}
}
assert.equal(weight(thing('face',100,0,true,2).geometry),900)
items=[thing('a',600,1),thing('b',600,2),thing('face',1000,3,true,2),thing('c',10,4),thing('late',10,5,false)]
const gate=installGate(renderer,{scene,load:1000})
renderer.render(scene,cam)
assert.deepEqual(drawn.at(-1),['a','c'],'as much as fits, small ones still go');assert.equal(gate.stats.later,2);assert.equal(gate.stats.skipped,3)
assert.ok(items.every(i=>i.object.castShadow),'the shadows are switched on again after the frame')
renderer.render(scene,cam);assert.deepEqual(drawn.at(-1),['a','b','c'])
renderer.render(scene,cam);assert.deepEqual(drawn.at(-1),['a','b','face','c'],'a heavy one gets a frame of its own')
assert.equal(gate.stats.skipped,1,'only the program is missing')
await new Promise(r=>setTimeout(r,20));properties.get(items[4].material).currentProgram.ok=true;await gate.settle()
renderer.render(scene,cam);assert.deepEqual(drawn.at(-1),['a','b','face','c','late']);assert.equal(gate.stats.skipped,0)
gate.enabled=false;items.push(thing('photo',9e6,1));renderer.render(scene,cam);assert.ok(drawn.at(-1).includes('photo'),'a photo is complete at once')
gate.release()

// One glass on instanced and on single windows, drawn in two passes: three takes the program that
// fits the object. None may be drawn before its own is linked, and nobody disappears again.
{
 const glass=new T.MeshStandardMaterial({transparent:true,side:T.DoubleSide}),g=new T.BoxGeometry(),many=new T.InstancedMesh(g,glass,2),one=new T.Mesh(g,glass),programs=new Map(),late=[]
 many.name='many';one.name='one'
 const get=(o,ok)=>{const kind=o.isInstancedMesh?'many':'one';if(!programs.has(kind)){const q={ok,isReady(){return this.ok},getUniforms(){},getAttributes(){}};programs.set(kind,q);if(!ok)late.push(q)}
  const p=properties.get(glass);Object.assign(p,{instancing:!!o.isInstancedMesh,instancingColor:false,skinning:false,batching:false,currentProgram:programs.get(kind),programs,__version:glass.version});return programs.get(kind)}
 const seen=[],r2={...renderer,render(){list.opaque=[];list.transparent=[many,one].map((object,z)=>({object,geometry:g,material:glass,z}));list.finish()
   const names=[];for(const {object} of list.transparent){assert.ok(get(object,false).ok,object.name+' is drawn before its program is linked');glass.needsUpdate=true;glass.needsUpdate=true;names.push(object.name)};seen.push(names.join())},
  compile(o){o.traverse(q=>{if(q.material===glass)get(q,false);else{const p=properties.get(q.material);p.currentProgram??={isReady:()=>true,getUniforms(){},getAttributes(){}}}})}}
 get(many,true)
 const gate=installGate(r2,{scene});r2.render(scene,cam);assert.equal(seen.at(-1),'many')
 for(let k=0;k<4;k++){await new Promise(r=>setTimeout(r,12));r2.render(scene,cam);assert.equal(seen.at(-1),'many')}
 for(const q of late)q.ok=true
 for(let k=0;k<12;k++){await new Promise(r=>setTimeout(r,12));r2.render(scene,cam)}
 assert.deepEqual(seen.slice(-8),Array(8).fill('many,one'),seen.join(' | '));gate.release()
}
// The lens draws off screen. A program made for the screen (sRGB) does not fit there: three linked
// another one inside the frame and the streamed town stood still for 44 s.
{
 const off=new T.WebGLRenderTarget(1,1),m=new T.MeshBasicMaterial(),g=new T.BoxGeometry(),tile=new T.Mesh(g,m),seen=[];let bound=off
 const make=ok=>({ok,isReady(){return this.ok},getUniforms(){},getAttributes(){}}),fits=make(false)
 const r3={...renderer,outputColorSpace:T.SRGBColorSpace,getRenderTarget:()=>bound,setRenderTarget(t){bound=t},
  render(){list.opaque=[{object:tile,geometry:g,material:m,z:1}];list.transparent=[];list.finish();seen.push(list.opaque.length)},
  compile(o){o.traverse(q=>{const p=properties.get(q.material);if(q.material===m){if(bound){p.currentProgram=fits;p.outputColorSpace=T.LinearSRGBColorSpace}p.__version=m.version}else p.currentProgram??={isReady:()=>true,getUniforms(){},getAttributes(){}}})}}
 Object.assign(properties.get(m),{currentProgram:make(true),outputColorSpace:T.SRGBColorSpace})
 const gate=installGate(r3,{scene});r3.render(scene,cam);assert.equal(seen.at(-1),0,'a program for the screen is drawn off screen')
 fits.ok=true;for(let k=0;k<8;k++){await new Promise(r=>setTimeout(r,12));bound=off;r3.render(scene,cam)}
 assert.equal(seen.at(-1),1,'the fitting program is linked and the tile appears');gate.release()
}
{
 const link=programGate(renderer),read=[],attr=[]
 const programs=Array.from({length:21},(_,n)=>({isReady:()=>n%3!==1||live,getUniforms:()=>read.push(n),getAttributes:()=>attr.push(n)}))
 let live=false
 setTimeout(()=>{live=true},8)
 assert.equal(await link.settle([null,...programs,...programs],1000),true)
 assert.deepEqual(attr,read)
 assert.deepEqual(read.sort((a,b)=>a-b),programs.map((_,i)=>i))
 assert.equal(await link.settle([{isReady:()=>false}],8),false)
 link.dispose()
}
{
 const fresh=thing('new',100,1,false)
 let reads=0,clears=0,allow=false,marker=null
 const view={opaque:[],transmissive:[],transparent:[],finish(){}}
 const r={...renderer,renderLists:{get:()=>view},
  getContext:()=>({TIMEOUT_EXPIRED:1,fenceSync:()=>marker={},flush(){},deleteSync(){clears++},
   clientWaitSync:()=>allow?2:1}),
  render(){view.opaque=[fresh];view.finish()},
  compile(o){o.traverse(q=>properties.get(q.material).currentProgram??={isReady:()=>true,getUniforms(){reads++},getAttributes(){}})}
 }
 const g=installGate(r,{scene,shadows:false});g.playing=true
 r.render(scene,cam);await new Promise(r=>setTimeout(r,24))
 assert.ok(marker);assert.equal(reads,0);r.render(scene,cam);assert.equal(view.opaque.length,0)
 allow=true;await g.settle();r.render(scene,cam)
 assert.equal(view.opaque.length,1);assert.equal(reads,1);assert.equal(clears,1);g.release()
}
console.log('gate ok');process.exit(0)

{
 // With no KHR extension isReady is immediately true. Never let the
 // first draw trigger a synchronous driver query before the fence.
 const log=[],isolated={opaque:[],transmissive:[],transparent:[],finish(){}}
 const gl={getExtension:()=>null,TIMEOUT_EXPIRED:1,fenceSync(){log.push('mark');return {}},flush(){},
  clientWaitSync(){log.push('poll');return log.length===2?1:2},deleteSync(){log.push('done')}}
 const obj=thing('serial',20,0,false)
 const r={...renderer,getContext:()=>gl,renderLists:{get:()=>isolated},
  render(){isolated.opaque=[obj];isolated.finish()},
  compile(root){root.traverse(o=>{properties.get(o.material).currentProgram={isReady:()=>true,getUniforms(){log.push('uniform')},getAttributes(){log.push('attribute')}}})}}
 const g=installGate(r,{scene,shadows:false});r.render(scene,cam)
 assert.equal(isolated.opaque.length,0)
 assert(g.draining)
 await g.settle()
 assert(!g.draining)
 assert.deepEqual(log,['mark','poll','poll','done','uniform','attribute'])
 const warm=programGate(r)
 log.length=0
 assert(await warm.settle([properties.get(obj.material).currentProgram]))
 assert.deepEqual(log,['mark','poll','done','uniform','attribute'])
 warm.dispose()
 r.render(scene,cam);assert.equal(isolated.opaque.length,1);g.release()
}
