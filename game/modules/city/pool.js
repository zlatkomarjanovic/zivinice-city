import {rippleGLSL,gatherGLSL,showGLSL,sunBelow} from './water-light.js'
import {withMirror,mirrorApply} from './water-mirror.js'

// The still basin seen in the walk has a small wind ripple. Waves live in
// metres so camera movement never causes the reflected sun to swim.
//
// floor: how the ground shows through. depth is a number of metres, or a picture of
// the distance to the edge with its place and the depths it stands for:
// {map, box:[x,z,width,length], span, shallow, deep, slope}. colour is the ground,
// clear the share of light left after one metre there and back.
export function poolMaterial(T,time,floor=null){
 const mat=new T.MeshPhysicalMaterial({ior:1.33,roughness:.13,metalness:0,envMapIntensity:1.26})
 const f=floor,shape=f?.map?'edge':f?'flat':'plain'
 mat.customProgramCacheKey=()=> 'bulevar-pool-2'+shape
 mat.onBeforeCompile=shader=>{
  shader.uniforms.surfaceTime=time
  if(f)shader.uniforms.poolGround={value:new T.Color(f.colour)}
  if(f)shader.uniforms.poolClear={value:f.clear??.12}
  if(f?.map)Object.assign(shader.uniforms,{poolEdge:{value:f.map},poolBox:{value:new T.Vector4(...f.box)},poolDepths:{value:new T.Vector4(f.span,f.shallow,f.deep,f.slope)}})
  else if(f)shader.uniforms.poolDepth={value:f.depth}
  shader.fragmentShader=`uniform float surfaceTime;
   ${f?'uniform vec3 poolGround;uniform float poolClear;float poolShown=0.,poolDeep=0.;':''}
   ${f?.map?'uniform sampler2D poolEdge;uniform vec4 poolBox,poolDepths;':f?'uniform float poolDepth;':''}
   ${rippleGLSL}
   vec2 poolWaves(vec2 basin,float t){
    vec2 waves=vec2(.85,.53)*cos(dot(basin,vec2(12.,7.5))+t*1.41)*.0135;
    waves+=vec2(-.21,.978)*sin(dot(basin,vec2(-5.1,23.75))+t*2.16)*.017;
    waves+=vec2(.69,-.72)*sin(dot(basin,vec2(34.17,-35.9))-t*1.526)*.0088;
    return waves+vec2(.96,.27)*cos(dot(basin,vec2(5.3,1.49))-t*1.1)*.011;
   }
   vec2 poolLight(vec2 p,float t){return poolWaves(p,t)+zvRipple(p,t);}
  `+gatherGLSL('poolLight')+withMirror(shader)+shader.fragmentShader
   .replace('#include <lights_pars_begin>','#include <lights_pars_begin>\n'+showGLSL)
   .replace('#include <normal_fragment_maps>',`
   #include <normal_fragment_maps>
   vec3 poolWorld=cameraPosition-mat3(transpose(viewMatrix))*vViewPosition;
   vec2 basin=poolWorld.xz;
   float dist=length(vViewPosition);
   vec2 waves=poolWaves(basin,surfaceTime)*.72+.34*zvRipple(basin,surfaceTime);
   float fade=1.-smoothstep(11.,34.,dist);
   normal=normalize(normal+mat3(viewMatrix)*vec3(waves.x,0.,waves.y)*fade);
   float facing=clamp(dot(normal,normalize(vViewPosition)),0.,1.);
   diffuseColor.rgb*=vec3(.59,.8,.85)+.07*pow(1.-facing,3.);
   ${f?`{
    ${f.map?`float edge=texture2D(poolEdge,(basin-poolBox.xy)/poolBox.zw).r*poolDepths.x;
    poolDeep=mix(poolDepths.y,poolDepths.z,smoothstep(0.,poolDepths.w,edge+.12*sin(basin.x*1.7+sin(basin.y*2.3))));`:'poolDeep=poolDepth;'}
    // The floor through the water: the way down and back up to the eye.
    float way=poolDeep*.5*(1.+1./max(.35,facing));
    poolShown=pow(poolClear,way);
    vec3 eye=normalize(vViewPosition)*mat3(viewMatrix);
    vec2 g=basin+refract(-eye,normalize(vec3(waves.x,1.,waves.y)),.75).xz*poolDeep;
    float silt=.5+.22*sin(g.x*5.3+2.*sin(g.y*3.1))+.18*sin(g.y*11.7+3.*sin(g.x*7.3))+.1*sin(g.x*31.+g.y*27.);
    diffuseColor.rgb=mix(diffuseColor.rgb,poolGround*(.72+.5*silt),poolShown);
   }`:''}
   roughnessFactor=mix(.215,roughnessFactor,fade);
  `)
   .replace('#include <lights_fragment_maps>',f?`
   // The sun on the floor, gathered by the same waves (water-light.js).
   {
    ${sunBelow}
    vec3 eye=normalize(vViewPosition)*mat3(viewMatrix);
    vec2 q=basin+refract(-eye,vec3(0.,1.,0.),.75).xz*poolDeep+zvSunDown.xz/min(zvSunDown.y,-.2)*poolDeep;
    float shown=zvPatternShown(zvSunIn.y,basin)*clamp(poolShown*1.35,0.,1.);
    reflectedLight.directDiffuse*=mix(1.,.42+1.45*zvGather(q,clamp(poolDeep*1.1,.08,.5),surfaceTime),shown);
   }
   #include <lights_fragment_maps>`:'#include <lights_fragment_maps>')
   .replace('#include <opaque_fragment>',mirrorApply('.66')+'\n#include <opaque_fragment>')
 }
 return mat
}
