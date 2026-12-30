// Trees of the town: one leaf atlas, one bark array, one light model.
//
//   0 to about 27 m   LOD0, folded sprays and real twigs     (mesh pools)
//   to about 85 m     LOD1, a thousand triangles             (mesh pools)
//   beyond            two triangles with a photographed tree (tiles of cards)
//
// The levels cross-fade with complementary dither, so nothing pops. The pools
// hold only what the camera sees and are refilled in place, without allocation.
// Every tree has a card, the near ones too: turned to the sun it is what the far
// shadow windows see. LOD1 on a hidden layer throws the shadows near the viewer.
// Pictures and table come from ../Assets/Kit/tree_atlas.glb (prepare-impostors.mjs).
import * as T from 'three'
import {zvYear,yearPars} from './sky-year.js'

const HIDDEN=31,TILE=1024,CELL=32,CROWN=.62,LEAFY=.60
const still={value:0}
let wind=still,atlas=null
// Strength of the wind for everything that asks zvGust: 1 on a fair day, follows
// weather.values.wind (submit below). Bind it as zvWindy wherever gustGLSL is used.
export const treeBlow={value:1}
// The season of the leaves: 0 green, 1 full autumn (yellow, brown and thinner). It
// follows the state Magla, which stands for October and November. A module that wants
// to rule it sets treeSeason.hold to a number, null gives it back. The bare crowns and
// the snow of Zima hang on the weather uniform, see weather-trees.js.
export const treeSeason={value:0,hold:null}
const EVER=/cypress|juniper|pine|spruce|thuja/

// ---- atlas ----------------------------------------------------------------
// Takes the pictures out of the kit model. Mips are pictures of their own, see
// prepare-impostors.mjs, so the thin leaves keep their coverage at a distance.
export function treeAtlas(kit,{reduced=false,time}={}){
 if(time)wind=time
 if(atlas||!kit?.has?.('tree_atlas'))return atlas
 const pics=new Map(),scene=kit.models.get('tree_atlas').scene
 scene.traverse(o=>{if(o.isMesh&&o.material.map)pics.set(o.material.name.replace('treeatlas_',''),o.material.map.image)})
 const chain=(name,from)=>{const out=[];for(let i=from;pics.has(name+i);i++)out.push(pics.get(name+i));return out}
 const picture=(levels,srgb)=>{
  const t=new T.Texture(levels[0]);t.flipY=false;t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace
  if(levels.length>1){t.mipmaps=levels;t.generateMipmaps=false}
  t.minFilter=T.LinearMipmapLinearFilter;t.anisotropy=reduced?2:4;t.needsUpdate=true
  // Once on the GPU the decoded picture is 100 MB of memory for nothing.
  t.onUpdate=()=>{for(const p of levels)p.close?.();t.onUpdate=null}
  return t
 }
 // Bark repeats around the trunk, which an atlas cannot do: one array layer each.
 const array=(name,size,srgb)=>{
  const list=chain(name,0),canvas=document.createElement('canvas');canvas.width=canvas.height=size
  const g=canvas.getContext('2d',{willReadFrequently:true}),data=new Uint8Array(size*size*4*list.length)
  list.forEach((p,i)=>{g.clearRect(0,0,size,size);g.drawImage(p,0,0,size,size);data.set(g.getImageData(0,0,size,size).data,i*size*size*4);p.close?.()})
  const t=new T.DataArrayTexture(data,size,size,list.length)
  t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping
  t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=reduced?2:4;t.needsUpdate=true
  t.onUpdate=()=>{t.image.data=null;t.onUpdate=null}
  return t
 }
 for(const n of reduced?['leafcol0','cardcol0','leafnor0','cardnor0','cardbare0']:['leafnor1','cardnor1','cardbare1'])pics.get(n)?.close?.()
 const from=reduced?1:0,cards=scene.userData.cards,names=Object.keys(cards.trees),table=new Float32Array(names.length*7*4)
 names.forEach((n,v)=>{
  const {R,H,O=.13,rows}=cards.trees[n]
  rows.forEach(([x,y,w,h,hw,hh],r)=>{table.set([x,y,w,h],(v*7+r)*4);table.set([hw,hh],(v*7+3+r)*4)})
  table.set([R,H,O],(v*7+6)*4)
 })
 const card=new T.DataTexture(table,7,names.length,T.RGBAFormat,T.FloatType);card.needsUpdate=true
 atlas={
  leaf:picture(chain('leafcol',from),true),leafNormal:picture([pics.get('leafnor'+from)],false),
  card:picture(chain('cardcol',from),true),cardNormal:picture([pics.get('cardnor'+from)],false),
  // The wood of the far trees without leaves; an older atlas has none.
  cardBare:pics.has('cardbare'+from)?picture([pics.get('cardbare'+from)],false):null,
  bark:array('barkcol',reduced?512:1024,true),barkNormal:array('barknor',reduced?256:512,false),
  table:card,size:new T.Vector2(cards.w,cards.h),
  index:new Map(names.map((n,i)=>[n,i])),info:names.map(n=>cards.trees[n]),names
 }
 atlas.leaf.anisotropy=reduced?2:8
 return atlas
}

// ---- shading --------------------------------------------------------------
const NOISE='float zvNoise(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}\n'
// Light that comes through a leaf: yellower than what it reflects, strongest
// when the sun stands behind it. It passes the shadow test like any other.
const LIGHT=`
 vec3 zvThrough(vec3 n,vec3 v,vec3 l,vec3 flux,float leaf){
  float ahead=max(0.,-dot(v,l));
  float s=.09+.44*max(0.,-dot(n,l))+.42*ahead*ahead;
  return leaf*flux*(vec3(1.,1.02,.52)*s);
 }
`
// Leaves of a crown stand at every angle, so its sunny side takes about two
// thirds of what a wall there takes, and their wax adds a little plain daylight.
const HELD=`
  reflectedLight.directDiffuse+=directLight.color*zvLeaf*.0028*pow(max(0.,dot(geometryNormal,normalize(geometryViewDir+directLight.direction))),7.);
  directLight.color*=1.-.36*zvLeaf;`
