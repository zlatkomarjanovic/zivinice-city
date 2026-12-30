// One occupied 768 x 384 slice. No extra sampler or GPU texture for the web profile.
// Continuous planes, rather than independent tiles, avoid seams at 64 m boundaries.
export function districtProbes(T,raw,start,plane,undelta){
 if(raw.length!==start+132+28*12288||new DataView(raw.buffer,raw.byteOffset+start).getUint32(0,true)!==0x314c5642)return null
 const f=new DataView(raw.buffer,raw.byteOffset+start+4),read=i=>f.getFloat32(i*4,true)
 const sun=Array.from({length:8},(_,i)=>new T.Vector3(read(8+i*3),read(9+i*3),read(10+i*3)))
 const level=new T.Vector3(read(0),read(1),read(2))
 let ptr=start+132
 for(let group=0;group<3;group++){
  const cols=group===2?8:16, layers=group===2?24:3
  for(let tile=0;tile<28;tile++)for(let layer=0;layer<layers;layer++){
   const x=((group===2?layer:group*3+layer)*4+tile%4)*cols
   const y=(group===2?112:0)+Math.floor(tile/4)*cols
   for(let j=0;j<cols;j++){
    const k=((y+j)*768+x)*4
    plane.set(raw.subarray(ptr,ptr+4*cols),k)
    undelta(plane.subarray(k,k+4*cols),4*cols)
    ptr+=4*cols
   }
  }
 }
 const mix=new T.Vector3(),last=new T.Vector3(9,9,9)
 function aim(dir){
  if(!dir||last.distanceToSquared(dir)<1e-10)return
  last.copy(dir)
  let i=0,j=1,a=-2,b=-2
  for(let k=0;k<sun.length;k++){
   const d=dir.dot(sun[k])
   if(d>a){b=a;j=i;a=d;i=k}else if(d>b){b=d;j=k}
  }
  const weight=v=>Math.max(v,0)**24+.00001
  mix.set(i*96,j*96,weight(b)/(weight(a)+weight(b)))
 }
 return {aim,uniforms:{bvSun:{value:mix},bvHeight:{value:level}}}
}
export const districtGLSL=`
 uniform vec3 bvSun,bvHeight;
 vec4 bvProbe(vec2 uv,float dx,float f){
  vec3 p=vec3(uv/vec2(768.,384.),6.5/7.);
  vec4 a=textureLod(daylightGrid,p,0.);
  if(f<.001)return a;
  return mix(a,textureLod(daylightGrid,p+vec3(dx/768.,0.,0.),0.),f);
 }
 float bvSky(vec4 a,vec4 b,vec3 n){
  return dot(n*n,vec3(n.x>0.?a.x:a.y,n.y>0.?b.x:b.y,n.z>0.?a.z:a.w));
 }
 float bvBounce(vec4 v,vec3 n){
  float m=v.y*v.y;
  vec2 bias=(v.zw-.5)*sign(n.xz);
  return max(0.,1.2*dot(n*n,vec3(m+bias.x,n.y<0.?v.x*v.x:m*.6,m+bias.y)));
 }
 void districtGI(vec3 p,vec3 n,vec3 v,vec3 sun,vec3 sunCol,vec3 albedo,float fine,inout float sky,inout float spec,inout vec3 bounce){
  vec2 d=p.xz-vec2(94.635,-437.2);
  vec2 st=vec2(dot(d,vec2(.35925,.93324)),dot(d,vec2(.93324,-.35925)));
  float w=1.-smoothstep(0.,26.,max(abs(st.x-39.)-130.,abs(st.y)-33.));
  w*=smoothstep(4.,16.,p.x)*(1.-smoothstep(81.,139.,length(cameraPosition.xz-p.xz)));
  if(w<.001||p.y>48.)return;
  float h=p.y-groundY(p.xz);
  w*=bounceGain*(1.-smoothstep(11.,24.,h))*(1.-smoothstep(.55,.92,n.y)*smoothstep(3.4,5.6,h));
  if(w<.001)return;
  float lv=clamp((h-bvHeight.x)/(bvHeight.y-bvHeight.x),0.,1.)+clamp((h-bvHeight.y)/(bvHeight.z-bvHeight.y),0.,1.);
  float l=min(1.,floor(lv)),f=lv-l;
  vec2 g=p.xz+vec2(0.,640.);
  vec2 t=g*.25+vec2(l*64.,0.);
  vec4 a=bvProbe(t,64.,f),b=bvProbe(t+vec2(192.,0.),64.,f);
  sky=mix(sky,bvSky(a,b,n),w*(1.-.62*fine));
  spec=mix(spec,bvSky(a,b,reflect(-v,n)),w*(1.-.58*fine));
  vec2 u=g*.125+vec2(l*32.,112.);
  float e=0.;
  if(nightAmount<.995){
   e=bvBounce(bvProbe(u+vec2(bvSun.x,0.),32.,f),n);
   if(bvSun.z>.012)e=mix(e,bvBounce(bvProbe(u+vec2(bvSun.y,0.),32.,f),n),bvSun.z);
  }
  vec3 tint=vec3(b.z*2.,1.,b.w*2.);
  tint/=max(.59,dot(tint,vec3(.3,.59,.11)));
  float match=smoothstep(.62,.96,dot(sun,normalize(vec3(475.,465.,355.))));
  bounce=mix(bounce,bounce*(.15+.39*match)+albedo*sunCol*e*tint*.34*(1.-nightAmount*.94),w);
 }
`
