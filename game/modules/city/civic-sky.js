// The baked light of the town (daylight.js) was computed while the centre was
// still one solid block over its whole plan. Upper walls that now stand back
// from that outline lie inside the old block, where the bake says "no sky", and
// they render nearly black. Every face of the centre carries its own visibility
// in the vertex colours (civic-ao.mjs), so inside the old block only that one
// counts. The figure is what a free wall sees with the hall opposite.
// Goes behind the light loop of daylight.js, which announces skyVis, specVis,
// wallNormal, zvAbove and streetPoint with ZV_SKYVIS.
export const bkcSky=`
 #ifdef ZV_SKYVIS
 {
  vec2 civic=streetPoint.xz-vec2(-167.55,-683.49);
  civic=vec2(dot(civic,vec2(.83371,.5522)),dot(civic,vec2(-.5522,.83371)))-vec2(-14.,-25.);
  float inside=(1.-smoothstep(28.8,29.4,abs(civic.x)))*(1.-smoothstep(15.6,16.2,abs(civic.y)))*smoothstep(5.4,6.4,zvAbove);
  float open=max(skyVis,inside*(.72+.42*min(wallNormal.y,0.)));
  reflectedLight.indirectDiffuse*=(.13+.87*open)/(.13+.87*skyVis);
  reflectedLight.indirectSpecular*=(.12+.88*max(specVis,open))/(.12+.88*specVis);
  skyVis=open;
 }
 #endif
`
// Chain the correction behind whatever the surface library already does.
// daylight.js replaces the same token later and puts its own code in front.
// The library (pbr.js) rebuilds the hook of its materials from userData.mtCore
// whenever a later module extends it, so the correction has to sit there: put
// on the outside it was lost, and only the prints on the wall were corrected.
export function openSky(m){
 const core=!!m.userData.mtCore,old=core?m.userData.mtCore:m.onBeforeCompile,key=m.customProgramCacheKey
 const chained=function(shader,renderer){
  old?.call(this,shader,renderer)
  shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n'+bkcSky)
 }
 if(core){
  const finalize=m.userData.mtFinalize
  m.userData.mtCore=chained
  m.onBeforeCompile=function(shader,renderer){m.userData.mtCore.call(this,shader,renderer);finalize?.(shader)}
 }else m.onBeforeCompile=chained
 m.customProgramCacheKey=function(){return key.call(this)+'|civicSky2'}
 return m
}
