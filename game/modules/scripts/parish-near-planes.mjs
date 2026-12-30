// Near-coplanar surfaces of a set of triangles: what makes a wall flicker.
export function nearPlanes(meshes,T,{lo=.0004,hi=.024}={}){
 const tri=[]
 for(const m of meshes){
  const p=m.geometry.attributes.position,ix=m.geometry.index
  const n=ix?ix.count:p.count
  for(let i=0;i<n;i+=3){
   const v=[0,1,2].map(j=>new T.Vector3().fromBufferAttribute(p,ix?ix.getX(i+j):i+j)),N=v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0])),area=N.length()/2
   if(area<.004)continue
   N.normalize();tri.push({v,N,d:N.dot(v[0]),name:m.name,box:new T.Box3().setFromPoints(v),area})
  }
 }
 const cells=new Map(),out=[]
 for(const t of tri){const k=[t.N.x,t.N.y,t.N.z].map(q=>Math.round(q*20)).join();if(!cells.has(k))cells.set(k,[]);cells.get(k).push(t)}
 const hit=(t,q)=>{for(let i=0;i<3;i++){const a=t.v[i],b=t.v[(i+1)%3];if(b.clone().sub(a).cross(q.clone().sub(a)).dot(t.N)<1e-5)return false}return true}
 for(const list of cells.values())for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length;j++){
  const a=list[i],b=list[j],g=Math.abs(a.d-b.d)
  if(a.N.dot(b.N)<.9999||g>hi||g<lo&&a.name===b.name&&g<1e-6||!a.box.clone().expandByScalar(hi).intersectsBox(b.box))continue
  const [s,l]=a.area<b.area?[a,b]:[b,a],c=s.v[0].clone().add(s.v[1]).add(s.v[2]).divideScalar(3)
  if(hit(l,c.addScaledVector(l.N,l.d-l.N.dot(c))))out.push([g,s.name,l.name,s.area,c.toArray().map(q=>+q.toFixed(2))])
 }
 return out.sort((a,b)=>a[0]-b[0])
}
