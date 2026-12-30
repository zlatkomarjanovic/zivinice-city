// Ground truth style ambient occlusion (horizon based, cosine weighted slice
// integral) on linearised scene depth, computed at half resolution. The
// resolve pass joins it with a depth aware filter and applies it only to the
// light of the sky. Screen space only: no hidden geometry.
varying vec2 coord;
uniform sampler2D zbuffer;
uniform vec2 planes,frustum,texel;
uniform float aoRadius,aoTurn;
const float PI=3.14159265;
float depthAt(vec2 uv){
 float z=textureLod(zbuffer,uv,0.).r;
 return planes.x/(1.-z*(1.-planes.x/planes.y));
}
vec3 viewPoint(vec2 uv,float d){return vec3((uv*2.-1.)*frustum,-1.)*d;}
// The middle of a small pixel lies on a corner of the depth texels. Without a
// clear choice the rounding differs from row to row and draws dark lines.
vec2 snapped(vec2 uv){return (floor(uv/texel+.25)+.5)*texel;}
vec3 surface(vec2 uv,vec3 p){
 vec2 e=texel;
 vec3 l=viewPoint(uv-vec2(e.x,0.),depthAt(uv-vec2(e.x,0.)))-p;
 vec3 r=viewPoint(uv+vec2(e.x,0.),depthAt(uv+vec2(e.x,0.)))-p;
 vec3 u=viewPoint(uv+vec2(0.,e.y),depthAt(uv+vec2(0.,e.y)))-p;
 vec3 b=viewPoint(uv-vec2(0.,e.y),depthAt(uv-vec2(0.,e.y)))-p;
 vec3 tx=abs(r.z)<abs(l.z)?r:-l;
 vec3 ty=abs(u.z)<abs(b.z)?u:-b;
 return normalize(cross(tx,ty)+vec3(0.,0.,1e-9));
}
void main(){
 vec2 here=snapped(coord);
 float d=depthAt(here);
 if(d>120.){gl_FragColor=vec4(1.);return;}
 vec3 p=viewPoint(here,d);
 vec3 n=surface(here,p);
 if(dot(n,-p)<0.)n=-n;
 vec3 V=normalize(-p);
 // Screen radius of the world radius, limited so that the near field stays cheap.
 float radiusPx=clamp(aoRadius/(2.*frustum.y*d)/texel.y,2.5,110.);
 // 3x3 pattern of slice angles and step offsets. With history the whole
 // pattern turns every frame and the average fills the gaps.
 ivec2 q=ivec2(mod(gl_FragCoord.xy,3.));
 float cellAt=float(q.x*3+q.y);
 float noise=fract((mod(cellAt*4.,9.)+.5)/9.+aoTurn);
 float jitter=fract((mod(cellAt*5.+2.,9.)+.5)/9.+aoTurn*1.618);
 float vis=0.;
 const int SLICES=2,STEPS=5;
 for(int s=0;s<SLICES;s++){
  float phi=(float(s)+noise)*PI/float(SLICES);
  vec2 dir=vec2(cos(phi),sin(phi));
  vec3 dirV=vec3(dir,0.);
  vec3 ortho=dirV-dot(dirV,V)*V;
  vec3 axis=normalize(cross(dirV,V));
  vec3 projN=n-axis*dot(n,axis);
  float projLen=length(projN);
  float sgn=sign(dot(ortho,projN));
  float cosN=clamp(dot(projN,V)/max(projLen,1e-4),-1.,1.);
  float nAngle=sgn*acos(cosN);
  float hc[2];
  hc[0]=-1.;hc[1]=-1.;
  for(int side=0;side<2;side++){
   float sd=side==0?-1.:1.;
   for(int k=0;k<STEPS;k++){
    float f=(float(k)+jitter)/float(STEPS);
    float px=max(1.3,f*f*radiusPx+1.);
    vec2 uv=snapped(coord+sd*dir*px*texel);
    if(any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.))))break;
    vec3 dl=viewPoint(uv,depthAt(uv))-p;
    float len=length(dl);
    float fall=clamp(1.-(len-aoRadius*.45)/(aoRadius*.55),0.,1.);
    // A little bias keeps flat ground at a shallow angle from occluding itself.
    float c=dot(dl/max(len,1e-4),V)-.03;
    hc[side]=max(hc[side],mix(-1.,c,fall));
   }
  }
  float h1=-acos(clamp(hc[0],-1.,1.));
  float h2=acos(clamp(hc[1],-1.,1.));
  h1=nAngle+max(h1-nAngle,-PI*.5);
  h2=nAngle+min(h2-nAngle,PI*.5);
  float sn=sin(nAngle);
  vis+=projLen*.25*((cosN+2.*h1*sn-cos(2.*h1-nAngle))+(cosN+2.*h2*sn-cos(2.*h2-nAngle)));
 }
 vis/=float(SLICES);
 // Carry linear depth alongside AO. Split it into two bytes so the
 // bilateral filter also works on devices with an RGBA8 fallback.
 float packedZ=d*(255./128.);
 gl_FragColor=vec4(clamp(vis,0.,1.),floor(packedZ)/255.,fract(packedZ),1.);
}
