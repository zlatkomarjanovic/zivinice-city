// Every street car of the town, parked or moving, drawn from one cooked asset
// (prepare-cars.mjs) with five levels per model. A level is one instanced
// mesh with one material: the vertex carries its kind (paint, glass, trim,
// metal, lamps, rubber, plate), the instance its colour, dirt and lamp state.
import * as T from 'three'
import {contactShadow} from './car-kit.js'
import {finishBody} from './coachwork.js'
import {roundTyres} from './kit-shapes.js'
import {leanAttribute} from './lean-buffer.js'
const {floor,abs,min,max,hypot,PI}=Math

// Camera distance in metres at which the next level takes over.
const REACH=[15,37,84,185]
const store=new Map()
let owner=null
// The asset packs a corner into sixteen bytes: place in 1/4096 m, wheel and
// kind in one number, the normal on an octahedron.
export function fleetGeometry(o){
 const old=o.geometry.attributes
 if(old.tone)return o.geometry
 if(old._hub){
  // Assets cooked before 24 December 2026.
  const g=new T.BufferGeometry()
  for(const [to,from] of [['position','position'],['normal','_n'],['tone','_tone'],['hub','_hub']])g.setAttribute(to,old[from])
  g.setIndex(o.geometry.index)
  return g
 }
 const {_at:at,_oct:oct,_tone}=o.geometry.attributes,n=at.count,flat=o.userData.hubs||[]
 const a=at.array,w=at.data?.stride||4,b=oct.array,P=new Float32Array(n*3),N=new Int16Array(n*4),H=new Int16Array(n*4)
 for(let i=0;i<n;i++){
  P[3*i]=a[w*i]/4096;P[3*i+1]=a[w*i+1]/4096;P[3*i+2]=a[w*i+2]/4096
  const code=a[w*i+3],q=(code>>4)-1
  if(q>=0){H[4*i]=flat[3*q];H[4*i+1]=flat[3*q+1];H[4*i+2]=flat[3*q+2]}
  H[4*i+3]=code&15
  let x=b[2*i]/32767,y=b[2*i+1]/32767;const z=1-abs(x)-abs(y)
  if(z<0){const prev=x;x=(1-abs(y))*(x<0?-1:1);y=(1-abs(prev))*(y<0?-1:1)}
  const l=32767/(Math.sqrt(x*x+y*y+z*z)||1)
  N[4*i]=Math.round(x*l);N[4*i+1]=Math.round(y*l);N[4*i+2]=Math.round(z*l)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.BufferAttribute(P,3))
 geo.setAttribute('normal',new T.BufferAttribute(N,4,true))
 geo.setAttribute('tone',_tone)
 geo.setAttribute('hub',new T.BufferAttribute(H,4))
 geo.setIndex(o.geometry.index)
 return geo
}
// The tractor's rear crossmember is bare metal on the three closest meshes.
// Fit red lenses between the two raised strips. Keep the glass indices last.
function rearLenses(g,glass){
 const {position,hub}=g.attributes
 for(let i=0;i<hub.count;i++)if(hub.getW(i)%10===5)return 0
 const n=position.count,v=[],ix=[],normals=[],tones=[],hubs=[]
 for(const x of [-.837,.837]){
  const start=n+v.length/3
  for(const [dx,y] of [[-.154,.555],[.154,.555],[.154,.685],[-.154,.685]]){
   v.push(x+dx,y,3.237);normals.push(0,0,32767,0);tones.push(132,22,13,230);hubs.push(0,0,0,5)
  }
  ix.push(start,start+1,start+2,start,start+2,start+3)
 }
 for(const [name,more] of Object.entries({position:v,normal:normals,tone:tones,hub:hubs})){
  const a=g.attributes[name],arr=new a.array.constructor(a.array.length+more.length)
  arr.set(a.array);arr.set(more,a.array.length)
  g.setAttribute(name,new T.BufferAttribute(arr,a.itemSize,a.normalized))
 }
 const before=g.index.array,after=new (n+8>=65536?Uint32Array:Uint16Array)(before.length+ix.length)
 after.set(before.subarray(0,glass));after.set(ix,glass);after.set(before.subarray(glass),glass+ix.length)
 g.setIndex(new T.BufferAttribute(after,1))
 return ix.length
}
// The cooked meshes have plain packed position triples, with no morphs.
function fleetBounds(g){
 const p=g.attributes.position
 if(p.isInterleavedBufferAttribute||p.normalized||p.itemSize!==3||g.morphAttributes.position){
  g.computeBoundingBox();g.computeBoundingSphere();return
 }
 const a=p.array
 let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity
 for(let i=0;i<a.length;i+=3){
  const x=a[i],y=a[i+1],z=a[i+2]
  x0=min(x0,x);x1=max(x1,x)
  y0=min(y0,y);y1=max(y1,y)
  z0=min(z0,z);z1=max(z1,z)
 }
 const box=new T.Box3(new T.Vector3(x0,y0,z0),new T.Vector3(x1,y1,z1)),c=box.getCenter(new T.Vector3())
 let r2=0
 for(let i=0;i<a.length;i+=3){
  const x=a[i]-c.x,y=a[i+1]-c.y,z=a[i+2]-c.z
  r2=max(r2,x*x+y*y+z*z)
 }
 g.boundingBox=box;g.boundingSphere=new T.Sphere(c,Math.sqrt(r2))
}
export function useFleet(kit){
 if(kit===owner)return store.size>0
 owner=kit;store.clear();layouts.clear();layoutBytes=0
 if(!kit?.has('car_fleet'))return false
 kit.get('car_fleet').traverse(o=>{
  if(!o.isMesh)return
  const [,name,level]=/^(.+)_(\d)$/.exec(o.name)||[]
  if(!name)return
  let geo=fleetGeometry(o),glass=o.userData.glass??geo.index.count
  const src=geo
  if(name==='scania'&&+level<3)glass+=rearLenses(geo,glass)
  // Only the first level looks into the car through real glass.
  if(+level===0){geo.addGroup(0,glass,0);geo.addGroup(glass,src.index.count-glass,1)}
  // Tyres that were turned with twenty sides are round close by.
  if(+level===0)geo=roundTyres(T,geo,40)
  fleetBounds(geo)
  // The packed arrays are not needed any more.
  o.geometry=geo
  if(+level===0){
   const seen=new Map(),h=src.attributes.hub.array
   for(let i=0;i<h.length;i+=4)if(h[i+1]>10){
    const key=h[i]*65536+h[i+2],v=seen.get(key)
    if(v)v.y=h[i+1]*.001
    else seen.set(key,{x:h[i]*.001,y:h[i+1]*.001,z:h[i+2]*.001})
   }
   geo.userData.axles=[...seen.values()]
  }
  if(!store.has(name))store.set(name,[])
  store.get(name)[level]=geo
 })
 // The patrol car is the Superb in white with a blue band (estimate).
 if(store.has('superb'))store.set('police',store.get('superb'))
 for(const [model,[title,paint]] of Object.entries(NEW))if(store.has(model))
  kit.register?.({id:'vehicle_'+model,title,group:'Vozila',status:'estimated',build:()=>fleetCar(model,paint)})
 return store.size>0
}
// Cars that only exist as openly licensed models. Sources: CREDITS.md.
const NEW={a3:['Audi A3 Limousine',0x3b4045],bmw4:['BMW 4 (F32)',0x16233b],e34:['BMW 5 (E34)',0x7c1218],e46:['BMW M3 (E46)',0x6f757a],
 q7:['Audi Q7',0x1c1f23],duster:['Dacia Duster',0x8d8672],tucson:['Hyundai Tucson',0xa3a8ab],superb:['Škoda Superb I',0x16233b],
 felicia:['Škoda Felicia',0xa31a17],zastava:['Zastava 101',0xc7b48b],
 punto:['Fiat Punto II',0x274b72],fiat126:['Fiat 126p',0xa31a17],jetta:['VW Jetta II',0x1c3528],scania:['Scania tegljač',0xdddcd6]}
