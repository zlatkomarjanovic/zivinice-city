// Every street lamp of the town in one data picture. A surface looks up the up to
// eight lamps around its own place, so the light does not depend on where the viewer
// stands and no lamp goes out because eight others are nearer.
//
// Texels 0 to 511 by 0 to 511: one cell of 16 m, eight lamp numbers, two to a channel.
// From row 512: one texel per lamp with place, height above the ground and strength.
export const SIDE=512,CELL=16,REACH=28,SLOTS=8,ROWS=16
// Rank lamps for the eight lookups by the ground irradiance of the same cutoff optic.
const ramp=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
export const spread=(d,h)=>{
 const r2=h*h+d*d,y=h/Math.sqrt(Math.max(1,r2)),e=Math.max(0,1-(d/REACH)**4)
 return e*e*ramp((y-.29)/.34)*(1+.82*(1-ramp((y-.55)/.43)))*h*h*y/Math.max(1,r2)
}
export function lampField(lamps,data=new Float32Array(SIDE*(SIDE+ROWS)*4)){
 data.fill(0)
 const cells=new Map(),count=Math.min(lamps.length,SIDE*ROWS-1)
 for(let i=0;i<count;i++){
  const {x,y,z,h,power=1}=lamps[i],id=i+1
  data.set([x,y,z,Math.round(Math.max(2,Math.min(60,h))*16)+Math.max(.001,Math.min(.999,power*.5))],(SIDE*SIDE+id)*4)
  const lo=v=>Math.max(0,Math.floor((v-REACH)/CELL)+SIDE/2),hi=v=>Math.min(SIDE-1,Math.floor((v+REACH)/CELL)+SIDE/2)
  for(let v=lo(z);v<=hi(z);v++)for(let u=lo(x);u<=hi(x);u++){
   const cx=(u-SIDE/2)*CELL,cz=(v-SIDE/2)*CELL,dx=Math.max(cx-x,0,x-cx-CELL),dz=Math.max(cz-z,0,z-cz-CELL),d=Math.hypot(dx,dz)
   if(d>=REACH)continue
   const k=v*SIDE+u;if(!cells.has(k))cells.set(k,[])
   cells.get(k).push([spread(d,h)*power,id])
  }
 }
 let dropped=0
 for(const [k,list] of cells){
  list.sort((a,b)=>b[0]-a[0]);dropped=Math.max(dropped,list[SLOTS]?.[0]||0)
  for(let i=0;i<Math.min(SLOTS,list.length);i++)data[k*4+(i>>1)]+=list[i][1]*(i&1?4096:1)
 }
 return {data,count,dropped}
}
export const lampGLSL=`
 uniform highp sampler2D lampGrid;
 // The lamp numbers of this place. A number of 0 ends the list.
 vec4 zvLampCell(vec2 xz){
  ivec2 at=ivec2(floor(xz/${CELL}.))+${SIDE/2};
  if(any(lessThan(at,ivec2(0)))||any(greaterThanEqual(at,ivec2(${SIDE}))))return vec4(0.);
  return texelFetch(lampGrid,at,0);
 }
 // Place in xyz, strength in w, height above the ground in h.
 vec4 zvLamp(vec4 cell,int i,out float h){
  float two=cell[i>>1],high=floor(two/4096.),id=(i&1)==1?high:two-high*4096.;
  h=1.;
  if(id<.5)return vec4(0.);
  int k=int(id+.5);
  vec4 l=texelFetch(lampGrid,ivec2(k%${SIDE},${SIDE}+k/${SIDE}),0);
  h=floor(l.w)/16.;l.w=2.*fract(l.w);
  return l;
 }
 // Light on a surface with normal n, to = way to the lamp.
 float zvLampLight(vec3 to,vec3 n,float h){
  float d=length(to.xz),e=max(0.,1.-pow(d/${REACH}.,4.));
  float r=max(1.,length(to));vec3 L=to/r;
  // Full cutoff optic with a broad off-axis lobe, attenuated by range.
  float cone=smoothstep(.29,.63,L.y);
  float throwGain=1.+.82*(1.-smoothstep(.55,.98,L.y));
  float range=h*h/max(.55*h*h+1.,r*r);
  return e*e*cone*throwGain*range*max(0.,dot(n,L));
 }`
