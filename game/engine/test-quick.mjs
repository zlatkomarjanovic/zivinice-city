import assert from 'node:assert/strict'
import * as T from 'three'
import {createSurface} from './surface.js'
import {quickText} from './quick.js'

// Run the same opaque material hook as the tile renderer on Three's actual GLSL.
for(const profile of ['standard','high','phone']){
 const surface=createSurface({T,profile})
 const shader={...T.ShaderLib.standard,uniforms:{}}
 surface.opaque.onBeforeCompile(shader)
 const full=shader.fragmentShader
 if(profile!=='phone')assert.match(full,/light\.color\*=zvVisibility;/)
 for(const night of [false,true])for(const snow of [false,true]){
  const options={night,snow},quick=quickText(full,options)
  assert.doesNotMatch(quick,/light\.color\*=zvVisibility;/)
  if(profile!=='phone'){
   assert.match(quick,/void zvDirectional\([^)]*\)\s*\{\s*getDirectionalLightInfo\(src,light\);\s*\}/)
   const old=full.replace('light.color*=zvVisibility;','')
   assert.equal(quickText(old,options),quick,'legacy preview should use the fixed source')
  }
  assert.equal(quickText(quick,options),quick,'program key must be stable')
 }
}
console.log('First tile material uses a complete directional light function')
