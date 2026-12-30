import {coveredBanks} from './engine/waterway-plan.js'
import {inTurns} from './engine/in-turns.js'
import {bankLeaves,meadowColour} from './riparian.js'
// Živinice waterways. Local metres east/south. The inherited raw terrain
// stays available to collision and bridge logic. See RIVERS.md.
const {floor,ceil,max,min,sin,cos,hypot,abs,sqrt}=Math
const clip=(x,a,b)=>max(a,min(b,x))
const key=(x,z)=>x*128+z
const tile=x=>floor(x/64)+64
const near=(a,b)=>hypot(a.x-b.x,a.z-b.z)<.02

// Build a graded rather than terrain-draped water surface. Every section
// is horizontal across its width, including the steep banks at Oskova.
function channels(D,ground){
 const routes=[],joins=new Map()
 for(const [kind,w,path,name] of D.roads){
  if(kind!=='river'||path.length<2)continue
  const points=[]
  let prev=null,s=0
  for(const [x,z] of path){
   const len=prev?hypot(x-prev.x,z-prev.z):0
   if(prev&&len<.005)continue
   const steps=max(1,ceil(len/3.75))
   for(let i=1;i<=steps;i++){
    const t=i/steps,u=prev?prev.x+(x-prev.x)*t:x,v=prev?prev.z+(z-prev.z)*t:z
    const h=ground(u,v)
    points.push({x:u,z:v,s:s+t*len,h,y:h-min(.92,.393+.053*w)})
   }
   s+=len
   prev=points.at(-1)
   const id=x+','+z
   if(!joins.has(id))joins.set(id,[])
   joins.get(id).push(prev)
  }
  if(points.length<2)continue
  routes.push({points,name,w,length:s})
 }
 // Keep a shared elevation at tributaries. The downstream pass prevents
 // spurious uphill crests from the coarse digital elevation model.
 const forks=[...joins.values()].filter(f=>f.length>1)
 for(let pass=0;pass<5;pass++){
  for(const f of forks){
   const y=min(...f.map(t=>t.y))
   for(const q of f)q.y=y
  }
  for(const {points:p} of routes){
   for(let i=1;i<p.length;i++)p[i].y=min(p[i-1].y,p[i].y)
   for(let i=p.length-2;i>=0;i--)p[i].y=min(p[i].y,p[i+1].y+.023*(p[i+1].s-p[i].s))
  }
 }
 for(const f of forks){
  const y=min(...f.map(t=>t.y))
  for(const q of f)q.y=y
 }
 for(const {points:p,w} of routes){
  for(let i=0;i<p.length;i++){
   const q=p[i],l=p[max(0,i-1)],r=p[min(p.length-1,i+1)]
   const len=hypot(r.x-l.x,r.z-l.z)||1
   q.ux=(r.x-l.x)/len;q.uz=(r.z-l.z)/len
   const j=near(q,l)?r:l,d=hypot(j.x-q.x,j.z-q.z)
   q.miter=1/max(.78,abs((q.ux*(j.x-q.x)+q.uz*(j.z-q.z))/d))
   q.r=w*.5*(1+.068*sin(q.s*.094)+.041*sin(q.s*.427)+.021*sin(q.s*.732))
  }
  // Drone.mp4 1:12 to 1:22: the river leaves pale gravel inside its bends and cuts the
  // bank steep on the outside. bend is the turn over 30 m, positive towards the side +1.
  for(let i=0;i<p.length;i++){
   const a=p[max(0,i-4)],b=p[min(p.length-1,i+4)],q=p[i]
   q.bend=w<6?0:Math.asin(clip(a.ux*b.uz-a.uz*b.ux,-1,1))*min(1,min(i,p.length-1-i)/4)
  }
  // Two passes of a short mean, so that a bar grows and ends slowly.
  for(let k=0;k<2;k++){const old=p.map(q=>q.bend);p.forEach((q,i)=>{q.bend=(old[max(0,i-1)]+old[i]*2+old[min(p.length-1,i+1)])/4})}
 }
 return routes
}

