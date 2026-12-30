// One step of the light pyramid, down or up. The nine tap kernel is wide
// enough that no scale shows its pixels in the halo. On the way up the finer
// level of the same size is mixed back in, which gives a continuous falloff.
varying vec2 coord;
uniform sampler2D sourceLevel,finerLevel;
uniform vec2 deltaUV;
uniform float spread;
void main(){
 vec2 s=deltaUV;
 vec3 m=textureLod(sourceLevel,coord,0.).rgb*.24;
 m+=.115*(textureLod(sourceLevel,coord+vec2(s.x,0.),0.).rgb+textureLod(sourceLevel,coord-vec2(s.x,0.),0.).rgb+
 textureLod(sourceLevel,coord+vec2(0.,s.y),0.).rgb+textureLod(sourceLevel,coord-vec2(0.,s.y),0.).rgb);
 m+=.075*(textureLod(sourceLevel,coord+s,0.).rgb+textureLod(sourceLevel,coord-s,0.).rgb+
 textureLod(sourceLevel,coord+vec2(s.x,-s.y),0.).rgb+textureLod(sourceLevel,coord+vec2(-s.x,s.y),0.).rgb);
 if(spread<1.)m=mix(textureLod(finerLevel,coord,0.).rgb,m,spread);
 gl_FragColor=vec4(m,1.);
}
