import * as T from 'three'
import {starMap,skyUp} from './sky-night.js'

// The renderer's solar model fills this small table whenever the time of day
// or the cloud cover changes: radiance by azimuth from the sun (across) and
// elevation (up), finer near the sun and the horizon. The visible sky, the
// environment probe, wet reflections and the haze over distance all read it,
// so they can never disagree about the colour of the horizon.
const SIZE=64
const table=new T.DataTexture(new Uint16Array(SIZE*SIZE*4).fill(0x3400),SIZE,SIZE,T.RGBAFormat,T.HalfFloatType)
table.magFilter=table.minFilter=T.LinearFilter;table.needsUpdate=true
table.name='Sky radiance'
export const skyUniforms={skyTable:{value:table},skySun:{value:new T.Vector2(.71,.7)}}
// A small step of the sun, as the running clock makes it, is worked out over some
// frames (advanceSky, called by lens.js). Anything larger is there at once.
// When it is ready the shown table moves over to it frame by frame: at dusk the sky
// loses a tenth of its light in half a second and must not do so in steps. The numbers
// are half floats, so their bits run evenly from one brightness to the next.
let work=null,from=null,to=null,sunFrom=null,sunTo=null,since=0,fade=430,arrived_=-1e9
// Mean brightness of the upper half: of the sky as shown, and of the one in the last probe.
let mean=1,meanFrom=1,meanTo=1,meanProbe=1
const meanOf=data=>{let n=0;for(let i=SIZE*SIZE*2;i<data.length;i+=20)n+=T.DataUtils.fromHalfFloat(data[i])*.25+T.DataUtils.fromHalfFloat(data[i+1])*.6+T.DataUtils.fromHalfFloat(data[i+2])*.15;return Math.max(1e-6,n)}
export const probeTaken=()=>{meanProbe=mean}
export const probeGain=()=>Math.min(1.6,Math.max(.6,mean/meanProbe))
function blend(now=performance.now()){
 if(!to)return false
 const k=Math.min(1,(now-since)/fade),out=table.image.data
 for(let i=0;i<out.length;i++)out[i]=from[i]+(to[i]-from[i])*k
 table.needsUpdate=true;mean=meanFrom+(meanTo-meanFrom)*k
 skyUniforms.skySun.value.set(sunFrom[0]+(sunTo[0]-sunFrom[0])*k,sunFrom[1]+(sunTo[1]-sunFrom[1])*k).normalize()
 if(k<1)return false
 to=null;return true
}
const filled=[9,9,9,0,0]
export const skyBusy=()=>!!work
export function advanceSky(rows=3){
 const arrived=blend()
 if(!work)return arrived
 work.gpu.skyRows(work.top,rows);work.top-=rows
 if(work.top>0)return arrived
 const {gpu,sun,again}=work;work=again?{gpu,top:64,sun:again}:null
 from=table.image.data.slice();to=gpu.skyTable().slice();since=performance.now()
 meanFrom=mean;meanTo=meanOf(to)
 // As long as the last one stood: one fade ends when the next begins.
 const gap=since-arrived_;fade=gap>7000?430:Math.min(2600,Math.max(430,gap*.96));arrived_=since
 const at=skyUniforms.skySun.value,l=Math.hypot(sun[0],sun[1])||1
 sunFrom=[at.x,at.y];sunTo=[sun[0]/l,sun[1]/l]
 return arrived
}
export function fillSky(gpu,state){
 const now=[state[3],state[4],state[5],state[18],state[38]],small=gpu.skyRows&&now.every((v,k)=>Math.abs(v-filled[k])<(k<3?.012:.03))
 filled.splice(0,5,...now)
 // A step that comes midway is followed by one more table: starting over each time
 // would hold the sky back for as long as the hour moves.
 if(small){const sun=[state[3],state[5]];if(work)work.again=sun;else work={gpu,top:64,sun};return}
 work=to=null
 table.image.data.set(gpu.sky())
 table.needsUpdate=true;mean=meanOf(table.image.data)
 skyUniforms.skySun.value.set(state[3],state[5]).normalize()
}
export const skyGLSL=`
 uniform sampler2D skyTable;
 uniform vec2 skySun;
 vec3 skyRadiance(vec3 d){
  float across=dot(d.xz,skySun)/max(length(d.xz),1e-4);
  float turn=sqrt(acos(clamp(across,-1.,1.))*.318309886);
  float e=asin(clamp(d.y,-1.,1.))*.636619772;
  vec2 st=vec2(turn,.5+.5*sign(e)*sqrt(abs(e)));
  return textureLod(skyTable,(st*63.+.5)/64.,0.).rgb;
 }`

