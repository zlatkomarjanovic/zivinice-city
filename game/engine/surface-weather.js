// Rain and snow on the streamed town, by the USE of a place and not by its material.
//
// Before 27 December 2026 every material decided for itself. A painted stripe, a manhole
// cover or a patch of concrete in the middle of a cleared street kept its snow, so white
// rectangles and triangles with razor edges lay on asphalt and parking lots. Now one
// picture from straight above (weather-shelter.js) says what a place is used for: lawns
// and roofs lie deep, walks are trodden, lanes are ploughed and carry wheel tracks. It is
// blurred, so a border is a metre of thinning snow, and small things take the use of what
// is around them.
//
// lieRows(doc,cells)   writes the use of every ground material into two free bits of its
//                      flags: 1 deep, 2 walk, 3 lane, 0 unknown (takes the surroundings)
// weatherPars          GLSL: zsFromAbove, zsWetFilm, zsSnowCoat, for surface-glsl.js
// useGLSL              the same bits read in a vertex shader, for weather-shelter.js
//
// THE PICTURE. Alpha channel of landGrid (blue: metres a place lies below its surroundings):
//   0 trodden walk, .5 untouched snow, above 1 a lane: 1 + metres to its edge / 8
// A walk that meets a lane passes through .5 to 1, which is untouched: the bank of snow
// that a plough leaves along the kerb.
export const LIE_BIT=2097152
const KIND=[
 [0,/stripe|road_paint|marking/],
 [2,/soil_path|footway|paver|paved|paving|slab|interlock|herringbone|clinker|cobble|granite|terrazzo|tactile|parquet|plaza|walk|yard/],
 [1,/grass|lawn|moss|soil|earth|mulch|leaves|leaf_litter|needles|gravel|ballast|river_stones|sand|meadow|field/],
 [3,/asphalt|road/]]
export function lieKind(name){
 if(/^grass_paver/.test(name))return 1
 return KIND.find(([,re])=>re.test(name))?.[0]||0
}
export function lieRows(doc,cells){
 let n=0
 for(const r of doc.rows){
  const p=r.id*16+8,f=cells[p]|0
  if(!(f&32))continue
  // The scan tells what a name like town_paved_17 is made of.
  const kind=lieKind(r.name)||(/stripe|paint/.test(r.name)?0:lieKind(doc.layers?.[r.layer]?.name||''))
  cells[p]=f-(f&3*LIE_BIT)+kind*LIE_BIT;if(kind)n++
 }
 return n
}
// f: the flags of a row as an integer.
export const useGLSL=`
int zvUseOf(int f){
 int k=(f>>21)&3;
 if(k==0&&(f&32)!=0&&(f&1024)==0)k=(f&16384)!=0?1:(f&268)!=0?2:3;
 return k;
}`

