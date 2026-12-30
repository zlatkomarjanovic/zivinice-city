import {rigidGLSL} from './motion-field.js'
import {skyGLSL} from './atmosphere.js'

// Constants of the tone curve, fitted against stills of the walk video and the
// drone flight of August 2026 (see .venv/light/fit.py in the working tree).
export const tone={TOE:.55,WHITE:10.5,KEY:.42,LOCAL:.1,HUE:.6,SATURATION:1.04,METER:-1.2,LIMIT:.6,GRAIN:.006}

// The programs live in the WASM pack next to their pass order. Add the parts
// they share with the scene materials: the sky and the motion of vehicles.
export function opticalProgram(src,pass){
 if(pass===5)src=src.replace('//SKY',()=>skyGLSL)
 if(pass===8){
  src=src.replace('//MOTION',()=>rigidGLSL)
  // The released WASM also consumes these definitions. Preserve daytime
  // metering, but stop lifting unlit halls and deep shadows at midnight.
  for(const [k,v] of Object.entries(tone)){
   const attenuation=k==='LIMIT'?.68:k==='LOCAL'?.6:0
   const value=attenuation?'('+v.toFixed(4)+'*(1.0-'+attenuation+'*smoothstep(.55,1.,lampGlow)))':v.toFixed(4)
   src='#define '+k+' '+value+'\n'+src
  }
 }
 return src
}
// The composite alone, under the name it had before the passes were split.
export const opticalResolve=src=>opticalProgram(src,5)
