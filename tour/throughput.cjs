// Keep the tour's renderer and the standalone game independent.
const fs=require('fs')
function patch(code,from,to){
 if(!code.includes(from))throw Error('Engine revision changed: '+from)
 return code.replace(from,()=>to)
}
function typed(Type){
 return `function copy${Type}(a){
 if(!Array.isArray(a))return new ${Type}(a)
 const out=new ${Type}(a.length)
 for(let i=0;i<a.length;i++)out[i]=a[i]
 return out
}\n`
}
const types=['Uint16Array','Uint32Array','Float32Array']
const helpers=types.map(typed).join('')
module.exports=function hotPaths(b){
 function load(filter,transform){
  b.onLoad({filter},({path})=>({contents:transform(fs.readFileSync(path,'utf8')),loader:'js'}))
 }
 // Static city batches are commonly attached at local identity. Copy the
 // parent transform directly, but retain full updates for animated props.
 load(/world-transforms\.js$/,code=>patch(code,
  'if(o.matrixAutoUpdate)o.updateMatrix()',
  `const p=o.position,q=o.quaternion,s=o.scale
  if(o.matrixAutoUpdate&&o.updateMatrix===T.Object3D.prototype.updateMatrix&&
     p.x===0&&p.y===0&&p.z===0&&q.x===0&&q.y===0&&q.z===0&&q.w===1&&s.x===1&&s.y===1&&s.z===1){
   o.matrix.identity()
   if(o.matrixWorldAutoUpdate)o.matrixWorld.copy(o.parent.matrixWorld)
  }else{
   if(o.matrixAutoUpdate)o.updateMatrix()
   if(o.matrixWorldAutoUpdate)o.matrixWorld.multiplyMatrices(o.parent.matrixWorld,o.matrix)
  }`).replace(/\n  if\(o.matrixWorldAutoUpdate\)o.matrixWorld.multiplyMatrices\(o.parent.matrixWorld,o.matrix\)/,''))
 // Avoid V8's generic iterator and array-to-typed-array conversion for
 // the millions of vertices from the procedural districts.
 load(/three\.core\.js$/,code=>{
  for(const type of types)code=code.replaceAll('super( new '+type+'( array ), itemSize, normalized );','super( copy'+type+'(array), itemSize, normalized );')
  return helpers+code
 })
 load(/street-building-geo\.js$/,code=>helpers+code.replace(/new (Float32Array|Uint16Array|Uint32Array)\(this\.(p|n|c|uv|i)\)/g,'copy$1(this.$2)'))

 // Restrict exact polygon tests to a conservative spatial bucket. The
 // original point-in-polygon check still decides every boundary case.
 load(/alije-roads\.js$/,code=>{
  code=patch(code,'const registered=[]',`const registered=new Map()
   const grassCell=(x,z)=>Math.floor(x/16)*65536+Math.floor(z/16)
   function indexSurface(poly){
    let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity
    for(const [x,z] of poly){
     left=Math.min(left,x);right=Math.max(right,x)
     top=Math.min(top,z);bottom=Math.max(bottom,z)
    }
    for(let i=Math.floor(left/16);i<=Math.floor(right/16);i++)
     for(let j=Math.floor(top/16);j<=Math.floor(bottom/16);j++){
      const id=i*65536+j
      if(!registered.has(id))registered.set(id,[])
      registered.get(id).push(poly)
     }
   }`)
  code=patch(code,'registered.push(polygon)','indexSurface(polygon)')
  return patch(code,'return registered.some(P=>inPoly(x,z,P))','return registered.get(grassCell(x,z))?.some(P=>inPoly(x,z,P))??false')
 })
 // Split grass work at candidate boundaries, never drop or resample blades.
 // Keep a partial tile across frames even when the camera changes cells.
 load(/nature\.js$/,code=>{
  code=patch(code,'function makeTile(a, b) {','function* makeTile(a, b) {')
  code=patch(code,'const n = a * 91.7','if(i && !(i%8))yield; const n = a * 91.7')
  code=patch(code,'let wanted = [], missing = [];','let wanted = [], missing = [], partial = null;')
  code=patch(code,'rebuilds++; tiles.clear();','rebuilds++; partial=null; tiles.clear();')
  code=patch(code,'if (missing.length) {','if (missing.length || partial) {')
  return patch(code,'do { const w = missing.shift(); tiles.set(w.k, makeTile(w.a, w.b)); } while (missing.length && performance.now() < end);',`do {
    if(!partial){
     const w=missing.shift()
     if(tiles.has(w.k))continue
     partial={key:w.k,next:makeTile(w.a,w.b)}
    }
    const part=partial.next.next()
    if(part.done){tiles.set(partial.key,part.value);partial=null}
   }while((partial||missing.length)&&performance.now()<end);`)
 })
 // The GLTF loader otherwise registers a blob URL, fetches the same data
 // and builds another blob before calling createImageBitmap.
 load(/GLTFLoader\.js$/,code=>{
  code=patch(code,'sourceURI = URL.createObjectURL( blob );',`if(loader.isImageBitmapLoader){
     isObjectURL=false
     return blob
    }
    sourceURI = URL.createObjectURL( blob );`)
  return patch(code,'loader.load( LoaderUtils.resolveURL( sourceURI, options.path ), onLoad, undefined, reject );',`if(sourceURI instanceof Blob){
     createImageBitmap(sourceURI,{...loader.options,colorSpaceConversion:'none'}).then(onLoad,reject)
    }else loader.load( LoaderUtils.resolveURL( sourceURI, options.path ), onLoad, undefined, reject );`)
 })
 load(/street-building\.js$/,code=>{
  const first=code.indexOf('const me=mesh.matrixWorld.elements',code.indexOf('export function consolidate'))
  const end=code.indexOf("g.computeBoundingSphere()",first)
  if(first<0||end<0)throw Error('Street consolidation layout changed')
  return code.slice(0,first)+`
     if(!m.parts){m.parts=[];m.indices=0}
     m.parts.push(mesh)
     m.indices+=g.index?.count??pos.count
     m.count+=pos.count
    }
   }
   for(const m of groups.values()){
    const g=new T.BufferGeometry(),n=m.count
    const p=new Float32Array(3*n),norm=new Float32Array(3*n),c=new Float32Array(3*n),uv=new Float32Array(2*n)
    const idx=n>65535?new Uint32Array(m.indices):new Uint16Array(m.indices)
    let i=0,k=0
    function append(dst,offset,a){
     if(!a.isInterleavedBufferAttribute&&!a.normalized){dst.set(a.array,offset);return}
     for(let j=0;j<a.count;j++)for(let w=0;w<a.itemSize;w++)dst[offset++]=a.getComponent(j,w)
    }
    for(const mesh of m.parts){
     const geo=mesh.geometry,a=geo.attributes,index=geo.index
     for(let j=0;j<a.position.count;j++){
      v.fromBufferAttribute(a.position,j).applyMatrix4(mesh.matrixWorld)
      p[(i+j)*3]=v.x-ox;p[(i+j)*3+1]=v.y;p[(i+j)*3+2]=v.z-oz
     }
     append(norm,3*i,a.normal);append(c,3*i,a.color);append(uv,2*i,a.uv)
     if(index)for(let j=0;j<index.count;j++)idx[k++]=index.getX(j)+i
     else for(let j=0;j<a.position.count;j++)idx[k++]=j+i
     i+=a.position.count
    }
    g.setAttribute('position',new T.BufferAttribute(p,3))
    g.setAttribute('normal',new T.BufferAttribute(norm,3))
    g.setAttribute('color',new T.BufferAttribute(c,3))
    g.setAttribute('uv',new T.BufferAttribute(uv,2))
    g.setIndex(new T.BufferAttribute(idx,1))
    `+code.slice(end)
 })
}
