import {thinLeaves} from './foliage.js'
import {gustGLSL,treeDepth,treeBlow} from './tree-cards.js'

// Hedges, flower beds and shrubs. They share the gusts of the trees.
// The cloud density field samples upwind, so visible motion is towards -X,+Z.
// Project the bend onto each tree's own axes to undo random planting yaw.
export function bend(leaf,shrub=false){
 return `
 mat4 windFrame=modelMatrix;
 #ifdef USE_INSTANCING
 windFrame*=instanceMatrix;
 #endif
 vec2 windRoot=windFrame[3].xz;
 vec2 windDir=vec2(-.943,.333);
 float phase=dot(windRoot,windDir);
 float wave=uT*.73-phase*.185;
 float gust=zvGust(windFrame[3].xyz,uT);
 float heightWind=clamp(position.y,0.,16.);
 float amount=${shrub?'heightWind*.028':'heightWind*heightWind*.00135'};
 vec2 drift=windDir*amount*gust*(.67+.47*sin(1.89*wave+heightWind*.24));
 vec2 localWind=vec2(dot(windFrame[0].xz,drift),dot(windFrame[2].xz,drift));
 transformed.xz+=localWind*inversesqrt(max(.00001,dot(windFrame[0].xyz,windFrame[0].xyz)));
 ${leaf?'transformed+=gust*min(1.,heightWind*1.6)*vec3(.018,.013,.015)*sin(position.zxy*3.8+vec3(3.6,4.3,3.2)*uT+wave);':''}
 `
}

const depths=new WeakMap()
export function movingDepth(T,mesh,time,leaf,shrub=false){
 const m=mesh.material
 if(!depths.has(m)){
  const d=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:m.map,alphaTest:m.alphaTest,side:m.side})
  d.customProgramCacheKey=()=>'canopyDepth3'+leaf+shrub
  d.onBeforeCompile=s=>{
   s.uniforms.uT=time;s.uniforms.zvWindy=treeBlow
   s.vertexShader='uniform float uT;\n'+gustGLSL+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>'+bend(leaf,shrub))
  }
  depths.set(m,d)
 }
 mesh.customDepthMaterial=depths.get(m)
}

export function barkFinish(T,m,pbr){
 const maps=pbr?.maps?.(/pine|spruce/.test(m.name)?'bark_pine':/birch/.test(m.name)?'bark_birch':'bark_oak')
 if(!maps||!m.isMeshStandardMaterial)return
 m.normalMap=maps.nor;m.normalScale=new T.Vector2(.53,.53)
 m.roughnessMap=maps.arm;m.roughness=.98;m.metalness=0
 m.aoMap=maps.arm;m.aoMapIntensity=.42
}

const configured=new WeakSet()
export function animatePlant(T,mesh,time,pbr,shrub=false){
 const m=mesh.material
 if(!time||!m||Array.isArray(m))return
 // Kit trees are dressed by tree-cards.js, wind and light included.
 if(m.userData.treeKit){if(m.name==='leaf_tree')mesh.customDepthMaterial=treeDepth();return}
 const leaf=shrub||/^leaf_/.test(m.name)
 if(!leaf&&!/^treebark/.test(m.name))return
 movingDepth(T,mesh,time,leaf,shrub)
 if(configured.has(m))return
 configured.add(m)
 if(!leaf)barkFinish(T,m,pbr)
 else if(m.map){m.map.anisotropy=4;m.roughness=.83;m.metalness=0}
 const old=m.onBeforeCompile,key=m.customProgramCacheKey()
 m.customProgramCacheKey=()=>key+'canopy4'+leaf+shrub
 m.onBeforeCompile=(s,r)=>{
  old.call(m,s,r)
  s.uniforms.uT=time;s.uniforms.zvWindy=treeBlow
  s.vertexShader='uniform float uT;\n'+gustGLSL+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>'+bend(leaf,shrub))
  if(leaf&&m.map){
   thinLeaves(T,s)
   s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    roughnessFactor=clamp(.92-.38*leafY,.56,.94);`)
  }
 }
 m.needsUpdate=true
}
