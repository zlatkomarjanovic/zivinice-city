// Deferred light on the drawn city, at the internal size and in linear light:
// soles, occlusion, contact shadows, wet reflections and the air in between. The lamps
// belong to the materials themselves (lamp-town.js), which know their own colour. Nothing here belongs to the camera, that is print.glsl.
varying vec2 coord;
 uniform vec3 keyLight,sunTint;
 uniform float gold,twilight,direct,cloud,clock,lampGlow;
 uniform vec4 streetEmitters[8];
 uniform float actorActive;
 uniform vec3 leftSole,rightSole;
 uniform vec2 texel,planes,frustum;
 uniform mat3 eyeBasis;
 uniform vec3 eyeSite,viewUp;
 uniform float wet,nave;
 uniform sampler2D frame,zbuffer;
 uniform sampler2D fogLayer,aoLayer;
 uniform float fogOn;
 uniform vec3 airDensity;
 uniform float airGround;
 //SKY

 float soleOcclusion(vec3 w,vec3 foot){
   vec3 d=(w-foot)*vec3(6.4,6.9,6.4);
   return exp(-dot(d,d));
 }
 float eyeDepth(float z){return planes.x/(1.-z*(1.-planes.x/planes.y));}
 float depthAt(vec2 uv){return eyeDepth(textureLod(zbuffer,uv,0.).r);}
 vec3 viewPoint(vec2 uv,float d){return vec3((uv*2.-1.)*frustum,-1.)*d;}
 uniform float aoTurn;
 vec3 gradient(vec3 p,vec2 uv,vec2 axis){
   vec3 a=p-viewPoint(uv-axis,depthAt(uv-axis));
   vec3 b=viewPoint(uv+axis,depthAt(uv+axis))-p;
   // Do not bridge a silhouette when one side belongs to the background.
   if(abs(a.z)>abs(b.z)*1.42+.00027)return b;
   if(abs(b.z)>abs(a.z)*1.42+.00027)return a;
   return .5*(a+b);
 }
 vec3 surface(vec2 uv,vec3 p){
   vec3 n=cross(gradient(p,uv,vec2(texel.x,0.)),gradient(p,uv,vec2(0.,texel.y)));
   return n*inversesqrt(max(dot(n,n),1.e-21));
 }
 // The low resolution layers join the full frame with weights from the depth
 // difference, so neither haze nor occlusion bleeds over an edge. The AO pass
 // uses a 3x3 pattern, nine neighbours average exactly one period of it.
 vec4 joined(sampler2D tex,vec2 uv,float d){
   vec2 size=vec2(textureSize(tex,0));
   vec2 pos=uv*size-.5;
   vec2 i0=floor(pos),f=pos-i0;
   vec4 sum=vec4(0.);
   float total=0.;
   for(int j=0;j<2;j++)for(int i=0;i<2;i++){
     vec2 c=(i0+vec2(float(i),float(j))+.5)/size;
     float w=(i==0?1.-f.x:f.x)*(j==0?1.-f.y:f.y)+.0005;
     w/=.015+abs(d-depthAt(c+texel*.25))/max(d,.4)*14.;
     sum+=textureLod(tex,c,0.)*w;
     total+=w;
   }
   return sum/total;
 }
 float occlusionJoined(vec2 uv,float d){
   if(d>=120.)return 1.;
   ivec2 size=textureSize(aoLayer,0);
   ivec2 base=ivec2(floor(uv*vec2(size)));
   float sum=0.,total=0.;
   for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){
     vec3 s=texelFetch(aoLayer,clamp(base+ivec2(i,j),ivec2(0),size-1),0).rgb;
     float dc=dot(s.gb,vec2(128.,128./255.));
     float w=1./(.02+abs(d-dc)/max(d,.4)*18.);
     sum+=s.r*w;
     total+=w;
   }
   float ao=sum/total;
   return ao>=0.&&ao<=1.?ao:1.;
 }
 float hash(vec2 p){vec3 a=fract(p.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
 float poolNoise(vec2 p){
   vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
   return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
 }
 // March the reflected ray in view space against linearised scene depth. A
 // ray that leaves the screen sees the sky, in the direction it points.
 vec3 reflectivePatches(vec3 src,vec3 p,vec3 n,float depth,float area,bool basin){
   vec2 pos=(eyeSite+eyeBasis*p).xz;
   float height=dot(-p,viewUp);
   if(basin){
    if(height<.03||depth>35.)return src;
   }else if(wet<.025||depth>40.||height<1.15||height>5.65||dot(n,viewUp)<.91)return src;
   if(area<.024)return src;
   // Perturb the reflection normal in world metres so ripples stay put on pans.
   float fadeWave=1.-smoothstep(8.,28.,depth);
   vec2 slope=vec2(poolNoise(pos*3.7),poolNoise(pos*6.2+8.3))-.5;
   // A film on asphalt follows the grains below: the mirror image is drawn out and soft.
   // One slope for a pixel and frame, the temporal pass gathers them.
   float dull=basin?0.:1.-smoothstep(.50,.92,area);
   vec2 toss=vec2(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+aoTurn*4.944),fract(52.9829189*fract(dot(gl_FragCoord.yx+17.3,vec2(.06711056,.00583715)))+aoTurn*6.472))-.5;
   vec3 ripple=normalize(viewUp+(vec3(slope.x,0.,slope.y)*eyeBasis)*.006*fadeWave*(1.+3.*dull)+(vec3(toss.x,0.,toss.y)*eyeBasis)*.085*dull);
   if(basin){
    vec2 b=pos-vec2(44.,-289.);
    float theta=.52359878*floor(atan(b.y,b.x+.000001)/.52359878+.5);
    vec2 diff=b-2.64*vec2(cos(theta),sin(theta));
    float radius=length(diff);
    vec2 sw=vec2(.016,.022)*sin(dot(b,vec2(14.,19.))+clock*2.5)
      +vec2(.020,-.012)*sin(dot(b,vec2(30.,-18.))-clock*3.7)
      +vec2(.039,.007)*cos(dot(b,vec2(6.,1.))+clock*1.6)
      +diff/max(.001,radius)*.115*exp(-1.55*radius)*cos(radius*33.-clock*13.);
    ripple=normalize(viewUp+vec3(sw.x,0.,sw.y)*eyeBasis*fadeWave);
   }
   vec3 vi=normalize(p),ray=reflect(vi,ripple);
   float fres=.0204+.9796*pow(1.-clamp(dot(-vi,ripple),0.,1.),5.);
   vec3 dir=normalize(eyeBasis*ray);
   // Water keeps its own reflectance at the grazing angle it is seen at.
   float film=fres*(basin?area*.96:mix(area,min(1.,area*2.),dull)*.86);
   vec3 spec=skyRadiance(vec3(dir.x,max(dir.y,.01),dir.z))+sunTint*direct*pow(max(0.,dot(dir,keyLight)),420.)*6.;
   vec3 miss=mix(src,spec,smoothstep(.003,.23,dir.y)*(1.-nave)*film);
   float last=0.,t=.16;
   vec2 wave=(vec2(poolNoise(pos*8.),poolNoise(pos*19.41))-.5)*.00073;
   for(int i=0;i<24;i++){
    if(t>53.)break;
    vec3 q=p+ray*t;
    if(q.z>-.2)break;
    vec2 uv=.5-.5*(q.xy/q.z)/frustum+wave;
    if(any(lessThan(uv,vec2(.001)))||any(greaterThan(uv,vec2(.999))))break;
    float gap=-q.z-depthAt(uv);
    if(gap>0.){
     if(gap>max(.45,t*.31))break;
     for(int j=0;j<5;j++){
      float mid=(last+t)*.5;
      q=p+ray*mid;uv=.5-.5*(q.xy/q.z)/frustum+wave;
      if(-q.z>depthAt(uv))t=mid;else last=mid;
     }
     vec2 edge=min(uv,1.-uv);
     float confidence=smoothstep(.0,.075,min(edge.x,edge.y))*(1.-smoothstep(21.,40.,depth));
     // Reject false hits on foreground silhouettes after binary refinement.
     float residual=abs(depthAt(uv)+q.z);
     confidence*=1.-smoothstep(.055+.012*t,.18+.046*t,residual);
     vec2 blur=texel*vec2(.57,1.43)*min(2.,.34+t*.06)*mix(4.,1.,smoothstep(.25,.85,basin?1.:wet));
     vec3 color=.5*textureLod(frame,uv,0.).rgb+.25*(textureLod(frame,uv-blur,0.).rgb+textureLod(frame,uv+blur,0.).rgb);
     return mix(miss,mix(src,clamp(color,vec3(0.),vec3(12.)),film),confidence);
    }
    last=t;t=t*1.205+.165;
   }
   return miss;
 }
 void main(){
   ivec2 at=ivec2(gl_FragCoord.xy);
   vec4 source=texelFetch(frame,at,0);
   float z=texelFetch(zbuffer,at,0).r;
   vec3 rgb=max(source.rgb,vec3(0.));
   float d=eyeDepth(z);
   // Only the untouched depth buffer is sky. With the near plane this close the
   // mountains behind the town differ from it in the sixth decimal place.
   bool sky=z>=1.;
   vec3 p=viewPoint(coord,d);
   vec3 world=eyeSite+eyeBasis*p;
   if(!sky&&d<120.){
    vec3 n=surface(coord,p);
    vec3 up=eyeBasis*n;
    // Share of the light on this pixel that came from the sky. Unlit surfaces
    // and materials without the city patch report none, assume a little.
    float share=source.a>1.0005?min(source.a-1.,1.):source.a<.979?.45:.25;
    if(d<54.){
     if(actorActive>.5&&d<28.){
      float contact=soleOcclusion(world,leftSole)+soleOcclusion(world,rightSole);
      rgb*=1.-.6*min(contact,1.)*smoothstep(.04,.72,up.y);
     }
     // Short rays anchor tyres, shoes, kerbs and eaves to their surface
     // where the shadow map is too coarse for the last centimetres. They take
     // away the key light alone: in shade the share is one already.
     vec3 sun=normalize(keyLight*eyeBasis);
     float lit=dot(n,sun);
     if(d<31.&&lit>.09&&nave<.99&&share<.9){
      float shade=0.;
      vec3 o=p+n*max(.009,d*.0011);
      for(int k=1;k<=6;k++){
       float t=(float(k)-.24*hash(gl_FragCoord.xy))*(.027+.012*float(k));
       vec3 hit=o+sun*t;
       if(hit.z>=-planes.x)break;
       vec2 st=.5-.5*hit.xy/(hit.z*frustum);
       if(any(lessThan(st,vec2(0.)))||any(greaterThan(st,vec2(1.))))break;
       float behind=-hit.z-depthAt(st);
       shade=max(shade,smoothstep(.014,.059,behind)*(1.-smoothstep(.105,.33,behind))*(1.-t));
      }
      rgb*=mix(1.,share,.66*shade*(1.-nave)*smoothstep(.09,.47,lit)*(1.-smoothstep(19.,31.,d)));
     }
     // The nearest street lamp throws a contact shadow too.
     if(lampGlow>.01&&d<22.&&nave<.5&&dot(n,viewUp)>.65){
      float best=0.;
      vec3 towardsHead=vec3(0.);
      for(int j=0;j<3;j++){
       vec3 vj=streetEmitters[j].xyz-world;
       float weight=streetEmitters[j].w*max(0.,1.-dot(vj.xz,vj.xz)/80.)*smoothstep(2.,6.,vj.y);
       if(weight>best){best=weight;towardsHead=vj;}
      }
      if(best>.02){
       vec3 travel=normalize(towardsHead)*eyeBasis;
       float shadow=0.;
       for(int j=1;j<=6;j++){
        float len=.021*float(j*j);
        vec3 probe=p+n*.022+travel*len;
        if(probe.z>-.1)break;
        vec2 pixel=.5-.5*probe.xy/(probe.z*frustum);
        if(any(lessThan(pixel,vec2(.001)))||any(greaterThan(pixel,vec2(.999))))break;
        float gap=-probe.z-depthAt(pixel);
        shadow=max(shadow,smoothstep(.012,.062,gap)*(1.-smoothstep(.16,.39,gap))*(1.-len*.9));
       }
       rgb*=1.-.55*best*lampGlow*shadow*(1.-smoothstep(11.,22.,d));
      }
     }
    }
    // Occlusion belongs to the light of the sky alone. A crease keeps some
    // light because its own walls pass it on.
    float open=occlusionJoined(coord,d);
    // Light that is blocked once comes back from the wall that blocked it, more from a
    // bright one (after Jimenez et al., multi bounce occlusion). Without it corners in
    // the shade fall to black.
    open=pow(open,1.25);
    vec3 paint=clamp(rgb/(dot(rgb,vec3(.2126,.7152,.0722))+.0004),vec3(.45),vec3(1.7))*.34;
    vec3 back=max(vec3(open),((open*(2.0404*paint-.3324)-4.7951*paint+.6417)*open+2.7552*paint+.6903)*open);
    rgb*=1.-share*(1.-smoothstep(45.,118.,d))*(1.-min(back,1.))*.92;
    if(d<54.){
     if(source.a<.979&&nave<.05){
      bool basin=abs(source.a-.055)<.011&&distance(world.xz,vec2(44.,-289.))<4.08;
      rgb=reflectivePatches(rgb,p,n,d,clamp((1.-source.a)/.88,0.,1.),basin);
     }
    }
   }
   // One atmosphere: light is lost along the way and replaced by the colour
   // of the sky just above the horizon in the same direction.
   vec3 ray=normalize(eyeBasis*p);
   if(!sky&&nave<.999){
    float far=length(p);
    float high=max(0.,.5*(eyeSite.y+world.y)-airGround);
    vec3 seen=exp(-airDensity*(far*exp(-high/1200.)*(1.-nave)));
    rgb=mix(skyRadiance(vec3(ray.x,.035,ray.z)),rgb,seen);
   }
   if(fogOn>.5){
    vec4 medium=joined(fogLayer,coord,d);
    rgb=rgb*medium.a+medium.rgb;
   }
   gl_FragColor=vec4(min(rgb,vec3(400.)),1.);
 }
