// Closes the leftovers of lawn between paving stones, road and wall (holes.py found them in the last
// cook). Each piece lies a hair under the paving around it, so its edge is never seen.
import holes from './ground-holes-data.js'
import {oldMemorialPath} from './park-paths.js'
import {haremHeight} from './sebilj-site.js'

// The older raster mistook lawn beside the surveyed paths for missing concrete.
export function staleFill([x,z,X,Z]){
 const inside=(a,b)=>oldMemorialPath(a,b)||haremHeight(a,b)!==null||
  (a>26&&a<77&&b> -313&&b< -274)
 return inside(x,z)||inside(X,Z)||inside(x,Z)||inside(X,z)||inside((x+X)/2,(z+Z)/2)
}
export function groundHoles({T,scene,D,pbr,mats}){
 const pts=[],uv=[],nor=[]
 for(const [mm,...r] of holes){
  const y=mm/1000-.012,rects=[]
  for(let i=0;i<r.length;i+=4)rects.push([r[i]/100,r[i+1]/100,(r[i]+r[i+2])/100,(r[i+1]+r[i+3])/100])
  // A tree keeps its opening.
  if((D.trees||[]).some(([a,b])=>rects.some(q=>a>q[0]-.3&&a<q[2]+.3&&b>q[1]-.3&&b<q[3]+.3)))continue
  for(const [x,z,X,Z] of rects.filter(q=>!staleFill(q)))for(const [a,b] of [[x,z],[x,Z],[X,Z],[x,z],[X,Z],[X,z]]){pts.push(a,y,b);uv.push(a/1.6,b/1.6);nor.push(0,1,0)}
 }
 if(!pts.length)return
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 const mesh=new T.Mesh(g,pbr?.has('paver_grey')?pbr.get('paver_grey',{color:0xb4b2ac}):mats.path)
 mesh.name='Popločanje · dopune';mesh.receiveShadow=true;scene.add(mesh)
}
