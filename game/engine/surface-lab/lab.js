// Lab page for surface.js. It answers to the same calls as the game (window.zv),
// so shot.mjs photographs it like a preview:
//   node shot.mjs surface "http://127.0.0.1:8782/" "x,z,yaw,pitch,HH:MM" ...
// Query: daylight=1 adds the real patch of daylight.js with its data, rgba=1 takes
// the way without block compression, lean=1 the low profile, wet=0..1, light=photo, view=<x,z,yaw,pitch>,
// real=1 the cooked material library of the town, with level=1..3 only its smaller mips
// (3 is what the first second has) and with bare=1 no texture coordinates, as the cook
// leaves them for meshes that never had any, compare=1 four variants side by side,
// compare=2 the town library in four states of loading
import * as T from 'three'
import {createSurface,surfaceGeometry,samplers,FLAG} from '../surface.js'
import {materialArrays,roomSet,supports} from '../surface-arrays.js'
import {coverUniforms} from '../cover.js'
import {makeCascades} from '../../cascade.js'
import {daylight} from '../../daylight.js'
import {openMaterials} from '../material-files.js'
import {makeTable,townTable,buildScene,drawAtlas} from './scene.js'
const query=new URLSearchParams(location.search),canvas=document.getElementById('world'),boot=document.getElementById('boot')
const load=async f=>{const r=await fetch(f);if(!r.ok)throw Error(f+' '+r.status);return new Uint8Array(await r.arrayBuffer())}
const json=async f=>(await fetch(f)).json()

const renderer=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'})
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;renderer.setPixelRatio(1)
const scene=new T.Scene(),cam=new T.PerspectiveCamera(58,1,.08,2500)
const sun=new T.DirectionalLight(0xffffff,4.5),hemi=new T.HemisphereLight(0xb8d5ff,0xcbb294,1.14);sun.castShadow=true;scene.add(sun,sun.target,hemi)
Object.assign(sun.shadow.camera,{near:8,far:1550})
scene.fog=new T.FogExp2(0xc4d9ea,.0023)
const cascade=makeCascades({scene,renderer,sun})
const night={value:0},wet={value:+(query.get('wet')||0)}

// Light of the game (lightState, read from a running preview) at a few times:
// minute, sun direction, colour, strength, hemisphere, environment, night, exposure.
const HOURS=[[480,[.8,.45,.2],[1,.86,.68],4.2,1.1,.7,0,1],[720,[.19,.882,.432],[1,.944,.852],4.65,1.14,.74,0,1],[980,[-.765,.62,.176],[1,.909,.78],4.56,1.14,.74,0,1],
 [1140,[-.949,.175,-.261],[1,.666,.376],3.9,1.1,.64,0,1],[1230,[.119,.99,.072],[.219,.309,.4],0,.576,.196,.927,1],[1320,[.583,.466,.666],[.39,.594,1],.54,.425,.082,1,1]]
