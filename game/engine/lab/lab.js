// Stand-alone proof of the streaming engine. Query:
//   base=/city/     folder with city.json (/cooked/ is the real town, /packed/ with its far tiles in two files)
//   proof=1         read every frame back and look for holes (slow, exact)
//   count=1         ground surfaces per pixel instead of a picture
//   tint=1          colours whatever is dissolving
//   faults=.2       share of downloads that fail, lag=80 extra milliseconds
//   memory=200      cap in megabytes       profile=high|standard|low|phone
//   surface=real    engine/surface.js with plain colours instead of the stand-ins
//   surface=town    engine/surface.js with the cooked materials of the real town
//   shadows=0, gate=0, cpu=1 (decode without workers), multi=0 (no multi draw)
import * as T from 'three'
import {createCity} from '../city.js'
import {installGate} from '../gate.js'
import {standIns,PALETTE} from './stand-in.js'
import {createSurface} from '../surface.js'
import {openMaterials} from '../material-files.js'
const q=new URLSearchParams(location.search),num=(k,d)=>q.has(k)?+q.get(k):d
const proof=num('proof',0),counting=num('count',0),canvas=document.querySelector('canvas'),out=document.querySelector('pre')
const renderer=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'})
renderer.debug.checkShaderErrors=num('check',0)>0
renderer.setPixelRatio(1);renderer.setSize(innerWidth,innerHeight,false)
renderer.info.autoReset=false
const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,innerWidth/innerHeight,.1,4000)
camera.rotation.order='YXZ'
if(!proof&&!counting)scene.fog=new T.FogExp2(0x9fb4c8,.0006)
scene.background=proof||counting?null:new T.Color(0x9fb4c8)
renderer.setClearColor(proof?0xff00ff:0,1)
scene.add(new T.HemisphereLight(0xbcd4ee,0x55503f,1.6))
// Two sun maps like cascade.js, both redrawn only when the view has moved.
const suns=[28,300].map((half,i)=>{
 const l=new T.DirectionalLight(0xfff0d8,i?0:3);l.castShadow=num('shadows',1)>0;l.shadow.mapSize.setScalar(2048);l.shadow.autoUpdate=false
 Object.assign(l.shadow.camera,{left:-half,right:half,top:half,bottom:-half,near:8,far:900});l.shadow.bias=-.0004;l.shadow.normalBias=i?.4:.03
 l.userData.half=half;l.userData.at=new T.Vector3(1e9,0,0);scene.add(l,l.target);return l
})
const toSun=new T.Vector3(.5,.62,.6).normalize()
renderer.shadowMap.enabled=num('shadows',1)>0;renderer.shadowMap.type=T.PCFShadowMap
let casters=0
function sunlight(){
 suns.forEach((l,i)=>{
  const h=l.userData.half;if(l.userData.at.distanceTo(camera.position)<h*(i?.22:.05)&&casters===city.casters)return
  if(i&&casters!==city.casters&&city.stats.fading)return
  l.userData.at.copy(camera.position);l.target.position.copy(camera.position);l.position.copy(camera.position).addScaledVector(toSun,420);l.target.updateMatrixWorld();l.shadow.needsUpdate=true
 })
 if(!city.stats.fading)casters=city.casters
}
const target=new T.WebGLRenderTarget(proof||counting?num('w',320):innerWidth,proof||counting?num('h',180):innerHeight,{type:proof||counting?T.UnsignedByteType:T.HalfFloatType,samples:0})
const show=new T.Mesh(new T.PlaneGeometry(2,2),new T.MeshBasicMaterial({map:target.texture,depthTest:false,toneMapped:false,fog:false})),flat=new T.Scene(),eye=new T.OrthographicCamera(-1,1,1,-1,0,1)
flat.add(show)
// A download path with faults, to prove retry, abort and back-off.
const faults=num('faults',0),lag=num('lag',0),net={asked:0,failed:0,aborted:0}
let dice=1
const fetchBytes=faults||lag?async(path,{signal,priority})=>{
 net.asked++
 signal?.addEventListener('abort',()=>net.aborted++,{once:true})
 if(lag)await new Promise(r=>setTimeout(r,lag))
 dice=dice*16807%2147483647
 if(path.endsWith('.zt')&&dice/2147483647<faults){net.failed++;throw Object.assign(Error('HTTP 503'),{status:503})}
 const res=await fetch((q.get('base')||'/city/')+path,{signal,priority});if(!res.ok)throw Object.assign(Error('HTTP '+res.status),{status:res.status})
 return res.arrayBuffer()
}:null
// surface=real: the shader of the game with plain colours instead of scans.
function plainTable(){
 const d=new Float32Array(PALETTE.length*16)
 PALETTE.forEach((c,k)=>{d.set([...c,-1, .5,k===5?.1:.85,k===4?1:0,0, k===5?16:2,0,0,0, 0,0,0,0],k*16)})
 const t=new T.DataTexture(d,PALETTE.length*4,1,T.RGBAFormat,T.FloatType);t.needsUpdate=true;return t
}
const folder=q.get('base')||'/city/',real=/^\/(cooked|packed)\/$/.test(folder),kind=q.get('surface')
const materials=kind==='town'?await openMaterials({T,renderer,load:async f=>new Uint8Array(await (await fetch(folder+'mat/'+f)).arrayBuffer())}):null
const surface=materials?createSurface({T,arrays:materials.arrays,table:materials.table,layerLine:materials.layerLine,atlas:materials.atlas}):kind==='real'?createSurface({T,table:plainTable()}):standIns(T,{count:counting>0,tint:num('tint',0)>0})
const profile={...({high:{},standard:{enter:[110,500]},low:{enter:[70,320]},phone:{enter:[50,256],workers:1}}[q.get('profile')||'high'])}
if(q.has('memory'))profile.memory=num('memory',900)*1e6
if(q.has('cpu'))profile.workers=0
// Any number of the profile: workers=2, flight=4, bytes=500000 ...
for(const k of ['workers','flight','finished','bytes','ms','fade','split','hide'])if(q.has(k))profile[k]=+q.get(k)
// Devices without WEBGL_multi_draw.
if(q.get('multi')==='0'){const has=renderer.extensions.has;renderer.extensions.has=n=>n!=='WEBGL_multi_draw'&&has(n)}
const city=createCity({T,renderer,scene,base:folder,fetchBytes,surface,profile})
const gate=q.get('gate')==='0'?null:installGate(renderer,{scene,enabled:false})
const S=window.lab={T,renderer,scene,camera,city,gate,net,log:[],running:null,holes:0,worstHole:0,holePixels:0,pixels:0,list:[],poses:[],checked:0,overlap:null}

