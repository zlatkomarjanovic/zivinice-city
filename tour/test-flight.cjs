const assert=require('node:assert/strict'),fs=require('fs'),vm=require('node:vm')
const {gunzipSync:inflate}=require('node:zlib')
const tune=require('./tuning.cjs')
module.exports=function flightTests(src,files,core){
 const T=require(src+'/../../node_modules/three')
 const text=file=>fs.readFileSync(src+'/'+file,'utf8')
 const D=JSON.parse(inflate(Buffer.from(core.data,'base64')))
 const scene=new T.Scene()
 const source=tune('konjuh.js',text('konjuh.js')).replaceAll('export function','function')
 const {build,halls,fit}=vm.runInNewContext(source+'\n;({build:konjuhSite,halls,fit})')
 const tex=new T.Texture()
 // All eight centroids fall outside both the highway and river cuts.
 const ground=(x,z)=>{
  const u=x/20+210,v=z/20+210,i=u|0,j=v|0,a=u-i,b=v-j
  const row=k=>D.grid[k][i]*(1-a)+D.grid[k][i+1]*a
  return row(j)*(1-b)+row(j+1)*b
 }
 const city={D,T,scene,ground,pbr:{maps:()=>({col:tex,nor:tex,arm:tex})},mats:{},chunks:[]}
 const area=build(city)
 area.tick(-411,-453,33)
 const roofs=scene.children.filter(o=>o.name.startsWith('Konjuh · krov '))
 assert.equal(roofs.length,8)
 const shared=new Set(roofs.map(o=>o.material))
 assert.equal(shared.size,1)
 const shader={...T.ShaderLib.standard}
 roofs[0].material.onBeforeCompile(shader)
 for(const str of ['outgoingLight+=dome','float fold=','#include <opaque_fragment>'])assert(shader.fragmentShader.includes(str))
 assert(shader.vertexShader.includes('sheet=uv'))
 assert.equal(roofs[0].material.defines.KONJUH_VAULT,1)
 let samples=0,bays=0,areaXZ=0,expected=0
 for(const [id,n,h] of halls){
  const roof=roofs.find(o=>o.name.endsWith(String(id)))
  assert(roof?.visible&&roof.receiveShadow&&roof.castShadow)
  const frame=fit(D.blocks.find(q=>q[1]===id)[0])
  const {position,normal,uv}=roof.geometry.attributes
  assert.equal(uv.count,position.count)
  const a=new T.Vector3(),b=a.clone(),c=a.clone()
  for(let i=0;i<roof.geometry.index.count;i+=3){
   const ix=roof.geometry.index
   a.fromBufferAttribute(position,ix.getX(i))
   b.fromBufferAttribute(position,ix.getX(i+1))
   c.fromBufferAttribute(position,ix.getX(i+2))
   const area=b.sub(a).cross(c.sub(a)).y/2
   assert(area>0)
   areaXZ+=area
  }
  expected+=frame.w*(frame.d+.66)
  const ray=new T.Raycaster()
  for(let j=0;j<n;j++){
   bays++
   for(const t of [-.97,-.49,-.01,.01,.49,.97]){
    for(const f of [-.487,0,.487]){
     const [x,z]=frame.point(frame.w*((j+.5+.5*t)/n-.5),f*frame.d)
     ray.set(a.set(x,40,z),b.set(0,-1,0))
     const hit=ray.intersectObject(roof,false)[0]
     assert(hit,'missing roof coverage '+id)
     const y=ground(frame.x,frame.z)+h+.052+(id<=944706708?2.42*(1-t*t):2.65*(1-Math.abs(t)))
     assert(Math.abs(hit.point.y-y)<.002)
     assert(hit.normal.y>0)
     assert(Math.sign(hit.normal.x*Math.cos(frame.r)+hit.normal.z*Math.sin(frame.r))===Math.sign(t))
     samples++
    }
   }
  }
  for(let i=0;i<normal.count;i++)assert(Math.abs(a.fromBufferAttribute(normal,i).length()-1)<1e-5)
 }
 assert.equal(bays,11)
 assert(Math.abs(areaXZ-expected)<.1)
 console.log('PASS: 8 roofs,',bays,'bays,',samples,'raycasts,',Math.round(areaXZ),'m2 projected area')
 // Simulate the actual Three shadow flags, including the three-frame
 // delay before the far map catches up with the near map.
 const lightScene=new T.Scene(),sun=new T.DirectionalLight()
 const renderer={shadowMap:{autoUpdate:false,needsUpdate:false,render(list){
  if(!this.needsUpdate)return
  for(const {shadow} of list)if(shadow.needsUpdate){
   shadow.map={};shadow.needsUpdate=false
   shadow.renders=(shadow.renders||0)+1
  }
  this.needsUpdate=false
 }}}
 const code=tune('cascade.js',text('cascade.js')).replace(/^import .*\n/,'').replaceAll('export function','function')
 const chunks={...T.ShaderChunk}
 const make=vm.runInNewContext(code+'\nmakeCascades',{T:{...T,ShaderChunk:chunks},location:{search:''},performance,URLSearchParams})
 sun.position.set(-.923,.052,-.382)
 const cascades=make({scene:lightScene,renderer,sun,reduced:true})
 assert(Object.values(chunks).some(s=>s.includes('#ifdef KONJUH_VAULT')&&s.includes('testZ=receiver.z')))
 const draw=()=>{cascades.tick(100);renderer.shadowMap.render(cascades.lights)}
 const counts=()=>Array.from(cascades.lights,l=>l.shadow.renders)
 for(let i=0;i<36;i++){cascades.fit(-403,6.524,-444,true,149);draw()}
 assert.deepEqual(counts(),[1,1])
 cascades.fit(-443,6.52,-444,true,149);draw()
 assert.deepEqual(counts(),[2,1])
 cascades.fit(-510,6.52,-444,true,149);draw()
 assert.deepEqual(counts(),[3,1])
 draw();draw()
 assert.deepEqual(counts(),[3,2])
 console.log('PASS: static orbit shadow reuse, near refit and deferred far refresh')
 const original=JSON.parse(fs.readFileSync(src+'/dist/site-3b94fe771b1b/index.html','utf8').split('window.WORLD=')[1].split('</script>')[0]).files
 let domeChecked=false
 let models=0,total=0
 for(const [key,file] of Object.entries(files)){
  if(key!=='light')total+=file.bytes
  if(!file.binary)continue
  if(key==='parish'){
   const full=JSON.parse(inflate(fs.readFileSync(src+'/dist/site-3b94fe771b1b/'+original.core.url)))
   assert(Buffer.from(full.parish,'base64').equals(fs.readFileSync('public/'+file.url)))
   delete full.parish
   assert.deepEqual(full,core)
   continue
  }
  const srcBytes=JSON.parse(inflate(fs.readFileSync(src+'/dist/site-3b94fe771b1b/'+original[key].url)))
  const data=fs.readFileSync('public/'+file.url)
  if(!key.startsWith('models')){
   if(key==='geo'){
    const unpack=vm.runInNewContext(fs.readFileSync('unpack.js','utf8')+'\nunpackTerrain')
    const bytes=inflate(data)
    const decoded=unpack(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length))
    assert(inflate(Buffer.from(srcBytes,'base64')).equals(Buffer.from(decoded)))
   }else assert(Buffer.from(srcBytes,'base64').equals(data))
   continue
  }
  const header=data.readUInt32LE(0)
  let offset=4+header
  const entries=JSON.parse(data.subarray(4,offset))
  assert.deepEqual(entries.map(([name])=>name),Object.keys(srcBytes))
  for(const [name,size] of entries){
   const transmitted=inflate(data.subarray(offset,offset+size))
   const bytes=Buffer.from(require('./mesh-stream.cjs').restoreMesh(transmitted.buffer.slice(transmitted.byteOffset,transmitted.byteOffset+transmitted.byteLength)))
   offset+=size
   assert.equal(bytes.readUInt32LE(8),bytes.length)
   assert.equal(bytes.toString('ascii',0,4),'glTF')
   const info=b=>JSON.parse(b.subarray(20,20+b.readUInt32LE(12)))
   const source=inflate(Buffer.from(srcBytes[name],'base64'))
   const gltf=info(bytes),old=info(source)
   assert.deepEqual(gltf.meshes,old.meshes)
   assert.deepEqual(gltf.nodes,old.nodes)
   assert.deepEqual(gltf.materials,old.materials)
   const start=28+bytes.readUInt32LE(12),prior=28+source.readUInt32LE(12)
   if(name==='landmark_islamski_centar'){
    const lod=new T.LOD(),model=new T.Group()
    model.name=name
    model.add(lod,new T.Group())
    scene.add(model)
    const readAttr=(id,n)=>{
     const a=gltf.accessors[id],v=gltf.bufferViews[a.bufferView]
     const type={5126:Float32Array,5125:Uint32Array,5123:Uint16Array,5121:Uint8Array}[a.componentType]
     const offset=bytes.byteOffset+start+(a.byteOffset||0)+(v.byteOffset||0)
     assert(!v.byteStride||v.byteStride===n*type.BYTES_PER_ELEMENT)
     return new T.BufferAttribute(new type(bytes.buffer,offset,a.count*n),n)
    }
    for(const [i,dist] of [0,220,770].entries()){
     const group=new T.Group()
     lod.addLevel(group,dist)
     function collect(node){
      if(node.mesh!=null)for(const p of gltf.meshes[node.mesh].primitives){
       const [name,color]=gltf.materials[p.material].name.split('|')
       if(!['#5c9783','#3e7461'].includes(color))continue
       const geom=new T.BufferGeometry()
       geom.setAttribute('position',readAttr(p.attributes.POSITION,3))
       geom.setIndex(readAttr(p.indices,1))
       const mesh=new T.Mesh(geom,new T.MeshStandardMaterial({name,color}))
       mesh.name=color
       group.add(mesh)
      }
      for(const id of node.children||[])collect(gltf.nodes[id])
     }
     collect(gltf.nodes.find(o=>o.name==='LOD'+i))
    }
    const open=vm.runInNewContext(tune('mosque-shell.js',text('mosque-shell.js')).replaceAll('export ','')+'\nopenMosque')
    assert(open(city))
    for(const [i,{object}] of lod.levels.entries()){
     const triangles=name=>object.getObjectByName(name).geometry.index.count/3
     assert.equal(triangles('#5c9783'),3228)
     assert.equal(triangles('#3e7461'),i===0?4548:516)
    }
    domeChecked=true
   }
   for(const mesh of gltf.meshes)for(const p of mesh.primitives){
    const a=gltf.accessors[p.attributes.POSITION]
    if(!a||a.componentType!==5126||a.bufferView===undefined)continue
    const v=gltf.bufferViews[a.bufferView],off=(a.byteOffset||0)+(v.byteOffset||0)
    for(let i=0;i<a.count;i++)for(let j=0;j<3;j++){
     const k=off+i*(v.byteStride||12)+4*j
     assert(Math.abs(bytes.readFloatLE(start+k)-source.readFloatLE(prior+k))<=1/4096)
    }
   }
   models++
  }
  assert.equal(offset,data.length)
 }
 assert(domeChecked)
 console.log('PASS:',models,'models with matching topology, position precision and binary payloads.',total,'bytes for default route')
}
