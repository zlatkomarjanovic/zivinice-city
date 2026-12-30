import {march,shadeSun} from './relief.js'

// A UV island per real face. Move duplicate vertices by their 3D coordinates,
// including the ones in the shadow pass. No split at the top/side seam.
export function cutStone(T,w,h,d,curve=0,detail=true){
 const n=detail?(curve?4:6):2
 const g=new T.BoxGeometry(w,h,d,n,n,n)
 const p=g.attributes.position,v=new T.Vector3(),inner=new T.Vector3()
 const low=new T.Vector3(-w/2,-h/2,-d/2).addScalar(.009),high=low.clone().negate()
 for(let i=0;i<p.count;i++){
  v.fromBufferAttribute(p,i)
  inner.copy(v).clamp(low,high)
  const chip=.0017*Math.sin(49*v.x+31*v.z)*Math.cos(64*v.y-28*v.z)+.0009*Math.sin(83*v.x-55*v.y)
  v.sub(inner).setLength(.0085+chip).add(inner)
  if(curve){
   const a=(v.x/w+.5)*curve,r=.851+v.z
   v.set(r*Math.cos(a),v.y+.065,-r*Math.sin(a))
  }
  p.setXYZ(i,v.x,v.y,v.z)
 }
 g.clearGroups()
 g.computeVertexNormals()
 g.computeBoundingBox()
 return g
}

// A small local scan surrogate. RG holds the slope, B mineral flecks, A height.
function chipMap(T){
 const n=128,b=new Uint8Array(n*n*4),z=new Float32Array(n*n)
 const at=(x,y)=>(x&127)+128*(y&127)
 let seed=1973
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 for(let i=0;i<n*n;i++){
  const x=i%n,y=i>>7,edge=Math.min(x,y,127-x,127-y)
  const vein=.5+.22*Math.cos(.28*x+.21*y+Math.sin(y*.2))+.16*Math.sin(.4*y-.31*x)
  z[i]=(.49+vein*.42+rand()*.11-(rand()<.036?.29:0))*(.36+.64*Math.min(1,edge/6))
  b[4*i+2]=Math.round(255*(.26+rand()*.4+.28*vein))
 }
 const slope=h=>Math.round(127.5+Math.max(-112,Math.min(112,h*128)))
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=at(x,y)
  b[i*4]=slope(z[at(x-1,y)]-z[at(x+1,y)])
  b[i*4+1]=slope(z[at(x,y-1)]-z[at(x,y+1)])
  b[i*4+3]=Math.round(255*z[i])
 }
 const tex=new T.DataTexture(b,n,n)
 tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;tex.needsUpdate=true
 return tex
}
export function masonry(T,color,reduced=false){
 const m=new T.MeshStandardMaterial({color,roughness:.83})
 if(reduced)return m
 const relief=chipMap(T)
 m.customProgramCacheKey=()=>'rock-bound-2'
 m.onBeforeCompile=s=>{
  s.uniforms.zvBlock={value:relief}
  s.vertexShader='varying vec2 zvFaceUv;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n zvFaceUv=uv;')
  s.fragmentShader=shadeSun(T,`
 varying vec2 zvFaceUv;
 uniform sampler2D zvBlock;
 float zvLevel;
 float zvDepth(vec2 st){return 1.-textureLod(zvBlock,st,zvLevel).a;}
 #define ZV_BOUNDED
 ${march}
 `+s.fragmentShader)
   .replace('#include <map_fragment>',`
    vec2 blockUv=zvFaceUv,ddx=dFdx(blockUv),ddy=dFdy(blockUv);
    vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition);
    vec3 nBlock=normalize(vNormal),aBlock=cross(py,nBlock),bBlock=cross(nBlock,px);
    float inv=1./max(abs(dot(px,aBlock)),1e-12);
    vec3 duBlock=(aBlock*ddx.x+bBlock*ddy.x)*inv,dvBlock=(aBlock*ddx.y+bBlock*ddy.y)*inv;
    vec2 metric=clamp(vec2(length(duBlock),length(dvBlock)),vec2(.1),vec2(14.));
    mat3 localBlock=mat3(duBlock/metric.x,dvBlock/metric.y,nBlock);
    zvLevel=log2(max(1.,128.*max(length(ddx),length(ddy))));
    float detail=(1.-smoothstep(4.,9.,length(vViewPosition)))*(1.-smoothstep(1.,3.6,zvLevel));
    if(detail>.001){
     vec3 sunBlock=vec3(0.);
     #if NUM_DIR_LIGHTS > 0
      sunBlock=directionalLights[0].direction*localBlock;
     #endif
     blockUv=zvRelief(blockUv,normalize(vViewPosition)*localBlock,sunBlock,.004*metric,detail);
    }
    vec4 chip=textureGrad(zvBlock,blockUv,ddx,ddy);
    diffuseColor.rgb*=.51+.57*chip.b+.23*chip.a;
   `)
   .replace('#include <normal_fragment_maps>',`
    normal=normalize(normal+localBlock*vec3((chip.rg-.5)*1.6,0.));
    roughnessFactor=clamp(roughnessFactor+.32*(.58-chip.b),.5,1.);
   `)
 }
 m.addEventListener('dispose',()=>relief.dispose())
 return m
}
