// Decode after filtering. The linear combination remains continuous across
// both the byte carry and the azimuth seam.
float slope=d.y/max(.001,length(d.xz));
float edgePx=max(.00087,abs(fwidth(d.y))*1.27);
if(slope<.32){
 float az=atan(d.z,d.x)*.1591549431;
 float glowR=pow(max(0.,mu),9.);
 float hazeR=exp(-abs(slope-.025)*19.);
 vec3 airR=mix(vec3(.47,.292,.314),vec3(.968,.337,.118),west);
 col=mix(col,airR,.55*hazeR*(1.-core));
 float detailR=noise3(vec3(d.xz*167.,4.));
 float grainR=noise3(vec3(d.xz*195.,slope*173.));
 for(int i=2;i>=0;i--){
  float layerR=float(i);
  vec4 packedR=textureLod(horizonDEM,vec2(az,(layerR+.5)/3.),0.);
  float edge=dot(mix(packedR.rg,packedR.ba,ridgeMix),vec2(256.,1.)/257.)-.3;
  edge+=(.0011*detailR+.00044*grainR-.00076)*(1.-layerR*.19);
  float below=max(0.,edge-slope);
  float fogR=exp(-below*41.);
  vec3 wood=mix(vec3(.085,.082,.135),vec3(.192,.106,.109),west);
  wood*=.955+.089*detailR+.074*grainR;
  float depthR=.035+.149*layerR+.122*fogR+.06*glowR;
  vec3 relief=mix(wood,airR,depthR);
  relief=mix(relief,vec3(.065,.052,.081),smoothstep(.04,.37,below)*.84);
  relief+=vec3(.088,.038,.013)*glowR*fogR;
  float soft=edgePx+.0011+layerR*.00065;
  // Scatter toward the valley floor, retaining the measured profile.
  float foot=1.-smoothstep(-.003,.031+layerR*.004,slope);
  relief=mix(relief,valleyMist(d,star),foot);
  col=mix(col,relief,1.-smoothstep(edge-soft,edge+soft,slope));
 }
}