const lights=(held='',first='')=>{
 const direct='RE_Direct( directLight, geometryPosition,'
 return T.ShaderChunk.lights_fragment_begin.replaceAll(direct,`${first}
  reflectedLight.directDiffuse+=diffuseColor.rgb*RECIPROCAL_PI*zvThrough(geometryNormal,geometryViewDir,directLight.direction,directLight.color,zvLeaf);${held}
  ${direct}`)
}
// Sky light falls off into the crown. Lambert materials do not see the sky
// picture that lights the rest of the town, the factor makes up for it.
const sky=gain=>'#include <aomap_fragment>\n reflectedLight.indirectDiffuse*='+gain+';'
const SKY=sky('mix(.92,1.55,zvOpen)')
// What a crown gets in the shade comes from the blue sky and through many leaves.
// Bark is lit by the ground and the walls around it and keeps its own colour.
// Snow keeps the colour of the sky it gets, and lights the boughs above it (weather-trees.js).
const SHADE=sky('mix(mix(mix(1.18,1.62,zvOpen)*vec3(1.),1.72*vec3(.88,1.02,1.28),zvLeaf),vec3(1.22),zvFrost)*(1.+zvGlow)')+`
 if(zvLeaf<.5)reflectedLight.indirectDiffuse=mix(vec3(dot(reflectedLight.indirectDiffuse,vec3(.3,.6,.1))),reflectedLight.indirectDiffuse,.45);`

// The same light for other thin plants: grass, clover. Their shader sets zvOpen.
export function leafLight(s,leaf='1.'){
 s.fragmentShader=LIGHT+s.fragmentShader.replace('#include <lights_fragment_begin>',lights().replaceAll('zvLeaf',leaf)).replace('#include <aomap_fragment>',SKY)
}

// What autumn does to a leaf. own: 0 to 1, a tree turns earlier or later than the next.
const TURN=`
 uniform float zvSeason;
${yearPars}
 vec3 zvTurn3(vec3 c,float own,float spot,float k){
  // One tree is bare gold while the next still has half of its green, first at the rim.
  float light=dot(c,vec3(.26,.65,.09)),turn=smoothstep(0.,1.,k*1.42-own*.72*min(1.,k*1.6)-.34*spot),kind=fract(own*7.3);
  vec3 hue=mix(mix(vec3(1.72,1.30,.26),vec3(1.66,1.02,.24),smoothstep(.25,.6,kind)),vec3(1.62,.74,.24),smoothstep(.72,.95,kind));
  // Spring: fresh green, and one tree in four stands in blossom, white or pale pink.
  c=mix(c,light*vec3(1.22,1.24,.34),.45*zvYear.z);
  float flower=zvYear.z*step(.74,fract(own*13.7))*step(.38,spot);
  c=mix(c,mix(vec3(.80,.77,.72),vec3(.78,.55,.60),step(.5,fract(own*31.1)))*(.55+light*1.2),flower);
  return mix(c,light*(1.30+.35*spot)*mix(hue,vec3(1.18,.78,.40),spot*spot*.7),turn*.94);
 }
`
export const gustGLSL=`
 uniform float zvWindy;
 // Strength of the wind at a place, 0 to 1. Everything that moves asks here.
 float zvGust(vec3 root,float t){
  float run=dot(root.xz,vec2(-.943,.333));
  return zvWindy*(.52+.30*sin(t*.41-run*.085)+.18*sin(t*.97+root.x*.13-run*.05));
 }
`
// Wind. The trunk hardly moves, a limb swings as a whole with its own phase and
// the leaves at its end tremble. Gusts travel over the ground, so neighbours
// answer one after the other. a: phase, give, flutter; root: world position.
export const windGLSL=gustGLSL+`
 vec3 zvWind(vec3 a,vec3 p,vec3 root){
  vec2 to=vec2(-.943,.333);
  float t=zvTime,gust=zvGust(root,t);
  float own=a.x*6.2831853+root.x*.7+root.z*.9;
  float h=max(p.y,0.);
  float trunk=h*h*.00019*(.7+.5*sin(t*.83+root.x*.3+root.z*.2));
  float limb=a.y*(.10+.20*sin(t*(1.05+a.x*.6)+own));
  vec3 move=vec3(to.x,0.,to.y)*(trunk+limb)*gust;
  move.y+=a.y*.10*gust*sin(t*(1.45+a.x*.4)+own*1.7);
  move+=a.z*gust*.030*sin(t*vec3(4.3,5.1,3.7)+p.zxy*2.4+own);
  return move;
 }
`
const place=`
 vec3 zvRoot=vec3(modelMatrix[3].xyz);mat3 zvTurn=mat3(modelMatrix);
 #ifdef USE_INSTANCING
  zvRoot=(modelMatrix*vec4(instanceMatrix[3].xyz,1.)).xyz;zvTurn=mat3(modelMatrix)*mat3(instanceMatrix);
 #endif
 vec3 zvMove=zvWind(_wind.xyz,position,zvRoot);
 // Into the tree's own axes, whatever its yaw and size.
 transformed+=vec3(dot(zvTurn[0],zvMove)/dot(zvTurn[0],zvTurn[0]),dot(zvTurn[1],zvMove)/dot(zvTurn[1],zvTurn[1]),dot(zvTurn[2],zvMove)/dot(zvTurn[2],zvTurn[2]));`

