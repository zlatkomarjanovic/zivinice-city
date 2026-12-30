// Shared placement for landmark_* kit assets: distance LODs, crisp canvas
// signs (from the asset's `signs` extras), lit interiors at night, and
// hiding of the old stand-ins only when the asset really loaded.
export function landmarkKit(city){
 const {T,scene,kit}=city
 const items=[],glows=[],signMats=[]
 let night=0
 function canvasSign(s){
  const px=512,h=Math.max(64,Math.round(px*s.h/s.w)),c=document.createElement('canvas')
  c.width=px;c.height=h
  const g=c.getContext('2d')
  g.fillStyle=s.bg;g.fillRect(0,0,px,h)
  if(s.k){
   if(s.k==='bih'){g.fillStyle=s.fg;g.beginPath();g.moveTo(px*.28,0);g.lineTo(px*.82,0);g.lineTo(px*.82,h);g.closePath();g.fill();g.fillStyle='#fff';for(let i=0;i<8;i++){g.beginPath();g.arc(px*(.24+i*.04),h*(.06+i*.115),px*.013,0,7);g.fill()}}
   else{g.fillStyle='#fff';g.fillRect(0,0,px,h);g.fillStyle='#1d4f9a';g.fillRect(0,0,px*.12,h);g.fillStyle='#1d4f9a';g.font=`bold ${h*.2}px Arial`;g.textAlign='center';g.fillText('ŽIVINICE',px*.58,h*.54)}
  }
  else{
  const lines=s.t.split('\n')
  let size=h*.64/lines.length*(lines.length>1?1.15:1)
  g.font=`bold ${size}px Arial, Helvetica, sans-serif`
  const wide=Math.max(...lines.map(l=>g.measureText(l).width))
  if(wide>px*.92){size*=px*.92/wide;g.font=`bold ${size}px Arial, Helvetica, sans-serif`}
  g.fillStyle=s.fg;g.textAlign='center';g.textBaseline='middle'
  lines.forEach((l,i)=>g.fillText(l,px/2,h/2+(i-(lines.length-1)/2)*size*1.1+size*.04))
  }
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
  const m=new T.MeshStandardMaterial({map,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.06,roughness:.55,metalness:0,side:s.k?T.DoubleSide:T.FrontSide})
  signMats.push(m)
  const mesh=new T.Mesh(new T.PlaneGeometry(s.w,s.h),m)
  mesh.position.set(s.x,s.z,-s.y);mesh.rotation.y=s.r
  return mesh
 }
 // hide: old meshes to switch off once the asset is in. dist: LOD switch distances.
 function place(name,x,y,z,yaw=0,{hide=[],dist=[0,130,330],signDist=170}={}){
  if(!kit?.has(name))return null
  try{
   const holder=new T.Group(),lod=new T.LOD(),signs=new T.Group()
   holder.name=name;holder.position.set(x,y,z);holder.rotation.y=yaw
   const levels=[0,1,2].map(i=>{try{return kit.get(name,i)}catch{return null}}).filter(Boolean)
   levels.forEach((o,i)=>{
    o.traverse(m=>{
     if(m.isMesh&&m.material&&!Array.isArray(m.material)&&m.material.emissiveIntensity>0&&m.material.emissive.getHex()!==0&&!m.material.map){
      if(!m.material.userData.landmarkGlow){
       const c=m.material.clone();c.userData.landmarkGlow=true;c.color.setHex(0xd9cfba);glows.push(c);m.material=c
      }
     }
    })
    lod.addLevel(o,dist[Math.min(i,dist.length-1)])
   })
   let list=[]
   try{list=JSON.parse(levels[0].userData.signs||'[]')}catch{}
   for(const s of list)signs.add(canvasSign(s))
   holder.add(lod,signs)
   scene.add(holder)
   for(const m of hide){m.visible=false;m.userData.replaced=true}
   const item={holder,signs,signDist,x,z}
   items.push(item)
   return holder
  }catch(e){console.error('[civic]',name,e)}
  return null
 }
 // Collapse the base-mesh triangles of an old stand-in inside a rotated box
 // (frame angle yaw about (x,z); u along the front, v outward; heights above the ground)
 function retire(boxes,above=.25){
  const {chunks,ground}=city
  for(const [bx,bz,yaw,u0,u1,v0,v1] of boxes){
   const c=Math.cos(yaw),s=Math.sin(yaw),r=Math.hypot(u1-u0,v1-v0)
   for(const [mesh,sphere] of chunks){
    if(!sphere||Math.hypot(sphere.center.x-bx,sphere.center.z-bz)>sphere.radius+r)continue
    const a=mesh.geometry.attributes.position,p=a.array;let changed=false
    for(let j=0;j<p.length;j+=9){
     const x=(p[j]+p[j+3]+p[j+6])/3,y=(p[j+1]+p[j+4]+p[j+7])/3,z=(p[j+2]+p[j+5]+p[j+8])/3
     const dx=x-bx,dz=z-bz,u=dx*c+dz*s,v=dz*c-dx*s
     if(u>u0&&u<u1&&v>v0&&v<v1&&y-ground(x,z)>above){p.copyWithin(j+3,j,j+3);p.copyWithin(j+6,j,j+3);changed=true}
    }
    if(changed){a.needsUpdate=true;mesh.geometry.computeBoundingSphere()}
   }
  }
 }
 // Share one glow material per asset instance of the preset.
 function tick(px,pz){
  const sy=scene.userData.sunDirection?.y??1
  const n=Math.min(1,Math.max(0,(.12-sy)/.28))
  if(n!==night){
   night=n
   for(const m of glows){m.emissiveIntensity=.05+n*1.5;m.color.setHex(n>.5?0x2a2114:0xd9cfba)}
   for(const m of signMats)m.emissiveIntensity=.06+n*.5
  }
  for(const it of items)it.signs.visible=Math.hypot(px-it.x,pz-it.z)<it.signDist+60
 }
 return {place,tick,retire}
}
