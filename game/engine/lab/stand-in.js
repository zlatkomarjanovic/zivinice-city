// Simple materials with the vertex layout of the tiles, for the lab only. The
// game uses engine/surface.js. Shows the three things a surface shader has to do:
// unpack the octahedral normal, read the material id, take part in the dissolve.
import {coverUniforms,coverVertexPars,coverFragmentPars} from '../cover.js'
export const PALETTE=[[.23,.31,.13],[.09,.09,.1],[.62,.58,.5],[.36,.13,.08],[.16,.17,.19],[.07,.12,.16],[.1,.24,.06],[.75,.75,.72],
 [.6,.5,.34],[.72,.64,.5],[.55,.33,.24],[.66,.66,.62],[.42,.47,.5],[.7,.55,.4],[.5,.56,.44],[.62,.44,.42],[.75,.7,.62],[.48,.4,.32],[.58,.6,.66],[.68,.6,.44],[.46,.3,.22],[.7,.68,.64],[.54,.5,.42],[.6,.62,.56]]
export function standIns(T,{count=false,tint=false}={}){
 const make=(o,name)=>{
  const m=new T.MeshStandardMaterial({roughness:.8,metalness:0,...o});m.name='lab '+name
  // Counting mode adds one per ground surface, whatever is in front.
  if(count)Object.assign(m,{blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,depthTest:false,depthWrite:false,transparent:true,side:T.DoubleSide,fog:false,toneMapped:false,polygonOffset:false})
  m.onBeforeCompile=s=>{
   Object.assign(s.uniforms,coverUniforms,{palette:{value:PALETTE.map(c=>new T.Vector3(...c))}})
   s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
    attribute float mid;attribute vec4 color;
    flat varying float vMid;varying vec4 vTint;varying vec2 vSpot;
    ${coverVertexPars}
    vec3 zvOct(vec2 e){vec3 n=vec3(e,1.-abs(e.x)-abs(e.y));float t=max(-n.z,0.);n.x+=n.x>=0.?-t:t;n.y+=n.y>=0.?-t:t;return normalize(n);}`)
    .replace('#include <beginnormal_vertex>','vec3 objectNormal=zvOct(normal.xy);')
    .replace('#include <begin_vertex>','#include <begin_vertex>\nvMid=mid;vTint=color;vSpot=uv;zvCoverVertex();')
   s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
    flat varying float vMid;varying vec4 vTint;varying vec2 vSpot;uniform vec3 palette[24];
    ${coverFragmentPars}`)
    .replace('#include <clipping_planes_fragment>','zvDissolve();\n#include <clipping_planes_fragment>')
    .replace('#include <color_fragment>',`
     diffuseColor.rgb*=palette[int(vMid+.5)%24]*pow(vTint.rgb*1.992,vec3(2.2))*mix(.55,1.,vTint.a);
     ${tint?'#ifdef ZV_DISSOLVE\n diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.3,0.),.5);\n#endif':''}
     ${name==='cutout'&&!count?'if(vMid<6.5&&vMid>5.5&&max(step(.12,fract(vSpot.x*3.)),step(.88,fract(vSpot.y)))<.5&&false)discard;if(fract(vSpot.x*5.)>.35&&fract(vSpot.y*2.)>.2)discard;':''}`)
   if(count)s.fragmentShader=s.fragmentShader.replace(/}\s*$/,' if(vMid>1.5)discard;gl_FragColor=vec4(vec3(1./255.),1.);}')
  }
  m.customProgramCacheKey=()=>'lab'+name+count+tint
  return m
 }
 return {opaque:make({},'opaque'),cutout:make({side:T.DoubleSide},'cutout'),glass:make({transparent:true,opacity:.45,roughness:.1,depthWrite:false},'glass'),decal:make({polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2},'decal')}
}
