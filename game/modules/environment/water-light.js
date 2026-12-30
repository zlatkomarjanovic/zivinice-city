// Light that a moving water surface gathers on the floor below it and throws back
// onto the stone above it.
//
// The waves are those of the surface: the shader of the water passes its own slope
// function. A point of the floor is carried back along the refracted sun to the
// surface, one step finds the wave that lights it, and the bending of the surface
// there says how much the light is gathered or spread: 1/det(1-reach*dSlope).
// Nothing is a picture, so nothing repeats. The result multiplies the direct light
// of the sun after its shadow test, which gives the pattern the colour, the shadow,
// the cloud and the night of the real sun without a rule of its own.
import * as T from 'three'

// Fine wind ripples, shared by all basins. Five directions without a common
// period, bent by two slow ones. Slope in xz, as it is added to the normal.
export const rippleGLSL=`
 vec2 zvRipple(vec2 p,float t){
  p+=.085*vec2(sin(1.83*p.y+.31*t),sin(2.27*p.x-.23*t))+.031*vec2(sin(5.1*p.y-.47*t+1.),sin(4.37*p.x+.41*t+2.));
  return vec2(.934,.357)*.0215*sin(dot(p,vec2(17.93,6.85))+1.93*t)
   +vec2(-.413,.911)*.0190*sin(dot(p,vec2(-9.71,21.42))+2.31*t+1.7)
   +vec2(.707,-.707)*.0147*sin(dot(p,vec2(21.6,-21.6))-2.72*t+.6)
   +vec2(.242,.970)*.0118*sin(dot(p,vec2(9.27,37.2))+3.07*t+4.1)
   +vec2(-.985,.174)*.0101*sin(dot(p,vec2(-45.3,8.0))+3.36*t+2.9);
 }
`
// Needs a function "vec2 slope(vec2 p,float t)" by the given name. zvGather answers
// with the light at a floor point, 1 on average. reach: metres that a slope of one
// moves the light, a quarter of the depth below water, twice the height above it.
export const gatherGLSL=(slope,name='zvGather')=>`
 float ${name}(vec2 q,float reach,float t){
  vec2 x=q+reach*${slope}(q,t);
  vec2 s=${slope}(x,t);
  x=q+reach*s;
  const float e=.011;
  vec2 a=(${slope}(x+vec2(e,0.),t)-s)/e,b=(${slope}(x+vec2(0.,e),t)-s)/e;
  float bend=abs((1.-reach*a.x)*(1.-reach*b.y)-reach*reach*a.y*b.x);
  return min(1./max(bend,.17),4.6);
 }
`
// How strongly the pattern shows at a pixel: not under a low sun, in rain, or where a
// pixel is wider than its lines.
export const showGLSL=`
 float zvPatternShown(float sunUp,vec2 at){
  vec2 w=fwidth(at);
  float s=smoothstep(.07,.42,sunUp)*(1.-smoothstep(.025,.11,max(w.x,w.y)));
  #ifdef ZV_WEATHER
   s*=(1.-.85*smoothstep(0.,.45,zvWeather.x))*(1.-smoothstep(.02,.3,zvWeather.z));
  #endif
  return s;
 }
`
// The sun below the surface: travel direction in the water, zero without a sun.
export const sunBelow=`
   #if NUM_DIR_LIGHTS > 0
    vec3 zvSunIn=inverseTransformDirection(directionalLights[0].direction,viewMatrix);
   #else
    vec3 zvSunIn=vec3(0.,-1.,0.);
   #endif
   vec3 zvSunDown=refract(-zvSunIn,vec3(0.,1.,0.),.75);
`

// The same light thrown upwards: a thin skin over the stone that adds what the water
// mirrors onto it. Lit only where the mirrored piece of water itself has sun.
// options: name, level (local height of the water), inner and outer radius of the
// open water, slope (GLSL with parkSlope-like function), call (its name), time.
export function glimmer(geometry,{name='water light',level,inner,outer,slope,call,time,albedo=0xb4ab98,gain=2.4}){
 const m=new T.MeshLambertMaterial({color:albedo,side:T.DoubleSide,transparent:true,depthWrite:false,fog:false,
  polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4,
  blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor})
 m.name=name
 m.customProgramCacheKey=()=>'water-glimmer-1'+call
 m.onBeforeCompile=s=>{
  s.uniforms.glimmerTime=time
  s.vertexShader='varying vec3 glimmerP,glimmerN;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nglimmerP=position;glimmerN=normal;')
  s.fragmentShader='varying vec3 glimmerP,glimmerN;uniform float glimmerTime;\n'+s.fragmentShader
   .replace('#include <shadowmap_pars_fragment>',()=>'vec3 zvShift=vec3(0.);\n'+T.ShaderChunk.shadowmap_pars_fragment.replace('vec4(vZvSun,1.)','vec4(vZvSun+zvShift,1.)')+slope+gatherGLSL(call)+showGLSL)
   .replace('#include <opaque_fragment>',`
    {
     ${sunBelow}
     float rise=glimmerP.y-(${level.toFixed(4)});
     vec2 at=glimmerP.xz+zvSunIn.xz*rise/max(zvSunIn.y,.05);
     float r=length(at),lit=0.;
     vec3 up=vec3(-zvSunIn.x,zvSunIn.y,-zvSunIn.z);
     float faces=max(0.,-dot(normalize(glimmerN),up));
     float shown=zvPatternShown(zvSunIn.y,at)*smoothstep(${inner.toFixed(3)},${(inner+.12).toFixed(3)},r)*(1.-smoothstep(${(outer-.1).toFixed(3)},${outer.toFixed(3)},r));
     float light=zvGather(at,clamp(2.*rise,.05,.62),glimmerTime);
     #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS == 2
      zvShift=vec3(at.x-glimmerP.x,-rise,at.y-glimmerP.z);
      lit=receiveShadow?zvSunShadow(vec3(0.,1.,0.)):0.;
     #endif
     float fres=.0204+.9796*pow(1.-clamp(zvSunIn.y,0.,1.),5.);
     vec3 sunlight=vec3(0.);
     #if NUM_DIR_LIGHTS > 0
      sunlight=directionalLights[0].color;
     #endif
     // Only the gathered part: the even part is already in the light of the town.
     gl_FragColor=vec4(diffuseColor.rgb*.3183*sunlight*(${gain.toFixed(2)}*fres*faces*lit*shown*max(light-.55,0.)),0.);
    }`)
 }
 const mesh=new T.Mesh(geometry,m)
 mesh.name=name;mesh.receiveShadow=true;mesh.castShadow=false;mesh.renderOrder=1
 return mesh
}
