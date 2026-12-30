// The camera: lens, exposure, tone curve, a trace of grain. The only pass that
// has to touch every pixel of the screen. Input is linear light at the scale
// of the scene, output is what a phone would have recorded.
varying vec2 coord;
 uniform sampler2D litFrame,zbuffer,glare,around,meter;
 uniform vec2 litTexel,planes,frustum,offsetUV;
 uniform mat4 priorView;
 uniform float power,light,clock,nave,lampGlow,twilight,shutter,focusScale,sharpen,adaptation;
 uniform mat3 eyeBasis;
 uniform vec3 eyeSite;
 uniform vec4 focusPlot,focusLots[5];
 uniform vec2 focusAxes[5];
 //MOTION
 float depthAt(vec2 uv){
   float z=textureLod(zbuffer,uv+offsetUV,0.).r;
   return planes.x/(1.-z*(1.-planes.x/planes.y));
 }
 vec3 viewPoint(vec2 uv,float d){return vec3((uv*2.-1.)*frustum,-1.)*d;}
 float brightness(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
 // Fitted to the walk and drone footage of August 2026: a short toe that
 // keeps shade readable, a straight middle and a shoulder that never clips a
 // sunlit wall to white. A camera has no deep toe left after sunset: it lifts
 // the shadows as far as the noise allows.
 vec3 curve(vec3 x){
   x=x*x/(x+mix(TOE,.07,twilight));
   return x*(1.+x/WHITE)/(1.+x);
 }
 // Encode here: the edge filter behind this pass wants the finished picture.
 vec3 encoded(vec3 c){return mix(c*12.92,1.055*pow(c,vec3(.41666))-.055,step(.0031308,c));}
 void main(){
   vec2 v=coord-.5;
   float r2=dot(v,v);
   vec2 uv=.5+v*(1.+.055*power*(r2-.5));
   vec3 rgb=textureLod(litFrame,uv,0.).rgb;
   // One restrained unsharp step, bounded by its own neighbours so that wires
   // and roof edges never grow a bright outline.
   vec3 a=textureLod(litFrame,uv+vec2(litTexel.x,0.),0.).rgb,b=textureLod(litFrame,uv-vec2(litTexel.x,0.),0.).rgb;
   vec3 c=textureLod(litFrame,uv+vec2(0.,litTexel.y),0.).rgb,e=textureLod(litFrame,uv-vec2(0.,litTexel.y),0.).rgb;
   vec3 low=min(rgb,min(min(a,b),min(c,e))),high=max(rgb,max(max(a,b),max(c,e)));
   // Camera motion within the shutter time, and a thin lens for the cinema view.
   vec2 trail=vec2(0.);
   float coc=0.,d=1.,outside=0.;
   if(shutter>.0001||focusScale>.5){
    d=depthAt(uv);
    vec4 oldClip=priorView*vec4(priorEye(viewPoint(uv,d)),1.);
    if(oldClip.w>.01){
     vec2 speed=uv-(.5+.5*oldClip.xy/oldClip.w);
     float motion=length(speed/litTexel);
     trail=speed*min(shutter,4.2/max(1.,motion))*(1.-smoothstep(.04,.16,length(speed)));
    }
    if(focusScale>.5){
     if(focusPlot.z!=0.){
      vec2 worldXZ=(eyeSite+eyeBasis*viewPoint(uv,d)).xz;
      // Match the model's surveyed wings, including separate courtyards.
      // Reuse the radiance pyramid instead of six depth and colour taps.
      float edge=1.e5;
      if(focusPlot.z>0.)edge=length(worldXZ-focusPlot.xy)-focusPlot.z;
      else for(int i=0;i<5;i++){
       if(float(i)>=-focusPlot.z)break;
       vec2 axis=focusAxes[i];
       vec2 p=mat2(axis.x,axis.y,-axis.y,axis.x)*(worldXZ-focusLots[i].xy);
       vec2 delta=abs(p)-focusLots[i].zw;
       edge=min(edge,max(delta.x,delta.y));
      }
      outside=focusPlot.w*smoothstep(2.,10.,edge);
     }else if(focusScale>1.)coc=3.1*smoothstep(focusScale+18.,focusScale*1.44+50.,d);
     else coc=min(3.5,6.1*abs(1./max(d,.42)-1./clamp(depthAt(vec2(.5)),1.4,65.)));
    }
   }
   if(coc>.42||length(trail/litTexel)>.62){
    float weights=1.;
    for(int j=0;j<6;j++){
     float turn=float(j)*2.399963;
     vec2 loc=uv+trail*((float(j)-2.5)*.19)+litTexel*coc*vec2(cos(turn),sin(turn))*.84;
     float w=1.-smoothstep(.03,.14,abs(depthAt(loc)-d)/max(1.,d));
     rgb+=textureLod(litFrame,loc,0.).rgb*w;weights+=w;
    }
    rgb/=weights;
   }else rgb=clamp(rgb+sharpen*(rgb-.25*(a+b+c+e)),low,high);
   vec3 surroundings=textureLod(around,uv,0.).rgb;
   rgb=mix(rgb,surroundings,.94*outside);
   // Glare: every light source and bright wall shares a little of itself.
   rgb=mix(rgb,textureLod(glare,uv,0.).rgb,.028+.022*lampGlow);
   // Exposure follows the sun, the meter may correct it by a fraction of a
   // stop: narrow streets open up a little, white squares close down.
   float want=adaptation*(textureLod(meter,vec2(.5),0.).r-METER);
   float gain=light*exp2(-clamp(want,-LIMIT,LIMIT));
   rgb*=gain*(1.-power*r2*r2*.32);
   // Mild local tone mapping, as every phone does it: large dark areas are
   // lifted and large bright ones held back, edges keep their contrast.
   float wide=mix(brightness(surroundings)*gain,brightness(rgb),.3);
   rgb*=exp2(-LOCAL*clamp(log2(max(wide,.0005)/KEY),-3.2,2.4));
   float peak=max(rgb.r,max(rgb.g,rgb.b))+1e-5;
   vec3 print=mix(curve(rgb),rgb*(curve(vec3(peak)).r/peak),HUE);
   float Y=brightness(print);
   // Colour gains with exposure and fades in the last stop before white. At
   // night the eye loses it, so moonlight stays grey instead of blue.
   print=max(vec3(0.),mix(vec3(Y),print,SATURATION*mix(1.,.72,twilight*(1.-smoothstep(.01,.12,Y)))));
   float n=fract(52.982*fract(dot(gl_FragCoord.xy+floor(clock*24.)*vec2(5.3,3.7),vec2(.06711,.005838))))-.5;
   gl_FragColor=vec4(encoded(min(print,vec3(1.))),1.);
   // Light grain, and always enough of it to hide the steps of eight bits.
   gl_FragColor.rgb+=n*(1./255.+GRAIN*power*(1.-nave)*(1.-Y));
 }
