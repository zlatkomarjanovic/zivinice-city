// Shared physically based material library for the city and the asset kit.
// Texture sets live in ../Assets/PBR as <name>_col.jpg, <name>_nor.jpg
// (OpenGL convention) and <name>_arm.jpg (R ambient occlusion, G roughness,
// B metalness). ../Assets/PBR/index.json records the physical tile size in
// metres, the source and the licence of every set. See PRODUCTION.md.
//
// Meshes that use these materials carry metric UVs: one UV unit is one metre.
//
// Every material handed out is patched once (before any hook registered
// through extend) with:
//   - stochastic tiling: two taps per map with per-region offsets, so the
//     repeat of a scan is not recognisable from the air or along a street.
//     Scans with joints (structured) stay put or move by whole units (bond)
//   - a tint that is the colour of the surface: the scan is divided by its own
//     mean and only adds its pattern
//   - world-space macro variation of albedo (stains, ageing, colour drift)
//   - a procedural close-range detail bump in metres, fading out by 10 m
//   - a working per-material environment intensity (three ignores
//     material.envMapIntensity when scene.environment is used)
// Panes get a patch of their own: a clear dielectric whose mirror image does not
// fade with the opacity of the glass.
// The patch works with InstancedMesh and leaves the program key open for the
// hooks of the render and raytrace workstreams.
import {lazyPicture} from './engine/lazy-picture.js'

// GLSL shared with surfaces.js. Names are prefixed mt to stay clear of the
// helpers injected by daylight.js (grain3, patchNoise).
export const glslNoise=`
float mtHash(vec2 p){vec3 a=fract(p.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float mtNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mtHash(i),mtHash(i+vec2(1.,0.)),f.x),mix(mtHash(i+vec2(0.,1.)),mtHash(i+vec2(1.,1.)),f.x),f.y);}
float mtFbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*mtNoise(p);p=p*2.03+17.1;a*=.5;}return s*1.0667;}
vec2 mtPlane(vec3 p,vec3 n){vec3 a=abs(n);if(a.y>max(a.x,a.z))return p.xz;if(a.x>a.z)return p.zy;return p.xy;}
`
export const glslLib=glslNoise+`
struct MtAnti{vec2 offA;vec2 offB;float w;vec2 dx;vec2 dy;};
MtAnti mtG;
vec4 mtArm;
void mtAnti(vec2 uv){
 float n=mtNoise(uv*.33+3.7)*.6+mtNoise(uv*.093+11.)*.4;
 float idx=clamp(n*1.9-.3,0.,.999)*8.;
 float i=floor(idx);
 mtG.w=smoothstep(.2,.8,fract(idx));
 mtG.offA=sin(vec2(3.,7.)*i)*1.3;
 mtG.offB=sin(vec2(3.,7.)*(i+1.))*1.3;
 mtG.dx=dFdx(uv);mtG.dy=dFdy(uv);
}
vec4 mtFetch(sampler2D s,vec2 uv){
 return mix(textureGrad(s,uv+mtG.offA,mtG.dx,mtG.dy),textureGrad(s,uv+mtG.offB,mtG.dx,mtG.dy),mtG.w);
}
vec3 mtBump(vec3 N,vec3 pos,float h,float k){
 vec3 sx=dFdx(pos),sy=dFdy(pos);
 float hx=dFdx(h),hy=dFdy(h);
 vec3 r1=cross(sy,N),r2=cross(N,sx);
 float det=dot(sx,r1);
 vec3 g=sign(det)*(hx*r1+hy*r2);
 return normalize(abs(det)*N-k*g);
}
`

