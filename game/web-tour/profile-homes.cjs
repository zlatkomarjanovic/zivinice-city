// Fixed view comparison of residential detail around the tower. Counts
// geometry submitted by Three's frustum rules, not GPU time or final pixels.
const fs=require('fs'),z=require('zlib'),vm=require('node:vm')
const src=require('path').resolve('../../Zivinice 3D/Source')
const T=require(src+'/node_modules/three')
const files=JSON.parse(fs.readFileSync('public/city.html','utf8').split('window.WORLD=')[1].split('</script>')[0]).files
const core=JSON.parse(z.gunzipSync(fs.readFileSync('public/'+files.core.url)))
const json=k=>JSON.parse(z.gunzipSync(Buffer.from(core[k],'base64')))
const assets=new Map()
for(const [key,f] of Object.entries(files))if(key.startsWith('models')){
 const b=fs.readFileSync('public/'+f.url)
 const len=b.readUInt32LE(0)
 let i=len+4
 for(const [name,length] of JSON.parse(b.subarray(4,i))){
  const glb=z.gunzipSync(b.subarray(i,i+length))
  i+=length
  assets.set(name,JSON.parse(glb.subarray(20,20+glb.readUInt32LE(12))))
 }
}
const identity=new T.Matrix4()
function meshes(name,lod){
 const gltf=assets.get(name)
 const scene=gltf.scenes[gltf.scene||0]
 const roots=scene.nodes.map(i=>gltf.nodes[i]).filter(n=>/^LOD[0-3]$/.test(n.name)).sort((a,b)=>a.name.localeCompare(b.name))
 const rows=[]
 function walk(node,base,root=false){
  const m=base.clone()
  if(!root){
   if(node.matrix)m.multiply(new T.Matrix4().fromArray(node.matrix))
   else m.multiply(new T.Matrix4().compose(new T.Vector3(...(node.translation||[0,0,0])),new T.Quaternion(...(node.rotation||[0,0,0,1])),new T.Vector3(...(node.scale||[1,1,1]))))
  }
  if(node.mesh!==undefined)for(const p of gltf.meshes[node.mesh].primitives){
   const geometry=new T.BufferGeometry(),a=gltf.accessors[p.attributes.POSITION]
   geometry.boundingSphere=new T.Box3(new T.Vector3(...a.min),new T.Vector3(...a.max)).getBoundingSphere(new T.Sphere())
   geometry.userData.triangles=gltf.accessors[p.indices??p.attributes.POSITION].count/3
   rows.push({geometry,material:{name:gltf.materials[p.material]?.name},matrix:m})
  }
  for(const child of node.children||[])walk(gltf.nodes[child],m)
 }
 walk(roots[Math.min(roots.length-1,lod)]||{children:scene.nodes},identity,true)
 return rows
}
const kit={has:n=>assets.has(n),meshes}
const make=require('./tuning.cjs')('homes-dress.js',fs.readFileSync(src+'/homes-dress.js','utf8')).replace('export function','function')
for(const mode of ['legacy','overlap','buffered']){
 const legacy=mode==='legacy'
 const trace={builds:0}
 let idleBuilds=0,unstable=0
 const scene=new T.Scene()
 const code=(legacy?make.replace('const tier=alt>22?1:0','const tier=0'):mode==='overlap'?make.replace('KEEP=LOAD+CELL*.7+24','KEEP=230'):make)
  .replace('const r=build(best)','trace.builds++;const r=build(best)')
 const D=json('data')
 const dress=vm.runInNewContext(code+'\ndressHomes',{console,URLSearchParams,trace})
 const yards=dress({T,D,scene,kit,ground:()=>6.52,pbr:{get:()=>new T.MeshStandardMaterial()},chunks:[],mats:{}},core.fences.find(a=>a.houses).houses,json('homes'))
 const camera=new T.PerspectiveCamera(46,1004/916,.8,22500)
 let total=0,draws=0
 for(let step=0;step<36;step++){
  const a=step*Math.PI/18
  camera.position.set(-411.37+32*Math.sin(a),38.31,-452.67+32*Math.cos(a))
  camera.lookAt(-411.37,38.31,-452.67)
  camera.updateMatrixWorld()
  const frustum=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  for(let k=0;k<40;k++)yards.tick(camera.position.x,camera.position.z,32)
  const before=trace.builds
  for(let k=0;k<4;k++)yards.tick(camera.position.x,camera.position.z,32)
  idleBuilds+=trace.builds-before
  if(trace.builds>before)unstable++
  if(!legacy)scene.userData.cullHouses(camera)
  scene.updateMatrixWorld()
  scene.traverseVisible(o=>{
   if(!o.isMesh||o.frustumCulled&&!frustum.intersectsObject(o))return
   const g=o.geometry
   total+=(g.userData.triangles??(g.index?.count??g.attributes.position.count)/3)*(o.isInstancedMesh?o.count:1)
   draws++
  })
 }
 if(mode==='buffered'&&(!trace.builds||idleBuilds))throw Error('House streaming did not settle')
 console.log(mode,trace.builds,'cell builds,',idleBuilds,'idle builds across',unstable,'unstable angles.',Math.round(total/36),'triangles,',Math.round(draws/36),'draws per sample')
}
