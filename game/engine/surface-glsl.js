import {march} from './relief.js'
// GLSL of the shared surface shader, see surface.js for the interface.
// All names start with zs, so nothing collides with three, cascade.js (zv),
// daylight.js or pbr.js. The parts replace chunks of three's physical material
// and leave <project_vertex>, <color_fragment> and <lights_fragment_end> alone,
// because daylight.js and other hooks attach there.
import {coverVertexPars,coverFragmentPars} from './cover.js'
// Rain and snow by the use of a place.
import {weatherPars,weatherNormal} from './surface-weather.js'

export const FLAG={UV:1,WORLD:2,STRUCTURED:4,ATLAS:8,GLASS:16,GROUND:32,ROOF:64,FACADE:128,WOOD:256,METAL:512,PAINTED:1024,TWO_SIDED:2048,INTERIOR:4096,REPEAT:8192,LAWN:16384,CLAY:32768,SWAY:65536}
// Rows of the table that move with the wind: cooked hedges, bushes and flowers. By name, so that
// a new cook needs nothing; town.js sets the flag when the table arrives.
export const sways=name=>/^town_(foliage$|leaf_(?!litter)|hedge_mass|plain_garden$|plain_flower_beds$|plain_seka_atelier$|plastic_centre_square$)/.test(name)

