// Understorey around the three guy wires. Seed from existing trees and
// reject hard surfaces, the tower footing, walls and paved factory plots.
function towerGrove(T,scene,trees,exposed,blocked,ground,site){
 const p=[],uv=[],color=[],idx=[]
 let seed=17889
 const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const {sin,cos,hypot}=Math
 for(const [cx,cz] of trees){
  if(hypot(cx+411.37,cz+452.67)>42)continue
  for(let i=0;i<17;i++){
   const a=rnd()*Math.PI*2,r=.48+4*rnd()
   const x=cx+cos(a)*r,z=cz+sin(a)*r
   if(hypot(x+411.37,z+452.67)<1.74||!exposed(x,z)||blocked(x,z)||site.paved(x,z))continue
   const y=ground(x,z)-.036,h=.2+.84*rnd()**2
   const tint=.7+.65*rnd()
   for(let j=0;j<9;j++){
    const t=j*2.4+a,l=h*(.55+.55*rnd()),dx=cos(t)*l,dz=sin(t)*l
    const k=p.length/3
    for(let v=0;v<=4;v++){
     const b=v/4,width=.083*(1-b*b)
     for(const s of [-1,1]){
      p.push(x+dx*(.04+b*b*.44)+s*width*sin(t),y+l*b*(1.27-.44*b),z+dz*(.04+b*b*.44)-s*width*cos(t))
      color.push((.036+b*.135)*tint,(.054+b*.186)*tint,.017+b*.022)
      uv.push((s+1)/2,b)
     }
     if(v<4){
      const u=k+v*2
      idx.push(u,u+1,u+2,u+2,u+1,u+3)
     }
    }
   }
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setAttribute('color',new T.Float32BufferAttribute(color,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(idx);g.computeVertexNormals()
 const plants=new T.Mesh(g,new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true}))
 plants.name='Konjuh · podrast'
 plants.receiveShadow=true
 scene.add(plants)
 return plants
}