// Narrow signed-distance pages in a sparse atlas instead of a full-city
// raster. Each channel cuts only the terrain directly above the new bed.
function mask(T,routes,mats){
 const tiles=new Map(),stride=66
 for(const route of routes)for(let i=1;i<route.points.length;i++){
  const a=route.points[i-1],b=route.points[i]
  const ux=b.x-a.x,uz=b.z-a.z,inv=1/(ux*ux+uz*uz)
  const span=max(a.r,b.r)+5
  const x0=floor(min(a.x,b.x)-span),x1=ceil(max(a.x,b.x)+span)
  const z0=floor(min(a.z,b.z)-span),z1=ceil(max(a.z,b.z)+span)
  const row={a,b,ux,uz,inv}
  for(let i=tile(x0);i<=tile(x1);i++)for(let j=tile(z0);j<=tile(z1);j++){
   const k=key(i,j)
   if(!tiles.has(k))tiles.set(k,{id:tiles.size,rows:[],i,j})
   tiles.get(k).rows.push(row)
  }
 }
 function dist(x,z){
  const page=tiles.get(key(tile(x),tile(z)))
  if(!page)return 100
  let d=100
  for(const {a,b,ux,uz,inv} of page.rows){
   const t=clip(((x-a.x)*ux+(z-a.z)*uz)*inv,0,1)
   const dx=x-a.x-t*ux,dz=z-a.z-t*uz
   d=min(d,sqrt(dx*dx+dz*dz)-(a.r+(b.r-a.r)*t))
  }
  return d
 }
 const columns=max(1,ceil(sqrt(tiles.size))),rows=max(1,ceil(tiles.size/columns))
 const w=stride*columns,h=stride*rows,data=new Uint8Array(w*h),pages=new Uint8Array(128*128*4)
 for(const {id,rows:list,i,j} of tiles.values()){
  const u=(id%columns)*stride,v=floor(id/columns)*stride
  const idx=(i+j*128)*4
  pages[idx]=id%columns;pages[idx+1]=floor(id/columns);pages[idx+2]=255
  const X=(i-64)*64,Z=(j-64)*64
  for(const {a,b,ux,uz,inv} of list){
   const pad=max(a.r,b.r)+3.75
   const x0=max(0,floor(min(a.x,b.x)-pad-X)),x1=min(65,ceil(max(a.x,b.x)+pad-X+1))
   const z0=max(0,floor(min(a.z,b.z)-pad-Z)),z1=min(65,ceil(max(a.z,b.z)+pad-Z+1))
   for(let y=z0;y<=z1;y++)for(let x=x0;x<=x1;x++){
    const dx=x+X-.5-a.x,dz=y+Z-.5-a.z,t=clip((ux*dx+uz*dz)*inv,0,1)
    const rx=dx-t*ux,rz=dz-t*uz
    const value=128+36*(a.r+t*(b.r-a.r)-sqrt(rx*rx+rz*rz))
    const q=(v+y)*w+u+x
    if(value>data[q])data[q]=min(255,value)
   }
  }
 }
 const index=new T.DataTexture(pages,128,128)
 const field=new T.DataTexture(data,w,h,T.RedFormat)
 field.minFilter=field.magFilter=T.LinearFilter
 field.needsUpdate=index.needsUpdate=true
 function cut(m,threshold){
  if(!m||m.userData.riverCut)return
  m.userData.riverCut=true
  const before=m.onBeforeCompile,cache=m.customProgramCacheKey()
  m.customProgramCacheKey=()=>cache+'/bank/'+threshold+'/'+w+'/'+h
  m.onBeforeCompile=function(s,r){
   before.call(this,s,r)
   s.uniforms.streamIndex={value:index};s.uniforms.streamField={value:field}
   s.vertexShader='varying vec2 riverPosition;\n'+s.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\n riverPosition=(modelMatrix*vec4(position,1.)).xz;')
   s.fragmentShader='varying vec2 riverPosition;uniform sampler2D streamIndex;uniform sampler2D streamField;\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>',`
     #include <clipping_planes_fragment>
     vec2 pagePosition=riverPosition/64.0+64.0;
     if(all(greaterThanEqual(pagePosition,vec2(0.))) && all(lessThan(pagePosition,vec2(128.)))){
       vec3 page=texture2D(streamIndex,(floor(pagePosition)+.5)/128.).rgb;
       if(page.b>.5){
         vec2 streamUV=(floor(page.rg*255.+.5)*66.+1.+fract(pagePosition)*64.)/vec2(${w}.,${h}.);
         if(texture2D(streamField,streamUV).r>${threshold.toFixed(6)}) discard;
       }
     }`)
  }
  m.needsUpdate=true
 }
 // Original OSM strips are cropped with a wider mask than the terrain.
 // Other water polygons and the city park fountain remain untouched.
 for(const k of ['grass','forest','park','field'])cut(mats[k],.318)
 cut(mats.water,.055)
 const inReach=(x,z)=>tiles.has(key(tile(x),tile(z)))
 return {dist,inReach,pageCount:tiles.size}
}