// ---- vertex ---------------------------------------------------------------
// The material row is read here and handed over flat: four texel fetches per
// vertex instead of per pixel, and one fragment sampler less.
export const vertexPars=`
attribute float mid;
attribute vec4 color;
#ifdef USE_INSTANCING
 attribute float instanceOpen; // baked openness of a placement, 0 when not bound
#endif
uniform highp sampler2D zsTable;
uniform highp sampler2D zsLand;
uniform vec4 zsPeriod;
uniform float zsDatum;
uniform vec4 zsLandMap;        // uv = xz * x + y, height = texel * z, w 0 without a terrain
uniform float zsTime,zsWindy;  // seconds, strength of the wind (tree-cards.js: treeBlow)
uniform float zsLayerLine;     // table line with the figures of the layers, -1 without
#ifndef ZS_GLASS
 uniform highp sampler2DArray zsAlbedo;
#endif
flat varying vec4 zsT0;
flat varying vec4 zsT1;
flat varying vec4 zsT2;
flat varying vec4 zsT3;
flat varying vec4 zsMean;       // rgb mean colour of the scan, a = lowest loaded mip + seed of the object
flat varying vec3 zsFlat;       // normal of the first corner: constant over a triangle
varying vec4 zsPlace;           // point in the world, metres above the terrain
varying vec4 zsCol;
varying vec2 zsUV;
${coverVertexPars}
vec3 zsOct(vec2 e){vec3 n=vec3(e,1.-abs(e.x)-abs(e.y));float t=max(-n.z,0.);n.x+=n.x>=0.?-t:t;n.y+=n.y>=0.?-t:t;return normalize(n);}
vec3 zsTint(vec3 b){b*=255./128.;return mix(b/12.92,pow((b+.055)/1.055,vec3(2.4)),step(.04045,b));}
float zsHash(vec2 p){vec3 a=fract(p.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
`
// Replaces <defaultnormal_vertex>. The matrix of a tile holds the step of the
// vertex lattice, which differs in height and says nothing about normals. The one
// of a placement holds a real scale, so its inverse square straightens normals.
export const vertexNormal=`
 #ifdef USE_INSTANCING
  mat3 zsI=mat3(instanceMatrix);
  vec3 zsW=normalize(mat3(modelMatrix)*(zsI*(objectNormal/vec3(dot(zsI[0],zsI[0]),dot(zsI[1],zsI[1]),dot(zsI[2],zsI[2])))));
 #else
  vec3 zsW=normalize(mat3(normalize(modelMatrix[0].xyz),normalize(modelMatrix[1].xyz),normalize(modelMatrix[2].xyz))*objectNormal);
 #endif
 vec3 transformedNormal=mat3(viewMatrix)*zsW;
`
export const rejectHidden=` #if defined(ZV_DISSOLVE) && defined(USE_INSTANCING)
  // The fade is constant across an instance. A fully rejected copy of
  // the adjacent LOD needs no material, terrain fetch or rasterization.
  if(vZvFade.x>=1. || vZvFade.y>=1.){
   gl_Position=vec4(2.,2.,2.,1.);
   return;
  }
 #endif
`
export const vertexMain=`
 zvCoverVertex();
${rejectHidden} {
  vec4 q=vec4(transformed,1.);
  float seed=.5;
  zsCol=vec4(zsTint(color.rgb),color.a);
  #ifdef USE_INSTANCING
   q=instanceMatrix*q;
   seed=zsHash(instanceMatrix[3].xz*7.31)*.99;
   zsCol.a*=instanceOpen>0.?instanceOpen:1.;
   #ifdef USE_INSTANCING_COLOR
    zsCol.rgb*=zsTint(instanceColor);
   #endif
  #endif
  zsPlace.xyz=(modelMatrix*q).xyz;
  zsFlat=zsW;zsUV=uv;
  int at=int(mid+.5)*4,wide=textureSize(zsTable,0).x;ivec2 o=ivec2(at%wide,at/wide);
  zsT0=texelFetch(zsTable,o,0);zsT1=texelFetch(zsTable,o+ivec2(1,0),0);zsT2=texelFetch(zsTable,o+ivec2(2,0),0);zsT3=texelFetch(zsTable,o+ivec2(3,0),0);
  #ifdef ZS_GLASS
   // For measured house apertures the RGB bytes are dimensions and room seed.
   // Keep their original values. The room shader expects linear data.
   if(uv.x>=-1024.01 && uv.x<-1016. && (int(zsT2.x+.5)&${FLAG.GLASS})!=0){
    zsUV.x+=1024.;
    zsCol.rgb=color.rgb;
    zsT2.x=float(${FLAG.GLASS|FLAG.UV|FLAG.INTERIOR});
    zsT3=vec4(1.,0.,0.,0.);
   }
  #endif
  zsPlace.w=30.;
  if(zsLandMap.w>0.)zsPlace.w=zsPlace.y-textureLod(zsLand,zsPlace.xz*zsLandMap.x+zsLandMap.y,0.).r*zsLandMap.z;
  zsMean=vec4(1.,1.,1.,seed);
  #ifndef ZS_GLASS
  // The wind in leaves: gusts like those of the trees (zvGust), a slow lean and a quick tremble.
  // The foot stands still, the tip of a hedge of a metre and a half moves some two centimetres.
  // Only the drawn corner moves: colour, dirt and rain keep the place at rest, the shadow too.
  if((int(zsT2.x+.5)&${FLAG.SWAY})!=0){
   vec3 w=zsPlace.xyz;float high=clamp(zsPlace.w-.12,0.,1.6);
   float gust=zsWindy*(.52+.30*sin(zsTime*.41-dot(w.xz,vec2(-.943,.333))*.085)+.18*sin(zsTime*.97+w.x*.13));
   vec3 move=vec3(-.943,0.,.333)*high*gust*(.006+.007*sin(zsTime*1.3+w.x*.7+w.z*.9));
   move+=high*gust*.0042*sin(zsTime*vec3(4.3,5.1,3.7)+w.zxy*3.1);
   // Tiles and placements are turned and scaled: back into the space of the corner.
   mat3 turn=mat3(modelMatrix);
   #ifdef USE_INSTANCING
    turn=turn*mat3(instanceMatrix);
   #endif
   transformed+=vec3(dot(turn[0],move)/dot(turn[0],turn[0]),dot(turn[1],move)/dot(turn[1],turn[1]),dot(turn[2],move)/dot(turn[2],turn[2]));
  }
  #endif
  #ifdef ZS_GLASS
   // Panes of invented rooms carry their size and seed here instead of a tint.
   zsCol.rgb=color.rgb;
  #else
   if(zsT0.a>=0.&&(int(zsT2.x+.5)&${FLAG.ATLAS})==0){
    if(zsLayerLine>=0.){
     // Two texels per layer: mean colour and height, then roughness, occlusion,
     // size and the lowest mip that is loaded.
     int k=int(zsT0.a+.5)*2;ivec2 m=ivec2(k%wide,int(zsLayerLine+.5)+k/wide);
     zsMean.rgb=texelFetch(zsTable,m,0).rgb;zsMean.a+=floor(texelFetch(zsTable,m+ivec2(1,0),0).a+.5);
    }else{
     // The smallest mip of a scan is its mean colour, and it is loaded first.
     vec3 m=vec3(0.);
     for(int k=0;k<4;k++)m+=textureLod(zsAlbedo,vec3(vec2(k&1,k>>1)*.5+.25,zsT0.a),20.).rgb;
     zsMean.rgb=m*.25;
    }
    zsMean.rgb=max(zsMean.rgb,vec3(.004));
   }
  #endif
 }
`
// ---- fragment, shared -----------------------------------------------------
export const periodPars=`uniform vec4 zsPeriod,zsMore[3],zsNear[4],zsAngles;
uniform vec3 zsYaw;
uniform float zsDatum;
bool zsSite(vec4 rect,float yaw){
 if(rect.z<=0.)return false;
 vec2 d=zsPlace.xz-rect.xy;
 vec2 local=abs(mat2(cos(yaw),sin(yaw),-sin(yaw),cos(yaw))*d);
 return all(lessThan(local,rect.zw));
}`
export const periodClip=`if((zsPeriod.z>0.||zsNear[0].z>0.)&&zsRise>.22){
 if(zsSite(zsPeriod,zsDatum)||zsSite(zsMore[0],zsYaw.x)||zsSite(zsMore[1],zsYaw.y)||zsSite(zsMore[2],zsYaw.z))discard;
 if(zsNear[0].z>0.&&(zsSite(zsNear[0],zsAngles.x)||zsSite(zsNear[1],zsAngles.y)||zsSite(zsNear[2],zsAngles.z)||zsSite(zsNear[3],zsAngles.w)))discard;
}`
const common=`
flat varying vec4 zsT0;
flat varying vec4 zsT1;
flat varying vec4 zsT2;
flat varying vec4 zsT3;
flat varying vec4 zsMean;
flat varying vec3 zsFlat;
varying vec4 zsPlace;
varying vec4 zsCol;
varying vec2 zsUV;
#define zsWorld zsPlace.xyz
#define zsRise zsPlace.w
${periodPars}
uniform highp sampler2DArray zsNoise;
uniform float zsNight,zsWet,zsMicro,zsLamp,zsRelief;
${coverFragmentPars}
int zsF;
// Like smoothstep, but the edges may come in any order (GLSL leaves that open).
float zsStep(float a,float b,float x){x=clamp((x-a)/(b-a),0.,1.);return x*x*(3.-2.*x);}
// b may be several flags, a|b, so it needs its own brackets.
#define ZS(b) ((zsF&(b))!=0)
float zsHash(vec2 p){vec3 a=fract(p.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
vec2 zsHash2(vec2 p){vec3 a=fract(p.xyx*vec3(.1031,.1030,.0973));a+=dot(a,a.yzx+33.33);return fract((a.xx+a.yz)*a.zy);}
// Two sheets of glass: reflection of both faces of one pane, then of both panes.
float zsPaneR(float c){float f=.04+.96*pow(1.-clamp(c,0.,1.),5.);f=2.*f/(1.+f);return 2.*f/(1.+f);}
`
// ---- opaque, cutout and decal ---------------------------------------------
export const surfacePars=common+`
uniform highp sampler2DArray zsAlbedo;
uniform highp sampler2DArray zsNormal;
uniform highp sampler2DArray zsSurface;
uniform highp sampler2DArray zsAtlas;
float zsUnit=.5;                     // one number for each stone of a paving
vec4 zsA=vec4(1.);                 // scan colour and height
vec3 zsN=vec3(0.,0.,1.);           // normal in the plane of the surface
vec2 zsRO=vec2(1.);                // roughness, occlusion
vec4 zsW1,zsW2;                    // weather noise, 14.2 m and 4.4 m wide
vec3 zsNg,zsT,zsB,zsTv,zsBv;       // plane of the surface in the world and in view space
vec2 zsM,zsQ;                      // metres for the scan, metres for the weather
vec2 zsDX,zsDY,zsQx,zsQy;           // their steps from pixel to pixel
float zsDist,zsFoot,zsFilm=0.,zsPool=0.,zsPane=0.,zsPaneF=0.,zsRust=0.;
vec3 zsPaneC=vec3(0.);
// Light of one home behind its window. zsLamp is the share of the homes that are awake
// (night.js). Most have warm bulbs, some neutral diodes or tubes, one in twelve sits before a
// screen. Many rooms are only lit through an open door, few are really bright.
vec3 zsHomeLight(float a,float b,float height){
 if(fract(a*13.7+b*5.1)>.46*zsLamp)return vec3(0.);
 float k=fract(a*57.3+b*23.9),m=fract(a*91.7+b*3.3);
 vec3 hue=k<.60?mix(vec3(1.,.50,.17),vec3(1.,.63,.31),fract(k*31.)):k<.84?vec3(1.,.76,.50):k<.92?vec3(.92,.96,1.):vec3(.22,.40,1.)*.6;
 return hue*mix(.09,1.,m*m*m)*(.5+.5*height);
}
bool zsUp,zsOwn;                   // level ground; the mesh brings a mapping of its own

void zsPlane(vec3 view,vec3 n){
 zsNg=normalize(zsFlat);zsDist=length(view);
 zsUp=abs(zsNg.y)>.97||ZS(${FLAG.GROUND})&&zsNg.y>.5;
 // Right and up along the surface. On a slope up means towards the ridge, on
 // level ground it means north, which is how a map would be drawn.
 zsT=zsUp?vec3(1.,0.,0.):normalize(vec3(zsNg.z,0.,-zsNg.x));
 zsB=zsUp?vec3(0.,0.,-1.):cross(zsNg,zsT);
 zsQ=zsUp?vec2(zsWorld.x,-zsWorld.z):vec2(dot(zsWorld,zsT),dot(zsWorld,zsB));
 // One row serves meshes with a mapping and meshes without: the cook writes zeros
 // for the latter, which stand still over the triangle, and the world takes over.
 vec2 du=dFdx(zsUV),dv=dFdy(zsUV);
 zsOwn=ZS(${FLAG.UV})&&!ZS(${FLAG.INTERIOR})&&dot(du,du)+dot(dv,dv)>1e-11;
 zsM=zsOwn?zsUV:zsQ;
 if(!zsOwn){du=dFdx(zsM);dv=dFdy(zsM);}
 // Parallel walls get other noise, else a street of houses would age in step.
 zsQ.x+=dot(zsWorld,zsNg)*.37;zsQx=dFdx(zsQ);zsQy=dFdy(zsQ);
 mat3 v=mat3(viewMatrix);zsTv=v*zsT;zsBv=v*zsB;
 if(zsOwn){
  // Tangents that follow the mapping of the mesh.
  vec3 px=dFdx(view),py=dFdy(view),a=cross(py,n),b=cross(n,px),t=a*du.x+b*dv.x,u=a*du.y+b*dv.y;
  float l=max(dot(t,t),dot(u,u));
  if(l>1e-16){l=inversesqrt(l);zsTv=t*l;zsBv=u*l;}
 }
 zsDX=du;zsDY=dv;
}
// Mips arrive from small to large. Wider gradients keep the sampler away from
// the ones that are not there yet, without giving up its anisotropy. It takes the
// wide axis of the footprint in up to 16 steps, and their length picks the mip. On
// a street seen at an angle that is much less than the shorter gradient. An empty
// mip reads as zero: black, no ambient.
void zsFloor(float size,inout vec2 dx,inout vec2 dy){
 float low=floor(zsMean.a);if(low<.5)return;
 float need=exp2(low)*1.1/size,e=dot(dx,dx)+dot(dy,dy),d=abs(dx.x*dy.y-dx.y*dy.x);
 float wide=sqrt(.5*(e+sqrt(max(e*e-4.*d*d,0.)))),reach=wide/min(ceil(wide*wide*1.02/max(d,1e-20)),16.);
 if(wide<1e-7){dx=vec2(need,0.);dy=vec2(0.,need);}
 else if(reach<need){dx*=need/reach;dy*=need/reach;}
}
// Shifts a scan by whole bricks, slabs or tiles, so every joint stays where the
// neighbour expects it. Returns the offset and leaves a tone per unit in h.
vec2 zsUnits(vec2 uv,out float h){
 vec2 n=zsT3.yz,g=uv*n;float row=floor(g.y),odd=mod(row,2.);
 vec2 id=vec2(floor(g.x-odd*zsT3.w),row);
 vec2 r=zsHash2(id+fract(zsMean.a)*61.);h=fract(r.x*7.7+r.y*3.3);
 float step2=zsT3.w>0.?2.:1.;
 return floor(r*n/vec2(1.,step2))*vec2(1.,step2)/n;
}
#ifdef ZS_POM
float zvMip;
vec3 zvKey;
vec2 zvShiftA,zvShiftB;
float zvBlend;
bool zvGrid;
float zvDepth(vec2 p){
 float h;
 vec2 offset=zvShiftA;
 if(zvGrid)offset=zsUnits(p,h);
 float a=textureLod(zsAlbedo,vec3(p+offset,zsT0.a),zvMip).a;
 if(zvBlend>0.){
  float b=textureLod(zsAlbedo,vec3(p+zvShiftB,zsT0.a),zvMip).a;
  a=mix(a,b,zsStep(.12,.88,zvBlend+(b-a)*.8*(1.-abs(zvBlend*2.-1.))));
 }
 return 1.-a;
}
${march}
vec2 zsTrace(vec2 uv,vec3 eye,bool grid,vec2 a,vec2 b,float weight){
 float depth=mod(floor(zsT2.x/131072.),16.)*.002;
 if(depth<=0.||zsFoot>.021||zsRelief<=0.)return uv;
 // Deep joints are followed further than fine grain.
 #ifdef ZV_FINE
  float farEnd=12.+500.*depth;
 #else
  float farEnd=7.+260.*depth;
 #endif
 float fade=(1.-smoothstep(farEnd*.48,farEnd,zsDist))*(1.-smoothstep(.006,.021,zsFoot))*zsRelief;
 if(fade<.01)return uv;
 zvMip=max(floor(zsMean.a),log2(max(1.,zsFoot*float(textureSize(zsAlbedo,0).x)*.65)));
 zvGrid=grid;zvShiftA=a;zvShiftB=b;zvBlend=weight;
 vec3 n=normalize(mat3(viewMatrix)*zsNg);
 n*=gl_FrontFacing?1.:-1.;
 vec3 e=vec3(dot(eye,zsTv),dot(eye,zsBv),dot(eye,n));
 vec3 l=vec3(dot(zvKey,zsTv),dot(zvKey,zsBv),dot(zvKey,n));
 return zvRelief(uv,e,l,vec2(zsT1.x*depth),fade*smoothstep(.015,.14,e.z));
}
#endif
// Stains of a scan that are wider than an eighth of it give the repetition away,
// and two copies of them meet in visible lobes. They step back behind the
// weather, which has the same job and never repeats. An 8 px mip is always loaded.
vec3 zsCalm(vec4 c,vec3 p,float much){
 vec3 broad=textureLod(zsAlbedo,p,log2(float(textureSize(zsAlbedo,0).x))-3.).rgb;
 return c.rgb*mix(vec3(1.),clamp(zsMean.rgb/max(broad,vec3(.004)),.5,2.),much);
}
float zsCell(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(zsHash(i),zsHash(i+vec2(1.,0.)),f.x),mix(zsHash(i+vec2(0.,1.)),zsHash(i+1.),f.x),f.y);}
// Roofs were tiled at different times. Red, orange, brown and dark ones follow each
// other in parts of the town, in the same places as in surfaces.js.
vec3 zsClay(){
 float k=zsCell(zsWorld.xz*.052+13.);
 vec3 c=mix(vec3(1.,.62,.5),vec3(1.1,.74,.5),zsStep(.36,.4,k));
 c=mix(c,vec3(.95,.62,.5),zsStep(.58,.62,k));c=mix(c,vec3(.7,.47,.38),zsStep(.76,.8,k));
 return mix(c,vec3(.33,.34,.37),zsStep(.9,.93,k));
}
void zsScan(vec3 toEye){
 float layer=zsT0.a;if(layer<0.)return;
 float s=zsT1.x;
 // The map of roughness and occlusion has half the size of the others, but its
 // mips arrive together with theirs. So it has a limit of its own.
 vec2 uv=zsM*s,dx=zsDX*s,dy=zsDY*s,rx=dx,ry=dy;
 zsFoot=max(length(dx),length(dy));
 zsFloor(float(textureSize(zsAlbedo,0).x),dx,dy);zsFloor(float(textureSize(zsSurface,0).x),rx,ry);
 bool rel=zsFoot<.05&&zsT1.a>.01;float relief=zsT1.a*(1.-zsStep(.025,.05,zsFoot));
 vec3 nn=vec3(.5,.5,0.);
 if(ZS(${FLAG.STRUCTURED})){
  vec2 off=vec2(0.);float h=.5;bool grid=zsT3.y>.5&&zsT3.z>.5;
  #ifdef ZS_POM
   uv=zsTrace(uv,toEye,grid,vec2(0.),vec2(0.),0.);
  #endif
  if(grid)off=zsUnits(uv,h);
  zsUnit=h;
  vec3 p=vec3(uv+off,layer);
  zsA=textureGrad(zsAlbedo,p,dx,dy);zsRO=textureGrad(zsSurface,p,rx,ry).rg;
  if(rel)nn=textureGrad(zsNormal,p,dx,dy).rgb;
  if(grid){
   vec2 w=max(abs(zsDX*s)+abs(zsDY*s),vec2(1e-6))*zsT3.yz;
   zsA.rgb*=1.+(h-.5)*.24*zsT2.y*(1.-zsStep(.25,.9,max(w.x,w.y)));
  }
 }else{
  // Loose material: two shifted copies meet along the contours of the clouds and
  // the higher grain wins, which hides the seam.
  float k=zsW1.r*5.+fract(zsMean.a)*3.,i=floor(k),f=zsStep(.22,.78,k-i);
  vec2 a=zsHash2(vec2(i,3.)),b=zsHash2(vec2(i+1.,3.));
  bool one=f<.004||f>.996||zsFoot>.7;if(f>.5&&one)a=b;
  #ifdef ZS_POM
   uv=zsTrace(uv,toEye,false,a,b,one?0.:f);
  #endif
  vec3 p=vec3(uv+a,layer);float much=ZS(${FLAG.FACADE})?.8:.5;
  zsA=textureGrad(zsAlbedo,p,dx,dy);zsA.rgb=zsCalm(zsA,p,much);zsRO=textureGrad(zsSurface,p,rx,ry).rg;
  if(rel)nn=textureGrad(zsNormal,p,dx,dy).rgb;
  if(!one){
   p.xy=uv+b;vec4 c=textureGrad(zsAlbedo,p,dx,dy);c.rgb=zsCalm(c,p,much);
   f=zsStep(.12,.88,f+(c.a-zsA.a)*.8*(1.-abs(f*2.-1.)));
   zsA=mix(zsA,c,f);zsRO=mix(zsRO,textureGrad(zsSurface,p,rx,ry).rg,f);
   if(rel)nn=mix(nn,textureGrad(zsNormal,p,dx,dy).rgb,f);
  }
 }
 if(rel){nn.xy=nn.xy*2.-1.;zsN=vec3(nn.xy*relief,sqrt(max(1.-dot(nn.xy,nn.xy),.06)));}
}
vec4 zsPicture(){
 // Row 3 of the table is the place of the picture on its page.
 vec2 g=zsUV,dx=dFdx(g),dy=dFdy(g),size=zsT3.zw;if(size.x==0.)size=vec2(1.);
 vec2 pad=min(vec2(.45),max(abs(dx),abs(dy))*.5+.6/(vec2(textureSize(zsAtlas,0).xy)*abs(size)));
 g=clamp(ZS(${FLAG.REPEAT})?fract(g):g,pad,1.-pad);
 return textureGrad(zsAtlas,vec3(zsT3.xy+g*size,zsT0.a),dx*size,dy*size);
}
// Repairs, cracks and stains of asphalt. Everything meets at the height of the
// stones, so borders are ragged instead of soft.
void zsRoad(inout vec3 c,inout float rough,float wear){
 // Trenches and repairs follow the street. Most streets of the centre run along
 // or across this direction.
 vec2 m=zsOwn?zsM:mat2(.93324,.35925,-.35925,.93324)*zsQ,cell=vec2(11.,7.),id=floor(m/cell);
 vec2 r=zsHash2(id+11.),q=zsHash2(id+47.);
 float grain=zsA.a,fw=max(length(zsDX),length(zsDY));
 if(r.x<.34*wear){
  vec2 half_=mix(vec2(.45,.35),vec2(3.1,1.5),q*q),at=(id+.5+(vec2(r.y,q.x)-.5)*.35)*cell,d=abs(m-at)-half_;
  float sd=max(d.x,d.y)+(zsW2.b-.5)*.035;
  float in_=zsStep(.022+fw,-.022-fw,sd-(grain-.5)*.025),seam=(1.-zsStep(.016,.034+fw*1.5,abs(sd)))/(1.+fw*14.);
  float age=q.y;
  c=mix(c,mix(vec3(.05),c*.78,age)*(.8+.4*grain),in_*.9);
  rough=mix(rough,.9,in_);
  c=mix(c,vec3(.022,.021,.021),seam*.8);rough=mix(rough,.52,seam*.7);
  zsN.xy*=1.-.45*in_;
 }
 // Stones of the mixture, about a centimetre, some of them pale. They tell tarmac
 // from cement. Cracks run around them, so the same sample frays their edges.
 vec4 mixture=textureGrad(zsNoise,vec3(zsM*1.15,1.),zsDX*1.15,zsDY*1.15);float stone=mixture.b-.5;
 c*=1.+stone*.95+(zsStep(.1,.26,stone)-.14)*.36;rough-=stone*.1;
 vec2 g=zsM/5.6+(mixture.rg-.5)*.0085;float v=textureGrad(zsNoise,vec3(g,1.),zsDX/5.6,zsDY/5.6).a;
 // The clouds are equalised, so a road of wear .6 cracks on three tenths of its area, as in
 // surfaces.js, and a neglected one of wear .9 on two thirds.
 float hold=zsStep(.36,.6,zsW1.a*.7+zsW1.r*.3+wear*.55-.47);
 // Two or three centimetres wide, thinner where they end. A mip spreads a line over
 // its texel; the gain keeps it dark until it is thinner than a third of a pixel, so
 // cracks do not end five metres away.
 float edge=mix(.93,.7,hold);
 float line=mix(zsStep(edge-.08,edge+.12,v-stone*.35),min(v*1.5,1.)*.62,zsStep(.008,.04,fw))*hold*zsStep(.15,.5,wear);
 #ifdef ZS_POM
  // The lips of a crack catch the light: its walls fall ten millimetres within half a centimetre.
  float lip=line*(1.-zsStep(5.,13.,zsDist))*zsRelief;
  if(line>.02&&zsDist<13.){
   const float e=.0045;vec2 q=vec2(e/5.6,0.),dx=zsDX/5.6,dy=zsDY/5.6;
   vec2 next_=vec2(textureGrad(zsNoise,vec3(g+q.xy,1.),dx,dy).a,textureGrad(zsNoise,vec3(g+q.yx,1.),dx,dy).a);
   vec2 fall=(smoothstep(vec2(edge-.08),vec2(edge+.12),next_-stone*.35)-zsStep(edge-.08,edge+.12,v-stone*.35))*hold;
   zsN.xy+=clamp(fall*2.2,-1.1,1.1)*(1.-zsStep(5.,13.,zsDist))*zsRelief;
  }
  // Little sky reaches the bottom.
  c*=1.-.35*lip;
 #endif
 c*=1.-.66*line;rough=mix(rough,.97,line);
 // Dust that traffic does not reach stays light, drips under parked cars dark.
 float oil=zsStep(.9,.97,zsW2.a)*zsStep(.45,.8,zsW1.a)*wear;
 c=mix(c,c*vec3(.42,.41,.42),oil*.6);rough-=oil*.18;
}
// What rain, dust and splashing water leave behind. wear 0 is a new surface,
// .5 a maintained one, 1 a neglected one.
void zsWeather(inout vec3 c,inout float rough,inout float metal,float macro,float wear,float open){
 float height=zsA.a,side=1.-zsStep(.35,.75,abs(zsNg.y));
 if(ZS(${FLAG.GROUND}))macro*=.62;
 c*=1.+macro*((zsW1.r-.5)*.17+(zsW2.r-.5)*.15+(zsW2.b-.5)*.05+(fract(zsMean.a)-.5)*.1);
 c*=mix(vec3(1.),vec3(1.022,1.,.968),(zsW1.a-.5)*macro);
 rough+=(zsW2.a-.5)*.09*macro+(zsW1.r-.5)*.05*macro;
 if(wear<=.001)return;
 vec3 soil=vec3(.13,.108,.082);float dirt=0.;
 if(side>.01){
  // Runs start below sills and ledges, where the baked openness is low, and
  // thin out on free wall.
  float under=1.-zsStep(.25,.82,open),run=.55*zsW2.g+.25*zsW1.g+.2*zsW2.r;
  dirt=zsStep(.62-.16*wear-.16*under,1.02,run)*wear*(.2+.42*under);
  dirt+=(1.-zsStep(.0,.5,height))*wear*.16;
  // Rain splashes soil up to about half a metre.
  float splash=exp(-max(zsRise,0.)*(3.4-1.3*wear))*zsStep(-.25,.0,zsRise);
  float band=splash*(.35+.85*zsW2.r)*(.3+.6*wear);
  c=mix(c,c*.42+soil*.42,min(dirt,.62)*side);
  c=mix(c,c*.5+soil*.5,min(band,.68)*side);
  rough=mix(rough,.95,min(dirt+band,.8)*side*.7);
 }
 if(!ZS(${FLAG.GROUND})&&zsNg.y>.35){
  float lie=zsStep(.35,.9,zsNg.y)*wear;
  if(ZS(${FLAG.ROOF})){
   // Lichen in spots and moss in the wet shade between tiles.
   float moss=zsStep(.66,.9,zsW1.a*.6+zsW2.a*.4+(.5-height)*.24+(1.-open)*.2)*wear;
   // It takes over part of the tile underneath, else pale blotches lie on red roofs.
   c=mix(c,mix(vec3(.075,.08,.045),c*.55+vec3(.045,.045,.035),.35+.4*zsW2.b)*(.7+.5*height),moss*.55);
   float run=zsStep(.6,.95,zsW2.g*.7+zsW1.g*.3)*wear;c*=1.-.24*run;
   rough=mix(rough,.96,moss);
  }else{
   float dust=lie*(.22+.5*zsW2.r)*(1.-.4*height);
   c=mix(c,vec3(.27,.245,.205),dust*.42);rough=mix(rough,.93,dust*.8);
  }
 }
 if(ZS(${FLAG.METAL})&&wear>.5){
  // Rust blooms where paint has broken and runs down from there.
  float k=(wear-.5)*2.;vec2 at=zsQ*.39+7.,ax=zsQx*.39,ay=zsQy*.39;
  vec4 a=textureGrad(zsNoise,vec3(at,0.),ax,ay),b=textureGrad(zsNoise,vec3(at*3.7,0.),ax*3.7,ay*3.7);
  float seat=a.a*.5+zsW1.a*.26+b.a*.16+a.b*.08,spot=zsStep(.88-.27*k,.93-.24*k,seat);
  float run=zsStep(.60-.1*k,1.,zsW2.g*.55+seat*.45)*side;
  vec3 iron=mix(vec3(.13,.048,.02),vec3(.33,.14,.05),b.r*.6+b.b*.4);
  zsRust=clamp(spot+run*.34*k,0.,1.);
  c=mix(c,iron,zsRust*.9);rough=mix(rough,.9,zsRust);metal*=1.-zsRust;
 }
 if(ZS(${FLAG.WOOD})&&wear>.45&&side>.0){
  // Sun and rain turn wood grey, first where the grain stands high.
  float grey=(wear-.45)*1.6*zsStep(.3,.8,zsW1.r*.6+zsW2.g*.4);
  float l=dot(c,vec3(.3,.59,.11));c=mix(c,vec3(l)*vec3(1.04,1.,.94)*1.12,clamp(grey,0.,.75));
 }
}
// Walls whose windows were painted into a picture. The mesh maps one bay to one
// unit of uv; the picture is replaced by the scan plus a window worked out here.
// Row 3: contrast, half width (plus the kind of front, see zsBay), sill, head as shares of the bay.
void zsBayWall(inout vec3 c,inout float rough,vec3 toEye){
 vec2 g=fract(zsUV),id=floor(zsUV+1e-4),size=vec2(3.35,2.95);
 vec3 r3=zsT3.yzw;r3.x=fract(r3.x);if(r3.x<=0.)r3=vec3(.215,.28,.765);
 vec2 w=max(fwidth(zsUV),vec2(1e-5))*size;
 vec2 mid=vec2(.5,(r3.y+r3.z)*.5),half_=vec2(r3.x,(r3.z-r3.y)*.5)*size,q=(g-mid)*size;
 float fw=max(w.x,w.y)*.75+.002;
 #define ZS_BOX(p,h) (zsStep(fw,-fw,abs(p.x)-(h).x)*zsStep(fw,-fw,abs(p.y)-(h).y))
 float hole=ZS_BOX(q,half_);
 // Sill under the opening.
 vec2 s=q+vec2(0.,half_.y+.035);float sill=ZS_BOX(s,vec2(half_.x+.06,.03));
 c=mix(c,vec3(.52,.51,.48),sill*.85);
 float drip=zsStep(.5,0.,-q.y-half_.y)*step(q.y,-half_.y)*zsStep(half_.x+.08,half_.x-.05,abs(q.x));
 c*=1.-drip*.22*zsStep(.45,.8,zsW2.g);
 if(hole<.003)return;
 // The frame sits 12 cm behind the wall.
 vec3 e=vec3(dot(toEye,zsTv),dot(toEye,zsBv),0.);float ez=max(dot(toEye,normalize(cross(zsTv,zsBv))),.12);
 vec2 back=q-e.xy/ez*.12;
 float opening=ZS_BOX(back,half_);
 vec2 seed=zsHash2(id+floor(dot(zsWorld,zsNg)*.4913+.317)*7.),leaf=vec2(half_.x*.5,half_.y);
 vec2 p=vec2(abs(back.x)-leaf.x,back.y);
 float glass=ZS_BOX(p,leaf-vec2(.062,.075));
 vec3 frame=zsHash(vec2(floor(dot(zsWorld,zsNg)*.4913+.317),4.))>.72?vec3(.17,.085,.045):vec3(.76,.76,.73);
 vec3 inside=vec3(.019,.018,.017);
 float net=step(seed.x,.62),fold=.5+.5*sin(back.x*62.+sin(back.y*3.+seed.y*9.)*1.3);
 fold=mix(fold,.5,zsStep(.02,.07,fw));
 // Net curtain, drapes or a lowered shutter behind the glass.
 inside=mix(inside,vec3(.27,.265,.25)*(.5+.5*fold),net*.6);
 inside=mix(inside,vec3(.22,.18,.13)*(.45+.55*fold),(1.-net)*zsStep(.4,.55,abs(back.x)/half_.x)*.8);
 float down=seed.y>.72?(seed.y-.72)*3.:0.,slat=.86+.14*cos(back.y*114.)*(1.-zsStep(.01,.03,fw));
 float shut=step(half_.y-back.y,down*half_.y*2.);
 inside=mix(inside,vec3(.55,.53,.48)*slat,shut);
 vec3 deep=mix(frame,inside,glass);
 // Shadow of the reveal from above and from the sides.
 float shade=.62+.38*zsStep(0.,.28,half_.y-q.y);
 deep*=shade;
 vec3 reveal=c*.6;
 c=mix(c,mix(reveal,deep,opening),hole);
 rough=mix(rough,mix(.85,mix(.38,.07,glass*(1.-shut)),opening),hole);
 zsN=normalize(mix(zsN,vec3((zsHash2(id+5.)-.5)*.016*vec2(1.,.6),1.),hole*opening));
 zsPane=hole*opening*glass*(1.-shut);
 // The lamp hangs in the middle of the ceiling: brighter above, cloth glows, bare glass shows a wall.
 zsPaneC=zsHomeLight(seed.x,seed.y,clamp(back.y/half_.y*.5+.5,0.,1.));
 zsPaneF=zsPane*mix(.55,1.,net)*(.62+.38*fold)*(.72+.28*zsStep(half_.x*1.1,0.,abs(back.x)));
}
// Apartment masonry. Narrow floor joints interrupt the render. Real
// projecting balconies replace the repeated bars painted on every bay.
void zsBay(inout vec3 c,inout float rough,vec3 toEye){
 vec2 g=fract(zsUV),w=max(fwidth(zsUV),vec2(1e-5))*.75+.0005;
 float kind=floor(zsT3.y);
 float seam=1.-zsStep(.009-w.y,.009+w.y,g.y);
 if(kind>.5){
  // Subdue the saturated pastel base, retaining the different paint tones.
  float luminance=dot(c,vec3(.28,.57,.15));
  if(kind>1.5)c=mix(c,vec3(luminance)*vec3(1.04,1.,.94),.63);
  c*=1.-.16*seam;
  float band=zsStep(.966-w.y,.966+w.y,g.y);
  c=mix(c,vec3(.78,.75,.7),.18*band);
 }
 zsBayWall(c,rough,toEye);
}
${weatherPars}`
// Replaces <map_fragment>.
export const surfaceMap=`
 zvDissolve();
 zsF=int(zsT2.x+.5);
 ${periodClip}
 vec3 zsNv=normalize(vNormal);
 // Not asked of DOUBLE_SIDED: city.js draws two sided parts of a one sided
 // material by switching off culling.
 zsNv*=gl_FrontFacing?1.:-1.;
 vec3 zsEye=normalize(vViewPosition);
 zsPlane(-vViewPosition,zsNv);
 {
  bool wall=abs(zsNg.y)<.9;vec2 seed=vec2(zsT0.a*.37,fract(zsMean.a)*5.3);
  zsW1=texture(zsNoise,vec3(zsQ*.0703+seed,0.));
  zsW2=texture(zsNoise,vec3(zsQ*.2266+seed.yx*1.7,0.));
  // Water runs down a wall, so its streaks are drawn out. Clouds are not: a wall
  // whose clouds are drawn out as well looks like corduroy.
  if(wall)zsW2.g=textureGrad(zsNoise,vec3(zsQ*vec2(.2266,.0547)+seed.yx*1.7,0.),zsQx*vec2(.2266,.0547),zsQy*vec2(.2266,.0547)).g;
 }
 vec3 zsC=zsT0.rgb*zsCol.rgb;float zsAlpha=1.;
 if(ZS(${FLAG.ATLAS})){vec4 a=zsPicture();zsC*=a.rgb;zsAlpha=a.a;zsA.a=.5;}
 else{
  #ifdef ZS_POM
   zvKey=vec3(0.);
   #if NUM_DIR_LIGHTS > 0
    if(zsNight<.98&&dot(directionalLights[0].color,vec3(1.))>.01)zvKey=directionalLights[0].direction;
   #endif
  #endif
  zsScan(zsEye);
  float k=zsT3.x;
  // A painted finish keeps the pattern of the scan but takes its colour from
  // the table, any other finish keeps the colour of the scan.
  vec3 tone=clamp(zsA.rgb/zsMean.rgb,0.,2.6);
  if(zsT0.a>=0.)zsC*=ZS(${FLAG.PAINTED})?mix(vec3(1.),mix(vec3(dot(tone,vec3(.333))),tone,.35),k):mix(zsMean.rgb,zsA.rgb,k);
  if(ZS(${FLAG.LAWN})){
   // The scan brings blades of grass, the town brings the green. Otherwise two
   // lawns that touch, or lie over each other, would show their borders.
   // Measured beside the classic lawns at noon: less red and blue came through, and
   // the bright straws stood out more.
   float l=mix(1.,dot(tone,vec3(.3,.59,.11)),.75);
   zsC=vec3(1.24,1.12,1.5)*zsT0.rgb*zsMean.rgb*zsCol.rgb*mix(vec3(l),tone,.2)*mix(vec3(.84,.91,.84),vec3(1.16,1.09,1.16),zsW1.r*.6+zsW1.a*.4);
   zsC=mix(zsC,vec3(1.75,1.27,1.9)*zsC,zsStep(.78,1.,zsW1.a*.75+zsW2.a*.25)*.5);
  }
  if(ZS(${FLAG.CLAY}))zsC*=zsClay();
 }
 diffuseColor.rgb=zsC;
`
// Replaces <roughnessmap_fragment>, after colour hooks had their turn.
export const surfaceBody=`
 float roughnessFactor=clamp(zsT1.y*zsRO.x,.03,1.);
 float metalnessFactor=zsT1.z;
 float zsOpen=clamp(zsCol.a,0.,1.);
 {
  vec3 c=diffuseColor.rgb;float wear=zsT2.z;
  bool zsMark=ZS(${FLAG.GROUND})&&ZS(${FLAG.PAINTED})&&!ZS(${FLAG.STRUCTURED}|${FLAG.WOOD})&&zsT0.a>=0.&&wear>.95&&zsT3.x<.75;
  // Fine grain close to the eye: sand in plaster and asphalt, brushing on bare
  // metal, pores in wood. Structured scans get less, they have their own.
  float near=(1.-zsStep(1.6,9.,zsDist))*zsMicro;
  if(near>.004&&!ZS(${FLAG.ATLAS})){
   bool worked=ZS(${FLAG.METAL}|${FLAG.WOOD});
   vec2 g=zsM*(worked?1.9:2.7);if(worked&&!zsUp)g=g.yx;
   vec4 d=texture(zsNoise,vec3(g,worked?2.:1.));
   float k=near*(worked?(zsT1.z>.5?.22:.1):.42*min(zsT1.a+.15,1.));
   vec2 n=(d.rg*2.-1.)*k;if(worked&&!zsUp)n=n.yx;
   zsN.xy+=n;c*=1.+(d.b-.5)*near*(worked?.05:.20);roughnessFactor+=(d.b-.5)*near*(worked?.08:.17);
  }
  // Render, concrete and asphalt were spread by hand or by roller: lumps of two to
  // ten centimetres that low sun shows from across a street.
  near=(1.-zsStep(5.,17.,zsDist))*zsMicro;
  if(near>.004&&zsT0.a>=0.&&!ZS(${FLAG.ATLAS|FLAG.METAL|FLAG.WOOD|FLAG.STRUCTURED|FLAG.LAWN})){
   vec4 d=textureGrad(zsNoise,vec3(zsM*.21+.37,1.),zsDX*.21,zsDY*.21);
   zsN.xy+=(d.rg*2.-1.)*near*min(zsT1.a,1.)*.13;
   // Polished in places by feet and tyres, dusty in others.
   roughnessFactor+=(d.b-.5)*near*.10+(zsW2.a-.5)*.09;c*=1.+(zsW2.b-.5)*.10*near;
  }
  // Paving on the ground: small holes and sand grains in the face of each stone, a stone
  // that lies a little out of level, edges rounded by feet. The joints keep their own look.
  if(near>.004&&zsT0.a>=0.&&ZS(${FLAG.STRUCTURED})&&ZS(${FLAG.GROUND})){
   vec4 d=textureGrad(zsNoise,vec3(zsM*.83+.19,1.),zsDX*.83,zsDY*.83);
   float face=zsStep(.30,.58,zsA.a),k=near*face,hole=zsStep(.68,.84,d.b)*k,rim=near*zsStep(.22,.40,zsA.a)*(1.-zsStep(.44,.66,zsA.a));
   zsN.xy+=(d.rg*2.-1.)*k*min(zsT1.a+.2,1.)*.17+(fract(zsUnit*vec2(17.3,41.7))-.5)*k*.055;
   c*=(1.+(d.b-.5)*.17*k)*(1.-.30*hole)*(1.+rim*.16*(d.a-.2));
   roughnessFactor+=hole*.14+(d.b-.5)*k*.12+(zsW2.a-.5)*.10*k+(fract(zsUnit*7.9)-.5)*k*.09;
  }
  #ifndef ZS_DECAL
   if(ZS(${FLAG.GROUND})&&!zsMark&&!ZS(${FLAG.STRUCTURED}|${FLAG.WOOD}|${FLAG.ATLAS})&&wear>=.55)zsRoad(c,roughnessFactor,wear);
   if(ZS(${FLAG.GLASS})){
    // Far panes are drawn as solid: a dark room behind a mirror. At night some
    // rooms are lit, each a little different and dimmer towards its floor.
    vec2 g=zsQ/vec2(2.3,2.9),id=floor(g),at=g-id,w=max(fwidth(g),vec2(1e-4));float k=zsHash(id+3.),q=fract(k*17.3);
    c=vec3(.021,.022,.021)*(.6+.9*k);roughnessFactor=max(zsT1.y,.05);wear*=.2;zsPane=1.;
    vec2 b=smoothstep(vec2(.03)-w,vec2(.03)+w,min(at,1.-at));
    zsPaneC=zsHomeLight(k,q,at.y);zsPaneF=zsUp?0.:mix(1.,b.x*b.y,zsStep(1.,.25,max(w.x,w.y)));
   }
   if(ZS(${FLAG.INTERIOR}))zsBay(c,roughnessFactor,zsEye);
  #endif
  if(ZS(${FLAG.STRUCTURED})&&ZS(${FLAG.GROUND})){
   // Sand and moss in the joints.
   float joint=zsStep(.42,.12,zsA.a)*wear;
   c=mix(c,mix(vec3(.2,.175,.135),vec3(.085,.09,.045),zsStep(.55,.85,zsW1.a)),joint*.5);
  }
  float keep=1.-zsPane;
  zsWeather(c,roughnessFactor,metalnessFactor,zsT2.y*keep,wear*keep,zsOpen);
  zsWetFilm(c,roughnessFactor,zsOpen);
  if(zsMark){
   // Road paint wears off the stones that stand highest, so its layer is the
   // scan of the ground below and the height decides.
   float t=(.75-zsA.a)*.8+.25+(zsW2.b-.5)*.34+(zsW2.r-.5)*.3,k=wear*.17+.03,s=max(.07,fwidth(t)),keep2=zsStep(k-s,k+s,t);
   #ifdef ZS_DECAL
    zsAlpha*=keep2;
   #else
    c=mix(zsMean.rgb*.9*(.6+.8*zsA.a),c,keep2);
   #endif
  }
  zsSnowCoat(c,roughnessFactor,metalnessFactor,zsAlpha,zsOpen);zsWeatherDone();
  #ifdef ZS_DECAL
   diffuseColor.a*=zsAlpha;if(diffuseColor.a<.004)discard;
  #endif
  #ifdef ZS_CUTOUT
   zsAlpha=(zsAlpha-.5)/max(fwidth(zsAlpha),.0001)+.5;if(zsAlpha<.5)discard;
  #endif
  diffuseColor.rgb=max(c,vec3(0.));
 }
`
// Replaces <normal_fragment_begin> and <normal_fragment_maps>.
export const surfaceNormal=`
 float faceDirection=gl_FrontFacing?1.:-1.;
 vec3 normal=normalize(vNormal)*faceDirection;
 vec3 nonPerturbedNormal=normal;
 zsN.xy*=1.-.5*zsPane;
 normal=normalize(zsTv*zsN.x+zsBv*zsN.y+normal*zsN.z);
${weatherNormal}`
// Before <lights_physical_fragment>. Slopes that change within one pixel widen
// the highlight (Kaplanyan and Tokuyoshi). The limit keeps edges crisp.
export const antialias=`
 {
  vec3 a=dFdx(normal),b=dFdy(normal);
  float k=min(.5*(dot(a,a)+dot(b,b)),.16),r=roughnessFactor*roughnessFactor;
  roughnessFactor=sqrt(sqrt(min(r*r+k,1.)));
 }
`
export const surfaceMaterial=`
 // Blades hide each other: a lawn has no mirror sheen at a flat angle (as in surfaces.js).
 if(ZS(${FLAG.LAWN})){material.specularColor*=.2;material.specularF90*=.2;}
 if(zsPane>0.){
  float r=zsPaneR(dot(normal,normalize(vViewPosition)));
  material.specularColor=mix(material.specularColor,vec3(r),zsPane);material.specularF90=mix(1.,r,zsPane);
 }
`
export const surfaceGlow=`
 totalEmissiveRadiance+=diffuseColor.rgb*zsT2.a*zsNight;
 totalEmissiveRadiance+=zsPaneC*(zsPaneF*zsNight*.62);
`
// Replaces <aomap_fragment>. The baked openness is the share of the sky a point
// sees. Where daylight.js has its own probe (it defines ZV_SKYVIS, skyVis
// is in scope) only the part it does not know is applied.
export const ambient=`
 {
  float open=zsOpen;
  #ifdef ZV_SKYVIS
   open=clamp(zsOpen/max(skyVis,.2),0.,1.);
  #endif
  float ao=clamp(zsRO.y*mix(.2,1.,open),0.,1.);
  // Light bounces inside a corner and takes the colour of the material with it.
  vec3 d=clamp(diffuseColor.rgb,0.,1.),ia=2.0404*d-.3324,ib=-4.7951*d+.6417,ic=2.7552*d+.6903;
  vec3 multi=max(vec3(ao),((ao*ia+ib)*ao+ic)*ao);
  reflectedLight.indirectDiffuse*=multi;
  reflectedLight.indirectSpecular*=computeSpecularOcclusion(saturate(dot(normal,geometryViewDir)),ao,material.roughness)*mix(1.,.35+.65*open,zsStep(.0,.3,material.roughness));
 }
`

