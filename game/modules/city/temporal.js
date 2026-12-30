import * as T from 'three'
import {rigidGLSL} from './motion-field.js'

// Reproject linear radiance and rebuild the picture at the size of the
// display. The scene may be drawn smaller: every frame looks through slightly
// different sample points, so detail returns over a few frames. Positive eye
// depth in A keeps a disocclusion from pulling the last building into a gap.
const fragmentShader=`
 varying vec2 coord;
 uniform sampler2D currentFrame,previousFrame,zbuffer;
 uniform vec2 planes,frustum,sourceSize,deltaPx,offsetUV;
 uniform mat4 priorView;
 uniform float trust;
 uniform mat3 eyeBasis;
 uniform vec3 eyeSite;
 ${rigidGLSL}
 float eyeDepth(float z){return planes.x/(1.-z*(1.-planes.x/planes.y));}
 // Compress before filtering, otherwise one lamp outweighs all its neighbours.
 vec3 squeeze(vec3 c){return c/(1.+.45*max(c.r,max(c.g,c.b)));}
 vec3 expand(vec3 c){return c/max(1.-.45*max(c.r,max(c.g,c.b)),.004);}
 vec3 opponent(vec3 x){return vec3(dot(x,vec3(.25,.5,.25)),.5*(x.r-x.b),.5*x.g-.25*(x.r+x.b));}
 vec3 linearRGB(vec3 c){return vec3(c.x+c.y-c.z,c.x+c.z,c.x-c.y-c.z);}
 // Five tap Catmull-Rom, sharp enough that history does not soften over time.
 vec4 history(vec2 uv){
  vec2 at=uv/deltaPx,mid=floor(at-.5)+.5,f=at-mid;
  vec2 w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f);
  vec2 w=w1+w2,c=(mid+w2/w)*deltaPx,l=(mid-1.)*deltaPx,r=(mid+2.)*deltaPx;
  vec3 s=textureLod(previousFrame,vec2(c.x,l.y),0.).rgb*(w.x*w0.y)+textureLod(previousFrame,vec2(l.x,c.y),0.).rgb*(w0.x*w.y)
   +textureLod(previousFrame,c,0.).rgb*(w.x*w.y)+textureLod(previousFrame,vec2(r.x,c.y),0.).rgb*(w3.x*w.y)
   +textureLod(previousFrame,vec2(c.x,r.y),0.).rgb*(w.x*w3.y);
  float sum=w.x*w0.y+w0.x*w.y+w.x*w.y+w3.x*w.y+w.x*w3.y;
  return vec4(max(s/sum,vec3(0.)),textureLod(previousFrame,uv,0.).a);
 }
 void main(){
  // Where this display pixel falls between the jittered source samples.
  vec2 at=(coord+offsetUV)*sourceSize;
  ivec2 size=ivec2(sourceSize),near=ivec2(floor(at));
  vec3 sum=vec3(0.),mean=vec3(0.),square=vec3(0.);
  float total=0.,best=0.,z=1.;
  for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){
   ivec2 q=clamp(near+ivec2(i,j),ivec2(0),size-1);
   vec3 c=opponent(squeeze(texelFetch(currentFrame,q,0).rgb));
   vec2 off=vec2(near+ivec2(i,j))+.5-at;
   float w=exp(-2.29*dot(off,off));
   sum+=c*w;total+=w;best=max(best,w);
   mean+=c;square+=c*c;
   // The nearest surface of the neighbourhood decides the motion, so an edge
   // moves with the object and not with the background behind it.
   if(i*j==0)z=min(z,texelFetch(zbuffer,q,0).r);
  }
  vec3 c=sum/total;
  float depth=eyeDepth(z);
  gl_FragColor=vec4(expand(linearRGB(c)),min(depth,65000.));
  if(trust<=0.)return;
  vec3 eye=vec3((coord-.5)*2.*frustum,-1.)*depth;
  vec4 last=priorView*vec4(priorEye(eye),1.);
  if(last.w<=.01)return;
  vec2 prevUV=.5+.5*last.xy/last.w;
  if(any(lessThan(prevUV,deltaPx))||any(greaterThan(prevUV,1.-deltaPx)))return;
  vec4 old=history(prevUV);
  float mismatch=abs(old.a-last.w)/max(.55,last.w);
  float pixels=length((coord-prevUV)/deltaPx);
  mean/=9.;
  vec3 spanned=sqrt(max(square/9.-mean*mean,vec3(0.)))*mix(1.35,1.,smoothstep(.3,6.,pixels))+vec3(.0012,.0006,.0006);
  vec3 hist=opponent(squeeze(old.rgb));
  vec3 extent=abs(hist-mean)/spanned;
  float outside=max(extent.x,max(extent.y,extent.z));
  vec3 safe=mean+(hist-mean)/max(1.,outside);
  // Keep about ten frames at rest and fewer in motion. A sample that lies far
  // from this pixel (only possible below full size) counts for less.
  float fresh=mix(.085,.2,smoothstep(.5,24.,pixels))*mix(.35,1.,best);
  fresh=max(fresh,.5*smoothstep(.03,.16,mismatch)*step(1.,outside));
  vec3 resolved=mix(safe,c,clamp(fresh,.02,1.));
  gl_FragColor.rgb=max(vec3(0.),expand(max(linearRGB(resolved),vec3(0.))));
 }`

