// One person of the town on a small picture of its own, for the entry screen. Same bodies, same
// recordings and same dyes as in the street (people-stock.js), but a shader of its own: it is
// there within a moment, while the town is still being built, and leaves nothing behind.
import * as T from 'three'
import {nearGeometry} from './people-stock.js'
import {poseLibrary,UNIT,JOINTS,restRow,heightOf} from './people-pose.js'
import {garment} from './join-cast.js'
const VERT=`precision highp float;precision highp int;
uniform mat4 modelViewMatrix,projectionMatrix,modelMatrix;uniform highp sampler2D bones;uniform vec3 dye;
in vec3 position,normal;in vec2 uv,garment;in vec4 skinIndex,skinWeight;
out vec3 at,nor;out vec2 vuv;out vec4 cloth;flat out float cut;flat out float flesh;
mat4 bone(float i){int k=int(i)*4;return mat4(texelFetch(bones,ivec2(k,0),0),texelFetch(bones,ivec2(k+1,0),0),texelFetch(bones,ivec2(k+2,0),0),texelFetch(bones,ivec2(k+3,0),0));}
vec3 tone(float p){vec3 c=vec3(floor(p/65536.),mod(floor(p/256.),256.),mod(p,256.))/255.;return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c));}
void main(){
 mat4 m=bone(skinIndex.x)*skinWeight.x+bone(skinIndex.y)*skinWeight.y+bone(skinIndex.z)*skinWeight.z+bone(skinIndex.w)*skinWeight.w;
 vec4 w=modelMatrix*(m*vec4(position,1.));at=w.xyz;nor=mat3(modelMatrix)*(mat3(m)*normal);vuv=uv;
 int kind=int(garment.x+.5);float p=kind==1?dye.x:kind==2?dye.y:kind==3?dye.z:0.;
 cut=kind==5?1.:0.;flesh=kind==4?1.:0.;cloth=p>.5?vec4(tone(p),garment.y):vec4(0.);
 gl_Position=projectionMatrix*modelViewMatrix*(m*vec4(position,1.));
}`
const FRAG=`precision highp float;uniform sampler2D map,bump;uniform vec3 eye;uniform float show;
in vec3 at,nor;in vec2 vuv;in vec4 cloth;flat in float cut;flat in float flesh;out vec4 result;
vec3 film(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){
 vec4 t=texture(map,vuv);if(cut>.5&&t.a<.42)discard;
 vec3 c=t.rgb;if(cut<.5&&cloth.a>0.)c=mix(c,cloth.rgb*clamp(dot(c,vec3(.2126,.7152,.0722))*cloth.a,.16,2.4),t.a);
 vec3 n=normalize(nor);if(!gl_FrontFacing&&cut<.5)n=-n;
 vec3 a=dFdx(at),b=dFdy(at);vec2 u=dFdx(vuv),v=dFdy(vuv);float d=u.x*v.y-u.y*v.x;
 if(abs(d)>1e-12&&cut<.5){vec3 q=normalize((a*v.y-b*u.y)*sign(d)),r=normalize((b*u.x-a*v.x)*sign(d)),k=texture(bump,vuv).xyz*2.-1.;n=normalize(n*max(k.z,.35)+(q*k.x-r*k.y)*.85);}
 vec3 E=normalize(eye-at),key=normalize(vec3(-.55,.62,.72)),back=normalize(vec3(.75,.35,-.8)),side=normalize(vec3(.9,.12,.35));
 vec3 wrap=flesh*vec3(.16,.08,.05);
 vec3 l=max((vec3(dot(n,key))+wrap)/(1.+wrap),0.)*vec3(2.2,2.08,1.94)+max(dot(n,side),0.)*vec3(.24,.34,.5)+mix(vec3(.12,.12,.13),vec3(.38,.44,.54),n.y*.5+.5);
 float g=1.-max(dot(n,E),0.),shine=pow(max(dot(n,normalize(key+E)),0.),flesh>.5?26.:14.)*(flesh>.5?.09:.035);
 // Strands of hair are flat cards: light from their own edges would draw a halo.
 if(cut>.5){l=max(l,vec3(.45));g=0.;shine=0.;}
 vec3 o=c*l+shine*vec3(2.4,2.2,2.)+pow(g,3.)*max(dot(n,back)+.35,0.)*vec3(.75,.95,1.2)*.55;
 o=film(o*.72);o=mix(o*12.92,1.055*pow(max(o,1e-5),vec3(1./2.4))-.055,step(.0031308,o));
 result=vec4(o,1.)*show;
}`
const DISC_V=`precision highp float;uniform mat4 modelViewMatrix,projectionMatrix;in vec3 position;out vec2 p;void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`
const DISC_F=`precision highp float;in vec2 p;out vec4 c;void main(){float r=length(p),w=fwidth(r);float ring=1.-smoothstep(0.,w*1.3,abs(r-.62)-.0022);float tick=(1.-smoothstep(0.,w*1.3,abs(r-.70)-.012))*step(.985,abs(cos(atan(p.y,p.x)*2.)));float dark=.62*(1.-smoothstep(.05,.5,length(p*vec2(1.,1.25))));float light=max(ring*.85,tick*.6);c=vec4(vec3(light),max(light,dark));}`
const get=async url=>{const r=await fetch((globalThis.ZV_HOST||'')+url);if(!r.ok)throw Error('Missing '+url);return r.arrayBuffer()}