// Untextured finishes. Every key here is available even before any scan
// has been downloaded, so modules can rely on them.
// Metals are bare (1) or painted (0), there is nothing between.
const presets={
 glass:{color:0x8ea4ae,roughness:.05,metalness:0,transparent:true,opacity:.5},
 glass_dark:{color:0x151e23,roughness:.05,metalness:0,transparent:true,opacity:.82},
 glass_car:{color:0x0e1417,roughness:.05,metalness:0,transparent:true,opacity:.74},
 chrome:{color:0xd9dde0,roughness:.1,metalness:1},
 steel:{color:0xa9aeb2,roughness:.36,metalness:1},
 aluminium:{color:0xc3c7ca,roughness:.42,metalness:1},
 iron_black:{color:0x1c1d1f,roughness:.55,metalness:0},
 rubber:{color:0x141414,roughness:.92,metalness:0},
 plastic:{color:0xd8d8d4,roughness:.5,metalness:0},
 pvc_white:{color:0xf1f1ee,roughness:.36,metalness:0},
 paint:{color:0xffffff,roughness:.5,metalness:0,physical:{clearcoat:.5,clearcoatRoughness:.22}},
 paint_gloss:{color:0xffffff,roughness:.2,metalness:0,physical:{clearcoat:1,clearcoatRoughness:.06}},
 emissive_warm:{color:0x2a2114,roughness:.6,metalness:0,emissive:0xffc57a,emissiveIntensity:1.6},
 emissive_cool:{color:0x1a2026,roughness:.6,metalness:0,emissive:0xd8ecff,emissiveIntensity:1.6}
}
// Clear panes. mirror: reflectance face on, .143 for the four faces of double
// glazing and .077 for the two of a car window. film: the part of the colour that
// dust and coating scatter back, the rest of the colour only dims what is behind.
const panes={glass:{mirror:.143,film:.28},glass_dark:{mirror:.143,film:.15},glass_car:{mirror:.077,film:.12}}
// Flat stand-ins used when a named scan is missing from the build, so a
// module never breaks because a texture has not landed yet.
const standIn={asphalt:0x3b3c3e,concrete:0x9b9a94,plaster:0xe4ded2,brick:0x9c5a43,roof:0x9a4a35,wood:0x7b5a3c,metal:0x8d9296,grass:0x55733a,soil:0x5d4a37,gravel:0x8c867b,stone:0xa7a59f,paver:0xb4b5b3,tile:0xcfcac0,bark:0x4d4135,leaf:0x4f7a35,rust:0x7a4326,fabric:0x8a8f96}

// Detail bump and macro variation strength by material family. A scan can
// override with "detail" or "macro" in pbr-sources.json.
function family(name,d){
 const metal=(d?.metal??0)>0
 const smooth=/plaster|tile_porcelain/.test(name)
 return {
  detail:d?.detail??(metal?.3:smooth?.45:name.startsWith('bark')?.5:1),
  macro:d?.macro??(metal?.55:name.startsWith('bark')?.6:1)
 }
}

// A tint is the colour of the finished surface, so the scan must not darken it a
// second time. These tints of finished landmarks were matched to photographs with
// the scan as a filter over the paint. They keep it.
const matched={
 plaster_white:'b5bfc6 cfcdc3 d8a23e e3a590 e6e0cf e9b9a4 efe2ba',
 plaster_painted:'aacdb9 d8cdb9 e8c9a6 e8e4da 8a4a3c d9d9d4 a9acab b3262d',
 concrete_weathered:'8d8f89 d9d6ce e3dfd6',concrete:'8e8d88 8e8b85 d9d6cc cdbfa0',paver_grey:'a67a63 8a8784 b58f80 9a948a',
 metal_painted:'dcdedd d8a444 3a4242 1f7653 1d3f78 1e57a8 2e3033 b9bdbf',
 river_stones:'8f8f8c',roof_tile_red:'7a3b2c',leaf_litter:'3f6a34 587c3c',fabric_awning:'16644f',metal_corrugated:'6f7b82'
}
const luminance=c=>.2126*c[0]+.7152*c[1]+.0722*c[2]
// What a scan and a tint make together: the colour to multiply with, the mean the
// scan is divided by (null leaves the scan as it is) and how much of its pattern
// stays. tint and mean are linear.
export function finishOf(name,tint,mean,hex=''){
 const plain={tint:tint||[1,1,1],mean:null,contrast:1}
 if(!tint||!mean||Math.min(...tint)>.985||hex&&matched[name]?.includes(hex))return plain
 const l=luminance(tint)
 // Bare timber is never this bright: the tint was meant to lighten a dark scan.
 if(/^wood_(planks|natural)$/.test(name)&&l>.5)return plain
 // Fresh white paint outdoors, more would outshine the sky.
 const k=Math.min(1,.72/Math.max(l,1e-4))
 return {tint:tint.map(v=>v*k),mean,contrast:name==='metal_painted'?.35:/^(plaster|wood|facade)/.test(name)?.7:.85}
}