let solid=null,solidDepth=null
// The material of LOD0 and LOD1: leaves and bark in one draw.
export function treeMaterial(){
 if(solid||!atlas)return solid
 const m=solid=new T.MeshLambertMaterial({map:atlas.leaf,normalMap:atlas.leafNormal,alphaTest:.5,side:T.DoubleSide})
 m.name='leaf_tree';m.userData.treeKit=true
 m.customProgramCacheKey=()=>'zvTree8'
 m.onBeforeCompile=s=>{
  s.uniforms.zvTime=wind;s.uniforms.zvWindy=treeBlow;s.uniforms.zvSeason=treeSeason;s.uniforms.zvYear=zvYear;s.uniforms.zvBark={value:atlas.bark};s.uniforms.zvBarkNormal={value:atlas.barkNormal}
  s.vertexShader='attribute vec4 _crown;attribute vec4 _wind;attribute float zvFade;varying vec4 vCrown;varying float vLayer,vFade,vOwn;uniform float zvTime;\n'+windGLSL+s.vertexShader
   .replace('#include <normal_vertex>',`#include <normal_vertex>
    vec3 zvC=_crown.xyz;
    #ifdef USE_INSTANCING
     mat3 zvIm=mat3(instanceMatrix);zvC=zvIm*(zvC/vec3(dot(zvIm[0],zvIm[0]),dot(zvIm[1],zvIm[1]),dot(zvIm[2],zvIm[2])));
    #endif
    vCrown=vec4(normalMatrix*zvC,_crown.w);vLayer=_wind.w*255.;vFade=zvFade;`)
   .replace('#include <begin_vertex>','#include <begin_vertex>\n'+place+'\n vOwn=fract(zvRoot.x*.371+zvRoot.z*.613);')
  s.fragmentShader='precision highp sampler2DArray;uniform sampler2DArray zvBark,zvBarkNormal;varying vec4 vCrown;varying float vLayer,vFade,vOwn;\n'+NOISE+LIGHT+TURN+s.fragmentShader
   .replace('#include <map_fragment>',`
    // 0 draws all, up to 1 this share of the pixels, above 1 the others.
    if(vFade>0.){float d=zvNoise(gl_FragCoord.xy);if(vFade<=1.?d>=vFade:d<vFade-1.)discard;}
    float zvLeaf=vLayer>200.?1.:0.,zvOpen=clamp(vCrown.w,0.,1.),zvFrost=0.,zvGlow=0.;
    vec2 zvX=dFdx(vMapUv),zvY=dFdy(vMapUv);vec4 zvTexel;vec3 zvN;
    // 0 where single leaves show, 1 where a leaf is smaller than a pixel.
    float zvBlur=smoothstep(.0008,.0042,max(length(zvX),length(zvY)));
    if(zvLeaf>.5){
     // Coarse mips melt the gaps between leaves. The temporal pass averages many
     // jittered frames, so far sprays may read a finer mip than their size asks.
     float zvSharp=mix(.70,.40,zvBlur);
     zvTexel=textureGrad(map,vMapUv,zvX*zvSharp,zvY*zvSharp);
     if(zvTexel.a<.5)discard;
     // Seen from its edge a flat shoot is a rope of stretched leaves: thin it out.
     vec3 zvFlat=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));
     if(abs(dot(zvFlat,normalize(vViewPosition)))<.13+.07*zvNoise(gl_FragCoord.yx+vec2(17.,5.)))discard;
     zvTexel.a=1.;
     zvN=textureGrad(normalMap,vMapUv,zvX,zvY).xyz*2.-1.;
    }else{
     vec3 at=vec3(vMapUv,floor(vLayer+.5));
     zvTexel=textureGrad(zvBark,at,zvX,zvY);
     zvN=vec3(textureGrad(zvBarkNormal,at,zvX,zvY).xy*2.-1.,0.);zvN.z=sqrt(max(.06,1.-dot(zvN.xy,zvN.xy)));
     zvOpen*=.35+.65*zvTexel.a;zvTexel.a=1.;
    }
    // The low sun already turns leaves yellow: keep their own colour quiet.
    zvTexel.rgb=mix(vec3(dot(zvTexel.rgb,vec3(.26,.65,.09))),zvTexel.rgb,mix(1.,.86,zvLeaf));
    if(zvLeaf>.5&&zvSeason+zvYear.z>.01&&vMapUv.y<.75){
     float spot=fract(sin(dot(floor(vMapUv*vec2(44.,88.)),vec2(12.9898,78.233)))*43758.547);
     if(spot<.42*zvSeason*(.5+vOwn))discard;
     zvTexel.rgb=zvTurn3(zvTexel.rgb,vOwn,spot,zvSeason);
    }
    diffuseColor*=zvTexel;`)
   .replace('#include <normal_fragment_maps>',`
    normal=normalize(tbn*vec3(zvN.x,-zvN.y,zvN.z));
    // A leaf answers half as itself and half as part of its crown. Where a leaf is
    // smaller than a pixel the spray has no face of its own, or it would shine as
    // one giant leaf. A tile of the atlas is a quarter of its width.
    if(zvLeaf>.5){
     normal=normalize(normal*mix(${LEAFY.toFixed(2)},.20,zvBlur)+normalize(vCrown.xyz)*mix(${CROWN.toFixed(2)},.90,zvBlur));
    }`)
   .replace('#include <lights_fragment_begin>',lights(HELD)).replace('#include <aomap_fragment>',SHADE)
 }
 return m
}
// Shadows are cached for seconds, so they show the tree at rest.
export function treeDepth(){
 if(solidDepth||!atlas)return solidDepth
 const d=solidDepth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:atlas.leaf,alphaTest:.5,side:T.DoubleSide})
 d.customProgramCacheKey=()=>'zvTreeDepth1'
 d.onBeforeCompile=s=>{
  s.vertexShader='attribute vec4 _wind;varying float vLayer;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vLayer=_wind.w*255.;')
  s.fragmentShader='varying float vLayer;\n'+s.fragmentShader.replace('#include <map_fragment>','if(vLayer>200.)diffuseColor.a*=texture2D(map,vMapUv).a;')
 }
 return d
}