// The hand made bodies stay in the library.
// In the streets a detailed car of the same class takes their place. Each
// name in a list has the same chance.
const STREET={
 golf6:['golf4','astra','superb','a3','jetta'],golf7:['a3','bmw4','tucson','e34'],octavia:['superb','superb','felicia'],
 clio:['felicia','zastava','golf2','punto','punto','fiat126'],truck:['truck','scania'],x1:['duster','tucson'],q5:['tucson','q7'],q8:['q7'],x6:['q7','e46']
}
export function streetModel(model,seed){
 const list=STREET[model]?.filter(hasFleet)
 return list?.length?list[floor(chance(seed,7)*list.length)]:model
}
export const hasFleet=model=>store.has(model)
export const fleetModels=()=>[...store.keys()]

// Colours counted on the owner's walk through the town: black, greys and
// silver lead, then white, dark blue and red. The second value is the share
// of metallic paint, the third how often the colour turns up.
const PAINTS=[[0x0b0c0e,.45,17],[0x1c1f23,.7,13],[0x3b4045,.75,12],[0x6f757a,.8,11],[0xa3a8ab,.85,15],[0xd9dad6,.05,13],
 [0x16233b,.65,8],[0x274b72,.7,3],[0x7c1218,.35,6],[0xa31a17,.05,3],[0x1c3528,.5,2],[0x5a4a3a,.7,2],[0x8d8672,.6,2],[0x4f6d80,.7,2],[0xc7b48b,.3,1]]
const WHITE=[0xdddcd6,0,1]
const weight=PAINTS.reduce((n,p)=>n+p[2],0),tint=new T.Color()
export const chance=(a,b=0)=>{const v=Math.sin(a*127.1+b*311.7)*43758.5453;return v-floor(v)}
// x, y, z: linear paint colour. w: metallic share. dirt and plate: 0..1.
export function carLook(seed,model,fixed){
 if(fixed===undefined)model=streetModel(model,seed)
 let row=PAINTS[0],n=chance(seed,1)*weight
 for(const p of PAINTS){row=p;n-=p[2];if(n<0)break}
 if((model==='van'||model==='truck'||model==='scania')&&chance(seed,2)<.78)row=WHITE
 if(model==='bus')row=[[0xe2ddcf,0xdedfdc,0xa9bccb][floor(chance(seed,3)*3)],0,1]
 // A negative metallic share asks the shader for the police band.
 if(model==='police')row=[0xf4f4f2,-1,1]
 tint.setHex(fixed??row[0])
 const old={golf2:.5,golf4:.3,astra:.1,clio:.2,van:.25,truck:.35,zastava:.5,felicia:.4,fiat126:.5,jetta:.5,punto:.35,scania:.4,e34:.3,duster:.25,passat:.2,superb:.15}[model]||0
 // Nobody washes every car: a third is clean, a few carry a week of mud.
 const dirt=fixed!==undefined||model==='police'?.12:min(1,.1+old+.75*chance(seed,4)**2.2)
 const fade=1-.1*chance(seed,5)
 return {r:tint.r*fade,g:tint.g*fade,b:tint.b*fade,metal:model==='police'?-1:fixed!==undefined?.45:row[1],dirt,plate:chance(seed,6),model}
}
// Night, brake and indicator share one float, dirt and plate another.
const lampState=(night,brake,indicator)=>min(.98,max(0,night))+(brake?2:0)+(indicator?indicator>0?4:8:0)
const wearState=look=>floor(look.plate*4000)+min(.98,look.dirt)

