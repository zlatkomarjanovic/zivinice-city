// Reuse the same terrain code, including street cuts, UVs and AO.
module.exports=function terrain(app,src,esbuild){
 const take=(from,to)=>{
  const i=app.indexOf(from),j=app.indexOf(to,i+from.length)
  if(i<0||j<i)throw Error('Terrain source changed: '+from)
  return app.slice(i,j)
 }
 const make=take('let binary=unpackTerrain','window.WORLD=null;')
 const pack=`function send(part,g){
  const attrs=Object.entries(g.attributes).map(([k,a])=>[k,a.array,a.itemSize,a.normalized])
  const index=g.index?.array
  const bounds=g.boundingSphere
  result[part]=[attrs,index,[...bounds.center.toArray(),bounds.radius]]
  for(const [,a] of attrs)transfer.push(a.buffer)
  if(index)transfer.push(index.buffer)
 }`
 const gen=`
 import * as T from 'three'
 import {oskova} from './mobility.js'
 import {clearHouse,clearAwnings} from './sebilj-site.js'
 import {removeCafeAwning} from './park-cafe.js'
 import {stoneUV} from './paving.js'
 import {roadEdges} from './roadedges.js'
 import {cutSurface,streetCut} from './highway.js'
 const clamp=T.MathUtils.clamp
 ${take('function unpackTerrain(buffer)','let binary=unpackTerrain')}
 onmessage=async({data:{D,roadCuts,packed,jobs=1,offset=0,raw=false}})=>{
 try{
 const bytes=raw?packed:unpackTerrain(packed)
 // Transfer contiguous spans, preserving part indices and road offsets.
 if(jobs>1){
  const parts=D.parts,vertices=bytes.byteLength/16
  let at=0,n=0
  for(let i=0;i<jobs;i++){
   const first=at,begin=n
   while(at<parts.length&&(i===jobs-1||n<vertices*(i+1)/jobs))n+=parts[at++][1]
   if(!i){D.parts=parts.slice(0,at);continue}
   const span=bytes.slice(begin*16,n*16)
   postMessage({job:i,parts:parts.slice(first,at),packed:span,offset:begin},[span])
  }
  if(n!==vertices)throw Error('Invalid span length')
 }
 const result=new Array(D.parts.length),transfer=[],grid=D.grid,mats={}
 ${take('function ground(x,z){','const tex={},mats={}')}
 ${take('const flat=[','for(const [k,[c,im]]')}
 for(const k in D.materials){
  ${take('const weathered=','const opt={vertexColors:weathered')}
  mats[k]={vertexColors:weathered,aoMap:flat.includes(k)}
 }
 ${pack}
 ${make.replace('unpackTerrain(await terrainReady)','bytes').replaceAll('roadCuts[start-count]','roadCuts[offset+start-count]').replace('if(start*16!==binary.byteLength)','if(jobs===1&&start*16!==binary.byteLength)').replace(/models\.push\(\[g,mats\[key\].*?;continue/,'send(part,g);continue')
 .replace(take('const mesh=new T.Mesh(g,mats[key]);mesh.receiveShadow','\n}\nif(start*16'),'send(part,g)')}
 postMessage(result,transfer)
 }catch{postMessage(null)}
 }`
 const code=esbuild.buildSync({stdin:{contents:gen,resolveDir:src},bundle:true,minify:true,write:false,define:{__PRIVATE_HOME__:'false'}}).outputFiles[0].contents
 const file='ground-'+require('crypto').createHash('sha256').update(code).digest('hex').slice(0,14)+'.js'
 require('fs').writeFileSync('public/'+file,code)
 const launch=`
 const landscapeMesh=terrainReady.then(packed=>new Promise(resolve=>{
  const jobs=navigator.hardwareConcurrency>=8?3:1
  const workers=[],blocks=new Array(jobs)
  let pending=jobs,done=false
  function finish(value){
   if(done)return
   done=true
   for(const w of workers)w.terminate()
   resolve(value)
  }
  function start(index,parts,packed,offset){
   if(done)return
   try{
    const worker=new Worker('${file}')
    workers.push(worker)
    worker.onerror=worker.onmessageerror=()=>finish(null)
    worker.onmessage=({data})=>{
     if(!data){finish(null);return}
     if(data.job){start(data.job,data.parts,data.packed,data.offset);return}
     blocks[index]=data
     // concat preserves sparse slots for distant forest parts.
     if(!--pending)finish(jobs===1?blocks[0]:[].concat(...blocks))
    }
    worker.postMessage({D:{grid,materials:D.materials,parts},roadCuts,packed,offset,raw:index>0,jobs:index?1:jobs},[packed])
   }catch{finish(null)}
  }
  start(0,D.parts,packed,0)
 })).catch(()=>null)
 `
 const read=`
 const preparedLand=await landscapeMesh
 const exportParts=[],chunks=[],inst=[],models=[],centre=[]
 if(preparedLand){
  ${take('const firstCentre=D.parts.findIndex','let part=-1')}
  for(let part=0;part<D.parts.length;part++){
   if(!preparedLand[part])continue
   const [key,,type]=D.parts[part],[attrs,index,box]=preparedLand[part]
   const g=new T.BufferGeometry()
   for(const [k,a,n,normalized] of attrs)g.setAttribute(k,new T.BufferAttribute(a,n,normalized))
   if(index)g.setIndex(new T.BufferAttribute(index,1))
   g.boundingSphere=new T.Sphere(new T.Vector3().fromArray(box),box[3])
   ${take('if(type){models.push([g,mats[key]','clearHouse(g,key)')}
   ${take('const mesh=new T.Mesh(g,mats[key]);mesh.receiveShadow','\n}\nif(start*16')}
  }
 }else{
  ${make.replace('await terrainReady','await decompress(bundle.geo)').replace('const exportParts=[],chunks=[],inst=[],models=[],centre=[]','')}
 }
 `
 return app.replace(make,()=>read).replace('window.WORLD=null;binary=ints=shorts=null;','window.WORLD=null;')
  .replace('const omit=new Set([...housingData.omit',()=>launch+'const omit=new Set([...housingData.omit')
}
