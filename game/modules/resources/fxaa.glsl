// Edge-directed anti-aliasing on the display-referred frame (FXAA, public
// technique), for devices that run without history. Input is the encoded
// picture of the print pass, so edges weigh the way the eye sees them.
varying vec2 coord;
uniform sampler2D finalFrame;
uniform vec2 displayTexel;
vec3 tap(vec2 uv){return texture2D(finalFrame,uv).rgb;}
float lum(vec3 c){return dot(c,vec3(.299,.587,.114));}
void main(){
 vec2 t=displayTexel;
 vec3 m=tap(coord);
 vec3 nw=tap(coord+vec2(-1.,-1.)*t),ne=tap(coord+vec2(1.,-1.)*t);
 vec3 sw=tap(coord+vec2(-1.,1.)*t),se=tap(coord+vec2(1.,1.)*t);
 float lm=lum(m),lnw=lum(nw),lne=lum(ne),lsw=lum(sw),lse=lum(se);
 float lmin=min(lm,min(min(lnw,lne),min(lsw,lse)));
 float lmax=max(lm,max(max(lnw,lne),max(lsw,lse)));
 if(lmax-lmin<=.03){
  gl_FragColor=vec4(m,1.);
  return;
 }
 vec2 dir=vec2(-((lnw+lne)-(lsw+lse)),(lnw+lsw)-(lne+lse));
 float reduce=max((lnw+lne+lsw+lse)*.03125,.0078125);
 float rcp=1./(min(abs(dir.x),abs(dir.y))+reduce);
 dir=clamp(dir*rcp,vec2(-8.),vec2(8.))*t;
 vec3 a=.5*(tap(coord+dir*(1./3.-.5))+tap(coord+dir*(2./3.-.5)));
 vec3 b=a*.5+.25*(tap(coord+dir*-.5)+tap(coord+dir*.5));
 float lb=lum(b);
 vec3 c=(lb<lmin||lb>lmax)?a:b;
 // Leave flat areas and fine grain alone.
 float contrast=lmax-lmin;
 c=mix(m,c,smoothstep(.03,.12,contrast));
 gl_FragColor=vec4(c,1.);
}