function plateAtlas(){
 if(typeof document==='undefined')return null
 const signs='0123456789AEJKMOT-',c=document.createElement('canvas')
 c.width=32*signs.length;c.height=64
 const g=c.getContext('2d')
 g.fillStyle='#000';g.fillRect(0,0,c.width,64);g.fillStyle='#fff'
 g.font='bold 58px "Arial Narrow",Arial,sans-serif';g.textAlign='center';g.textBaseline='middle'
 for(let i=0;i<signs.length;i++){
  g.save();g.translate(32*i+16,34);g.scale(min(1,28/g.measureText(signs[i]).width),1);g.fillText(signs[i],0,0);g.restore()
 }
 const map=new T.CanvasTexture(c)
 map.anisotropy=4;map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter
 return map
}
let atlas
const vertexHead=`
 attribute vec4 tone,hub;
 #ifdef USE_INSTANCING
  attribute vec4 carPaint,carState;
 #else
  uniform vec4 carPaint,carState;
 #endif
 varying vec4 carTone;varying vec3 carSite;
 flat varying vec4 carTint,carInfo;
 #if CAR_LEVEL==0
  varying vec3 carHubward;
 #endif
`
const vertexTurn=`
 #include <beginnormal_vertex>
 vec3 axle=hub.xyz*.001;
 mat3 wheelTurn=mat3(1.);
 if(axle.y>.01){
  float ca=cos(carState.x),sa=sin(carState.x),turn=axle.z<0.?carState.y:0.,ct=cos(turn),st=sin(turn);
  wheelTurn=mat3(ct,0.,st, 0.,1.,0., -st,0.,ct)*mat3(1.,0.,0., 0.,ca,-sa, 0.,sa,ca);
  objectNormal=wheelTurn*objectNormal;
 }
`
const fragmentHead=`
 varying vec4 carTone;varying vec3 carSite;
 flat varying vec4 carTint,carInfo;
 float carBump=0.;
 #if CAR_LEVEL==0
  varying vec3 carHubward;
  // Height in metres to a normal, from the slope across the pixel.
  // This helper precedes Three's varying declarations. Pass the position
  // from main(), where vViewPosition is in scope in both paint and glass.
  vec3 carRelief(vec3 n,float side,vec3 viewPoint){
   vec3 px=dFdx(-viewPoint),py=dFdy(-viewPoint),a=cross(py,n),b=cross(n,px);
   float d=dot(px,a)*side;
   return normalize(max(abs(d),1e-12)*n-sign(d)*(dFdx(carBump)*a+dFdy(carBump)*b));
  }
 #endif
 #ifdef PLATES
  uniform sampler2D plateSigns;
 #endif
 float patrolText(vec2 uv){
  vec2 t=uv*vec2(48.,7.);
  if(any(lessThan(t,vec2(0.)))||any(greaterThanEqual(t,vec2(48.,7.))))return 0.;
  int l=int(t.x)/6,r=int(t.y),b=int(t.x)-l*6;
  int strokes[8]=int[8](int[7](30,17,17,30,16,16,16)[r],
int[7](14,17,17,17,17,17,14)[r],
int[7](16,16,16,16,16,16,31)[r],
int[7](31,4,4,4,4,4,31)[r],
int[7](15,16,16,16,16,16,15)[r],
int[7](31,4,4,4,4,4,31)[r],
int[7](7,2,2,2,2,18,12)[r],
int[7](14,17,17,31,17,17,17)[r]);
  return b==5?0.:float((strokes[l]>>max(0,4-b))&1);
 }
 float carHash(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
 float carNoise(vec3 p){
  vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(mix(carHash(i),carHash(i+vec3(1,0,0)),f.x),mix(carHash(i+vec3(0,1,0)),carHash(i+vec3(1,1,0)),f.x),f.y),
   mix(mix(carHash(i+vec3(0,0,1)),carHash(i+vec3(1,0,1)),f.x),mix(carHash(i+vec3(0,1,1)),carHash(i+1.),f.x),f.y),f.z);
 }
`
// Kinds: 0 paint, 1 glass, 2 trim, 3 metal, 4 head, 5 tail, 6 rubber, 7 plate.
// Only close by (car-parts.mjs): 8 upholstery, 12 polished plastic, 13 brake
// disc, 14 clear lens, 15 red or amber lens. A lens that was hit becomes 16 or
// 12 in the glass pass and is gone; the reflector behind it turns black.
const fragmentBody=`
 #include <color_fragment>
 int kind=int(carInfo.x+.5);
 float lamps=carInfo.y,night=fract(lamps*.5)*2.,signal=floor(lamps*.25);
 bool braking=mod(floor(lamps*.5),2.)>.5;
 float dirt=fract(carInfo.z),plateSeed=floor(carInfo.z);
 vec3 carBase=carTone.rgb*carTone.rgb,carGlow=vec3(0.);
 #if CAR_LEVEL==0 && defined(CAR_GLASS)
  if(kind>15||kind==12)discard;
 #endif
 float carRough=.62,carMetal=.04,carCoat=0.;
 float low=1.-smoothstep(.12,.95,carSite.y);
 float film=dirt*(.16+.84*low*low);
 // Keep filtering footprints outside divergent branches. Match the cut
 // glass and lens treatment across moving, parked and driven vehicles.
 #if CAR_LEVEL<2
  vec3 pitchMM=fwidth(carSite)*1000.;
  float detail=1.-smoothstep(4.,23.,length(pitchMM));
 #endif
 #if CAR_LEVEL<3
  film*=.45+1.1*carNoise(carSite*vec3(2.6,4.2,2.6)+plateSeed);
 #endif
 if(kind==0){
  float flake=max(carTint.a,0.);
  carBase=carTint.rgb;carMetal=flake*.72;carRough=mix(.34,.27,flake);carCoat=1.;
  if(carTint.a<-.5&&abs(carSite.x)>.7&&abs(carSite.z)<1.95){
   float wide=max(fwidth(carSite.y),1e-4),band=smoothstep(-wide,wide,.126-abs(carSite.y-.692)),line=smoothstep(-wide,wide,.014-abs(carSite.y-.516));
   carBase=mix(carBase,vec3(.009,.063,.38),max(band,line));
   vec2 patrolUV=vec2(.5-sign(carSite.x)*(carSite.z+.28)/1.06,(.775-carSite.y)/.16);
   carBase=mix(carBase,vec3(.92),patrolText(patrolUV)*(1.-smoothstep(.006,.026,wide)));
  }
  // Metallic paint loses light towards the edge, solid paint does not.
  float facing=abs(dot(normalize(vNormal),normalize(vViewPosition)));
  carBase*=1.-flake*.32*(1.-facing);
  #if CAR_LEVEL==0
   // Fade the paint grain before it can shimmer at distance.
   float fleck=(carNoise(carSite*57.+plateSeed)-.5)*detail;
   // A waxed shoulder picks up the skyline, while the bottom edge picks
   // up the road. Keep a broader reflection on older, dustier finishes.
   float rocker=1.-smoothstep(.18,.54,carSite.y);
   carRough+=rocker*(.026+.085*dirt);
   carCoat*=1.-rocker*.18;
   carRough=clamp(carRough-.055*flake+fleck*.082,.16,.41);
   carBase*=1.+fleck*flake*.12;
   carCoat*=.91+.08*facing;
   // Aluminium flakes of the base coat, seen from an arm's length. Each one
   // lies a little differently, so another handful lights up with every step.
   float grain=(1.-smoothstep(.45,1.7,length(pitchMM)))*flake;
   if(grain>.01){
    vec3 cell=floor(carSite*760.);
    float lie=carHash(cell),turn=carHash(cell.zxy+7.);
    float spark=pow(max(0.,1.-2.2*abs(fract(turn+dot(normalize(vViewPosition),vec3(3.1,2.3,1.7)))-.5)),6.);
    carBase*=1.+grain*((lie-.5)*.34+spark*1.5);
   }
  #endif
 }else if(kind==1){
  // Beyond the first level the cabin is only guessed: darker below the
  // belt of the seats, a little daylight from the far windows above.
  carBase=mix(vec3(.0035,.0045,.005),vec3(.017,.021,.022),smoothstep(.95,1.25,carSite.y));carRough=.076+.065*film;carMetal=0.;film*=.28;
  #if CAR_LEVEL<2
   float skylight=smoothstep(.78,1.43,carSite.y);
   carBase*=mix(vec3(.91,1.,1.05),vec3(.63,.83,.91),skylight);
   carRough+=.021*(1.-skylight);
  #endif
  #if CAR_LEVEL==0
   // Clear in front, greenish where one looks along the pane.
   carBase=vec3(.006,.009,.0085);carRough=.035+.05*film;
  #endif
 }else if(kind==3){carMetal=.88;carRough=.3;
 #if CAR_LEVEL==0
  carRough=.16+.1*carNoise(carSite*31.);carMetal=.96;
 }else if(kind==8){
  // Woven cloth: warp and weft, soft light on the turned edges.
  vec2 q=vec2(carSite.x+carSite.z*.31,carSite.y+carSite.z*.83)*720.;
  float weave=sin(q.x)*sin(q.y)*(1.-smoothstep(.7,2.4,length(pitchMM)));
  float away=1.-abs(dot(normalize(vNormal),normalize(vViewPosition)));
  carBase*=1.+.3*weave;carBase+=.022*away*away;carBump=weave*.00012;
  carRough=.93;carMetal=0.;film*=.3;
 }else if(kind==12){
  // Piano black, screens, the ceramic edge of bonded glass.
  carRough=.09+.05*film;carMetal=0.;carCoat=1.;film*=.6;
 }else if(kind==13){
  // Turned steel: fine rings, darker where the pads never reach.
  float ring=length(carHubward.yz);
  carBase*=.86+.24*carNoise(vec3(ring*2100.,0.,1.))*detail+.1*carNoise(vec3(ring*160.,3.,0.));
  carMetal=.95;carRough=.27;film*=.5;
 }else if(kind==14){
  // Polycarbonate over the lamp.
  carBase=vec3(.004);carRough=.03+.07*film;carMetal=0.;film*=.22;
  carGlow=vec3(1.,.95,.86)*.12*night;
 }else if(kind==4){
  // Vapour coated reflectors, bulbs and projector eyes behind the lens.
  bool source=carTone.b>.985&&carTone.r>.985;
  float shine=max(carBase.r,max(carBase.g,carBase.b));
  carMetal=source?.1:.97;carRough=source?.05:.055;film*=.08;
  if(source)carBase=vec3(.7,.74,.78);
  carGlow=vec3(1.,.93,.82)*night*(source?15.:1.7*shine*shine);
 }else if(kind==5||kind==15){
  // The colour of a lens names its duty: red burns, amber blinks, white waits.
  float hue=carBase.g/max(carBase.r,.001);
  bool source=carTone.r>.985;
  carRough=kind==15?.045:.16;carMetal=kind==15?0.:.62;film*=.25;
  if(hue<.2)carGlow=carBase/max(carBase.r,.001)*vec3(1.,.4,.4)*(kind==15?.55:source?5.:1.)*(1.25*night+(braking?6.5:0.));
  // Cut prisms on the inside of the lens.
  if(kind==15){
   float cut_=1.-smoothstep(1.2,4.,length(pitchMM));
   vec2 q=vec2(carSite.x+carSite.z*.6,carSite.y)*vec2(1570.,785.);
   carBump=(abs(sin(q.x*.5))+abs(sin(q.y*.5)))*.00022*cut_;
   carBase*=.42;
  }
 #endif
 }else if(kind==4){
  // Clear glass over a reflector: grey by day with bright facets, not white.
  carBase=vec3(.2,.22,.235);carRough=.13;carMetal=.55;film*=.4;
  #if CAR_LEVEL<2
   // Fine upright flutes, level before they are thinner than two pixels.
   float flute=(carSite.x+carSite.z*.4)*70.,fine=1.-smoothstep(.2,.5,(pitchMM.x+.4*pitchMM.z)*.07);
   carBase*=1.+.2*fine*sin(flute*6.2832);
  #endif
  carGlow=vec3(1.,.93,.82)*6.*night;
 }else if(kind==5){
  carBase=vec3(.13,.004,.005);carRough=.17;film*=.4;
  carGlow=vec3(1.,.035,.015)*(1.5*night+(braking?7.5:0.));
 }else if(kind==6||kind==16){carRough=.88;film*=.75;
  #if CAR_LEVEL==0
   // Tyres made by car-parts.mjs carry a place instead of a colour: red across,
   // green from the bead to the tread.
   if(carTone.b>.97){
    float across=carTone.r-.5,up_=carTone.g,turn=atan(carHubward.y,carHubward.z);
    float crisp=1.-smoothstep(1.5,7.,length(pitchMM));
    carBase=vec3(.0135,.0138,.0145);
    if(up_>.945){
     // Four grooves round the tyre and slanted cuts through the blocks.
     float a=abs(across),w=.011;
     float round_=min(abs(a-.052),abs(a-.185));
     float cuts=abs(fract(turn*10.35+a*(a>.185?1.6:3.2)+(across>0.?.27:0.))-.5);
     float block=smoothstep(w*.55,w*1.15,round_)*(a<.052?1.:smoothstep(.03,.075,.5-cuts));
     carBase*=mix(1.,mix(.22,1.06,block),crisp);carBump=block*.0032*crisp;
     carRough=.93;
    }else{
     // Side wall: rim guard, lettering, wear marks.
     float ribs=smoothstep(.02,.0,abs(up_-.16))+smoothstep(.012,.0,abs(up_-.79))+smoothstep(.009,.0,abs(up_-.25));
     float at=turn*20.,cell=floor(at),word=step(.42,carHash(vec3(floor(cell/7.),2.,1.)))*step(.5,mod(cell,7.));
     vec2 g=vec2(fract(at),(up_-.4)/.2);
     float mark=word*step(.18,g.x)*step(g.x,.82)*step(0.,g.y)*step(g.y,1.)*(1.-step(.4,g.x)*step(g.x,.62)*step(.22,abs(g.y-.5))*step(.35,carHash(vec3(cell,5.,g.y>.5?1.:0.))));
     carBump=(ribs*.0011+mark*.0007)*crisp;carBase*=1.+mark*.75*crisp;carRough=.7;
    }
   }
  #endif
 }else if(kind==7){
  carBase=vec3(.74,.74,.7);carRough=.42;
  vec2 q=carTone.rg;
  #ifdef PLATES
   // A00-A-000 with the letters both alphabets share.
   float at=(q.x-.115)/.865*9.,cell=floor(at);
   vec2 w=vec2(fract(at),clamp((q.y-.13)/.74,0.,1.));
   float pick=fract(sin(plateSeed*12.9898+cell*78.233)*43758.5453);
   float sign=cell==3.||cell==5.?17.:cell==0.||cell==4.?10.+floor(pick*7.):floor(pick*10.);
   vec2 dx=vec2(dFdx(q.x)*.578,dFdx(q.y)*1.35),dy=vec2(dFdy(q.x)*.578,dFdy(q.y)*1.35);
   float ink=at>0.&&at<9.?textureGrad(plateSigns,vec2((sign+w.x)/18.,w.y),dx,dy).r:0.;
   carBase=mix(carBase,vec3(.012),ink);
  #else
   if(q.x>.13&&abs(q.y-.5)<.33)carBase*=.55;
  #endif
  if(q.x<.09)carBase=vec3(.012,.05,.27);
 }
 #if CAR_LEVEL==1
  if(kind==4||kind==5){
   // Moulded lens prisms. Filter the grooves to their mean before
   // they can shimmer, including brake-light changes in traffic.
   float rows=carSite.y*61.;
   float clear=1.-smoothstep(2.,8.,pitchMM.y);
   float ridge=.5+.5*cos(rows*6.283185);
   float lens=(ridge*ridge-.375)*clear;
   carRough-=lens*.065;
   carBase*=1.+lens*.36;
   carGlow*=1.+lens*.46;
  }
 #endif
 // Indicators sit in the outer corner of the lamp units.
 #if CAR_LEVEL==0
  if((kind==4||kind==5||kind==14||kind==15)&&signal>.5&&(signal>2.5?abs(carSite.x):signal>1.5?-carSite.x:carSite.x)>.25){
   vec3 tone=carTone.rgb*carTone.rgb;float hue=tone.g/max(tone.r,.001);
   // Amber glass, or the mark of a lamp that has no amber glass of its own.
   bool amber=hue>.2&&hue<.75,mark=abs(carSite.x)>.6&&(carSite.z<0.?kind==4&&carTone.b<carTone.r-.01:hue<.2&&carTone.g>carTone.b+.008);
   if(amber||mark)carGlow=vec3(1.,.36,.015)*(kind==15?4.5:9.);
  }
 #else
  if((kind==4||kind==5)&&signal>.5&&(signal>2.5?abs(carSite.x):signal>1.5?-carSite.x:carSite.x)>.6)carGlow=vec3(1.,.36,.015)*9.;
 #endif
 film=clamp(film,0.,1.);
 vec3 dust=vec3(.17,.142,.108);
 carBase=mix(carBase,dust,film*(kind==0?.38:.62));
 carRough=mix(carRough,.86,film*.85);carCoat*=1.-film;carMetal*=1.-film*.8;
 #ifdef DOUBLE_SIDED
  if(!gl_FrontFacing&&kind!=1){carBase=vec3(.012);carRough=.85;carMetal=0.;carCoat=0.;carGlow=vec3(0.);}
 #endif
 diffuseColor.rgb*=carBase*carTone.a;
`
const shared=new Map()
function carMaterial(level,glass=false){
 const key=level+(glass?'g':'')
 if(shared.has(key))return shared.get(key)
 const m=glass?new T.MeshStandardMaterial({color:0xffffff,transparent:true,opacity:.6,depthWrite:false,roughness:.07}):
  level?new T.MeshStandardMaterial({color:0xffffff}):new T.MeshPhysicalMaterial({color:0xffffff,clearcoat:1,clearcoatRoughness:.106,side:T.DoubleSide})
 m.name='street car '+key
 m.envMapIntensity=1.15
 // Two uniforms serve single cars (wrecks, friends, show cars).
 m.userData.single={carPaint:{value:new T.Vector4(.4,.4,.4,.5)},carState:{value:new T.Vector4()}}
 const plates=!level&&!glass&&(atlas??=plateAtlas())
 m.customProgramCacheKey=()=>'fleet10/'+key+(plates?'p':'')
 m.onBeforeCompile=function(s){
  Object.assign(s.uniforms,m.userData.single)
  if(plates)s.uniforms.plateSigns={value:plates}
  s.vertexShader='#define CAR_LEVEL '+level+'\n'+vertexHead+s.vertexShader
   .replace('#include <beginnormal_vertex>',vertexTurn)
   .replace('#include <begin_vertex>',`
    #include <begin_vertex>
    transformed=axle+wheelTurn*(transformed-axle);
    carSite=transformed;carTone=tone;carTint=carPaint;carInfo=vec4(hub.w,carState.zw,0.);
    #if CAR_LEVEL==0
     carHubward=position-axle;
    #endif`)
  s.fragmentShader='#define CAR_LEVEL '+level+'\n'+(glass?'#define CAR_GLASS\n':'')+(plates?'#define PLATES\n':'')+fragmentHead+s.fragmentShader
   .replace('#include <color_fragment>',fragmentBody)
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=carRough;')
   .replace('#include <metalnessmap_fragment>','float metalnessFactor=carMetal;')
   .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=carGlow;')
  if(!level&&!glass)s.fragmentShader=s.fragmentShader.replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\nmaterial.clearcoat*=carCoat;')
  if(!level)s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=carRelief(normal,faceDirection,vViewPosition);')
  // Glass takes a little light away and adds what it mirrors. Blending would
  // dim the mirror image by the same share, so the share grows with it.
  if(glass)s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
   float rim=pow(1.-abs(dot(normal,normalize(vViewPosition))),4.);
   // One car in three wears dark film behind the front doors.
   float foil=kind==1&&carSite.z>.12&&fract(plateSeed*.137)<.34?.42:0.;
   float hold=kind==14?mix(.03,.3,rim):kind==15?mix(.5,.8,rim):mix(.46,.86,rim)+foil;
   hold=clamp(hold+film*.3,0.,.97);
   float mirror=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));
   diffuseColor.a=clamp(max(hold,mirror),0.,1.);
   outgoingLight/=max(diffuseColor.a,.02);
   #include <opaque_fragment>`)
 }
 shared.set(key,m)
 return m
}
// One car as an ordinary mesh: wrecks, friends, the drift car, the library.
export function fleetCar(model,paint,look=carLook(paint%997,model,paint)){
 const geo=store.get(model)[0]
 const mesh=new T.Mesh(geo,[carMaterial(0),carMaterial(0,true)].map(source=>{
  const m=source.clone()
  m.userData={...source.userData,single:{carPaint:{value:new T.Vector4()},carState:{value:new T.Vector4()}}}
  m.customProgramCacheKey=source.customProgramCacheKey
  const base=source.onBeforeCompile
  // Whatever lighting hook the shared material has by now comes along.
  m.onBeforeCompile=function(s,r){base.call(this,s,r);Object.assign(s.uniforms,m.userData.single)}
  return m
 }))
 mesh.name=model;mesh.castShadow=mesh.receiveShadow=true
 mesh.userData.status='estimated'
 mesh.userData.fleet={model,look}
 if(model==='police')mesh.add(lightBar())
 paintCar(mesh,look)
 return mesh
}
// Foot and blue lenses of the light bar. The flashing ones of meet.js lie over them.
let bar
function lightBar(){
 if(!bar){
  const g=new T.BufferGeometry(),P=[],N=[],C=[],I=[]
  for(const [x,y,w,h,d,c] of [[0,1.497,1.02,.075,.2,[.012,.013,.015]],[-.36,1.562,.36,.062,.17,[.01,.05,.5]],[.36,1.562,.36,.062,.17,[.01,.05,.5]],[0,1.555,.3,.05,.16,[.5,.5,.5]]]){
   const b=new T.BoxGeometry(w,h,d).translate(x,y,.055),n=P.length/3
   P.push(...b.attributes.position.array);N.push(...b.attributes.normal.array)
   for(let i=0;i<b.attributes.position.count;i++)C.push(...c)
   for(const i of b.index.array)I.push(n+i)
  }
  g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setIndex(I)
  bar=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.25}));bar.name='Light bar'
 }
 return bar.clone()
}
export function paintCar(mesh,look){
 for(const m of mesh.material){
  m.userData.single.carPaint.value.set(look.r,look.g,look.b,look.metal)
  m.userData.single.carState.value.set(0,0,0,wearState(look))
 }
}
// Only the immutable index and copy order are shared. Each driver gets
// independent body, dents, wheels, paint, lights and GPU resources.
const layouts=new Map()
let layoutBytes=0
const layoutLimit=((globalThis.navigator?.deviceMemory??4)<=4?4:16)*1024*1024
function partLayout(src){
 const cached=layouts.get(src)
 if(cached){layouts.delete(src);layouts.set(src,cached);return cached.parts}
 const ix=src.index.array,hub=src.attributes.hub,sets=new Map()
 // Classify each triangle once. Hub coordinates are signed millimetres.
 const tags=new Uint8Array(ix.length/3)
 for(const g of src.groups)for(let i=g.start;i<g.start+g.count;i+=3){
  const v=ix[i],key=hub.getY(v)>10?(hub.getX(v)+32768)*65536+hub.getZ(v)+32768:-1
  let part=sets.get(key)
  if(!part){part={id:sets.size,wheel:key!==-1,solid:0,count:0};sets.set(key,part)}
  tags[i/3]=part.id;part.count+=3
  if(!g.materialIndex)part.solid+=3
 }
 const parts=[...sets.values()],remap=new Uint32Array(hub.count),vertices=new Uint32Array(hub.count)
 let bytes=0
 for(const part of parts){
  const table=new Uint32Array(part.count)
  let n=0,solid=0,glass=part.solid
  remap.fill(0)
  for(const g of src.groups)for(let i=g.start;i<g.start+g.count;i+=3){
   if(tags[i/3]!==part.id)continue
   for(let k=i;k<i+3;k++){
    const v=ix[k]
    if(!remap[v]){vertices[n]=v;remap[v]=++n}
    table[g.materialIndex?glass++:solid++]=remap[v]-1
   }
  }
  part.order=vertices.slice(0,n)
  part.index=n>65535?table:new Uint16Array(table)
  bytes+=part.order.byteLength+part.index.byteLength
 }
 if(bytes<=layoutLimit){
  while(layoutBytes+bytes>layoutLimit){
   const first=layouts.keys().next().value
   layoutBytes-=layouts.get(first).bytes;layouts.delete(first)
  }
  layouts.set(src,{parts,bytes});layoutBytes+=bytes
 }
 return parts
}
export function fleetParts(model,paint,look){
 const whole=look?fleetCar(model,paint,look):fleetCar(model,paint),src=whole.geometry
 const out={material:whole.material,wheels:[],body:null,fittings:[...whole.children]}
 for(const {wheel,order,index,solid} of partLayout(src)){
  const geo=new T.BufferGeometry()
  for(const name of ['position','normal','tone','hub']){
   const a=src.attributes[name],n=a.itemSize,to=new a.array.constructor(order.length*n)
   for(let i=0;i<order.length;i++){const start=order[i]*n;for(let k=0;k<n;k++)to[i*n+k]=a.array[start+k]}
   geo.setAttribute(name,new T.BufferAttribute(to,n,a.normalized))
  }
  geo.setIndex(new T.BufferAttribute(index.slice(),1));geo.addGroup(0,solid,0)
  if(index.length>solid)geo.addGroup(solid,index.length-solid,1)
  const mesh=new T.Mesh(geo,whole.material);mesh.castShadow=mesh.receiveShadow=true
  if(wheel){
   const h=geo.attributes.hub,p=geo.attributes.position,at=[h.getX(0)*.001,h.getY(0)*.001,h.getZ(0)*.001]
   for(let i=0;i<p.count;i++){p.setXYZ(i,p.getX(i)-at[0],p.getY(i)-at[1],p.getZ(i)-at[2]);h.setXYZ(i,0,0,0)}
   out.wheels.push({mesh,x:at[0],y:at[1],z:at[2]})
  }else out.body=mesh
 }
 out.lamps=(night,brake)=>{for(const m of whole.material)m.userData.single.carState.value.z=lampState(max(night,.1),brake,0)}
 return out
}
const zero=new T.Matrix4().makeScale(0,0,0)
export function streetFleet(scene,{capacity=48}={}){
 const names=fleetModels()
 // Only the nearest street cars use extra sheet metal. Moving and parked
 // batches share their vertex/index buffers, never the player's dent buffers.
 const close=new Map()
 function streetShell(model){
  if(close.has(model))return close.get(model)
  const src=store.get(model)[0],g=new T.BufferGeometry()
  for(const k of ['position','normal','tone','hub'])g.setAttribute(k,src.attributes[k])
  g.setIndex(src.index)
  for(const part of src.groups)g.addGroup(part.start,part.count,part.materialIndex)
  finishBody(g,model)
  fleetBounds(g)
  close.set(model,g)
  return g
 }
 function batch(model,level,n,name,moving){
  const src=level?store.get(model)[level]:streetShell(model),geo=new T.BufferGeometry()
  for(const k of ['position','normal','tone','hub'])geo.setAttribute(k,src.attributes[k])
  geo.setIndex(src.index);geo.boundingSphere=src.boundingSphere;geo.boundingBox=src.boundingBox
  for(const g of src.groups)geo.addGroup(g.start,g.count,g.materialIndex)
  const paint=new T.InstancedBufferAttribute(new Float32Array(n*4),4).setUsage(T.DynamicDrawUsage)
  const state=new T.InstancedBufferAttribute(new Float32Array(n*4),4).setUsage(T.DynamicDrawUsage)
  geo.setAttribute('carPaint',paint);geo.setAttribute('carState',state)
  const mesh=new T.InstancedMesh(geo,level?carMaterial(level):[carMaterial(0),carMaterial(0,true)],n)
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.name=name;mesh.count=0;mesh.visible=false;mesh.frustumCulled=false;mesh.receiveShadow=true
  mesh.matrixAutoUpdate=false
  if(moving&&level<3){mesh.castShadow=true;mesh.userData.movingCaster=true}
  mesh.userData.status='estimated';mesh.userData.paint=paint;mesh.userData.state=state
  scene.add(mesh)
  return mesh
 }
 function put(mesh,matrix,look,roll,steer,lamps){
  const i=mesh.count
  if(i>=mesh.instanceMatrix.count)return false
  if(!i)active.push(mesh)
  mesh.count++
  writeSlot(mesh,i,matrix,look,roll,steer,lamps)
  return true
 }
 function writeSlot(mesh,i,matrix,look,roll,steer,lamps){
  mesh.instanceMatrix.array.set(matrix.elements,i*16)
  const p=mesh.userData.paint.array,s=mesh.userData.state.array,j=i*4
  p[j]=look.r;p[j+1]=look.g;p[j+2]=look.b;p[j+3]=look.metal
  s[j]=roll;s[j+1]=steer;s[j+2]=lamps;s[j+3]=look.wear??=wearState(look)
 }
 // The page compiles what is visible before its first frame. A level without
 // a car in that view would stop the drive for seconds when it first appears,
 // so one batch per level shows up empty: that compiles and draws nothing.
 // Twice, because a reset may come before the first frame. The single car
 // stands for wrecks, which use the same shader uninstanced.
 let warm=2
 const single=new T.Mesh(store.get(names[0])[0],[carMaterial(0),carMaterial(0,true)])
 single.name='Fleet shader';single.frustumCulled=false;single.receiveShadow=true
 single.scale.setScalar(0);scene.add(single)
 function send(mesh){
  mesh.visible=mesh.count>0||warm>0&&!!mesh.userData.warm
  if(!mesh.count)return
  sendRange(mesh.instanceMatrix,mesh.count)
  sendRange(mesh.userData.paint,mesh.count)
  sendRange(mesh.userData.state,mesh.count)
 }
 function sendRange(a,n){
  a.clearUpdateRanges();a.addUpdateRange(0,n*a.itemSize);a.needsUpdate=true
 }
 const levelAt=(d2,last,scale)=>{
  let l=0
  // Eight per cent of slack stops a car at the border from flickering.
  while(l<4&&d2>(REACH[l]*scale*(last!==undefined&&last<=l?1.08:1))**2)l++
  return l
 }
 const reduced=scene.userData.webBudget?.62:1
 // The gate leaves out a level whose shader is not ready yet. The car stood there as a
 // shadow without a body then, so the next level that does draw stays until the near one is there.
 const left=mesh=>mesh.zvLeft!==undefined&&performance.now()-mesh.zvLeft<250
 const standIn=(set,l)=>{for(let k=l+1;k<set.length;k++)if(!left(set[k]))return set[k];return set[l?l-1:1]}
 const line=(batch,b,on)=>{
  const slot=batch.count++
  if(batch.last[slot]!==b||batch.lights[slot]!==on||slot>=batch.mesh.count){
   batch.changed=true;batch.last[slot]=b;batch.lights[slot]=on
   writeSlot(batch.mesh,slot,b.matrix,b.look,0,0,on)
  }
 }
 // Moving cars keep the names app.js looks for when traffic is switched off.
 const TITLE=['City traffic','City traffic','Mid traffic','Distant traffic','Distant traffic'],cars=new Map()
 for(const n of names)if(n!=='police')cars.set(n,TITLE.map((t,l)=>batch(n,l,capacity,t,true)))
 const active=[],warmMeshes=cars.values().next().value
 const blob=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-PI/2),
  new T.MeshBasicMaterial({color:0x000000,map:contactShadow(),transparent:true,opacity:.62,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}),256)
 blob.name='Vehicle shadows';blob.count=0;blob.frustumCulled=false;blob.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(blob)
 const M=new T.Matrix4(),pose=new T.Object3D()
 const foot=(model,matrix)=>{
  const b=store.get(model)[0].boundingBox,w=(b.max.x-b.min.x)*1.12,l=(b.max.z-b.min.z)*1.1
  M.makeScale(w,1,l);M.elements[13]=.035
  return M.premultiply(matrix)
 }
 const moving={
  pose,
  begin(){
   // Clear only models drawn last frame, including the empty warm-up levels.
   for(const m of active){m.count=0;m.visible=false}
   active.length=0;blob.count=0
   if(!warm&&single.parent)for(const m of warmMeshes)m.visible=false
  },
  add(o,d2,look,brake,night,roll,steer,indicator){
   const set=cars.get(look.model)
   if(!set)return
   o.updateMatrix()
   look.lod=levelAt(d2,look.lod,reduced)
   // Dipped beams are on by day as well, as the law here asks.
   const lamps=lampState(max(night,.1),brake,indicator),mesh=set[look.lod]
   put(mesh,o.matrix,look,roll,steer,lamps)
   if(left(mesh))put(standIn(set,look.lod),o.matrix,look,roll,steer,lamps)
   if(blob.count<256)blob.setMatrixAt(blob.count++,foot(look.model,o.matrix))
  },
  end(){
   for(const m of active)send(m)
   if(warm){for(const m of warmMeshes)m.visible=true;warm--}
   else if(single.parent)scene.remove(single)
   blob.visible=blob.count>0
   if(blob.visible)sendRange(blob.instanceMatrix,blob.count)
  }
 }
 // Parked cars: the same meshes with their own buffers, refilled only when
 // the visible set changes. Shadows come from merged, never moving casters.
 const rows=[],byRow=[],bays=new Map(),cells=[],parkingBlocks=[],parkingBatches=[]
 let discs=null,frame=0
 function park(b){
  if(!b.look){
   b.look=carLook(b.x*3.1+b.z*7.7,b.model)
   if(b.look.model!==b.model){
    b.model=b.look.model
    const size=fleetSize(b.model);b.width=min(1.12,max(.82,size.x*.455));b.length=size.z*.5
   }
  }
  b.at=new T.Vector3(b.x,b.y??0,b.z);b.row=rows.length;rows.push(b)
 }
 function build(){
  const count=new Map()
  for(const b of rows)count.set(b.model,(count.get(b.model)||0)+1)
  for(const [model,n] of count)bays.set(model,[0,1,2,3,4].map(l=>batch(model,l,n,'Parked cars',false)))
  for(const m of bays.values().next().value)m.userData.warm=true
  for(const set of bays.values())for(const mesh of set){
   const block={mesh,last:[],lights:[],count:0,changed:false}
   parkingBatches.push(block);mesh.userData.parkingIndex=parkingBatches.length-1
  }
  discs=new T.InstancedMesh(blob.geometry,blob.material,max(1,rows.length))
  discs.name='Parked shadows';discs.frustumCulled=false
  rows.forEach((b,i)=>discs.setMatrixAt(i,foot(b.model,b.matrix)))
  scene.add(discs)
  // One caster per 64 m cell from the third level, drawn slightly smaller
  // than the car so the body never lies in the shadow of its own proxy.
  const group=new Map()
  for(const b of rows){
   const k=floor(b.x/64)*4096+floor(b.z/64)
   if(!group.has(k))group.set(k,[])
   group.get(k).push(b)
  }
  // Corners that share a place move together, or the inset opens every hard edge into a slit.
  const soft=new Map(),inward=model=>{
   let out=soft.get(model);if(out)return out
   const g=store.get(model)[2],p=g.attributes.position,q=g.attributes.normal,sum=new Map(),keys=[]
   for(let i=0;i<p.count;i++){
    const k=keys[i]=Math.round(p.getX(i)*500)+','+Math.round(p.getY(i)*500)+','+Math.round(p.getZ(i)*500)
    let s=sum.get(k);if(!s)sum.set(k,s=[0,0,0]);s[0]+=q.getX(i);s[1]+=q.getY(i);s[2]+=q.getZ(i)
   }
   for(const s of sum.values()){const l=Math.hypot(...s)||1;s[0]/=l;s[1]/=l;s[2]/=l}
   // Identical models share one inset shape. Keep doubles until the world transform.
   const h=g.attributes.hub
   out=new Float64Array(p.count*3)
   for(let i=0;i<p.count;i++){
    const normal=sum.get(keys[i]),inset=h.getY(i)>10?0:.055
    out[3*i]=p.getX(i)-inset*normal[0]
    out[3*i+1]=p.getY(i)-inset*normal[1]
    out[3*i+2]=p.getZ(i)-inset*normal[2]
   }
   soft.set(model,out);return out
  }
  const extent=new T.Box3()
  for(const list of group.values()){
   const x0=floor(list[0].x/64)*64,z0=floor(list[0].z/64)*64
   parkingBlocks.push({list,x0,z0,x1:x0+64,z1:z0+64})
   const bounds=new T.Box3(),forms=[]
   let corners=0,points=0
   for(const b of list){
    const g=store.get(b.model)[2]
    byRow[b.row]=bays.get(b.model)
    b.cast=cells.length
    forms.push({b,p:inward(b.model),ix:g.index.array})
    corners+=g.attributes.position.count;points+=g.index.count
    // Allow for the inset and rounding, without visiting the entire cell twice.
    bounds.union(extent.copy(g.boundingBox).expandByScalar(.056).applyMatrix4(b.matrix))
   }
   const places=()=>{
    const P=new Float32Array(corners*3)
    let n=0
    for(const {b,p} of forms){
     const e=b.matrix.elements
     for(let i=0;i<p.length;i+=3){
      const x=p[i],y=p[i+1],z=p[i+2]
      P[n++]=e[0]*x+e[4]*y+e[8]*z+e[12]
      P[n++]=e[1]*x+e[5]*y+e[9]*z+e[13]
      P[n++]=e[2]*x+e[6]*y+e[10]*z+e[14]
     }
    }
    return P
   }
   const Index=corners>65535?Uint32Array:Uint16Array
   const triangles=()=>{
    const I=new Index(points);let n=0,m=0
    for(const {b,p,ix} of forms){
     if(b.uncast)m+=ix.length;else for(let i=0;i<ix.length;i++)I[m++]=n+ix[i]
     n+=p.length/3
    }
    return I
   }
   // Allocate on first upload, and rebuild on context restoration.
   const positions=leanAttribute(new T.BufferAttribute(new Float32Array(0),3),places)
   const indices=leanAttribute(new T.BufferAttribute(new Index(0),1),triangles)
   positions.count=corners;indices.count=points;positions.free();indices.free()
   const geo=new T.BufferGeometry().setAttribute('position',positions).setIndex(indices)
   geo.boundingBox=bounds;geo.boundingSphere=bounds.getBoundingSphere(new T.Sphere())
   const mesh=new T.Mesh(geo,caster)
   mesh.name='Parked casters';mesh.castShadow=true;mesh.matrixAutoUpdate=false
   mesh.userData.status='estimated'
   // Present in the shadow maps only. The colour pass gets an empty range.
   geo.setDrawRange(0,0)
   mesh.onBeforeShadow=()=>geo.setDrawRange(0,Infinity)
   mesh.onAfterShadow=()=>geo.setDrawRange(0,0)
   scene.add(mesh);cells.push(mesh)
  }
 }
 const caster=new T.MeshBasicMaterial({colorWrite:false,depthWrite:false})
 function show(b,on){
  // A car that was hit leaves its bay, its shadow and its caster.
  if(!discs||b.cast===undefined)return
  discs.setMatrixAt(b.row,on?foot(b.model,b.matrix):zero);discs.instanceMatrix.needsUpdate=true
  b.uncast=!on;cells[b.cast].geometry.index.renew()
  // The cached sun shadow of this bay is out of date.
  ;(scene.userData.shadowDirty??=[]).push(new T.Box3().setFromCenterAndSize(b.at,new T.Vector3(14,5,14)))
 }
 function draw(cam,view){
  if(!rows.length)return
  if(!discs)build()
  frame++
  const p=cam.position,zoom=max(.6,cam.projectionMatrix.elements[5]/1.73)*reduced
  const far=(scene.userData.webBudget?260:560)**2,hidden=scene.userData.parkedHidden
  for(const batch of parkingBatches){batch.count=0;batch.changed=false}
  for(const block of parkingBlocks){
   const dx=max(0,block.x0-p.x,p.x-block.x1),dz=max(0,block.z0-p.z,p.z-block.z1)
   if(dx*dx+dz*dz>far)continue
   for(const b of block.list){
    const i=b.row
    if(b.disabled)continue
    const x=b.at.x-p.x,y=b.at.y-p.y,z=b.at.z-p.z,d2=x*x+y*y+z*z
    if(d2>far||!view.vehicle(b.at))continue
    // The depth readback answers slowly. Ask for each car every fourth frame.
    if(d2>1600){
     if((i+frame&3)===0||b.asked===undefined||frame-b.asked>5){b.asked=frame;b.covered=!!hidden?.(b.at,cam)}
     if(b.covered)continue
    }else b.covered=false
    b.lod=levelAt(d2,b.lod,zoom)
    const set=byRow[i],mesh=set[b.lod]
    // b.lit is the lamp value of an owner who leaves the lamps on (the car meet).
    const on=b.lit?b.lit.value:0
    // Stable slots cost a pointer comparison instead of rewriting 24 floats.
    line(parkingBatches[mesh.userData.parkingIndex],b,on)
    if(left(mesh))line(parkingBatches[standIn(set,b.lod).userData.parkingIndex],b,on)
   }
  }
  for(const batch of parkingBatches){
   const {mesh,count}=batch
   mesh.count=count
   if(!batch.changed){mesh.visible=count>0||warm>0&&!!mesh.userData.warm;continue}
   send(mesh)
  }
 }
 return {moving,park,draw,show,rows,names}
}
export function fleetSize(model){
 const g=store.get(model)[0],b=g.boundingBox,a=g.userData.axles,front=min(...a.map(p=>p.z)),rear=max(...a.map(p=>p.z))
 return {x:b.max.x-b.min.x,y:b.max.y-b.min.y,z:b.max.z-b.min.z,radius:abs(a[0]?.y||.31),base:rear-front,mid:(front+rear)*.5,hypot:hypot(b.max.x,b.max.z)}
}
