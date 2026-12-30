import {lieRows,LIE_BIT} from './surface-weather.js'
// Normalized depth runs from the outer shell (0) to the solid core (1).
// Caller supplies zvDepth(uv). The derivatives for its mip must be taken before
// the loop. Only a mesh with a physical perimeter may define ZV_BOUNDED.
export const march = `
float zvVisibility=1.;
vec2 zvRelief(vec2 start, vec3 eye, vec3 sun, vec2 scale, float fade){
 float nz=clamp(eye.z,0.,1.);
 vec2 viewSlope=-eye.xy/max(nz,.125)*scale*fade;
 #ifdef ZV_FINE
  const int limit=32;
  const int shadowLimit=12;
 #else
  const int limit=16;
  const int shadowLimit=6;
 #endif
 int count=int(ceil(mix(6.,float(limit),(1.-nz)*fade)));
 float stride=1./float(count);
 float lo=0.,hi=0.,positive=zvDepth(start),negative=positive;
 vec2 pos=start;
 for(int j=1;j<=limit;j++){
  if(j>count||negative<=0.)break;
  lo=hi;positive=negative;
  hi=float(j)*stride;
  pos=start+viewSlope*hi;
  #ifdef ZV_BOUNDED
   // If the last step overshot the edge, test the edge itself. A hit
   // between the previous sample and the perimeter must not be discarded.
   if(any(greaterThan(abs(pos-.5),vec2(.5)))){
    vec2 reach=(step(vec2(0.),viewSlope)-start)/mix(vec2(1.),viewSlope,greaterThan(abs(viewSlope),vec2(1e-8)));
    if(abs(viewSlope.x)<1e-8)reach.x=2.;
    if(abs(viewSlope.y)<1e-8)reach.y=2.;
    hi=min(reach.x,reach.y);
    pos=clamp(start+viewSlope*hi,0.,1.);
    negative=zvDepth(pos)-hi;
    if(negative>0.)discard;
    break;
   }
  #endif
  negative=zvDepth(pos)-hi;
 }
 // Keep a bracket around the first crossing, then interpolate the residual.
 for(int j=0;j<2;j++){
  float t=(lo+hi)*.5;
  float r=zvDepth(start+viewSlope*t)-t;
  if(r>0.){lo=t;positive=r;}else{hi=t;negative=r;}
 }
 float hit=mix(lo,hi,positive/max(positive-negative,1e-6));
 pos=start+viewSlope*hit;
 if(sun.z>.035&&sun.z<.9999&&hit>.035){
  int steps=int(ceil(mix(3.,float(shadowLimit),fade*(1.-sun.z))));
  vec2 rise=sun.xy/max(sun.z,.11)*scale*fade;
  float shade=0.;
  for(int j=1;j<=shadowLimit;j++){
   if(j>steps)break;
   float u=float(j)/float(steps+1),dz=hit*u;
   vec2 p=pos+rise*dz;
   #ifdef ZV_BOUNDED
    if(any(greaterThan(abs(p-.5),vec2(.5))))break;
   #endif
   float blocker=hit-dz-zvDepth(p);
   shade=max(shade,smoothstep(.026,.088+.12*u,blocker));
   if(shade>.99)break;
  }
  zvVisibility=1.-.84*shade*fade*smoothstep(.035,.14,sun.z);
 }
 return pos;
}
`

// Keep the light loop intact for cascades and daylight. Only the first
// directional source is the sun. Street lamps and sky remain unattenuated.
export function shadeSun(T,s){
 const hook='#include <lights_pars_begin>'
 if(!T.ShaderChunk.lights_pars_begin.includes('getDirectionalLightInfo'))throw Error('Relief: unknown directional lighting chunk')
 return s.replace(hook,hook+`
#if NUM_DIR_LIGHTS > 0
 void zvDirectional(const in DirectionalLight src,out IncidentLight light){
  getDirectionalLightInfo(src,light);
  if(all(equal(src.direction,directionalLights[0].direction)))light.color*=zvVisibility;
 }
 #define getDirectionalLightInfo zvDirectional
#endif
`)
}

// Steps of 2 mm in bits 17 to 20 of the runtime material flag word. Bits 21 and 22 hold the
// use of the ground (surface-weather.js).
// The cooked table and network format do not change.
export function reliefMM(name){
 if(/^roof_clay/.test(name))return 29
 if(/^(brick_|block_|cobble|bark_|river_stones)/.test(name))return 21
 if(/^(paver|stone_|gravel|soil_|roof_|sheet_|wood_planks)/.test(name))return 13
 if(/^(concrete_|asphalt_|plaster_worn|grass_|leaves|sand)/.test(name))return 7
 if(/^(plaster_|wood_|metal_rusty)/.test(name))return 3
 return 0
}
export function reliefRows(doc,cells){
 lieRows(doc,cells)
 let count=0
 for(const r of doc.rows){
  const p=r.id*16,flags=cells[p+8]&(131071|3*LIE_BIT)
  const layer=doc.layers?.[cells[p+3]]
  if(!layer||(flags&(8|16|65536))||layer.height===.50196||cells[p+7]<=.01)continue
  const mm=reliefMM(layer.name)
  if(mm){cells[p+8]=flags+131072*Math.min(15,Math.round(mm/2));count++}
 }
 return count
}
