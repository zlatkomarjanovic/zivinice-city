// Shared by the walking world and tour. The source model and topology come
// from gater-blender.py. RTV Živinice 20220614_113459 shows the open frame,
// high crankshaft, dark side guides, curved supports and stepped concrete.
import {forms,placements} from './gater-parts.js'

// Tileable, deterministic cast pores, weather streaks and worn bare patches.
// All features are attached in model metres, so gear teeth and uprights
// have the same physical grain size even after nonuniform instancing.
function surfaces(T){
 const n=128,mask=n-1,count=n*n
 let seed=1904
 function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 const samples=Float32Array.from({length:count},random)
 const at=(x,y)=>((y&mask)*n+(x&mask))
 function noise(x,y,dx,dy=dx){
  const a=x%dx,b=y%dy,i=x-a,j=y-b
  const p=samples[at(i,j)],q=samples[at(i+dx,j)]
  const r=samples[at(i,j+dy)],s=samples[at(i+dx,j+dy)]
  return ((p*(dx-a)+q*a)*(dy-b)+(r*(dx-a)+s*a)*b)/(dx*dy)
 }
 const tint=new Uint8Array(count*4),orm=new Uint8Array(count*4),normal=new Uint8Array(count*4),stone=new Uint8Array(count*4)
 const height=new Float32Array(count)
 const sat=v=>Math.max(0,Math.min(1,v))
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=at(x,y),k=4*i,chips=samples[i],grain=noise(x,y,4),bleed=noise(x,y,4,32)
  const weather=.42*noise(x,y,16)+.21*grain+.21*bleed+.16*chips
  const pit=chips<.026 ? .38 : 0,oxide=sat((weather-.635)*6.1),exposed=sat((.355-weather)*5.5)
  const l=(.8+chips*.14-pit-oxide*.12+.24*(bleed-.5))
  const stoneL=255*sat(.735+.29*weather+.07*(chips-.5)-pit*.69)
  tint[k]=255*sat(l+.28*oxide)
  tint[k+1]=255*sat(l-.11*oxide)
  tint[k+2]=255*sat(l-.28*oxide)
  orm[k]=255*sat(1-pit-.21*oxide)
  orm[k+1]=255*sat(.46+.35*weather+.19*oxide-.28*exposed)
  orm[k+2]=255*sat(.58+.14*chips+.34*exposed-.5*oxide)
  stone[k]=stoneL;stone[k+1]=stoneL*.989;stone[k+2]=stoneL*.971
  tint[k+3]=stone[k+3]=orm[k+3]=normal[k+3]=255
  height[i]=weather+.17*chips-pit
 }
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const dx=height[at(x-1,y)]-height[at(x+1,y)],dy=height[at(x,y-1)]-height[at(x,y+1)]
  const k=4*at(x,y),inv=127/Math.hypot(dx,dy,1)
  normal[k]=128+dx*inv;normal[k+1]=128+dy*inv;normal[k+2]=128+inv
 }
 function tex(data,color=false){
  const t=new T.DataTexture(data,n,n)
  if(color)t.colorSpace=T.SRGBColorSpace
  t.wrapS=t.wrapT=T.RepeatWrapping
  t.generateMipmaps=true;t.anisotropy=4
  t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.needsUpdate=true
  return t
 }
 const packed=tex(orm),micro=tex(normal)
 const iron=new T.MeshStandardMaterial({vertexColors:true,map:tex(tint,true),normalMap:micro,normalScale:new T.Vector2(.51,.51),
  metalness:1,metalnessMap:packed,roughness:1,roughnessMap:packed,aoMap:packed,envMapIntensity:1.22})
 iron.color.setScalar(1.4)
 const base=new T.MeshStandardMaterial({vertexColors:true,map:tex(stone,true),normalMap:micro,normalScale:new T.Vector2(.31,.31),roughness:.88})
 return [iron,base]
}

