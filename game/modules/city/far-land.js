// The hills around the town. fields.js builds their shape from the elevation model and hangs
// them into the scene as 'Copernicus | outer terrain'. This file gives them their surface:
// woods on the slopes, meadows and fields in the valley, villages, the colours of the season,
// snow, the shadows of the clouds, and the air of far-air.js, so that they come out of the
// same fog as the streets.
//
//   const hills=createHills(scene)
//   hills.tick(values,time)   values of weather.js, seconds. The season comes from sky-year.js
//
// The first triangles outside of the map were sunk twelve metres below its edge. They are
// lifted to it and cut away inside the map, so the land goes on without a step.
import * as T from 'three'
import {airGLSL} from './far-air.js'
import {zvYear} from './sky-year.js'
// Half of the map in metres, as in fields.js.
const MAP=[4000,3000]
export const hillShader={
 vertexShader:`varying vec3 at,up;varying vec2 way;
 void main(){
  vec3 p=position;up=normal;
  float edge=max(abs(p.x)-${MAP[0]}.,abs(p.z)-${MAP[1]}.);
  // fields.js: sunk by 12 m less .035 per metre, at least 2, gone after 540 m.
  if(edge<540.)p.y+=(max(2.,12.-edge*.035)-(edge<0.?3.:.3))*(1.-smoothstep(100.,540.,edge));
  at=p;
  vec4 v=modelViewMatrix*vec4(p,1.);
  way=vec2(-v.z,dot(v.xyz,viewMatrix[1].xyz));
  gl_Position=projectionMatrix*v;
  // The last ridges round to the empty depth and would count as sky.
  gl_Position.z=min(gl_Position.z,gl_Position.w*.9999996);
 }`,
 fragmentShader:`varying vec3 at,up;varying vec2 way;
 uniform float density,time,cover;
 uniform vec3 fogTint,key,sunE,skyE;
 // turned leaves, bare crowns, dry grass, snow
 uniform vec4 year;
 uniform vec2 blow;
 ${airGLSL}
 float roll(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
 float cloud_(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(roll(i),roll(i+vec2(1.,0.)),f.x),mix(roll(i+vec2(0.,1.)),roll(i+vec2(1.,1.)),f.x),f.y);
 }
 void main(){
  if(max(abs(at.x)-${MAP[0]}.,abs(at.z)-${MAP[1]}.)<-70.)discard;
  vec2 p=at.xz;float wide=max(length(dFdx(p)),length(dFdy(p)));
  // Fine things fade before they are smaller than a pixel, so nothing flickers far away.
  float mid=1.-smoothstep(30.,110.,wide),fine=1.-smoothstep(5.,18.,wide);
  vec3 n=normalize(up);
  float big=cloud_(p*.00115+7.),part=cloud_(p*.0043+31.),small=mix(.5,cloud_(p*.021),mid),crown=mix(.5,cloud_(p*.11),fine);
  float steep=1.-n.y,high=smoothstep(70.,260.,at.y);
  // Woods hold the slopes and the heights, farmland the flat ground.
  float wood=smoothstep(.40,.54,.42*big+.30*part+.16*small+1.7*min(steep,.22)+.22*high-.02);
  // Fields: strips of one crop, turned by the valley they lie in.
  float turn=floor(big*5.)*.7;vec2 q=mat2(cos(turn),-sin(turn),sin(turn),cos(turn))*p;
  float crop=mix(.5,roll(floor(q/vec2(74.,210.))+turn),mid);
  vec3 meadow=mix(vec3(.060,.088,.030),vec3(.118,.104,.052),clamp(year.z*.85+.35*(crop-.5),0.,1.));
  meadow*=.78+.5*crop;meadow=mix(meadow,vec3(.105,.078,.050),smoothstep(.80,.84,crop)*.7*mid);
  float ever=smoothstep(.56,.70,cloud_(p*.0062+90.)+.2*high);
  vec3 leaves=mix(vec3(.030,.048,.017),mix(vec3(.120,.058,.017),vec3(.125,.094,.022),part),year.x*(.75+.25*small));
  leaves=mix(leaves,vec3(.062,.051,.042),year.y);
  vec3 trees=mix(leaves,vec3(.017,.031,.018),ever)*(.66+.68*crown)*(.8+.4*small);
  vec3 paint=mix(meadow,trees,wood);
  // Villages where the valley is flat: roofs and walls, nothing but dots from here.
  float lived=smoothstep(.60,.74,cloud_(p*.0021+55.))*(1.-wood)*(1.-smoothstep(.05,.12,steep));
  vec2 lot=floor(p/27.);float house=step(.80,roll(lot+3.))*lived;vec2 in_=abs(fract(p/27.)-.5);
  house*=step(max(in_.x,in_.y),.21);
  vec3 roof=roll(lot)<.62?vec3(.21,.065,.036):vec3(.34,.32,.29);
  paint=mix(paint,mix(vec3(.15,.10,.075),roof,fine),mix(lived*.10,house,fine));
  // Snow lies open on fields and between the trunks in a wood.
  float lies=year.w*mix(1.,.42-.24*ever+.25*crown,wood)*(.86+.28*small);
  lies*=smoothstep(.02,.30,year.w*(1.05+.35*high)-.25*(1.-small));
  paint=mix(paint,vec3(.78,.785,.795),clamp(lies,0.,1.));
  // The shadows of the clouds drift over the land with the wind.
  float shade=smoothstep(.46,.66,.7*cloud_((p+blow)*.00062)+.3*cloud_((p+blow)*.0019));
  float drift=smoothstep(.12,.42,cover)*(1.-smoothstep(.62,.88,cover));
  vec3 light=sunE*max(0.,dot(n,key))*(1.-.72*shade*drift)*mix(1.,.80+.4*crown,wood)+skyE*(.55+.45*n.y);
  float air=density*zvAirTo(max(0.,way.x),way.y);
  gl_FragColor=vec4(mix(fogTint,paint*light,exp(-air*air)),1.);
  #include <colorspace_fragment>
 }`
}
export function createHills(scene){
 let mesh=null,own=null
 function find(){
  mesh=scene.children.find(o=>o.name==='Copernicus | outer terrain');if(!mesh)return false
  const old=mesh.material,u=old.uniforms
  if(!u?.density||!u.fogTint||!u.key){console.warn('[hills] fields.js has another material');own=false;return false}
  // fields.js goes on writing light and fog into the same uniforms before each draw.
  own=new T.ShaderMaterial({name:'Hills',uniforms:Object.assign(u,{time:{value:0},cover:{value:.3},year:{value:new T.Vector4()},blow:{value:new T.Vector2()}}),...hillShader})
  mesh.material=own;old.dispose();return true
 }
 let was=null
 return {
  get mesh(){return mesh},get material(){return own},
  tick(values,time=0){
   if(!mesh&&(own===false||!find()))return
   const u=own.uniforms,dt=was===null?0:Math.min(.2,Math.max(0,time-was));was=time
   u.year.value.set(zvYear.value.x,zvYear.value.y,zvYear.value.w,values.snow);u.cover.value=values.cloud;u.time.value=time
   // Eight metres per second in a light wind, thirty in a storm.
   const v=(5+28*values.wind)*dt;u.blow.value.x-=v*.93;u.blow.value.y+=v*.37
  }
 }
}