// The visible sky: the table above, a sun, stars, two decks of cloud and the fog of
// the ground. Weather changes numbers only (weather.js by way of night.js):
//   cover      0 to 1. Up to .37 the sun stays clear and .36 is a fair day, from
//              there to 1 the cumulus closes to a grey deck
//   cloudLight, veilLight   sunlight 1.8 and 8 km up. Clouds still burn when the
//              street already lies in shade
//   haze, hazeHue           fog of scene.fog, so sky and far town fade as one
export function makeSky(){
 const voxels=new Uint8Array(64**3)
 let rng=4321
 for(let i=0;i<voxels.length;i++){rng=(Math.imul(rng,1664525)+1013904223)>>>0;voxels[i]=rng>>>24}
 const noise=new T.Data3DTexture(voxels,64,64,64)
 noise.format=T.RedFormat;noise.minFilter=noise.magFilter=T.LinearFilter
 noise.wrapS=noise.wrapT=noise.wrapR=T.RepeatWrapping;noise.needsUpdate=true
 const uniforms={...skyUniforms,stormRay:{value:new T.Vector4(0,0,0,0)},stormFork:{value:new T.Vector2()},gold:{value:0},night:{value:0},over:{value:0},star:{value:new T.Vector3(475,465,355).normalize()},dusk:{value:0},volume:{value:noise},clock:{value:0},light:{value:new T.Vector3(475,465,355).normalize()},cover:{value:0},
  // Key light and mean sky for the clouds. A scene that draws straight to the
  // screen (the practice yard) prints here, the city prints after its passes.
  sunlight:{value:new T.Vector3(5,4.7,4.2)},dome:{value:new T.Vector3(.6,.8,1.1)},finish:{value:1},
  cloudLight:{value:new T.Vector3(5,4.7,4.2)},veilLight:{value:new T.Vector3(5,4.8,4.5)},haze:{value:1e-6},hazeHue:{value:new T.Color(0,0,0)},
  // The real night: stars of the catalogue, the turn of the sky, the moon (sky-night.js).
  ...starMap()}
 const material=new T.ShaderMaterial({
  uniforms,side:T.BackSide,depthWrite:false,fog:false,toneMapped:false,
  vertexShader:`
  varying vec3 ray;
  void main(){
   ray=position;
   vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);
   gl_Position=p.xyww;
  }`,
  fragmentShader:`
  precision highp sampler3D;
  uniform sampler3D volume;
  uniform float clock,cover,dusk,finish,haze;
  uniform vec4 stormRay;
  uniform vec2 stormFork;
  uniform vec3 light,star,sunlight,dome,cloudLight,veilLight,hazeHue;
  uniform float gold,night,over;
  varying vec3 ray;
  ${skyGLSL}
  ${skyUp.pars}
  float noise3(vec3 x){return textureLod(volume,x/64.,0.).r;}
  // Rounded steps between the grid points: no creases in slow gradients.
  float soft3(vec3 x){vec3 i=floor(x),f=x-i;return textureLod(volume,(i+f*f*(3.-2.*f)+.5)/64.,0.).r;}
  const float BASE=1050.,DEEP=760.;
  // Large masses first: most of a fair sky is empty and ends here.
  // The grid of the noise must not show as round balls: the ground plan is bent.
  float mass(vec3 q){
   q.xz+=.17*sin(q.zx*vec2(3.1,2.7)+1.9*sin(q.xz*1.7+q.y*2.)+vec2(.4,2.6));
   return .54*soft3(q)+.32*soft3(q*2.13+7.3)+.14*soft3(q*5.3+2.1);
  }
  // Flat below, domed above. Billows of three sizes eat into the edges.
  float body(vec3 q,float up,float need){
   float d=mass(q)-need-.34*up*sqrt(up);
   if(d<-.02)return 0.;
   float curl=abs(2.*soft3(q*4.3+vec3(0.,clock*.004,0.))-1.)*.42+abs(2.*soft3(q*9.7)-1.)*.28+abs(2.*soft3(q*21.)-1.)*.19+abs(2.*noise3(q*43.)-1.)*.11;
   return max(0.,d*smoothstep(0.,.08,up)-(.29-.11*up)*curl*(1.-.55*cover)+.055);
  }
  // A fixed seed keeps return strokes on the original path. No extra sampler.
  float channelBend(float t){
   float s=stormFork.x;
   return .030*sin(s+9.*t)+.013*sin(.7*s+32.*t)+.005*sin(.2*s+95.*t)+.002*sin(317.*t+s);
  }
  float branchLight(float a,float w){
   return 1.-smoothstep(.22*w,1.3*w,abs(a));
  }
  vec3 stormLight(vec3 d,float pixel){
   vec3 centre=normalize(stormRay.xyz);
   float mu=max(0.,dot(d,centre));
   float power=.06+.58*mu*mu+1.6*pow(mu,11.);
   float fwd=dot(stormRay.xz,d.xz);
   if(stormFork.y>0.&&fwd>.01&&d.y>0.){
    float y=d.y/fwd,t=y/stormFork.y;
    float x=dot(d.xz,vec2(stormRay.z,-stormRay.x))/fwd;
    if(t<1.&&abs(x)<.6*stormFork.y){
     float w=clamp(pixel*(1.+y*y)/stormFork.y,.00075,.025);
     float a=x/stormFork.y;
     float mainArc=branchLight(a-channelBend(t),w);
     for(int i=0;i<3;i++){
      float fork=.46+.19*float(i),k=(fork-t)/.32;
      if(k>0.&&k<1.){
       float xb=channelBend(fork)+(i==1?-1.:1.)*.16*k+.42*(channelBend(2.*t)-channelBend(2.*fork));
       mainArc+=.46*(1.-k)*branchLight(a-xb,.82*w);
      }
     }
     power+=mainArc*6.*(1.-smoothstep(.75,1.,t))*min(1.,.003/w);
    }
   }
   return vec3(.78,.87,1.)*stormRay.w*power;
  }
  void main(){
   vec3 d=normalize(ray);
   float pixel=max(length(dFdx(d)),length(dFdy(d)));
   float h=max(0.,d.y);
   float mu=clamp(dot(star,d),-1.,1.);
   float clear=1.-over*.92;
   // The practice yard keeps its own plain noon, whatever the hour in town.
   vec3 col=finish>.5?mix(vec3(.75,1.05,1.35),vec3(.16,.42,1.1),sqrt(h)):skyRadiance(d);
   // Ground tiles end before the hills begin. What shows between them is open
   // country in the light of the hour, behind as much air as its distance has.
   if(finish<.5&&d.y<0.){
    float far=max(20.,cameraPosition.y)/max(-d.y,.002);
    vec3 land=skyRadiance(vec3(0.,-1.,0.))*vec3(.62,.74,.42);
    col=mix(skyRadiance(vec3(d.x,.035,d.z)),land,exp(-far*vec3(.66e-5,1.1e-5,2.e-5)*1.4));
   }
   if(night>.01&&clear>.1&&d.y>0.){
    col+=night*clear*heavens(d,pixel,h);
   }
   if(finish<.5&&d.y>0.)col=moonOver(col,d,clear,pixel);
   // Dust and haze of the evening: a warm band over the hills, widest below the sun.
   if(gold>.01&&finish<.5&&d.y>0.){
    float under=.5+.5*dot(normalize(d.xz+1e-5),normalize(light.xz+1e-5));
    float band=gold*(1.-over)*exp(-d.y*mix(7.,3.4,under))*(.22+.78*under*under*under);
    vec3 glow=max(cloudLight,cloudLight.r*vec3(1.,.42,.16));
    col=mix(col,mix(vec3(dot(col,vec3(.3,.6,.1))),glow*.125,.72),.74*band);
   }
   // The disc itself. The bright ring around it is already in the table.
   col+=sunlight*(26.*clear*smoothstep(.9999855,.9999925,mu)*smoothstep(-.006,.004,d.y));
   float eyeY=cameraPosition.y;
   if(cover>.02&&d.y>.012&&eyeY<BASE){
    // Light scattered by drops goes on almost straight, so edges towards the sun
    // burn and the far side of the sky shows its clouds evenly lit.
    float ahead=.16+.62*pow(max(mu,0.),5.)+.95*pow(max(mu,0.),60.);
    vec3 roof=dome*(1.+.25*over)*(1.-.68*night);
    // Air between the cloud and the eye fills up the missing green and blue.
    vec3 sunny=max(cloudLight,cloudLight.r*vec3(1.,.40,.17))*mix(1.,.74,gold);
    vec3 upper=max(veilLight,veilLight.r*vec3(1.,.46,.30))*mix(1.,.74,gold);
    float grain=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715)))+.618*floor(mod(clock*60.,64.)));
    // The veil: combed ice at 8 km and rows of small clouds under it. They take
    // the last colour of the day.
    float thin=smoothstep(.02,.3,cover)*(1.-over)*(1.-.65*night);
    if(thin>.01){
     vec2 at=(cameraPosition.xz+d.xz*(8000./(d.y+.045)))*.0001+vec2(clock*.0011,-clock*.0004);
     vec2 comb=mat2(.82,.57,-.57,.82)*at;
     // Hooked strands: the comb bends with a slow swirl and fades out in patches.
     float drift=soft3(vec3(comb*1.1,3.7)),swirl=soft3(vec3(comb*2.3+4.,5.1));
     comb+=vec2(swirl,drift)*.55;
     float fibre=.46*soft3(vec3(comb*vec2(2.2,6.),11.))+.31*soft3(vec3(comb*vec2(5.,15.)+swirl,17.))+.23*soft3(vec3(comb*vec2(13.,33.)+drift*2.,23.));
     float ice=smoothstep(.46,1.02,fibre+.62*(drift-.30));
     vec2 row=(cameraPosition.xz+d.xz*(4200./(d.y+.05)))*.0016+vec2(clock*.008,-clock*.003);
     float field_=smoothstep(.52,.78,soft3(vec3(row*.16,31.)));
     float puff=field_>.01?smoothstep(.42,.78,.62*soft3(vec3(row*vec2(1.,1.9),41.))+.38*soft3(vec3(row*vec2(2.6,4.1),47.))+.10*field_):0.;
     float low=smoothstep(.015,.16,d.y);
     float a=thin*low*.62*ice;
     col=mix(col,upper*(.052+.20*ahead)+roof*.34,a);
     a=thin*low*.72*puff*field_;
     col=mix(col,mix(upper,sunny,.4)*(.085+.21*ahead)+roof*(.62-.2*puff),a);
    }
    // Cumulus between 1.0 and 1.8 km. Flat country curves away, so the layer comes
    // down to the hills instead of stretching without end.
    float slope=sqrt(d.y*d.y+.0042);
    float t0=(BASE-eyeY)/slope,t1=(BASE+DEEP-eyeY)/slope;
    vec3 wind=vec3(clock*.0085,clock*.0011,-clock*.0030);
    // Fair weather clouds stand in groups with open sky between, and most of them
    // dissolve after sunset, so the stars come out.
    float need=mix(.715,.325,cover)+.10*night*(1.-over);
    float open_=1.-smoothstep(.45,.8,cover);
    const int N=16;
    float dt=(t1-t0)/float(N);
    float T=1.,seen=0.,depthSum=0.;
    vec3 scat=vec3(0.);
    float away=exp(-t0/26000.);
    // One look for the group of a whole ray: groups are kilometres wide, the layer is not.
    vec2 half_=(cameraPosition.xz+d.xz*(t0+t1)*.5)*.00128+wind.xz;
    if(away>.02&&open_>.01)need+=open_*.16*(soft3(vec3(half_*.31,19.))-.46);
    if(away>.02)for(int i=0;i<N;i++){
     float s=(float(i)+grain)/float(N);
     vec3 p=vec3(cameraPosition.x+d.x*(t0+(t1-t0)*s),BASE+DEEP*s,cameraPosition.z+d.z*(t0+(t1-t0)*s));
     vec3 q=p*.00128+wind;
     float dens=body(q,s,need);
     if(dens<=.0005)continue;
     // Two looks towards the sun: how much cloud lies in the way.
     vec3 to=normalize(vec3(light.x,max(light.y,.05),light.z))*.00128;
     float way=0.;
     for(int k=0;k<2;k++){
      float far=k==0?110.:330.;
      vec3 l=q+to*far;
      float up=s+to.y/.00128*far/DEEP;
      if(up<1.)way+=max(0.,mass(l)-need-.34*max(up,0.)*sqrt(max(up,0.))-.045)*(k==0?1.:1.7);
     }
     float lit=.80*exp(-way*17.)+.20*exp(-way*4.2);
     float alpha=1.-exp(-dens*min(dt,260.)*.25);
     // A cloud is brighter where its own edge is thin and the sun stands behind.
     float powder=.45+.55*(1.-exp(-dens*22.));
     vec3 c=sunny*(lit*(ahead*mix(1.,powder,.6)+.10)*(1.-.88*over))+roof*(.50+.42*s)*(.72+.28*exp(-dens*9.));
     scat+=c*alpha*T;T*=1.-alpha;
     if(T<.03)break;
    }
    if(T<.999){
     // Distant clouds sink into the haze instead of ending at a line.
     float amount=smoothstep(.012,.085,d.y)*mix(away,1.,.25)*smoothstep(0.,.12,cover);
     col=mix(col,col*T+scat,amount);
    }
   }
   // Fog of the ground. A ray upwards leaves it after a hundred metres, a flat one
   // never does and ends in the same grey as the far houses.
   if(stormRay.w>.0004&&d.y>0.)col+=stormLight(d,pixel);
   float optical=haze*110./max(abs(d.y),.004);
   if(finish<.5)col=mix(col,hazeHue,1.-exp(-optical*optical));
   if(finish>.5)col=1.-exp(-col*.85);
   gl_FragColor=vec4(col,1.);
   if(finish>.5){
    #include <colorspace_fragment>
   }
  }`
 })
 const mesh=new T.Mesh(new T.SphereGeometry(6000,36,20),material)
 mesh.frustumCulled=false;mesh.renderOrder=10
 return mesh
}
