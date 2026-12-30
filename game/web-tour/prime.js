// Prime exactly the WebGL programs used by this flight while the CPU is
// building the world. A speculative link is usable only for a matching
// vertex/fragment pair, attribute-zero binding and WebGL context.
function primeFlight(gl,url){
 if(!gl||!url||!gl.getExtension('KHR_parallel_shader_compile'))return
 const parallel=gl.getExtension('KHR_parallel_shader_compile')
 const stats=gl.flightLinks={hits:0,requests:0,layouts:0}
 const pending=new Map()
 // Three uses the name for diagnostics only. Ignore it for lookup only
 // when neither stage actually reads the macro. Preserve the original GLSL.
 function comparable(s){
  const i=s.indexOf('#define SHADER_NAME ')
  if(i<0||s.indexOf('SHADER_NAME')!==i+8||s.indexOf('SHADER_NAME',i+19)!==-1)return s
  return s.slice(0,i)+s.slice(s.indexOf('\n',i))
 }
 const id=(v,f,a)=>comparable(v).length+':'+comparable(f).length+':'+(a??'')
 const match=(p,v,f,a)=>p.a===a&&p.same(v,f)
 let lost=false
 gl.canvas.addEventListener('webglcontextlost',()=>{
  lost=true;pending.clear();delete gl.takeFlightProgram
 },{once:true})
 gl.takeFlightProgram=(v,f,a)=>{
  const k=id(v,f,a),queue=pending.get(k)
  stats.requests++
  const i=queue?.findIndex(p=>match(p,v,f,a))??-1
  if(i<0)return
  stats.hits++;const p=queue.splice(i,1)[0]
  p.claimed=true
  if(!queue.length)pending.delete(k)
  return p
 }
 async function prepare(){
  const r=await fetch(url,{priority:'high'})
  if(!r.ok||lost)return
  const [lines,entries]=await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json()
  stats.active=entries.length>0
  const source=list=>list.map(i=>lines[i]).join('\n')
  const compile=(type,s)=>{
   const shader=gl.createShader(type)
   gl.shaderSource(shader,s)
   gl.compileShader(shader)
   return shader
  }
  // Introspect finished links while idle. Three otherwise discovers every
  // uniform and attribute synchronously in the first draw at each stop.
  const jobs=[]
  let scheduled=false,finished=false
  function reflect(deadline){
   scheduled=false
   if(lost||finished||gl.isContextLost())return
   const until=performance.now()+1.8
   while(jobs.length&&performance.now()<until&&(deadline.didTimeout||deadline.timeRemaining()>1)){
    const p=jobs[0]
    if(p.claimed){jobs.shift();continue}
    if(!gl.getProgramParameter(p.program,parallel.COMPLETION_STATUS_KHR))break
    jobs.shift()
    if(!gl.getProgramParameter(p.program,gl.LINK_STATUS)){
     const queue=pending.get(p.k)
     if(queue)queue.splice(queue.indexOf(p),1)
     gl.deleteProgram(p.program);gl.deleteShader(p.vs);gl.deleteShader(p.fs)
     continue
    }
    T.prepareFlightLayout(gl,p)
    stats.layouts++
   }
   if(jobs.length)requestAnimationFrame(schedule)
  }
  function schedule(){
   if(scheduled||!window.requestIdleCallback)return
   scheduled=true
   requestIdleCallback(reflect,{timeout:35})
  }
  function compareStages(vert,frag){
   return (v,f)=>comparable(source(vert))===comparable(v)&&comparable(source(frag))===comparable(f)
  }
  let next=0
  function pump(){
   if(lost||gl.isContextLost())return
   const until=performance.now()+2
   const stop=next+(next<94?9:5)
   do{
    const [vert,frag,attr]=entries[next++]
    const a=attr??undefined
    const v=source(vert),f=source(frag),k=id(v,f,a)

    const vs=compile(gl.VERTEX_SHADER,v),fs=compile(gl.FRAGMENT_SHADER,f)
    const program=gl.createProgram()
    gl.attachShader(program,vs);gl.attachShader(program,fs)
    if(a!==undefined)gl.bindAttribLocation(program,0,a)
    gl.linkProgram(program)
    if(!pending.has(k))pending.set(k,[])
    // Avoid keeping a second complete copy of the expanded shader
    // strings in the speculative link queue after compilation.
    const job={k,a,vs,fs,program,same:compareStages(vert,frag)}
    pending.get(k).push(job)
    if(window.requestIdleCallback){jobs.push(job);schedule()}
   }while(next<stop&&next<entries.length&&performance.now()<until)
   if(next<entries.length)setTimeout(pump,next<110?15:38)
   else setTimeout(()=>{
    if(lost)return
    finished=true;jobs.length=0
    for(const queue of pending.values())for(const p of queue){
     gl.deleteProgram(p.program);gl.deleteShader(p.vs);gl.deleteShader(p.fs)
    }
    pending.clear();delete gl.takeFlightProgram
   },120000)
  }
  if(entries.length)pump()
 }
 prepare().catch(()=>{ /* Standard Three.js compilation remains available. */ })
}