// ---- cards ----------------------------------------------------------------
const CARD=`
 attribute vec4 aPos,aForm,aTint;
 uniform highp sampler2D zvTable;uniform vec2 zvSize;
 varying vec4 vCard;varying float vBlend,vDeep;
 // A quad that faces the viewer, or the sun when the sun looks. Returns the
 // corner in the world and picks the two pictures nearest to this direction.
 vec3 zvCard(out vec3 body){
  int v=int(aForm.x+.5);vec2 s=aForm.yz/96.;
  vec4 whole=texelFetch(zvTable,ivec2(6,v),0);body=vec3(whole.xy,s.x);vDeep=whole.z;
  float tall=body.y*.5;
  vec3 c=aPos.xyz+vec3(0.,tall*s.y,0.);
  vec3 e=isOrthographic?vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]):normalize(cameraPosition-c);
  float up=clamp(e.y,-1.,1.),el=asin(up)+(aForm.w/255.-.5)*.12;
  int row=el<.30?0:el<.82?1:2;float ek=row==0?.06:row==1?.55:1.1;
  vec4 rect=texelFetch(zvTable,ivec2(row,v),0);vec2 frame=texelFetch(zvTable,ivec2(3+row,v),0).xy;
  // The picture was taken from one of three heights: stretch it to the real one.
  float grown=(tall*s.y*sqrt(1.-up*up)+body.x*s.x*abs(up))/(tall*cos(ek)+body.x*sin(ek));
  vec3 r=normalize(vec3(e.z,0.,-e.x)+vec3(1e-5,0.,0.)),u=cross(e,r);
  float turn=mod((atan(e.x,e.z)-aPos.w)*1.27323954,8.),k=floor(turn);
  vec2 cell=vec2(position.x*.5+.5,.5-position.y*.5);
  vCard=vec4((rect.xy+vec2(rect.z*(k+cell.x),rect.w*cell.y))/zvSize,(rect.xy+vec2(rect.z*(mod(k+1.,8.)+cell.x),rect.w*cell.y))/zvSize);
  vBlend=smoothstep(.30,.70,turn-k);
  body.x*=s.x;body.y*=s.y;
  return c+r*position.x*frame.x*s.x+u*position.y*frame.y*grown;
 }
`
export const reach=(near,h)=>near*(.84+.016*Math.min(h,15))
const REACH='float zvReach=zvNear*(.84+.016*min(body.y,15.));'
export const nearDistance={value:85}
let flat=null,flatDepth=null
export function cardMaterial(){
 if(flat||!atlas)return flat
 const m=flat=new T.MeshLambertMaterial({map:atlas.card,alphaTest:.5})
 m.name='treecards'
 // Street probes and lamp light are meant for walls. A card stays out of them.
 m.userData.bakedStreet=true;m.userData.treeKit=true
 m.customProgramCacheKey=()=>'zvCard9'
 const uniforms={zvTable:{value:atlas.table},zvSize:{value:atlas.size},zvNear:nearDistance,zvCardNormal:{value:atlas.cardNormal},zvBareMap:{value:atlas.cardBare},zvSeason:treeSeason,zvYear}
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,uniforms)
  s.vertexShader=CARD+'uniform float zvNear;varying vec3 vTint;varying vec4 vStand;varying float vOwn;\n'+s.vertexShader
   .replace('#include <begin_vertex>',`
    vec3 body,transformed=zvCard(body);
    ${REACH}
    float far=distance(cameraPosition,aPos.xyz),keep=1.-.5*smoothstep(900.,2400.,far);
    // Few pixels far out: half of the wood stands for all of it.
    if(aForm.w/255.>keep)transformed=aPos.xyz;
    vStand=vec4(sin(aPos.w),cos(aPos.w),body.x,clamp((far-zvReach)/(zvReach*.14),0.,1.));
    if(vStand.w<=0.)transformed=aPos.xyz;
    vTint=aTint.rgb*2.;{int k=int(aForm.x+.5);vOwn=${atlas.names.map((n,i)=>EVER.test(n)?'k=='+i:'').filter(Boolean).join('||')||'false'}?-1.:fract(aPos.x*.371+aPos.z*.613);}`)
  // The card is flat, the crown is not. For the shadow test the point moves out
  // to where the crown's surface lies, so one side of a tree shades the other.
  const cast=T.ShaderChunk.shadowmap_pars_fragment.replace('vec4(vZvSun,1.)','vec4(vZvSun+zvShift,1.)')
  s.fragmentShader='vec3 zvShift=vec3(0.);uniform sampler2D zvCardNormal;varying vec4 vCard;varying float vBlend,vDeep;varying vec3 vTint;varying vec4 vStand;varying float vOwn;\n'+NOISE+LIGHT+TURN+s.fragmentShader
   .replace('#include <shadowmap_pars_fragment>',cast)
   .replace('#include <map_fragment>',`
    float zvD=zvNoise(gl_FragCoord.xy);
    if(vStand.w<1.&&zvD>=vStand.w)discard;
    vec2 zvX=dFdx(vCard.xy),zvY=dFdy(vCard.xy),zvUv=zvNoise(gl_FragCoord.yx+vec2(31.,17.))<vBlend?vCard.zw:vCard.xy;
    vec4 zvTexel=textureGrad(map,zvUv,zvX*.8,zvY*.8);
    if(zvTexel.a<.5)discard;
    vec4 zvPlane=textureGrad(zvCardNormal,zvUv,zvX,zvY);
    float zvLeaf=1.,zvOpen=zvPlane.a,zvFrost=0.,zvGlow=0.;
    zvTexel.rgb=mix(vec3(dot(zvTexel.rgb,vec3(.26,.65,.09))),zvTexel.rgb,.86);
    if(vOwn>=0.&&zvSeason+zvYear.z>.01&&zvTexel.g>zvTexel.b*1.45)zvTexel.rgb=zvTurn3(zvTexel.rgb,vOwn,zvTexel.g*3.,zvSeason);
    diffuseColor=vec4(zvTexel.rgb*vTint,1.);`)
   .replace('#include <normal_fragment_begin>',`
    vec3 zvN=zvPlane.xyz*2.-1.;
    zvN=normalize(vec3(zvN.x*vStand.y+zvN.z*vStand.x,zvN.y,zvN.z*vStand.y-zvN.x*vStand.x));
    zvShift=zvN*vStand.z*.62;
    float faceDirection=1.;vec3 normal=normalize((viewMatrix*vec4(zvN,0.)).xyz),nonPerturbedNormal=normal;`)
   .replace('#include <normal_fragment_maps>','')
   // The far shadow maps are too coarse for the hollows of a crown. What sees
   // little sky there sees little sun as well.
   .replace('#include <lights_fragment_begin>',lights(HELD,'\n  directLight.color*=mix(.50,1.,smoothstep(vDeep*.15,vDeep*1.6,zvOpen));')).replace('#include <aomap_fragment>',SHADE)
 }
 const d=flatDepth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:atlas.card,alphaTest:.5,side:T.DoubleSide})
 d.customProgramCacheKey=()=>'zvCardDepth1'
 d.onBeforeCompile=s=>{
  Object.assign(s.uniforms,uniforms)
  s.vertexShader=CARD+s.vertexShader.replace('#include <begin_vertex>','vec3 body,transformed=zvCard(body);')
  s.fragmentShader='varying vec4 vCard;\n'+s.fragmentShader.replace('#include <map_fragment>','diffuseColor.a*=texture2D(map,vCard.xy).a;')
 }
 return m
}