// One stone draw and one metallic draw. Keep the small teeth and bolts
// at the tail of the shared buffers, so distant views skip those vertices
// without another allocation. The web view needs no Blender runtime.
export function gater(f,T,body){
 const group=new T.Group()
 const [x,y,z]=f.pt(0,0,0),[X,,Z]=f.pt(1,0,0)
 group.position.set(x,y,z);group.rotation.y=Math.atan2(z-Z,X-x)
 group.name='Stari gater · Konjuh 1904'
 body.add(group)
 const [iron,stone]=surfaces(T)
 const materials=[iron,stone]
 const color=new T.Color(),v=new T.Vector3(),w=new T.Vector3(),axis=new T.Vector3(),rot=new T.Quaternion()
 const m=new T.Matrix4(),parts=[[],[],[]],counts=[0,0,0]
 for(const item of placements){
  const [index,,layer]=item
  parts[layer].push(item)
  counts[layer]+=forms[index][1].length
 }
 const scratch=new Float32Array(Math.max(...forms.map(([p])=>p.length)))
 for(let layer=0;layer<2;layer++){
  const count=layer ? counts[2] : counts[0]+counts[1]
  const source=layer ? parts[2] : parts[0].concat(parts[1])
  const pos=new Float32Array(count*3),tint=new Uint8Array(count*3),tex=new Float32Array(count*2)
  let p=0,t=0
  for(const [index,rgb,,px,py,pz,sx,sy,sz,qx,qy,qz,qw] of source){
   const [points,elements]=forms[index]
   v.set(px,py,pz).multiplyScalar(.0001)
   w.set(sx,sy,sz).multiplyScalar(.0001)
   rot.set(qx,qy,qz,qw).normalize()
   m.compose(v,rot,w)
   for(let i=0;i<points.length;i+=3)v.fromArray(points,i).multiplyScalar(.0001).applyMatrix4(m).toArray(scratch,i)
   color.setHex(rgb)
   for(let i=0;i<elements.length;i+=3){
    const a=3*elements[i],b=3*elements[i+1],c=3*elements[i+2]
    v.fromArray(scratch,a);w.fromArray(scratch,b).sub(v);axis.fromArray(scratch,c).sub(v)
    axis.crossVectors(w,axis).normalize()
    const nx=Math.abs(axis.x),ny=Math.abs(axis.y),nz=Math.abs(axis.z)
    const side=nx>ny&&nx>nz,top=!side&&ny>nz
    const plane=side?2:0,across=top?2:1
    const scale=layer?1.24:2.56
    const occlusion=(.858+.14*axis.y)*255
    for(let j=0;j<3;j++){
     const q=elements[i+j]*3
     const light=occlusion*(layer&&scratch[q+1]<.2 ? .87 : 1)
     tint[p]=color.r*light;pos[p++]=scratch[q]
     tint[p]=color.g*light;pos[p++]=scratch[q+1]
     tint[p]=color.b*light;pos[p++]=scratch[q+2]
     tex[t++]=scratch[q+plane]*scale;tex[t++]=scratch[q+across]*scale
    }
   }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(pos,3))
  geo.setAttribute('color',new T.BufferAttribute(tint,3,true))
  geo.setAttribute('uv',new T.BufferAttribute(tex,2))
  geo.computeVertexNormals();geo.computeBoundingSphere()
  const obj=new T.Mesh(geo,materials[layer])
  obj.name=layer?'Gater · terrace':'Gater · cast iron'
  obj.castShadow=obj.receiveShadow=true
  if(!layer){
   const limited=new T.BufferGeometry()
   for(const [name,attr] of Object.entries(geo.attributes))limited.setAttribute(name,attr)
   limited.setDrawRange(0,counts[0])
   limited.boundingSphere=geo.boundingSphere
   const far=new T.Mesh(limited,iron)
   far.name='Gater · aerial'
   far.castShadow=far.receiveShadow=true
   const lod=new T.LOD()
   lod.position.y=3.2;obj.position.y=far.position.y=-3.2
   lod.addLevel(obj,0);lod.addLevel(far,54,.12)
   far.visible=false
   group.add(lod)
  }else group.add(obj)
 }
 return group
}