export const weatherPars=`
${useGLSL}
vec4 zsSky=vec4(1.,.5,0.,0.);        // share of open sky, use, height of what the sky sees, 1 inside the picture
float zsDip=0.;                      // metres below the surroundings
void zsFromAbove(vec3 p){
 int k=zvUseOf(zsF);
 float own=k==1?.5:k==2?0.:k==3?1.32:abs(zsRise)<.7?.14:.5;
 zsSky=vec4(1.,own,p.y,0.);
 #ifdef ZV_WEATHER
  if(zvShelter.z<=0.)return;
  vec2 g=(p.xz-zvShelter.xy)*zvShelter.z,e=min(g,1.-g);
  float in_=zsStep(.004,.03,min(e.x,e.y));
  if(in_<=0.)return;
  vec3 m=textureLod(landGrid,g,0.).gba;float top=m.x*8.+zvShelter.w;
  // What stands higher than the picture knows (a pole, a rail) keeps its own snow.
  zsSky=vec4(1.-in_*zsStep(.40,.82,top-p.y),mix(own,p.y-top>.7?.5:m.z,in_),mix(p.y,top,in_),in_);zsDip=in_*m.y;
 #endif
}
// Wheels run a metre from the edge and a metre and a half further in.
float zsRut(float edge,float blur){float a=(edge-.98)/(.27+blur),b=(edge-2.52)/(.29+blur);return max(exp(-a*a),exp(-b*b));}
void zsWetFilm(inout vec3 c,inout float rough,float open){
 // Water lies in hollows and between the grains first. Dry by default. Snow that
 // melts on cleared ground leaves it wet, a roof keeps it dry (weather-shelter.js).
 bool street=ZS(32)&&!ZS(16384);
 #ifdef ZV_WEATHER
  if(zvWeather.w+zvWeather.z<=.001)return;
  // A wall asks the air in front of it, ground asks through a little wind.
  zsFromAbove(abs(zsNg.y)<.5?zsWorld+vec3(zsNg.x,0.,zsNg.z)*.75:zsWorld+vec3(zsW2.r-.5,0.,zsW2.b-.5)*vec3(1.1,0.,.8));
  float zsWet=max(zvWeather.w,street?.62*zvWeather.z:0.)*zsSky.x;
 #endif
 if(zsWet<=.001)return;
 float flat_=zsStep(.9,.995,zsNg.y),face=mix(.3,1.,zsStep(.2,.8,zsNg.y))*zsStep(.12,.5,open);
 float low=zsW1.r*.42+zsW2.r*.33+zsW2.a*.25;
 float film=clamp(zsWet*1.7-.25+(low-.5)*.9+(.5-zsA.a)*.35,0.,1.)*face;
 // Down a wall it runs in streaks, broad at the top and thinner below.
 if(abs(zsNg.y)<.5)film=clamp(film*(.35+1.9*zsStep(.42,.86,zsW2.g*.75+zsW1.g*.25)),0.,.85);
 float porous=zsStep(.35,.8,rough);
 if(ZS(32)){
  // Puddles: the shape of the ground, hollows of the real surface, ruts and gutters.
  float use=zsSky.y,lane=step(1.,use)*zsSky.w,edge=(use-1.)*8.+(zsW1.a-.5)*.5;
  float rut=lane*zsRut(edge,.06),gutter=lane*(1.-zsStep(.1,.6,edge));
  float basins=zsW1.r*.29+zsW1.a*.2+zsW2.r*.27+zsW2.a*.13+clamp(zsDip*3.4,-.16,.24)+.07*rut+.11*gutter-.06*(zsA.a-.5);
  float level=mix(.90,.585,zsWet),soft_=.014+.5*min(.2,fwidth(basins));
  int kind=zvUseOf(zsF);
  zsPool=flat_*zsStep(level-soft_,level+soft_,basins)*zsStep(.1,.7,zsWet)*(kind==3?1.:kind==2?.66:kind==1?0.:.4);
  #ifdef ZV_WEATHER
   zsPool*=1.-.8*zvWeather.z;
  #endif
  // Wheels press the water out of the ruts and keep them dark, the crown dries first.
  film=clamp(film+.22*rut-.10*lane*zsStep(2.9,4.2,edge),0.,1.);
 }
 film=max(film,zsPool);zsFilm=film;
 c*=mix(vec3(1.),mix(vec3(.94),vec3(.44,.432,.425),porous),film);
 rough=mix(rough,mix(.34,.5,porous*.4),film*.85);
 if(zsPool>0.){c*=1.-.45*zsPool;rough=mix(rough,.06,zsPool);zsN=normalize(mix(zsN,vec3(0.,0.,1.),zsPool*.95));}
}
// Call after everything that colours the surface. alpha: paint, dirt and signs that lie on
// the ground vanish below the snow.
void zsSnowCoat(inout vec3 c,inout float rough,inout float metal,inout float alpha,float open){
 #ifdef ZV_WEATHER
 float fall=zvWeather.z;if(fall<=.002)return;
 float n=zsW1.r*.30+zsW2.r*.42+zsW2.a*.28,px=max(length(zsQx),length(zsQy)),up=zsNg.y,cover=0.,D=1.,dirt=0.;
 #ifdef ZS_CUTOUT
  // Leaves and slats are drawn from both sides.
  up=abs(up);
 #endif
 if(up<.28){
  // Blown against the foot of walls, posts and steps, less where people walk.
  float rise=zsWorld.y-zsSky.z,soft_=zsSky.w*(zsSky.y>1.?.75:mix(.3,1.,zsStep(.05,.45,zsSky.y)));
  float high=(.02+.34*n*n)*soft_*fall;
  cover=(1.-zsStep(high-.02,high+.03+px,rise))*step(-.6,rise)*zsStep(.0,.03,high)*zsSky.x*step(-.3,up);
 }else{
  float use=zsSky.y,hold=zsStep(.26,.58,up+(n-.5)*.22);
  if(use>1.){
   // Ploughed. A bank along the edge, thin snow between the wheels, wet asphalt in the ruts.
   float edge=(use-1.)*8.+(zsW1.a-.5)*.55+(zsW2.a-.5)*.25,bank=1.-zsStep(.12,.85,edge+(n-.5)*.75);
   float blur=min(px*.5,.5),rut=zsRut(edge,blur)*zsSky.w*(1.-.5*zsStep(.2,1.,px));
   float thin=mix(.46,.10+.60*zsStep(.44,.74,n),max(zsStep(3.3,5.2,edge),1.-zsSky.w));
   D=max(bank,thin*(.45+.95*n)*(1.-.98*rut));dirt=(1.-bank)*.8;
  }else{
   // Trodden: clean lanes of steps, grey rests between them, deep at the edges.
   float tread=1.-zsStep(.03,.36,use+(n-.5)*.14),rest=zsStep(.47,.72,n+(.5-zsA.a)*.12);
   D=mix(1.,.05+.72*rest,tread);dirt=tread*(1.-.75*rest)*.75;
  }
  // Stones stick out of thin snow first.
  cover=hold*zsStep(.06,.36,D*fall*1.3-(zsA.a-.5)*.26*(1.-zsStep(.5,.95,D))+(zsW2.b-.5)*.07)*zsSky.x*mix(zsStep(.15,.45,open),1.,zsSky.w);
  #ifdef ZS_CUTOUT
   cover*=.62*zsStep(.25,.6,n);
  #endif
  if(ZS(65536))cover*=.7*zsStep(.3,.62,n);
 }
 if(cover<=.002)return;
 // Snow reflects all colours alike. What is walked on or salted turns grey and a little brown.
 vec3 white=mix(vec3(.872,.874,.878)*(.92+.11*zsW2.b),vec3(.47,.462,.445)*(.8+.4*zsW2.r),dirt);
 #ifdef ZS_DECAL
  alpha*=1.-cover;
 #else
  c=mix(c,white,cover);
 #endif
 rough=mix(rough,.82,cover);metal*=1.-cover;
 zsRO.y=mix(zsRO.y,1.,cover*.85);zsPane*=1.-cover;zsPaneF*=1.-cover;
 zsFilm*=1.-cover;zsPool*=1.-cover;zvSnow=cover;
 zsN=normalize(mix(zsN,vec3((zsW2.rb-.5)*.15+(zsW1.ra-.5)*.10,1.),cover*.9));
 if(zsMicro>0.&&up>.28){
  // Six centimetres thick: the border of the snow catches light and shade.
  float t=D*cover*.06,det=zsDX.x*zsDY.y-zsDX.y*zsDY.x;vec2 d=vec2(dFdx(t),dFdy(t));
  vec2 s=vec2(d.x*zsDY.y-d.y*zsDX.y,d.y*zsDX.x-d.x*zsDY.x)/(abs(det)<1e-12?1e-12:det);
  zsN.xy-=clamp(s,-.8,.8)*(1.-zsStep(9.,30.,zsDist));
 }
 #endif
}
// Hands the result to the light and to the later passes (daylight.js reads these names).
void zsWeatherDone(){
 #ifdef ZV_WEATHER
  zvFilm=zsFilm;zvPool=zsPool;zvSheet=(ZS(32)&&!ZS(16384)?1.:0.)*zsStep(.97,.995,zsNg.y);
 #endif
}
`
// Drops of rain in standing water, after the normal is known.
export const weatherNormal=`
 #ifdef ZV_WEATHER
  if(zsPool>.02&&zvWeather.x>.01)normal=normalize(normal+mat3(viewMatrix)*(vec3(1.,0.,1.)*zvRings(streetPoint.xz).xzy)*.5*zsPool*zvWeather.x*(1.-smoothstep(7.,22.,zsDist)));
 #endif
`
