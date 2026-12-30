import {completeFinish} from './radiance.js'
import {footprintTexture} from './district-sdf.js'
import {retired as omittedHouse} from './sebilj-site.js'
import {districtProbes,districtGLSL} from './district-probes.js'
import {bareLeaves,bareCards,bareShade} from './weather-trees.js'
import {zvYear,yearPars} from './sky-year.js'
import {treeAtlas} from './tree-cards.js'
import {lampGLSL,lampVertexGLSL} from './lamp-town.js'
import {reliefAt} from './relief.js'
// Street-space diffuse probes. Sky visibility and two diffuse hits are baked
// against Blender triangles, shop fronts and railings by bake.cpp.
// Baked indirect light. Offline C++ ray-traced baked global illumination from
// bake.cpp, not real-time or hardware ray tracing. Two tiers:
//  - fine central volume (sky visibility and a fixed-sun bounce)
//  - city tier: tiled ambient-cube sky visibility plus a sun-bounce basis for
//    8 sun directions. Stored values are visibility and geometry-reflected sun
//    factors, so the shader multiplies by the live sun colour and follows the
//    time-of-day slider. Outside baked tiles the result is neutral.
const FINE=768*384*6*4
function undelta(u8,rowBytes){
 for(let r=0;r<u8.length;r+=rowBytes)for(let i=r+4;i<r+rowBytes;i++)u8[i]=(u8[i]+u8[i-4])&255
}
// Stands alone, because its text also runs in a worker: 2 s of the main thread at every start.
function unpackLight(raw,FINE){
 const undelta=(u8,rowBytes)=>{for(let r=0;r<u8.length;r+=rowBytes)for(let i=r+4;i<r+rowBytes;i++)u8[i]=(u8[i]+u8[i-4])&255}
 if(raw.byteLength<FINE+4096)return null
 const base=raw.byteOffset+FINE
 const dv=new DataView(raw.buffer,base,raw.byteLength-FINE)
 if(dv.getInt32(0,true)!==0x31545a52)return null
 const g=i=>dv.getInt32(i*4,true),f=i=>dv.getFloat32(i*4,true)
 const TILE=g(1),N1=g(2),N2=g(3),LV=g(4),K=g(5),OX=g(6),OZ=g(7),TW=g(8),TH=g(9),n=g(10),SX=g(11),SY=g(12)
 const heights=Array.from({length:LV},(_,i)=>f(16+i))
 const bins=Array.from({length:K},(_,k)=>[f(24+k*3),f(25+k*3),f(26+k*3)])
 let o=base+256
 const mask=new Uint8Array(raw.buffer,o,TW*TH);o+=TW*TH
 const rank=new Int32Array(TW*TH).fill(-1);let r=0
 for(let i=0;i<TW*TH;i++)if(mask[i])rank[i]=r++
 if(r!==n)return null
 const take=(cells,layers)=>{
  const len=n*layers*cells*cells*4,at=o-raw.byteOffset,s=o%4?raw.slice(at,at+len):raw.subarray(at,at+len);o+=len
  undelta(s,cells*4);return new Uint32Array(s.buffer,s.byteOffset,len/4)
 }
 // Atlas of tiles with a one-texel border copied from neighbouring tiles.
 const atlas=(src,cells,layers,into,from=0)=>{
  const P=cells+2,W=SX*P,H=SY*P,size=W*H*layers,out=into?into.subarray(from,from+size):new Uint32Array(size)
  for(let ty=0;ty<TH;ty++)for(let tx=0;tx<TW;tx++){
   const k=rank[ty*TW+tx];if(k<0)continue
   const ax=(k%SX)*P,ay=Math.floor(k/SX)*P
   for(let l=0;l<layers;l++)for(let pr=-1;pr<=cells;pr++)for(let pc=-1;pc<=cells;pc++){
    let nx=tx,ny=ty,sr=pr,sc=pc,kk=k
    if(pr<0){ny--;sr=cells-1}else if(pr>=cells){ny++;sr=0}
    if(pc<0){nx--;sc=cells-1}else if(pc>=cells){nx++;sc=0}
    if(nx!==tx||ny!==ty){
     kk=nx>=0&&ny>=0&&nx<TW&&ny<TH?rank[ny*TW+nx]:-1
     if(kk<0){kk=k;sr=Math.min(cells-1,Math.max(0,pr));sc=Math.min(cells-1,Math.max(0,pc))}
    }
    out[(l*H+ay+pr+1)*W+ax+pc+1]=src[((kk*layers+l)*cells+sr)*cells+sc]
   }
  }
  return {data:out,W,H}
 }
 const area=SX*(N1+2)*SY*(N1+2)*LV,AB=new Uint32Array(area*2)
 const A=atlas(take(N1,LV),N1,LV,AB);atlas(take(N1,LV),N1,LV,AB,area);const C=atlas(take(N2,LV*K),N2,LV*K)
 // Tile slots live in an extra layer of the fine volume texture (saves a sampler unit).
 const idx=new Uint8Array(768*384*4)
 for(let i=0;i<TW*TH;i++)if(rank[i]>=0){const x=i%TW,y=Math.floor(i/TW);idx[(y*768+x)*4]=rank[i]%SX+1;idx[(y*768+x)*4+1]=Math.floor(rank[i]/SX)+1}
 const fine7=new Uint8Array(FINE+768*384*4);fine7.set(raw.subarray(0,FINE));fine7.set(idx,FINE)
 return {a:new Uint8Array(AB.buffer),c:new Uint8Array(C.data.buffer),fine7,heights,bins,P:[TILE,N1,N2,LV,K,OX,OZ,TW,TH,A.W,A.H,C.W,C.H]}
}
// The worker's half: mesh-pack.js runs this text behind its own unpacking, so that the 90 MB
// are made and rearranged in one place. Handing them over twice cost 5 s at every start.
export const lightAside='(b,u='+unpackLight+')=>{const r=u(new Uint8Array(b),'+FINE+');return r?[r,[r.a.buffer,r.c.buffer,r.fine7.buffer]]:[b,[b]]}'
function cityTextures(T,d){
 const tex=(data,W,H,layers)=>{
  const t=new T.Data3DTexture(data,W,H,layers)
  t.format=T.RGBAFormat;t.type=T.UnsignedByteType
  t.magFilter=t.minFilter=T.LinearFilter;t.wrapS=t.wrapT=t.wrapR=T.ClampToEdgeWrapping;t.unpackAlignment=1;t.needsUpdate=true
  return t
 }
 const [,,,LV,K,,,,,AW,AH,CW,CH]=d.P
 return {a:tex(d.a,AW,AH,LV*2),c:tex(d.c,CW,CH,LV*K),heights:d.heights,bins:d.bins.map(b=>new T.Vector3(...b)),P:d.P}
}
const glassGLSL=`
 // Window glass by day: a dark room behind it and the scene in front of it.
 // Half the reflections of a pane show ground and houses, half the sky.
 vec3 paneMirror(vec3 view,vec3 n){
   #if NUM_HEMI_LIGHTS > 0
   float facing=clamp(abs(dot(view,n)),0.,1.);
   float up=reflect(view,n).y;
   vec3 seen=mix(hemisphereLights[0].groundColor,hemisphereLights[0].skyColor,smoothstep(-.04,.22,up))*.3183;
   return seen*(.075+.925*pow(1.-facing,5.));
   #else
   return vec3(0.);
   #endif
 }
`
// What the weather leaves on a surface depends on its use: lanes are cleared and
// wet with grey slush along the kerb, walks are trodden, lawns lie deep. The names
// are those of mats, of pbr.js and of the modules' own materials.
const LIE=[[4,/water|river(?!_stone)|skin|hair|human|person|player|avatar|walker|eye(?!s)|glow|lamp_|screen/],[5,/^leaf|treecard/],[6,/^car|^fleet|glass_car|vehicle|^m4/],[2,/^road|asphalt|tarmac|stripe|marking|zebra|^lane/],
 [1,/paver|paved|paving|pbr_slab|plaza|^square|^path|granite|cobble|porcelain|bulevar/],[3,/grass|lawn|^park$|pitch|^field|meadow|soil|earth|forest|mud/]]
