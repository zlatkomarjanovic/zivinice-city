const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
module.exports=function checkVegetation(src){
 const hooks=[]
 require('./throughput.cjs')({onLoad:({filter},fn)=>hooks.push([filter,fn])})
 function pair(file,begin,end){
  const path=src+'/'+file
  const patched=hooks.find(([regex])=>regex.test(path))[1]({path}).contents
  return [fs.readFileSync(path,'utf8'),patched].map(s=>{
   const start=s.indexOf(begin.replace("function ",s.includes("function* makeTile")?"function* ":"function ")),stop=s.indexOf(end,start)
   assert(start>=0&&stop>start)
   return s.slice(start,stop).replaceAll('export ','')
  })
 }
 const [old,sliced]=pair('nature.js','function makeTile','function findTiles')
 const helpers={
  SIDE:11,TILE:4,hash:x=>Math.abs(Math.sin(x*2)),
  grassAt:(x,z)=>x+z<18,blocked:x=>x< -6,streetCovered:(x,z)=>z>3,
  ground:(x,z)=>x*.08-z*.12,Float32Array
 }
 const tile=fn=>vm.runInNewContext(fn+';makeTile',helpers)
 const before=tile(old),after=tile(sliced)
 for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){
  const iter=after(i,j)
  let result=iter.next()
  while(!result.done)result=iter.next()
  assert.deepEqual(result.value,before(i,j))
 }
 const [reference,indexed]=pair('alije-roads.js','const registered=','export const strip=')
 const query=(code,add)=>vm.runInNewContext(code+';({add:p=>'+add+',inSurface})')
 const a=query(reference,'registered.push(p)'),b=query(indexed,'indexSurface(p)')
 for(const p of [[[-32,-16],[-2,-16],[-18,32]],[[0,0],[32,0],[48,16],[0,16]],[[16,16],[18,16],[22,35],[14,19]]]){
  a.add(p);b.add(p)
  for(let x=-40;x<=50;x+=.5)for(let z=-36;z<=36;z+=.5)assert.equal(a.inSurface(x,z),b.inSurface(x,z))
 }
 console.log('PASS: identical grass tile buffers and pavement tests on both sides of cell boundaries')

 // Ordered cell selection across discontinuous camera jumps must match a
 // complete traversal, including resets for cells that leave the frustum.
 const T=require(src+'/../../node_modules/three'),cells=new Map(),CELL=64,KEY=(a,b)=>a*65536+b
 for(let i=-28;i<=27;i++)for(let j=-21;j<=17;j++)cells.set(KEY(i+512,j+512),{x:(i+.5)*64,z:(j+.5)*64})
 const {build,nearbyCells}=vm.runInNewContext(fs.readFileSync('forest-flight.js','utf8')+'\n;({build,nearbyCells})',
  {T,cells,CELL,KEY,tmp:new T.Matrix4(),mm:new T.Matrix4(),register(){},Float32Array})
 for(const [x,z,r] of [[-411,-452,200],[-500,-739,270],[115,-305,210],[-720,-1272,240],[64,0,32]]){
  const near=c=>Math.hypot(c.x-x,c.z-z)<=r
  const selection=nearbyCells(x,z,r)
  for(const c of selection)c.testVisible=near(c)
  assert.deepEqual([...cells.values()].filter(c=>c.testVisible),[...cells.values()].filter(near))
 }
 const geometry=new T.BoxGeometry(2,4,5),matrix=new T.Matrix4().makeRotationY(.31)
 const group={model:{parts:[[{geometry,matrix}]]},n:2,col:new Float32Array(6),m:[...new T.Matrix4().elements,...new T.Matrix4().makeTranslation(14.5,2.11,-6).elements]}
 const [tree]=build({groups:new Map([[0,group]])},0)
 const oldTree=new T.InstancedMesh(geometry,new T.MeshBasicMaterial(),2)
 for(let i=0;i<2;i++)oldTree.setMatrixAt(i,new T.Matrix4().fromArray(group.m,16*i).multiply(matrix))
 oldTree.computeBoundingSphere()
 assert.deepEqual(tree.instanceMatrix.array,oldTree.instanceMatrix.array)
 assert(tree.boundingSphere.equals(oldTree.boundingSphere))
 console.log('PASS: forest selection, instance transforms and bounds')

 const scene=new T.Scene(),cam=new T.PerspectiveCamera(55,1,.1,200)
 const part={role:'frame',part:{matrix,geometry},mesh:new T.InstancedMesh(geometry,new T.MeshBasicMaterial(),8)}
 part.mesh.setColorAt(0,new T.Color())
 const write=vm.runInNewContext(fs.readFileSync('house-cull.js','utf8')+'\n'+fs.readFileSync('house-parts.js','utf8')+';writePool',
  {T,scene,pools:new Map([['frame',[part]]]),pm:new T.Matrix4(),im:new T.Matrix4(),col:new T.Color(),grow(){}})
 const row={p:[],m:[],c:[]},items=[]
 const ref=new T.InstancedMesh(geometry,part.mesh.material,4)
 for(const [j,x] of [-70,-2,2,70].entries()){
  const r=new T.Matrix4().makeTranslation(x,0,-24)
  row.m.push(...r.elements);row.p.push(x,-24);items.push(row,j)
  row.c.push(0x453256+j*122,0)
  ref.setMatrixAt(j,r.multiply(matrix));ref.setColorAt(j,new T.Color(row.c[j*2]))
 }
 ref.computeBoundingSphere()
 write(part,items,4,false)
 scene.userData.cullHouses(cam)
 assert.equal(part.mesh.count,2)
 assert(part.mesh.boundingSphere.equals(ref.boundingSphere))
 for(const key of ['instanceColor','instanceMatrix']){
  const a=ref[key].itemSize
  assert.deepEqual(part.mesh[key].array.slice(0,2*a),ref[key].array.slice(a,3*a))
 }
 const version=part.mesh.instanceMatrix.version
 cam.position.z=3
 write(part,items.slice(),4,false)
 scene.userData.cullHouses(cam)
 assert.equal(part.mesh.instanceMatrix.version,version)
 write(part,items,4,true)
 assert.equal(part.mesh.count,4)
 assert.deepEqual(part.mesh.instanceMatrix.array.slice(0,64),ref.instanceMatrix.array)
 console.log('PASS: identical house matrices, colors, bounds and complete shadow casters')
}
