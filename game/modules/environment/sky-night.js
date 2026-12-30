import * as T from 'three'
import {STARS,readStars} from './sky-stars.js'
import {starFrame} from './sky-astro.js'

// The night sky above Živinice: 7080 catalogued stars at their true places, the Milky Way
// along the true galactic plane and the moon as a ball that the sun lights from where it
// stands, so its phase is right by itself.
//
// The stars lie in a small picture of 256x256 cells over the whole sphere (octahedral
// map), one star in a cell: place inside the cell, brightness, colour. A pixel looks into
// the four cells around it. That keeps every star a sharp point at any screen size, and
// clouds drawn afterwards cover them.
const CELLS=256
const octa=(x,y,z)=>{const s=1/(Math.abs(x)+Math.abs(y)+Math.abs(z));x*=s;y*=s;z*=s
 return z>=0?[x,y]:[(1-Math.abs(y))*(x>=0?1:-1),(1-Math.abs(x))*(y>=0?1:-1)]}
export function starCells(list=readStars(STARS)){
 const data=new Uint8Array(CELLS*CELLS*4);let kept=0
 for(const [ra,dec,mag,bv] of list){
  const c=Math.cos(dec),[a,b]=octa(c*Math.cos(ra),c*Math.sin(ra),Math.sin(dec)),x=(a*.5+.5)*CELLS,y=(b*.5+.5)*CELLS
  const i=Math.min(CELLS-1,Math.floor(x)),j=Math.min(CELLS-1,Math.floor(y)),o=(j*CELLS+i)*4
  if(data[o+2])continue // brightest first, a fainter neighbour in the same cell is lost
  data[o]=Math.round((x-i)*255);data[o+1]=Math.round((y-j)*255);data[o+2]=Math.max(1,255-Math.round((mag+1.6)*30));data[o+3]=Math.max(0,Math.min(255,Math.round((bv+.4)*100)));kept++
 }
 return {data,kept}
}
export function starMap(){
 let data=new Uint8Array(CELLS*CELLS*4)
 try{data=starCells().data}catch(e){console.error('[sky]',e)}
 const map=new T.DataTexture(data,CELLS,CELLS,T.RGBAFormat,T.UnsignedByteType)
 map.minFilter=map.magFilter=T.NearestFilter;map.needsUpdate=true;map.name='Stars'
 return {starCell:{value:map},skyTurn:{value:turnSky(new T.Matrix3(),1.2)},moonDir:{value:new T.Vector3(0,-1,0)},wander:{value:Array.from({length:5},()=>new T.Vector4(0,0,-1,9))}}
}
export function turnSky(m,sidereal){const r=starFrame(sidereal).flat();return m.set(...r)}

export function setPlanets(slots,list){list?.forEach((p,k)=>slots[k]?.set(...p.at,p.mag))}

