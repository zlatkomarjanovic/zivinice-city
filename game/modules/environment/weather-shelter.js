// Where is it dry, and what is a place used for? One picture of the town from straight
// above, 168 m wide around the viewer (wider from the air), holds the height of the topmost
// surface for every 40 cm: roofs, canopies, bridges, parasols. A point that lies lower than
// the picture says has a roof over it. This covers halls, shops, the Bingo garage and
// underpasses without a list of rooms, and works for every building that is added later.
//
//   const shelter=createShelter(city,{renderer,energy})
//   shelter.tick({x,z,alt,cam}) draws again when the viewer leaves the middle, and
//                               every 25 s for doors, stalls and late houses
//   shelter.over(x,y,z)         metres to the roof above a point, 0 under open sky
//   shelter.use(x,z)            0 trodden walk to .5 untouched, above 1 a lane:
//                               1 + metres to its edge / 8. undefined outside
//
// The picture shares a texture with the terrain (red channel) that every material
// reads already, see zvAloft in daylight.js and zsFromAbove in engine/surface-weather.js:
//   green  (height of the topmost surface - zero)/8        zero = zvShelter.w
//   blue   metres the ground lies below its surroundings: gutters and dips
//   alpha  the use of the ground, blurred. Snow lies by it, wheels run by it
// Small things on a street (paint, covers, patches, posts) take the use of what is around
// them. Trees, people, moving cars, wires and thin things are left out. In the steady state
// this costs nothing. A new picture is drawn in four quarters, one per frame, and sorted in
// four small passes after that.
import {useGLSL} from './engine/surface-weather.js'
const N=421,STEP=.4
// From the air a wider picture with coarser steps: metres per texel by height above ground.
export const stepAt=(alt,last=STEP)=>{
 const list=[[48,.4],[130,.8],[330,1.6],[1e9,2.8]],k=list.findIndex(([h])=>alt<h),old=list.findIndex(([,s])=>s===last)
 // It does not swing between two sizes when somebody hovers at the limit.
 return k<old&&alt>list[old-1][0]*.86?last:list[k][1]
}
const SKIP=/leaf|lawn|treecard|grass|glow|decal/i

