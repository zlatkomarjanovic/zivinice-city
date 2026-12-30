module.exports=function weather(file,replace,section){
 const read=f=>require('fs').readFileSync(f,'utf8')
 if(file==='atmosphere.js'){
  replace('const uniforms={gold:',`const horizonDEM=new T.DataTexture(new Uint8Array(1536*3*4),1536,3)
 horizonDEM.wrapS=T.RepeatWrapping
 horizonDEM.minFilter=horizonDEM.magFilter=T.LinearFilter
 horizonDEM.needsUpdate=true
 const uniforms={horizonDEM:{value:horizonDEM},ridgeMix:{value:0},gold:`)
  replace('uniform float clock,cover,dusk;', 'uniform sampler2D horizonDEM; uniform float ridgeMix,clock,cover,dusk;')
  replace('cover:{value:.372}','cover:{value:.453}')
  replace('vec3 wind=vec3(clock*.026,clock*.0018,-clock*.0092);','vec3 wind=vec3(clock*.050,clock*.004,-clock*.0177);')
  replace('base+wind*(a*.21)','base+vec3(.6*sin(.085*clock+a),.15,.22)*a')
  replace('vec3(clock*.016,7.,-clock*.014)','vec3(clock*.037,7.,-clock*.034)')
  replace('local-.625+cover*.265-a*a*.68','local-.621+cover*.265-a*a*.735')
  replace('float alpha=clamp(amount*2.1,0.,1.);','float alpha=1.-exp(-amount*2.34);')
  replace('.008*clock,.006*clock,0.', '.043*clock,-.015*clock,.026*sin(clock*.12)')
  replace('float noise3(vec3 x)',read('aerosol.glsl')+'\nfloat noise3(vec3 x)')
  replace('gl_FragColor=vec4(col,1.);',read('shafts.glsl')+'\n'+read('ridges.glsl')+'\n gl_FragColor=vec4(col,1.);')
 }
 if(file==='fields.js'){
  const ridge=read('ridge.js').split('if(typeof module')[0]
  section('// Render the surrounding ridgelines','const F = data.fields',ridge+'\n const terrainLOD=data.far&&movingRidges(data.far,city.skyUniforms,G)')
  replace('vec2(.92,.39)','vec2(-.943,.333)')
  replace('(performance.now() * .001) % 3600','parent.sceneTime()*.001')
 }
 if(file==='canopy.js'){
  replace('float wave=uT*.73-phase*.185;', 'float wave=uT*.97-phase*.129+.32*sin(uT*.46+windRoot.y*.042);')
  replace('heightWind*heightWind*.00135','heightWind*heightWind*.00187')
  replace('heightWind*.028','heightWind*.039')
 }
 if(file==='urban.js'||file==='roadkit.js'){
  replace('const wireMat=new T.LineBasicMaterial',`function softenWire(shader){
   shader.vertexShader='varying float wireCoverage;\\n'+shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\\nwireCoverage=(1.-smoothstep(44.,174.,length(mvPosition.xyz)))*min(1.,27./max(1.,-mvPosition.z));')
   shader.fragmentShader='varying float wireCoverage;\\n'+shader.fragmentShader.replace('#include <opaque_fragment>','diffuseColor.a*=wireCoverage;\\n#include <opaque_fragment>')
  }
  const wireMat=new T.LineBasicMaterial`)
  replace('const m=new T.LineSegments(g,wireMat)','wireMat.onBeforeCompile=softenWire;const m=new T.LineSegments(g,wireMat)')
 }
}