// Sixteen centred Halton(2,3) samples. Jitter the projection only during
// the scene pass. Input, HUD, frustum selection and simulation stay stable.
const halton=(i,b)=>{let f=1,r=0;for(;i>0;i=Math.floor(i/b)){f/=b;r+=f*(i%b)}return r}
const taps=Array.from({length:16},(_,i)=>[halton(i+1,2)-.5,halton(i+1,3)-.5])
for(const axis of [0,1]){const mean=taps.reduce((s,t)=>s+t[axis],0)/16;for(const t of taps)t[axis]-=mean}
export function historyFilter(uniforms){
 const {planes,frustum,zbuffer,priorView}=uniforms
 const {bodyCentre,bodyTurn,bodyDelta,movingCount,eyeBasis,eyeSite}=uniforms
 const u={planes,frustum,zbuffer,priorView,bodyCentre,bodyTurn,bodyDelta,movingCount,eyeBasis,eyeSite,offsetUV:{value:new T.Vector2()},deltaPx:{value:new T.Vector2()},sourceSize:{value:new T.Vector2()},
  trust:{value:0},previousFrame:{value:null},currentFrame:{value:null}}
 const material=new T.ShaderMaterial({name:'Reproject clipped history',uniforms:u,depthTest:false,depthWrite:false,toneMapped:false,
  vertexShader:'varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader})
 const buffers=[0,1].map(()=>new T.WebGLRenderTarget(2,2,{type:T.HalfFloatType,depthBuffer:false}))
 const lastPos=new T.Vector3(),lastRot=new T.Quaternion()
 let tick=0,side=0,oldMode=-1,oldLight=-1,lastFov=-1,srcWidth=0,srcHeight=0
 function clear(){tick=0;u.trust.value=0;u.offsetUV.value.set(0,0)}
 function begin(cam,w,h,elapsed,mode,light){
  // Not a cut: another internal size (the history has the size of the screen and stays
  // true) and a slow frame of a camera that hardly moved. Both threw the history away
  // before, and one raw picture with its dither and jagged edges flashed by.
  // Two pictures with the same time stamp happen in a throttled window and are no cut either.
  const jumped=elapsed<0||elapsed>1.5||oldMode<0||lastPos.distanceToSquared(cam.position)>144
  api.jumped=jumped
  const cut=jumped||oldMode!==mode||Math.abs(lastRot.dot(cam.quaternion))<.989||
    Math.abs(lastFov-cam.fov)>5||Math.abs(oldLight-light)>.14
  if(cut)clear()
  lastRot.copy(cam.quaternion);lastPos.copy(cam.position)
  lastFov=cam.fov;srcWidth=w;srcHeight=h;oldMode=mode;oldLight=light
  u.trust.value=tick?1:0
  const [x,y]=taps[tick%16]
  u.offsetUV.value.set(x/w,y/h)
  tick++
  return !cut
 }
 function project(cam,draw){
  const p=cam.projectionMatrix,a=p.elements,x=a[8],y=a[9]
  a[8]-=2*u.offsetUV.value.x;a[9]-=2*u.offsetUV.value.y
  cam.projectionMatrixInverse.copy(p).invert()
  try{draw()}finally{
   a[8]=x;a[9]=y;cam.projectionMatrixInverse.copy(p).invert()
  }
 }
 function resolve(renderer,scene,camera,quad,input,w=input.width,h=input.height){
  const read=buffers[side],write=buffers[side^1]
  if(w!==read.width||h!==read.height)u.trust.value=0
  write.setSize(w,h)
  u.deltaPx.value.set(1/w,1/h);u.sourceSize.value.set(input.width,input.height)
  u.currentFrame.value=input.texture;u.previousFrame.value=read.texture
  renderer.setRenderTarget(write);quad.material=material;renderer.render(scene,camera)
  side^=1
  return write.texture
 }
 function release(){clear();for(const b of buffers)b.setSize(2,2)}
 const api={begin,project,resolve,clear,release,u,material,jumped:true}
 return api
}
