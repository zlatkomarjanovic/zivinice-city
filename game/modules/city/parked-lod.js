import * as T from 'three'

// Leave the collision owners and their deformable full-detail geometry intact.
// Only the visual representation changes beyond the first rows of parking.
export function parkedLOD(scene,parked,cars,farCars,cam,view){
 if(!cam||!cars.mid||!farCars)return ()=>{}
 const buckets=[],tint=new T.Color()
 const finish=new T.MeshStandardMaterial({vertexColors:true,roughness:.39,metalness:.37})
 function proxy(model,n,name,far){
  let geo=model.geometry,mat=model.material
  // At distance the windows and trim cover only a few pixels. Bake every
  // material tint into its own vertex range, keeping the authored body colours.
  if(far&&Array.isArray(mat)&&!geo.index&&geo.attributes.color){
   geo=geo.clone()
   const attr=geo.attributes.color
   for(const g of geo.groups){
    const color=mat[g.materialIndex].color
    for(let i=g.start;i<g.start+g.count;i++){
     tint.fromBufferAttribute(attr,i).multiply(color)
     attr.setXYZ(i,tint.r,tint.g,tint.b)
    }
   }
   geo.clearGroups();mat=finish
  }
  const mesh=new T.InstancedMesh(geo,mat,n)
  mesh.name=name;mesh.frustumCulled=false;mesh.receiveShadow=true
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.count=0;mesh.visible=false;scene.add(mesh)
  return mesh
 }
 for(let i=0;i<cars.length;i++){
  const rows=parked.filter(b=>b.node?.geometry===cars[i].geometry&&(b.node.material===cars[i].material||Array.isArray(b.node.material)&&b.node.material[0]===cars[i].material[0]))
  if(!rows.length)continue
  for(const b of rows)b.node.updateMatrix()
  const mid=proxy(cars.mid[i],rows.length,'Parked street',false)
  const far=proxy(farCars[i],rows.length,'Parked distant',true)
  // Preserve the authored profile and wheel detail in aerial views of
  // the small municipal lot. Collapse six materials to one per model.
  const lotCount=rows.filter(b=>b.node.userData.civicLot).length
  const lot=lotCount?proxy(cars[i],lotCount,'Parked municipal',true):null
  if(lot)lot.castShadow=true
  buckets.push({rows,mid,far,lot})
 }
 return ()=>{
  for(const {rows,mid,far,lot} of buckets){
   if(lot)lot.count=0
   mid.count=far.count=0
   for(const b of rows){
    const o=b.node
    if(b.disabled){o.visible=false;continue}
    const d=cam.position.distanceToSquared(o.position)
    // The lot carries two concentric rows more than street parking. Start
    // instancing past the adjacent bays and keep the entire 60 m-high
    // survey shot in one tier instead of revealing a ring of proxies.
    const civic=lot&&o.userData.civicLot
    o.visible=d<(scene.userData.webBudget?12*12:civic?16*16:32*32)
    if(o.visible||d>(scene.userData.webBudget?250*250:550*550)||!view.vehicle(o.position))continue
    if(d>48*48&&!civic&&scene.userData.parkedHidden?.(o.position,cam))continue
    const out=civic&&d<(scene.userData.webBudget?32*32:80*80)?lot:d<(scene.userData.webBudget?52*52:civic?112*112:76*76)?mid:far
    out.setMatrixAt(out.count++,o.matrix)
   }
   for(const m of [mid,far,lot]){
    if(!m)continue
    m.visible=m.count>0
    if(m.visible)m.instanceMatrix.needsUpdate=true
   }
  }
 }
}
