// What the sun shadows cost on the fixed walk route, per frame: main thread,
// GPU, draws and triangles of the shadow pass alone, with redraw frames kept
// apart from quiet frames. Works on any build that exposes window.zv.
//   node engine/shadow-lab/cost.mjs <label> "<preview>?at=...&time=16:20" [--traffic]
// GPU time of the whole frame is taken on every second frame, because timer
// queries cannot be nested. Result: .venv/perf/shadow-<label>.json
// --tour=<steps.json> goes on with the frames of tour.mjs in the same page.
import {mkdirSync,writeFileSync} from 'node:fs'
import {visit} from './page.mjs'
import {tour} from './tour.mjs'
const args=process.argv.slice(2),flag=k=>args.find(a=>a.startsWith('--'+k+'='))?.split('=')[1]
const [label,url]=args.filter(a=>!a.startsWith('--'))
if(!label||!url){console.error('usage: node engine/shadow-lab/cost.mjs <label> <preview?query>');process.exit(2)}
const routes={
 walk:{speed:4.2,points:[[-127.77,-707.86],[-144.59,-723.02],[-137.8,-689.4],[-120,-660],[-84.5,-678.4],[-62,-610]]},
 drive:{speed:13.5,alt:2.2,points:[[-47.4,-435.1],[-23.2,-368.3],[2.2,-293.7],[20.2,-239],[62.3,-126.4],[111.2,-11.6]]},
 drone:{speed:30,alt:46,air:true,pitch:-.34,points:[[-120,-760],[-60,-560],[20,-330],[110,-300]]}
}
const wanted=(flag('routes')??'walk').split(',')
const install=`(()=>{
 const r=zv.renderer,gl=r.getContext(),ext=gl.getExtension('EXT_disjoint_timer_query_webgl2'),info=r.info
 const S=window.__shadow={rows:[],on:false,open:false,pending:[],n:0}
 const poll=()=>{while(S.pending.length&&gl.getQueryParameter(S.pending[0].q,gl.QUERY_RESULT_AVAILABLE)){const p=S.pending.shift();if(!gl.getParameter(ext.GPU_DISJOINT_EXT))p.row[p.key]=(p.row[p.key]||0)+gl.getQueryParameter(p.q,gl.QUERY_RESULT)/1e6;gl.deleteQuery(p.q)}}
 const timed=(key,row,f)=>{
  let q=null
  if(ext&&!S.open&&S.pending.length<16){q=gl.createQuery();gl.beginQuery(ext.TIME_ELAPSED_EXT,q);S.open=true}
  try{return f()}finally{if(q){gl.endQuery(ext.TIME_ELAPSED_EXT);S.open=false;S.pending.push({q,row,key})}}
 }
 const pass=r.shadowMap.render
 r.shadowMap.render=function(list,scene,camera){
  const row=S.row
  if(!S.on||!row||scene!==zv.scene)return pass.call(this,list,scene,camera)
  const c=info.render.calls,t=info.render.triangles,s=performance.now()
  const go=()=>pass.call(this,list,scene,camera)
  if(row.kind==='shadow')timed('gpu',row,go);else go()
  row.cpu+=performance.now()-s;row.calls+=info.render.calls-c;row.tris+=info.render.triangles-t
 }
 // Builds before the moving layer drew the player and the crowd into maps of
 // their own, outside of three's shadow pass. That is shadow work as well.
 const plain=r.render
 r.render=function(scene,camera){
  const row=S.row
  if(!S.on||!row||scene===zv.scene||scene.name!=='Igrač'&&scene!==zv.scene.userData.walkerCasters)return plain.call(this,scene,camera)
  const c=info.render.calls,t=info.render.triangles,s=performance.now()
  const go=()=>plain.call(this,scene,camera)
  if(row.kind==='shadow')timed('gpu',row,go);else go()
  row.cpu+=performance.now()-s;row.calls+=Math.max(0,info.render.calls-(info.autoReset?0:c));row.tris+=Math.max(0,info.render.triangles-(info.autoReset?0:t))
 }
 const raf=window.requestAnimationFrame
 let last=0
 S.frame=f=>raf.call(window,now=>{
  poll()
  if(!S.on)return f(now)
  f(now)
 })
 const view=r.render
 S.begin=()=>{S.row={kind:S.n++%2?'frame':'shadow',cpu:0,calls:0,tris:0,at:performance.now()};S.rows.push(S.row)}
 // Time the frame through the game's own loop: every callback that draws.
 window.requestAnimationFrame=f=>raf.call(window,now=>{
  poll()
  if(!S.on||f.__quiet)return f(now)
  S.begin();const row=S.row,s=performance.now()
  if(row.kind==='frame')timed('gpu',row,()=>f(now));else f(now)
  row.main=performance.now()-s
 })
})()`
const route=(key,r)=>`new Promise(done=>{
 const p=${JSON.stringify(r)},T=zv.test,S=window.__shadow;let i=0,x=p.points[0][0],z=p.points[0][1],before
 S.rows=[];S.on=true
 const step=now=>{
  const dt=before?Math.min(.05,(now-before)/1000):0;before=now
  let go=p.speed*dt
  while(go>0&&i<p.points.length-1){const [a,b]=p.points[i+1],d=Math.hypot(a-x,b-z);if(d<=go){x=a;z=b;go-=d;i++}else{x+=(a-x)/d*go;z+=(b-z)/d*go;go=0}}
  if(i>=p.points.length-1){S.on=false;return setTimeout(()=>done({rows:S.rows.map(r=>[r.kind,r.cpu,r.gpu,r.calls,r.tris,r.main,r.at])}),900)}
  const [a,b]=p.points[i+1],want=Math.atan2(a-x,z-b),cur=T.pose().yaw,turn=Math.atan2(Math.sin(want-cur),Math.cos(want-cur))
  T.place({x,z,yaw:cur+turn*Math.min(1,dt*2.6),pitch:p.pitch??0,...(p.air?{air:true,alt:p.alt}:{})})
  requestAnimationFrame(step)}
 step.__quiet=true
 requestAnimationFrame(step)})`