// lazy: a scan is fetched when something that uses it is drawn for the first time.
export function createPBR(T,data,decode,reduced=false,{lazy=false}={}){
 const index=data?.index||{},images=data?.images||{}
 const shared=new Map(),cache=new Map(),warned=new Set(),hooks=[]
 const aniso=reduced?4:8
 const grey=(r,g,b)=>{
  if(typeof document==='undefined')return undefined
  const c=document.createElement('canvas');c.width=c.height=1
  const x=c.getContext('2d');x.fillStyle=`rgb(${r},${g},${b})`;x.fillRect(0,0,1,1);return c
 }
 // Decode lazily. A material can be handed out before its maps arrive, so
 // each map starts as a neutral 1x1 image instead of black.
 function texture(file,srgb,repeat){
  const key=file+'@'+repeat
  if(shared.has(key))return shared.get(key)
  // One WebGL source per scan. Sampler transforms remain per material.
  const family=shared.get(file+'@views')
  if(family){
   const t=family[0].clone()
   t.repeat.setScalar(repeat);family.push(t);shared.set(key,t)
   return t
  }
  const t=new T.Texture(file.endsWith('_nor')?grey(128,128,255):file.endsWith('_arm')?grey(255,200,0):grey(128,128,124))
  t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=aniso;t.flipY=false
  t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.repeat.setScalar(repeat)
  if(t.image)t.needsUpdate=true
  shared.set(key,t)
  const views=[t]
  shared.set(file+'@views',views)
  if(lazy&&t.image){
   lazyPicture(t,()=>decode(images[file]).then(p=>{images[file]=null;return p}))
   return t
  }
  decode(images[file]).then(picture=>{
   const show=image=>{
    for(const view of views)view.dispose()
    t.image=image
    for(const view of views)view.needsUpdate=true
   }
   show(picture.image);images[file]=null
   // A file that failed is grey for now and comes in later (app.js, decode).
   picture.userData.arrived=show
  }).catch(error=>console.warn('[startup] picture '+file,error))
  return t
 }
 const bare=v=>v<.6?0:1
 const has=name=>!!index[name]||!!presets[name]
 // Raw shared maps of a scan at one repeat per unit, for modules that project
 // them in a shader (surfaces.js). A set that is not in the build gives null.
 function maps(name){
  const d=index[name]
  if(!d||images[name+'_col']===undefined)return null
  return {
   col:texture(name+'_col',true,1),
   nor:images[name+'_nor']!==undefined?texture(name+'_nor',false,1):null,
   arm:images[name+'_arm']!==undefined?texture(name+'_arm',false,1):null,
   size:d.size||1,
   // Linear mean colour, to turn the scan into a pattern: col / mean.
   mean:d.mean||null,
   structured:!!d.structured
  }
 }

 // One patch per material, installed before any extend hook. The chunk
 // rewrites run last (sealed below) so hooks that target the usual
 // #include tokens keep working on top of them.
 function patch(m,textured,env,detail,macro,finish,bond,mirror=0){
  const u={mtEnv:{value:env},mtDetail:{value:detail},mtMacro:{value:macro}}
  if(textured)Object.assign(u,{mtMean:{value:new T.Vector4(...(finish.mean||[1,1,1]),finish.mean?finish.contrast:0)},mtBond:{value:new T.Vector2(...bond)}})
  if(mirror)u.mtMirror={value:mirror}
  m.userData.mt=u
  const key='pbr6'+(textured?'t':mirror?'g':'p')
  m.customProgramCacheKey=()=>key
  const C=T.ShaderChunk
  const swap=(f,name,edit)=>f.replace('#include <'+name+'>',edit(C[name]))
  function finalize(shader){
   let f=shader.fragmentShader
   if(textured){
    const uv=m.map?'vMapUv':m.normalMap?'vNormalMapUv':m.roughnessMap?'vRoughnessMapUv':''
    f=f.replace('#include <map_fragment>',`
      ${uv?`mtAnti(${uv});
      // Joints meet only when a scan stays where it is or moves by whole units.
      if(mtBond.x>0.){mtG.offA=floor(mtG.offA*mtBond+.5)/mtBond;mtG.offB=floor(mtG.offB*mtBond+.5)/mtBond;}
      else if(mtBond.x<0.)mtG.offA=mtG.offB=vec2(0.);`:''}
      #ifdef USE_MAP
       vec4 mtCa=textureGrad(map,vMapUv+mtG.offA,mtG.dx,mtG.dy),mtCb=textureGrad(map,vMapUv+mtG.offB,mtG.dx,mtG.dy);
       // Favour the brighter tap in the seam so contrast survives the blend.
       mtG.w=smoothstep(.2,.8,mtG.w-.1*(mtCa.r+mtCa.g+mtCa.b-mtCb.r-mtCb.g-mtCb.b));
       vec4 mtC=mix(mtCa,mtCb,mtG.w);
       if(mtMean.a>0.)mtC.rgb=mix(vec3(1.),min(mtC.rgb/mtMean.rgb,vec3(2.5)),mtMean.a);
       diffuseColor*=mtC;
       // Soil, ageing and bleaching drift over tens of metres, not per tile.
       vec3 mtFlat=normalize(cross(dFdx(mtWorld),dFdy(mtWorld))+1e-6);
       vec2 mtP=mtPlane(mtWorld,mtFlat);
       float mtTone=mix(.8,1.16,mtFbm(mtP*.052+4.3))*mix(.93,1.07,mtNoise(mtP*.37+9.1));
       diffuseColor.rgb*=mix(1.,mtTone,mtMacro);
       diffuseColor.rgb*=mix(vec3(1.),vec3(1.05,1.,.93),mtMacro*(mtNoise(mtP*.021+2.)-.5)*1.1);
      #endif`)
    f=swap(f,'roughnessmap_fragment',c=>c.replace('texture2D( roughnessMap, vRoughnessMapUv )','(mtArm=mtFetch(roughnessMap,vRoughnessMapUv))'))
    f=swap(f,'metalnessmap_fragment',c=>c.replace('texture2D( metalnessMap, vMetalnessMapUv )','mtFetch(metalnessMap,vMetalnessMapUv)'))
    f=swap(f,'aomap_fragment',c=>c.replace('texture2D( aoMap, vAoMapUv ).r','MT_AO(vAoMapUv)'))
    f=swap(f,'normal_fragment_maps',c=>c.replace(/texture2D\( normalMap, vNormalMapUv \)/g,'mtFetch(normalMap,vNormalMapUv)')+`
     {
      float mtNear=(1.-smoothstep(1.2,10.,length(vViewPosition)))*mtDetail;
      if(mtNear>.003){
       vec3 mtN=normalize(cross(dFdx(mtWorld),dFdy(mtWorld))+1e-6);
       vec2 mtQ=mtPlane(mtWorld,mtN);
       float mtH=mtNoise(mtQ*9.3)*.55+mtNoise(mtQ*31.)*.3+mtNoise(mtQ*83.)*.15;
       normal=mtBump(normal,-vViewPosition,mtH,.0105*mtNear);
      }
     }`)
   }
   if(mirror)f=f.replace('#include <lights_physical_fragment>',`#include <lights_physical_fragment>
    material.specularColor=vec3(mtMirror);material.specularF90=1.;`)
   // Blending would fade the mirror image with the opacity of the pane. Only the
   // film on the glass is faded, and what is mirrored hides what lies behind.
   .replace('#include <opaque_fragment>',`{
     float mtF=mtMirror+(1.-mtMirror)*pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),5.);
     float mtA=1.-(1.-diffuseColor.a)*(1.-mtF);
     outgoingLight=max(outgoingLight-totalDiffuse*(1.-diffuseColor.a),vec3(0.))/max(mtA,.01);
     diffuseColor.a=mtA;
    }
    #include <opaque_fragment>`)
   f=f.replace('#include <lights_fragment_maps>',`#include <lights_fragment_maps>
    #if defined( RE_IndirectDiffuse )
     iblIrradiance*=mtEnv;
    #endif
    #if defined( RE_IndirectSpecular )
     radiance*=mtEnv;
    #endif`)
   shader.fragmentShader=`uniform float mtEnv,mtDetail,mtMacro;${textured?'uniform vec4 mtMean;uniform vec2 mtBond;':mirror?'uniform float mtMirror;':''}
    varying vec3 mtWorld;
    #ifdef USE_ROUGHNESSMAP
     #define MT_AO(uv) mtArm.r
    #else
     #define MT_AO(uv) mtFetch(aoMap,uv).r
    #endif
    ${textured?glslLib:''}
    `+f
  }
  m.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,u)
   shader.vertexShader='varying vec3 mtWorld;\n'+shader.vertexShader.replace('#include <project_vertex>',`
    vec4 mtLocal=vec4(transformed,1.);
    #ifdef USE_INSTANCING
     mtLocal=instanceMatrix*mtLocal;
    #endif
    mtWorld=(modelMatrix*mtLocal).xyz;
    #include <project_vertex>`)
  }
  m.userData.mtFinalize=finalize
  seal(m)
 }
 // Keep the chunk rewrite outermost after every hook.
 function seal(m){
  const core=m.onBeforeCompile,finalize=m.userData.mtFinalize
  m.userData.mtCore=core
  m.onBeforeCompile=function(shader,renderer){core.call(this,shader,renderer);finalize(shader)}
 }
 function hooked(hook,m,name,d){
  m.onBeforeCompile=m.userData.mtCore
  hook(m,name,d)
  seal(m)
 }

 // name      a key of index.json or of the presets above
 // color     optional tint multiplied over the albedo, any THREE colour value
 // scale     optional multiplier of the physical tile size (default 1)
 // side, transparent, opacity, roughness, metalness, envMapIntensity,
 // normalScale, emissive, emissiveIntensity override the defaults
 // detail    0 to 2, strength of the close-range bump (default per family)
 // macro     0 to 2, strength of the world-space tone variation
 function get(name,opts={}){
  const key=name+'|'+JSON.stringify(opts)
  if(cache.has(key))return cache.get(key)
  const d=index[name]
  let m
  if(d){
   const repeat=1/((d.size||1)*(opts.scale||1))
   const asked=opts.color??d.tint,tint=asked===undefined?null:new T.Color(asked),finish=finishOf(name,tint?.toArray(),d.mean,tint?.getHexString())
   const metal=bare(opts.metalness??d.metal??0)
   const p={name,color:new T.Color().fromArray(finish.tint),roughness:opts.roughness??d.rough??1,metalness:metal}
   if(images[name+'_col']!==undefined)p.map=texture(name+'_col',true,repeat)
   if(images[name+'_nor']!==undefined){p.normalMap=texture(name+'_nor',false,repeat);p.normalScale=new T.Vector2().setScalar(opts.normalScale??d.normal??1)}
   if(images[name+'_arm']!==undefined){
    const arm=texture(name+'_arm',false,repeat)
    p.roughnessMap=arm;p.aoMap=arm;p.aoMapIntensity=d.ao??1
    if(metal)p.metalnessMap=arm
   }
   m=new T.MeshStandardMaterial(p)
   const fam=family(name,d)
   patch(m,true,opts.envMapIntensity??d.env??.8,opts.detail??fam.detail,opts.macro??fam.macro,finish,d.bond||(d.structured?[-1,-1]:[0,0]))
  }else{
   const base=presets[name]
   if(!base&&!warned.has(name)){warned.add(name);console.warn('PBR material not in this build, using a flat stand-in:',name)}
   const guess=Object.keys(standIn).find(k=>name.includes(k))
   const {physical,...plain}=base||{},pane=panes[name]
   const init={name,roughness:.82,metalness:0,color:guess?standIn[guess]:0x9a9a96,...plain}
   m=physical?new T.MeshPhysicalMaterial({...init,...physical}):new T.MeshStandardMaterial(init)
   if(opts.color!==undefined)m.color.set(opts.color)
   for(const k of ['roughness','emissiveIntensity'])if(opts[k]!==undefined)m[k]=opts[k]
   if(opts.metalness!==undefined)m.metalness=bare(opts.metalness)
   // Aluminium in a dark colour is powder coated.
   if(name==='aluminium'&&opts.metalness===undefined&&luminance(m.color.toArray())<.1)m.metalness=0
   // Callers describe the film by the metalness that used to hide it.
   if(pane){m.metalness=0;m.color.multiplyScalar(opts.metalness===undefined?pane.film:1-opts.metalness)}
   if(opts.emissive!==undefined)m.emissive.set(opts.emissive)
   patch(m,false,pane?1:opts.envMapIntensity??1,0,0,null,null,pane?.mirror)
  }
  m.envMapIntensity=m.userData.mt.mtEnv.value
  if(opts.side!==undefined)m.side=opts.side
  if(opts.transparent!==undefined)m.transparent=opts.transparent
  if(opts.opacity!==undefined){m.opacity=opts.opacity;m.transparent=opts.opacity<1}
  if(m.transparent)m.depthWrite=false
  m.userData.pbr=name
  for(const hook of hooks)hooked(hook,m,name,d)
  cache.set(key,m)
  return m
 }
 // Renderer integration (probe light, wetness, anti-tiling) registers here and
 // is applied to every material, including those created earlier.
 function extend(hook){hooks.push(hook);for(const m of cache.values())hooked(hook,m,m.userData.pbr,index[m.userData.pbr])}
 return {get,has,extend,maps,index,presets,materials:()=>[...cache.values()]}
}
