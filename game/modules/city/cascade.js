import {sunReceiver} from './engine/sun-receiver.js'
import * as T from 'three'

// Sun shadows. Four square windows of 2048 texels around the viewer, seen from
// the sun: 19 m, 80 m, 380 m and 1840 m wide on foot, larger in the air. The
// nearest one has texels of 9 mm.
//
// CACHE. The still town is drawn once per window and kept. A window is drawn
// again when the viewer has left its middle, the sun has moved or something in
// it was added, removed or put down elsewhere. The new picture is built in a
// spare layer, a few casters per frame, and swapped in when it is complete, so
// no frame carries a whole redraw. Windows sit on a fixed grid of texels in the
// sun's basis, which keeps every edge where it was after a swap.
//
// MOVING. Cars, people and the player are drawn every frame over a copy of the
// two nearest windows. Only the cells they touch are copied back and drawn.
//
// SHADING. A small map holds the nearest and the farthest depth of every block
// of 8x8 texels. It answers most pixels with one fetch (nothing in front, or
// everything in front) and gives the distance to the blocker for the others. The
// sun is .53 degrees wide, so a shadow gets 9 mm softer per metre of distance.
// Pixels in a soft edge take a few comparisons, filtered by the hardware.
//
// All depths live in one texture array: two texture units per material, as many
// as the two maps that were here before.
//
// scene.userData.shadowStats   numbers for tests and the lab. Two fields can be
//                              written there: off shades without the maps, shift
//                              moves the middle of all windows by [x,z] metres
// mesh.userData.movingCaster   drawn every frame, never cached
// mesh.userData.farCaster      kept in the two far windows whatever its size,
//                              and drawn only there when castShadow is false
// scene.userData.shadowDirty   list of T.Box3, consumed: the cached shadow of
//                              that volume is out of date
const COUNT=4,HALF=[9.5,40,190,920],WIDEST=3000
// Keep the adjacent maps close enough in resolution for oblique aerial views.
// Ground-level coverage and the horizon stay unchanged.
const spread=[9.5,16,54,920]
const halfWidth=(i,scale)=>Math.min(WIDEST,HALF[i]+(scale-1)*spread[i])
// How far each window looks ahead of the viewer, and how far the viewer may
// drift before it is drawn again, both as parts of its half width.
const AHEAD=[.42,.36,.2,.1],SLACK=[.3,.28,.26,.24]
// Seconds between redraws that only follow a change in the town. After a jump the
// town is still arriving: a fifth of that for the first seconds.
const PAUSE=[.25,.5,6,20],ARRIVING=12e3
// Sine of the angle that the sun may move before a window is drawn again. The clock of the
// game never stands still, so a shadow must not wait for the next picture and then jump: the
// distance to the blocker is known, and the lookup moves along with the sun by that distance
// times the angle since the picture was made (run, below). A new picture then shows the edge
// where it already was. The angles keep that move inside one block of the small map.
const TURN=[.0028,.0034,.0070,.0125]
const RANGE=1542 // metres of depth, the unit of the constants in fog.glsl and resolve.glsl
const CELLS=32,BLOCK=8,LAYERS=8,SPARE=[4,5],LIVE=[6,7]
// The still pictures of the two nearest windows live in a texture of their own: the live layers
// are drawn from them, and no pass may read the texture it draws to.
const STILL=[0,1,4]
// Static near maps live in a separate array. The other five layers are sampled directly.
export const depthLayer=Object.freeze(Array.from({length:LAYERS},(_,k)=>
 STILL.includes(k)?-1:k-STILL.filter(q=>q<k).length))

// Materials get their uniforms as copies. These values are shared instead, so
// one write reaches all of them.
const shared=v=>{v.clone=()=>v;return v}
export const sunUniforms={
 zvSunMap:{value:shared(new T.DataArrayTexture())},zvSunHint:{value:shared(new T.DataArrayTexture())},
 zvSun0:{value:shared(new T.Matrix4())},zvSun1:{value:shared(new T.Matrix4())},
 zvSun2:{value:shared(new T.Matrix4())},zvSun3:{value:shared(new T.Matrix4())}
}
for(let i=0;i<COUNT;i++)sunUniforms['zvSun'+i].value.multiplyScalar(0)

// The clock of the game turns the sun by .0052 radians in a second (24 hours in 20
// minutes). The maps follow in small parts, a little faster than the clock runs. A new hour is taken at once.
export const SLEW=.0058 // radians per second
export function easeSun(now,want,dt){
 const off=now.distanceTo(want)
 if(!(off<.035))return now.copy(want)
 const step=SLEW*Math.max(0,Math.min(dt,.25))*Math.max(1,off/.006)
 return off<=step?now.copy(want):now.lerp(want,step/off).normalize()
}

