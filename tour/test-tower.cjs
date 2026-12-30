const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm')
const gun=require('node:zlib').gunzipSync
module.exports=function checkKonjuh(src,core){
 const T=require(src+'/../../node_modules/three')
 const dem=JSON.parse(gun(Buffer.from(core.landscape,'base64'))).far
 const skyline=require('./ridge.js')
 const p=skyline(dem,-411,38,-453)
 assert.equal(p.length,1536*6)
 for(let i=0;i<3;i++){
  const v=j=>p[j*2+i*3072]*256+p[j*2+i*3072+1]
  assert(Math.abs(v(0)-v(1535))<160)
  assert(v(12)>15000)
 }
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(46,1,.12,22500)
 camera.position.set(0,31,30)
 const root=vm.runInNewContext(fs.readFileSync('birds.js','utf8')+'\n'+fs.readFileSync('kugla.js','utf8').replace('export function','function')+'\nkugla(T,scene,new T.Vector3(),true)',{T,scene,innerHeight:960})
 const birds=root.children.at(-1)
 let rest=false,fly=false
 for(let i=0;i<381;i++){
  root.userData.motion(i/20,camera,.65)
  const data=birds.instanceMatrix.array
  assert(data.every(Number.isFinite))
  assert(birds.count<=data.length/16)
  if(data[13]<36.7)rest=true
  if(data[13]>38.5)fly=true
 }
 assert(rest&&fly)
 const tuner=require('./tuning.cjs'),errors=[]
 const source=tuner('homes-dress.js',fs.readFileSync(src+'/homes-dress.js','utf8'))
 const dress=vm.runInNewContext(source.replace('export function','function')+'\ndressHomes',{console:{error:(...a)=>errors.push(a.join(' '))},URLSearchParams})
 const D=require(src+'/../Assets/Street/world.json')
 const bin=fs.readFileSync(src+'/../Assets/Street/mesh.bin')
 let cursor=0,outer=0
 for(const [key,count,type] of D.parts){
  if(key==='forest'&&!type){
   const X=bin.readInt32LE(cursor),Z=bin.readInt32LE(cursor+8)
   assert(Math.abs(X)>=4200000||Math.abs(Z)>=3240000)
   outer++
  }
  cursor+=count*16
 }
 assert(outer>0&&cursor===bin.length)
 const homes=core.fences.find(a=>a.houses).houses
 const data=JSON.parse(gun(Buffer.from(core.homes,'base64')))
 const kit={has:()=>true,meshes:()=>[]}
 const mock={T,D,scene,ground:()=>6.52,kit,pbr:{get:()=>new T.MeshStandardMaterial()},chunks:[],mats:{}}
 const yards=dress(mock,homes,data)
 for(let i=0;i<40;i++)yards.tick(-411,-453,32)
 assert.equal(errors.length,0,errors.slice(0,3).join('\n'))
 for(let i=0;i<7;i++)assert(yards.has(D.blocks.findIndex(a=>a[1]===944706658+i)))
 assert(yards.has(D.blocks.findIndex(a=>a[1]===944706703)))
 const cast=scene.userData.konjuhLocals(-411,-453,32,1)
 assert(cast.length>0&&cast.every(a=>Number.isFinite(a.turn+a.x+a.z+a.y)))
 const dogs=scene.children.find(a=>a.name==='Psi u avlijama')
 assert(dogs.visible&&dogs.count<=dogs.instanceMatrix.count)
 console.log('PASS: ridge seam, flight and landing, seven homes, flat-ground yard simulation with',cast.length,'residents and',dogs.count/20,'dogs')
}