function surfaceMaterial(T,tex,time){
 // World-space directional ripple bands. Use the actual scene reflection
 // probe and direct sun through the standard physically based material.
 const m=new T.MeshStandardMaterial({roughness:.22,metalness:.09,color:0xffffff,envMapIntensity:1.03,side:T.DoubleSide})
 m.customProgramCacheKey=()=> 'zivinice-channel-11'
 m.onBeforeCompile=s=>{
  s.uniforms.flowTime=time
  s.vertexShader='attribute vec3 channelFlow;varying vec3 channel; varying vec3 streamP;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   channel=channelFlow;streamP=position;
  `)
  s.fragmentShader=`
   varying vec3 channel;varying vec3 streamP;uniform float flowTime;
   float riffle(vec2 p){
    vec3 f=fract(p.xyx*.1031);
    f+=dot(f,f.yzx+33.33);
    return fract((f.x+f.y)*f.z);
   }
   float riverNoise(vec2 p){
    vec2 id=floor(p),q=fract(p);q=q*q*(3.-2.*q);
    return mix(mix(riffle(id),riffle(id+vec2(1.,0.)),q.x),mix(riffle(id+vec2(0.,1.)),riffle(id+1.),q.x),q.y);
   }
  `+s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   float shore=smoothstep(.48,.978,abs(channel.z));
   vec2 direction=channel.xy/max(.01,length(channel.xy));
   vec2 world=streamP.xz;
   vec2 drift=world-flowTime*direction*.37;
   float ribbons=riverNoise(drift*vec2(.57,1.79));
   float choppy=riverNoise((world-direction*.61*flowTime)*2.68+vec2(ribbons*.66));
   float sand=riverNoise(world*.58);
   float foam=smoothstep(.802,.993,choppy)*smoothstep(.73,.992,abs(channel.z));
   // Measured in the film: brown green, about 3f4a35 in the sun.
   vec3 algae=mix(vec3(.030,.044,.024),vec3(.070,.088,.045),sand);
   // Short ripples in the current. World-space phase avoids discontinuities
   // and excessive apparent velocity where two adjacent channels meet.
   float lensDist=distance(cameraPosition,streamP);
   float fineWave=1.-smoothstep(22.,69.,lensDist);
   float phaseA=dot(world,vec2(8.21,-22.38))+1.84*flowTime+3.47*ribbons;
   float phaseB=dot(world,vec2(-17.48,-3.1))-2.03*flowTime+5.1*choppy;
   float phaseC=dot(world,vec2(29.41,34.82))+2.56*flowTime+4.8*ribbons;
   float froth=riverNoise(world*vec2(4.19,12.7)-flowTime*vec2(.7,.31));
   diffuseColor.rgb=mix(algae,vec3(.118,.102,.068),shore*.62);
   diffuseColor.rgb*=.69+.14*ribbons+.12*choppy+.057*froth;
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.589,.637,.578),foam*(.15+.39*froth)*fineWave);
  `).replace('#include <normal_fragment_maps>',`
   #include <normal_fragment_maps>
   float atten=1.-smoothstep(88.,247.,distance(cameraPosition,streamP));
   vec2 slope=vec2(ribbons-.5,choppy-.5)*vec2(.11,.134);
   slope+=vec2(.039,-.064)*sin(phaseA)+vec2(.047,.021)*sin(phaseB);
   slope+=fineWave*(vec2(.041,.033)*sin(phaseC)+vec2(.052,-.047)*(froth-.5));
   slope*=.84+.27*shore;
   vec3 rippleN=mat3(viewMatrix)*vec3(slope.x*atten,1.,slope.y*atten);
   normal=normalize(rippleN);
  `).replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   roughnessFactor=clamp(.109+.077*choppy+.173*shore+.083*(1.-fineWave),.116,.49);
  `)
 }
 return m
}

export function rivers(city,span){return inTurns(city,riversSteps(city,span))}
export function* riversSteps(city,span){
 const {T,scene,D,ground,mats,tex={},chunks=[],parishAssets}=city
 const paths=channels(D,ground)
 const {dist,inReach,pageCount}=mask(T,paths,mats)
 const banks=coveredBanks(city,paths),capture=city.bankSamples
 let station=0
 // Water may also be baked from a separate outlined OSM polygon.
 // Remove whole overlapping faces, including points outside the cut mask.
 for(const [mesh] of chunks){
  if(!mats.water||mesh.material!==mats.water)continue
  yield
  const g=mesh.geometry,p=g.attributes.position,idx=g.index,keep=[]
  const total=idx?idx.count:p.count
  // The outlined river is wider than the channel. Pieces of it stayed on the grass beside
  // the new banks: take every face that hangs together with an overlapped one, up to 40 m.
  const spot=i=>Math.round(p.getX(i)*20)+','+Math.round(p.getZ(i)*20),wet=new Set(),rows=[]
  for(let j=0;j<total;j+=3){
   const f=[0,1,2].map(k=>idx?idx.getX(j+k):j+k),x=(p.getX(f[0])+p.getX(f[1])+p.getX(f[2]))/3,z=(p.getZ(f[0])+p.getZ(f[1])+p.getZ(f[2]))/3
   if(!inReach(x,z)&&!f.some(i=>inReach(p.getX(i),p.getZ(i))))continue
   const e=f.map(spot),d=min(dist(x,z),...f.map(i=>dist(p.getX(i),p.getZ(i))))
   if(d<2.5)for(const k of e)wet.add(k)
   else if(d<40)rows.push(e)
  }
  for(let pass=0,more=true;more&&pass<12;pass++){more=false;for(const e of rows)if(e.some(k=>wet.has(k))&&!e.every(k=>wet.has(k))){for(const k of e)wet.add(k);more=true}}
  for(let j=0;j<total;j+=3){
   const a=idx?idx.getX(j):j,b=idx?idx.getX(j+1):j+1,c=idx?idx.getX(j+2):j+2
   const x=(p.getX(a)+p.getX(b)+p.getX(c))/3,z=(p.getZ(a)+p.getZ(b)+p.getZ(c))/3
   if(dist(x,z)>4.43&&!(wet.has(spot(a))&&wet.has(spot(b))&&wet.has(spot(c))))keep.push(a,b,c)
  }
  if(keep.length!==total)g.setIndex(keep)
 }
 const time={value:0},nodes=[]
 for(const k of ['grass','park','forest'])meadowColour(mats[k])
 const close=bankLeaves(T,scene,parishAssets?.garden,time)
 const water=surfaceMaterial(T,tex,time)
 const bank=new T.MeshStandardMaterial({map:tex.grass_ground||null,normalMap:tex.grass_ground_nor||null,
  normalScale:new T.Vector2(.74,.74),roughness:.919,vertexColors:true,side:T.DoubleSide})
 bank.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
   #ifdef USE_MAP
    vec3 edgeSoil=texture2D(map,vMapUv).rgb;
    vec3 speck=texture2D(map,mat2(.8,-.6,.6,.8)*vMapUv*.377).rgb;
    float gravel=dot(edgeSoil,vec3(.37,.45,.18));
    diffuseColor.rgb*=vec3(.51+1.2*gravel+.36*speck.g,.445+1.11*gravel+.41*speck.g,.38+.95*gravel+.41*speck.g);
   #endif
  `)
 }
 const grass=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
 const worldHeight=(x,z)=>span?.land?span.land(x,z):ground(x,z)
 const ink=new T.Color(),buffer=()=>({p:[],tri:[],uv:[],a:[]})
 const emit=(o,x,y,z,a,b,c)=>{o.p.push(x,y,z);o.uv.push(x*.455,z*.455);o.a.push(a,b,c)}
 const tone=(o,x,y,z,c,f=1)=>{
  ink.setHex(c)
  emit(o,x,y,z,ink.r*f,ink.g*f,ink.b*f)
 }
 const face=(o,a,b,c,d)=>o.tri.push(a,c,b,b,c,d)
 function render(o,material,name,rows=0){
  if(!o.tri.length)return
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(o.p,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(o.uv,2))
  g.setAttribute(material===water?'channelFlow':'color',new T.Float32BufferAttribute(o.a,3))
  g.userData.rows=rows;g.setIndex(o.tri);g.computeVertexNormals();g.computeBoundingSphere()
  const obj=new T.Mesh(g,material);obj.name=name
  obj.receiveShadow=true;scene.add(obj)
  nodes.push([obj,g.boundingSphere,material===grass])
 }
 let seed=85896
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 // Rural riparian scrub. A sparse exclusion grid keeps bushes out of
 // mapped transport corridors, bridge approaches and building footprints.
 const hard=new Set()
 const pack=(x,z)=>floor(x/3)*4096+floor(z/3)
 function zone(x0,z0,x1,z1){
  for(let i=floor(x0/3);i<=floor(x1/3);i++)for(let j=floor(z0/3);j<=floor(z1/3);j++)hard.add(i*4096+j)
 }
 for(const [kind,w,pts] of D.roads){
  if(kind==='river')continue
  yield
  const r=w*.5+1.01
  for(let i=1;i<pts.length;i++){
   const [x,z]=pts[i-1],[u,v]=pts[i]
   if(!inReach(x,z)&&!inReach(u,v)&&hypot(x-u,z-v)<27)continue
   const n=ceil(hypot(x-u,z-v)/3)
   for(let j=0;j<=n;j++){
    const f=n?j/n:0,a=x+(u-x)*f,b=z+(v-z)*f
    if(inReach(a,b))zone(a-r,b-r,a+r,b+r)
   }
  }
 }
 yield
 for(const [pts] of D.blocks){
  let u=1e5,v=1e5,x=-1e5,z=-1e5
  for(const [a,b] of pts){u=min(a,u);v=min(b,v);x=max(x,a);z=max(z,b)}
  zone(u-1.42,v-1.42,x+1.42,z+1.42)
 }
 function crown(o,x,y,z,w,h,d,toneHex){
  const start=o.p.length/3
  tone(o,x,y-.51*h,z,toneHex,.291)
  for(let i=0;i<10;i++){
   const a=i*Math.PI*.4+(i>4?.65:0),r=.367+rand()*.212
   tone(o,x+cos(a)*w*r,y+((i>4?.213:-.246)+rand()*.105)*h,z+sin(a)*d*r,toneHex,i>4?.778+rand()*.39:.352+rand()*.328)
  }
  tone(o,x+.077*w,y+.533*h,z,toneHex,1.421)
  for(let i=0;i<5;i++){
   const a=start+1+i,b=start+1+(i+1)%5
   o.tri.push(start,a,b,b,a,a+5,b,a+5,b+5,start+11,b+5,a+5)
  }
 }
 function shrubs(o,x,y,z,h){
  close.origins.push({x,y,z,h})
  const palette=[0x45532e,0x4c5c33,0x526838,0x384629,0x66724b,0x42582f,0x6c7442]
  const k=floor(rand()*4),n=3+floor(rand()*3)
  for(let j=0;j<n;j++){
   const a=j*2.37,r=h*(j===0?0:.22+rand()*.453),len=h*(j===0?1:.439+rand()*.416)
   // Keep the random sequence stable for channel topology and rock positions.
   if(close.mesh){for(let skip=0;skip<30;skip++)rand()}
   else crown(o,x+cos(a)*r,y+len*.322-.096,z+sin(a)*r,len*1.225,len,len*1.114,palette[k+(j%4)])
  }
 }
 const cuts=[-.35,.052,.423,1.269,2.371,3.078],colors=[0x2f2c24,0x3e3a2e,0x7c7258,0x768242,0x616d35,0x698241]
 // Inside a bend the gravel reaches into the bed, on the outside the edge stands steep.
 const gravel=[0x4a453a,0x857d6c,0xb9b09a,0x9c9470,0x616d35,0x698241],steep=[0x2a2720,0x353127,0x4b4231,0x5d5c36,0x616d35,0x698241]
 const mix=(a,b,t)=>[16,8,0].reduce((v,k)=>v+(Math.round((a>>k&255)+((b>>k&255)-(a>>k&255))*t)<<k),0)
 const ease=(a,b,x)=>{x=clip((x-a)/(b-a),0,1);return x*x*(3-2*x)}
 let length=0
 for(const {points:path,name,length:total} of paths){
  length+=total
  for(let first=0;first<path.length-1;first+=54){
   yield
   const last=min(first+54,path.length-1),river=buffer(),bed=buffer(),weeds=buffer()
   for(let i=first;i<=last;i++){
    const q=path[i],r=q.r*q.miter,li=river.p.length/3
    // Keep an overlap beneath the gravel lip. Cross-channel rows add
    // reliable shadow receiving even when a bridge sits between samples.
    for(const side of [-1,-.78,0,.78,1]){
     const d=(r+.225)*side
     emit(river,q.x-q.uz*d,q.y,q.z+q.ux*d,q.ux,q.uz,side)
    }
    if(i>first)for(let j=0;j<4;j++)face(river,li+j-5,li+j-4,li+j,li+j+1)
    for(const side of [-1,1]){
     const start=bed.p.length/3
     // At a mouth the bed stays open, there is no bar.
     // Four bits for a mouth and the three distance thresholds used by live foliage.
     const flags=banks?banks[station++]:0
     const open=banks?(flags&1)!==0:dist(q.x-q.uz*side*(r+.45),q.z+q.ux*side*(r+.45))<.12
     if(capture)capture.push(+open)
     const inner=open?0:ease(.07,.42,q.bend*side),outer=open?0:ease(.05,.35,-q.bend*side)
     const bar=inner*min(3.3,q.r*.68)*(.86+.14*sin(q.s*.31))
     for(let j=0;j<cuts.length;j++){
      // Keep the same random stream for the riparian shrubs and stones.
      if(banks&&(j<2||j>4)){rand();continue}
      const d=side*(r+cuts[j]-(j<4?[1.12,.94,.42,.08][j]*bar:0)-outer*[0,.02,.2,.32,.3,0][j]),x=q.x-q.uz*d,z=q.z+q.ux*d
      const land=worldHeight(x,z),sub=banks?(flags>>(j-1))&1:dist(x,z)
      if(capture&&j>=2&&j<=4&&sub>[0,0,.068,.454,.848][j])capture[capture.length-1]|=1<<(j-1)
      const rise=max(.39,land-q.y)
      let y=[q.y-.247,q.y+.071,q.y+.181*rise,land+.118,land+.048,land-.305][j]
      // Confluences remain open. A crossing bank must not span the mouth.
      if(bar>.05&&j<4)y=[q.y-.26,q.y+.045,q.y+.05+.16*inner+(y-q.y-.05)*(1-inner),y][j]
      else if(sub<-.137)y=min(y,q.y-.217)
      if(outer&&j===2)y+=outer*.42*rise
      if(banks)rand()
      else tone(bed,x,y,z,mix(mix(colors[j],gravel[j],inner),steep[j],outer),.85+.23*rand())
      if(!banks&&j>0&&i>first){
       const a=start+j-1
       if(side===1)face(bed,a-cuts.length*2,a+1-cuts.length*2,a,a+1)
       else face(bed,a+1-cuts.length*2,a-cuts.length*2,a+1,a)
      }
      if(j===4&&sub>.848&&!hard.has(pack(x,z))){
       const dense=sin(q.s*.097+side*2.33)+.55*sin(q.s*.182)+.22*cos(q.s*.401)
       if(rand()<(q.r>3.3?.31:.115)+dense*.166){
        shrubs(weeds,x,y,z,.591+1.289*rand()+max(dense*.495,0))
        if(q.r>3.3&&dense>.43&&rand()<.472){
         const dx=side*(2.2+rand()*3.31),u=x-q.uz*dx,v=z+q.ux*dx
         if(!hard.has(pack(u,v)))shrubs(weeds,u,worldHeight(u,v),v,1.51+rand()*1.732)
        }
       }
      }
      if(j===2&&rand()<(q.r>3.3?.22:.094)&&sub>.068){
       crown(weeds,x,y-.096,z,.519+rand()*.619,.312+rand()*.224,.42+rand()*.717,rand()>.43?0x908876:0x92876d)
      }
      if(j===3&&sub>.454&&rand()<.892&&(!span?.height||span.height(x,z)<.18)){
       const h=.161+rand()*.381
       for(let j=0;j<7;j++){
        const u=x+(rand()-.5)*.341,v=z+(rand()-.5)*.341
        const len=h*(.527+.688*rand()),dx=.061*cos(2.4*j),dz=.061*sin(2.4*j)
        const base=weeds.p.length/3
        tone(weeds,u-dx,y-.236,v-dz,0x4b5430)
        tone(weeds,u+dx,y-.236,v+dz,0x5c6c34)
        tone(weeds,u+.11+dx*2,y+len,v+dz*1.518,j%2?0xa7ac56:0x878f44)
        weeds.tri.push(base,base+1,base+2)
       }
      }
     }
    }
   }
   // Emit end caps after the strip. The five-vertex rows must remain
   // contiguous for the next row's triangle indices.
   const crossSections=river.p.length/15
   for(const j of [first===0?first:-1,last===path.length-1?last:-1]){
    if(j>=0){
     const q=path[j],r=q.r*q.miter
     const pole=river.p.length/3
     emit(river,q.x,q.y-.008,q.z,q.ux,q.uz,0)
     for(let j=0;j<=18;j++){
      const theta=2*Math.PI*j/18
      emit(river,q.x+cos(theta)*(r+.551),q.y-.019,q.z+sin(theta)*(r+.551),q.ux,q.uz,sin(theta))
      if(j>0)river.tri.push(pole,pole+j+1,pole+j)
     }
    }
   }
   render(river,water,name||'Potok',crossSections)
   render(bed,bank,'Obala '+name);render(weeds,grass,'Trska')
  }
 }
 function tick(x,z,alt=0,seconds=0,night=0){
  time.value=seconds
  close.update(x,z,alt)
  water.envMapIntensity=1.03-.76*night
  for(const [m,b,near] of nodes){
   const range=near?237:1270+min(2900,alt*2.7)
   m.visible=(x-b.center.x)**2+(z-b.center.z)**2+alt**2<(range+b.radius)**2
  }
 }
 tick(0,0)
 return {tick,wet:(x,z)=>dist(x,z)<1.958,pageCount,length}
}
