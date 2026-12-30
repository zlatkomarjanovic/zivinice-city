import * as T from 'three'

// Light in skin and along the outline, for the player and the people next to the camera.
//   Under the skin light spreads by some millimetres, red the farthest. So the edge
//   between lit and unlit is soft and a little warmer, and the ears, nose and fingers
//   of the player glow a little when the sun is behind them.
//   Whether the sun gets there is asked of the sun maps once more, from a point a
//   finger's breadth further towards the sun: behind an ear that point is outside
//   again, behind a head it is not. Everything is a share of the sun that is really
//   there, nothing shines by itself. At night all of it is zero.
//   The rim is sky and low sun on fibres and down at grazing angles. It is meant to
//   be missed only when it is gone.
// from: 'map' reads the mask of player.glb (blue: skin, red: thin parts),
//       'garment' takes the mark of people/bake.py and leaves out hair and eyes by colour.
export function skinLight(material,from='map'){
 const previous=material.onBeforeCompile,key=material.customProgramCacheKey()
 material.customProgramCacheKey=()=>key+'/skin3'+from
 material.onBeforeCompile=function(s,r){
  previous.call(this,s,r)
  if(from==='garment'){
   s.vertexShader='varying float zvFlesh;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n zvFlesh=abs(garment.x-4.)<.5?1.:0.;')
   s.fragmentShader='varying float zvFlesh;\n'+s.fragmentShader
  }
  const mask=from==='map'?'zvSkin=texelRoughness.b;zvThin=texelRoughness.r;':`{
    vec3 c=diffuseColor.rgb;float l=dot(c,vec3(.3,.59,.11));
    zvSkin=smoothstep(.985,.9995,zvFlesh)*smoothstep(.045,.12,l)*smoothstep(1.7,2.3,c.r/max(c.b,.01))*smoothstep(1.5,1.85,c.r/max(c.g,.01));}
    // Linear colours: fair hair is yellower than any skin, dark hair darker.
    // Ears and noses are not marked on these people, so nothing shines through.
    // Skin is smoother than cloth.
    roughnessFactor=mix(roughnessFactor,.56,zvSkin);`
  const shifted=()=>'vec3 zvShift=vec3(0.);float zvSkin=0.,zvThin=0.;\n'+T.ShaderChunk.shadowmap_pars_fragment.replace('vec4(vZvSun,1.)','vec4(vZvSun+zvShift,1.)')
  s.fragmentShader=s.fragmentShader
   .replace('#include <shadowmap_pars_fragment>',shifted)
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n'+mask)
   .replace('#include <lights_fragment_begin>',`#include <lights_fragment_begin>
    {
     float zvNear=1.-smoothstep(16.,24.,vViewPosition.z);
     vec3 zvV=normalize(vViewPosition);
     float zvGraze=1.-clamp(dot(normal,zvV),0.,1.);
     #if NUM_DIR_LIGHTS > 0
      vec3 zvL=directionalLights[0].direction,zvSun=directionalLights[0].color;
      float zvNL=dot(normal,zvL),zvLit=1.;
      #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS == 2
       highp vec3 zvAcross=cross(dFdx(vZvSun),dFdy(vZvSun));
       if(zvNear>0.&&dot(zvSun,zvSun)>1e-6&&(zvSkin>.02||zvGraze>.45)){
        zvShift=inverseTransformDirection(zvL,viewMatrix)*.022+inverseTransformDirection(normal,viewMatrix)*.008;
        zvLit=receiveShadow?zvSunShadow(zvAcross):1.;zvShift=vec3(0.);
       }
      #endif
      vec3 zvWrap=vec3(.15,.075,.05);
      vec3 zvSoft=max((vec3(zvNL)+zvWrap)/(1.+zvWrap),0.)-max(zvNL,0.);
      reflectedLight.directDiffuse+=zvNear*zvSkin*zvLit*zvSun*BRDF_Lambert(material.diffuseColor)*zvSoft*vec3(.8);
      float zvBehind=max(0.,-dot(zvV,normalize(zvL+normal*.35)));
      reflectedLight.directDiffuse+=zvNear*zvThin*zvLit*zvSun*RECIPROCAL_PI*vec3(.30,.105,.06)*(.12*max(-zvNL,0.)+.55*zvBehind*zvBehind*zvBehind);
      // Down and fibres against a low sun.
      float zvAgainst=max(0.,-dot(zvV,zvL));
      reflectedLight.directSpecular+=zvNear*zvLit*zvSun*RECIPROCAL_PI*zvGraze*zvGraze*zvGraze*(.02+.12*zvAgainst*zvAgainst)*clamp(zvNL+.45,0.,1.)*sqrt(max(material.diffuseColor,vec3(.01)));
     #endif
     #if defined( RE_IndirectDiffuse )
      float zvUpper=clamp(.45+.55*inverseTransformDirection(normal,viewMatrix).y,0.,1.);
      reflectedLight.indirectSpecular+=zvNear*irradiance*RECIPROCAL_PI*zvGraze*zvGraze*zvGraze*zvGraze*zvUpper*.075;
     #endif
    }`)
 }
 return material
}
