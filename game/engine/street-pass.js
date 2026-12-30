import {periodPars,periodClip} from './surface-glsl.js'
// The first walking pass uses the same tiles, VAOs, material table and scans
// as the final city. No duplicate buffers, scene download or collision world.
export const SPAWN_RADIUS=1150
export function startRadius(t,x,z){
 const s=t.level===2?512:128
 const b=t.level===2&&t.box
 const x0=b?b[0]:t.i*s,z0=b?b[2]:t.j*s,x1=b?b[3]:x0+s,z1=b?b[5]:z0+s
 return Math.hypot(Math.max(0,x0-x,x-x1),Math.max(0,z0-z,z-z1))
}

const vertexShader=`
attribute float mid;
attribute vec4 color;
uniform sampler2D zsTable,zsLand;
uniform vec4 zsLandMap;
varying float rise;
varying vec3 norm,point;
varying vec4 tint;
varying vec2 coord;
flat varying vec4 paint,scale,flags,atlas;
void main(){
 int w=textureSize(zsTable,0).x,k=int(mid+.5)*4;
 ivec2 p=ivec2(k%w,k/w);
 paint=texelFetch(zsTable,p,0);
 scale=texelFetch(zsTable,p+ivec2(1,0),0);
 flags=texelFetch(zsTable,p+ivec2(2,0),0);
 atlas=texelFetch(zsTable,p+ivec2(3,0),0);
 vec3 n=vec3(normal.xy,1.-abs(normal.x)-abs(normal.y));
 n.xy-=sign(n.xy)*max(0.,-n.z);
 norm=normalize(n);coord=uv;
 tint=vec4(pow(color.rgb*(255./128.),vec3(2.2)),color.a);
 point=(modelMatrix*vec4(position,1.)).xyz;
 rise=zsLandMap.w>0.?point.y-textureLod(zsLand,point.xz*zsLandMap.x+zsLandMap.y,0.).r*zsLandMap.z:30.;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`
const fragmentShader=`
uniform highp sampler2DArray zsAlbedo,zsAtlas;
uniform float floorMip,atlasMip,day;
varying float rise;
varying vec3 norm,point;
varying vec4 tint;
varying vec2 coord;
flat varying vec4 paint,scale,flags,atlas;
#define zsPlace point
#define zsRise rise
${periodPars}
void main(){
 ${periodClip}
 int f=int(flags.x+.5);
 vec3 n=normalize(norm),d=point-cameraPosition;
 float dist=length(d);
 vec3 c=paint.rgb*tint.rgb;
 if((f&16)!=0){
  float r=pow(1.-abs(dot(n,d/max(dist,.001))),3.);
  c=mix(vec3(.046,.076,.10),vec3(.53,.68,.75),.15+.64*r+.12*n.y);
 }else if(paint.w>=0.){
  if((f&8)!=0){
   vec2 a=(f&8192)!=0?fract(coord):clamp(coord,vec2(.001),vec2(.999));
   vec4 decal=textureLod(zsAtlas,vec3(atlas.xy+a*atlas.zw,paint.w),atlasMip);
   if(decal.a<.42)discard;
   c*=decal.rgb;
  }else{
   vec2 st=(f&1)!=0?coord:abs(n.y)>.65?point.xz:vec2(dot(vec2(n.z,-n.x),point.xz),point.y);
   vec3 scan=textureLod(zsAlbedo,vec3(st*scale.x,paint.w),floorMip).rgb;
   c*=(f&1024)!=0?mix(vec3(.78),vec3(1.12),scan):scan;
  }
 }
 float sun=max(dot(n,normalize(vec3(.51,.82,-.32))),0.);
 c*=mix(.42,1.,tint.a)*(.68+.31*n.y+.94*sun);
 c=mix(c,vec3(.66,.79,.88),smoothstep(70.,1190.,dist)*.78);
 gl_FragColor=vec4(pow(max(c*day,vec3(.0))/(vec3(.9)+c*.39),vec3(.4545)),1.);
}`
export function streetPass(T,renderer,materials,geometry,draw,uniforms){
 const world=new T.Scene(),m=materials.doc
 const day={value:1},sun=new T.DirectionalLight(0xfff2db,2.05),sky=new T.HemisphereLight(0xf3fbff,0xafa49b,1.85)
 const blue=new T.Color(0xb8dafa)
 world.background=blue.clone()
 sun.position.set(7,11,-5)
 world.add(sky,sun)
 const mat=new T.ShaderMaterial({uniforms:{...uniforms,day,zsTable:{value:materials.table},zsAlbedo:{value:materials.arrays.albedo},
  zsAtlas:{value:materials.atlas},floorMip:{value:m.big-Math.log2(m.size/materials.arrays.albedo.image.width)},
  atlasMip:{value:0}},vertexShader,fragmentShader,side:T.DoubleSide,toneMapped:false})
 const screen=new T.Mesh(geometry,mat)
 screen.frustumCulled=false
 screen.onAfterRender=()=>draw(mat)
 world.add(screen)
 const initial=world.children.length
 return {render(cam,extras,minute){
  const phase=(minute-360)*Math.PI/720
  day.value=minute==null?1:.28+.72*Math.max(0,Math.sin(phase))
  world.background.copy(blue).multiplyScalar(day.value)
  sky.intensity=1.85*day.value;sun.intensity=2.05*day.value
  if(minute!=null)sun.position.set(-10*Math.cos(phase),11*day.value,-5)
  else sun.position.set(7,11,-5)
  if(extras)for(const o of extras)if(o?.visible)world.children.push(o)
  const shadows=renderer.shadowMap.enabled
  renderer.shadowMap.enabled=false
  try{renderer.render(world,cam)}
  finally{renderer.shadowMap.enabled=shadows;world.children.length=initial}
 },dispose:()=>mat.dispose()}
}
