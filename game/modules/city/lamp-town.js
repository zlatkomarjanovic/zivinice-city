// Every lamp of the town in one data picture that all lit materials read (daylight.js):
// street lamps, lanterns, lamps on walls and canopies, rooms, shop windows and, written
// again every frame by lamp-live.js, the lights of cars and the bodies that stand in the
// way. One sampler for all of it, because the town shader has none to spare.
//
// A pixel asks the cell of its own place for the lamps that reach it (a clustered list,
// flat, since lamps stand on the ground). So the light does not depend on where the viewer
// stands and no lamp goes out because others are nearer.
//
// Rows of W texels, RGBA32F, read with texelFetch only:
//   0 to 255    cells of 16 m, 512 by 512: first entry of the list, number of lamps
//   256 to 259  the living part (lamp-live.js)
//   LAMPS       three texels a lamp: place and reach / colour and kind / axis, width, walls
//   LISTS       numbers of lamps, four to a texel, the strongest first
//   WALLS       96 directions a lamp: how far the first house stands and how high it is
//
// Kinds. The strength is the light on level ground right below, colour times height squared:
//   0 road      flat head over a road. Wide along the kerb, short to the houses behind it,
//               nothing above the horizontal (after IES type II and III, full cutoff)
//   1 lantern   opal or clear glass all round, dark in the shade of its own foot
//   2 strip     shop window, tail lamps: a lit rectangle that shines to one side
//   3 beam      two low beams with a flat upper edge that rises on the right
//   4 room      the lamps that modules place with addFixture. They may burn by day
export const W=1024,SIDE=512,CELL=16,REACH=30,BINS=96
export const LIVE=256,LAMPS=260,MOST=6100,LISTS=LAMPS+Math.ceil(MOST*3/W),WALLS=LISTS+72,ROWS=704
export const ROAD=0,LANTERN=1,STRIP=2,BEAM=3,ROOM=4
export const PLACES=Math.floor((ROWS-WALLS)*W/BINS)
const DEEP=28 // more lamps than this in one cell are not looked at

// Colours of lamps in linear light, all of the same brightness. A camera at night is set
// between the two, so sodium stays orange and a cool diode is only a little blue.
const even=c=>{const y=.2126*c[0]+.7152*c[1]+.0722*c[2];return c.map(v=>v/y)}
export const TINT={
 sodium:even([1,.50,.115]),     // high pressure sodium, about 2100 K
 warm:even([1,.735,.43]),       // 2700 to 3000 K
 neutral:even([1,.87,.70]),     // 4000 K
 cool:even([.93,.96,1]),        // 5500 K, headlights of new cars
 halogen:even([1,.80,.55])      // 3200 K
}
// Share of the light on the ground at u heights along the road and v across it (v to the
// street). The same numbers as zvRoad below.
export const pool=(u,v)=>{const a=u/2.5,b=v>0?v/2.25:v/1.25,f=Math.max(0,1-a*a-b*b);return f*f*(1+.35*Math.min(1,a*a*3))}