// ---- shading ------------------------------------------------------------
// The receiver's own plane is known from the derivatives. It tilts the reference
// depth under the filter, so the offset against acne stays at a fraction of one
// texel and feet, wheels and kerbs keep their contact.
const shading=(taps,show)=>`
 #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS == 2
  uniform highp sampler2DArrayShadow zvSunMap;
  uniform highp usampler2DArray zvSunHint;
  uniform highp mat4 zvSun0,zvSun1,zvSun2,zvSun3;
  varying highp vec3 vZvSun;
  ${show?'vec3 zvTint=vec3(1.);':''}
  float zvNearest(ivec3 at){return uintBitsToFloat(texelFetch(zvSunHint,at,0).x);}
  // tree-cards.js moves the tested point by replacing the vec4 made of vZvSun below.
  // It takes the first match, so that text must not be repeated up here.
  // 1 is full sun. face: cross product of the screen derivatives of vZvSun.
  float zvSunShadow(highp vec3 face){
   float grain=fract(52.9829189*fract(dot(gl_FragCoord.xy+floor(zvSun0[3][3])*5.588238,vec2(.06711056,.00583715))));
   face/=max(length(face),1e-20);
   float edge=.494-.05*grain;
   vec2 size=vec2(textureSize(zvSunMap,0).xy);
   highp vec3 c=vec3(0.);vec2 tilt=vec2(0.);
   float layer=-1.,width=1.,wide=0.;
   // Window 1 is asked first, only for how wide the edge is here: the blocks of window 0
   // reach 7 cm and know nothing of a roof whose soft edge is wider than that. They would
   // call the outer part of it lit, and the edge ended in teeth along the blocks.
   for(int turn=0;turn<5;turn++){
    int k=turn==0?1:turn-1;
    highp mat4 m=zvSun0;
    if(k==1)m=zvSun1;else if(k==2)m=zvSun2;else if(k==3)m=zvSun3;
    highp vec3 q=(m*vec4(vZvSun,1.)).xyz;
    vec2 off=abs(q.xy-.5);
    float W=m[1][3],R=m[2][3];
    if(W<=0.||max(off.x,off.y)>edge||q.z<=0.||q.z>=1.)continue;
    // Metres of depth per metre across the map.
    vec3 a=mat3(m)*face;
    vec2 rise=vec2(a.x,a.y)*W/(max(abs(a.z)*R,.05)*(a.z<0.?1.:-1.));
    float texel=W/size.x;
    if(turn==1&&wide>texel*(5.2+2.4*grain))continue;
    float steep=min(abs(rise.x)+abs(rise.y),16.);
    q.z-=(texel*(.3+.72*steep)+.003)/R;
    ivec3 at=ivec3(ivec2(q.xy*size/8.),k);
    vec2 span=uintBitsToFloat(texelFetch(zvSunHint,at,0).xy);
    ${show?'zvTint=k==0?vec3(1.,.55,.5):k==1?vec3(.6,1.,.55):k==2?vec3(.55,.65,1.):vec3(1.,.95,.5);':''}
    if(q.z-texel*8.*steep/R>span.y)return 0.;
    if(q.z<=span.x){if(turn==0)continue;return 1.;}
    // Distance to the blocker, smooth across the blocks of the small map.
    vec2 f=q.xy*size/8.-.5;ivec2 i=ivec2(floor(f)),top=ivec2(size/8.)-1;f=fract(f);
    ivec2 lo=max(i,ivec2(0)),hi=min(i+1,top);
    vec4 near=vec4(zvNearest(ivec3(lo,k)),zvNearest(ivec3(hi.x,lo.y,k)),zvNearest(ivec3(lo.x,hi.y,k)),zvNearest(ivec3(hi,k)));
    near=max(q.z-near,0.);
    float gap=mix(mix(near.x,near.y,f.x),mix(near.z,near.w,f.x),f.y)*R;
    if(turn==0){wide=gap*.00465;continue;}
    c=q;tilt=rise*W/R;layer=floor(m[0][3]);width=gap*.00465/texel;
    // Where the sun has gone since this picture was made, in metres across per metre of height.
    vec2 run=clamp((vec2(fract(m[0][3]),fract(m[3][3]))-.5)*.1*gap,-texel*7.,texel*7.)/W;
    c.xy+=run;c.z+=dot(tilt,run);
    break;
   }
   if(layer<0.)return 1.;
   // Two texels at least: a harder edge that runs nearly along the map shows its steps.
   // At most one block of the small map: its early answers above reach no farther, a wider
   // edge would be cut off along the blocks, in teeth of a foot.
   width=clamp(width,2.,7.6);
   int n=width<2.4?${taps[0]}:width<3.6?${taps[1]}:${taps[2]};
   float spin=6.2831853*grain,lit=0.;
   vec2 arm=vec2(cos(spin),sin(spin));
   for(int i=0;i<n;i++){
    vec2 o=arm*sqrt((float(i)+.5)/float(n))*width/size;
    lit+=textureGrad(zvSunMap,vec4(c.xy+o,layer,c.z+dot(tilt,o)),vec2(0.),vec2(0.));
    arm=vec2(-.7373688*arm.x-.6754903*arm.y,.6754903*arm.x-.7373688*arm.y);
   }
   return lit/float(n);
  }
 #endif
`
// Every edit must find its place: a new version of three may word it differently.
export function patchChunks(chunks,{taps=[6,9,14],show=false}={}){
 if(chunks.zvCascades)return true
 const missing=[],edits={}
 const edit=(name,...pairs)=>{
  let text=chunks[name]
  for(const [from,to,last] of pairs){
   const at=last?text.lastIndexOf(from):text.indexOf(from)
   if(at<0){missing.push(name+': '+from.slice(0,60));continue}
   text=text.slice(0,at)+to+text.slice(at+from.length)
  }
  edits[name]=text
 }
 const two='NUM_DIR_LIGHT_SHADOWS == 2'
 edit('shadowmap_pars_vertex',['#if NUM_DIR_LIGHT_SHADOWS > 0',`#if ${two}\n varying highp vec3 vZvSun;\n #elif NUM_DIR_LIGHT_SHADOWS > 0`])
 // Relative to the camera: single precision stays exact kilometres from the origin.
 // A body is round and its mesh is not: near the terminator the flat faces would
 // shade each other in a grid. Its points are tested a little above the skin.
 edit('shadowmap_vertex',['#if NUM_DIR_LIGHT_SHADOWS > 0\n',`#if ${two}
  vZvSun=worldPosition.xyz-cameraPosition;
  #ifdef USE_SKINNING
   vZvSun+=inverseTransformDirection(transformedNormal,viewMatrix)*.014;
  #endif
 #elif NUM_DIR_LIGHT_SHADOWS > 0\n`])
 edit('shadowmap_pars_fragment',['#if NUM_DIR_LIGHT_SHADOWS > 0',`#if NUM_DIR_LIGHT_SHADOWS > 0 && !( ${two} )`])
 edits.shadowmap_pars_fragment+=sunReceiver(shading(taps,show))
 edit('shadowmask_pars_fragment',['#if NUM_DIR_LIGHT_SHADOWS > 0',`#if ${two}\n shadow*=receiveShadow?zvSunShadow(cross(dFdx(vZvSun),dFdy(vZvSun))):1.;\n #elif NUM_DIR_LIGHT_SHADOWS > 0`])
 const light=chunks.lights_fragment_begin,cut=light.indexOf('#if ( NUM_DIR_LIGHTS > 0 )')
 if(cut<0)missing.push('lights_fragment_begin: directional loop')
 const draw='RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );'
 const stock=light.slice(cut).match(/directionalLightShadow = directionalLightShadows\[ i \];\s*directLight\.color \*= [^;]+;/)?.[0]
 if(!stock)missing.push('lights_fragment_begin: getShadow')
 else{
  edits.zvTail=light.slice(cut);chunks={...chunks,zvTail:edits.zvTail}
  edit('zvTail',
   ['NUM_DIR_LIGHT_SHADOWS > 0',`NUM_DIR_LIGHT_SHADOWS > 0 && !( ${two} )`],
   // The derivatives come first, a branch must not hold them.
   [stock,`#if ${two}
     #if UNROLLED_LOOP_INDEX == 0
      highp vec3 zvFace=cross(dFdx(vZvSun),dFdy(vZvSun));
      #ifndef DOUBLE_SIDED
       if(dot(geometryNormal,directLight.direction)<=0.)directLight.color=vec3(0.);else
      #endif
      directLight.color*=(directLight.visible&&receiveShadow)?zvSunShadow(zvFace):1.;
      ${show?'directLight.color*=zvTint;':''}
     #endif
    #else
     ${stock}
    #endif`],
   // The second light only marks the scene that has these maps. It adds nothing.
   [draw,`#if !( defined( USE_SHADOWMAP ) && ${two} && UNROLLED_LOOP_INDEX == 1 )\n ${draw}\n #endif`])
  edits.lights_fragment_begin=light.slice(0,cut)+edits.zvTail;delete edits.zvTail
 }
 if(missing.length){console.warn('[render] three words its shadow chunks differently, cascades disabled: '+missing.join(' | '));return false}
 Object.assign(T.ShaderChunk,edits,{zvCascades:'1'})
 for(const name of ['standard','physical','lambert','phong','toon','shadow'])if(T.ShaderLib[name])Object.assign(T.ShaderLib[name].uniforms,sunUniforms)
 return true
}

// Without a note of its own three draws only the back of a one-sided material into
// a shadow map. That hides acne, which the offset above already does, and it
// costs the shadow of every open sheet: signs, awnings, roof edges, cut-out leaves.
const both=new WeakMap()
export function bothSides(m){
 if(Array.isArray(m))return m.map(bothSides)
 if(!m||m.side===T.DoubleSide||m.shadowSide!=null)return m
 let d=both.get(m);if(!d)both.set(m,d=Object.create(m,{shadowSide:{value:T.DoubleSide,writable:true}}))
 return d
}

