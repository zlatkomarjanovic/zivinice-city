// Lawns around the viewer: mown clumps, taller tufts, clover and fallen leaves.
//
// The ground is cut into tiles of 4 m. Each tile has a fixed place in memory and
// is filled once from its world position, so a lawn looks the same on every
// visit and walking allocates nothing. Within a tile the plants are stored in a
// shuffled order: the first half is an even, thinner lawn. Distance decides how
// far the list is drawn and the last plants of it shrink, so nothing pops.
// Only tiles that the camera sees are copied to the GPU.
import * as T from 'three'
import {glslNoise} from './pbr.js'
import {leafLight,windGLSL,treeBlow} from './tree-cards.js'
import {zvYear} from './sky-year.js'

const TILE=4,CELLS=8,STEP=TILE/CELLS
const hash=n=>{n=Math.sin(n*127.1+311.7)*43758.5453;return n-Math.floor(n)}
const key=(a,b)=>(a+32768)*65536+b+32768

// Curved, tapered blades around a common root. The normal leans outwards only a
// little: a lawn is lit like the ground it covers.
function clump(blades,joints,width,spread,seed){
 const p=[],n=[],u=[],x=[];let s=seed
 const R=()=>(s=s*16807%2147483647)/2147483647
 for(let b=0;b<blades;b++){
  const a=b*2.39996+R()*.7,r=spread*Math.sqrt((b+.5)/blades),f=a+(R()-.5)*2.2,h=.50+R()*.62,lean=.25+R()*.75,k=p.length/3,id=R()
  const cx=Math.cos(f),cz=Math.sin(f),w0=width*(.7+R()*.6)
  for(let j=0;j<=joints;j++){
   const t=j/joints,w=w0*(1-t**1.7),out=lean*t*t*h*.62,y=h*t*(1-.22*lean*t)
   for(const e of j<joints?[-1,1]:[0]){
    p.push(Math.cos(a)*r+cx*out-cz*w*e,y,Math.sin(a)*r+cz*out+cx*w*e)
    n.push(cx*.30-cz*e*.22,1,cz*.30+cx*e*.22);u.push(id,t)
   }
   if(j<joints-1)x.push(k+j*2,k+j*2+1,k+j*2+2,k+j*2+1,k+j*2+3,k+j*2+2)
   else if(j<joints)x.push(k+j*2,k+j*2+1,k+j*2+2)
  }
 }
 return shape(p,n,u,x)
}
// Three stems with three heart shaped leaflets each, the outline is cut in the shader.
function clover(){
 const p=[],n=[],u=[],x=[]
 for(let q=0;q<4;q++){
  const a=q*1.9+.4,r=.02+.035*q/2,ox=Math.cos(a)*r,oz=Math.sin(a)*r,y=.45+.2*((q*7)%3)
  for(let l=0;l<3;l++){
   const f=a+l*2.0944,cx=Math.cos(f),cz=Math.sin(f),k=p.length/3,L=.021,w=.0125
   for(const [t,e] of [[0,-1],[0,1],[1,-1],[1,1]]){
    p.push(ox+cx*L*t-cz*w*e,y+.14*t-.04*Math.abs(e)*t,oz+cz*L*t+cx*w*e);n.push(cx*.25,1,cz*.25);u.push(e*.5+.5,t)
   }
   x.push(k,k+1,k+2,k+1,k+3,k+2)
  }
 }
 return shape(p,n,u,x)
}
// One dry leaf, folded along its rib and resting on the blades.
function leaf(){
 const p=[],n=[],u=[]
 for(const t of [0,.5,1])for(const e of [-1,0,1]){p.push(e*.028,.5+Math.abs(e)*.24-.3*(t-.5)**2,(t-.5)*.082);n.push(-e*.45,1,(t-.5)*.5);u.push(e*.5+.5,t)}
 const x=[];for(let j=0;j<2;j++)for(let i=0;i<2;i++){const k=j*3+i;x.push(k,k+1,k+3,k+1,k+4,k+3)}
 return shape(p,n,u,x)
}
function shape(p,n,u,x){
 const g=new T.InstancedBufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2))
 g.setIndex(x);return g
}

