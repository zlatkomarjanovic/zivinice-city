// First step of the light pyramid. Every pixel counts, there is no threshold:
// the glare of a lens is a small share of all light, not an effect that starts
// at some brightness. Weighting by luminance keeps one tiny spark from
// flickering through the whole pyramid.
varying vec2 coord;
uniform sampler2D litFrame;
uniform vec2 litTexel;
vec4 gather(vec2 p){
 vec3 c=min(max(textureLod(litFrame,p,0.).rgb,vec3(0.)),vec3(120.));
 float w=1./(1.+.4*max(c.r,max(c.g,c.b)));
 return vec4(c*w,w);
}
void main(){
 vec2 s=litTexel*.5;
 vec4 m=gather(coord+s)+gather(coord-s)+gather(coord+vec2(s.x,-s.y))+gather(coord+vec2(-s.x,s.y));
 gl_FragColor=vec4(m.rgb/m.a,1.);
}
