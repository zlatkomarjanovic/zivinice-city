// Light that hangs in the air near the camera, at half resolution: low sun
// between buildings and the glow under street lamps. Sun visibility of every
// step comes from the two shadow cascades that also shade the ground. A thin mist
// is always there (mist, world-clock.js): it lies low, deepest over the river and in
// hollows, moves in slow banks and glows where the sun comes through. RGB is the light added
// on the way, alpha the transmittance toward the surface. The clear haze over
// distance is part of the resolve pass, not of this one.
varying vec2 coord;
uniform sampler2D zbuffer;
uniform sampler2D cascadeDepth0,cascadeDepth1;
uniform mat4 cascadeClip0,cascadeClip1;
uniform vec2 planes,frustum,texel;
uniform mat3 eyeBasis;
uniform vec3 eyeSite,keyLight,sunTint;
uniform float direct,gold,twilight,cloud,fogGround,fogSteps,fogReach,lampGlow,nave;
uniform sampler2D fixtureIndex,fixtures;
uniform float fixtureStrength,fixtureFloor,mist,clock,aoTurn;
uniform vec3 airSky,airSun;
uniform vec2 fixtureOrigin;
float unpackDepth(vec4 v){return dot(v,vec4(255./256.,255./65536.,255./16777216.,1./16777216.));}
float lit(sampler2D map,mat4 clip,vec3 w,float bias,out float inside){
 vec3 c=(clip*vec4(w,1.)).xyz;
 float e=max(abs(c.x-.5),abs(c.y-.5));
 inside=(c.z>0.&&c.z<1.)?1.-smoothstep(.41,.47,e):0.;
 if(inside<=0.)return 1.;
 return step(c.z-bias,unpackDepth(textureLod(map,c.xy,0.)));
}
float sunVisible(vec3 w){
 float inside;
 float v=lit(cascadeDepth0,cascadeClip0,w,.000024,inside);
 if(inside>=1.)return v;
 float farWeight;
 float fv=lit(cascadeDepth1,cascadeClip1,w,.00014,farWeight);
 return mix(mix(1.,fv,farWeight),v,inside);
}
uniform vec4 airLamp[10],airHue[10]; // place and kind, colour times strength and height
uniform float airBeta;               // share of the light that a metre of air scatters
// Light of the nearest lamps on its way through the air. The steps lie at equal angles seen
// from the lamp, so four of them follow the peak near it (equi-angular sampling, Kulla and
// Fajardo 2012). A flat lamp lights only the air below itself, so nothing glows above it.
vec3 lampAir(vec3 ray,float limit,float jitter){
 vec3 sum=vec3(0.);
 for(int j=0;j<10;j++){
  vec4 head=airLamp[j],hue=airHue[j];
  if(hue.r+hue.g+hue.b<.01)continue;
  vec3 v=head.xyz-eyeSite;
  float mid=dot(ray,v),h=sqrt(max(dot(v,v)-mid*mid,.03)),from=0.,to=limit;
  if(head.w<.5){
   if(ray.y>1e-4)to=min(to,v.y/ray.y);else if(v.y<0.)from=v.y/min(ray.y,-1e-4);
  }
  if(to<=from)continue;
  float a=atan((from-mid)/h),b=atan((to-mid)/h),s=0.;
  for(int k=0;k<4;k++){
   float w=h*tan(mix(a,b,(float(k)+jitter)*.25)),t=mid+w,r=sqrt(h*h+w*w),c=(v.y-ray.y*t)/r;
   s+=(head.w<.5?.03+.97*smoothstep(.16,.70,c):.75)*exp(-airBeta*(t+r));
  }
  sum+=hue.rgb*(s*.25*(b-a)/h);
 }
 return sum*airBeta*.0796;
}
// Slow banks of mist, 20 to 90 metres long. Sines instead of a noise picture.
float banks(vec3 p){
 vec2 q=p.xz+vec2(clock*.55,-clock*.21);
 float a=sin(q.x*.041+1.7*sin(q.y*.019))+sin(q.y*.057+1.3*sin(q.x*.023+p.y*.11));
 float b=sin(q.x*.13+a+p.y*.23)+sin(q.y*.117-a*1.3);
 return clamp(1.+.30*a+.17*b,.15,2.);
}
void main(){
 if(nave>=.999){gl_FragColor=vec4(0.,0.,0.,1.);return;}
 vec2 uv=coord;
 float z=textureLod(zbuffer,uv+texel*.25,0.).r;
 float sky=step(1.,z);
 float depth=planes.x/(1.-z*(1.-planes.x/planes.y));
 vec3 ray=normalize(vec3((uv*2.-1.)*frustum,-1.));
 float reach=min(sky>.5?fogReach:depth/(-ray.z),fogReach);
 vec3 wd=eyeBasis*ray;
 float jitter=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715)))+aoTurn*4.944);
 float mu=clamp(dot(wd,keyLight),-1.,1.);
 // Aerosol scatters forward, so shafts show against the light and vanish
 // with the sun behind the camera.
 float shaft=gold*direct*(1.-cloud)*(.16+.84*pow(max(mu,0.),5.));
 vec3 acc=vec3(0.);
 float T=1.;
 float prev=0.;
 float N=fogSteps;
 float damp=1.+1.6*twilight;
 // Metres in which the mist thins to a third, and what it takes from a ray per metre.
 float deep=mix(26.,11.,mist),thick=mix(.00020,.0056,mist*mist);
 // Drops throw light forward: the side of the sun glows, the other shows the sky.
 vec3 toSun=airSun*(.030+.20*pow(max(mu,0.),6.)+.10*max(mu,0.));
 float spacing=mix(.16,.76,smoothstep(16.,92.,reach));
 for(int i=0;i<40;i++){
  if(float(i)>=N)break;
  // Jitter the evaluation point, never the length of the last segment.
  float s=(float(i)+1.)/N;
  float endT=reach*mix(s,s*s,spacing);
  float dt=endT-prev;
  float t=prev+dt*(.1+.8*jitter);
  prev=endT;
  vec3 p=eyeSite+wd*t;
  float h=max(p.y-fogGround,0.);
  float rho=.00016*damp*exp(-h/45.)+thick*exp(-max(p.y-fogGround,-9.)/deep)*banks(p);
  vec3 S=vec3(0.);
  float seen=direct>.002?sunVisible(p):0.;
  S+=airSky+toSun*seen;
  if(shaft>.002){
   float fade=smoothstep(0.,9.,t)*(1.-smoothstep(.72,1.,t/fogReach));
   acc+=sunTint*(shaft*seen*dt*.00085*exp(-h/30.)*fade);
  }
  vec3 lamp=vec3(0.);
  if(lampGlow>.001&&fixtureStrength>=0.&&t<54.){
   vec2 cell=floor((p.xz-fixtureOrigin)/1.5);
   if(all(greaterThanEqual(cell,vec2(0.)))&&all(lessThan(cell,vec2(96.)))){
    int band=int(clamp(floor((p.y-fixtureFloor)/2.5),0.,3.));
    ivec2 ij=ivec2(cell)*ivec2(2,1)+ivec2(0,band*96);
    vec4 slot=texelFetch(fixtureIndex,ij,0);
    if(slot.x>.5){
     for(int j=0;j<4;j++){
      int id=int(slot[j]);
      if(id==0)break;
      vec4 src=texelFetch(fixtures,ivec2(0,id),0);
      vec3 v=src.xyz-p;
      float d2=dot(v,v);
      if(d2>src.w*src.w)continue;
      vec4 pw=texelFetch(fixtures,ivec2(1,id),0);
      float e=1.-d2/(src.w*src.w);
      lamp+=pw.rgb*mix(pw.w,1.,fixtureStrength)*e*e/(1.+d2*.35);
     }
    }
   }
  }
  S+=lamp*lampGlow;
  float ext=rho*dt;
  float k=exp(-ext);
  acc+=T*S*(1.-k);
  T*=k;
 }
 if(lampGlow>.001)acc+=lampAir(wd,reach,jitter)*lampGlow;
 acc*=(1.-nave);
 T=mix(1.,T,1.-nave);
 gl_FragColor=vec4(acc,T);
}
