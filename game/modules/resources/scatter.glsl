// Light meter. One pixel holds the mean log luminance of the frame, weighted
// towards the middle and the lower half like the meter of a camera, because
// people expose for the street and not for the sky. Alpha blending with the
// previous value lets the eye adapt over about a second.
uniform sampler2D smallest;
uniform float adapt;
void main(){
 float sum=0.,total=0.;
 for(int j=0;j<7;j++)for(int i=0;i<10;i++){
  vec2 uv=(vec2(float(i),float(j))+.5)/vec2(10.,7.);
  float Y=dot(textureLod(smallest,uv,0.).rgb,vec3(.2126,.7152,.0722));
  vec2 v=uv-vec2(.5,.42);
  float w=.25+exp(-dot(v,v)*5.);
  sum+=w*clamp(log2(max(Y,1e-5)),-9.,3.);
  total+=w;
 }
 gl_FragColor=vec4(vec3(sum/total),adapt);
}