export function createShelter(city,{renderer,energy}){
 const {T,scene}=city
 if(!renderer.extensions.has('EXT_color_buffer_float')&&!renderer.extensions.has('EXT_color_buffer_half_float'))return null
 const kind={type:T.HalfFloatType,format:T.RGBAFormat,generateMipmaps:false}
 const target=(filter,depthBuffer=false)=>new T.WebGLRenderTarget(N,N,{...kind,minFilter:filter,magFilter:filter,depthBuffer})
 const heights=target(T.NearestFilter,true),work=[0,1].map(()=>target(T.NearestFilter)),pages=[0,1].map(()=>target(T.LinearFilter))
 const place={value:new T.Vector4()},stride={value:STEP}
 // use of the thing that is drawn: -1 a tile of the town, its material table answers
 const using={value:0},table={value:null}
 const look=new T.ShaderMaterial({name:'Roofs from above',side:T.DoubleSide,uniforms:{place,task:using,zvTable:table},
  vertexShader:`uniform vec4 place;uniform float task;uniform highp sampler2D zvTable;attribute float mid;varying float high;flat varying float use_;
   ${useGLSL}
   void main(){
    vec4 w=vec4(position,1.);
    #ifdef USE_INSTANCING
     w=instanceMatrix*w;
    #endif
    w=modelMatrix*w;high=w.y-place.w;use_=task;
    if(task<-.5){
     int at=int(mid+.5)*4+2,wide=textureSize(zvTable,0).x;
     use_=float(zvUseOf(int(texelFetch(zvTable,ivec2(at%wide,at/wide),0).x+.25)));
    }
    gl_Position=vec4((w.xz-place.xy)*place.z*2.-1.,-high/200.,1.);
   }`,
  fragmentShader:'varying float high;flat varying float use_;void main(){gl_FragColor=vec4(high*.125,use_,0.,1.);}'})
 const flat=new T.OrthographicCamera(-1,1,1,-1,0,1),screen=new T.Scene()
 const pass=(name,uniforms,main)=>new T.ShaderMaterial({name,depthTest:false,depthWrite:false,uniforms:{stride,...uniforms},
  vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:'uniform float stride;const ivec2 top=ivec2('+(N-1)+');\nivec2 in_(ivec2 v){return clamp(v,ivec2(0),top);}\n'+main})
 // 1. What is it used for? r 1 on a lane, g share of walk, b height, a dips.
 const sort=pass('Use of the ground',{high:{value:heights.texture}},`uniform sampler2D high;
   void main(){
    ivec2 at=ivec2(gl_FragCoord.xy);
    vec4 own=texelFetch(high,at,0);float h=own.r,fell=0.,next_=-1e3,use=own.g;
    // A lamp, a wire or a branch over the street is no roof: nearly all around it is lower.
    for(int k=0;k<8;k++){
     float a=float(k)*.7854+.2;vec4 o=texelFetch(high,in_(at+ivec2(floor(vec2(cos(a),sin(a))*max(1.,1.2/stride)+.5))),0);
     if(o.r<h-.22){fell+=1.;if(o.r>next_){next_=o.r;use=o.g;}}
    }
    if(fell>6.5)h=next_;else use=own.g;
    vec3 near_=vec3(0.),far_=vec3(0.);float sum=0.,n=0.,wall=0.,all=0.;
    for(int k=0;k<28;k++){
     float a=float(k)*2.39996,r=.38+.1*float(k);
     vec4 o=texelFetch(high,in_(at+ivec2(floor(vec2(cos(a),sin(a))*r/stride+.5))),0);float d=(o.r-h)*8.;
     // Kerbs and dips count, walls and furniture do not.
     if(abs(d)<.32){sum+=d;n+=1.;}
     if(r<1.5){all+=1.;if(d>.6)wall+=1.;}
     if(abs(d)>.45||o.g<.5)continue;
     vec3 v=vec3(abs(o.g-1.)<.5?1.:0.,abs(o.g-2.)<.5?1.:0.,abs(o.g-3.)<.5?1.:0.);
     far_+=v/(1.+r);if(r<1.35)near_+=v;
    }
    float known=use>.5?1.:0.,sway=near_.x+near_.y+near_.z,rest=far_.x+far_.y+far_.z;
    float lane=0.,walk=0.;
    if(known>.5){
     // A lane that is a patch of a metre is none.
     lane=abs(use-3.)<.5&&(sway<1.||near_.z>.22*sway)?1.:0.;
     if(use<2.5||lane<.5)walk=((abs(use-2.)<.5?3.:0.)+near_.y+(abs(use-3.)<.5?1.5:0.))/(3.+near_.x+near_.y+.5*near_.z);
    }else if(rest>.35){
     lane=far_.z>.5*rest?1.:0.;walk=(far_.y+.35*far_.z)/rest;
    }
    // Nothing known at this height for two metres around: a roof, a bench, a wall. It lies deep.
    walk=clamp(walk,0.,1.)*(1.-min(1.,1.5*wall/max(all,1.)));
    gl_FragColor=vec4(lane,walk,h,sum/max(n,5.));
   }`)
 // 2 and 3. Metres to the edge of the lane, exact up to six and a half.
 const reach=16,row=pass('Lanes in rows',{map:{value:work[0].texture}},`uniform sampler2D map;
   void main(){
    ivec2 at=ivec2(gl_FragCoord.xy);vec4 c=texelFetch(map,at,0);float d=c.r<.5?0.:${reach}.;
    for(int k=1;k<=${reach}&&d>float(k);k++)if(texelFetch(map,in_(at+ivec2(k,0)),0).r<.5||texelFetch(map,in_(at-ivec2(k,0)),0).r<.5)d=float(k);
    gl_FragColor=vec4(d,c.gba);
   }`)
 const column=pass('Lanes in columns',{map:{value:work[1].texture}},`uniform sampler2D map;
   void main(){
    ivec2 at=ivec2(gl_FragCoord.xy);vec4 c=texelFetch(map,at,0);float d=c.r;
    for(int k=1;k<=${reach}&&d>float(k);k++){
     float a=min(texelFetch(map,in_(at+ivec2(0,k)),0).r,texelFetch(map,in_(at-ivec2(0,k)),0).r);
     d=min(d,sqrt(a*a+float(k*k)));
    }
    gl_FragColor=vec4(d,c.gba);
   }`)
 // 4. The page: softened, together with the terrain.
 const join=pass('Roofs and terrain',{map:{value:work[0].texture},land:{value:energy.terrain}},`uniform sampler2D map,land;
   void main(){
    ivec2 at=ivec2(gl_FragCoord.xy);vec4 c=texelFetch(map,at,0);
    float d=0.,dn=0.,w=0.,wn=0.;
    for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++){
     vec4 o=texelFetch(map,in_(at+ivec2(i,j)),0);float k=exp(-.38*float(i*i+j*j));
     if(abs(o.b-c.b)*8.>.6)continue;
     if(o.r>.5){d+=o.r*k;dn+=k;}else{w+=o.g*k;wn+=k;}
    }
    float use=c.r>.5?1.+max(0.,(d/dn-.5)*stride)/8.:.5*(1.-w/max(wn,.001));
    gl_FragColor=vec4(texelFetch(land,at,0).r,c.b,c.a,use);
   }`)
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),sort);quad.frustumCulled=false;screen.add(quad)
 const stage=new T.Scene();stage.matrixWorldAutoUpdate=false;stage.overrideMaterial=look
 const eye=new T.OrthographicCamera(-1,1,1,-1,0,800);eye.matrixWorldAutoUpdate=false
 const ball=new T.Sphere(),old=new T.Color()
 let list=[],page=0,quarter=-1,next=null,drawn=null,since=0,copy=null,town=null
 // Everything that can keep rain off and stands in the square.
 function collect(cx,cz){
  list=[]
  const reach=next.size*.72
  const walk=o=>{
   if(!o.visible)return
   if(o.isMesh&&!o.isSkinnedMesh&&!o.isBatchedMesh&&o.geometry?.attributes.position&&!o.userData.movingCaster&&!o.userData.noShelter&&!/traffic/i.test(o.name)){
    const m=Array.isArray(o.material)?o.material[0]:o.material
    if(m&&!m.isShaderMaterial&&m.visible!==false&&!m.userData.treeKit&&!SKIP.test(m.name)&&!SKIP.test(o.name)){
     const g=o.geometry
     if(!g.boundingSphere)g.computeBoundingSphere()
     const r=g.boundingSphere?.radius||0
     let take=false
     if(o.isInstancedMesh)take=o.count>0&&r*Math.cbrt(Math.abs(o.matrixWorld.determinant()))>.5
     else{
      ball.copy(g.boundingSphere).applyMatrix4(o.matrixWorld)
      take=ball.radius>.7&&Math.hypot(ball.center.x-cx,ball.center.z-cz)<ball.radius+reach
     }
     if(take)list.push(o)
    }
   }
   for(const c of o.children)walk(c)
  }
  for(const c of scene.children)walk(c)
  // One flat list: the renderer would visit the children of a listed mesh again.
  // Some modules set up their own material before each draw, which must not happen here.
  // Instead every one tells what it is used for: a tile by its table, the rest by its class
  // of daylight.js (1 walk, 2 lane, 3 lawn).
  town=scene.children.find(o=>o.name==='Town tiles')||null;table.value=null
  stage.children=list.map(o=>{
   const m=Array.isArray(o.material)?o.material[0]:o.material,tile=o.userData.town&&m.table
   if(tile)table.value=m.table.value
   const use=tile?-1:[0,2,3,1][m.userData.weather?.value]||0
   const c=Object.assign(Object.create(o),{children:[],onBeforeRender(r,s,cam,g,material){using.value=use;material.uniformsNeedUpdate=true}})
   if(!tile)c.onAfterRender=()=>{}
   return c
  })
 }
 function begin(x,z,step){
  // Snapped to its own texels, so nothing shimmers when the picture moves on.
  const cx=Math.round(x/step/4)*step*4,cz=Math.round(z/step/4)*step*4,size=N*step
  next={x:cx-size/2,z:cz-size/2,base:Math.round(city.ground(cx,cz)),cx,cz,step,size}
  place.value.set(next.x,next.z,1/size,next.base);stride.value=step
  collect(cx,cz);quarter=0
 }
 // state of the renderer that a picture inside the frame must give back
 function apart(draw){
  const {autoClear,shadowMap}=renderer,target=renderer.getRenderTarget(),wanted=shadowMap.needsUpdate,auto=shadowMap.autoUpdate
  const alpha=renderer.getClearAlpha();renderer.getClearColor(old)
  shadowMap.needsUpdate=shadowMap.autoUpdate=false;renderer.autoClear=false
  try{draw()}finally{
   renderer.setClearColor(old,alpha);renderer.setRenderTarget(target)
   renderer.autoClear=autoClear;shadowMap.needsUpdate=wanted;shadowMap.autoUpdate=auto
  }
 }
 function part(){
  apart(()=>{
   heights.scissorTest=true
   const half=Math.ceil(N/2),i=quarter&1,j=quarter>>1,w=i?N-half:half,h=j?N-half:half
   heights.scissor.set(i*half,j*half,w,h);heights.viewport.set(0,0,N,N)
   // This camera only decides what is left out. The shader above does the drawing.
   const s=next.step,x0=next.x+i*half*s,z0=next.z+j*half*s
   eye.left=-w*s/2;eye.right=w*s/2;eye.top=h*s/2;eye.bottom=-h*s/2;eye.updateProjectionMatrix()
   eye.position.set(x0+w*s/2,next.base+400,z0+h*s/2);eye.rotation.set(-Math.PI/2,0,0);eye.updateMatrix();eye.matrixWorld.copy(eye.matrix);eye.matrixWorldInverse.copy(eye.matrix).invert()
   // The tiles draw what their last camera saw. Until 27 December that was the player's, so
   // houses behind him and behind other houses kept nothing dry.
   town?.children.find(o=>o.isLOD)?.update(eye)
   renderer.setRenderTarget(heights);renderer.setClearColor(0x000000,1);renderer.clear(true,true,false)
   renderer.render(stage,eye)
  })
  if(++quarter<4)return false
  quarter=-1
  const to=pages[page^=1]
  apart(()=>{for(const [m,t] of [[sort,work[0]],[row,work[1]],[column,work[0]],[join,to]]){quad.material=m;renderer.setRenderTarget(t);renderer.render(screen,flat)}})
  energy.land.value=to.texture;energy.shelter.value.set(next.x,next.z,1/next.size,next.base)
  drawn=next;since=performance.now();stage.children=[];list=[]
  // A copy for questions of the page. It arrives some frames later.
  const box=drawn,data=new Uint16Array(N*N*4)
  renderer.readRenderTargetPixelsAsync?.(to,0,0,N,N,data).then(()=>{copy={...box,data}}).catch(()=>{})
  return true
 }
 function at(x,z){
  if(!copy)return -1
  const i=Math.floor((x-copy.x)/copy.step),j=Math.floor((z-copy.z)/copy.step)
  return i<0||j<0||i>=N||j>=N?-1:(j*N+i)*4
 }
 function lost(){drawn=null;quarter=-1;energy.land.value=energy.terrain;energy.shelter.value.set(0,0,0,0)}
 renderer.domElement?.addEventListener('webglcontextrestored',lost)
 return {
  size:N*STEP,
  tick({x,z,alt=0,cam}={}){
   if(x===undefined)return
   const step=stepAt(alt,(next||drawn)?.step),wide=step/STEP
   // From the air one looks far ahead, on foot at one's feet.
   const lead=Math.min(1,Math.max(0,alt-6)/8)*N*step*.2
   if(lead>0&&cam){const e=cam.matrixWorld.elements,l=Math.hypot(e[8],e[10])||1;x-=e[8]/l*lead;z-=e[10]/l*lead}
   if(quarter>=0){
    if(next.step!==step||Math.hypot(x-next.cx,z-next.cz)>60*wide)begin(x,z,step)
    part();return
   }
   const off=drawn&&drawn.step===step?Math.hypot(x-drawn.cx,z-drawn.cz):1e9
   // Always spread over some frames. Until the new page is there the old one stays, and
   // outside of it every material goes by its own use.
   if(off>22*wide||performance.now()-since>25000)begin(x,z,step)
  },
  over(x,y,z){
   const o=at(x,z);if(o<0)return 0
   const top=T.DataUtils.fromHalfFloat(copy.data[o+1])*8+copy.base
   return top-y>.4?top-y:0
  },
  use(x,z){const o=at(x,z);return o<0?undefined:T.DataUtils.fromHalfFloat(copy.data[o+3])},
  get box(){return drawn},get casters(){return list.length},lost
 }
}