export const skyUp={pars:`
  uniform sampler2D starCell;
  uniform mat3 skyTurn;
  uniform vec3 moonDir;
  uniform vec4 wander[5];
  float noise3(vec3 x);
  float soft3(vec3 x);
  vec3 starTint(float bv){
   return bv<.4?mix(vec3(.62,.75,1.),vec3(.93,.95,1.),clamp((bv+.3)/.7,0.,1.)):mix(vec3(1.,.96,.88),vec3(1.,.62,.34),clamp((bv-.4)/1.3,0.,1.));
  }
  // Stars and the Milky Way. pixel: size of a pixel in radians, h: sine of the height.
  vec3 heavens(vec3 d,float pixel,float h){
   vec3 e=d*skyTurn,a=abs(e);
   vec3 o=e/(a.x+a.y+a.z);
   if(o.z<0.)o.xy=(1.-abs(o.yx))*vec2(o.x>=0.?1.:-1.,o.y>=0.?1.:-1.);
   vec2 at=(o.xy*.5+.5)*${CELLS}.,base=floor(at-.5);
   // Light of a low star is spread and lost on the long way through the air.
   float air=exp(-.16/max(h,.035)),wide=max(pixel,.00042);
   vec3 sum=vec3(0.);
   for(int k=0;k<4;k++){
    vec2 cell=base+vec2(k&1,k>>1);
    if(cell.x<0.||cell.y<0.||cell.x>${CELLS-1}.||cell.y>${CELLS-1}.)continue;
    vec4 t=texelFetch(starCell,ivec2(cell),0);
    if(t.z<=0.)continue;
    vec2 p=(cell+t.xy)/${CELLS/2}.-1.;
    vec3 s=vec3(p,1.-abs(p.x)-abs(p.y));
    if(s.z<0.)s.xy=(1.-abs(s.yx))*vec2(s.x>=0.?1.:-1.,s.y>=0.?1.:-1.);
    s=normalize(s);
    float mag=(1.-t.z)*8.5-1.6,r=length(s-e)/wide;
    // The eye packs five magnitudes, a factor of 100, into about 15.
    float power=2.7*pow(10.,-.235*mag);
    float blink=1.-.30*exp(-h*3.2)*(.5+.5*sin(clock*(5.+9.*t.x)+t.y*40.));
    float disc=exp(-r*r*1.15)+.035*smoothstep(2.2,-.5,mag)*exp(-r*.55);
    sum+=starTint(t.w*2.55-.4)*power*disc*blink;
   }
   // Planets stand calm: they are small discs, not points, and do not twinkle.
   for(int k=0;k<5;k++){
    float r=length(wander[k].xyz-e)/wide;
    if(r>7.)continue;
    float mag=wander[k].w,power=2.7*pow(10.,-.235*max(mag,-4.));
    vec3 hue=k==0?vec3(1.,.90,.80):k==1?vec3(1.,.98,.90):k==2?vec3(1.,.60,.36):k==3?vec3(1.,.93,.80):vec3(1.,.88,.62);
    sum+=hue*power*(exp(-r*r*.85)+.030*exp(-r*.6));
   }
   // The Milky Way. North pole of the galaxy at 192.86, 27.13, its middle in Sagittarius.
   const vec3 pole=vec3(-.8677,-.1981,.4560),mid=vec3(-.0549,-.8734,-.4838);
   float up=dot(e,pole),in_=dot(e,mid);
   float body=exp(-up*up*26.)*(.42+.58*smoothstep(-1.,1.,in_)+.7*exp(-(1.-in_)*5.));
   if(body>.02){
    float cloud_=.55*soft3(e*17.+3.)+.29*soft3(e*37.)+.16*soft3(e*83.);
    float rift=smoothstep(.40,.66,.6*soft3(e*13.+11.)+.4*soft3(e*31.+5.))*exp(-up*up*150.)*smoothstep(-.35,.5,in_);
    body*=smoothstep(.22,.78,cloud_)*(1.-.78*rift);
    sum+=body*mix(vec3(.050,.056,.076),vec3(.086,.074,.066),exp(-(1.-in_)*4.));
   }
   // Moonlight and the lamps of the town hide the faint ones near the horizon.
   return sum*air;
  }
  // The moon hangs in the day sky too, pale. It is drawn 1.5 times as large as it is.
  vec3 moonOver(vec3 col,vec3 d,float clear,float pixel){
   float c=dot(d,moonDir);
   if(moonDir.y<-.03||c<.93)return col;
   vec3 side=normalize(cross(vec3(0.,1.,0.),moonDir)),top=cross(moonDir,side);
   float full=.5-.5*dot(star,moonDir),off=length(d-moonDir);
   col+=clear*night*full*full*vec3(.62,.74,1.)*(.020*exp(-off*17.)+.055*exp(-off*70.));
   const float R=.0068;
   vec2 q=vec2(dot(d,side),dot(d,top))/R;float r=length(q),edge=pixel/R;
   if(r>1.+edge)return col;
   float z=sqrt(max(0.,1.-min(r*r,1.)));
   vec3 n=normalize(side*q.x+top*q.y-moonDir*z);
   float lit=smoothstep(-.03,.16,dot(n,star));
   // Seas and rays, always the same face.
   vec3 s=vec3(q,z)*2.1;
   float sea=smoothstep(.46,.60,.64*soft3(s+vec3(21.3,4.1,7.7))+.36*soft3(s*2.3+vec3(3.,9.,1.)));
   float grain=soft3(s*7.+2.);
   vec3 face=vec3(1.,.965,.90)*mix(1.,.56,sea)*(.86+.24*grain);
   float rise=smoothstep(-.012,.02,d.y),show=mix(.36,1.55,night);
   vec3 low=mix(vec3(1.,.60,.34),vec3(1.),smoothstep(0.,.24,d.y));
   vec3 disc=face*low*(lit*show+.010*night);
   return mix(col,col*(1.-.9*night)+disc,smoothstep(1.+edge,1.-edge,r)*rise*clear);
  }
`}
