// The computed cloth and furniture: closed numbers, normals that agree with the corners, the size
// of the old kit files and the round tyres of the truck.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {bag,awning,canopy,block,tube,geometry} from './cloth.js'
import {refineKit,roundTyres,shapes} from './kit-shapes.js'
import {fleetGeometry} from './fleet.js'
import {goods} from './cloth-goods.js'
// Every triangle looks the way the normals of its corners do.
function sound(b,name,limit){
 const n=b.p.length/3;assert(n&&b.n.length===n*3&&b.c.length===n*3&&b.t.length===n*2,name)
 for(const l of [b.p,b.n,b.t,b.c])assert(l.every(Number.isFinite),name+' has a hole in its numbers')
 let wrong=0
 for(let i=0;i<b.i.length;i+=3){
  const q=[0,1,2].map(k=>new T.Vector3().fromArray(b.p,b.i[i+k]*3)),m=[0,1,2].map(k=>new T.Vector3().fromArray(b.n,b.i[i+k]*3)),c=q[1].clone().sub(q[0]).cross(q[2].clone().sub(q[0]))
  if(c.length()<1e-10)continue
  if(c.normalize().dot(m[0].add(m[1]).add(m[2]).normalize())<.05)wrong++
 }
 for(let i=0;i<n;i++)assert(Math.abs(Math.hypot(b.n[3*i],b.n[3*i+1],b.n[3*i+2])-1)<1e-3,name+' normal')
 assert(wrong/(b.i.length/3)<.012,name+' turned triangles '+wrong+' of '+b.i.length/3)
 if(limit)assert(b.i.length/3<limit,name+' has '+b.i.length/3)
 return b.i.length/3
}
const say={}
for(const [k,P] of [['right',(u,d,h)=>[u,h,d]],['left',(u,d,h)=>[u,h,-d]]]){const b=bag();awning(b,P,{w:2.7});say['awning '+k]=sound(b,'awning '+k,3600);geometry(T,b)}
{const b=bag();canopy(b,{square:false,R:1.55,low:2.34,high:2.98});say['round parasol']=sound(b,'round parasol',5200)}
{const b=bag();block(b,0,0,0,1,.4,.2);assert.equal(sound(b,'block'),44);const c=bag();tube(c,[[0,0,0],[0,1,0],[1,1,0]],.05,0,{smooth:4});sound(c,'tube')}
for(const [name,make] of Object.entries(shapes))for(let l=0;l<3;l++)for(const [key,b] of Object.entries(make(l))){const k=name+' '+l;say[k]=(say[k]||0)+sound(b,k+' '+key)}
for(const [name,make] of Object.entries(goods))say[name]=sound(make(),name)
// The kit with the real files.
globalThis.self=globalThis
const load=async n=>{const raw=readFileSync('../Assets/Kit/'+n+'.glb');return (await new GLTFLoader().parseAsync(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength),'')).scene}
const models=new Map(),size=new Map()
for(const n of [...Object.keys(shapes),'cafe_planter_trough']){
 const scene=await load(n);scene.traverse(o=>{if(o.isMesh)o.userData.finish=o.material.name});scene.updateMatrixWorld(true)
 const levels=[0,1,2].map(i=>scene.children.find(c=>c.name==='LOD'+i)).filter(Boolean),m={scene,levels:levels.length?levels:[scene]}
 models.set(n,m);size.set(n,new T.Box3().setFromObject(m.levels[0]))
}
assert.equal(refineKit(T,models).length,models.size)
for(const [n,m] of models){
 assert.equal(m.levels.length,3);let last=Infinity
 for(const [i,l] of m.levels.entries()){
  const box=new T.Box3().setFromObject(l),old=size.get(n);let tri=0;l.traverse(o=>{if(o.isMesh)tri+=o.geometry.index.count/3})
  assert(tri<last,n+' level '+i+' '+tri);last=tri
  if(n!=='cafe_planter_trough')for(const k of ['x','y','z'])for(const e of ['min','max'])assert(Math.abs(box[e][k]-old[e][k])<.075,`${n} level ${i} ${e}.${k} ${box[e][k].toFixed(3)} was ${old[e][k].toFixed(3)}`)
  say['kit '+n+' '+i]=tri
 }
}
const parts=new Map();(await load('car_fleet')).traverse(o=>{if(o.isMesh)parts.set(o.name,o)})
for(const [name,o] of parts)if(/_0$/.test(name)){
 const g=fleetGeometry(o),glass=o.userData.glass??g.index.count;g.addGroup(0,glass,0);g.addGroup(glass,g.index.count-glass,1);g.computeBoundingBox()
 const r=roundTyres(T,g);if(r===g)continue
 r.computeBoundingBox();for(const e of ['min','max'])assert(r.boundingBox[e].distanceTo(g.boundingBox[e])<.012,name+' tyre leaves the car')
 assert.equal(r.groups[1].count,g.groups[1].count);assert(r.index.array.every(i=>i<r.attributes.position.count));say['tyres '+name]=(r.index.count-g.index.count)/3
}
assert(say['tyres truck_0']>0,'the truck keeps its old tyres')
for(const f of ['cloth.js','kit-shapes.js','cloth-goods.js'])assert(!readFileSync(f,'utf8').includes(String.fromCharCode(0x2014)),f)
console.log('PASS cloth',say)