// ---- frame -----------------------------------------------------------------
const velocity=new T.Vector3(),before=new T.Vector3(),gl=renderer.getContext(),timer=gl.getExtension('EXT_disjoint_timer_query_webgl2'),queries=[]
let previous=0,started=false,row=null
const pose=(x,y,z,yaw,pitch)=>{camera.position.set(x,y,z);camera.rotation.set(pitch,-yaw,0);camera.updateMatrixWorld()}
S.pose=pose
function frame(t){
 requestAnimationFrame(frame)
 const gap=previous?t-previous:16.7,dt=Math.min(.1,gap/1000);previous=t
 S.running?.(dt)
 velocity.copy(camera.position).sub(before).divideScalar(Math.max(dt,.001));before.copy(camera.position)
 if(velocity.length()>200)velocity.set(0,0,0)
 const a=performance.now()
 city.update(camera,velocity,dt)
 materials?.step(3e6)
 const b=performance.now()
 if(started)sunlight()
 let query=null
 if(timer&&S.recording&&queries.length<6){query=gl.createQuery();gl.beginQuery(timer.TIME_ELAPSED_EXT,query)}
 renderer.info.reset()
 renderer.setRenderTarget(target);renderer.render(scene,camera);renderer.setRenderTarget(null)
 const calls=renderer.info.render.calls,tris=renderer.info.render.triangles
 renderer.render(flat,eye)
 const c=performance.now()
 if(query){gl.endQuery(timer.TIME_ELAPSED_EXT);queries.push([query,row=S.log.length])}
 const s=city.stats
 if(S.recording)S.log.push({t,gap,update:b-a,render:c-b,receive:s.ms.receive,scan:s.ms.scan,upload:s.ms.upload,fill:s.ms.fill,cull:s.ms.cull,draw:s.ms.draw,shadow:s.ms.shadow,bytes:s.uploaded,calls,tris,town:s.draws,props:s.propTriangles,townShadow:s.shadowDraws,gpuMB:s.gpuBytes/1e6,shown:s.shown,inflight:s.inflight,queued:s.queued,fading:s.fading,settled:s.settled,decoding:city.decoding,skipped:gate?.stats.skipped||0,programs:renderer.info.programs.length,gpu:null})
 while(queries.length&&gl.getQueryParameter(queries[0][0],gl.QUERY_RESULT_AVAILABLE)){const [w,k]=queries.shift();if(S.log[k])S.log[k].gpu=gl.getQueryParameter(w,gl.QUERY_RESULT)/1e6;gl.deleteQuery(w)}
 if(started&&proof)inspect()
 if(started&&counting)overlap()
 if(s.frame%20===0)out.textContent=`${(1000/gap).toFixed(0)} fps  update ${s.ms.update.toFixed(2)} ms  render ${(c-b).toFixed(2)} ms\n${s.draws} tile draws, ${calls} calls, ${(tris/1e6).toFixed(2)} M triangles\n${s.shown} shown, ${s.fading} fading, ${s.inflight} loading, ${s.queued} waiting\n${(s.gpuBytes/1e6).toFixed(0)} MB, ${s.instances} instances`
}
requestAnimationFrame(frame)

