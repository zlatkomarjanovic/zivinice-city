// Names of the small shops beside ADEN in Ulica Paše Gogića that the approved
// row of walk-end.js left without a sign. Read off the owner's walk film of
// September 2024 (Walk01, 39:34 to 40:04). Nothing of the row is replaced:
// these are boards in front of it. The unit positions follow the order in the
// film, to about 1.5 m along the street.
const X=83.39,Z=173.85,A=Math.atan2(-67.75,100.1),C=Math.cos(A),S=Math.sin(A)
export const shopSigns=[
 // u, v, turn, y centre, width, height, lines, ink, ground, hand lettering
 [60.0,-9.22,0,3.1,1.8,.52,['iNOVINE'],'#eef4fb','#1c5aa6',false],
 [60.95,-7.72,0,4.46,2.5,1.14,['boutique','Couture'],'#d8c3cf','#20222a',true],
 [65.9,-9.2,0,3.07,2.9,.66,['MJENJAČNICA'],'#20264a','#e3b322',false],
 [70.2,-5.66,0,4.28,3.2,.92,['Zlatar Begić'],'#fbf6e2','#c39417',true],
 [68.0,-8.95,Math.PI/2,4.32,2.3,.8,['SATOVI Begić'],'#33270f','#e0b02e',true]
]
export function districtShops({T,scene,ground}){
 const at=(u,v)=>[X+C*u-S*v,Z+S*u+C*v]
 const base=ground(...at(65,-7))
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=1024
 const c=canvas.getContext('2d'),row=1024/8
 const pos=[],uv=[],bodies=[],box=new T.Object3D(),col=new T.Color()
 shopSigns.forEach(([u,v,a,y,w,h,lines,ink,back,hand],i)=>{
  const top=i*row
  c.fillStyle=back;c.fillRect(0,top,1024,row)
  c.fillStyle=ink;c.textAlign='center';c.textBaseline='middle'
  // The board keeps its proportion: the cell is squeezed to the real width.
  c.save();c.translate(512,top);c.scale(1024/(w*row/h),1)
  const W=w*row/h
  if(lines.length===2){
   c.font='italic 600 34px Georgia';c.fillText(lines[0],0,30,W*.9)
   c.font='italic 700 62px Georgia';c.fillText(lines[1],0,84,W*.9)
  }else{c.font=hand?'italic 700 74px Georgia':'800 84px Arial';c.fillText(lines[0],0,row*.53,W*.92)}
  c.restore()
  const s=Math.sin(a),k=Math.cos(a),p=(x,q,z)=>{const U=u+k*x-s*z,V=v+s*x+k*z,[mx,mz]=at(U,V);return [mx,base+q,mz]}
  for(const [l,m] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
   pos.push(...p(w*(l-.5),y+h*(m-.5),.062))
   uv.push(.002+.996*l,1-(top+1+(1-m)*(row-2))/1024)
  }
  const part=(hex,x,q,z,W,H,D)=>{box.position.set(...p(x,q,z));box.rotation.set(0,-A-a,0);box.scale.set(W,H,D);box.updateMatrix();bodies.push([box.matrix.clone(),hex])}
  part(0x3b3528,0,y,0,w+.09,h+.09,.1)
  // stays from the board back to the eave
  if(y>3.6)for(const x of [-.36,.36])part(0x8d9294,x*w,y-h*.32,-.4,.035,.035,.72)
 })
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals()
 const face=new T.Mesh(g,new T.MeshStandardMaterial({map,roughness:.6,emissiveMap:map,emissive:0x323232}))
 face.receiveShadow=true
 const back=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial({roughness:.7}),bodies.length)
 bodies.forEach(([m,hex],i)=>{back.setMatrixAt(i,m);back.setColorAt(i,col.setHex(hex))})
 back.castShadow=back.receiveShadow=true;back.computeBoundingSphere()
 const group=new T.Group();group.name='Paše Gogića · natpisi radnji';group.add(face,back);scene.add(group)
 return group
}
