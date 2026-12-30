import {shadeSun} from './relief.js'
// The shared surface shader: one material per class for everything static. What
// a surface looks like is a row of the material table, not a program.
//
//   const surface=createSurface({T,arrays,table,atlas,rooms,light,profile})
//   -> {opaque,cutout,glass,decal,depth:{cutout},uniforms,variant,samplers}
//
// arrays   {albedo,normal,surface,noise?} array textures, see ENGINE.md. The first
//          row of an image is its bottom, normals point up along +v
// table    RGBA32F texture, 4 texels per material id
// atlas    array texture with signs and pictures
// rooms    {texture,rooms:[{w,h,z,use}]}, pictures of surface-rooms.py read by
//          roomSet in surface-arrays.js, without it windows show a plain dark room
// light    shared uniform objects and the terrain, all optional:
//          {night:{value},wet:{value},lamp:{value},ground:{texture,scale,offset,height}}
//          height above sea of a point = texture(xz*scale+offset).r*height
//          lamp is a number, the strength of the lamps in rooms at night, 1 without
// profile  'high' | 'desktop' | 'standard' | 'low' | 'phone'. The last two leave out parallax,
//          furniture in rooms and grain.
// layerLine  line of the table where the figures of the layers start, or -1
//
// VERTEX INPUT, as city.js binds it
//   position u16 x4 (the shader reads .xyz)   mid u16, material id
//   normal   i16 x2 normalised, octahedral    uv f32 x2
//   color    u8 x4 normalised, tint (128 is one, sRGB) and baked openness
//   instanceMatrix, instanceColor (u8 x3, tint), instanceOpen (u8, fourth byte of
//   the tint; optional) for placements
//
// PANES. A row with the flags GLASS, INTERIOR and UV invents the room behind the
// glass. Its mesh gives uv in metres from the lower left corner of the opening and
// the colour (width / 10 m, height / 10 m, seed). Without UV rooms stand on a grid
// along the wall. Without INTERIOR the glass is clear, for shops and halls whose
// inside exists as geometry. Row 3 of such a row: use (0 by size and height, 1 home,
// 2 stairs, 3 office, 4 shop), room number plus one or 0.
//
// PAINTED BAYS. Opaque rows with INTERIOR replace pictures of walls with windows.
// uv counts bays and floors, the scan is projected, row 3 is contrast, half
// width, sill and head of the window as shares of the bay.
//
// FRAGMENT SAMPLERS, at most 14 of 16. cascade.js needs 2 for the sun
// (zvSunMap, zvSunHint), three 1 for the environment, daylight.js 5 (daylightGrid, landGrid, lampGrid, rtA,
// rtC). This file adds: opaque, cutout, decal 5 (zsAlbedo, zsNormal, zsSurface,
// zsNoise, zsAtlas), glass 2 (zsNoise, zsRooms). zsTable and zsLand are vertex samplers.
import {coverUniforms} from './cover.js'
import {noiseTexture} from './surface-noise.js'
import * as G from './surface-glsl.js'

export {FLAG} from './surface-glsl.js'
export const VERSION=3
const ROOMS=24
export const samplers={sun:['zvSunMap','zvSunHint'],three:['envMap'],
 daylight:['daylightGrid','landGrid','lampGrid','rtA','rtC'],
 surface:['zsAlbedo','zsNormal','zsSurface','zsNoise','zsAtlas'],glass:['zsNoise','zsRooms'],vertex:['zsTable','zsLand','zvCover']}