// Gives every tree model of the kit its material. Call before trees are placed.
export function dressTrees(kit,{reduced=false,time,scene}={}){
 if(!treeAtlas(kit,{reduced,time}))return false
 for(const [name,{levels}] of kit.models){
  if(!/^tree_/.test(name)||name==='tree_atlas'||!atlas.index.has(name))continue
  levels.forEach((level,i)=>level.traverse(o=>{
   if(!o.isMesh||o.material.userData.treeKit)return
   if(!/^treecard/.test(o.material.name)){o.material=treeMaterial();o.customDepthMaterial=treeDepth();return}
   // LOD2 outside of the forest: the front picture on a plain quad.
   const [x,y,w,h]=atlas.info[atlas.index.get(name)].rows[0],uv=o.geometry.attributes.uv
   for(let k=0;k<uv.count;k++)uv.setXY(k,(x+uv.getX(k)*w)/atlas.size.x,(y+uv.getY(k)*h)/atlas.size.y)
   o.material=picture2()
  }))
 }
 // Trees that were placed before this ran.
 scene?.traverse(o=>{
  if(!o.isMesh||Array.isArray(o.material)||o.material.userData?.treeKit)return
  if(o.material.name==='leaf_tree'){o.material=treeMaterial();o.customDepthMaterial=treeDepth()}
 })
 return true
}
let plain=null
const picture2=()=>{
 if(!plain){plain=new T.MeshLambertMaterial({map:atlas.card,alphaTest:.5,side:T.DoubleSide});plain.name='leaf_card';plain.userData.treeKit=true}
 return plain
}