export function joinView(canvas,doc){
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'})
 renderer.outputColorSpace=T.LinearSRGBColorSpace;renderer.setClearColor(0,0)
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(24,1,.1,20)
 const lib=doc.poseLib||=poseLibrary(doc),loaded=new Map(),order=[]
 const bones=new Float32Array(JOINTS*16),texture=new T.DataTexture(bones,JOINTS*4,1,T.RGBAFormat,T.FloatType)
 const uniforms={bones:{value:texture},map:{value:null},bump:{value:null},dye:{value:new T.Vector3()},eye:{value:cam.position},show:{value:0}}
 const mesh=new T.Mesh(new T.BufferGeometry(),new T.RawShaderMaterial({glslVersion:T.GLSL3,vertexShader:VERT,fragmentShader:FRAG,uniforms,side:T.DoubleSide}))
 mesh.frustumCulled=false;mesh.visible=false;scene.add(mesh)
 const disc=new T.Mesh(new T.PlaneGeometry(2.2,2.2).rotateX(-Math.PI/2),new T.RawShaderMaterial({glslVersion:T.GLSL3,vertexShader:DISC_V,fragmentShader:DISC_F,transparent:true,premultipliedAlpha:true,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,depthWrite:false}))
 disc.renderOrder=-1;scene.add(disc)
 let want='',now=null,turn=.42,aim=.42,frame=0,alive=true,last=0,outfit=0,narrow=false
 const specs=new Map(doc.people.map((p,index)=>[p.id,{...p,index,female:p.set==='f'||p.set==='g'}]))
 const picture=async(url,space)=>{
  const t=new T.Texture(await createImageBitmap(new Blob([await get(url)],{type:'image/webp'}),{premultiplyAlpha:'none',colorSpaceConversion:'none'}))
  t.flipY=false;t.colorSpace=space;t.anisotropy=8;t.minFilter=T.LinearMipmapLinearFilter;t.needsUpdate=true;return t
 }
 function fetchBody(id){
  const p=specs.get(id);if(!p)return Promise.reject(Error('Nobody called '+id))
  let q=loaded.get(id)
  if(!q){
   q=Promise.all([get(p.files[1]),picture(p.files[2],T.SRGBColorSpace),picture(p.files[3],T.NoColorSpace)]).then(([b,map,bump])=>({p,geometry:nearGeometry(new Uint8Array(b)),map,bump}))
   loaded.set(id,q);order.push(id);q.catch(()=>loaded.delete(id))
   // Six bodies are kept, 14 MB each. The one on show is always the newest.
   while(order.length>6){const old=order.shift();if(old===want||old===now?.p.id){order.push(old);break}loaded.get(old)?.then(free,()=>{});loaded.delete(old)}
  }
  return q
 }
 const free=q=>{q.geometry.dispose();q.map.dispose();q.bump.dispose();q.map.image?.close?.();q.bump.image?.close?.()}
 function pose(t){
  const {clips,matrices:src,width}=lib.rigs[now.p.set],a={id:now.p.index*1.37+3},row=restRow(a,clips,clips.IdleC&&now.p.index%2?'IdleC':'Idle',t),r=Math.floor(row),f=row-r
  for(let j=0;j<JOINTS;j++){
   for(let k=0;k<12;k++){const A=src[r*width+j*12+k],B=src[(r+1)*width+j*12+k];bones[j*16+(k%4)*4+(k>>2)]=(A+(B-A)*f)/UNIT}
   bones[j*16+15]=1
  }
  texture.needsUpdate=true
 }
 function size(){
  const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return
  const k=Math.min(devicePixelRatio||1,2);renderer.setPixelRatio(k)
  if(canvas.width!==Math.round(w*k)||canvas.height!==Math.round(h*k))renderer.setSize(w,h,false)
  cam.aspect=w/h;narrow=cam.aspect<.62
  // The whole person with a little air, whatever the shape of the window.
  const tall=2.62,dist=Math.max(tall/2/Math.tan(cam.fov*Math.PI/360),1.25/2/Math.tan(cam.fov*Math.PI/360)/cam.aspect)
  cam.position.set(0,.98,dist);cam.lookAt(0,.74,0);cam.updateProjectionMatrix()
 }
 function draw(ms){
  if(!alive)return
  frame=requestAnimationFrame(draw)
  const dt=Math.min(.1,(ms-last)/1000);last=ms
  size();turn+=(aim+Math.sin(ms/3100)*.09-turn)*(1-Math.exp(-dt*7))
  if(now){uniforms.show.value=Math.min(1,uniforms.show.value+dt*5);pose(ms/1000);mesh.rotation.y=turn;mesh.scale.setScalar(heightOf({id:now.p.index}))}
  renderer.render(scene,cam)
 }
 frame=requestAnimationFrame(draw)
 return {specs,
  // Shows this person as soon as the files are here. True when it is still wanted then.
  async show(id,n=0){
   want=id;outfit=n
   if(now?.p.id!==id){
    const q=await fetchBody(id);if(want!==id||!alive)return false
    now=q;mesh.geometry=q.geometry;uniforms.map.value=q.map;uniforms.bump.value=q.bump;uniforms.show.value=.25;mesh.visible=true
   }
   uniforms.dye.value.set(...garment(now.p,outfit));return true
  },
  ahead(ids){for(const id of ids)if(!loaded.has(id)&&specs.has(id))fetchBody(id).catch(()=>{})},
  spin(d){aim+=d},
  get shown(){return now?.p.id||''},
  end(){if(!alive)return;alive=false;cancelAnimationFrame(frame);for(const q of loaded.values())q.then(free,()=>{});loaded.clear();texture.dispose();renderer.dispose();renderer.forceContextLoss()}}
}