// ---- windows ------------------------------------------------------------
const dot=(v,x,y,z)=>v.x*x+v.y*y+v.z*z
// A square seen from the sun around a point, on the grid of its own texels.
export function sunWindow(i,dir,x,y,z,{scale=1,texels=2048}={}){
 const half=halfWidth(i,scale),W=2*half,texel=W/texels,R=Math.max(RANGE,2.6*W)
 const d=new T.Vector3().copy(dir).normalize(),right=new T.Vector3(0,1,0).cross(d)
 if(right.lengthSq()<1e-8)right.set(1,0,0);right.normalize()
 const up=new T.Vector3().crossVectors(d,right)
 const a=Math.round(dot(right,x,y,z)/texel)*texel,b=Math.round(dot(up,x,y,z)/texel)*texel,c=Math.round(dot(d,x,y,z))
 return {i,half,W,R,texel,texels,scale,dir:d,right,up,a,b,c}
}
// World to map: x and y from 0 to 1, z from 0 at the sun's side to 1. The free
// row carries the layer, the width and the range for the shader.
export function sunMatrix(w,out,from=null,layer=null,extra=0){
 const {right:r,up:u,dir:d,W,R}=w,x=from?.x||0,y=from?.y||0,z=from?.z||0
 return out.set(
  r.x/W,r.y/W,r.z/W,(dot(r,x,y,z)-w.a)/W+.5,
  u.x/W,u.y/W,u.z/W,(dot(u,x,y,z)-w.b)/W+.5,
  -d.x/R,-d.y/R,-d.z/R,.5-(dot(d,x,y,z)-w.c)/R,
  layer===null?0:layer,layer===null?0:W,layer===null?0:R,layer===null?1:extra)
}
// How far a point is from the middle, as a part of the half width.
export const drift=(w,x,y,z)=>Math.max(Math.abs(dot(w.right,x,y,z)-w.a),Math.abs(dot(w.up,x,y,z)-w.b))/w.half
// Does a box (middle and half extents) fall on the window?
export function onWindow(w,b){
 const {right:r,up:u}=w
 return Math.abs(dot(r,b[0],b[1],b[2])-w.a)<w.half+Math.abs(r.x)*b[3]+Math.abs(r.y)*b[4]+Math.abs(r.z)*b[5]
  &&Math.abs(dot(u,b[0],b[1],b[2])-w.b)<w.half+Math.abs(u.x)*b[3]+Math.abs(u.y)*b[4]+Math.abs(u.z)*b[5]
}
// Touched cells as few rectangles [x0,y0,x1,y1): runs in a row, equal runs joined.
export function cellRects(cells,n=CELLS){
 const done=[];let open=[]
 for(let y=0;y<n;y++){
  const row=[]
  for(let x=0;x<n;x++)if(cells[y*n+x]){const s=x;while(x<n&&cells[y*n+x])x++;row.push([s,y,x,y+1])}
  const next=[]
  for(const r of row){const o=open.find(q=>q[0]===r[0]&&q[2]===r[2]);if(o){o[3]=y+1;next.push(o)}else{next.push(r);done.push(r)}}
  open=next
 }
 return done
}
// Every rectangle is three calls of the driver, a few cells more cost nothing:
// join the pair that wastes least until few are left.
// Only the merged and removed rectangles change the best pair in each row.
// Stable indices preserve the original tie order without allocating candidate boxes.
let mates=new Int32Array(128),cost=new Float64Array(128),areas=new Float64Array(128)
function waste(a,b,i,j){
 return (Math.max(a[2],b[2])-Math.min(a[0],b[0]))*(Math.max(a[3],b[3])-Math.min(a[1],b[1]))-areas[i]-areas[j]
}
function areaOf(r){return (r[2]-r[0])*(r[3]-r[1])}
export function fewRects(list,most=3){
 const n=list.length
 if(n<=most)return list
 if(n>mates.length){mates=new Int32Array(n);cost=new Float64Array(n);areas=new Float64Array(n)}
 mates.fill(-1,0,n)
 for(let i=0;i<n;i++)areas[i]=areaOf(list[i])
 let changed=-1,dropped=-1
 for(let left=n;left>Math.max(1,most);left--){
  let best=Infinity,at=-1
  for(let i=0;i<n-1;i++){
   const a=list[i];if(!a)continue
   if(i===changed||mates[i]===changed||mates[i]===dropped){
    cost[i]=Infinity;mates[i]=-1
    for(let j=i+1;j<n;j++)if(list[j]){
     const w=waste(a,list[j],i,j)
     if(w<cost[i]){cost[i]=w;mates[i]=j}
    }
   }else if(i<changed){
    const w=waste(a,list[changed],i,changed)
    if(w<cost[i]||w===cost[i]&&changed<mates[i]){cost[i]=w;mates[i]=changed}
   }
   if(cost[i]<best){best=cost[i];at=i}
  }
  changed=at;dropped=mates[at]
  const a=list[at],b=list[dropped]
  list[at]=[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[2],b[2]),Math.max(a[3],b[3])]
  areas[at]=areaOf(list[at]);list[dropped]=null
 }
 let used=0
 for(let i=0;i<n;i++)if(list[i])list[used++]=list[i]
 list.length=used
 return list
}
// The triangles of a caster no finer than its shadow: corners that share a cell of
// this size become the one nearest to the middle of the cell.
export function thinIndex(position,index,cell){
 const best=new Map(),keys=new Float64Array(position.count),out=[]
 for(let k=0;k<position.count;k++){
  const x=position.getX(k)/cell,y=position.getY(k)/cell,z=position.getZ(k)/cell,a=Math.round(x),b=Math.round(y),c=Math.round(z)
  const key=keys[k]=a+4096+(b+4096)*8192+(c+4096)*67108864,off=(x-a)**2+(y-b)**2+(z-c)**2,was=best.get(key)
  if(!was||off<was[1])best.set(key,[k,off])
 }
 for(let k=0;k<index.length;k+=3){
  const a=best.get(keys[index[k]])[0],b=best.get(keys[index[k+1]])[0],c=best.get(keys[index[k+2]])[0]
  if(a!==b&&b!==c&&c!==a)out.push(a,b,c)
 }
 return out
}
// The size of the windows follows the height above ground in half octaves, with
// some play so that hovering at a limit does not redraw anything.
export function airScale(alt,last=1){
 const want=Math.max(0,2*Math.log2(Math.max(1,alt/11))),now=2*Math.log2(last)
 return Math.abs(want-now)>.72?2**(Math.round(want)/2):last
}

// Broad phase for static casters. Each volume includes the full world-space
// extent of its members, even when a roof crosses several cell boundaries.
// The exact projection still decides every draw. No distance assumption
// about a low sun or an off-camera tower is needed.
export function shadowBuckets(casters){
 const groups=new Map(),wide=new Set()
 let sequence=0
 function remove(r){
  const group=r.bucket
  if(!group){wide.delete(r);return}
  group.members.delete(r);r.bucket=null
  if(!group.members.size)groups.delete(group.key)
 }
 function add(r){
  r.sequence=++sequence
  if(r.mover)return
  if(r.wide){wide.add(r);return}
  const b=r.box,i=Math.floor(b[0]/64),j=Math.floor(b[2]/64),key=i*65536+j
  let group=groups.get(key)
  if(!group){
   group={key,members:new Set(),box:[i*64+32,b[1],j*64+32,0,0,0]}
   groups.set(key,group)
  }
  const box=group.box
  for(let k=0;k<3;k++)box[k+3]=Math.max(box[k+3],Math.abs(b[k]-box[k])+b[k+3]+1e-5)
  group.members.add(r);r.bucket=group
 }
 const counts=(r,w)=>r.far?w.i>1||r.o.castShadow:w.i===0||r.size>w.texel*1.2
 const order=(a,b)=>a.key-b.key||a.sequence-b.sequence
 // A horizon-sized window covers most cells. Linear traversal avoids
 // both the bucket overhead and sorting a shuffled city-sized list.
 function horizon(w){
  const list=[]
  for(const r of casters.values())if(!r.mover&&counts(r,w)&&(r.wide||onWindow(w,r.box)))list.push(r)
  return list.sort((a,b)=>a.key-b.key).map(r=>r.proxy)
 }
 function gather(w){
  if(w.half>=560)return horizon(w)
  const list=[]
  for(const r of wide)if(counts(r,w))list.push(r)
  for(const group of groups.values()){
   if(!onWindow(w,group.box))continue
   for(const r of group.members)if(counts(r,w)&&onWindow(w,r.box))list.push(r)
  }
  list.sort(order)
  for(let i=0;i<list.length;i++)list[i]=list[i].proxy
  return list
 }
 return {add,remove,counts,gather}
}

// Only the first frame of a jump needs a complete census. While the
// replacement is drawing, keep the regular scan running for changes.
export function jumpScan(){
 const last=new T.Vector3()
 let active=false
 return (jump,aim,half)=>{
  if(!jump){active=false;return false}
  if(active&&last.distanceToSquared(aim)<half*half*.64)return false
  active=true;last.copy(aim)
  return true
 }
}