// ---- houses in the way --------------------------------------------------------------
// Angle without a sine: 0 east, 1 south, 2 west, 3 north, even steps on the sides of a
// square stood on its corner. The inverse of the distance |x|+|z| to a straight wall runs
// along a straight line over it, so two neighbours give the wall between them exactly.
export const turnOf=(x,z)=>{const s=Math.abs(x)+Math.abs(z)||1,t=z/s;return x>=0?(z>=0?t:4+t):2-t}
export const rayOf=a=>{const q=Math.floor(a)&3,t=a-Math.floor(a);return q===0?[1-t,t]:q===1?[-t,1-t]:q===2?[t-1,-t]:[t,t-1]}
const RAYS=Array.from({length:BINS},(_,k)=>rayOf(k*4/BINS))
const holds=(p,x,z)=>{let on=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const [ax,az]=p[i],[bx,bz]=p[j];if(az>z!==bz>z&&x<(bx-ax)*(z-az)/(bz-az)+ax)on=!on}return on}
export function wallMap(){
 const grid=new Map(),line=[],shapes=[]
 // points: footprint, top: height of the roof above the sea.
 function add(points,top){
  const id=shapes.push(points)-1,n=points.length
  for(let i=0;i<n;i++){
   const [ax,az]=points[i],[bx,bz]=points[(i+1)%n],k=line.length/6
   if(Math.hypot(bx-ax,bz-az)<.05)continue
   line.push(ax,az,bx,bz,top,id)
   for(let i=Math.floor(Math.min(ax,bx)/32);i<=Math.floor(Math.max(ax,bx)/32);i++)for(let j=Math.floor(Math.min(az,bz)/32);j<=Math.floor(Math.max(az,bz)/32);j++){
    const c=i*4096+j;if(!grid.has(c))grid.set(c,[]);grid.get(c).push(k)
   }
  }
 }
 const hits=Array.from({length:BINS},()=>[]),stamp=[]
 let round=0
 function near(x,z,reach,visit){
  round++
  for(let i=Math.floor((x-reach)/32);i<=Math.floor((x+reach)/32);i++)for(let j=Math.floor((z-reach)/32);j<=Math.floor((z+reach)/32);j++)for(const k of grid.get(i*4096+j)||[]){
   if(stamp[k]===round)continue
   stamp[k]=round;const o=k*6,ax=line[o]-x,az=line[o+1]-z,bx=line[o+2]-x,bz=line[o+3]-z,dx=bx-ax,dz=bz-az,t=Math.max(0,Math.min(1,-(ax*dx+az*dz)/(dx*dx+dz*dz)))
   const d=Math.hypot(ax+t*dx,az+t*dz);if(d<reach)visit(ax,az,bx,bz,line[o+4],line[o+5],d,t)
  }
 }
 // What a lamp at x, y, z sees of the houses. own: false takes no notice of the house whose
 // footprint it hangs in (a canopy, a soffit). Null when nothing stands within reach.
 function around(x,y,z,reach=REACH,own=false,out=new Float32Array(BINS*4)){
  for(const h of hits)h.length=0
  const inside=new Map();let any=false
  near(x,z,reach,(ax,az,bx,bz,roof,id)=>{
   if(!own){if(!inside.has(id))inside.set(id,holds(shapes[id],x,z));if(inside.get(id))return}
   const top=roof-y,cross=ax*bz-az*bx;if(Math.abs(cross)<1e-4)return
   let lo=turnOf(cross>0?ax:bx,cross>0?az:bz),hi=turnOf(cross>0?bx:ax,cross>0?bz:az);if(hi<lo)hi+=4
   if(hi-lo>2.01)return
   const nx=bz-az,nz=ax-bx,c=nx*ax+nz*az
   for(let k=Math.ceil(lo*BINS/4-1e-6);k<=Math.floor(hi*BINS/4+1e-6);k++){
    const b=(k%BINS+BINS)%BINS,[rx,rz]=RAYS[b],inv=(nx*rx+nz*rz)/c
    if(inv>1/90&&inv<20){hits[b].push(inv,top);any=true}
   }
  })
  if(!any)return null
  for(let b=0;b<BINS;b++){
   const h=hits[b],o=b*4;let first=-1
   for(let i=0;i<h.length;i+=2)if(first<0||h[i]>h[first])first=i
   if(first<0){out[o]=out[o+2]=0;out[o+1]=out[o+3]=NaN;continue}
   out[o]=h[first];out[o+1]=h[first+1]
   // Of all that stands behind, the roof that throws the longest shadow.
   let next=-1;for(let i=0;i<h.length;i+=2)if(i!==first&&(next<0||h[i]*h[i+1]>h[next]*h[next+1]))next=i
   if(next<0)next=first
   out[o+2]=h[next];out[o+3]=h[next+1]
  }
  // Where the way is free the height is that of the next house, for the soft edge.
  const fill=[]
  for(const c of [1,3])for(let b=0;b<BINS;b++)if(Number.isNaN(out[b*4+c]))for(let d=1;d<=BINS/2;d++){
   const p=out[((b+d)%BINS)*4+c],q=out[((b-d+BINS)%BINS)*4+c]
   if(p===p||q===q){fill.push(b*4+c,p===p&&q===q?Math.max(p,q):p===p?p:q);break}
  }
  for(let i=0;i<fill.length;i+=2)out[fill[i]]=fill[i+1]
  return out
 }
 return {add,around,near,holds:(id,x,z)=>holds(shapes[id],x,z),get blocks(){return shapes.length}}
}
// The same question as zvWall in the shader, for tests and for the page. dx, dy, dz: from
// the lamp to the point.
export function wallSeen(data,at,dx,dy,dz){
 const s=Math.abs(dx)+Math.abs(dz);if(s<.4)return 1
 const u=turnOf(dx,dz)*BINS/4,i=Math.floor(u),f=u-i,A=at+(i%BINS)*4,B=at+((i+1)%BINS)*4,r=Math.hypot(dx,dz)
 const ramp=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)}
 let open=1
 for(const c of [0,2]){const q=Math.max(s*(data[A+c]+(data[B+c]-data[A+c])*f),1e-4),top=data[A+c+1]+(data[B+c+1]-data[A+c+1])*f
  open*=1-ramp(.35,1.3,r*(1-1/Math.max(q,1)))*(1-ramp(-.35,.25,dy/q-top))}
 return open
}