// ---- the trees of a town --------------------------------------------------
// sources: functions add(push) that hand over their trees for one tile, see forest.js.
export function treeTown(scene,kit,{reduced=false,near=reduced?56:85}={}){
 nearDistance.value=near
 const root=new T.Group();root.name='Drveće';scene.add(root)
 const variants=atlas.names.map((name,v)=>{
  const parts=[0,1].map(l=>kit.has(name)?kit.meshes(name,l)[0]:null)
  return {name,v,H:atlas.info[v].H,R:atlas.info[v].R,parts,pools:[null,null],shade:null,used:[0,0],shaded:0}
 })
 const tiles=new Map()
 const key=(x,z)=>(Math.floor(x/TILE)+512)*1024+Math.floor(z/TILE)+512
 // Trees of one tile, sorted into cells of 32 m for the search around the viewer.
 function build(k,rows){
  const n=rows.length/9
  if(!n)return
  const old=tiles.get(k);if(old){root.remove(old.mesh);old.geo.dispose()}
  const x0=((k>>10)-512)*TILE,z0=((k&1023)-512)*TILE,G=TILE/CELL,start=new Uint32Array(G*G+1),cell=new Uint16Array(n)
  for(let i=0;i<n;i++){
   const a=Math.min(G-1,Math.max(0,Math.floor((rows[i*9]-x0)/CELL))),b=Math.min(G-1,Math.max(0,Math.floor((rows[i*9+2]-z0)/CELL)))
   cell[i]=b*G+a;start[cell[i]+1]++
  }
  for(let i=0;i<G*G;i++)start[i+1]+=start[i]
  const at=start.slice(),pos=new Float32Array(n*4),form=new Uint8Array(n*4),tint=new Uint8Array(n*4),lo=new T.Vector3(1e9,1e9,1e9),hi=new T.Vector3(-1e9,-1e9,-1e9)
  for(let i=0;i<n;i++){
   const o=i*9,j=at[cell[i]]++,v=variants[rows[o+4]],sx=Math.min(255,Math.round(rows[o+5]*96)),sy=Math.min(255,Math.round(rows[o+6]*96))
   pos.set([rows[o],rows[o+1],rows[o+2],rows[o+3]],j*4)
   form.set([v.v,sx,sy,rows[o+8]],j*4)
   const c=rows[o+7];tint.set([c&255,c>>8&255,c>>16&255,255],j*4)
   const r=v.R*sx/96,h=v.H*sy/96
   lo.x=Math.min(lo.x,rows[o]-r);lo.y=Math.min(lo.y,rows[o+1]-.4);lo.z=Math.min(lo.z,rows[o+2]-r)
   hi.x=Math.max(hi.x,rows[o]+r);hi.y=Math.max(hi.y,rows[o+1]+h);hi.z=Math.max(hi.z,rows[o+2]+r)
  }
  // Buffers of its own: releasing one tile must not touch the others.
  const quad=new T.PlaneGeometry(2,2),geo=new T.InstancedBufferGeometry();geo.index=quad.index;geo.setAttribute('position',quad.attributes.position);geo.setAttribute('normal',quad.attributes.normal);geo.setAttribute('uv',quad.attributes.uv)
  geo.setAttribute('aPos',new T.InstancedBufferAttribute(pos,4));geo.setAttribute('aForm',new T.InstancedBufferAttribute(form,4));geo.setAttribute('aTint',new T.InstancedBufferAttribute(tint,4,true))
  geo.instanceCount=n;geo.boundingBox=new T.Box3(lo,hi);geo.boundingSphere=geo.boundingBox.getBoundingSphere(new T.Sphere())
  const mesh=new T.Mesh(geo,cardMaterial());mesh.name='Tree cards';mesh.raycast=()=>{}
  mesh.customDepthMaterial=flatDepth;mesh.userData.farCaster=true;mesh.castShadow=aloft;mesh.receiveShadow=true;mesh.matrixAutoUpdate=false
  root.add(mesh)
  tiles.set(k,{x0,z0,start,pos,form,tint,n,mesh,geo})
  // Look again at once if this tile reaches the viewer.
  if(lastX<1e8&&lastX>x0-120&&lastX<x0+TILE+120&&lastZ>z0-120&&lastZ<z0+TILE+120){lastX=1e9;stale=true}
 }

 // ---- near trees ---------------------------------------------------------
 const MAX=reduced?1400:2300,mats=new Float32Array(MAX*16),cols=new Float32Array(MAX*3),info=new Float32Array(MAX*6),kind=new Uint8Array(MAX)
 let count=0,lastX=1e9,lastZ=1e9,lastY=1e9,shadeX=1e9,shadeZ=1e9,aloft=false,fresh=false,stale=false
 const wide=near*1.08*1.14+4,G=TILE/CELL
 function gather(x,z){
  count=0
  const x1=Math.floor((x-wide)/CELL),x2=Math.floor((x+wide)/CELL),z1=Math.floor((z-wide)/CELL),z2=Math.floor((z+wide)/CELL),w2=wide*wide
  for(let b=z1;b<=z2;b++)for(let a=x1;a<=x2;a++){
   const tx=Math.floor(a/G),tz=Math.floor(b/G),t=tiles.get((tx+512)*1024+tz+512)
   if(!t)continue
   const c=(b-tz*G)*G+a-tx*G
   for(let i=t.start[c],e=t.start[c+1];i<e&&count<MAX;i++){
    const px=t.pos[i*4],pz=t.pos[i*4+2]
    if((px-x)**2+(pz-z)**2>w2)continue
    const py=t.pos[i*4+1],yaw=t.pos[i*4+3],sx=t.form[i*4+1]/96,sy=t.form[i*4+2]/96,v=variants[t.form[i*4]],o=count*16,q=count*6
    const cs=Math.cos(yaw)*sx,sn=Math.sin(yaw)*sx
    mats[o]=cs;mats[o+1]=0;mats[o+2]=-sn;mats[o+3]=0;mats[o+4]=0;mats[o+5]=sy;mats[o+6]=0;mats[o+7]=0
    mats[o+8]=sn;mats[o+9]=0;mats[o+10]=cs;mats[o+11]=0;mats[o+12]=px;mats[o+13]=py;mats[o+14]=pz;mats[o+15]=1
    cols[count*3]=t.tint[i*4]/127.5;cols[count*3+1]=t.tint[i*4+1]/127.5;cols[count*3+2]=t.tint[i*4+2]/127.5
    const fell=felled.size?felled.get(t):null,lean=fell?.get(i);if(lean)tip(o,lean,cs,sn,sy)
    const h=v.H*sy;info[q]=px;info[q+1]=py+h/2;info[q+2]=pz;info[q+3]=Math.hypot(h/2,v.R*sx)*1.02;info[q+4]=reach(near,h);info[q+5]=reduced?9+h*.35:21+h*1.35
    kind[count++]=t.form[i*4]
   }
  }
 }
 function pool(v,level,need){
  let m=v.pools[level]
  if(m&&m.instanceMatrix.count>=need)return m
  // The geometry is not disposed: it shares its buffers with the kit model.
  if(m){root.remove(m);m.dispose()}
  const size=2**Math.ceil(Math.log2(Math.max(need,8))),part=v.parts[level],g=new T.BufferGeometry()
  // Same buffers as the kit model, one more attribute for the fade.
  g.index=part.geometry.index;for(const [n,a] of Object.entries(part.geometry.attributes))g.setAttribute(n,a)
  g.boundingSphere=part.geometry.boundingSphere;g.boundingBox=part.geometry.boundingBox
  g.setAttribute('zvFade',new T.InstancedBufferAttribute(new Float32Array(size),1).setUsage(T.DynamicDrawUsage))
  m=v.pools[level]=new T.InstancedMesh(g,treeMaterial(),size)
  m.instanceColor=new T.InstancedBufferAttribute(new Float32Array(size*3),3);m.instanceColor.setUsage(T.DynamicDrawUsage);m.instanceMatrix.setUsage(T.DynamicDrawUsage)
  m.name='Trees '+v.name+' '+level;m.frustumCulled=false;m.castShadow=false;m.receiveShadow=true;m.matrixAutoUpdate=false;m.raycast=()=>{}
  root.add(m);return m
 }
 function put(v,level,i,fade){
  const n=v.used[level]++,m=pool(v,level,v.used[level])
  m.instanceMatrix.array.set(mats.subarray(i*16,i*16+16),n*16)
  m.instanceColor.array.set(cols.subarray(i*3,i*3+3),n*3)
  m.geometry.attributes.zvFade.array[n]=fade
 }
 const flush=(m,n)=>{
  m.count=n;m.visible=n>0
  if(!n)return
  for(const a of m.geometry.attributes.zvFade?[m.instanceMatrix,m.instanceColor,m.geometry.attributes.zvFade]:[m.instanceMatrix]){a.clearUpdateRanges();a.addUpdateRange(0,n*a.itemSize);a.needsUpdate=true}
 }
 // Growing a pool must not lose what this frame has already put in.
 const need=new Uint16Array(variants.length*2)
 const vp=new T.Matrix4(),last=new T.Matrix4(),planes=new T.Frustum(),stats={near:0,seen:0}
 // After a lost graphics context the shadow maps are drawn before the leaf atlas is back
 // and would stay empty for as long as nobody walks on. Ask for them again meanwhile.
 let mend=[]
 globalThis.addEventListener?.('webglcontextrestored',()=>{const t=performance.now();mend=[1,3,6,10,16,25].map(s=>t+s*1000);fresh=true},true)
 function submit(camera){
  if(mend.length&&performance.now()>mend[0]){
   mend.shift();const e=camera.matrixWorld.elements
   ;(scene.userData.shadowDirty??=[]).push(new T.Box3(new T.Vector3(e[12]-160,e[13]-60,e[14]-160),new T.Vector3(e[12]+160,e[13]+60,e[14]+160)))
  }
  // Weather reaches the leaves here, once per frame: the wind and the season.
  let top=scene;while(top.parent)top=top.parent
  const w=(scene.userData.weather||top.userData.weather)?.values
  treeBlow.value=w?Math.min(1.9,.12+w.wind*2.32):1
  treeSeason.value=treeSeason.hold??zvYear.value.x
  vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  if(!fresh&&last.equals(vp))return
  fresh=false;last.copy(vp);planes.setFromProjectionMatrix(vp)
  const e=camera.matrixWorld.elements,cx=e[12],cy=e[13],cz=e[14],P=planes.planes
  const pass=write=>{
   for(let i=0;i<count;i++){
    const q=i*6,x=info[q],y=info[q+1],z=info[q+2],r=-info[q+3]
    let seen=true
    for(let k=0;k<6;k++){const n=P[k].normal;if(n.x*x+n.y*y+n.z*z+P[k].constant<r){seen=false;break}}
    if(!seen)continue
    const d=Math.hypot(cx-x,cy-mats[i*16+13],cz-z),far=info[q+4],close=info[q+5],out=(d-far)/(far*.14)
    if(out>=1)continue
    const v=variants[kind[i]],mix=(d-close)/3.2
    if(mix<1){if(write)put(v,0,i,mix<=0?0:1-mix);else need[v.v*2]++}
    if(mix>0){if(write)put(v,1,i,mix<1?2-mix:out>0?1+out:0);else need[v.v*2+1]++}
   }
  }
  need.fill(0);pass(false)
  for(const v of variants)for(let l=0;l<2;l++){v.used[l]=0;const n=need[v.v*2+l];if(n)pool(v,l,n)}
  pass(true)
  stats.near=count;stats.seen=0
  for(const v of variants)for(let l=0;l<2;l++)if(v.pools[l]){flush(v.pools[l],v.used[l]);stats.seen+=v.used[l]}
 }
 // The trees around the viewer as shadow casters, seen by no camera.
 const shadeReach=reduced?62:98
 function shade(x,z){
  shadeX=x;shadeZ=z
  for(const v of variants)v.shaded=0
  for(let i=0;i<count;i++)if(Math.hypot(info[i*6]-x,info[i*6+2]-z)<shadeReach)variants[kind[i]].shaded++
  for(const v of variants){
   if(!v.shaded){if(v.shade)flush(v.shade,0);continue}
   if(!v.shade||v.shade.instanceMatrix.count<v.shaded){
    if(v.shade){root.remove(v.shade);v.shade.dispose()}
    const m=v.shade=new T.InstancedMesh(v.parts[1].geometry,treeMaterial(),2**Math.ceil(Math.log2(Math.max(8,v.shaded))))
    m.name='Tree shadows '+v.name;m.customDepthMaterial=treeDepth();m.castShadow=true;m.userData.farCaster=true;m.layers.set(HIDDEN);m.frustumCulled=false;m.matrixAutoUpdate=false;m.raycast=()=>{}
    root.add(m)
   }
   v.used[0]=0
  }
  for(let i=0;i<count;i++)if(Math.hypot(info[i*6]-x,info[i*6+2]-z)<shadeReach){const v=variants[kind[i]];v.shade.instanceMatrix.array.set(mats.subarray(i*16,i*16+16),v.used[0]++*16)}
  for(const v of variants)if(v.shaded)flush(v.shade,v.shaded)
 }
 function update(x,z,alt=0,air=false){
  if(air!==aloft){aloft=air;for(const t of tiles.values())t.mesh.castShadow=air;lastX=1e9}
  if(Math.hypot(x-lastX,z-lastZ)<1.5&&Math.abs(alt-lastY)<4)return
  lastX=x;lastZ=z;lastY=alt;fresh=true
  gather(x,z);if(!air)feet(x,z);else if(foot)foot.visible=false
  // Shadow maps are cached; every refill makes them draw again. The rim of this
  // circle lies far outside of the near maps, so a coarse step is enough.
  if(stale||Math.hypot(x-shadeX,z-shadeZ)>14){stale=false;shade(x,z)}
 }
 // ---- a tree that a car has hit (crash-trees.js) ----
 // felled: per tile the leaning trees, each with the direction and the angle.
 const felled=new Map()
 function tip(o,l,cs,sn,sy){
  // Rotation about the level axis (nz,0,-nx), which carries the crown towards (nx,nz).
  const c=Math.cos(l.a),s=Math.sin(l.a),k=1-c,ax=l.nz,az=-l.nx
  const r00=c+ax*ax*k,r01=-az*s,r02=ax*az*k,r10=az*s,r11=c,r12=-ax*s,r20=ax*az*k,r21=ax*s,r22=c+az*az*k
  mats[o]=r00*cs-r02*sn;mats[o+1]=r10*cs-r12*sn;mats[o+2]=r20*cs-r22*sn
  mats[o+4]=r01*sy;mats[o+5]=r11*sy;mats[o+6]=r21*sy
  mats[o+8]=r00*sn+r02*cs;mats[o+9]=r10*sn+r12*cs;mats[o+10]=r20*sn+r22*cs
 }
 const renew=()=>{lastX=1e9;stale=true}
 function treeAt(x,z){
  const a=Math.floor(x/CELL),b=Math.floor(z/CELL)
  for(let A=a-1;A<=a+1;A++)for(let B=b-1;B<=b+1;B++){
   const tx=Math.floor(A/G),tz=Math.floor(B/G),t=tiles.get((tx+512)*1024+tz+512);if(!t)continue
   const c=(B-tz*G)*G+A-tx*G
   for(let i=t.start[c],e=t.start[c+1];i<e;i++){
    const X=t.pos[i*4],Z=t.pos[i*4+2],dx=X-x,dz=Z-z;if(dx*dx+dz*dz>.25)continue
    const H=variants[t.form[i*4]].H*t.form[i*4+2]/96,r=Math.max(.03,H*.022);if(dx*dx+dz*dz>r*r)continue
    let own=felled.get(t);if(own?.get(i)?.a>.06)continue
    const put=(nx,nz,q)=>{if(!own)felled.set(t,own=felled.get(t)||new Map());own.set(i,{nx,nz,a:q});renew()}
    return {x:X,y:t.pos[i*4+1],z:Z,H,r,lean:put,restore(){own?.delete(i);if(own&&!own.size)felled.delete(t);renew()}}
   }
  }
  return null
 }
 // Distance from a place to the bark of the nearest tree, up to 2.2 m. The lawn asks.
 function trunk(x,z){
  let best=2.2
  const a=Math.floor(x/CELL),b=Math.floor(z/CELL),fx=x-a*CELL,fz=z-b*CELL
  for(let da=fx<2.8?-1:0;da<=(fx>CELL-2.8?1:0);da++)for(let db=fz<2.8?-1:0;db<=(fz>CELL-2.8?1:0);db++){
   const A=a+da,B=b+db,tx=Math.floor(A/G),tz=Math.floor(B/G),t=tiles.get((tx+512)*1024+tz+512)
   if(!t)continue
   const c=(B-tz*G)*G+A-tx*G
   for(let i=t.start[c],e=t.start[c+1];i<e;i++){
    const d=Math.hypot(t.pos[i*4]-x,t.pos[i*4+2]-z)-variants[t.form[i*4]].H*t.form[i*4+1]/96*.022
    if(d<best)best=d
   }
  }
  return best
 }

 // Bare earth, roots and fallen leaves where a tree stands in grass: one draw, the
 // forty nearest. land(x,z): height of the lawn there, or null on paving.
 const FOOT=48;let foot=null,land=null
 const known=new Map()
 function footing(fn){land=fn;known.clear();lastX=1e9}
 function feet(x,z){
  if(!land)return
  if(!foot){
   const rings=[[.0,1],[.34,9],[.72,12],[1,14]],p=[],u=[],id=[];let at=[]
   for(const [r,n] of rings){at.push(p.length/3);for(let i=0;i<n;i++){const a=i/n*6.2831853+r;p.push(Math.cos(a)*r,0,Math.sin(a)*r);u.push(r,0)}}
   for(let k=1;k<rings.length;k++){
    const n=rings[k][1],m=rings[k-1][1],o=at[k],q=at[k-1]
    if(m===1){for(let i=0;i<n;i++)id.push(q,o+(i+1)%n,o+i);continue}
    for(let i=0,j=0;i<n||j<m;){
     if(j>=m||i<n&&(i+1)/n+rings[k][0]/6.2831853<=(j+1)/m+rings[k-1][0]/6.2831853+.0001){id.push(q+j%m,o+(i+1)%n,o+i%n);i++}
     else{id.push(q+j%m,q+(j+1)%m,o+i%n);j++}
    }
   }
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2))
   g.setAttribute('normal',new T.Float32BufferAttribute(p.map((_,i)=>i%3===1?1:0),3));g.setIndex(id)
   const m=new T.MeshLambertMaterial({color:0xffffff,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3});m.name='tree_foot'
   m.customProgramCacheKey=()=>'zvFoot1'
   m.onBeforeCompile=s=>{
    s.uniforms.zvSeason=treeSeason
    s.vertexShader='varying vec3 vFoot;varying float vRim;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vRim=uv.x;vFoot=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;')
    s.fragmentShader=`uniform float zvSeason;varying vec3 vFoot;varying float vRim;
 float ftHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float ftNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(ftHash(i),ftHash(i+vec2(1.,0.)),f.x),mix(ftHash(i+vec2(0.,1.)),ftHash(i+1.),f.x),f.y);}
`+s.fragmentShader.replace('#include <map_fragment>',`
    vec2 q=vFoot.xz;float a=ftNoise(q*3.1),b=ftNoise(q*11.7),c=ftNoise(q*47.);
    float edge=smoothstep(1.,.38,vRim+(a-.5)*.62+(b-.5)*.34);
    vec3 soil=mix(vec3(.088,.066,.044),vec3(.158,.125,.086),a*.6+c*.4)*(.72+.45*b);
    // Fallen leaves: small tilted ovals in cells of nine centimetres, each its own hue.
    vec2 g=q/.09,k=floor(g);float h=ftHash(k),w=h*6.2831853;vec2 o=fract(g)-.5-.22*(vec2(ftHash(k+3.),ftHash(k+7.))-.5);
    o=mat2(cos(w),-sin(w),sin(w),cos(w))*o;
    float leaf=step(length(o*vec2(1.,1.9)),.30)*step(mix(.80,.45,zvSeason),ftHash(k+13.));
    vec3 hue=mix(vec3(.20,.125,.058),vec3(.31,.215,.075),ftHash(k+19.));
    soil=mix(soil,hue*(.8+.4*c),leaf);
    diffuseColor.rgb=soil*mix(.62,1.,smoothstep(.12,.5,vRim));
    diffuseColor.a=max(edge*.93,leaf*step(vRim,.97)*smoothstep(1.,.6,vRim));`)
   }
   foot=new T.InstancedMesh(g,m,FOOT);foot.name='Tree feet';foot.frustumCulled=false;foot.receiveShadow=true;foot.castShadow=false;foot.matrixAutoUpdate=false;foot.raycast=()=>{};foot.renderOrder=2
   foot.instanceMatrix.setUsage(T.DynamicDrawUsage);root.add(foot)
  }
  const list=[]
  for(let i=0;i<count;i++){const d=Math.hypot(info[i*6]-x,info[i*6+2]-z);if(d<46&&variants[kind[i]].H*mats[i*16+5]>3.4)list.push([d,i])}
  list.sort((a,b)=>a[0]-b[0])
  let n=0
  for(const [,i] of list){
   if(n>=FOOT)break
   const o=i*16,px=mats[o+12],py=mats[o+13],pz=mats[o+14],key=Math.round(px*8)*1048576+Math.round(pz*8)
   let row=known.get(key)
   if(row===undefined){
    const r=Math.min(1.7,.42+variants[kind[i]].H*mats[o+5]*.072),h=[[r,0],[-r,0],[0,r],[0,-r]].map(([a,b])=>land(px+a*.8,pz+b*.8))
    const free=h.filter(v=>v!==null)
    // A tree in a paved pit keeps its pit.
    row=free.length<4||land(px,pz)===null?null:[r,(h[0]-h[1])/1.6,(h[2]-h[3])/1.6,(h[0]+h[1]+h[2]+h[3])/4]
    known.set(key,row)
   }
   if(!row||Math.abs(row[3]-py)>.6)continue
   const [r,sx,sz,y]=row;foot.instanceMatrix.array.set([r,sx,0,0,0,1,0,0,0,sz,r,0,px,Math.max(y,py)+.07,pz,1],n++*16)
  }
  flush(foot,n)
 }
 return {root,key,build,update,submit,trunk,treeAt,footing,variants,tiles,stats,index:name=>atlas.index.get(name),TILE}
}