const q=(a,v)=>{if(!a.length)return null;const s=[...a].sort((x,y)=>x-y);return +s[Math.floor((s.length-1)*v)].toFixed(3)}
const mean=a=>a.length?+(a.reduce((x,y)=>x+y,0)/a.length).toFixed(3):null
const show=a=>({n:a.length,mean:mean(a),p50:q(a,.5),p95:q(a,.95),max:q(a,1)})
await visit({name:'cost-'+label.slice(0,14),url,timeout:1200},async page=>{
 await page.run(install)
 const result={label,url,when:new Date().toISOString(),routes:{}}
 for(const key of wanted){
  const r=routes[key]
  await page.run(`zv.moveTo(...${JSON.stringify(r.points[0])},0)`);await page.sleep(4000)
  // One silent lap fills the shader and geometry caches, the second is measured.
  if(!args.includes('--cold'))await page.run(route(key,r))
  await page.run(`zv.moveTo(...${JSON.stringify(r.points[0])},0)`);await page.sleep(2500)
  const {rows}=await page.run(route(key,r))
  const list=rows.slice(4).map(([kind,cpu,gpu,calls,tris,main,at])=>({kind,cpu,gpu,calls,tris,main,at}))
  // A quiet frame draws no more than the few moving things. Everything above is a redraw of cached casters.
  const floor=q(list.map(v=>v.calls),.25)+24
  const busy=list.filter(v=>v.calls>floor),calm=list.filter(v=>v.calls<=floor)
  const part=a=>({frames:a.length,cpu:show(a.map(v=>v.cpu)),gpu:show(a.filter(v=>v.kind==='shadow'&&v.gpu>=0).map(v=>v.gpu)),calls:show(a.map(v=>v.calls)),tris:show(a.map(v=>v.tris))})
  result.routes[key]={floor,all:part(list),redraw:part(busy),quiet:part(calm),frameGPU:show(list.filter(v=>v.kind==='frame'&&v.gpu>=0).map(v=>v.gpu)),main:show(list.map(v=>v.main))}
  console.log(key,JSON.stringify(result.routes[key],null,1))
 }
 result.stats=await page.run(`(()=>{const s=zv.scene.userData.shadowStats;return s?JSON.parse(JSON.stringify(s)):null})()`)
 mkdirSync('.venv/perf',{recursive:true});writeFileSync('.venv/perf/shadow-'+label+'.json',JSON.stringify(result,null,1))
 if(flag('tour'))await tour(page,'shadow-tour',flag('tour'))
})
process.exit(process.exitCode||0)