// ---- hole search -------------------------------------------------------------
// The clear colour is magenta. A pixel whose ray meets the ground inside the town
// must not be magenta. The ground never lies below -2.6 m.
const pixels=new Uint8Array(target.width*target.height*4),ray=new T.Vector3()
function floorPixels(visit){
 const w=target.width,h=target.height,e=camera.matrixWorld.elements,ty=Math.tan(camera.fov*Math.PI/360),tx=ty*camera.aspect,o=camera.position,edge=2558
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const u=((i+.5)/w*2-1)*tx,v=((j+.5)/h*2-1)*ty
  const x=e[0]*u+e[4]*v-e[8],y=e[1]*u+e[5]*v-e[9],z=e[2]*u+e[6]*v-e[10]
  if(y>-1e-4)continue
  // The real land rises and falls, but it reaches 14 km: a ray that points down
  // by more than its slopes meets it before the camera's limit.
  if(real){if(y<-.12*Math.hypot(x,z))visit((j*w+i)*4,o.x-x/y*40,o.z-z/y*40);continue}
  const k=(-2.7-o.y)/y,X=o.x+x*k,Z=o.z+z*k
  if(k>3600||Math.abs(X)>edge||Math.abs(Z)>edge)continue
  visit((j*w+i)*4,X,Z)
 }
}
function inspect(){
 renderer.readRenderTargetPixels(target,0,0,target.width,target.height,pixels)
 let holes=0,seen=0,first=null
 floorPixels((k,x,z)=>{seen++;if(pixels[k]>250&&pixels[k+1]<5&&pixels[k+2]>250){holes++;first??=[x,z]}})
 S.checked++;S.seen=seen;S.holePixels+=holes;S.pixels+=seen
 if(holes&&S.poses.length<60&&S.checked%7===0)S.poses.push([camera.position.x,camera.position.y,camera.position.z,-camera.rotation.y,camera.rotation.x,holes])
 if(holes&&S.list.length<40){const [x,z]=first,b=v=>Math.abs(v-Math.round(v/128)*128),t=[0,1,2].map(l=>city.tileAt(l,Math.floor(x/128),Math.floor(z/128)));S.list.push({n:holes,x:Math.round(x),z:Math.round(z),border:+Math.min(b(x),b(z)).toFixed(1),dist:Math.round(Math.hypot(x-camera.position.x,z-camera.position.z)),tiles:t.map(t=>t&&[t.state,+t.share.toFixed(2),t.goal]),fading:city.stats.fading})}
 if(holes){S.holes++;if(holes>S.worstHole){S.worstHole=holes;S.where={x:camera.position.x,y:camera.position.y,z:camera.position.z,yaw:-camera.rotation.y,pitch:camera.rotation.x,ground:first,frame:city.stats.frame,shown:city.stats.shown,fading:city.stats.fading}}}
}
// Gaps of the town itself (a river without its water) stay when everything has
// arrived. What is gone then was a fault of the streaming.
S.again=async()=>{
 const out=[]
 for(const [x,y,z,yaw,pitch,n] of S.poses.splice(0)){pose(x,y,z,yaw,pitch);await city.ready(x,z,200);for(let k=0;k<200&&(city.stats.fading||city.stats.inflight||city.stats.queued||k<4);k++)await S.rest(30);S.holePixels=0;const c=S.checked;while(S.checked<c+2)await S.rest(10);const left=S.holePixels/(S.checked-c);out.push({then:n,settled:Math.round(left),at:[x,y,z,yaw,pitch].map(v=>+v.toFixed(2))})}
 return out
}
// Exactly one ground surface per pixel, also in the middle of every fade.
function overlap(){
 renderer.readRenderTargetPixels(target,0,0,target.width,target.height,pixels)
 const o=S.overlap??={frames:0,fading:0,pixels:0,none:0,twice:0}
 o.frames++;if(city.stats.fading)o.fading++
 floorPixels(k=>{o.pixels++;if(pixels[k]===0)o.none++;else if(pixels[k]>1)o.twice++})
}