export function lieOf(key,m){
 const told=m.userData?.weather
 if(told)return told.value!==undefined?told:(m.userData.weather={value:+told})
 // Basins without a name are known by the refraction of water.
 let kind=m.ior>1.32&&m.ior<1.34?4:0
 if(!kind)for(const name of [key,m.name,m.userData?.cityFinish]){
  const n=String(name||'').toLowerCase().replace(/^pbr_/,'');if(!n||n==='scene')continue
  const hit=LIE.find(([,re])=>re.test(n));if(hit){kind=hit[0];break}
 }
 return m.userData.weather={value:kind}
}
// Runs on the finished colour, roughness and normal of a material, right before the
// lights. Sunny days leave at the first test.
// Lawns and fallen leaves of the year (sky-year.js), before the weather lies on them.
const yearCoat=soaks=>`
 #if defined(OPAQUE)||!defined(ZS_DECAL)
 if(zvYear.x+zvYear.w+zvYear.z>.01){
  float zvOn=${soaks==='town'?'ZS(32)?(ZS(16384)?3.:ZS(4|256|8)?1.:2.):0.':'zvLie'};
  if(zvOn>.5&&zvOn<3.5){
   vec2 q=streetPoint.xz;
   if(zvOn>2.5){
    float zvLum=dot(diffuseColor.rgb,vec3(.3,.6,.1)),old=clamp(zvYear.w*(.62+.55*patchNoise(q*.11)+.25*(patchNoise(q*.9)-.5)),0.,1.);
    diffuseColor.rgb=mix(diffuseColor.rgb,zvLum*vec3(1.42,1.06,.50),.72*old)*(1.+vec3(.02,.12,-.08)*zvYear.z);
   }
   // Fallen leaves gather in drifts: single ovals near by, their mean colour further off.
   float down=zvYear.x*smoothstep(.12,.5,zvYear.x)*(1.-.75*zvYear.w*zvYear.y)*(1.-zvWeather.z);
   if(down>.02&&inverseTransformDirection(nonPerturbedNormal,viewMatrix).y>.8){
    float drift=smoothstep(.46,.80,patchNoise(q*.19+4.)*.6+patchNoise(q*.83)*.4)*(zvOn>2.5?.62:zvOn<1.5?.34:.12)*down;
    float away=smoothstep(9.,26.,length(vViewPosition));
    if(drift>.01){
     float leafy=0.;vec3 hue=vec3(.22,.135,.052);
     if(away<1.)for(int k=0;k<2;k++){
      vec2 g=q*(k==0?11.:8.3)+float(k)*5.3,c=floor(g);float a=grain3(c+3.)*6.2832,cs=cos(a),sn=sin(a);
      vec2 o=fract(g)-.5-.3*(vec2(grain3(c+7.),grain3(c+11.))-.5);o=mat2(cs,-sn,sn,cs)*o;
      float one=(1.-smoothstep(.24,.29,length(o*vec2(1.,1.75+.5*abs(o.x)))))*step(1.-drift*1.25,grain3(c+17.));
      if(one>leafy){leafy=one;float t=grain3(c+23.);hue=(t<.4?vec3(.30,.19,.05):t<.75?vec3(.24,.105,.035):vec3(.15,.092,.05))*(.75+.5*grain3(c+29.));}
     }
     leafy=mix(leafy,drift*.42,away);
     diffuseColor.rgb=mix(diffuseColor.rgb,mix(hue,vec3(.22,.135,.052),away),leafy);
    }
   }
  }
 }
 #endif
`
const weatherCoat=(physical,soaks)=>yearCoat(soaks)+`
 #if defined(OPAQUE)||!defined(ZS_DECAL)
 if(zvWeather.z+zvWeather.w>.002&&zvLie!=4.){
  vec3 zvPlain=inverseTransformDirection(nonPerturbedNormal,viewMatrix);
  float zvLeafy=zvLie==5.?1.:0.;
  float lie=zvLie;
  zvSheet=(lie>.5&&lie<2.5?1.:0.)*smoothstep(.97,.995,zvPlain.y);
  ${soaks==='town'?`zvFilm=zsFilm;zvPool=zsPool;if(ZS(32))lie=ZS(16384)?3.:ZS(4|256|8)?1.:2.;zvSheet=(ZS(32)&&!ZS(16384)?1.:0.)*smoothstep(.97,.995,zvPlain.y);`:soaks?'':`
  if(zvLeafy<.5){
   vec2 soak=zvSoak(streetPoint,zvPlain.y,smoothstep(.985,.9985,zvPlain.y),zvLie);
   zvFilm=soak.x;zvPool=soak.y;
   ${physical?`
   float porous=smoothstep(.3,.8,roughnessFactor)*(1.-metalnessFactor);
   diffuseColor.rgb*=1.-zvFilm*mix(.06,.50,porous);
   roughnessFactor=mix(roughnessFactor,mix(.34,.42,porous),zvFilm*.8*smoothstep(-.2,.6,zvPlain.y));
   roughnessFactor=mix(roughnessFactor,.09,zvPool);`:'diffuseColor.rgb*=1.-.38*zvFilm;'}
   if(zvPool>.01)normal=normalize(mix(normal,nonPerturbedNormal,zvPool*.95));
  }else if(zvWeather.w>.01)diffuseColor.rgb*=1.-.22*zvWeather.w;`}
  if(zvPool>.02&&zvWeather.x>.01)normal=normalize(normal+mat3(viewMatrix)*vec3(1.,0.,1.)*zvRings(streetPoint.xz).xzy*.5*zvPool*zvWeather.x*(1.-smoothstep(7.,22.,length(vViewPosition))));
  if(zvWeather.z>.002){
   vec2 q=streetPoint.xz;
   float mid=patchNoise(q*2.7),fine=patchNoise(q*11.),n=.5*patchNoise(q*.61)+.3*mid+.2*fine;
   vec3 zvBent=inverseTransformDirection(normal,viewMatrix);
   float up=mix(zvPlain.y,zvBent.y,mix(.3,1.,zvLeafy));
   float cover=smoothstep(.36,.72,up+(n-.5)*.36)*smoothstep(0.,1.,zvWeather.z*1.7-.7*n);
   vec2 aloft=vec2(1.,0.);
   if(cover>.003)aloft=zvAloft(streetPoint);
   cover*=aloft.x;
   vec3 white=vec3(.872,.874,.878)*(.93+.10*fine);
   if(lie==2.){
    // Ploughed. What is left lies along the kerb and in thin lines between the wheels.
    float bank=smoothstep(.012,.055,aloft.y+(mid-.5)*.03);
    vec2 along=mat2(.93324,.35925,-.35925,.93324)*q;
    float trace=smoothstep(.62,.80,patchNoise(along*vec2(2.1,.055)+vec2(.6*n,0.))*.66+.34*mid)*mix(.12,.30,fine);
    cover*=max(bank*(.55+.45*n),trace);
    white=mix(vec3(.30,.30,.305),white,.25+.5*bank*fine);
   }else if(lie==1.){
    // Salted and trodden: clean lanes of steps, grey rests, snow at the edges.
    float rest=patchNoise(q*.23)*.55+patchNoise(q*.71+5.)*.3+.15*mid+clamp(aloft.y*3.,-.1,.25);
    float deep=smoothstep(.50,.66,rest);
    cover*=max(deep,.12*smoothstep(.45,.8,mid));
    white=mix(vec3(.42,.425,.44),white,.25+.75*deep);
   }else if(zvLie>5.5)cover*=.8*smoothstep(.34,.62,n);
   else if(zvLeafy>.5){
    // Leaves of the old year keep little green under the snow.
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.3,.6,.1)))*vec3(1.06,.95,.74),.42*zvWeather.z*(1.-zvBare));
    cover*=mix(.86,.34,zvBare);
   }
   zvSnow=clamp(cover,0.,1.);
   diffuseColor.rgb=mix(diffuseColor.rgb,white,zvSnow);
   #ifndef OPAQUE
    // Snow on a transparent print must preserve its cutout and edge coverage.
    diffuseColor.a=mix(diffuseColor.a,1.,zvSnow*smoothstep(.78,1.,diffuseColor.a));
   #endif
   ${physical?'roughnessFactor=mix(roughnessFactor,.88,zvSnow);metalnessFactor*=1.-zvSnow;':''}
   if(zvLeafy<.5){
    // Snow rounds what lies below and has soft waves of its own.
    vec2 wave=vec2(patchNoise(q*1.7+3.),patchNoise(q.yx*1.7+9.))-.5;
    normal=normalize(mix(normal,normalize(nonPerturbedNormal+mat3(viewMatrix)*vec3(wave.x,0.,wave.y)*.22),zvSnow*.85));
   }
   zvPool*=1.-zvSnow;zvFilm*=1.-zvSnow;
  }
 }
 #endif
`
// Cards of far trees keep their own shading, take the snow and, at their corners, the
// light of the street lamps beside them.
function snowOnly(m,weather,clock,night,lamps){
 const names=treeAtlas()?.names||[]
 const old=m.onBeforeCompile,prior=m.customProgramCacheKey()
 m.userData.snowed=true
 m.customProgramCacheKey=()=>prior+'snow4'
 m.onBeforeCompile=function(s,r){
  old.call(this,s,r);s.uniforms.zvWeather=weather;s.uniforms.zvClock=clock;s.uniforms.lampGrid=lamps;s.uniforms.nightAmount=night
  s.vertexShader=lampVertexGLSL+'\n'+s.vertexShader.replace('#include <project_vertex>','vLampLit=zvLampsAt(transformed);\n#include <project_vertex>')
  s.fragmentShader='varying vec3 vLampLit;\n'+s.fragmentShader.replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n reflectedLight.directDiffuse+=vLampLit*diffuseColor.rgb*.13;')
  if(!bareCards(s,names))s.fragmentShader='uniform vec4 zvWeather;uniform float zvClock;varying vec3 vBare;\n'+s.fragmentShader,s.vertexShader='varying vec3 vBare;\n'+s.vertexShader
  s.fragmentShader=s.fragmentShader.replace('#include <lights_lambert_fragment>',`
   if(zvWeather.z>.002){
    float up=inverseTransformDirection(normal,viewMatrix).y;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.3,.6,.1)))*vec3(1.06,.95,.74),.42*zvWeather.z);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.872,.874,.878),mix(.8,.26,vBare.z)*zvWeather.z*smoothstep(.12,.72,up));
   }
   #include <lights_lambert_fragment>`)
 }
 m.needsUpdate=true
}
// The light comes in two parts. The first needs the height field only, so that the streamed
// town can be seen long before the classic one is built (engine/first-view.js). dress() gives
// the light to all materials of the finished scene. With mats both happen at once.
export function daylight({T,scene,D,mats,pbr,skipDistrict},data,shared={}){
 let contact=null
 const ready=data?.fine7?data:null,raw=ready?null:data instanceof Uint8Array?data:new Uint8Array(data)
 if(raw&&raw.byteLength<FINE)throw Error('Incomplete lighting volume')
 let rt=null,fine7=ready?.fine7
 try{const d=ready||unpackLight(raw,FINE);if(d){rt=cityTextures(T,d);fine7=d.fine7}}catch(e){console.error('[raytrace] city tier',e)}
 if(!fine7){fine7=new Uint8Array(FINE+768*384*4);fine7.set(raw.subarray(0,FINE))}
 const local=!rt&&!skipDistrict&&districtProbes(T,raw,FINE,fine7.subarray(FINE),undelta)
 const field=new T.Data3DTexture(fine7,768,384,7)
 field.magFilter=field.minFilter=T.LinearFilter;field.needsUpdate=true
 // Elevation divided by 21.25 in half float (keeps the old `.r*21.25` contract for other shaders): the old 8-bit grid clipped at 21 m and the town spans -6 to 118 m.
 const terrain=new T.DataTexture(Uint16Array.from(D.grid.flat(),(v,k)=>T.DataUtils.toHalfFloat((v+reliefAt(k))/21.25)),421,421,T.RedFormat,T.HalfFloatType)
 terrain.magFilter=terrain.minFilter=T.LinearFilter;terrain.needsUpdate=true
 const heads={value:Array.from({length:8},()=>new T.Vector4())}
 const boost={value:1},wet=shared.wet||{value:0},night=shared.night||{value:0},pool=shared.pool||{value:null},lamps={value:null}
 // How many lamps a pixel may ask and where the moving ones are (night.js writes these).
 const lampSet={value:new T.Vector4(24,1,0,.11)},lampLive={value:new T.Vector4()},flash={value:new T.Vector4(0,1,0,0)}
 // Weather in every lit material (weather.js writes these). land holds the terrain
 // in its red channel. weather-shelter.js swaps in a copy with the height of roofs
 // around the viewer in green, so the shelter costs no further sampler.
 const weather={value:new T.Vector4()},shelter={value:new T.Vector4()},land={value:terrain},clock=scene.userData?.surfaceTime||{value:0}
 const rtU=local?local.uniforms:rt?{rtA:{value:rt.a},rtC:{value:rt.c},rtPick:{value:new T.Vector3(0,1,1)}}:null
 const P=rt?rt.P:null
 const defs=rt?`
 #define RT_TILE ${P[0]}.
 #define RT_OX ${P[5]}.
 #define RT_OZ ${P[6]}.
 #define RT_TW ${P[7]}
 #define RT_TH ${P[8]}
 #define RT_W1 ${P[9]}.
 #define RT_H1 ${P[10]}.
 #define RT_W2 ${P[11]}.
 #define RT_H2 ${P[12]}.
 #define RT_ON
 #define RT_LV ${P[3]}.
 #define RT_LK ${P[3]*P[4]}.
 #define RT_K ${P[4]}.
 #define RT_L0 ${rt.heights[0].toFixed(3)}
 #define RT_L1 ${rt.heights[1].toFixed(3)}
 #define RT_L2 ${rt.heights[2].toFixed(3)}
 `:''
 // ZV_SKYVIS tells other parts of the shader that skyVis holds the baked share
 // of the sky after the light loop.
 const common=defs+`
 #define ZV_SKYVIS
 varying vec3 streetPoint;
 uniform highp sampler3D daylightGrid;
 uniform sampler2D landGrid;
${lampGLSL}
 uniform float bounceGain,wetGround;uniform vec4 zvFlash;
 #define ZV_WEATHER
 uniform vec4 zvWeather;    // rain, fog, snow, wet
${yearPars}
 uniform vec4 zvShelter;    // corner x and z, 1/size, height of the map's zero
 uniform float zvLie,zvClock;// 0 anything, 1 walk, 2 lane, 3 lawn, 4 no weather, 5 leaves, 6 car
 // zvSheet: 1 on open level streets and walks, where a film of water mirrors.
 float zvFilm=0.,zvPool=0.,zvSnow=0.,zvBare=0.,zvSheet=0.;
 float groundY(vec2 xz){return texture2D(landGrid,(xz*.05+210.5)/421.).r*21.25;}
 // Height above the ground, looked up once per pixel in main.
 float zvAbove=0.;
 float rtFineW=0.;
 float grain3(vec2 p){
   vec3 a=fract(p.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);
 }
 float patchNoise(vec2 p){
   vec2 i=floor(p), f=fract(p);f=f*f*(3.-2.*f);
   return mix(mix(grain3(i),grain3(i+vec2(1,0)),f.x),mix(grain3(i+vec2(0,1)),grain3(i+1.),f.x),f.y);
 }
 // x: share of open sky straight above a point, y: metres that the ground here lies
 // below its surroundings. Outside of the map everything is open and level.
 vec2 zvAloft(vec3 p){
   if(zvShelter.z<=0.)return vec2(1.,0.);
   // Wind carries drops and flakes in under an edge, and the 40 cm steps of the picture
   // must not show.
   p.xz+=(vec2(patchNoise(p.xz*2.3),patchNoise(p.zx*2.3+7.))-.5)*.72+(vec2(patchNoise(p.xz*8.1),patchNoise(p.zx*8.1+3.))-.5)*.5;
   vec2 g=(p.xz-zvShelter.xy)*zvShelter.z,e=min(g,1.-g);
   float in_=smoothstep(.004,.03,min(e.x,e.y));
   if(in_<=0.)return vec2(1.,0.);
   vec2 m=texture2D(landGrid,g).gb;
   return vec2(1.-in_*smoothstep(.40,.82,m.x*8.+zvShelter.w-p.y),in_*m.y);
 }
 // Film of water and puddles on a surface that looks up. Water darkens hollows and
 // seams first and leaves them last, so a street dries in patches.
 vec2 zvSoak(vec3 p,float up,float flat_,float lie){
   float track=lie>.5&&lie<2.5?1.:0.;
   float w=max(zvWeather.w,.62*zvWeather.z*track);
   if(w<=.001)return vec2(0.);
   vec2 a=zvAloft(p),q=p.xz;
   w*=a.x;
   if(w<=.001)return vec2(0.);
   float broad=patchNoise(q*.137),fine=patchNoise(q*1.39),near=patchNoise(q*.57+8.);
   vec2 drainage=mat2(.93324,.35925,-.35925,.93324)*q;
   float channels=patchNoise(drainage*vec2(.79,.22)+vec2(near,fine*.23));
   float basins=broad*.21+near*.29+fine*.12+.33*channels+.05*patchNoise(q*6.3)+clamp(a.y*3.2,-.16,.19);
   float level=mix(.765,.672,w),feather=.012+.55*min(.18,fwidth(basins));
   float pool=flat_*smoothstep(level-feather,level+feather,basins)*smoothstep(.1,.7,w)*(lie>1.5&&lie<2.5?1.:lie>.5&&lie<1.5?.62:lie<.5?.35:0.)*(1.-.8*zvWeather.z);
   float film=smoothstep(0.,1.,w*1.75-.75*(1.-smoothstep(.25,.75,basins)))*mix(.22,1.,smoothstep(.2,.75,up));
   return vec2(max(film,pool),pool);
 }
 // Rings of drops in standing water: slope in xz, height in z.
 vec3 zvRings(vec2 q){
   vec3 sum=vec3(0.);
   for(int k=0;k<2;k++){
    vec2 g=q*(k==0?4.6:7.3)+float(k)*3.7,i=floor(g);
    vec2 at=vec2(grain3(i+3.),grain3(i.yx+17.))*.5+.25;
    float t=fract(mod(zvClock,997.)*(k==0?1.1:1.6)+grain3(i+41.)),r=t*.42;
    vec2 v=fract(g)-at;float l=length(v);
    float wave=sin((l-r)*58.)*exp(-pow((l-r)*13.,2.))*(1.-t)*(1.-t);
    sum+=vec3(v/max(l,.01)*wave,wave);
   }
   return sum;
 }
 // Colour of the light in one room. Bulbs differ, one in seven is a screen.
 vec3 roomLight(float a,float b){
   vec3 warm=mix(vec3(1.,.56,.24),vec3(1.,.8,.56),b);
   return mix(warm,vec3(.46,.66,1.)*.55,step(.86,a))*(.16+.84*b*b);
 }
 vec4 streetLight(vec3 p){
   vec2 grid=(p.xz+vec2(248.,395.))/vec2(480.,240.);
   vec2 edge=min(grid,1.-grid);
   float inside=smoothstep(.0,.04,min(edge.x,edge.y));
   float h=zvAbove;
   float level=h<1.68?(h-.43)/1.25:h<4.25?1.+(h-1.68)/2.57:h<8.5?2.+(h-4.25)/4.25:h<15.?3.+(h-8.5)/6.5:4.+(h-15.)*.1;
   vec4 sampleLight=texture(daylightGrid,vec3(grid,(clamp(level,0.,5.)+.5)/7.));
   rtFineW=inside*(1.-smoothstep(24.,34.,h));
   return mix(vec4(0.,0.,0.,1.),sampleLight,rtFineW);
 }
 ${local?districtGLSL:''}
 #ifdef RT_ON
 uniform highp sampler3D rtA;
 uniform highp sampler3D rtC;
 float rtLevel(float h){return h<RT_L0?0.:h<RT_L1?(h-RT_L0)/(RT_L1-RT_L0):h<RT_L2?1.+(h-RT_L1)/(RT_L2-RT_L1):2.;}
 // Ambient-cube visibility in direction n.
 float rtAC(vec4 a,vec4 b,vec3 n){
   vec3 s=n*n;
   return s.x*(n.x>0.?a.x:a.y)+s.z*(n.z>0.?a.z:a.w)+s.y*(n.y>0.?b.x:b.y);
 }
 // x: sky visibility along n, y: along r (specular), z: weight of the baked tile (0 outside)
 vec3 rtSky(vec3 p,vec3 n,vec3 r,out vec3 tint){
   tint=vec3(1.);
   vec2 tc=(p.xz-vec2(RT_OX,RT_OZ))/RT_TILE;
   ivec2 ti=ivec2(floor(tc));
   if(ti.x<0||ti.y<0||ti.x>=RT_TW||ti.y>=RT_TH)return vec3(1.,1.,0.);
   vec2 slot=texelFetch(daylightGrid,ivec3(ti,6),0).rg*255.;
   if(slot.x<.5)return vec3(1.,1.,0.);
   slot-=1.;
   vec2 f=fract(tc);
   float h=zvAbove;
   float lv=rtLevel(max(h,0.));float z=(lv+.5)/(2.*RT_LV);
   vec2 t1=(slot*18.+1.+f*16.)/vec2(RT_W1,RT_H1);
   vec4 a=textureLod(rtA,vec3(t1,z),0.),b=textureLod(rtA,vec3(t1,z+.5),0.);
   tint=vec3(b.z*2.,1.,b.w*2.);tint=mix(vec3(1.),tint/dot(tint,vec3(.3,.59,.11)),.55);
   float fade=1.-smoothstep(12.,26.,h);
   // Roofs and high up-facing surfaces see open sky, the street-level cells below them do not.
   float roof=smoothstep(.55,.9,n.y)*smoothstep(3.4,5.6,h);
   float vn=mix(1.,rtAC(a,b,n),fade*(1.-roof));
   float vr=mix(1.,rtAC(a,b,r),fade*(1.-roof));
   return vec3(vn,vr,fade*(1.-roof));
 }
 // Sun bounce irradiance divided by sun irradiance, for the live sun direction.
 // rtPick: the two baked suns nearest to the live one, and the share of the first.
 uniform vec3 rtPick;
 float rtBounce(vec3 p,vec3 n){
   vec2 tc=(p.xz-vec2(RT_OX,RT_OZ))/RT_TILE;
   ivec2 ti=ivec2(floor(tc));
   if(ti.x<0||ti.y<0||ti.x>=RT_TW||ti.y>=RT_TH)return 0.;
   vec2 slot=texelFetch(daylightGrid,ivec3(ti,6),0).rg*255.;
   if(slot.x<.5)return 0.;
   slot-=1.;
   vec2 f=fract(tc);
   float h=zvAbove;
   float lev=rtLevel(max(h,0.));
   vec2 t2=(slot*10.+1.+f*8.)/vec2(RT_W2,RT_H2);
   float e=0.;
   for(int i=0;i<2;i++){
     float w=i==0?rtPick.z:1.-rtPick.z;
     vec4 v=textureLod(rtC,vec3(t2,((i==0?rtPick.x:rtPick.y)*3.+lev+.5)/RT_LK),0.);
     float down=v.x*v.x*1.2,m=v.y*v.y*1.2,bx=(v.z-.5)*1.2,bz=(v.w-.5)*1.2;
     vec3 s=n*n;
     float q=s.x*(m+(n.x>0.?bx:-bx))+s.z*(m+(n.z>0.?bz:-bz))+(n.y<0.?s.y*down:s.y*m*.6);
     e+=w*max(q,0.);
   }
   float roof=smoothstep(.55,.9,n.y)*smoothstep(3.4,5.6,h);
   return e*(1.-smoothstep(12.,26.,h))*(1.-roof);
 }
 #endif`
 function lightMaterial(m,key){
  if(!m||!(m.isMeshStandardMaterial||m.isMeshLambertMaterial||m.isMeshPhongMaterial)||m.userData.bakedStreet)return
  m.userData.bakedStreet=true
  const old=m.onBeforeCompile,prior=m.customProgramCacheKey()
  const ground=key==='road'||key==='paved'||key==='granite'||key==='path'||key==='plaza'||key==='square'
  const stone=['trim','arcadeStone','crownMetal','limestone','charcoal','stone','oxidised','metal','concrete','sand','patina','balcony','wall','masonry'].includes(key)
  const shop=['vitrine','shopGlass','archGlass'].includes(key)
  const home=!!m.map&&['ivory','cream','apricot','white','pink','blue'].includes(key)
  const kind=home?(key==='pink'?'homepink':'home'):ground?(key==='road'?key:'paved'):stone?'stone':shop?'pane':key==='stripe'?'lane':'base'
  const own=lieOf(key,m)
  m.customProgramCacheKey=()=>prior+'daylight17'+kind
  m.onBeforeCompile=(s,r)=>{
   old.call(m,s,r)
   if(ground&&contact){
    s.uniforms.streetSDF={value:contact}
    s.fragmentShader='uniform highp sampler2D streetSDF;\n'+s.fragmentShader
   }
   Object.assign(s.uniforms,rtU||{},{daylightGrid:{value:field},landGrid:land,zvWeather:weather,zvYear,zvShelter:shelter,zvClock:clock,zvLie:own,bounceGain:boost,wetGround:wet,nightAmount:night,lampGrid:lamps,zvLamps:lampSet,zvLive:lampLive,zvFlash:flash})
   // The people used to carry a light of their own (player.js). They stand in the light of the street now.
   s.fragmentShader=s.fragmentShader.replace('if(eveningLight>0.001)','if(false)')
   s.vertexShader='varying vec3 streetPoint;\n'+s.vertexShader.replace('#include <project_vertex>',`
    vec4 localSite=vec4(transformed,1.);
    #ifdef USE_INSTANCING
     localSite=instanceMatrix*localSite;
    #endif
    streetPoint=(modelMatrix*localSite).xyz;
    #include <project_vertex>`)
   s.fragmentShader=common+'\n'+s.fragmentShader
   if(home){
    s.vertexShader='varying vec3 bayNormal;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n bayNormal=normal;')
    s.fragmentShader='varying vec3 bayNormal;\n'+s.fragmentShader
   }
   if(home||shop)s.fragmentShader=s.fragmentShader.replace('#include <lights_pars_begin>','#include <lights_pars_begin>\n'+glassGLSL)
   const wear=home?`
    vec2 tile=fract(vMapUv);
    float left=abs(tile.x-.5);
    vec3 vTo=normalize(streetPoint-cameraPosition);
    vec3 facadeNormal=normalize(bayNormal);
    vec2 side=vec2(facadeNormal.z,-facadeNormal.x);
    float along=dot(side,streetPoint.xz);
    float ortho=dot(facadeNormal.xz,streetPoint.xz);
    float unit=grain3(floor(vMapUv)+floor(ortho+.5));
    float grime=patchNoise(vec2(along*7.,streetPoint.y*.61));
    float patina=patchNoise(vec2(along*.327,streetPoint.y*.522));
    float level=streetPoint.y-groundY(streetPoint.xz);
    diffuseColor.rgb*=mix(.77,1.09,grime*.41+patina*.49+.1*unit);
    diffuseColor.rgb*=mix(vec3(.41,.373,.32),vec3(1.),smoothstep(.12,1.04,level+.22*grime));
    float reach=${key==='pink'?'.27':'.207'};
    if(left<reach&&left>.024&&tile.y>.297&&tile.y<.747&&abs(tile.y-.665)>.009){
     float facing=clamp(abs(dot(vTo,facadeNormal)),.05,1.);
     float angle=dot(vTo.xz,side);
     vec2 room=vec2(tile.x,tile.y)+vec2(angle,vTo.y)*.264/facing;
     float shade=grain3(vec2(unit*183.,7.6));
     float drop=shade<.67?0.:.045+pow((shade-.67)*3.,2.)*.415;
     float pleat=.5+.5*sin((room.x+.006*sin(room.y*7.+unit))*157.);
     // Curtain folds sit behind the panes and shift with eye position.
     if(abs(room.x-.5)>reach*(.65+.6*unit))
      diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.21,.17,.132),vec3(.51,.46,.395),pleat),.44);
     else diffuseColor.rgb*=.38+.51*unit;
     totalEmissiveRadiance+=nightAmount*step(.64,unit)*step(tile.y,.75-drop)*roomLight(shade,fract(unit*57.3))*(.45+.5*pleat);
     if(tile.y>.75-drop){
      float line=.82+.18*cos(tile.y*373.);
      diffuseColor.rgb=mix(vec3(.25,.224,.183),vec3(.63,.612,.55),unit)*line;
     }else{
      diffuseColor.rgb*=.5;
      totalEmissiveRadiance+=paneMirror(vTo,facadeNormal);
     }
    }
   `:ground?`
    vec2 pStreet=streetPoint.xz;
    float broad=patchNoise(pStreet*.137),fine=patchNoise(pStreet*1.39);
    // Water gathers in local dips. Same film coverage drives roughness and reflection.
    // A dry street skips all of it.
    float pools=0.;
    float surfaceWet=0.;
    vec2 bvD=pStreet-vec2(94.635,-437.2);
    vec2 bvST=vec2(dot(bvD,vec2(.35925,.93324)),dot(bvD,vec2(.93324,-.35925)));
    float bvZone=1.-smoothstep(0.,13.,max(abs(bvST.x-40.)-117.,abs(bvST.y)-23.));
    if(zvWeather.w+zvWeather.z>.001){
     float flatness=abs(normalize(cross(dFdx(streetPoint),dFdy(streetPoint))).y);
     vec2 soak=zvSoak(streetPoint,flatness,smoothstep(.974,.999,flatness),zvLie);
     surfaceWet=zvFilm=soak.x;pools=zvPool=soak.y;
    }
    diffuseColor.rgb*=mix(.89,1.065,broad)*mix(.93,1.05,fine)*(1.-.56*surfaceWet);
    if(bvZone>.0){
     vec2 bvPool=abs(bvST-vec2(93.15,-3.12))-vec2(3.25,4.64);
     float frameAO=1.-smoothstep(.03,.84,max(bvPool.x,bvPool.y));
     float terrace=1.-smoothstep(0.,1.45,max(abs(bvST.x-19.55)-33.15,abs(bvST.y+2.5)-6.1));
     
     float soil=patchNoise(pStreet*3.5);
     diffuseColor.rgb*=1.-bvZone*(.31*frameAO+.17*terrace+.09*(1.-soil));
     ${key==='road'?'diffuseColor.rgb*=mix(vec3(1.),vec3(.89,.88,.85)*(.91+.18*soil),bvZone);':''}
    }
    // Extra sky occlusion under the two M-18 decks and rail crossings.
    vec2 w=streetPoint.xz;
    float mask=min(min(abs(dot(w-vec2(326.71,-350.86),vec2(.828,-.56)))+max(0.,length(w-vec2(326.71,-350.86))-10.),
                      abs(dot(w-vec2(-144.9,-829.72),vec2(.524,-.852)))+max(0.,length(w-vec2(-144.9,-829.72))-8.)),
                    min(abs(dot(w-vec2(604.76,1111.1),vec2(.587,-.81)))+max(0.,length(w-vec2(604.76,1111.1))-22.)+2.7,
                        abs(dot(w-vec2(493.44,1005.96),vec2(.781,-.624)))+max(0.,length(w-vec2(493.44,1005.96))-14.)+2.7));
    diffuseColor.rgb*=mix(vec3(.36,.395,.44),vec3(1.),smoothstep(1.,9.,mask));
    ${key==='road'?`
     #ifdef USE_MAP
     vec3 second=texture2D(map,mat2(.395,.204,-.204,.395)*vMapUv).rgb;
     diffuseColor.rgb*=clamp(.83+second*1.35,.83,1.22);
     #else
     diffuseColor.rgb*=mix(.89,1.08,patchNoise(pStreet*19.7));
     #endif
     diffuseColor.rgb*=mix(vec3(.82,.86,.925),vec3(1.075,1.,.92),patchNoise(pStreet*.089+.75));
    `:''}
   `:stone?`
    vec2 stonePlane=vec2(streetPoint.x+.61*streetPoint.z,streetPoint.y);
    float streak=patchNoise(stonePlane*vec2(4.,.47));
    float scale=patchNoise(stonePlane*vec2(.71,.45));
    float pits=patchNoise(stonePlane*32.);
    float overhang=streetPoint.y-groundY(streetPoint.xz);
    diffuseColor.rgb*=mix(.78,1.1,.37*streak+.47*scale+.16*pits);
    diffuseColor.rgb*=mix(vec3(.54,.50,.45),vec3(1.),smoothstep(.18,.84,overhang+.14*streak));
   `:kind==='lane'?`
    float scuff=patchNoise(streetPoint.xz*12.)*.64+patchNoise(streetPoint.xz*1.54)*.36;
    diffuseColor.rgb*=.66+.3*smoothstep(.24,.65,scuff);
   `:shop?`
    vec3 towards=normalize(streetPoint-cameraPosition);
    vec2 glazing=vec2(streetPoint.x+.63*streetPoint.z,streetPoint.y);
    vec2 room=glazing+vec2(towards.x+.63*towards.z,towards.y)*1.58;
    float on=step(.6,grain3(floor(glazing*vec2(.18,.34))));
    float lightBand=smoothstep(.92,.976,fract(room.y*.32))*(1.-step(.78,fract(room.x*.8)));
    // Give separately modelled glazing high sky reflections, lowered
    // blinds and room parallax even away from the central probe volume.
    float paneLevel=streetPoint.y-groundY(streetPoint.xz);
    vec2 cell=floor(vec2(glazing.x*.14,paneLevel/3.28));
    float windowType=grain3(cell);
    float shadeDepth=fract((paneLevel-.87)/3.28);
    float screen=smoothstep(.44,.82,windowType)*smoothstep(.3,.61,shadeDepth)*smoothstep(2.85,4.,paneLevel);
    float vertical=.5+.5*cos(room.x*47.);
    float slat=.5+.5*cos(room.y*59.);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.53,.515,.445)*(.57+.32*slat+.11*vertical),screen);
    diffuseColor.rgb*=.64+.36*patchNoise(glazing*vec2(1.,.14));
    vec3 paneNormal=normalize(cross(dFdx(streetPoint),dFdy(streetPoint)));
    totalEmissiveRadiance+=paneMirror(towards,paneNormal)*(1.-.8*screen);
    vec3 roomTint=roomLight(fract(windowType*31.7),fract(windowType*7.9));
    totalEmissiveRadiance+=nightAmount*screen*roomTint*.17*(.58+.42*slat);
    totalEmissiveRadiance+=mix(vec3(1.,.8,.58),roomTint,.5)*(on*.86+.14)*(.02+.98*nightAmount)*(.2+.62*lightBand)*(.4+.6*fract(windowType*13.1));
   `:''
   s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+wear)
   // Alpha of an opaque surface tells the later passes how much of its light
   // came from the sky and not from the sun or a lamp: 1 plus that share.
   // Occlusion and character shadows then dim only the light they block.
   // Values below 1 carry the coverage of a water film on wet ground.
   s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`#include <opaque_fragment>
    #ifdef OPAQUE
    {
     vec3 zvAll=vec3(.2126,.7152,.0722);
     float zvSky=dot(reflectedLight.indirectDiffuse,zvAll);
     if(max(zvPool,zvFilm*zvSheet)>.02)gl_FragColor.a=1.-.88*max(.5*zvFilm*zvSheet,zvPool*(zvWeather.x>.01?clamp(1.-.75*zvWeather.x*abs(zvRings(streetPoint.xz).z),.3,1.):1.));else
     gl_FragColor.a=1.+clamp(zvSky/(zvSky+dot(reflectedLight.directDiffuse,zvAll)+.0005),.004,1.);
    }
    #endif`)
   if(m.name==='leaf_tree')bareLeaves(s)
   // The town shader (engine/surface-glsl.js) soaks its own ground.
   const soaks=s.fragmentShader.includes('zsWetFilm(')?'town':ground
   for(const chunk of ['lights_physical_fragment','lights_lambert_fragment','lights_phong_fragment'])s.fragmentShader=s.fragmentShader.replace('#include <'+chunk+'>',()=>weatherCoat(chunk[7]==='p'&&chunk[8]==='h'&&chunk[9]==='y',soaks)+'\n#include <'+chunk+'>')
   if(ground)s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    // Separate damp grit, wet stone and the smoother water film.
    float dryRough=clamp(roughnessFactor+.095*(fine-.5),.46,.96);
    roughnessFactor=mix(dryRough,mix(.31,.092,smoothstep(.05,.61,pools)),surfaceWet);`)
   if(ground)s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    normal=normalize(mix(normal,nonPerturbedNormal,pools*.93));`)
   s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_end>',`
    #include <lights_fragment_end>
    vec3 wallNormal=inverseTransformDirection(normal,viewMatrix);
    vec3 probePoint=streetPoint+wallNormal*.37;
    zvAbove=probePoint.y-groundY(probePoint.xz);
    vec4 probe=streetLight(probePoint);
    float fineW=rtFineW;
    float fineVis=mix(1.,clamp(probe.a*2.,0.,1.),fineW);
    float skyVis=fineVis,specVis=fineVis;
    // These probes were baked under a sun of strength 3.2. Follow the live one.
    float sunPower=0.;
    #if NUM_DIR_LIGHTS>0
     sunPower=dot(directionalLights[0].color,vec3(.2126,.7152,.0722))/3.2;
    #endif
    vec3 bounceRGB=probe.rgb*diffuseColor.rgb*.82*bounceGain*sunPower*(1.-.42*max(0.,wallNormal.y));
    #ifdef RT_ON
    {
     vec3 sunDir=vec3(0.,1.,0.),sunCol=vec3(0.);
     #if NUM_DIR_LIGHTS>0
      sunDir=inverseTransformDirection(directionalLights[0].direction,viewMatrix);
      sunCol=directionalLights[0].color;
     #endif
     vec3 viewW=inverseTransformDirection(-normalize(vViewPosition),viewMatrix);
     vec3 refl=reflect(-viewW,wallNormal);
     vec3 tint;
     vec3 sk=rtSky(probePoint,wallNormal,refl,tint);
     float on=bounceGain*sk.z;
     skyVis=mix(skyVis,mix(sk.x,.5*(sk.x+fineVis),fineW),on);
     specVis=mix(specVis,mix(sk.y,.5*(sk.y+fineVis),fineW),on);
     float e=rtBounce(probePoint,wallNormal);
     // Sun light bounced from lit ground and facades onto this surface (irradiance over pi).
     vec3 sunBounce=sunCol*tint*e*diffuseColor.rgb*.3183*bounceGain*1.15;
     // The older fixed-sun probes only help where the live sun is close to their sun.
     float match=smoothstep(.6,.96,dot(sunDir,normalize(vec3(475.,465.,355.))));
     bounceRGB*=mix(.35,1.,match)*fineW+(1.-fineW)*0.;
     bounceRGB+=sunBounce;
    }
    #endif
    ${local?`#if NUM_DIR_LIGHTS > 0
    districtGI(probePoint,wallNormal,inverseTransformDirection(normalize(vViewPosition),viewMatrix),
      inverseTransformDirection(directionalLights[0].direction,viewMatrix),directionalLights[0].color,
      diffuseColor.rgb,fineW,skyVis,specVis,bounceRGB);
    #endif`:''}
    // Where the sky is hidden, the neighbours still return some of its light.
    reflectedLight.indirectDiffuse*=.13+.87*skyVis;
    reflectedLight.indirectSpecular*=.12+.88*specVis;
    // Below a roof on posts, an awning or a canopy the light arrives from the side after
    // two or three walls. The probes hold one bounce and left those floors black.
    reflectedLight.indirectDiffuse*=1.+.75*(1.-smoothstep(0.,.42,skyVis));
    // And the sunlit paving around it shines in below the edge.
    #if NUM_DIR_LIGHTS>0
     bounceRGB+=diffuseColor.rgb*directionalLights[0].color*vec3(1.,.95,.86)*(.3183*.045*max(0.,inverseTransformDirection(directionalLights[0].direction,viewMatrix).y)*(1.-smoothstep(.05,.5,skyVis)));
    #endif
    reflectedLight.indirectDiffuse+=bounceRGB;
    ${ground&&contact?`
    vec2 districtUV=(streetPoint.xz+vec2(176.,571.))/512.;
    float border=max(abs(districtUV.x-.5),abs(districtUV.y-.5));
    if(border<.5 && wallNormal.y>.65){
     float sd=(texture2D(streetSDF,districtUV).r*255.-128.)/31.;
     float coverage=(1.-smoothstep(.49,.5,border))*(1.-smoothstep(.45,1.4,abs(streetPoint.y-groundY(streetPoint.xz))));
     // Fade through recessed shop entries. Leave direct sun and lamps intact.
     float contactAO=coverage*smoothstep(-1.1,-.1,sd)*exp(-1.55*max(sd,0.));
     reflectedLight.indirectDiffuse*=1.-.42*contactAO;
     reflectedLight.indirectSpecular*=1.-.24*contactAO;
    }`:''}
    // Lightning: from its side of the sky, only where the sky is seen (night.js).
    if(zvFlash.w>.0004)reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.80,.91,1.)*(zvFlash.w*skyVis*(.3+.7*max(0.,.25+.75*dot(wallNormal,zvFlash.xyz))));
    if(nightAmount>.001||zvLamps.z>.5){
     // Lamps: every surface asks for the lamps of its own place (lamp-town.js).
     vec3 lampShed,lampShine,lampEye=normalize(cameraPosition-streetPoint);
     #ifdef STANDARD
      float lampRough=material.roughness;
     #else
      float lampRough=.62;
     #endif
     zvWater=wallNormal.y>.65?max(zvPool,zvFilm*.5)*(1.-zvSnow):0.;
     zvSlick=mix(.36,.15,zvPool);
     zvTown(streetPoint,wallNormal,lampEye,lampRough,smoothstep(.0,.16,skyVis),lampShed,lampShine);
     reflectedLight.directDiffuse+=lampShed*material.diffuseColor*(.3183*(1.-.5*zvWater));
     #ifdef LAMBERT
      reflectedLight.directSpecular+=lampShine*.02;
     #else
      reflectedLight.directSpecular+=lampShine*material.specularColor;
     #endif
     if(zvWater>.03&&nightAmount>.001){
      vec3 calm=wallNormal*.35+vec3(0.,1.,0.);
      if(zvWeather.x>.01)calm.xz+=zvRings(streetPoint.xz).xy*(.10*zvWeather.x*zvPool);
      reflectedLight.directSpecular+=(zvMirror+zvStreaks(streetPoint,normalize(calm),lampEye,zvSlick)*smoothstep(.0,.16,skyVis))*zvWater;
     }
    }
   `)
  }
 }
 const apply=(m,key,late,uv)=>{
  if(Array.isArray(m)){for(const x of m)apply(x,key,late,uv);return}
  if(m?.name==='treecards'&&!m.userData.snowed)snowOnly(m,weather,clock,night,lamps)
  if(!m||!m.userData||m.userData.bakedStreet)return
  completeFinish(m,key,pbr,uv)
  lightMaterial(m,key)
  if(late&&m.userData?.bakedStreet)m.needsUpdate=true
 }
 // Every other standard material in the scene (kit meshes, instanced props, late modules).
 const sweep=(late,root=scene)=>root.traverse(o=>{
  const m=o.material;if(!m)return
  const key=o.material?.userData?.cityFinish||(Array.isArray(m)?'':m.userData?.pbr?'pbr_'+m.userData.pbr:'scene')
  if(o.customDepthMaterial&&!o.customDepthMaterial.userData.snowed&&(m.name==='leaf_tree'||m.name==='treecards'))bareShade(o.customDepthMaterial,weather,treeAtlas()?.names)
  // Whoever moves shakes the snow off.
  if(o.isSkinnedMesh||o.userData.movingCaster&&!/traffic|fleet|car/i.test(o.name))for(const x of Array.isArray(m)?m:[m])if(x&&!x.userData.weather)x.userData.weather={value:4}
  apply(m,key,late,o.geometry?.attributes.uv)
 })
 function dress(from={}){
  mats=from.mats||mats;pbr=from.pbr||pbr
  contact=new URLSearchParams(globalThis.location?.search).get('sdf')==='0'?null:footprintTexture(T,D.blocks,omittedHouse)
  for(const [k,m] of Object.entries(mats))apply(m,k)
  // Shared PBR materials, including ones created later by kit assets.
  try{pbr?.extend((m,name)=>apply(m,'pbr_'+(name||'')))}catch(e){console.error('[raytrace] pbr hook',e)}
  sweep(false)
  const pending=new Set(),seen=new WeakSet()
  const added=e=>{if(!seen.has(e.child))pending.add(e.child)}
  function watch(o){if(!seen.has(o)){seen.add(o);o.addEventListener('childadded',added)}}
  // A detached timeline must link the same materials used on its first visible frame.
  scene.userData.lightStory=root=>{
   if(!root||seen.has(root))return
   root.traverse(watch);sweep(true,root);pending.delete(root)
  }
  scene.traverse(watch)
  scene.userData.finishLight=()=>{for(const root of pending)if(root.parent&&!seen.has(root)){root.traverse(watch);sweep(true,root)}pending.clear()}
  const before=scene.onBeforeRender;let last=0
  scene.onBeforeRender=function(r,sc,cam,...rest){
   const now=performance.now()
   if(pending.size&&now-last>50){
    last=now
    for(const root of pending){
     pending.delete(root)
     if(!root.parent||seen.has(root))continue
     root.traverse(watch)
     try{sweep(true,root);scene.userData.lateTown?.(root)}catch(e){console.error('[raytrace] sweep',e)}
     if(performance.now()-now>1.4)break
    }
   }
   return before?.call(this,r,sc,cam,...rest)
  }
 }
 // Which of the baked suns is nearest to the one in the sky.
 const first=scene.onBeforeRender
 scene.onBeforeRender=function(...args){
  if(local)local.aim(scene.userData.sunDirection)
  if(rt&&scene.userData.sunDirection){
   const d=scene.userData.sunDirection,near=rt.bins.map((b,k)=>[Math.pow(Math.max(b.dot(d),0),24)+1e-5,k]).sort((a,b)=>b[0]-a[0])
   rtU.rtPick.value.set(near[0][1],near[1][1],near[0][0]/(near[0][0]+near[1][0]))
  }
  return first?.apply(this,args)
 }
 if(mats)dress()
 // finish(root): the same care for an object that does not hang in the scene yet.
 const finish=root=>sweep(false,root)
 return {dress,finish,boost,wet,night,pool,lamps,lampSet,lampLive,flash,heads,rt,district:!!local,light:lightMaterial,weather,shelter,land,terrain}
}
