// Links the shader programs of the flight ahead of time, in the order in which the route
// needs them. Only a few run at once: the driver works through one queue, and a program that
// is needed now must not stand behind three hundred others.
//   file (gzip JSON): [lines, entries, first]   entry: [vertex lines, fragment lines, attribute 0, hash]
//   The first ones belong to the opening view. The file is made by record-tour.mjs.
function primeFlight(gl,url,layout){
 const parallel=gl?.getExtension('KHR_parallel_shader_compile')
 if(!parallel||!url)return
 const stats=gl.flightLinks={hits:0,requests:0,layouts:0,misses:[]},waiting=new Map(),queue=[],running=[],linked=[]
 const cores=navigator.hardwareConcurrency||4
 let lost=false,lines,at=0,shown=false,first=0
 const plain=s=>{
  // The name is for messages only
  const i=s.indexOf('#define SHADER_NAME ')
  if(i<0||s.indexOf('SHADER_NAME')!==i+8||s.indexOf('SHADER_NAME',i+19)!==-1)return s
  return s.slice(0,i)+s.slice(s.indexOf('\n',i))
 }
 const hash=(...parts)=>{
  let a=0xdeadbeef,b=0x41c6ce57
  for(const s of parts){for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677)}a=Math.imul(a^7,2654435761)}
  a=Math.imul(a^a>>>16,2246822507)^Math.imul(b^b>>>13,3266489909);b=Math.imul(b^b>>>16,2246822507)^Math.imul(a^a>>>13,3266489909)
  return (4294967296*(2097151&b)+(a>>>0)).toString(36)
 }
 const text=list=>{let s='';for(let i=0;i<list.length;i++)s+=(i?'\n':'')+lines[list[i]];return s}
 const stage=(type,s)=>{const x=gl.createShader(type);gl.shaderSource(x,s);gl.compileShader(x);return x}
 function start(p){
  p.vs=stage(gl.VERTEX_SHADER,text(p.v));p.fs=stage(gl.FRAGMENT_SHADER,text(p.f));p.v=p.f=null
  p.program=gl.createProgram();gl.attachShader(p.program,p.vs);gl.attachShader(p.program,p.fs)
  if(p.a!=null)gl.bindAttribLocation(p.program,0,p.a)
  gl.linkProgram(p.program);running.push(p)
 }
 gl.canvas.addEventListener('webglcontextlost',()=>{lost=true;waiting.clear();queue.length=0;delete gl.takeFlightProgram},{once:true})
 gl.takeFlightProgram=(v,f,a)=>{
  stats.requests++
  const key=hash(plain(v),plain(f),a??'')
  window.zvRecord?.push([plain(v),plain(f),a??null,key,parent.routePosition||0,shown])
  if(!lines)return
  const p=waiting.get(key)
  if(!p){if(stats.misses.length<60)stats.misses.push((/#define SHADER_NAME (.*)/.exec(f)||[])[1]||'?');return}
  waiting.delete(p.key);stats.hits++;p.claimed=true
  if(!p.program)start(p)
  return p
 }
 // How many may run at once. Before the first picture everything the processor has,
 // afterwards the pictures come first.
 const room=()=>shown?Math.max(1,Math.min(4,cores/4|0)):Math.max(2,Math.min(12,cores-2))
 function pump(){
  if(lost||gl.isContextLost())return
  for(let i=running.length;i-->0;)if(gl.getProgramParameter(running[i].program,parallel.COMPLETION_STATUS_KHR)){const [p]=running.splice(i,1);if(!p.claimed)linked.push(p)}
  const until=performance.now()+(shown?1.5:4)
  while(at<queue.length&&running.length<room()&&performance.now()<until){if(at>=first&&!shown&&running.some(p=>p.opening))break;const p=queue[at++];if(!p.program)start(p)}
  if(linked.length)idle()
  if(at<queue.length||running.length)setTimeout(pump,shown?24:8)
 }
 // Read the uniforms of finished programs in quiet moments, three would do it in the frame that draws them.
 let asked=false
 function idle(){
  if(asked||!window.requestIdleCallback)return
  asked=true
  requestIdleCallback(d=>{
   asked=false
   const until=performance.now()+2
   while(linked.length&&!lost&&performance.now()<until&&(d.didTimeout||d.timeRemaining()>1)){
    const p=linked.shift();if(p.claimed)continue
    if(!gl.getProgramParameter(p.program,gl.LINK_STATUS)){waiting.delete(p.key);gl.deleteProgram(p.program);continue}
    layout(gl,p);stats.layouts++
   }
   if(linked.length&&!lost)idle()
  },{timeout:60})
 }
 stats.ready=fetch(url,{priority:'high'}).then(async r=>{
  if(!r.ok||lost)return
  const [l,entries,opening]=await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json()
  lines=l;first=opening;stats.active=entries.length>0
  for(const [v,f,a,key] of entries){const p={v,f,a,key,opening:queue.length<first};waiting.set(key,p);queue.push(p)}
  pump()
 }).catch(()=>{})
 parent.addEventListener('cityloaded',()=>{shown=true},{once:true})
}