// ---- journeys ----------------------------------------------------------------
// points [[x,z],...], speed in m/s, eye height above the ground datum.
S.fly=(points,{speed=30,alt=46,pitch=-.34,look=null,seconds=600}={})=>new Promise(done=>{
 let i=0,x=points[0][0],z=points[0][1],yaw=Math.atan2(points[1][0]-x,-(points[1][1]-z)),time=0
 pose(x,alt,z,yaw,pitch)
 S.running=dt=>{
  time+=dt;let go=speed*dt
  while(go>0&&i<points.length-1){const [a,b]=points[i+1],d=Math.hypot(a-x,b-z);if(d<=go){x=a;z=b;go-=d;i++}else{x+=(a-x)/d*go;z+=(b-z)/d*go;go=0}}
  if(i>=points.length-1||time>seconds){S.running=null;return done(time)}
  const [a,b]=points[i+1],want=Math.atan2(a-x,-(b-z)),turn=Math.atan2(Math.sin(want-yaw),Math.cos(want-yaw));yaw+=turn*Math.min(1,dt*2.2)
  pose(x,alt,z,yaw+(look?look(time):0),pitch)
 }
})
S.rest=ms=>new Promise(r=>setTimeout(r,ms))
S.start=async(x=0,z=300,alt=1.7,yaw=0,pitch=-.05)=>{
 pose(x,alt,z,yaw,pitch);before.copy(camera.position)
 const t0=performance.now();await city.ready(x,z,200);const ms=performance.now()-t0
 if(gate){gate.enabled=true}
 started=true;return {ms:Math.round(ms),sinceNavigation:Math.round(performance.now()),programs:Math.round(city.programs.ms)}
}
let travel=null
S.teleport=async(x,z,alt=1.7,yaw=0,pitch=-.05)=>{travel?.abort();travel=new AbortController();const t0=performance.now();pose(x,alt,z,yaw,pitch);before.copy(camera.position);const jobs=city.stats.aborts;const there=await city.ready(x,z,200,{signal:travel.signal});return {there,ms:Math.round(performance.now()-t0),aborted:city.stats.aborts-jobs}}
S.memory=()=>{const s=city.census();return {gpuMB:+(s.gpuBytes/1e6).toFixed(1),shown:s.shown,states:s.states,instances:s.instances,textures:renderer.info.memory.textures,geometries:renderer.info.memory.geometries,programs:renderer.info.programs.length,heapMB:+(performance.memory.usedJSHeapSize/1048576).toFixed(1),loads:s.loads,evictions:s.evictions,aborts:s.aborts,errors:s.errors,retries:s.retries,reach:[...city.reach].map(v=>Math.round(v))}}

// ---- gate test -----------------------------------------------------------------
// Ordinary objects with heavy shaders of their own, each one a new program.
S.strangers=(n,{x=0,z=0,y=2,weight=60,kind='mesh'}={})=>{
 const list=[]
 for(let k=0;k<n;k++){
  const m=new T.MeshPhysicalMaterial({color:new T.Color().setHSL(k/n,.7,.5),roughness:.4,clearcoat:.5,transmission:0}),id='s'+kind+k+'_'+Math.random()
  // A number that was never compiled before, or the browser's shader cache answers.
  const salt=Math.random()
  m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.r+='+((salt+m.userData.edition)*1e-4).toFixed(12)+';\n'+Array.from({length:weight},(_,i)=>`diffuseColor.rgb=mix(diffuseColor.rgb,sin(diffuseColor.bgr*${(i+k*.01+1).toFixed(3)}+vViewPosition.xyz*${(.01*i).toFixed(3)}),.02);`).join('\n'))}
  m.customProgramCacheKey=()=>id+m.userData.edition
  m.userData.edition=0
  const g=new T.SphereGeometry(1.2,24,16),o=kind==='instanced'?new T.InstancedMesh(g,m,3):new T.Mesh(g,m)
  if(kind==='instanced')for(let q=0;q<3;q++)o.setMatrixAt(q,new T.Matrix4().makeTranslation(0,q*2.6,0))
  o.position.set(x+(k-n/2)*2.8,y,z);o.castShadow=o.receiveShadow=true;scene.add(o);list.push(o)
 }
 return list
}
window.ready=true
