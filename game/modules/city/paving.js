// The boulevard, forecourts and footways share the same atlas and 44 cm joints.
// Align in world coordinates so seams survive chunk boundaries.
export const slabPitch=3.52
export function stoneUV(x,z){
  return [(.944*x-.33*z)/slabPitch,-(.33*x+.944*z)/slabPitch]
}
export function boulevardStone(T,mats){
  if(mats.bulevarStone)return mats.bulevarStone
  let seed=48128
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  const slab=new Uint8Array(1024*1024*4)
  const tint=Array.from({length:64},()=>Math.floor(194+46*random()))
  // Soft bevels and flecks in the casting. Keep the stone and grout neutral.
  for(let j=0;j<1024;j++)for(let i=0;i<1024;i++){
    const k=(j*1024+i)*4,x=i%128,z=j%128
    const face=tint[8*Math.floor(i/128)+Math.floor(j/128)]
    const rim=(x===0||z===0)?.52:x===127||z===127?.38:x===126||z===126?.19:0
    const cloud=Math.sin(i*.082+1.4*Math.cos(j*.056))+Math.sin(j*.137+i*.053)
    const grit=cloud*2.45+(random()-.5)*13+(random()>.94?(random()-.66)*52:0)
    const l=Math.min(252,Math.round(face*(1-rim)+106*rim+(x===1||z===1?9:0)+grit))
    slab[k]=l;slab[k+1]=l+1;slab[k+2]=l+2;slab[k+3]=255
  }
  const paving=new T.DataTexture(slab,1024,1024)
  paving.flipY=true;paving.generateMipmaps=true;paving.needsUpdate=true
  paving.minFilter=T.LinearMipmapLinearFilter;paving.magFilter=T.LinearFilter
  paving.wrapS=paving.wrapT=T.RepeatWrapping
  paving.anisotropy=8;paving.colorSpace=T.SRGBColorSpace
  // Match normal bevels to the grout. A normal from staggered brick would
  // give spurious seams perpendicular to the real joint under raking light.
  const bytes=new Uint8Array(1024*1024*4)
  const edge=n=>n===1?-62:n===2?-20:n===125?20:n===126?62:0
  for(let j=0;j<1024;j++)for(let i=0;i<1024;i++){
    const k=(j*1024+i)*4
    bytes[k]=128+edge(i%128)+Math.round((random()-.5)*9)
    bytes[k+1]=128-edge(j%128)+Math.round((random()-.5)*9)
    bytes[k+2]=255;bytes[k+3]=255
  }
  const normalMap=new T.DataTexture(bytes,1024,1024)
  normalMap.flipY=true;normalMap.generateMipmaps=true
  normalMap.minFilter=T.LinearMipmapLinearFilter;normalMap.magFilter=T.LinearFilter
  normalMap.wrapS=normalMap.wrapT=T.RepeatWrapping
  normalMap.anisotropy=8;normalMap.needsUpdate=true
  return mats.bulevarStone={map:paving,normalMap,normalScale:new T.Vector2(.65,.65),roughness:.82,envMapIntensity:.53}
}
export function dressPaving(T,mats){
  const palette=boulevardStone(T,mats)
  for(const key of ['path','square','plaza']){
    const m=mats[key]
    if(!m)continue
    Object.assign(m,palette,{roughnessMap:null})
    // 0xd9dce0 burned out to white at noon: these sheets carry no vertex tone like the footways do.
    m.color.setHex(0x8f908c)
    m.needsUpdate=true
  }
}
