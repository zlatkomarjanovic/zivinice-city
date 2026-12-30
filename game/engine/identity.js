// Which objects of the classic town are contained in the cooked tiles.
//
// The tiles are made from the scene that the modules build. In the game the same
// modules run, for their logic and for everything that moves, so the objects that
// were cooked have to leave the scene again. Both sides name an object with the
// functions below. The order in which modules add things may change without harm:
// the name does not depend on it.
//
//   cook:  list=[...cooked].map(o=>identity(o))     sorted, one entry per object
//   game:  const gone=createReplacer(list); gone.take(scene)
//
// An object that is not in the list stays in the scene. In doubt something is
// drawn twice, never missing. take() reports both kinds of difference.

function hash(text,h=0x811c9dc5){for(let i=0;i<text.length;i++)h=Math.imul(h^text.charCodeAt(i),0x01000193);return h>>>0}
const names=o=>{const list=[];for(let p=o;p;p=p.parent)if(p.name)list.push(p.name);return list.join('<')}
const materials=o=>[].concat(o.material).map(m=>m?.name||m?.type||'').join('+')

// Middle of the box over all vertices. geometry.boundingBox is not used: it can be
// older than the vertices, and filling it would switch on a test in ray casts that
// goes wrong as soon as a module changes the geometry.
const boxes=new WeakMap()
function middle(g){
 const p=g.attributes.position,v=p?p.version:0,n=p?p.count:0,old=boxes.get(g)
 if(old&&old.v===v&&old.n===n&&old.p?.deref()===p)return old.mid
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity]
 if(n&&!p.normalized&&!p.isInterleavedBufferAttribute&&!p.isFloat16BufferAttribute&&p.itemSize===3&&p.array instanceof Float32Array){
  const a=p.array
  for(let i=0;i<n*3;i+=3){
   const x=a[i],y=a[i+1],z=a[i+2]
   if(x<lo[0])lo[0]=x;if(x>hi[0])hi[0]=x
   if(y<lo[1])lo[1]=y;if(y>hi[1])hi[1]=y
   if(z<lo[2])lo[2]=z;if(z>hi[2])hi[2]=z
  }
 }else for(let i=0;i<n;i++)for(let k=0;k<3;k++){const q=k===0?p.getX(i):k===1?p.getY(i):p.getZ(i);if(q<lo[k])lo[k]=q;if(q>hi[k])hi[k]=q}
 const mid=n?lo.map((a,k)=>(a+hi[k])/2):[0,0,0]
 // Held weakly: release.js gives the corners back while the geometry stays.
 boxes.set(g,{v,n,p:p&&new WeakRef(p),mid});return mid
}

// Text of an object: its names, its size in vertices and, for a single mesh, where
// it stands to 10 cm. Instance sets are refilled around the visitor, so their
// number and place say nothing; their geometry and names do.
export function describe(o){
 const g=o.geometry,p=g?.attributes?.position
 const kind=o.isInstancedMesh?'set':o.isMesh?'mesh':o.isLine?'line':'other'
 let where=''
 if(kind!=='set'&&g){
  // Positions can be millimetres off between two runs, so the middle is rounded.
  const [x,y,z]=middle(g),m=o.matrixWorld.elements
  where=[m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13],m[2]*x+m[6]*y+m[10]*z+m[14]].map(v=>Math.round(v*10)).join(',')
 }
 return [kind,names(o),materials(o),p?p.count:0,g?.index?g.index.count:0,where].join('|')
}
export function identity(o){const t=describe(o);return hash(t).toString(36)+'.'+hash(t,0x9e3779b9).toString(36)}

const drawable=o=>o.isMesh||o.isLine||o.isPoints||o.isSprite
// list: identities as written by the cook, repeated for equal objects.
export function createReplacer(list){
 const left=new Map();for(const id of list)left.set(id,(left.get(id)||0)+1)
 const known=new Set(list),taken=[],stats={listed:list.length,taken:0,extra:0,missing:list.length}
 let seen=new WeakMap(),updated=new WeakSet()
 // Hides instead of removing: modules keep their references, ray casts and
 // indices into children stay valid. The layer keeps the renderer away even when
 // a module sets visible again, and the walk of the scene stops at bare groups.
 function hide(o){
  o.userData.cooked=o.layers.mask;o.userData.cast=o.castShadow;o.layers.mask=0;o.castShadow=false;o.matrixAutoUpdate=false;o.frustumCulled=true
  taken.push(o)
 }
 function take(root,{keep=null,also=null,updates=null}={}){
  const all=[];root.updateWorldMatrix(true,true);root.traverse(o=>{if(drawable(o)&&o.userData.cooked===undefined)all.push(o)})
  for(const o of all){
   // An explicit live successor of a retired tile mesh is a match only
   // when it actually exists in the scene and has the expected identity.
   const pair=updates?.get(o.name)
   if(pair&&known.has(pair[0])&&identity(o)===pair[1]){
    if(updated.has(o))continue
    const n=left.get(pair[0])
    if(n>0){
     updated.add(o);left.set(pair[0],n-1);stats.missing--
     stats.updated=(stats.updated||0)+1
    }else{hide(o);stats.taken++;stats.extra++}
    continue
   }
   if(keep?.(o))continue
   // An object that was no match before is only looked at again after a change.
   const p=o.geometry?.attributes?.position,s=(o.geometry?.id??0)+'/'+(p?p.version+'/'+p.count:'')+'/'+(o.geometry?.index?.count??0)+'/'+o.matrixWorld.elements.slice(12,15).map(v=>Math.round(v*20))
   if(seen.get(o)===s)continue
   seen.set(o,s)
   const id=identity(o)
   if(!known.has(id)){if(also?.(o))hide(o);continue}
   const n=left.get(id);if(n>0){left.set(id,n-1);stats.missing--}else stats.extra++
   hide(o);stats.taken++
  }
  return stats
 }
 // Gives the classic town back, for ?engine=classic at runtime and for tests.
 function restore(){for(const o of taken.splice(0)){o.layers.mask=o.userData.cooked;o.castShadow=o.userData.cast;delete o.userData.cooked;delete o.userData.cast}seen=new WeakMap();updated=new WeakSet();delete stats.updated;stats.taken=stats.extra=0;stats.missing=list.length;left.clear();for(const id of list)left.set(id,(left.get(id)||0)+1)}
 return {take,restore,stats,taken,put:o=>{if(o.userData.cooked===undefined)hide(o)},unmatched:()=>[...left].filter(([,n])=>n>0).map(([id,n])=>[id,n])}
}