const sky=new T.Mesh(new T.SphereGeometry(1200,48,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{sun:{value:new T.Vector3()},night,gold:{value:0}},
 vertexShader:'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 v;uniform vec3 sun;uniform float night,gold;void main(){vec3 d=normalize(v);float h=max(d.y,0.),s=max(dot(d,sun),0.);
  vec3 c=mix(vec3(.62,.74,.9),vec3(.12,.26,.56),pow(h,.45))*1.15;c=mix(c,vec3(1.1,.62,.3),gold*exp(-h*5.));c+=vec3(1.,.9,.7)*(pow(s,600.)*20.+pow(s,8.)*.12);
  gl_FragColor=vec4(mix(c,vec3(.006,.010,.022)+vec3(.02,.018,.016)*exp(-h*6.),night),1.);}`}))
scene.add(sky)

// A summer sky with clouds and a dull ground for reflections, made here so that the
// lab does not change with the sky of the game. The sun itself is left out.
function clouds(w=512,h=256){
 const d=new Float32Array(w*h*4),hash=(x,y,z)=>{const v=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453;return v-Math.floor(v)},mix=(a,b,t)=>a+(b-a)*t,soft=t=>t*t*(3-2*t)
 const noise=(x,y,z)=>{const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z),u=soft(x-i),v=soft(y-j),q=soft(z-k),c=(a,b,e)=>hash(i+a,j+b,k+e),l=e=>mix(mix(c(0,0,e),c(1,0,e),u),mix(c(0,1,e),c(1,1,e),u),v);return mix(l(0),l(1),q)}
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const a=(x+.5)/w*Math.PI*2,e=((y+.5)/h-.5)*Math.PI,v=[Math.cos(a)*Math.cos(e),Math.sin(e),Math.sin(a)*Math.cos(e)],up=Math.max(v[1],0),o=(y*w+x)*4;let c
  if(v[1]<0)c=[.2,.19,.165].map((q,i)=>mix([.62,.74,.9][i],q,Math.min(1,-v[1]*40)))
  else{
   c=[mix(.62,.12,up**.45)*1.15,mix(.74,.26,up**.45)*1.15,mix(.9,.56,up**.45)*1.15]
   const s=1/(up+.12);let f=0,g=.5,p=[v[0]*s*1.6,s*.7,v[2]*s*1.6];for(let k=0;k<5;k++){f+=g*noise(...p);g*=.5;p=p.map(q=>q*2.07+3.1)}
   const t=soft(Math.min(1,Math.max(0,(f-.5)*5)))*Math.min(1,up*9);c=c.map((q,i)=>mix(q,[1.25,1.2,1.15][i]*(1.15-t*.3),t*.85))
  }
  d.set([...c,1],o)
 }
 const t=new T.DataTexture(d,w,h,T.RGBAFormat,T.FloatType);t.mapping=T.EquirectangularReflectionMapping;t.minFilter=t.magFilter=T.LinearFilter;t.wrapS=T.RepeatWrapping;t.needsUpdate=true
 return t
}
const tone=new T.ShaderMaterial({uniforms:{frame:{value:null},film:{value:0}},depthTest:false,depthWrite:false,
 vertexShader:'varying vec2 uv_;void main(){uv_=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:'varying vec2 uv_;uniform sampler2D frame;void main(){gl_FragColor=vec4(texture2D(frame,uv_).rgb,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'})
const flat=new T.Scene();flat.add(new T.Mesh(new T.PlaneGeometry(2,2),tone));const plain=new T.OrthographicCamera(-1,1,1,-1,0,1)
let target=null,eye={x:6,z:3,y:1.65,yaw:0,pitch:0},minute=980,stop=false
// Photographs are drawn at twice the size and averaged, measurements at true size.
const size=(w,h,fine=2)=>{target?.dispose();target=new T.WebGLRenderTarget(w*fine,h*fine,{type:T.HalfFloatType});renderer.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}

// light=photo: more sun and less sky, closer to photographs of a clear day.
const PHOTO=query.get('light')==='photo'
function light(m){
 minute=m;let k=HOURS.findIndex(h=>h[0]>=m);if(k<0)k=HOURS.length-1;const a=HOURS[Math.max(0,k-1)],b=HOURS[k],t=a===b?0:(m-a[0])/(b[0]-a[0]),mix=(p,q)=>p+(q-p)*t
 const dir=new T.Vector3(...a[1].map((v,i)=>mix(v,b[1][i]))).normalize()
 sun.position.copy(sun.target.position).addScaledVector(dir,745);sun.color.setRGB(...a[2].map((v,i)=>mix(v,b[2][i])));sun.intensity=mix(a[3],b[3])*(PHOTO?1.62:1)
 hemi.intensity=mix(a[4],b[4])*(PHOTO?.14:1);scene.environmentIntensity=mix(a[5],b[5])*(PHOTO?.44:1);night.value=mix(a[6],b[6]);renderer.toneMappingExposure=+(query.get('exposure')||mix(a[7],b[7]))
 const dusk=night.value;hemi.color.set(0xb8d5ff).lerp(new T.Color(0x6c86b2),dusk);hemi.groundColor.set(0xcbb294).lerp(new T.Color(0x757488),dusk);scene.fog.color.set(0xc4d9ea).lerp(new T.Color(0x273952),dusk)
 sky.material.uniforms.sun.value.copy(dir);sky.material.uniforms.gold.value=Math.max(0,1-Math.abs(m-1140)/80)
}
function place(){
 cam.position.set(eye.x,eye.y,eye.z);cam.rotation.set(eye.pitch,-eye.yaw,0,'YXZ');cam.updateMatrixWorld();sky.position.copy(cam.position)
 cascade.fit(eye.x,0,eye.z,eye.y>8,60)
}
function draw(){
 renderer.toneMapping=T.NoToneMapping;renderer.setRenderTarget(target);renderer.render(scene,cam)
 renderer.setRenderTarget(null);tone.uniforms.frame.value=target.texture;renderer.toneMapping=T.AgXToneMapping;renderer.render(flat,plain)
}
function frame(now){
 requestAnimationFrame(frame);if(stop)return
 cascade.tick(now);draw()
}
// GPU time of the opaque pass alone, shadow maps kept, at 1920x1080 without
// multisampling: the median of many frames.
async function measure({w=1920,h=1080,frames=80,views=null}={}){
 stop=true;const gl=renderer.getContext(),ext=gl.getExtension('EXT_disjoint_timer_query_webgl2');if(!ext)return 'no timer'
 const old=[canvas.width,canvas.height],keep={...eye},out={};size(w,h,1)
 const wait=()=>new Promise(r=>setTimeout(r,4)),run=async()=>{
  const list=[]
  for(let k=0;k<frames;k++){
   const q=gl.createQuery();gl.beginQuery(ext.TIME_ELAPSED_EXT,q);renderer.setRenderTarget(target);renderer.toneMapping=T.NoToneMapping;renderer.render(scene,cam);gl.endQuery(ext.TIME_ELAPSED_EXT);gl.flush()
   for(let t=0;t<400&&!gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE);t++)await wait()
   if(!gl.getParameter(ext.GPU_DISJOINT_EXT)&&k>9)list.push(gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6);gl.deleteQuery(q)
  }
  list.sort((a,b)=>a-b);return [list[list.length*.1|0],list[list.length>>1],list[list.length*.9|0]].map(v=>+v.toFixed(2))
 }
 for(const [name,v]of Object.entries(views||VIEWS)){
  Object.assign(eye,v);place();await settle()
  const all=await run(),shown=meshes.filter(m=>m.visible);for(const m of shown)m.visible=false;const none=await run();for(const m of shown)m.visible=true
  out[name]={all,without:none,surfaces:+(all[1]-none[1]).toFixed(2)}
 }
 Object.assign(eye,keep);size(...old);place();stop=false;return out
}
// The sun maps are built over several frames.
async function settle(){for(let k=0;k<400;k++){cascade.tick(performance.now());draw();const s=scene.userData.shadowStats;if(k>8&&(!s||s.ready&&!s.pending))break;if(k%8===7)await new Promise(r=>setTimeout(r,8))}}
const VIEWS={street:{x:4,z:4,y:1.65,yaw:-.5,pitch:-.05},shop:{x:3,z:.4,y:1.65,yaw:0,pitch:.12},asphalt:{x:0,z:3.5,y:1.65,yaw:.4,pitch:-.9},paving:{x:-8,z:-1.6,y:1.65,yaw:1.4,pitch:-.6},facade:{x:6,z:3,y:5.5,yaw:0,pitch:0},brick:{x:-9,z:-1.4,y:1.65,yaw:0,pitch:0},high:{x:0,z:44,y:40,yaw:0,pitch:-.62},
 roof:{x:3,z:9,y:14,yaw:-.12,pitch:-.45},window:{x:2.6,z:1.2,y:5.2,yaw:.25,pitch:0},flats:{x:-24,z:7,y:5,yaw:.2,pitch:.05},aged:{x:-9,z:6,y:10,yaw:.1,pitch:-.35},
 fence:{x:27.5,z:6.4,y:1.6,yaw:3.0,pitch:-.12},glass:{x:13.2,z:-1.4,y:1.65,yaw:-.25,pitch:.02},low:{x:-20,z:3.5,y:.5,yaw:1.5,pitch:-.03},
 rain:{x:4,z:4,y:1.65,yaw:-.5,pitch:-.12,wet:.42},pools:{x:-20,z:3.5,y:1.65,yaw:1.4,pitch:-.14,wet:.8},tiles:{x:2,z:2,y:10.4,yaw:0,pitch:-.05},timber:{x:31,z:7.6,y:1.65,yaw:3.05,pitch:-.12},office:{x:-16,z:2,y:3,yaw:3.3,pitch:.12},grid:{x:4,z:5.2,y:3.4,yaw:3.14,pitch:.08}}
const meshes=[]

async function start(){
 const t0=performance.now(),compressed=supports(renderer)&&query.get('rgba')!=='1',meta=await json('lab/layers.json'),names=Object.keys(meta.layers)
 let set
 if(query.get('real')==='1'){
  const lib=await openMaterials({T,renderer,load:f=>load('mat/'+f),compressed}),{ids,cls,used}=townTable(lib)
  const level=+(query.get('level')||0)
  lib.want(used.map(k=>[k,level]));for(let k=0;k<900&&used.some(l=>lib.level(l)>level);k++){lib.step(3e7);await new Promise(r=>setTimeout(r,15))}
  zv.library={levels:used.map(l=>lib.level(l)),...lib.stats};set={arrays:lib.arrays,table:lib.table,layerLine:lib.layerLine,atlas:lib.atlas,ids,cls}
 }else set={arrays:materialArrays(T,await Promise.all(names.map(n=>load('lab/'+n+'.bin'))),meta.size,compressed),atlas:drawAtlas(T),...makeTable(T,meta.layers)}
 const {arrays,table,atlas,layerLine,ids,cls}=set
 let rooms=null;try{const [d,m]=await Promise.all([load('rooms/rooms.bin'),json('rooms/rooms.json')]);rooms=roomSet(T,d,m,compressed)}catch(e){console.warn('no rooms '+e.message)}
 scene.environment=clouds()
 const terrain=new T.DataTexture(new Float32Array(4),2,2,T.RedFormat,T.FloatType);terrain.needsUpdate=true
 const surface=createSurface({T,arrays,table,layerLine,rooms,atlas,light:{night,wet,ground:{texture:terrain,scale:.001,offset:.5,height:1}},profile:query.get('lean')==='1'?'low':'high'})
 if(query.get('daylight')==='1'){
  const grid=Array.from({length:421},()=>new Array(421).fill(0)),e=daylight({T,scene,D:{grid,blocks:[]},mats:{zsOpaque:surface.opaque,zsCutout:surface.cutout,zsGlass:surface.glass,zsDecal:surface.decal},tex:{},pbr:null},await load('daylight.dat'))
  zv.energy=e
 }
 const t1=performance.now()
 const bare=query.get('bare')==='1',rows=table.image.data
 buildScene({ids,cls}).forEach((t,k)=>{
  if(!t.index.length)return
  if(bare){
   const v=t.vertex,b=v.buffer||v,o=v.byteOffset||0,n=v.byteLength/24,u=new Uint16Array(b,o,n*12),f=new Float32Array(b,o,n*6)
   for(let i=0;i<n;i++)if(!(rows[u[i*12+3]*16+8]&(FLAG.ATLAS|FLAG.GLASS|FLAG.INTERIOR)))f[i*6+3]=f[i*6+4]=0
  }
  const m=new T.Mesh(surfaceGeometry(T,t.vertex,t.index),surface[['opaque','cutout','glass','decal'][k]]);m.position.set(...t.base);m.scale.setScalar(t.step)
  m.frustumCulled=false;m.castShadow=k<2;m.receiveShadow=true;m.renderOrder=k===3?1:k===2?2:0;m.name='lab '+k;if(k===1)m.customDepthMaterial=surface.depth.cutout;scene.add(m);meshes.push(m)
 })
 {// The same bollard as a prototype with placements.
  const [t]=buildScene({ids,cls,only:'bollard'});const m=new T.InstancedMesh(surfaceGeometry(T,t.vertex,t.index),surface.opaque,8);m.frustumCulled=false;m.castShadow=m.receiveShadow=true
   for(let k=0;k<8;k++)m.setMatrixAt(k,new T.Matrix4().makeTranslation(24+k*1.6,.12,-1).multiply(new T.Matrix4().makeRotationY(k*.6)).multiply(new T.Matrix4().makeScale(t.step,t.step*(1+.08*k),t.step)).multiply(new T.Matrix4().makeTranslation(...t.base.map(v=>v/t.step))))
   m.instanceColor=new T.InstancedBufferAttribute(new Uint8Array(24).map((_,k)=>[128,128-(k/3|0)*9,128-(k/3|0)*12][k%3]),3,true);scene.add(m);meshes.push(m)
 }
 zv.surface=surface;zv.build=Math.round(performance.now()-t1)
 size(innerWidth,innerHeight);light(980);const v=query.get('view');if(v){const [x,z,yaw=0,pitch=0,y=1.65]=v.split(',').map(Number);Object.assign(eye,{x,z,yaw,pitch,y})}else Object.assign(eye,VIEWS.street)
 place();const t2=performance.now();draw();renderer.getContext().finish();zv.link=Math.round(performance.now()-t2);zv.loaded=Math.round(performance.now()-t0)
 await settle();if(!scene.userData.shadowStats?.ready)console.warn('sun maps are not ready')
 requestAnimationFrame(frame);boot.hidden=true
}
// Active fragment samplers of every linked program, and vertex ones apart.
function count(){
 const gl=renderer.getContext(),out={}
 for(const m of meshes){
  const p=renderer.properties.get(m.material).currentProgram?.program;if(!p)continue
  const list=[];for(let k=0;k<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);k++){const u=gl.getActiveUniform(p,k);if([gl.SAMPLER_2D,gl.SAMPLER_3D,gl.SAMPLER_2D_ARRAY,gl.SAMPLER_CUBE,gl.SAMPLER_2D_SHADOW,gl.SAMPLER_2D_ARRAY_SHADOW,gl.UNSIGNED_INT_SAMPLER_2D_ARRAY].includes(u.type))list.push(u.name.replace('[0]','')+(u.size>1?'x'+u.size:''))}
  const inVertex=samplers.vertex;out[m.material.name+(m.isInstancedMesh?' instanced':'')]={fragment:list.filter(n=>!inVertex.includes(n)),vertex:list.filter(n=>inVertex.includes(n)),count:list.filter(n=>!inVertex.includes(n)).reduce((a,n)=>a+(+(/x(\d)$/.exec(n)?.[1]||1)),0)}
 }
 return out
}
// The copies that fade tiles in (city.js) are programs of their own.
function dissolving(){
 const back=meshes.map(m=>m.material),share=new T.DataTexture(new Uint8Array([255,255,255,255]),1,1);share.needsUpdate=true
 coverUniforms.zvCover.value=share;coverUniforms.zvCoverMap.value=new T.Vector4(0,0,1,1)
 for(const m of meshes){
  const v=m.material=zv.surface.variant(m.material.userData.surface,{ZV_DISSOLVE:''}),hook=v.onBeforeCompile
  v.onBeforeCompile=s=>{hook(s);s.uniforms.zvFade={value:new T.Vector4()}}
 }
 const t=performance.now();draw();renderer.getContext().finish()
 const out=meshes.map(m=>{const p=renderer.properties.get(m.material).currentProgram;return m.material.name+(m.isInstancedMesh?' instanced':'')+' '+(renderer.getContext().getProgramParameter(p.program,renderer.getContext().LINK_STATUS)?'ok':'FAILED')})
 meshes.forEach((m,k)=>{m.material.dispose();m.material=back[k]});return {programs:out,ms:Math.round(performance.now()-t)}
}
// Every variant in one go, the others in a frame inside the page: link times,
// samplers, cost and what they write to the console.
//   node shot.mjs surface "http://127.0.0.1:8782/" --print="zv.check()"
async function check(){
 const out={},sleep=ms=>new Promise(r=>setTimeout(r,ms)),pick=(z,l)=>Object.fromEntries(l.map(k=>[k,z.VIEWS[k]]))
 const safe=async f=>{try{return await f()}catch(e){stop=false;return 'failed: '+(e.stack||e)}}
 out.plain={link:zv.link,loaded:zv.loaded,count:await safe(count),dissolving:await safe(dissolving),cost:await safe(()=>measure({frames:50,views:pick(zv,['street','shop','asphalt','paving','facade','window','roof','high'])}))}
 for(const [name,q,list]of [['daylight','daylight=1&sdf=0',['street','facade','high']],['lean','lean=1',['street','facade']],['rgba','rgba=1',['street']]]){
  const f=document.createElement('iframe'),notes=[];f.style.cssText='position:fixed;left:0;top:0;width:1280px;height:720px;z-index:9;border:0';document.body.append(f);f.src='/?'+q
  let ready=false
  for(let t=0;t<200&&!ready;t++){
   await sleep(200)
   try{
    const c=f.contentWindow.console
    if(!c.heard){c.heard=true;for(const k of ['error','warn']){const old=c[k];c[k]=(...a)=>{notes.push(k+' '+a.join(' ').slice(0,600));old.apply(c,a)}}}
    ready=f.contentDocument.getElementById('boot').hidden
   }catch{}
  }
  try{const z=f.contentWindow.zv;out[name]={ready,link:z.link,loaded:z.loaded,notes,count:z.count(),cost:ready?await z.measure({frames:40,views:pick(z,list)}):null}}catch(e){out[name]={ready,notes,failed:String(e)}}
  f.remove();await sleep(300)
 }
 return JSON.stringify(out)
}
window.zv={T,scene,cam,renderer,measure,count,check,VIEWS,light,
 // An x of 1000 and more picks a fixed view, so one call of shot.mjs can mix heights.
 moveTo(x,z,yaw=0,pitch=0){const v=x>999&&Object.values(VIEWS)[x-1000];Object.assign(eye,v?{pitch:0,yaw:0,...v}:{x,z,yaw,pitch,y:1.65});wet.value=v?.wet??+(query.get('wet')||0);place()},changeTime(m){light(m);place()},
 hold(v){stop=v},
 test:{place(o){if(o.alt!=null)eye.y=o.alt;place()},pose(o){Object.assign(eye,o);place()}},wet:v=>{wet.value=v}}
addEventListener('resize',()=>{size(innerWidth,innerHeight)})
const keys=new Set();addEventListener('keydown',e=>keys.add(e.code));addEventListener('keyup',e=>keys.delete(e.code))
canvas.addEventListener('pointermove',e=>{if(e.buttons){eye.yaw+=e.movementX*.004;eye.pitch=Math.max(-1.5,Math.min(1.5,eye.pitch-e.movementY*.004));place()}})
setInterval(()=>{if(!keys.size)return;const s=keys.has('ShiftLeft')?.5:.12,f=(keys.has('KeyW')-keys.has('KeyS'))*s,r=(keys.has('KeyD')-keys.has('KeyA'))*s;eye.x+=Math.sin(eye.yaw)*f+Math.cos(eye.yaw)*r;eye.z+=-Math.cos(eye.yaw)*f+Math.sin(eye.yaw)*r;eye.y+=(keys.has('KeyE')-keys.has('KeyQ'))*s;place()},16)
// compare=1: the plain shader, the one with the daylight patch, the low profile and
// the way out without block compression side by side, moved together.
async function compare(){
 const rest=[...query].filter(([k])=>k!=='compare').map(([k,v])=>k+'='+v).join('&')
 const sets=query.get('compare')==='2'?['real=1','real=1&level=2','real=1&level=2&bare=1&daylight=1&sdf=0','real=1&level=3&bare=1&lean=1']:['','daylight=1&sdf=0','lean=1','rgba=1']
 const list=sets.map((q,k)=>{const f=document.createElement('iframe');f.style.cssText=`position:fixed;left:${k%2*50}%;top:${(k>>1)*50}%;width:50%;height:50%;border:0`;f.src='/?'+q+'&'+rest;document.body.append(f);return f})
 while(!list.every(f=>{try{return f.contentDocument.getElementById('boot').hidden}catch{return false}}))await new Promise(r=>setTimeout(r,200))
 const all=f=>{for(const x of list)f(x.contentWindow.zv)}
 // The measurement of the first one, while the others stand still.
 const check=async()=>{list.slice(1).forEach(x=>x.contentWindow.zv.hold(true));const r=await list[0].contentWindow.zv.check();list.slice(1).forEach(x=>x.contentWindow.zv.hold(false));return r}
 Object.assign(zv,{check,moveTo:(...a)=>all(z=>z.moveTo(...a)),changeTime:m=>all(z=>z.changeTime(m)),test:{place:o=>all(z=>z.test.place(o)),pose:o=>all(z=>z.test.pose(o))}})
 canvas.hidden=true;boot.hidden=true
}
(query.get('compare')>0?compare:start)().catch(e=>{console.error(e.stack||e);boot.textContent=String(e)})
