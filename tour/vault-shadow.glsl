// Sun elevation is about three degrees. Compare each depth sample
// against the tangent plane at its texel centre, rather than against the
// same receiver height on both sides of a long barrel vault.
vec3 receiver=c0.xyz/c0.w;
vec3 sx=dFdx(receiver),sy=dFdy(receiver);
float area=sx.x*sy.y-sx.y*sy.x;
vec2 grad=vec2(sx.z*sy.y-sy.z*sx.y,sy.z*sx.x-sx.z*sy.x);
grad=clamp(grad*(abs(area)>1.e-13?1./area:0.),vec2(-4.),vec2(4.));
float s0=1.;
if(e0<.47){
 vec2 size=directionalLightShadows[0].shadowMapSize;
 vec2 at=receiver.xy*size;
 vec2 mid=floor(at)+.5;
 float total=0.,occluded=0.;
 for(int iy=-1;iy<=1;iy++){
  for(int ix=-1;ix<=1;ix++){
   vec2 loc=mid+vec2(float(ix),float(iy));
   vec2 r=abs(loc-at);
   vec2 kernel=max(vec2(0.),1.5-r);
   float weight=kernel.x*kernel.y;
   float testZ=receiver.z+dot(grad,(loc-at)/size)+directionalLightShadows[0].shadowBias;
   float zSun=unpackRGBAToDepth(texture2D(directionalShadowMap[0],loc/size));
   occluded+=weight*smoothstep(-.00002,.00002,testZ-zSun);
   total+=weight;
  }
 }
 s0=1.-directionalLightShadows[0].shadowIntensity*occluded/max(total,.001);
}