// spots(x,z): may grass grow here. ground(x,z): its height.
export function lawn(root,{ground,spots,reduced=false,clock}){
 const FAR=reduced?17:30,NEAR=reduced?6:10,SIDE=reduced?14:24,MAX=SIDE*SIDE
 const uniforms={zvTime:clock||{value:0},zvEye:{value:new T.Vector2()},zvReach:{value:0},zvCold:{value:0},zvYear}
 // Snow and wind of the weather, see weather.js. Without it a light breeze.
 const weather=()=>{let top=root;while(top.parent)top=top.parent;const w=top.userData.weather?.values;uniforms.zvCold.value=w?.snow||0}
 // A layer of the lawn: from-to in metres, plants drawn of 100, and its look.
 const layer=(geo,capacity,name,from,to,look)=>{
  const at=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4).setUsage(T.DynamicDrawUsage),is=new T.InstancedBufferAttribute(new Uint8Array(capacity*4),4,true).setUsage(T.DynamicDrawUsage)
  geo.setAttribute('aAt',at);geo.setAttribute('aIs',is);geo.instanceCount=0
  const m=new T.MeshLambertMaterial({side:T.DoubleSide});m.name='lawn_'+name
  m.customProgramCacheKey=()=>'zvLawn4'+name+from+to
  m.onBeforeCompile=s=>{
   Object.assign(s.uniforms,uniforms,{zvWindy:treeBlow})
   s.vertexShader='attribute vec4 aAt,aIs;uniform float zvTime,zvReach,zvCold;uniform vec4 zvYear;uniform vec2 zvEye;varying vec3 vTone;varying vec2 vShape;varying float vOpen;\n'+glslNoise+windGLSL+s.vertexShader.replace('#include <begin_vertex>',`
    float a=aIs.x*6.2831853,c=cos(a),sn=sin(a),t=uv.y,d=distance(aAt.xz,zvEye);
    // The plants at the end of the list go first, by shrinking into the ground.
    float grow=1.-smoothstep(.82,1.,d/max(.01,min(zvReach,${to.toFixed(1)})));
    grow*=smoothstep(0.,.16,mix(1.,.20,smoothstep(${(to*.3).toFixed(1)},${to.toFixed(1)},d))-aIs.y+.08);
    ${from>0?`grow*=smoothstep(${(from*.62).toFixed(1)},${from.toFixed(1)},d);`:''}
    vec3 transformed=position;transformed.xz=mat2(c,sn,-sn,c)*transformed.xz;
    ${look.vertex}
    transformed+=vec3(aAt.x,aAt.y,aAt.z);
    vShape=uv;
    vNormal=normalize(normalMatrix*vec3(mat2(c,sn,-sn,c)*normal.xz,normal.y).xzy);`)
   s.fragmentShader='varying vec3 vTone;varying vec2 vShape;varying float vOpen;\n'+s.fragmentShader
    .replace('#include <color_fragment>',look.fragment+'\n float zvOpen=vOpen;')
    // Both faces of a blade are lit as the lawn, not one of them black.
    .replace('#include <normal_fragment_begin>','float faceDirection=1.;vec3 normal=normalize(vNormal),nonPerturbedNormal=normal;')
   leafLight(s,look.leaf)
  }
  const mesh=new T.Mesh(geo,m);mesh.name='Lawn '+name;mesh.frustumCulled=false;mesh.receiveShadow=true;mesh.matrixAutoUpdate=false;mesh.raycast=()=>{};mesh.visible=false
  root.add(mesh)
  return {mesh,geo,at,is,to,from,n:0,capacity}
 }
 // Olive, never neon: a mown lawn reflects little more green than red. aIs.z
 // carries the patch of the lawn (fresh to dry), aIs.w what grows here.
 const blade=`
    // Under snow only the tips of the lawn look out.
    float h=aAt.w*grow*(1.-.62*zvCold);
    transformed.y*=h;transformed.xz*=.45+.55*grow;
    transformed+=zvWind(vec3(aIs.x,t*t*.10,t*t*.50),vec3(position.x,0.,position.z),aAt.xyz)*(h*14.);
    float own=fract(uv.x*7.31+aIs.x*5.1);
    // The same patches as in the ground below, see surfaces.js.
    float lawnA=mtFbm(aAt.xz*.037+1.3),lawnB=mtFbm(aAt.xz*.17+6.),parched=smoothstep(.62,.85,mtFbm(aAt.xz*.021+2.));
    float straw=step(.965-.26*parched-.10*aIs.z*aIs.z-.46*zvYear.w*zvYear.w,fract(uv.x*17.3+aIs.x*3.7));
    vec3 fresh=mix(vec3(.066,.088,.024),vec3(.106,.118,.037),lawnA);
    fresh=mix(fresh,vec3(.074,.098,.034),smoothstep(.55,.8,lawnB)*.6)*(.80+.40*own);
    fresh*=mix(vec3(.92,1.01,1.08),vec3(1.10,1.,.84),fract(aIs.x*9.7));
    // Winter lawns are dull and brownish, the first weeks of spring bright.
    fresh=mix(fresh,vec3(.112,.103,.050)*(.75+.5*own),.62*zvYear.w)*(1.+vec3(.10,.22,-.10)*zvYear.z);
    vec3 tone=mix(fresh,vec3(.225,.188,.102)*(.7+.5*own),straw);
    vTone=tone*mix(.62,1.12,smoothstep(0.,.75,t));vOpen=mix(.58,.94,t);`
 const plain={vertex:blade,fragment:'diffuseColor.rgb=vTone;',leaf:'.55'}
 const herb={leaf:'.5',vertex:`
    transformed.xz*=.4+.6*grow;transformed.y*=aAt.w*grow*1.05;
    vTone=mix(vec3(.052,.082,.029),vec3(.074,.104,.037),fract(aIs.x*7.7));vOpen=.62;`,
  fragment:`{vec2 q=vec2(abs(vShape.x*2.-1.),vShape.y);
    // Heart outline with the pale chevron of white clover.
    if(length(vec2(q.x-.42,(q.y-.62)*1.05))>.52&&q.y>.40||q.x>q.y*1.9+.12)discard;
    float pale=smoothstep(.10,.02,abs(q.y-.52+q.x*.30));
    diffuseColor.rgb=vTone*(1.+pale*1.1)*(.78+.3*q.y);}`}
 const dry={leaf:'.25',vertex:`
    float size=(.7+.8*fract(aIs.x*13.1))*grow*mix(.45,1.35,zvYear.x);transformed.xz*=size;transformed.y=transformed.y*.03*size+aAt.w*.62*grow;
    transformed.y+=(fract(aIs.x*5.3)-.5)*position.x*.9+(fract(aIs.x*3.9)-.5)*position.z*.7;
    float hue=fract(aIs.x*21.7);
    vTone=hue<.45?vec3(.175,.104,.048):hue<.8?vec3(.245,.172,.066):vec3(.120,.077,.044);vTone*=.7+.6*fract(aIs.x*31.);vOpen=.7;`,
  fragment:`{float v=vShape.y,e=abs(vShape.x*2.-1.),w=sin(3.14159*pow(v,.8))*(.86+.10*sin(v*46.));
    if(e>w)discard;
    float rib=smoothstep(.10,.02,e);
    diffuseColor.rgb=vTone*(1.-.25*e)*(1.+.35*rib);}`}
 // Candidates per tile of each kind, and how many of them can be on screen.
 const seen=reduced?26:70,near=layer(clump(10,2,.0034,.115,71237),MAX*(reduced?10:22),'near',0,NEAR,plain),
  far=layer(clump(8,1,.0068,.165,4711),MAX*seen/2,'far',NEAR*.82,FAR,plain),
  herbs=layer(clover(),(reduced?30:90)*(reduced?10:22),'clover',0,NEAR*.95,herb),
  fallen=layer(leaf(),24*(reduced?14:36),'leaves',0,NEAR*1.35,dry)
 const HERBS=reduced?30:90,LEAVES=24
 // Every tile owns a slice of these arrays.
 const slots=Array.from({length:reduced?150:340},()=>({k:-1,used:0,x:0,z:0,y:0,n:0,h:0,l:0,
  at:new Float32Array(MAX*4),is:new Uint8Array(MAX*4),hat:new Float32Array(HERBS*4),his:new Uint8Array(HERBS*4),lat:new Float32Array(LEAVES*4),lis:new Uint8Array(LEAVES*4)}))
 const map=new Map(),grid=new Uint8Array((CELLS+1)**2),high=new Float32Array((CELLS+1)**2)
 const wave=(x,z)=>.5+.25*Math.sin(x*.31+z*.12)+.25*Math.sin(z*.27-x*.16),W=CELLS+1
 // A tile is filled in small steps, so that one of them never holds up a picture.
 function*fill(s,a,b){
  const x0=a*TILE,z0=b*TILE,base=a*91.7+b*37.3
  s.x=x0+TILE/2;s.z=z0+TILE/2;s.n=s.h=s.l=0
  // The question "is this grass" is dear: ask it every half metre, and once more
  // for each plant only where the answers around it differ.
  let any=0
  for(let j=0;j<W;j++)for(let i=0;i<W;i++){const x=x0+i*STEP,z=z0+j*STEP;any+=grid[j*W+i]=spots(x,z)?1:0;high[j*W+i]=ground(x,z);if(i===CELLS&&j&1)yield}
  s.y=high[W*(CELLS/2)+CELLS/2]
  if(!any)return
  let Y=0
  const free=(x,z)=>{
   const u=Math.min(CELLS-1e-4,Math.max(0,(x-x0)/STEP)),v=Math.min(CELLS-1e-4,Math.max(0,(z-z0)/STEP)),i=u|0,j=v|0,q=j*W+i,sum=grid[q]+grid[q+1]+grid[q+W]+grid[q+W+1],f=u-i,g=v-j
   if(!sum)return 0
   Y=(high[q]*(1-f)+high[q+1]*f)*(1-g)+(high[q+W]*(1-f)+high[q+W+1]*f)*g
   if(sum===4)return 2
   if(!spots(x,z))return 0
   Y=ground(x,z);return 1
  }
  const st=TILE/SIDE,turn=Math.floor(hash(base)*MAX)
  for(let c=0;c<MAX;c++){
   if((c&63)===63)yield
   // 0.618 of the list per step visits the grid evenly, whatever part is drawn.
   const i=(turn+c*(reduced?121:355))%MAX,n=base+i*1.13,seed=hash(n)
   const x=x0+(i%SIDE+hash(n+.2))*st,z=z0+(Math.floor(i/SIDE)+hash(n+.4))*st,lush=wave(x,z)*.6+wave(x*3.7+9,z*3.7)*.4
   if(hash(n+.7)>.70+lush*.45)continue
   const where=free(x,z)
   if(!where)continue
   // The mower does not reach the kerb, the fence and the trunk: taller tufts and
   // weeds up to a hand high stand there.
   const wild=hash(n+.9),tall=where===1?wild>.52?1.35+(wild-.52)*4.2:1:wild>.965?1.7:1,o=s.n*4
   s.at[o]=x;s.at[o+1]=Y-.008;s.at[o+2]=z;s.at[o+3]=(.020+lush*.036+hash(n+.31)*.020)*tall
   s.is[o]=seed*255;s.is[o+1]=c/MAX*255;s.is[o+2]=Math.min(255,Math.max(0,(1.12-lush+(hash(n+.55)-.5)*.34)*180));s.is[o+3]=0
   s.n++
  }
  yield
  for(let i=0;i<HERBS;i++){
   if((i&31)===31)yield
   const n=base*1.7+i*2.31+5,x=x0+hash(n)*TILE,z=z0+hash(n+.3)*TILE
   if(wave(x*2.3+31,z*2.3-7)<.62||!free(x,z))continue
   const o=s.h*4;s.hat[o]=x;s.hat[o+1]=Y-.004;s.hat[o+2]=z;s.hat[o+3]=.055+hash(n+.6)*.045
   s.his[o]=hash(n+.8)*255;s.his[o+1]=i/HERBS*255;s.h++
  }
  const littered=wave(x0*1.3-17,z0*1.3+3)*LEAVES*.9
  for(let i=0;i<littered;i++){
   const n=base*2.9+i*3.17+11,x=x0+hash(n)*TILE,z=z0+hash(n+.3)*TILE
   if(!free(x,z))continue
   const o=s.l*4;s.lat[o]=x;s.lat[o+1]=Y;s.lat[o+2]=z;s.lat[o+3]=.045+hash(n+.6)*.035
   s.lis[o]=hash(n+.8)*255;s.lis[o+1]=i/LEAVES*255;s.l++
  }
 }
 // Offsets of the tiles around the viewer, nearest first.
 const ring=[];{const n=Math.ceil(FAR/TILE)+1;for(let a=-n;a<=n;a++)for(let b=-n;b<=n;b++){const d=Math.max(0,Math.hypot(a,b)-1.1)*TILE;if(d<FAR)ring.push([a,b,d])}ring.sort((p,q)=>p[2]-q[2])}
 let job=null,filled=null,tick=0,ex=1e9,ez=1e9,ca=1e9,cb=1e9,next=0,dirty=true,reach=0
 const frustum=new T.Frustum(),vp=new T.Matrix4(),dir=new T.Vector3(),seenDir=new T.Vector3(0,9,0),ball=new T.Sphere();let culled=false
 const put=(L,at,is,n)=>{
  n=Math.min(n,L.capacity-L.n);if(n<=0)return
  L.at.array.set(n*4===at.length?at:at.subarray(0,n*4),L.n*4);L.is.array.set(n*4===is.length?is:is.subarray(0,n*4),L.n*4);L.n+=n
 }
 // How much of a tile's list can show at this distance, see `grow` above.
 const share=(L,d)=>Math.min(1,1.10-.80*T.MathUtils.smoothstep(d,L.to*.3,L.to))
 function pack(){
  near.n=far.n=herbs.n=fallen.n=0
  for(const [a,b] of ring){
   const s=map.get(key(ca+a,cb+b));if(!s||!(s.n+s.l))continue
   const d=Math.max(0,Math.hypot(s.x-ex,s.z-ez)-TILE*.71),D=d+TILE*1.42
   if(d>reach)continue
   if(culled){ball.center.set(s.x,s.y,s.z);ball.radius=3.1+d*.16;if(!frustum.intersectsSphere(ball))continue}
   if(d<near.to)put(near,s.at,s.is,Math.ceil(s.n*share(near,d)))
   if(D>far.from*.6)put(far,s.at,s.is,Math.ceil(s.n*share(far,d)*.62))
   if(d<herbs.to)put(herbs,s.hat,s.his,s.h)
   if(d<fallen.to)put(fallen,s.lat,s.lis,s.l)
  }
  for(const L of [near,far,herbs,fallen]){
   L.geo.instanceCount=L.n;L.mesh.visible=L.n>0
   if(L.n)for(const at of [L.at,L.is]){at.clearUpdateRanges();at.addUpdateRange(0,L.n*4);at.needsUpdate=true}
  }
  dirty=false
 }
 return {
  // Hard surfaces that registered after the first placement: ask again.
  renew(){for(const s of map.values())s.k=-1;map.clear();job=null;next=0;dirty=true},
  update(x,z,height,dt){
   const want=FAR*(1-T.MathUtils.smoothstep(height,4,17))
   reach=Math.min(want,reach+dt*22);weather();uniforms.zvReach.value=reach;uniforms.zvEye.value.set(x,z)
   if(reach<.5){for(const L of [near,far,herbs,fallen])L.mesh.visible=false;dirty=true;return}
   const a=Math.floor(x/TILE),b=Math.floor(z/TILE)
   if(a!==ca||b!==cb){ca=a;cb=b;next=0}
   if(Math.hypot(x-ex,z-ez)>1){ex=x;ez=z;dirty=true}
   if(next<ring.length){
    // The lawn at the feet comes first and may take longer than the one further out.
    const end=performance.now()+(ring[next][2]<NEAR?1.2:.6);tick++
    while(next<ring.length){
     const [i,j]=ring[next],k=key(a+i,b+j);let s=map.get(k)
     if(!s){
      if(performance.now()>end)break
      if(!job||filled.k!==k){
       if(job)filled.k=-1
       s=slots[0];for(const o of slots)if(o.used<s.used)s=o
       if(s.k>=0)map.delete(s.k)
       s.k=k;job=fill(s,a+i,b+j);filled=s
      }
      s=filled;let over=false
      while(!(over=job.next().done)&&performance.now()<end);
      if(!over)break
      job=null;map.set(k,s);dirty=true
     }
     s.used=tick;next++
    }
   }
   if(dirty&&!culled)pack()
  },
  // Called with the camera of the frame. Turning by a few degrees is covered by
  // the wider ball around each tile.
  view(camera){
   culled=true
   camera.getWorldDirection(dir)
   if(dir.dot(seenDir)<.9925)dirty=true
   if(!dirty||reach<.5)return
   seenDir.copy(dir);frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));pack()
  }
 }
}