// ---- the picture --------------------------------------------------------------------
export const emptyField=()=>new Float32Array(W*ROWS*4)
export function write(data,k,l){
 const o=k*4
 data[o]=l.x;data[o+1]=l.y;data[o+2]=l.z;data[o+3]=l.reach
 data[o+4]=l.rgb[0];data[o+5]=l.rgb[1];data[o+6]=l.rgb[2];data[o+7]=l.kind+Math.max(0,Math.min(.999,l.extra||0))
 data[o+8]=l.ax||0;data[o+9]=l.az||0;data[o+10]=l.wide||0;data[o+11]=l.wall||0
}
// Writes cells, lamps and lists. lamps: {x,y,z,reach,rgb,kind,extra,ax,az,wide,wall}
export function lampField(lamps,data=emptyField()){
 data.fill(0,0,LIVE*W*4);data.fill(0,LAMPS*W*4,WALLS*W*4)
 const cells=new Map(),count=Math.min(lamps.length,MOST-1)
 for(let i=0;i<count;i++){
  const l=lamps[i],id=i+1,r=l.reach,m=l.rgb[0]*.21+l.rgb[1]*.72+l.rgb[2]*.07
  l.id=id;write(data,LAMPS*W+id*3,l)
  const lo=v=>Math.max(0,Math.floor((v-r)/CELL)+SIDE/2),hi=v=>Math.min(SIDE-1,Math.floor((v+r)/CELL)+SIDE/2)
  for(let v=lo(l.z);v<=hi(l.z);v++)for(let u=lo(l.x);u<=hi(l.x);u++){
   const cx=(u-SIDE/2)*CELL,cz=(v-SIDE/2)*CELL,d=Math.hypot(Math.max(cx-l.x,0,l.x-cx-CELL),Math.max(cz-l.z,0,l.z-cz-CELL))
   if(d>=r)continue
   const k=v*SIDE+u;let c=cells.get(k);if(!c)cells.set(k,c=[])
   c.push([m*(1-(d/r)**2)**2/(12+d*d),id])
  }
 }
 let at=LISTS*W,dropped=0,longest=0;const end=WALLS*W
 for(const [k,list] of cells){
  list.sort((a,b)=>b[0]-a[0]);if(list.length>DEEP)dropped=Math.max(dropped,list[DEEP][0])
  const n=Math.min(DEEP,list.length);longest=Math.max(longest,list.length)
  if(at+Math.ceil(n/4)>end){dropped=1e9;break}
  data[k*4]=at;data[k*4+1]=n
  for(let i=0;i<n;i++)data[at*4+i]=list[i][1]
  at+=Math.ceil(n/4)
 }
 return {data,count,dropped,longest,used:at-LISTS*W}
}

