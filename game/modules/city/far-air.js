// The fog of the weather lies in the valley. It is thickest on the ground and thins to a third
// in LAYER metres of height, for the streets, the hills around the town and the sky alike.
// Until 27 December 2026 the streets had the same fog at every height, the hills a formula of
// their own and the sky a third one. The hills stood dark on a white bank with a ruler edge.
//
//   scene.fog.density   is the fog at the height of the eye (weather.js: haze). From there the
//                       way to a point rises or falls by k layers and carries
//                       density * way * (1 - e^-k) / k. The sky (atmosphere.js) is the same sum
//                       to the end of the layer: density * 110 / sine of the angle.
//
// The chunk of three.js is changed once, before the first shader is built. It costs one more
// varying and one exp per pixel.
import * as T from 'three'
export const LAYER=48
export const airGLSL=`float zvAirTo(float way,float rise){
 float k=clamp(rise*${(1/LAYER).toFixed(6)},-40.,40.);
 return way*(abs(k)<.02?1.-.5*k:(1.-exp(-k))/k);
}
`
// The same in numbers: what is left of the light of a point after the fog.
export const seenThrough=(density,way,rise)=>{const k=Math.min(40,Math.max(-40,rise/LAYER)),t=density*way*(Math.abs(k)<.02?1-.5*k:(1-Math.exp(-k))/k);return Math.exp(-t*t)}
export function layFog(C=T.ShaderChunk){
 if(C.fog_vertex.includes('vFogRise'))return false
 const swap=(name,a,b)=>{const s=C[name];if(s.split(a).length!==2)throw Error('far-air: three.js has another '+name);C[name]=s.replace(a,()=>b)}
 const before={...C}
 try{
  swap('fog_pars_vertex','varying float vFogDepth;','varying float vFogDepth;varying float vFogRise;')
  // The second column of the view matrix is up, seen from the camera.
  swap('fog_vertex','vFogDepth = - mvPosition.z;','vFogDepth=-mvPosition.z;vFogRise=dot(mvPosition.xyz,viewMatrix[1].xyz);')
  swap('fog_pars_fragment','varying float vFogDepth;','varying float vFogDepth;varying float vFogRise;\n'+airGLSL)
  swap('fog_fragment','float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );','float zvAir=fogDensity*zvAirTo(vFogDepth,vFogRise);\n\t\tfloat fogFactor=1.-exp(-zvAir*zvAir);')
 }catch(e){for(const k of ['fog_pars_vertex','fog_vertex','fog_pars_fragment','fog_fragment'])C[k]=before[k];console.error(e);return false}
 return true
}
layFog()
