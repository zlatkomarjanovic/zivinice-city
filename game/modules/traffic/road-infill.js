import {pavement} from './road-infill-data.js'

// The road on either side is ground + 135 mm. Keep an inset 23 mm lower
// than the driving course, with matching UVs, tint and light-map coordinates.
export function roadInfill({scene,ground,T,mats,facts,drawn,land}){
 // City 7 already contains the old insets at the valley floor. Raise only
 // the missing triangles on its embankment. New cooks use land throughout.
 const shipped=facts?.source==='4ab5f5fd83b0865d'
 const supplement=shipped&&drawn?.('road-infill')
 if(!supplement&&drawn?.('road-infill'))return
 const faces=supplement?pavement.filter(t=>{
  for(let i=0;i<6;i+=2){
   const x=t[i]*.001,z=t[i+1]*.001
   if(x> -190&&x< -155&&z> -875&&z< -820&&ground(x,z)-land(x,z)>.01)return true
  }
  return false
 }):pavement
 if(!faces.length)return
 const geo=new T.BufferGeometry(),p=[],uv=[],uv1=[],col=[]
 for(const t of faces)for(let k=0;k<6;k+=2){
  const x=t[k]*.001,z=t[k+1]*.001
  p.push(x,ground(x,z)+.112,z)
  uv.push(x/4,-z/4)
  uv1.push((1344+1.45*x)/2048,1-(1640+1.45*z)/2048)
  const l=.79+.21*(.5+.25*Math.sin(.14*x+.23*z)+.25*Math.cos(.301*x-.07*z))
  col.push(l,l,.07+.93*l)
 }
 for(const [attr,data,n] of [['position',p,3],['uv',uv,2],['uv1',uv1,2],['color',col,3]])geo.setAttribute(attr,new T.Float32BufferAttribute(data,n))
 geo.computeVertexNormals()
 const mesh=new T.Mesh(geo,mats.road)
 mesh.receiveShadow=true;mesh.name='Spojevi asfalta';mesh.userData.live=supplement?'limex infill':true
 scene.add(mesh)
 return mesh
}