export const lampGLSL=`
 uniform highp sampler2D lampGrid;
 uniform float nightAmount;
 // Most lamps for one pixel, 1 when people and cars throw shadows, 1 when lamps burn here
 // by day, share of the light that the ground gives back.
 uniform vec4 zvLamps;
 uniform vec4 zvLive;      // corner of the living cells in cells of 8 m, 1 when there are any
 vec4 zvTexel(int k){return texelFetch(lampGrid,ivec2(k&${W-1},k>>10),0);}
 // Is the lamp hidden behind a house? v: way from the point to the lamp.
 float zvWall(int row,vec3 v){
  vec2 d=-v.xz;float s=abs(d.x)+abs(d.y);
  if(s<.4)return 1.;
  float t=d.y/s,u=(d.x>=0.?(d.y>=0.?t:4.+t):2.-t)*${BINS/4}.;int i=int(u);
  vec4 w=mix(zvTexel(row+i%${BINS}),zvTexel(row+(i+1)%${BINS}),fract(u));
  vec2 q=max(s*w.xz,1e-4),hid=smoothstep(.35,1.3,length(d)*(1.-1./max(q,1.)))*(1.-smoothstep(-.35,.25,-v.y/q-w.yw));
  return (1.-hid.x)*(1.-hid.y);
 }
 // Soft shadows of people (upright ellipsoids) and cars (boxes). list: up to 12 numbers.
 float zvBodies(vec4 list,vec3 p,vec3 L,float r){
  float free=1.;
  for(int i=0;i<12;i++){
   int id=(int(list[i/3])>>(7*(i%3)))&127;
   if(id==0)break;
   vec4 a=texelFetch(lampGrid,ivec2(512+2*id,${LIVE+2}),0),b=texelFetch(lampGrid,ivec2(513+2*id,${LIVE+2}),0);
   vec3 q=p-a.xyz;
   if(b.w>0.){
    vec2 side=vec2(-b.y,b.x);
    vec3 h=vec3(b.w,a.w*.5-.09,b.z),o=vec3(dot(q.xz,side),q.y-a.w*.5-.09,dot(q.xz,b.xy)),d=vec3(dot(L.xz,side),L.y,dot(L.xz,b.xy));
    if(all(lessThan(abs(o),h+.04)))continue;
    vec3 m=1./(d+vec3(d.x<0.?-1e-4:1e-4,d.y<0.?-1e-4:1e-4,d.z<0.?-1e-4:1e-4)),n=m*o,k=abs(m)*h;
    float in_=max(max(-n.x-k.x,-n.y-k.y),-n.z-k.z),out_=min(min(-n.x+k.x,-n.y+k.y),-n.z+k.z);
    if(out_>0.&&in_<r)free*=1.-smoothstep(0.,.5,out_-max(in_,0.));
   }else{
    vec3 h=vec3(b.z,a.w*.5,b.z),o=(q-vec3(0.,h.y,0.))/h,d=L/h;
    if(dot(o,o)<1.)continue;
    float l=length(d);d/=l;
    float t=-dot(o,d);
    if(t<=0.||t/l>r)continue;
    // The edge gets softer with the way from the body to the ground.
    float soft=min(.75,.14+.16*t/l);
    free*=smoothstep(1.-soft,1.+soft,length(o+d*t));
   }
   if(free<.02)return 0.;
  }
  return free;
 }
 // Light of a road lamp on level ground at a place of its plane, 1 right below.
 float zvRoad(vec2 g,vec2 axis){
  float v=dot(g,axis),u=dot(g,vec2(-axis.y,axis.x))*.4;
  v*=v>0.?${(1/2.25).toFixed(4)}:${(1/1.25).toFixed(4)};
  float f=max(0.,1.-u*u-v*v);
  return f*f*(1.+.35*min(1.,u*u*3.));
 }
 // Light that a lamp sends to a point, the square of the distance taken off already.
 // v: way to the lamp, of a long lamp to its nearest part. wrap: share without a cosine.
 float zvSent(inout vec3 v,float reach,int kind,float extra,vec4 t,out float wrap){
  wrap=0.;
  float r2=max(dot(v,v),.02),e=0.,w=max(0.,1.-r2*r2/(reach*reach*reach*reach));
  if(kind==0){
   float c=v.y*inversesqrt(r2),k=max(c,.27);
   // Glass and housing scatter a little to the sides as well.
   e=(zvRoad(-v.xz/max(v.y,.05),t.xy)*smoothstep(.03,.16,c)/(k*k*k)+.05*smoothstep(-.02,.35,c))/r2;
   wrap=.04;
  }else if(kind==1){
   float c=v.y*inversesqrt(r2);
   e=(smoothstep(-.6,.05,c)*(1.-.5*smoothstep(.93,1.,c))+.05)/r2;
   wrap=.05;
  }else if(kind==2){
   vec2 along=vec2(-t.y,t.x);
   v.xz+=along*clamp(-dot(v.xz,along),-t.z,t.z);
   v.y-=clamp(v.y,-1.,1.)*min(1.,extra*10.);
   r2=max(dot(v,v),.01);
   float ahead=-dot(v.xz,t.xy)*inversesqrt(r2);
   e=max(0.,ahead)*smoothstep(-.02,.25,ahead)/(3.1416*r2+extra*10.);
   w=max(0.,1.-r2*r2/(reach*reach*reach*reach));wrap=.12;
  }else if(kind==3){
   float ahead=-dot(v.xz,t.xy);
   if(ahead<.05)return 0.;
   float side=-dot(v.xz,vec2(-t.y,t.x)),a=max(abs(side)-t.z,0.)/(ahead+.35)*sign(side),up=-v.y/(ahead+.25);
   // Below a level line, which climbs to the right for signs and footways.
   float edge=-.012+.24*clamp(a-.01,0.,.16),below=1.-smoothstep(edge-.012,edge+.012,up),s=(up-edge+.018)/.045;
   float hot=exp(-a*a*26.-s*s),wide=exp(-a*a*4.2-max(edge-up,0.)*3.2);
   e=below*(hot+.30*wide)/(r2+.6)+.0011*exp(-a*a*2.)/(1.+r2*.05);
   wrap=.10;
  }else{
   float c=v.y*inversesqrt(r2+.002),x=max(0.,1.-r2/(reach*reach));
   e=x*x*smoothstep(-.24,.37,c)/(1.+.118*r2);w=1.;wrap=.2;
  }
  return e*w*w;
 }
 // Film of water on the ground: cover and roughness, set by the caller. zvMirror collects
 // the lights of cars in it, zvStreaks below those of the street lamps.
 float zvWater=0.,zvSlick=.3;
 vec3 zvMirror=vec3(0.);
 // Narrow highlight of a small lamp: GGX with the masking left to its flat limit.
 float zvGloss(vec3 L,vec3 V,vec3 n,float rough){
  vec3 h=normalize(L+V);float nh=max(dot(n,h),0.),lh=max(dot(L,h),.1),a=max(.02,rough*rough),k=nh*nh*(a*a-1.)+1.;
  return a*a/(12.566*k*k*lh*lh*(rough+.5));
 }
 // All lamps for one point. shed: diffuse light, shine: highlight before the reflectance.
 // open: 0 deep inside of a house, where no lamp of the street arrives.
 void zvTown(vec3 p,vec3 n,vec3 V,float rough,float open,out vec3 shed,out vec3 shine){
  shed=vec3(0.);shine=vec3(0.);
  ivec2 g=ivec2(floor(p.xz/${CELL}.))+${SIDE/2};
  vec4 cell=vec4(0.),cars=vec4(0.),bodies=vec4(0.);
  if(all(greaterThanEqual(g,ivec2(0)))&&all(lessThan(g,ivec2(${SIDE}))))cell=zvTexel(g.y*${SIDE}+g.x);
  if(zvLive.z>.5){
   ivec2 m=ivec2(floor(p.xz*.125)-zvLive.xy);
   if(all(greaterThanEqual(m,ivec2(0)))&&all(lessThan(m,ivec2(32)))){
    int k=m.y*32+m.x;
    if(nightAmount>.001)cars=texelFetch(lampGrid,ivec2(k,${LIVE}),0);
    if(zvLamps.y>.5)bodies=texelFetch(lampGrid,ivec2(k,${LIVE+1}),0);
   }
  }
  int first=int(cell.x),count=min(int(cell.y),int(zvLamps.x)),most=count+(cars.x>.5?12:0);
  vec4 ids=vec4(0.);
  for(int i=0;i<most;i++){
   int base;
   if(i<count){
    if((i&3)==0)ids=zvTexel(first+(i>>2));
    base=${LAMPS*W}+3*int(ids[i&3]);
   }else{
    int j=i-count,id=(int(cars[j/3])>>(7*(j%3)))&127;
    if(id==0)break;
    base=${(LIVE+2)*W}+3*id;
   }
   vec4 a=zvTexel(base);
   vec3 way=a.xyz-p,v=way;
   if(dot(v,v)>a.w*a.w)continue;
   vec4 c=zvTexel(base+1),t=zvTexel(base+2);
   int kind=int(c.w);float extra=fract(c.w),wrap,on=kind==4?mix(extra,1.,nightAmount):nightAmount*open;
   if(on<.002)continue;
   float e=zvSent(v,a.w,kind,extra,t,wrap)*on,bright=max(c.r,c.g);
   if(e*bright<.0015)continue;
   float r=sqrt(max(dot(v,v),1e-4));vec3 L=v/r;
   float nl=dot(n,L),face=max(0.,nl)*(1.-wrap)+wrap*smoothstep(-.3,.4,nl);
   if(t.w>.5)e*=zvWall(int(t.w),way);
   if(bodies.x>.5&&e*bright*face>.006)e*=zvBodies(bodies,p,L,r);
   vec3 got=c.rgb*e;
   shed+=got*face;
   shine+=got*max(0.,nl)*zvGloss(L,V,n,rough);
   if(i>=count&&zvWater>.03)zvMirror+=got*max(0.,L.y)*zvGloss(L,V,vec3(0.,1.,0.),zvSlick)*(.02+.98*pow(1.-max(V.y,0.),5.));
   // What falls on the ground comes back up: weak from asphalt, strong from snow.
   if(kind<2&&zvLamps.w>.001){
    float h=extra*64.;vec3 w=vec3(v.x,v.y-h,v.z);
    float d2=dot(w,w)+h*h*.4,s=inversesqrt(d2);
    shed+=c.rgb*(on*zvLamps.w*.62*max(0.,.04-w.y*s)*max(0.,.25+.75*dot(n,w)*s)/d2);
   }
  }
 }
 // Lamps mirrored in a film of water. The mirror image of a far lamp lies near the eye, so
 // this asks the cell where the mirrored ray passes the height of the lamps.
 vec3 zvStreaks(vec3 p,vec3 n,vec3 V,float rough){
  vec3 R=reflect(-V,n);vec2 far=p.xz+R.xz*min(7.5/max(R.y,.03),130.);
  ivec2 g=ivec2(floor(far/${CELL}.))+${SIDE/2};
  if(any(lessThan(g,ivec2(0)))||any(greaterThanEqual(g,ivec2(${SIDE}))))return vec3(0.);
  vec4 cell=zvTexel(g.y*${SIDE}+g.x),ids=vec4(0.);
  vec3 sum=vec3(0.);
  int count=min(int(cell.y),8);
  for(int i=0;i<count;i++){
   if((i&3)==0)ids=zvTexel(int(cell.x)+(i>>2));
   int base=${LAMPS*W}+3*int(ids[i&3]);
   vec4 c=zvTexel(base+1);
   if(c.w>=2.)continue;
   vec4 a=zvTexel(base);
   vec3 v=a.xyz-p;float r2=dot(v,v),r=sqrt(r2);vec3 L=v/r,h=normalize(L+V);
   float nh=max(dot(n,h),0.),k0=rough*rough,k=nh*nh*(k0*k0-1.)+1.,D=k0*k0/(3.1416*k*k);
   if(D<.02)continue;
   vec4 s=zvTexel(base+2);
   // Seen flat the lens is foreshortened, but it still shines.
   float lens=c.w<1.?mix(.10,1.,zvRoad(-v.xz/max(v.y,.05),s.xy))*smoothstep(0.,.1,L.y):.8;
   float F=.02+.98*pow(1.-max(dot(V,h),0.),5.);
   float e=lens*D*F/(4.*max(V.y,.06)*r2)*(1.-smoothstep(12.,30.,distance(far,a.xz)))*(1.-smoothstep(90.,150.,r));
   if(e*c.r<.001)continue;
   if(s.w>.5)e*=zvWall(int(s.w),v);
   sum+=c.rgb*e;
  }
  return sum*nightAmount;
 }`