// Share of the homes that still have light, 1 in the evening. night.js follows the clock.
export const awake={value:1}
export function createSurface({T,arrays={},table,atlas=null,rooms=null,light={},profile='high',layerLine=-1}){
 const lean=profile==='low'||profile==='phone'
 const land=light.ground
 // The picture of the street lamps goes by a similar name in daylight.js. As a
 // number it would switch every window off.
 const lamp=typeof light.lamp?.value==='number'?light.lamp:awake
 const uniforms={
  zsPeriod:{value:new T.Vector4(0,0,0,0)},zsDatum:{value:0},zsMore:{value:Array.from({length:3},()=>new T.Vector4(0,0,0,0))},zsYaw:{value:new T.Vector3()},
  zsNear:{value:Array.from({length:4},()=>new T.Vector4())},zsAngles:{value:new T.Vector4()},
  zsTable:{value:table},zsLayerLine:{value:layerLine},
  zsAlbedo:{value:arrays.albedo||null},zsNormal:{value:arrays.normal||null},zsSurface:{value:arrays.surface||null},
  zsAtlas:{value:atlas},zsNoise:{value:arrays.noise||noiseTexture(T)},
  zsLand:{value:land?.texture||null},zsLandMap:{value:land?new T.Vector4(land.scale,land.offset,land.height,1):new T.Vector4()},
  zsNight:light.night||{value:0},zsWet:light.wet||{value:0},zsLamp:lamp,zsMicro:{value:lean?0:1},
  // Depth of the relief in the scans, 0 off to 1 full. The menu page Grafika writes it (hud-settings.js).
  zsRelief:{value:1},
  zsTime:light.time||{value:0},zsWindy:light.wind||{value:0},
  zsRooms:{value:null},zsRoom:{value:Array.from({length:ROOMS},()=>new T.Vector4(4.2,2.6,4.5,1))},zsUse:{value:Array.from({length:5},()=>new T.Vector2(0,1))}
 }
 function setRooms(set){
  if(!set)return
  uniforms.zsRooms.value=set.texture
  const list=set.rooms.slice(0,ROOMS).map(r=>({...r,use:{home:1,stair:2,office:3,shop:4}[r.use]||1}))
  list.forEach((r,k)=>uniforms.zsRoom.value[k].set(r.w,r.h,r.z,r.use))
  // Rooms of one use follow each other in the file.
  for(let use=1;use<5;use++){
   const first=list.findIndex(r=>r.use===use)
   if(first>=0)uniforms.zsUse.value[use].set(first,list.filter(r=>r.use===use).length)
  }
  uniforms.zsUse.value[0].copy(uniforms.zsUse.value[1])
 }
 setRooms(rooms)

 // Fails loudly when three renames a chunk, instead of drawing a grey town.
 const swap=(text,token,to)=>{
  const at='#include <'+token+'>'
  if(!text.includes(at))throw Error('surface: '+at+' not found')
  return text.replace(at,()=>to)
 }
 const keep=token=>'#include <'+token+'>'
 function vertex(s,glass){
  s=(glass?'#define ZS_GLASS\n':'')+s
  s=swap(s,'common',keep('common')+G.vertexPars)
  // Colours are decoded here, three must not multiply them a second time.
  s=swap(s,'color_pars_vertex','');s=swap(s,'color_vertex','')
  s=swap(s,'beginnormal_vertex','vec3 objectNormal=zsOct(normal.xy);')
  s=swap(s,'defaultnormal_vertex',G.vertexNormal)
  return swap(s,'begin_vertex','vec3 transformed=position;'+G.vertexMain)
 }
 function solid(kind){return function(shader){
  Object.assign(shader.uniforms,uniforms,coverUniforms)
  shader.vertexShader=vertex(shader.vertexShader,false)
  let s=shader.fragmentShader
  s=swap(s,'common',keep('common')+G.surfacePars)
  s=swap(s,'color_pars_fragment','')
  s=swap(s,'map_fragment',G.surfaceMap)
  s=swap(s,'roughnessmap_fragment',G.surfaceBody);s=swap(s,'metalnessmap_fragment','')
  s=swap(s,'normal_fragment_begin',G.surfaceNormal);s=swap(s,'normal_fragment_maps','')
  s=swap(s,'emissivemap_fragment',G.surfaceGlow)
  s=swap(s,'lights_physical_fragment',G.antialias+keep('lights_physical_fragment')+G.surfaceMaterial)
  s=swap(s,'aomap_fragment',G.ambient)
  // Placements with a tint make three define this, see vertex().
  s='#undef USE_COLOR\n'+s
  // resolve.js reads the share of standing water from the alpha of the frame.
  // Elsewhere the value of daylight.js stays, the share of light from the sky.
  if(kind!=='decal')s=swap(s,'opaque_fragment',keep('opaque_fragment')+`
 #ifdef ZV_WEATHER
 if(max(zvPool,zvFilm*zvSheet)>.02)gl_FragColor.a=1.-.88*max(.5*zvFilm*zvSheet,zvPool);
 #else
 if(zsPool>.02)gl_FragColor.a=1.-.88*zsPool;
 #endif
`)
  shader.fragmentShader=kind==='opaque'&&!lean?shadeSun(T,s):s
 }}
 function pane(shader){
  Object.assign(shader.uniforms,uniforms,coverUniforms)
  shader.vertexShader=vertex(shader.vertexShader,true)
  let s=shader.fragmentShader
  s=swap(s,'common',keep('common')+G.glassPars(ROOMS))
  s='#undef USE_COLOR\n'+swap(s,'color_pars_fragment','')
  s=swap(s,'map_fragment',G.glassMap)
  s=swap(s,'roughnessmap_fragment',G.glassBody);s=swap(s,'metalnessmap_fragment','')
  s=swap(s,'normal_fragment_begin',G.glassNormal);s=swap(s,'normal_fragment_maps','')
  s=swap(s,'lights_physical_fragment',keep('lights_physical_fragment')+G.glassMaterial)
  s=swap(s,'lights_fragment_maps',keep('lights_fragment_maps')+G.glassMirror)
  s=swap(s,'aomap_fragment',G.glassLight)
  // The colour is already multiplied by its cover, so fog must be as well.
  s=swap(s,'fog_fragment',keep('fog_fragment')+`
 #ifdef USE_FOG
  gl_FragColor.rgb-=fogColor*fogFactor*(1.-gl_FragColor.a);
 #endif
`)
  shader.fragmentShader=s
 }
 // three keys programs by this text plus the defines, so the copies of city.js
 // and the instanced meshes get programs of their own and nothing else does.
 function make(name,options,hook,defines){
  const m=new T.MeshStandardMaterial({color:0xffffff,roughness:1,metalness:1,dithering:false,...options})
  m.name='surface '+name;m.defines={...m.defines,...defines,...(lean?{ZS_LEAN:''}:null)}
  m.onBeforeCompile=hook
  const key='surface '+name+' '+VERSION
  m.customProgramCacheKey=()=>key
  m.userData.surface=name
  // The ground, roofs and walls take rain and snow in this shader (surface-weather.js), so the
  // coat of daylight.js stays off. The view from above reads the use of a row from the table.
  if(name!=='glass')m.userData.weather=4
  m.table=uniforms.zsTable
  return m
 }
 const opaque=make('opaque',{},solid('opaque'),lean?{}:(profile==='high'||profile==='desktop')?{ZS_POM:'',ZV_FINE:''}:{ZS_POM:''})
 const cutout=make('cutout',{side:T.DoubleSide},solid('cutout'),{ZS_CUTOUT:''})
 // Paint, dirt and signs lie on another surface. They leave the depth and the
 // alpha of the frame alone.
 const decal=make('decal',{transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2,
  blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor},solid('decal'),{ZS_DECAL:''})
 // Reflections stay when the pane itself is clear, so colour arrives multiplied.
 // Depth is written: panes occlude each other and never need sorting.
 const glass=make('glass',{transparent:true,depthWrite:true,
  blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor},pane)

 // Shadows of pictures with holes: leaves, fences, lettering.
 const depthCutout=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide})
 depthCutout.name='surface cutout depth'
 depthCutout.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{zsTable:uniforms.zsTable,zsAtlas:uniforms.zsAtlas})
  shader.vertexShader=swap(swap(shader.vertexShader,'common',keep('common')+`
attribute float mid;uniform highp sampler2D zsTable;flat varying vec4 zsT3;flat varying vec2 zsPage;varying vec2 zsUV;`),'begin_vertex',keep('begin_vertex')+`
 {int at=int(mid+.5)*4,w=textureSize(zsTable,0).x;ivec2 o=ivec2(at%w,at/w);zsT3=texelFetch(zsTable,o+ivec2(3,0),0);zsPage=vec2(texelFetch(zsTable,o,0).a,texelFetch(zsTable,o+ivec2(2,0),0).x);zsUV=uv;}`)
  shader.fragmentShader=swap(swap(shader.fragmentShader,'common',keep('common')+`
uniform highp sampler2DArray zsAtlas;flat varying vec4 zsT3;flat varying vec2 zsPage;varying vec2 zsUV;`),'alphatest_fragment',`
 {int f=int(zsPage.y+.5);if((f&${G.FLAG.ATLAS})!=0){vec2 g=(f&${G.FLAG.REPEAT})!=0?fract(zsUV):clamp(zsUV,0.,1.),z=zsT3.zw;if(z.x==0.)z=vec2(1.);if(textureGrad(zsAtlas,vec3(zsT3.xy+g*z,zsPage.x),dFdx(zsUV)*z,dFdy(zsUV)*z).a<.5)discard;}}`)
 }
 depthCutout.customProgramCacheKey=()=>'surface cutout depth '+VERSION

 // A copy with other defines. Material.clone() drops both shader hooks.
 function variant(name,defines={}){
  const m={opaque,cutout,decal,glass}[name],c=m.clone()
  c.onBeforeCompile=m.onBeforeCompile;c.customProgramCacheKey=m.customProgramCacheKey
  c.defines={...m.defines,...defines};c.name=m.name+' '+Object.keys(defines).join(' ');c.table=m.table
  return c
 }
 // Lets a picture tool try other rows in a running page, like zvRender of lens.js.
 if(typeof window!=='undefined')window.zvSurface={uniforms,table}
 return {opaque,cutout,glass,decal,depth:{cutout:depthCutout},uniforms,variant,setRooms,samplers}
}

// Makes a geometry with the attributes above from the interleaved bytes of a tile
// (tile-worker.js) for tests and single objects. city.js binds raw buffers instead.
export function surfaceGeometry(T,vertex,index){
 const b=vertex.buffer||vertex,o=vertex.byteOffset||0,n=(vertex.byteLength||b.byteLength)/24,g=new T.BufferGeometry()
 const u16=new T.InterleavedBuffer(new Uint16Array(b,o,n*12),12),i16=new T.InterleavedBuffer(new Int16Array(b,o,n*12),12)
 const f32=new T.InterleavedBuffer(new Float32Array(b,o,n*6),6),u8=new T.InterleavedBuffer(new Uint8Array(b,o,n*24),24),A=T.InterleavedBufferAttribute
 g.setAttribute('position',new A(u16,4,0));g.setAttribute('mid',new A(u16,1,3));g.setAttribute('normal',new A(i16,2,4,true))
 g.setAttribute('uv',new A(f32,2,3));g.setAttribute('color',new A(u8,4,20,true))
 g.setIndex(new T.BufferAttribute(index,1))
 return g
}