// ---- glass ----------------------------------------------------------------
// Colour table of the rooms: width, height, depth in metres and use.
export const glassPars=n=>common+`
uniform highp sampler2DArray zsRooms;
uniform vec4 zsRoom[${n}];        // width, height, depth, use (1 home, 2 stairs, 3 office, 4 shop)
uniform vec2 zsUse[5];            // first room and number of rooms per use
float zsOpen,zsAlpha,zsR,zsLit=0.;
vec4 zsVeil=vec4(0.);             // curtain or blind: colour and cover
vec3 zsView=vec3(0.),zsIn=vec3(0.);
float zsDay=0.,zsShop=.12,zsFront=4.;          // width the picture was taken with
vec4 zsRoomAt(vec3 c,vec3 size,float layer,float lod){
 // The picture was taken one room width in front of the window.
 vec2 g=.5+(c.xy/size.xy-.5)*zsFront/(zsFront+c.z);
 return textureLod(zsRooms,vec3(clamp(g,.002,.998),layer),lod);
}
// Follows the view ray into the room: first to the walls of the box, then back
// to the furniture with the depth in the alpha channel.
vec3 zsInterior(vec3 p,vec3 d,vec3 size,float layer,float pixel,float far){
 vec3 t3=(step(0.,d)*size-p)/d;float t=min(min(t3.x,t3.y),t3.z);
 float s0=zsFront/(zsFront+p.z+d.z*t);
 float lod=log2(max(float(textureSize(zsRooms,0).x)*pixel*(1.+t/far)*s0/size.x,1.));
 vec3 h=p+d*t;
 #ifndef ZS_LEAN
 if(far<32.){
  float a=0.,b=t;bool hit=false;
  for(int k=1;k<=10;k++){
   float q=t*float(k)*.1;vec3 c=p+d*q;
   if(c.z>zsRoomAt(c,size,layer,lod+1.).a*size.z+.05){b=q;hit=true;break;}
   a=q;
  }
  if(hit){
   for(int k=0;k<4;k++){float q=(a+b)*.5;vec3 c=p+d*q;if(c.z>zsRoomAt(c,size,layer,lod).a*size.z+.03)b=q;else a=q;}
   h=p+d*b;
  }
 }
 #endif
 zsDay=.04+.3*exp(-h.z*.55);
 return zsRoomAt(h,size,layer,lod).rgb;
}
`
export const glassMap=`
 zvDissolve();
 zsF=int(zsT2.x+.5);
 ${periodClip}
 vec3 zsNg=normalize(zsFlat)*(gl_FrontFacing?1.:-1.),zsT=abs(zsNg.y)>.97?vec3(1.,0.,0.):normalize(vec3(zsNg.z,0.,-zsNg.x)),zsB=cross(zsNg,zsT);
 vec3 zsRay=normalize(zsWorld-cameraPosition);float zsDist=length(vViewPosition),zsPixel=max(length(dFdx(zsWorld)),length(dFdy(zsWorld)));
 vec2 zsQ=vec2(dot(zsWorld,zsT),dot(zsWorld,zsB)),zsP,zsS;vec3 zsH;
 zsOpen=zsCol.a;
 if(ZS(${FLAG.UV})&&ZS(${FLAG.INTERIOR})){
  // The cook gives metres from the lower left corner of the opening, its size in
  // tenths of ten metres and a seed (see surface.js).
  // Back to the bytes: a hash of a value that wavers in its last bits is noise.
  vec3 b=floor(zsCol.rgb*255.+.5);
  zsP=zsUV;zsS=max(b.xy/25.5,vec2(.3));zsH=vec3(zsHash2(vec2(b.z*3.+b.x,7.+b.y)),zsHash(b.zy));
 }else{
  // Unknown opening: rooms on a grid along the wall.
  zsS=vec2(3.9,2.9);float o=floor(dot(zsWorld.xz,zsNg.xz)*1.913+.317);
  vec2 g=vec2(zsQ.x/zsS.x+zsHash(vec2(o,1.)),(zsRise<29.?zsRise:zsWorld.y)/zsS.y+.02),id=floor(g);
  zsP=(g-id)*zsS;zsH=vec3(zsHash2(id+o*3.),zsHash(id.yx+o));
 }
 // Every leaf hangs a little differently and every sheet is slightly hollow.
 vec2 zsSash=ZS(${FLAG.INTERIOR})?vec2(zsS.y>1.9?zsS.x:zsS.x/max(1.,floor(zsS.x/.72+.5)),zsS.y):vec2(.82,1.5);
 vec2 zsLeaf=floor(zsP/zsSash),zsLean=(zsHash2(zsLeaf+zsH.xy*61.)-.5)*.013+(fract(zsP/zsSash)-.5)*.008;
 vec4 zsD=texture(zsNoise,vec3(zsQ*.2266,0.));
 vec3 zsLN=normalize(zsNg+zsT*zsLean.x+zsB*zsLean.y);
 float zsC=abs(dot(zsLN,zsRay));zsR=zsPaneR(zsC);
 // Film of dust, thicker at the bottom and in the corners.
 float zsEdge=min(min(zsP.x,zsS.x-zsP.x),min(zsP.y,zsS.y-zsP.y)),zsDust=zsT2.z*(.012+.05*exp(-max(zsEdge,0.)*9.)*zsD.r+.03*zsStep(.6,.95,zsD.g));
 float zsThrough=(1.-zsR)*.86;
 // The tint of a row gives the hue of the glass and how much light it takes.
 float zsMost=max(zsT0.r,max(zsT0.g,zsT0.b)),zsClear=mix(.4,1.,zsStep(.004,.02,zsMost)),zsFrost=zsStep(.12,.4,zsT1.y);
 vec3 zsHue=mix(vec3(1.),zsT0.rgb/max(zsMost,.001),.55);
 zsAlpha=1.;
 if(ZS(${FLAG.INTERIOR})){
  vec3 d=vec3(dot(zsRay,zsT),dot(zsRay,zsB),max(-dot(zsRay,zsNg),.02));
  // Light bends towards the normal inside the sheet, too little to matter here.
  int use=int(zsT3.x+.5);bool ground=zsRise<3.4;
  if(use==0)use=ground&&zsS.x>1.9?4:1;
  int first=int(zsUse[use].x+.5),count=max(int(zsUse[use].y+.5),1),n=first+int(zsH.x*float(count))%count;
  if(zsT3.y>.5)n=int(zsT3.y-.5);
  vec3 size=zsRoom[n].xyz;zsFront=size.x;
  // A wide shop front looks into one deep room that repeats behind it.
  float fit=max(1.,min(zsS.x/size.x,1.6));size.xy*=vec2(fit,max(1.,zsS.y/size.y));
  float sill=max(0.,(size.y-zsS.y)*(zsS.y>1.95?.04:.66));
  vec3 p=vec3(zsP.x+max(0.,size.x-zsS.x)*(.2+.6*zsH.y),zsP.y+sill,0.);
  if(zsH.z>.5){p.x=zsS.x+(size.x-zsS.x)-p.x;d.x=-d.x;}
  p.x=mod(p.x,size.x);p=clamp(p,vec3(.001),size-.001);
  d.xy+=step(abs(d.xy),vec2(1e-4))*1e-4;
  zsView=zsInterior(p,d,size,float(n),max(zsPixel,zsFrost*.25),zsDist);
  // Curtains and blinds hang 8 cm behind the glass.
  vec2 v=zsP+d.xy*vec2(zsH.z>.5?-1.:1.,1.)/d.z*.08;float a=v.x/zsS.x,fade=1.-zsStep(.012,.05,zsPixel),kind=zsH.y;
  float fold=.5+.5*sin(v.x*54.+sin(v.y*2.1+kind*9.)*1.1+sin(v.x*11.)*2.);fold=mix(.5,fold,fade);
  if(use==1){
   vec3 cloth=mix(vec3(.62,.58,.5),mix(vec3(.45,.2,.13),vec3(.33,.36,.3),step(.5,zsH.x)),step(.55,zsH.z));
   if(kind<.6)zsVeil=vec4(vec3(.74,.73,.69)*(.7+.3*fold),(.5+.32*fold)*step(.02,v.y));
   float open=kind<.42?.0:kind<.86?.24:.0,edge=zsStep(open+.012,open-.012,min(a,1.-a)+.012*sin(v.y*3.));
   if(open>0.){vec4 w=vec4(cloth*(.45+.55*fold),edge);zsVeil=mix(zsVeil,vec4(w.rgb,1.),w.a);}
   // Roller shutter outside the glass, drawn part of the way down.
   float down=zsH.x>.78?(zsH.x-.78)*3.6:0.;
   if((zsS.y-v.y)/zsS.y<down){float slat=.8+.2*sin(v.y*125.)*fade;zsVeil=vec4(vec3(.56,.54,.49)*slat,1.);}
  }else if(use==3&&kind<.62){
   float down=.25+kind,slat=mix(.62,zsStep(.1,.35,abs(fract(v.y*28.)-.5)),fade);
   if((zsS.y-v.y)/zsS.y<down)zsVeil=vec4(vec3(.68,.69,.68)*(.75+.25*slat),mix(.45,.96,slat));
  }
  // Shops have their lamps on by day as well, that is why one can see into them from the shade.
  if(use==4)zsShop=.4;
  // Homes go to bed, stairs burn on, offices are mostly empty, shops keep a night light.
  float share=use==1?.46*zsLamp:use==2?.30+.40*zsLamp:use==3?.06+.18*zsLamp:.85,dim=fract(zsH.x*31.7+zsH.z*11.3);
  zsLit=step(1.-share,fract(zsH.x*7.13+zsH.y*3.77+zsH.z))*zsNight*(use==1?mix(.12,1.25,dim*dim):use==4?mix(.16,1.15,zsLamp)*(.6+.8*dim):.45+.6*dim);
 }else zsAlpha=1.-zsThrough*zsClear*(1.-.9*zsFrost);
 // White here, so all light arrives as irradiance and is dealt out at the end.
 diffuseColor=vec4(1.);
`
export const glassBody=`
 float roughnessFactor=clamp(zsT1.y+zsDust*1.6+(zsD.a-.5)*.05*zsT2.z,.02,.7);
 float metalnessFactor=0.;
`
export const glassNormal=`
 float faceDirection=gl_FrontFacing?1.:-1.;
 vec3 nonPerturbedNormal=normalize(vNormal)*faceDirection;
 vec3 normal=normalize(mat3(viewMatrix)*zsLN);
`
export const glassMaterial=`
 material.specularColor=vec3(zsR);material.specularF90=zsR;
`
// After <lights_fragment_maps>. The environment knows only sky and horizon. In a
// street the houses across stand in front of it, so rays that leave low meet a
// plain row of houses 16 m away, as high as the baked openness suggests.
export const glassMirror=`
 {
  vec3 r=reflect(zsRay,zsLN);float out_=max(dot(r,zsNg),.03),t=16./out_;
  float s=zsQ.x+dot(r,zsT)*t,y=(zsRise<29.?zsRise:6.)+r.y*t,id=floor(s/11.3);
  float k=zsHash(vec2(id,floor(dot(zsWorld.xz,zsNg.xz)*.0971+.317))),roof=(1.-zsStep(.6,.97,zsOpen))*(5.+7.*k)*step(.12,k);
  float wall=zsStep(.35,-.35,y-roof)*step(-1.,y)*zsStep(.0,.12,out_);
  vec2 bay=vec2(fract(s/2.9)-.5,fract(y/2.9)-.55);
  float hole=zsStep(.05,-.05,abs(bay.x)-.24)*zsStep(.05,-.05,abs(bay.y)-.24)*(1.-zsStep(6.,16.,zsPixel*t));
  vec3 face=mix(vec3(.52,.47,.38),vec3(.4,.36,.32),fract(k*5.))*mix(1.,.2,hole);
  radiance=mix(radiance,face*(irradiance+iblIrradiance)*RECIPROCAL_PI*.75,wall*.92);
  if(r.y<0.)radiance=mix(radiance,vec3(.2,.19,.175)*(irradiance+iblIrradiance)*RECIPROCAL_PI,zsStep(0.,-.05,r.y+.02)*(1.-wall));
 }
`
export const glassLight=`
 {
  vec3 sunny=reflectedLight.directDiffuse,soft=reflectedLight.indirectDiffuse*mix(.3,1.,zsOpen);
  vec3 around=reflectedLight.indirectDiffuse;
  vec3 fallen=soft+sunny*.3,lamp=fract(zsH.y*9.1)<.55?mix(vec3(1.,.55,.22),vec3(1.,.68,.38),fract(zsH.y*47.)):fract(zsH.y*9.1)<.86?vec3(1.,.84,.64):vec3(.90,.96,1.);
  float glow=zsLit;
  // By day a room is lit by what comes through this window, at night by its lamps.
  vec3 room=zsView*(fallen*zsDay+around*zsShop+lamp*glow);
  vec3 veil=zsVeil.rgb*((sunny+soft)*zsThrough+lamp*glow*.3);
  vec3 behind=mix(room,veil,zsVeil.a)*zsHue*zsClear;
  reflectedLight.directDiffuse=vec3(0.);
  reflectedLight.indirectDiffuse=behind*zsThrough*zsAlpha+vec3(.55,.52,.47)*zsDust*(sunny+soft);
  if(!ZS(${FLAG.INTERIOR}))reflectedLight.indirectDiffuse=vec3(.55,.52,.47)*zsDust*(sunny+soft)+zsHue*zsFrost*.45*zsThrough*(soft+sunny*.5);
  reflectedLight.indirectSpecular*=mix(.45,1.,zsStep(0.,.5,zsOpen));
  diffuseColor.a=clamp(zsAlpha+zsDust*.5,0.,1.);
 }
`