// The same lamps in short, for the corners of far tree cards (daylight.js): no normal, no
// shadow, six lamps at the most.
export const lampVertexGLSL=`
 uniform highp sampler2D lampGrid;uniform float nightAmount;varying vec3 vLampLit;
 vec4 zvLampTexel(int k){return texelFetch(lampGrid,ivec2(k&${W-1},k>>10),0);}
 vec3 zvLampsAt(vec3 p){
  vec3 sum=vec3(0.);ivec2 g=ivec2(floor(p.xz/${CELL}.))+${SIDE/2};
  if(nightAmount<.001||any(lessThan(g,ivec2(0)))||any(greaterThanEqual(g,ivec2(${SIDE}))))return sum;
  vec4 cell=zvLampTexel(g.y*${SIDE}+g.x),ids=vec4(0.);int n=min(int(cell.y),6);
  for(int i=0;i<n;i++){
   if((i&3)==0)ids=zvLampTexel(int(cell.x)+(i>>2));
   int base=${LAMPS*W}+3*int(ids[i&3]);vec4 c=zvLampTexel(base+1);
   if(c.w>=2.)continue;
   vec4 a=zvLampTexel(base);vec3 v=a.xyz-p;float r2=dot(v,v),w=max(0.,1.-r2*r2/(a.w*a.w*a.w*a.w));
   sum+=c.rgb*(w*w*(c.w<1.?smoothstep(-.05,.55,v.y*inversesqrt(r2)):.8)/(r2+9.));
  }
  return sum*nightAmount;
 }`