export function makeCascades({scene,renderer,sun,reduced=false,preset={}}){
 const query=new URLSearchParams(location.search),mode=query.get('cascades')
 const N=preset.map?.[0]||(reduced?1024:2048)
 if(mode==='0'||!patchChunks(T.ShaderChunk,{taps:reduced?[4,5,8]:[6,9,14],show:mode==='show'}))return makeSingle({renderer,sun,scene})
 // The pattern in soft edges moves from frame to frame where a history averages
 // it: the same question as in lens.js.
 const temporal=query.get('taa')!=='0'&&(query.get('gpu')!=='compact'||query.get('taa')==='1')
 // The sun and one light without power: the pair tells every program of this
 // scene that the maps exist, and carries the packed copies for the volume passes.
 const second=new T.DirectionalLight(0x000000,0);second.castShadow=true;second.name='Sun, far maps'
 scene.add(second,second.target)
 const lights=[sun,second],packs=[]
 for(const l of lights){l.shadow.mapSize.setScalar(1024);l.shadow.autoUpdate=false;l.shadow.needsUpdate=false;l.shadow.intensity=1}
 const stats={builds:[0,0,0,0],draws:0,moving:0,rects:0,casters:0,movers:0,scale:1,pending:0,units:2,megabytes:Math.round((LAYERS*N*N*4+2*4*(N/BLOCK)**2*8+2*1024*1024*4)/1e6),ms:0,static:0,ready:false,restored:0,shift:[0,0],off:false,part:{frames:0,scan:0,still:0,live:0,list:0,copy:0,draw:0,hints:0}}
 scene.userData.shadowStats=stats;scene.userData.shadowDirty??=[]

 // ---- graphics memory --------------------------------------------------
 let gpu=null
 const small=new T.WebGLRenderTarget(1,1),box4=new T.Vector4(),port=new T.Vector4()
 const layersRT=Array.from({length:LAYERS},()=>new T.WebGLRenderTarget(N,N,{depthBuffer:false}))
 const HEAD='#version 300 es\nprecision highp float;precision highp int;precision highp sampler2DArray;precision highp usampler2DArray;\n'
 const FULL=HEAD+'void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}'
 function build(){
  const gl=renderer.getContext(),props=renderer.properties,state=renderer.state
  const store=(type,format,size,depth,filter)=>{
   const t=gl.createTexture();state.activeTexture(gl.TEXTURE0);state.bindTexture(gl.TEXTURE_2D_ARRAY,t,gl.TEXTURE0)
   gl.texStorage3D(gl.TEXTURE_2D_ARRAY,1,format,size,size,depth)
   for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,filter],[gl.TEXTURE_MAG_FILTER,filter],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D_ARRAY,k,v)
   if(type)gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE),gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL)
   return t
  }
  const depth=store(true,gl.DEPTH_COMPONENT24,N,LAYERS-STILL.length,gl.LINEAR),still=store(false,gl.DEPTH_COMPONENT24,N,STILL.length,gl.NEAREST),raw=store(false,gl.RG32UI,N/BLOCK,COUNT,gl.NEAREST),hint=store(false,gl.RG32UI,N/BLOCK,COUNT,gl.NEAREST)
  const frame=(attach,texture,layer)=>{
   const f=gl.createFramebuffer();state.bindFramebuffer(gl.FRAMEBUFFER,f)
   gl.framebufferTextureLayer(gl.FRAMEBUFFER,attach,texture,0,layer)
   gl.drawBuffers([attach===gl.DEPTH_ATTACHMENT?gl.NONE:gl.COLOR_ATTACHMENT0])
   if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)console.error('[render] sun map layer '+layer+' is not complete')
   return f
  }
  const program=source=>{
   const p=gl.createProgram()
   for(const [type,text] of [[gl.VERTEX_SHADER,FULL],[gl.FRAGMENT_SHADER,HEAD+source]]){
    const s=gl.createShader(type);gl.shaderSource(s,text);gl.compileShader(s);gl.attachShader(p,s)
   }
   gl.linkProgram(p)
   // One question after linking. Asked before, it would start a second compilation of a
   // program that engine/program-bank.js has already finished.
   if(!gl.getProgramParameter(p,gl.LINK_STATUS)&&!gl.isContextLost())console.error('[render] sun map pass: '+gl.getProgramInfoLog(p))
   return {p,at:gl.getUniformLocation(p,'at'),span:gl.getUniformLocation(p,'span')}
  }
  // Depths have to be read as numbers here and compared by the materials.
  const plain=gl.createSampler()
  for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.NEAREST],[gl.TEXTURE_COMPARE_MODE,gl.NONE]])gl.samplerParameteri(plain,k,v)
  gpu={gl,props,depth,still,raw,hint,plain,vao:gl.createVertexArray(),
   layer:Array.from({length:LAYERS},(_,k)=>{const at=STILL.indexOf(k);return frame(gl.DEPTH_ATTACHMENT,at<0?depth:still,at<0?depthLayer[k]:at)}),
   rawFrame:Array.from({length:COUNT},(_,k)=>frame(gl.COLOR_ATTACHMENT0,raw,k)),
   hintFrame:Array.from({length:COUNT},(_,k)=>frame(gl.COLOR_ATTACHMENT0,hint,k)),
   reduce:program(`uniform sampler2DArray s;uniform ivec2 at;out uvec2 o;
    void main(){ivec2 p=ivec2(gl_FragCoord.xy)*${BLOCK};float lo=1.,hi=0.;
     for(int y=0;y<${BLOCK};y++)for(int x=0;x<${BLOCK};x++){float d=texelFetch(s,ivec3(p+ivec2(x,y),at.x),0).r;lo=min(lo,d);hi=max(hi,d);}
     o=uvec2(floatBitsToUint(lo),floatBitsToUint(hi));}`),
   // Nearest and farthest of a block and its neighbours, wide enough for the filter.
   spread:program(`uniform usampler2DArray s;uniform ivec2 at;out uvec2 o;
    void main(){ivec2 p=ivec2(gl_FragCoord.xy),top=textureSize(s,0).xy-1;float lo=1.,hi=0.;
     for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 d=uintBitsToFloat(texelFetch(s,ivec3(clamp(p+ivec2(x,y),ivec2(0),top),at.x),0).xy);lo=min(lo,d.x);hi=max(hi,d.y);}
     o=uvec2(floatBitsToUint(lo),floatBitsToUint(hi));}`),
   // Depth is written by drawing it. Copying between layers with blitFramebuffer took the
   // wrong layer now and then in Direct3D under the browser: for one frame a house had no
   // shadow or the street lay in one, and it blinked while the viewer moved.
   carry:program('uniform sampler2DArray s;uniform ivec2 at;void main(){gl_FragDepth=texelFetch(s,ivec3(ivec2(gl_FragCoord.xy),at.x),0).r;}'),
   // The volume and reflection passes read packed 8 bit maps in units of ${RANGE} m.
   // The farther of two texels and some centimetres keep them free of acne.
   pack:program(`uniform sampler2DArray s;uniform ivec2 at;uniform float span;out vec4 o;
    void main(){ivec2 p=ivec2(gl_FragCoord.xy)*at.y;float d=0.;
     for(int y=0;y<2;y++)for(int x=0;x<2;x++)d=max(d,texelFetch(s,ivec3(p+ivec2(x,y)*(at.y-1),at.x),0).r);
     if(d<1.)d=(d-.5)*span+.50004;
     if(d>=1.){o=vec4(1.);return;}
     float n=floor(max(d,0.)*16777216.),b=mod(n,256.),g=mod(floor(n/256.),256.);
     o=vec4(vec3(floor(n/65536.),g,b)/255.,0.);}`)
  }
  props.get(sunUniforms.zvSunMap.value).__webglTexture=depth
  props.get(sunUniforms.zvSunHint.value).__webglTexture=hint
  layersRT.forEach((t,k)=>{const p=props.get(t);p.__webglFramebuffer=gpu.layer[k];p.__webglInit=true})
  for(const w of windows)w.now=null
  jobs[0]=jobs[1]=null;spare.splice(0,2,...SPARE);kept.splice(0,4,0,1,2,3);fresh.fill(1);touched.forEach(t=>t.fill(0));stats.ready=false
 }

 // ---- casters ----------------------------------------------------------
 // One entry per casting mesh. three draws stand-ins of them: same geometry and
 // matrices, no children, and one solid depth material for all opaque parts.
 const NONE=[],every=new T.Layers();every.enableAll()
 const SOLID=new T.MeshBasicMaterial({side:T.DoubleSide})
 const solid=Array.from({length:4},()=>new T.MeshDepthMaterial({side:T.DoubleSide,colorWrite:false}))
 const casters=new Map(),known=new WeakMap(),stack=[],bounds=new T.Box3(),one=new T.Matrix4(),point=new T.Vector3()
 const going=[] // the entries that move now
 let stamp=0
 const cutout=m=>!m||m.visible===false||m.alphaToCoverage||m.alphaTest>0&&(m.map||m.alphaMap)||m.displacementMap&&m.displacementScale
 function standIn(o,force){
  const p=Object.create(o)
  p.children=NONE;p.visible=p.castShadow=true;p.frustumCulled=false;p.layers=every
  // three releases instance buffers through the events of the real mesh.
  p.addEventListener=(t,f)=>o.addEventListener(t,f);p.hasEventListener=(t,f)=>o.hasEventListener(t,f)
  if(force||!o.customDepthMaterial&&!(Array.isArray(o.material)?o.material.some(cutout):cutout(o.material))){
   p.material=SOLID;p.customDepthMaterial=solid[o.isSkinnedMesh?2:o.isBatchedMesh?3:o.isInstancedMesh?1:0]
  }else p.material=bothSides(o.material)
  return p
 }
 function measure(r){
  const o=r.o,g=o.geometry
  r.matrix.set(o.matrixWorld.elements)
  if(!g.boundingSphere)g.computeBoundingSphere()
  const s=g.boundingSphere,k=o.matrixWorld.getMaxScaleOnAxis()
  r.reach=(s.radius+s.center.length())*k;r.size=s.radius*k
  if(o.isInstancedMesh){
   if(o.count){o.getMatrixAt(0,one);r.size*=one.getMaxScaleOnAxis()}
   r.version=o.instanceMatrix.version
   if(r.wide)return
   o.computeBoundingBox();bounds.copy(o.boundingBox)
  }else{
   if(r.wide)return
   if(!g.boundingBox)g.computeBoundingBox()
   bounds.copy(g.boundingBox)
  }
  bounds.applyMatrix4(o.matrixWorld)
  const {min:a,max:b}=bounds
  if(!(b.x>=a.x)){r.wide=true;return}
  r.box=[(a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2,(b.x-a.x)/2,(b.y-a.y)/2,(b.z-a.z)/2]
 }
 const buckets=shadowBuckets(casters),{counts,gather}=buckets,firstJump=jumpScan()
 function touch(r,now){
  if(r.wide||r.mover||!r.box)return
  for(const w of windows)if(!w.dirty){
   const job=jobs[w.i>>1]
   const next=job?.i===w.i?job.w:null
   if(w.now&&counts(r,w.now)&&onWindow(w.now,r.box)||next&&counts(r,next)&&onWindow(next,r.box))w.dirty=now
  }
 }
 // Any turn, stretch or move shows in one of these.
 const same=(m,e)=>Math.abs(m[12]-e[12])<1e-4&&Math.abs(m[14]-e[14])<1e-4&&Math.abs(m[13]-e[13])<1e-4&&Math.abs(m[0]-e[0])<1e-5&&Math.abs(m[8]-e[8])<1e-5&&Math.abs(m[5]-e[5])<1e-5&&Math.abs(m[1]-e[1])<1e-5&&Math.abs(m[2]-e[2])<1e-5&&Math.abs(m[4]-e[4])<1e-5&&Math.abs(m[6]-e[6])<1e-5&&Math.abs(m[9]-e[9])<1e-5&&Math.abs(m[10]-e[10])<1e-5
 // Same material after each other, then same geometry.
 const order=r=>(r.proxy.customDepthMaterial?.id??0)*1e6+r.o.geometry.id
 function note(o,now){
  let r=casters.get(o)
  if(!r&&(r=known.get(o))&&r.material===o.material&&r.geometry===o.geometry&&!r.mover&&same(r.matrix,o.matrixWorld.elements)&&(!o.isInstancedMesh||r.wide||r.version===o.instanceMatrix.version&&r.count===o.count)){
   // Detail that comes and goes with distance: nothing has to be measured again.
   r.stamp=stamp;casters.set(o,r);buckets.add(r);touch(r,now);return
  }
  if(!r||!casters.has(o)){
   r={o,geometry:o.geometry,material:o.material,far:!!o.userData.farCaster,lasting:!!o.isSkinnedMesh||!!o.userData.movingCaster||/^(city|mid) traffic/i.test(o.name),mover:false,at:0,wide:!!o.userData.town,box:null,size:0,reach:0,count:o.count||0,version:undefined,matrix:new Float64Array(16),proxy:standIn(o),stamp,key:0,bucket:null,sequence:0}
   if(o.userData.periodStage)r.stage=o.isInstancedMesh?o.count:o.geometry.drawRange.count
   r.key=order(r)
   r.mover=r.lasting;if(r.mover)going.push(r)
   casters.set(o,r);known.set(o,r);measure(r);buckets.add(r);touch(r,now);return
  }
  r.stamp=stamp
  if(r.material!==o.material){r.material=o.material;r.proxy=standIn(o);r.key=order(r);touch(r,now)}
  if(r.geometry!==o.geometry){
   touch(r,now);buckets.remove(r)
   r.geometry=o.geometry;r.key=order(r)
   measure(r);buckets.add(r);touch(r,now)
  }
  if(r.lasting)return
  // Time-lapse geometry changes its visible prefix without changing
  // the transform or the instance buffer. Visibility is handled by scan.
  if(r.stage!==undefined){
   const n=o.isInstancedMesh?o.count:o.geometry.drawRange.count
   if(n!==r.stage){
    touch(r,now);r.stage=n
    if(o.isInstancedMesh){buckets.remove(r);measure(r);r.count=o.count;buckets.add(r);touch(r,now)}
   }
   return
  }
  // A renderer may shorten an instance prefix without rewriting its buffer.
  if(o.isInstancedMesh&&!r.wide&&r.count!==o.count&&r.version===o.instanceMatrix.version){
   touch(r,now);buckets.remove(r);measure(r);r.count=o.count;buckets.add(r);touch(r,now)
  }
  // A list that is rewritten while the viewer moves has no lasting box. It is
  // drawn in every window and asks for a new picture only when it has grown or
  // shrunk noticeably, not when one entry follows another.
  if(o.isInstancedMesh&&(r.wide||r.version!==o.instanceMatrix.version)){
   if(!r.wide){
    touch(r,now);buckets.remove(r);r.wide=true;buckets.add(r)
   }
   if(Math.abs(o.count-r.count)>Math.max(3,r.count*.04)){r.count=o.count;for(const w of windows)if(w.now&&counts(r,w.now))w.dirty||=now}
  }
  if(!same(r.matrix,o.matrixWorld.elements)){
   // Something that was still is moving now: out of the cached maps.
   touch(r,now);if(!r.mover){buckets.remove(r);going.push(r)}
   r.mover=true;r.at=now;r.matrix.set(o.matrixWorld.elements)
  }else if(r.mover&&now-r.at>1500){r.mover=false;going.splice(going.indexOf(r),1);measure(r);buckets.add(r);touch(r,now)}
 }
 // The traffic farther than 26 m casts too, though its meshes do not say so.
 const casts=(o,layers)=>o.isInstancedMesh&&!o.count?false:o.castShadow?o.layers.test(layers)||!!o.userData.farCaster:!!o.userData.farCaster||o.isInstancedMesh&&o.name==='Mid traffic'
 // Walks the scene in portions: all of it takes some frames.
 function scan(limit,layers,now){
  const skip=scene.userData.walkerCasters,me=scene.userData.playerCaster
  if(!stack.length){stack.push(scene);stamp++}
  while(stack.length&&limit-->0){
   const o=stack.pop()
   if(o.visible===false||o===skip||o===me)continue
   if(o.isMesh&&casts(o,layers))note(o,now)
   const c=o.children;for(let k=0;k<c.length;k++)stack.push(c[k])
  }
  if(stack.length)return
  for(const r of casters.values())if(r.stamp!==stamp){touch(r,now);buckets.remove(r);casters.delete(r.o);if(r.mover)going.splice(going.indexOf(r),1)}
  // Doors, hit cars and the tiles of the streamed town report what they changed.
  // The town stops at 400 boxes, after that nobody knows what is missing.
  const boxes=scene.userData.shadowDirty
  if(boxes?.length>=400){boxes.length=0;for(const w of windows)w.dirty||=now}
  else if(boxes?.length)for(const b of boxes.splice(0))touch({o:sun,far:true,size:1e9,box:[(b.min.x+b.max.x)/2,(b.min.y+b.max.y)/2,(b.min.z+b.max.z)/2,(b.max.x-b.min.x)/2,(b.max.y-b.min.y)/2,(b.max.z-b.min.z)/2]},now)
  stats.casters=casters.size
 }

 // ---- drawing through three --------------------------------------------
 // three's own shadow pass uploads geometry, picks depth materials and calls the
 // hooks of the meshes. It gets a light whose views are the parts to draw now.
 const bag={visible:true,layers:every,children:NONE},parts=[],cameras=[],ones=new T.Vector2(1,1),view4=new T.Vector4(0,0,1,1),frustum=new T.Frustum()
 let shown=null,turn=0;const CAMERAS=24
 const lamp={isLight:true,shadow:{autoUpdate:true,needsUpdate:true,mapSize:new T.Vector2(1,1),map:small,
  getFrameExtents:()=>ones,getViewportCount:()=>parts.length,getViewport:()=>view4,getFrustum:()=>frustum,
  get camera(){return shown},
  updateMatrices(light,k){
   const {layer,window:w,list,clear}=parts[k],gl=gpu.gl
   renderer.setRenderTarget(layersRT[layer])
   if(clear){renderer.state.setScissorTest(false);renderer.state.buffers.depth.setMask(true);gl.clearBufferfv(gl.DEPTH,0,[1])}
   // A camera of its own per part: three takes over a projection only when the
   // camera object changes. The count goes on over all passes of a frame, so none is
   // used again right after it has served another window.
   shown=cameras[turn]||(cameras[turn]=new T.OrthographicCamera());turn=(turn+1)%CAMERAS
   Object.assign(shown,{left:-w.half,right:w.half,top:w.half,bottom:-w.half,near:0,far:w.R});shown.updateProjectionMatrix()
   shown.matrixWorld.makeBasis(w.right,w.up,w.dir).setPosition(point.set(0,0,0).addScaledVector(w.right,w.a).addScaledVector(w.up,w.b).addScaledVector(w.dir,w.c+w.R/2))
   shown.matrixWorldInverse.copy(shown.matrixWorld).invert()
   frustum.setFromProjectionMatrix(one.multiplyMatrices(shown.projectionMatrix,shown.matrixWorldInverse))
   bag.children=list
  }}}
 function draw(camera){
  if(!parts.length)return
  const map=renderer.shadowMap
  map.needsUpdate=true;lamp.shadow.needsUpdate=true
  original.call(map,[lamp],bag,camera)
  parts.length=0;bag.children=NONE
 }

 // ---- own passes -------------------------------------------------------
 function copy(from,to,rects){
  const f=N/CELLS
  renderer.setRenderTarget(layersRT[to])
  raw((gl,s)=>{
   s.buffers.depth.setTest(true);s.buffers.depth.setMask(true);s.buffers.depth.setFunc(T.AlwaysDepth)
   s.viewport(port.set(0,0,N,N));s.setScissorTest(true)
   s.bindTexture(gl.TEXTURE_2D_ARRAY,gpu.still,gl.TEXTURE0);gl.bindSampler(0,gpu.plain);s.useProgram(gpu.carry.p);gl.uniform2i(gpu.carry.at,STILL.indexOf(from),1)
   for(const r of rects){s.scissor(box4.set(r[0]*f,r[1]*f,(r[2]-r[0])*f,(r[3]-r[1])*f));gl.drawArrays(gl.TRIANGLES,0,3)}
   s.buffers.depth.setFunc(T.LessEqualDepth);s.buffers.depth.setTest(false)
  })
 }
 function raw(f){
  const {gl,vao}=gpu,s=renderer.state,before=gl.getParameter(gl.VERTEX_ARRAY_BINDING)
  s.setBlending(T.NoBlending);s.disable(gl.CULL_FACE);s.disable(gl.POLYGON_OFFSET_FILL);s.buffers.color.setMask(true);s.buffers.depth.setTest(false);s.buffers.stencil.setTest(false)
  s.activeTexture(gl.TEXTURE0);gl.bindVertexArray(vao)
  try{f(gl,s)}finally{gl.bindSampler(0,null);gl.bindVertexArray(before);s.setScissorTest(false)}
 }
 const full=[[0,0,CELLS,CELLS]]
 function hints(i,layer,rects){
  raw((gl,s)=>{
   const n=N/BLOCK,f=n/CELLS
   s.viewport(port.set(0,0,n,n));s.setScissorTest(true)
   const run=(pass,frame,texture,grow)=>{
    s.bindFramebuffer(gl.FRAMEBUFFER,frame);s.bindTexture(gl.TEXTURE_2D_ARRAY,texture,gl.TEXTURE0);s.useProgram(pass.p)
    gl.uniform2i(pass.at,grow?i:depthLayer[layer],1)
    for(const r of rects){
     const x=Math.max(0,r[0]*f-grow),y=Math.max(0,r[1]*f-grow)
     s.scissor(box4.set(x,y,Math.min(n,r[2]*f+grow)-x,Math.min(n,r[3]*f+grow)-y));gl.drawArrays(gl.TRIANGLES,0,3)
    }
   }
   gl.bindSampler(0,gpu.plain);run(gpu.reduce,gpu.rawFrame[i],gpu.depth,0)
   gl.bindSampler(0,null);run(gpu.spread,gpu.hintFrame[i],gpu.raw,1)
  })
 }
 function pack(k,w,layer){
  const size=Math.min(1024,N),l=lights[k]
  const target=packs[k]||(packs[k]=new T.WebGLRenderTarget(size,size,{minFilter:T.NearestFilter,magFilter:T.NearestFilter,depthBuffer:false}))
  renderer.setRenderTarget(target)
  raw((gl,s)=>{
   s.setScissorTest(false);const at=STILL.indexOf(layer);s.bindTexture(gl.TEXTURE_2D_ARRAY,at<0?gpu.depth:gpu.still,gl.TEXTURE0);gl.bindSampler(0,gpu.plain)
   s.useProgram(gpu.pack.p);gl.uniform2i(gpu.pack.at,at<0?depthLayer[layer]:at,N/size);gl.uniform1f(gpu.pack.span,w.R/RANGE)
   gl.drawArrays(gl.TRIANGLES,0,3)
  })
  l.shadow.map=target;sunMatrix({...w,R:RANGE},l.shadow.matrix)
 }

 // ---- cached windows ---------------------------------------------------
 const windows=Array.from({length:COUNT},(_,i)=>({i,now:null,dirty:0,built:0,hole:-1e9}))
 const jobs=[null,null],kept=[0,1,2,3],spare=[...SPARE],fresh=[1,1],touched=[new Uint8Array(CELLS*CELLS),new Uint8Array(CELLS*CELLS)],wasTouched=[new Uint8Array(CELLS*CELLS),new Uint8Array(CELLS*CELLS)]
 const sunNow=new T.Vector3();let worked=0
 const dir=new T.Vector3(0,1,0),eye=new T.Vector3(),look=new T.Vector3(),flat=new T.Vector3(),aims=Array.from({length:COUNT},()=>new T.Vector3())
 let floor=0,aloft=false,scale=1,rush=0,share=.02,frame=0,due=true
 function follow(camera){
  eye.setFromMatrixPosition(camera.matrixWorld);look.set(0,0,-1).transformDirection(camera.matrixWorld)
  flat.set(look.x,0,look.z);const level=flat.length();if(level>1e-4)flat.divideScalar(level)
  const alt=aloft?Math.max(4,eye.y-floor):0
  scale=aloft?airScale(alt,scale):1
  // From the air the nearest window lies where the lower edge of the picture
  // meets the ground.
  const down=Math.asin(Math.min(1,Math.max(-1,-look.y))),ahead=aloft?alt/Math.tan(Math.min(1.5,Math.max(.25,down+.3))):0
  for(let i=0;i<COUNT;i++){
   const h=halfWidth(i,scale),far=Math.min(ahead,h*1.6)+h*AHEAD[i]*(aloft?.8:1)*Math.min(1,level*2.5)
   aims[i].set(eye.x+flat.x*far+stats.shift[0],floor+(aloft?0:Math.min(1.2,h*.05)),eye.z+flat.z*far+stats.shift[1])
  }
 }
 // Why a window has to be drawn again: 0 not at all, 3 at once.
 function need(i,now){
  const w=windows[i],n=w.now,a=aims[i]
  if(!n)return 3
  const off=drift(n,a.x,a.y,a.z),swing=n.dir.distanceToSquared(dir)
  if(off>.95||swing>.0012&&now-w.built>110)return 3
  if(n.half!==halfWidth(i,scale)||off>SLACK[i])return 2
  if(swing>TURN[i]**2&&now-w.built>145)return 2
  if(w.dirty&&now-w.built>PAUSE[i]*(rush>now?250:now-w.hole<ARRIVING?200:1000))return 1
  return 0
 }
 function start(lane,now){
  const near=lane===0,[p,q]=near?[0,1]:[2,3],a=need(p,now),b=need(q,now)
  if(!a&&!b)return null
  const i=b>a?q:p,t=aims[i],w=sunWindow(i,dir,t.x,t.y,t.z,{scale,texels:N})
  // Hurry after a jump, a new hour or at the start. A fast drive only outruns the
  // small window, and the next one is there.
  if(Math.max(a,b)===3&&(i>0||!windows[0].now||windows[0].now.dir.distanceToSquared(dir)>.0012))rush=now+(i>1?600:300)
  if(Math.max(a,b)===3)windows[i].hole=now
  windows[i].dirty=0
  return jobs[lane]={i,w,list:gather(w),at:0,clear:true}
 }
 // Some draws for every lane, more when a picture is missing altogether.
 function advance(lane,camera,now){
  if(jobs[lane]&&drift(jobs[lane].w,aims[jobs[lane].i].x,aims[jobs[lane].i].y,aims[jobs[lane].i].z)>.95)jobs[lane]=null
  let left=Math.min(140,Math.max(14,Math.round(.5/share)));const swaps=[]
  if(rush>now){
   // A crossing can invalidate a near map while a distant layer is still warming.
   // Keep drawing the previous complete maps while their replacements are assembled.
   const cold=!windows[lane*2].now||!windows[lane*2+1].now
   left=cold?(lane===0?1e6:Math.max(180,left)):Math.min(90,Math.max(36,left))
  }
  while(left>0){
   const job=jobs[lane]||start(lane,now);if(!job)break
   const list=job.list.slice(job.at,job.at+left)
   if(list.length||job.clear)parts.push({layer:spare[lane],window:job.w,list,clear:job.clear})
   job.clear=false;job.at+=list.length;left-=Math.max(list.length,1);stats.draws+=list.length
   if(job.at<job.list.length)break
   jobs[lane]=null
   const w=windows[job.i],old=kept[job.i]
   kept[job.i]=spare[lane];spare[lane]=old;w.now=job.w;w.built=now;stats.builds[job.i]++;swaps.push(job.i)
   // The spare is the layer of the picture just replaced: draw before it is reused.
   draw(camera)
   if(rush<=now||lane===1)break
  }
  return swaps
 }

 // ---- moving casters ---------------------------------------------------
 const ball=[0,0,0,0,0,0]
 function mark(w,cells,x,y,z,r){
  const f=CELLS/w.W,a=(dot(w.right,x,y,z)-w.a)*f+CELLS/2,b=(dot(w.up,x,y,z)-w.b)*f+CELLS/2,s=r*f
  const x0=Math.max(0,Math.floor(a-s)),x1=Math.min(CELLS-1,Math.floor(a+s)),y0=Math.max(0,Math.floor(b-s)),y1=Math.min(CELLS-1,Math.floor(b+s))
  if(x1<x0||y1<y0)return false
  for(let v=y0;v<=y1;v++)for(let u=x0;u<=x1;u++)cells[v*CELLS+u]=1
  return true
 }
 // Rigs outside of the ordinary scene graph: nearby pedestrians and the player.
 const rigs=new WeakMap(),moving=[],seenByWindow=[[],[]],rects=[null,null],playerParts=[]
 let usedMovers=0
 function recordMover(proxy,x,y,z,reach,coarse=null,many=null){
  let m=moving[usedMovers]
  if(!m)m=moving[usedMovers]={proxy,coarse,many,x,y,z,reach}
  else{m.proxy=proxy;m.coarse=coarse;m.many=many;m.x=x;m.y=y;m.z=z;m.reach=reach}
  usedMovers++
 }
 // A dressed rig is one skeleton under many meshes. Its shadow needs one draw.
 // Looks and lips move by millimetres, so the shapes of the face stay out. The
 // body has 126 thousand triangles: 6 mm are enough for the nearest window and
 // 3 cm for the next.
 let suit={key:'',proxies:null,cut:[]}
 function tailored(meshes){
  const key=meshes.map(o=>o.id).join();if(key===suit.key)return suit.proxies
  for(const g of suit.cut)g.dispose();suit={key,proxies:null,cut:[]}
  const [a]=meshes,alike=o=>o.isSkinnedMesh&&o.skeleton.bones.length===a.skeleton.bones.length&&o.skeleton.bones.every((b,k)=>b===a.skeleton.bones[k])&&o.skeleton.boneInverses.every((m,k)=>same(m.elements,a.skeleton.boneInverses[k].elements))
   &&same(o.bindMatrix.elements,a.bindMatrix.elements)&&same(o.matrixWorld.elements,a.matrixWorld.elements)
  if(meshes.length<2||!meshes.every(alike))return null
  const geometry=new T.BufferGeometry(),index=[]
  let count=0;for(const o of meshes)count+=o.geometry.attributes.position.count
  for(const [name,size,Kind] of [['position',3,Float32Array],['skinIndex',4,Uint16Array],['skinWeight',4,Float32Array]]){
   const out=new Kind(count*size);let n=0
   for(const o of meshes){const from=o.geometry.attributes[name];for(let k=0;k<from.count;k++)for(let c=0;c<size;c++)out[n++]=from.getComponent(k,c)}
   geometry.setAttribute(name,new T.BufferAttribute(out,size))
  }
  let base=0
  for(const o of meshes){const g=o.geometry,n=g.index?g.index.count:g.attributes.position.count;for(let k=0;k<n;k++)index.push(base+(g.index?g.index.getX(k):k));base+=g.attributes.position.count}
  suit.proxies=[.006,.03].map(cell=>{
   const g=new T.BufferGeometry(),p=standIn(a,true);g.attributes=geometry.attributes
   g.setIndex(thinIndex(geometry.attributes.position,index,cell));p.geometry=g;suit.cut.push(g);return p
  })
  return suit.proxies
 }
 function troop(group,lift,reach){
  if(!group?.visible)return
  if(!group.parent)group.updateMatrixWorld(true)
  if(group===scene.userData.playerCaster){
   const parts=playerParts;parts.length=0;group.traverseVisible(o=>{if(o.isMesh)parts.push(o)})
   const two=parts.length?tailored(parts):null
   if(two){const e=group.children[0].matrixWorld.elements;recordMover(two[0],e[12],e[13]+lift,e[14],reach,two[1]);return}
  }
  group.traverseVisible(o=>{
   if(!o.isMesh||o.isInstancedMesh&&!o.count)return
   let p=rigs.get(o);if(!p){rigs.set(o,p=standIn(o,true))}
   // A skinned mesh stands where its root is, the player where the model is.
   const e=(group===scene.userData.playerCaster?group.children[0]:o).matrixWorld.elements
   recordMover(p,e[12],e[13]+lift,e[14],reach)
  })
 }
 function movers(){
  usedMovers=0;playerParts.length=0
  for(const r of going){
   const o=r.o
   if(o.visible===false)continue
   if(!o.isInstancedMesh){point.copy(o.geometry.boundingSphere.center).applyMatrix4(o.matrixWorld);recordMover(r.proxy,point.x,point.y,point.z,Math.max(r.size,.2));continue}
   if(o.count)recordMover(r.proxy,0,0,0,r.reach,null,o)
  }
  troop(scene.userData.walkerCasters,.95,1.35);troop(scene.userData.playerCaster,1,1.45)
  moving.length=usedMovers
  return moving
 }
 function live(camera,blocks,restore){
  const part=stats.part,t0=performance.now(),list=movers();stats.movers=list.length;stats.moving=stats.rects=0
  rects.fill(null)
  for(let i=0;i<2;i++){
   const w=windows[i].now;if(!w)continue
   const was=wasTouched[i],cells=touched[i];was.set(cells);cells.fill(0)
   const seen=seenByWindow[i];seen.length=0
   for(const m of list){
    let on=false
    if(m.many){
     const a=m.many.instanceMatrix.array
     for(let k=0,n=m.many.count;k<n;k++){point.set(a[k*16+12],a[k*16+13],a[k*16+14]).applyMatrix4(m.many.matrixWorld);if(mark(w,cells,point.x,point.y,point.z,m.reach))on=true}
    }else on=mark(w,cells,m.x,m.y,m.z,m.reach)
    if(on)seen.push(i&&m.coarse||m.proxy)
   }
   let back
   if(fresh[i])back=full
   else{for(let k=0;k<was.length;k++)was[k]|=cells[k];back=fewRects(cellRects(was))}
   if(!back.length)continue
   const t=performance.now();copy(kept[i],LIVE[i],back);part.copy+=performance.now()-t
   rects[i]=back;stats.rects+=back.length;fresh[i]=0
   if(seen.length){parts.push({layer:LIVE[i],window:w,list:seen,clear:false});stats.moving+=seen.length}
  }
  const t1=performance.now();draw(camera)
  const t2=performance.now();if(blocks)for(let i=0;i<2;i++)if(windows[i].now&&(restore||rects[i]))hints(i,LIVE[i],restore?full:rects[i])
  part.list+=t1-t0;part.draw+=t2-t1;part.hints+=performance.now()-t2
 }

 // ---- every render call ------------------------------------------------
 let original,periodRevision,blocksCurrent=false
 const at=new T.Vector3()
 // The maps are the same for every camera. The matrices start at the camera.
 function hand(camera){
  at.setFromMatrixPosition(camera.matrixWorld);at.set(Math.fround(at.x),Math.fround(at.y),Math.fround(at.z))
  for(let i=0;i<COUNT;i++){
   const w=windows[i].now,m=sunUniforms['zvSun'+i].value
   if(w&&!stats.off){
    // Behind the point of the layer and of the frame number: how far the sun has turned.
    const turned=v=>.5+Math.min(.49,Math.max(-.49,10*dot(v,dir.x-w.dir.x,dir.y-w.dir.y,dir.z-w.dir.z)))
    sunMatrix(w,m,at,depthLayer[i<2?LIVE[i]:kept[i]]+turned(w.right),(temporal?frame%8:0)+turned(w.up))
   }else m.multiplyScalar(0)
  }
 }
 function work(camera){
  // Nothing can be made while the graphics memory is gone. The restored event clears gpu.
  if(renderer.getContext().isContextLost())return
  const now=performance.now(),{render}=renderer.info,calls=render.calls
  frame++;stats.draws=0
  if(!gpu||gpu.props!==renderer.properties)build()
  // A half-drawn shadow layer may already contain tomorrow's building.
  // Retire in-flight jobs and cached maps on site/era changes only.
  if(periodRevision!==scene.userData.zvPeriodShadow){
   periodRevision=scene.userData.zvPeriodShadow
   jobs.fill(null);stack.length=0;fresh.fill(1)
   for(const w of windows){w.now=null;w.dirty=0}
   rush=now+250
  }
  sunNow.copy(sun.position).sub(sun.target.position)
  if(sunNow.lengthSq()<.5)return
  sunNow.normalize();if(sunNow.y<.02){sunNow.y=.02;sunNow.normalize()}
  easeSun(dir,sunNow,(now-worked)/1000);worked=now
  follow(camera)
  const jump=!windows[1].now||drift(windows[1].now,aims[1].x,aims[1].y,aims[1].z)>.95
  const census=firstJump(jump,aims[1],halfWidth(1,scale))
  if(census)stack.length=0
  scan(census||!windows[1].now||frame<3?1e6:350,camera.layers,now)
  const t=performance.now(),swaps=[...advance(0,camera,now),...advance(1,camera,now)]
  draw(camera)
  const spent=performance.now()-t
  if(stats.draws>20&&rush<now)share+=(Math.min(.2,spent/stats.draws)-share)*.1
  // Match the receiver branch to the committed width, not the requested altitude.
  // A high flight samples depth directly. Restore all hints on the first low frame.
  const blocks=(windows[0].now?.W??0)<=32,restore=blocks&&!blocksCurrent
  if(restore)for(let i=2;i<COUNT;i++)if(windows[i].now)hints(i,kept[i],full)
  for(const i of swaps){
   if(i<2)fresh[i]=1;else if(blocks&&!restore)hints(i,kept[i],full)
   if(i===1||i===2)pack(i-1,windows[i].now,kept[i])
  }
  const u=performance.now()
  live(camera,blocks,restore);blocksCurrent=blocks
  const v=performance.now(),part=stats.part;part.frames++;part.scan+=t-now;part.still+=u-t;part.live+=v-u
  stats.static=stats.draws;stats.scale=scale;stats.pending=(jobs[0]?jobs[0].list.length-jobs[0].at:0)+(jobs[1]?jobs[1].list.length-jobs[1].at:0)
  stats.ready=windows.every(w=>w.now);stats.calls=render.calls-calls;stats.ms=performance.now()-now
 }
 function pass(list,sc,camera){
  const map=renderer.shadowMap
  if(sc!==scene)return original.call(map,list,sc,camera)
  const rest=list.filter(l=>l!==sun&&l!==second)
  if(rest.length)original.call(map,rest,sc,camera)
  map.needsUpdate=false
  if(!map.enabled||!list.includes(sun))return
  // Probes and mirrors use the maps of the frame. Only the viewer moves them.
  if(due&&!camera.userData.zvMirror&&camera.isPerspectiveCamera&&!camera.parent?.isCubeCamera&&camera.parent?.type!=='CubeCamera'){
   due=false
   const rt=renderer.getRenderTarget(),face=renderer.getActiveCubeFace(),mip=renderer.getActiveMipmapLevel()
   try{work(camera)}finally{renderer.setRenderTarget(rt,face,mip)}
  }
  if(gpu)hand(camera)
 }
 function install(){original=renderer.shadowMap.render;renderer.shadowMap.render=pass}
 install()
 // A restored context comes with a new shadow pass object and empty memory.
 renderer.domElement.addEventListener('webglcontextrestored',()=>{gpu=null;stats.restored++;for(const p of packs)p?.dispose();packs.length=0;for(const l of lights)l.shadow.map=null;if(renderer.shadowMap.render!==pass)install()})

 // The app calls fit every few metres, with the ground under the viewer.
 function fit(x,y,z,air){
  floor=y;aloft=!!air
  sunNow.copy(sun.position).sub(sun.target.position)
  if(sunNow.lengthSq()<.5)return
  sunNow.normalize();sun.target.position.set(x,y,z);sun.target.updateMatrixWorld()
  sun.position.copy(sun.target.position).addScaledVector(sunNow,745)
 }
 // For the lab: what is in the maps.
 stats.inside=()=>({casters,windows,kept,gpu,going})
 // Everything that casts, seen or not, as it is drawn here: for whoever links programs
 // ahead. A shadow comes from behind the viewer too, and its program stopped the frame.
 function casting(layers,view=scene){
  const list=[]
  view.traverseVisible(o=>{if(o.isMesh&&o.geometry?.attributes?.position&&casts(o,layers))list.push(standIn(o))})
  for(const g of [scene.userData.walkerCasters,scene.userData.playerCaster])g?.traverseVisible(o=>{if(o.isMesh)list.push(standIn(o,true))})
  return list
 }
 return {fit,tick(){due=true},lights,mapSize:[N,N],stats,casting}
}

// ?cascades=0: the original single 120 m sun map, for comparison and low presets.
function makeSingle({renderer,sun,scene}){
 const dir=new T.Vector3()
 function fit(x,y,z,air,size){
  dir.copy(sun.position).sub(sun.target.position)
  if(dir.lengthSq()<.5)dir.set(0,1,0);else dir.normalize()
  sun.target.position.set(x,y,z)
  sun.position.copy(sun.target.position).addScaledVector(dir,745)
  const c=sun.shadow.camera
  Object.assign(c,{left:-size,right:size,top:size,bottom:-size});c.updateProjectionMatrix()
  renderer.shadowMap.needsUpdate=true
 }
 let periodRevision
 function tick(){
  if(periodRevision===scene.userData.zvPeriodShadow)return
  periodRevision=scene.userData.zvPeriodShadow
  sun.shadow.needsUpdate=renderer.shadowMap.needsUpdate=true
 }
 return {fit,tick,lights:[sun],mapSize:[3072]}
}
