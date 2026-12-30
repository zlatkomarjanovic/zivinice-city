import {glslNoise} from './pbr.js'
// Local CC0 scans. See surface-scans.md for sources and processing.
// Install once after daylight() so the injected code can use streetPoint,
// share submerged-area masks and leave all probe/river/interior hooks intact.
const scans=['zvSlabs','zvTar','zvRender','zvAggregate']
const stoneKeys=new Set(['stone','cement','dust','limestone','ivoryStone','arcadeStone'])
const wallKeys=new Set(['trim','peach','civic','mint','ivory','cream','pink','white','apricot','blue'])

function bind(material,id,change){
 const previous=material.onBeforeCompile,prior=material.customProgramCacheKey()
 material.userData.scannedSurface=id
 material.customProgramCacheKey=()=>prior+'/scans3/'+id
 material.onBeforeCompile=function(shader,renderer){
  previous.call(this,shader,renderer)
  change(shader)
 }
 material.needsUpdate=true
}

// Six slab pitches per scan, eight in the old generated atlas. Keep existing
// joint spacing on the boulevard, individual approaches and shared walkways.
// Convert the warm scanned aggregate to the locally observed light grey.
// Retain fine colour variation while avoiding the scan's brown cast.
function slabs(m,tex,grime){
 m.map=tex.zvSlabs
 m.normalMap=tex.zvSlabs_nor
 m.roughnessMap=tex.zvSlabs_rough
 m.roughness=1
 m.normalScale.set(.77,.77)
 bind(m,'slab',s=>{
  if(grime)s.fragmentShader=glslNoise+s.fragmentShader
  s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
    #include <map_fragment>
    vec3 zvRaw=sampledDiffuseColor.rgb*vec3(4.1,4.93,6.14);
    float zvLight=dot(zvRaw,vec3(.2126,.7152,.0722));
    vec3 zvNeutral=mix(vec3(zvLight),zvRaw,.23);
    diffuseColor.rgb=diffuse*vec3(.93,.89,.81)*clamp(zvNeutral,.21,1.48);
    ${grime?`
    // Foot traffic, tyre dust and weather: broad tone drift, dark joints
    // collecting dirt, and occasional stained slabs.
    vec2 zvW=streetPoint.xz;
    float zvT=mtFbm(zvW*.07+1.7);
    float zvSlab=mtHash(floor(vec2(zvW.x*.944-zvW.y*.33,zvW.x*.33+zvW.y*.944)/.44));
    diffuseColor.rgb*=mix(.78,1.03,zvT)*mix(.94,1.04,zvSlab)*mix(vec3(1.),vec3(.9,.86,.78),smoothstep(.55,.85,mtFbm(zvW*.31+4.)));
    `:''}
  `)
 })
}

const tar=`
 // Fresh aggregate and worn tarmac transition in world space even when a
 // carriageway crosses multiple meshes or the road UV starts a new span.
 vec2 zvSite=streetPoint.xz;
 vec2 zvUV=vec2(zvSite.x,-zvSite.y)/2.1;
 float zvPatch=patchNoise(zvSite*.042)+.23*patchNoise(zvSite*.29);
 float zvMix=.17+.59*smoothstep(.4,.8,zvPatch);
 vec3 zvFresh=texture2D(zvAlbedo,zvUV).rgb;
 vec3 zvFibre=texture2D(zvSlopes,zvUV).rgb*2.-1.;
 float zvMatte=texture2D(zvRough,zvUV).g;
 // Apply only a ratio here so vertex colours, street markings, bridge
 // darkening and the coverage of standing water remain in the final BRDF.
 vec3 zvRatio=clamp((zvFresh*1.38+.023)/(sampledDiffuseColor.rgb+.023),vec3(.36),vec3(2.29));
 diffuseColor.rgb*=mix(vec3(1.),zvRatio,zvMix);
 vec3 zvBump=vec3(zvFibre.x,0.,-zvFibre.y);
 vec3 zvNew=normalize(nonPerturbedNormal+mat3(viewMatrix)*zvBump*1.49);
 normal=normalize(mix(normal,zvNew,zvMix*zvDry));
 roughnessFactor=mix(roughnessFactor,zvMatte,zvMix*zvDry);
 // Sun-bleached warm grey tarmac with soft, irregular repair patches,
 // fine cracks and a little oil. All in world space.
 {
  vec2 zvP=zvSite;
  float zvBleach=mtFbm(zvP*.012+5.);
  diffuseColor.rgb*=vec3(1.66,1.6,1.5)*mix(.86,1.12,zvBleach);
  // Repairs: long soft blobs with ragged edges, only mildly darker.
  float zvRep=mtFbm(zvP*vec2(.07,.15)+vec2(3.,9.)+.6*vec2(mtNoise(zvP*.5),mtNoise(zvP*.5+4.)));
  float zvPatch=smoothstep(.56,.68,zvRep)*smoothstep(.45,.6,mtNoise(zvP*.021+2.));
  diffuseColor.rgb*=mix(1.,.8,zvPatch*zvDry);
  roughnessFactor=mix(roughnessFactor,.95,zvPatch*.5);
  float zvCr=abs(mtNoise(zvP*vec2(.9,1.3)+vec2(4.,9.))-.5)+.012*mtNoise(zvP*13.);
  float zvCrack=(1.-smoothstep(.0,.014,zvCr))*smoothstep(.55,.72,mtFbm(zvP*.045+3.));
  diffuseColor.rgb*=1.-.55*zvCrack;
  float zvOil=smoothstep(.62,.8,mtFbm(zvP*.34+21.))*step(.6,mtHash(floor(zvP/17.)));
  diffuseColor.rgb*=1.-.32*zvOil;
  roughnessFactor=mix(roughnessFactor,.4,zvOil*.4*zvDry);
 }
`

function masonry(cast,home,physical){
 return `
 // A wall instance can be 18 metres long and 12 cm thick. Select a
 // projection per face, avoiding stretch from the unit-box UVs. Treat the
 // sampled perturbation as a surface gradient in the chosen world plane.
 vec3 zvN=inverseTransformDirection(nonPerturbedNormal,viewMatrix);
 vec3 zvAxes=abs(zvN);
 bool zvUp=zvAxes.y>max(zvAxes.x,zvAxes.z);
 vec3 zvU=(zvUp||zvAxes.z>=zvAxes.x)?vec3(1.,0.,0.):vec3(0.,0.,-1.);
 vec3 zvV=zvUp?vec3(0.,0.,-1.):vec3(0.,1.,0.);
 vec2 zvUV=vec2(dot(streetPoint,zvU),dot(streetPoint,zvV))/${cast?'1.23':'1.8'};
 vec3 zvPigment=texture2D(zvAlbedo,zvUV).rgb;
 vec2 zvSlope=texture2D(zvSlopes,zvUV).rg*2.-1.;
 vec3 zvGradient=zvSlope.x*zvU+zvSlope.y*zvV;
 zvGradient-=zvN*dot(zvGradient,zvN);
 float zvWeight=1.-smoothstep(17.,51.,length(vViewPosition));
 ${home?`
  // The painted residential atlas also carries sash windows. Exclude the
  // jambs and glass from the plaster so curtains keep their smooth finish.
  vec2 zvTile=abs(fract(vMapUv)-vec2(.5,.525));
  zvWeight*=smoothstep(0.,.012,max(zvTile.x-.286,zvTile.y-.248));
 `:''}
 vec3 zvTone=zvPigment*${cast?'vec3(2.05,2.13,2.94)':'vec3(2.36,2.38,2.49)'};
 diffuseColor.rgb*=mix(vec3(1.),clamp(zvTone,${cast?'.41,1.51':'.86,1.14'}),zvWeight*${cast?'.69':'.5'});
 normal=normalize(normal+mat3(viewMatrix)*zvGradient*zvWeight*${cast?'.44':'.38'});
 ${physical?'roughnessFactor=mix(roughnessFactor,texture2D(zvRough,zvUV).g,.47*zvWeight);':''}
 ${cast?'diffuseColor.rgb=diffuseColor.rgb*vec3(1.75,1.7,1.6)+.03;':''}
 `
}

function project(m,tex,id,home){
 const asphalt=id==='zvTar'
 const physical=m.isMeshStandardMaterial
 bind(m,id+(home?'-bay':''),s=>{
  // Preserve derivative evaluation order for the original wet film. The
  // added slope vanishes in puddles rather than making their reflection boil.
  const dry=s.fragmentShader.includes('float surfaceWet=')?'1.-surfaceWet':'1.'
  const code=asphalt?'float zvDry='+dry+';\n'+tar:masonry(id==='zvAggregate',home,physical)
  s.uniforms.zvAlbedo={value:tex[id]}
  s.uniforms.zvSlopes={value:tex[id+'_nor']}
  if(physical)s.uniforms.zvRough={value:tex[id+'_rough']}
  // The standard and Lambert implementations both resolve normals before
  // evaluating lighting. No new vertex attributes or draw calls are needed.
  s.fragmentShader=(asphalt?glslNoise:'')+'uniform sampler2D zvAlbedo,zvSlopes,zvRough;\n'+s.fragmentShader
    .replace('#include <emissivemap_fragment>',code+'\n#include <emissivemap_fragment>')
 })
}

export function surfaces(city){
 let n=0
 try{n=legacy(city)}catch(e){console.error('[materials] scans',e)}
 try{n+=world(city)}catch(e){console.error('[materials] world',e)}
 return n
}
function legacy({scene,mats,tex}){
 // Standalone builds made without the optional scans retain generated paving.
 if(scans.some(id=>!tex[id]||!tex[id+'_nor']||!tex[id+'_rough']))return 0
 const slab=mats.bulevarStone?.map
 for(const suffix of ['','_nor','_rough'])tex['zvSlabs'+suffix].repeat.setScalar(8/6)
 let count=0
 function apply(m,key,name){
  if(!m||m.userData?.scannedSurface||!(m.isMeshStandardMaterial||m.isMeshLambertMaterial))return
  if(slab&&m.map===slab&&m.isMeshStandardMaterial)slabs(m,tex,!!m.userData.bakedStreet)
  else if(!m.userData.bakedStreet)return
  else if(tex.asphalt_02&&m.map===tex.asphalt_02&&m.isMeshStandardMaterial)project(m,tex,'zvTar',false)
  else if(name==='Kerbstones'||key==='curb'||stoneKeys.has(key)||m.map&&m.map===tex.centre_concrete)
   project(m,tex,'zvAggregate',false)
  else if(wallKeys.has(key)||m.map&&(m.map===tex.white_plaster_02||m.map===tex.kuca_stucco))
   project(m,tex,'zvRender',!!m.map&&wallKeys.has(key))
  else return
  count++
 }
 for(const [key,m] of Object.entries(mats))apply(m,key)
 scene.traverse(o=>{if(o.isMesh)apply(o.material,o.material?.userData?.cityFinish,o.name)})
 return count
}

// ---------------------------------------------------------------------------
// World-space layers for the ordinary city: ground cover, roofs and walls.
// Everything is driven by streetPoint (world metres), so neighbouring
// buildings differ, nothing repeats visibly and the result is independent of
// the mesh UVs. Needs the sets from pbr-sources.json; without them the
// previous look stays.
const ground=`
 vec2 mtS=streetPoint.xz;
 vec3 mtGa=texture2D(mtC0,mtS/2.).rgb,mtGb=texture2D(mtC0,mat2(.8,.6,-.6,.8)*mtS/5.3+.37).rgb;
 float mtL=sqrt(dot(mtGa,vec3(.3,.59,.11))*dot(mtGb,vec3(.3,.59,.11)));
 // Mown green with lighter and darker patches. The scan supplies blade-scale
 // luminance, world noise supplies the colour, so the hue is never a tile.
 float mtP1=mtFbm(mtS*.037+1.3),mtP2=mtFbm(mtS*.17+6.),mtP3=mtNoise(mtS*1.9);
 // Late summer grass reflects about a tenth of the light and leans to olive.
 vec3 mtGreen=mix(vec3(.070,.096,.024),vec3(.115,.126,.038),mtP1);
 mtGreen=mix(mtGreen,vec3(.080,.106,.036),smoothstep(.55,.8,mtP2)*.7);
 float mtDry=smoothstep(.62,.85,mtFbm(mtS*.021+2.))*DRY;
 mtGreen=mix(mtGreen,vec3(.2,.17,.092),mtDry*.5);
 vec3 mtG=mtGreen*(mtL*2.4+.06)*mix(.82,1.15,mtP3);
 float mtBare=smoothstep(.7,.88,mtFbm(mtS*.09+9.))*BARE;
 mtG=mix(mtG,vec3(.2,.15,.1)*(.5+mtL*3.),mtBare*.55);
 mtG*=TONE;
 STRIPE
 diffuseColor.rgb=mtG;
`
const groundNormal=`
 {
  vec2 mtNa=texture2D(mtN0,mtS/2.).rg*2.-1.;
  vec2 mtNb=texture2D(mtN0,mat2(.8,.6,-.6,.8)*mtS/5.3+.37).rg*2.-1.;
  float mtFade=1.-smoothstep(10.,70.,length(vViewPosition));
  normal=normalize(normal+mat3(viewMatrix)*vec3(mtNa.x+mtNb.x,0.,-(mtNa.y+mtNb.y))*.3*mtFade);
  roughnessFactor=mix(roughnessFactor,clamp(mtResponse(mtS/2.).g,.68,1.),.66);
 }
`
const roof=`
 vec3 mtF=normalize(cross(dFdx(streetPoint),dFdy(streetPoint))+1e-6);
 float mtUp=mtF.y;
 vec3 mtT=normalize(vec3(-mtF.z,0.,mtF.x)+vec3(1e-4,0.,0.));
 vec3 mtD=cross(mtF,mtT);
 vec2 mtUV=mtUp>.93?streetPoint.xz:vec2(dot(streetPoint,mtT),dot(streetPoint,mtD));
 vec2 mtS=streetPoint.xz;
 vec3 mtRa=texture2D(mtC0,mtUV/2.5).rgb,mtRb=texture2D(mtC1,mtUV/1.5).rgb;
 float mtLa=dot(mtRa,vec3(.3,.59,.11)),mtLb=dot(mtRb,vec3(.3,.59,.11));
 // Roof class by region: red, orange, brown, new dark concrete tile.
 float mtCls=mtNoise(mtS*.052+13.);
 float mtSh=mtNoise(mtS*.071+5.);
 vec3 mtTone=vec3(1.0,.62,.5);
 mtTone=mix(mtTone,vec3(1.1,.74,.5),smoothstep(.36,.4,mtCls));
 mtTone=mix(mtTone,vec3(.95,.62,.5),smoothstep(.58,.62,mtCls));
 mtTone=mix(mtTone,vec3(.7,.47,.38),smoothstep(.76,.8,mtCls));
 mtTone=mix(mtTone,vec3(.33,.34,.37),smoothstep(.9,.93,mtCls));
 vec3 mtR=mix(mtRa,mtRb*1.2,smoothstep(.4,.6,mtSh)*.6)*mtTone*vec3(.78,.78,1.);
 mtR*=mix(.78,1.08,mtNoise(mtS*.047+2.))*mix(.88,1.1,mtFbm(mtS*.4));
 // Moss and soot on the shaded slopes and along the courses.
 float mtMoss=smoothstep(.62,.88,mtFbm(vec2(dot(mtS,mtT.xz),mtUV.y*.3)*.7+7.))*smoothstep(.4,-.4,mtF.z);
 mtR=mix(mtR,vec3(.2,.26,.12)*(.5+mtLa*2.),mtMoss*.55);
 mtR=mix(mtR,vec3(.2,.2,.21)*(.7+.6*mtFbm(mtS*.6)),smoothstep(.6,.93,mtUp)*FLATROOF);
 diffuseColor.rgb=mtR*ROOFTONE;
`
const roofNormal=`
 {
  vec2 mtNs=texture2D(mtN0,mtUV/2.5).rg*2.-1.;
  float mtFade=(1.-smoothstep(15.,90.,length(vViewPosition)))*(1.-smoothstep(.6,.93,mtUp)*FLATROOF);
  normal=normalize(normal+mat3(viewMatrix)*(mtNs.x*mtT+mtNs.y*mtD)*.7*mtFade);
  roughnessFactor=mix(roughnessFactor,clamp(mtResponse(mtUV/2.5).g,.45,1.),.72);
 }
`
const wall=`
 vec3 mtF=normalize(cross(dFdx(streetPoint),dFdy(streetPoint))+1e-6);
 float mtWall=1.-smoothstep(.35,.6,abs(mtF.y));
 float mtH=streetPoint.y-texture2D(landGrid,(streetPoint.xz*.05+210.5)/421.).r*21.25;
 vec2 mtS=streetPoint.xz;
 float mtAlong=dot(mtS,normalize(vec2(-mtF.z,mtF.x)+1e-5));
 float mtN1=mtNoise(mtS*.043+3.1),mtN2=mtNoise(mtS*.067+8.7),mtN3=mtFbm(mtS*.19);
 vec3 mtTint=mix(vec3(1.03,.97,.87),vec3(.92,.955,1.),smoothstep(.3,.7,mtN1));
 mtTint=mix(mtTint,vec3(1.,.9,.85),smoothstep(.62,.8,mtN2)*.7);
 vec3 mtW=mtTint*mix(.92,1.05,mtN3*.6+mtN2*.4);
 float mtSplash=1.-smoothstep(.25,1.15+.5*mtFbm(vec2(mtAlong*1.7,3.)),mtH);
 mtW*=mix(vec3(1.),vec3(.7,.66,.61),mtSplash*.55);
 mtW*=mix(1.,.88,1.-smoothstep(0.,.3,mtH));
 float mtStripe=mtNoise(vec2(mtAlong*7.3,mtH*.16+mtNoise(vec2(mtAlong*.9,1.))*3.));
 float mtRun=smoothstep(.58,.9,mtStripe)*smoothstep(.35,.8,mtNoise(vec2(mtAlong*.8,7.7)))*smoothstep(1.2,3.5,mtH);
 mtW*=1.-mtRun*(.12+.16*wetGround);
 mtW*=mix(1.,.95,smoothstep(.5,.9,mtFbm(vec2(mtAlong*.35,mtH*.45))));
 diffuseColor.rgb*=mix(vec3(1.),mtW,mtWall*WALLK);
 float mtTop=smoothstep(.5,.9,mtF.y)*ROOFGREY;
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.2,.2,.21)*(.7+.6*mtFbm(mtS*.6)),mtTop*.6);
`

function world({mats,pbr,scene}){
 if(!pbr?.maps)return 0
 const grass=pbr.maps('grass_lawn'),red=pbr.maps('roof_tile_red'),aged=pbr.maps('roof_tile_aged')
 let count=0
 const fill=(code,v)=>{for(const [k,x] of Object.entries(v))code=code.replaceAll(k,x);return code}
 function layer(m,id,sets,albedo,normal,freeMaps=false){
  if(!m||!m.userData.bakedStreet||m.userData.worldLayer)return
  m.userData.worldLayer=id
  // The scan replaces the legacy map, so free its texture units.
  if(freeMaps){m.map=null;m.normalMap=null;m.roughnessMap=null}
  bind(m,'world-'+id,s=>{
   let decl=glslNoise
   sets.forEach((set,i)=>{
    decl+=`uniform sampler2D mtC${i};uniform sampler2D mtN${i};\n`
    s.uniforms['mtC'+i]={value:set.col};s.uniforms['mtN'+i]={value:set.nor||set.col}
   })
   if(sets.length){
    // Both clay and lawn are dielectric. Sample the green channel in the
    // same projected coordinates as the relief, with no extra metal sampler.
    if(sets[0].arm){
     decl+='uniform sampler2D mtARM; vec3 mtResponse(vec2 uv){return texture2D(mtARM,uv).rgb;}\n'
     s.uniforms.mtARM={value:sets[0].arm}
    }else decl+='vec3 mtResponse(vec2 uv){return vec3(1.,.89,0.);}\n'
   }
   let f=decl+s.fragmentShader
   if(albedo)f=f.replace('#include <color_fragment>',albedo+'\n#include <color_fragment>')
   if(normal)f=f.replace('#include <emissivemap_fragment>',normal+'\n#include <emissivemap_fragment>')
   // Blades hide each other: a lawn has no mirror sheen against a low sun.
   if(id[0]==='g')f=f.replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\nmaterial.specularColor*=.2;material.specularF90*=.2;')
   s.fragmentShader=f
  })
  count++
 }
 // Ground cover. Standard shading lets the scan normals and roughness act.
 if(grass){
  const spec={
   grass:{DRY:'.5',BARE:'.6',TONE:'1.',STRIPE:''},
   park:{DRY:'.35',BARE:'.4',TONE:'1.05',STRIPE:''},
   pitch:{DRY:'.1',BARE:'.2',TONE:'1.1',STRIPE:'mtG*=mix(.9,1.08,step(.5,fract(dot(mtS,vec2(.866,.5))/4.)));'},
   forest:{DRY:'.4',BARE:'1.',TONE:'.62',STRIPE:''},
   field:{DRY:'1.',BARE:'.8',TONE:'1.',STRIPE:'mtG=mix(mtG,vec3(.24,.2,.125)*(mtL*2.2+.1),.3+.5*smoothstep(.35,.65,mtNoise(mtS*.006+3.)));'}
  }
  for(const [k,v] of Object.entries(spec))if(mats[k]?.isMeshStandardMaterial)layer(mats[k],'g'+k,[grass],fill(ground,v),groundNormal)
 }
 // Verges and lawns of single sites share the ground cover of the town, so a
 // meadow keeps one colour from the park to the motorway.
 if(grass&&scene)scene.traverse(o=>{
  const list=Array.isArray(o.material)?o.material:[o.material]
  for(const m of list)if(m?.userData?.cityFinish==='grass'&&m.isMeshStandardMaterial)layer(m,'gsite',[grass],fill(ground,{DRY:'.5',BARE:'.5',TONE:'1.',STRIPE:''}),groundNormal)
 })
 if(red&&aged){
  const roofs=['tile','rust','rowRed','rowWarm','rowBrown','orangeTile','olderTile','slateTile','tileRed']
  for(const k of roofs)if(mats[k]?.isMeshStandardMaterial)layer(mats[k],'r'+k,[red,aged],fill(roof,{ROOFTONE:k==='olderTile'?'.8':k==='slateTile'?'.7':'.95',FLATROOF:'.0'}),fill(roofNormal,{FLATROOF:'.0'}),true)
 }
 for(const k of ['flat','stucco0','stucco1','stucco2','stucco3','stucco4','stucco5','stucco6','stucco7','stucco8','stucco9','stucco10','workshop','hall'])
  if(mats[k])layer(mats[k],'w'+k,[],fill(wall,{ROOFGREY:k==='flat'?'1.':'0.',WALLK:'1.'}),null)
 for(const k of ['ivory','cream','apricot','white','pink','blue','civic','peach','mint','cement','dust'])
  if(mats[k])layer(mats[k],'w'+k,[],fill(wall,{ROOFGREY:'0.',WALLK:'.8'}),null)
 return count
}
