import {sunReceiver} from './sun-receiver.js'
// Links shader programs before anybody needs them.
//
// Direct3D compiles one of the town's shaders in 0.3 to 4 s. The card's process does
// that on all processor cores at once, but only for programs that were started, and
// three.js starts a program when its object is drawn. So the cores were idle for the
// 20 s in which the page builds the town, and then the page stood still for 17 s.
// The build carries the sources of all programs of the last run (program-list.mjs).
// They are linked here from the first second on. When three.js links the same text it
// is given the finished program.
//
//   const bank=programBank(renderer.getContext(),{cores})
//   bank.open(list,{mode})      list from programs.json, mode 1 full, 2 compact
//   bank.stats                  {listed,started,ready,given,missed,failed}
//   bank.list()                 what this visit asked for, in the form of programs.json
//   bank.pace('build'|'ask'|'entry'|'interactive'|'play')   how much may run at the same time, see below
//   bank.close()                drops what nobody asked for
//
// Compiling costs far more than anything else at the start, and it must not take the
// processor away from the page. With 40 programs in flight the town took 100 s to build
// instead of 35 s on a busy computer. So while the page builds, less than half of the
// cores link, and only what the first picture needs. When the page prepares its materials
// the bank starts nothing by itself. The rest of the town follows in play, two at a time.
// A list that does not fit the game any more (the shaders have changed since) is noticed
// by the first questions and dropped.
//
// How: the context gets its own versions of a few functions. Sources are kept and
// handed to the driver only at linkProgram, because only then it is known whether a
// finished program exists. A given program stands behind the object that three.js
// holds. Every finished program is given away once: its uniform values belong to one
// owner. Without a list everything works as before.
//
// The name of the material is a comment in the text. It depends on which object came
// first, so it is taken out: the same shader is the same text on every visit.
import {quickText} from './quick.js'
import {vertexPars,vertexMain,rejectHidden,periodPars,periodClip} from './surface-glsl.js'
// The city 7 catalogue predates the history slider. Recognize both complete
// older chunks and recover the current sources from the surface module.
// Any other revision is left alone and goes through the normal key check.
const oldPars=vertexPars.replace('uniform vec4 zsPeriod;\nuniform float zsDatum;\n','')
const previousMain=vertexMain.replace(rejectHidden,'')
const oldMain=previousMain.replace(/(  if\(zsLandMap\.w>0\.\)zsPlace\.w=[^\n]*\n)[\s\S]*?(?=  zsMean=vec4)/,'$1')
function currentFragment(f){
 if(!f.includes('#define zsRise zsPlace.w')||f.includes('bool zsSite('))return f
 return f.replace('#define zsRise zsPlace.w',s=>s+'\n'+periodPars).replace(' zsF=int(zsT2.x+.5);',s=>s+'\n '+periodClip)
}
function currentVertex(v){
 if(v.includes('uniform vec4 zsPeriod;'))return v.replace(previousMain,()=>vertexMain)
 if(!v.includes(oldPars))return v
 if(v.includes(vertexMain))return v.replace(oldPars,()=>vertexPars)
 if(!v.includes(oldMain))return v
 return v.replace(oldPars,()=>vertexPars).replace(oldMain,()=>vertexMain)
}
const DONE=0x91B1,UNIFORMS=0x8B86
const NAME=/^#define SHADER_NAME .*\n/m
export const plainText=t=>t.replace(NAME,'')
// 53 bits over the whole text (cyrb53). The list carries the same number.
export function textKey(...texts){
 let a=0xdeadbeef,b=0x41c6ce57,n=0
 for(const t of texts){
  n+=t.length
  for(let i=0;i<t.length;i++){const c=t.charCodeAt(i);a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677)}
  a=Math.imul(a^10,2654435761)
 }
 a=Math.imul(a^(a>>>16),2246822507)^Math.imul(b^(b>>>13),3266489909)
 b=Math.imul(b^(b>>>16),2246822507)^Math.imul(a^(a>>>13),3266489909)
 return n+'-'+(4294967296*(2097151&b)+(a>>>0)).toString(36)
}
export const bindKey=binds=>binds.map(([i,n])=>i+n).join()
export const programKey=(v,f,binds)=>textKey(v,f,bindKey(binds))
// The sources share almost all of their lines: one list of lines, programs are numbers.
// rows: [{v,f,b,...}] with whole texts.
export function packPrograms(rows){
 const p=packer();for(const r of rows)p.add(r)
 return p.done()
}
function packer(){
 const lines=new Map(),programs=[],row=t=>t.split('\n').map(l=>{let n=lines.get(l);if(n===undefined)lines.set(l,n=lines.size);return n})
 return {add({v,f,b,k,...rest}){programs.push({v:row(v),f:row(f),b,k:k||programKey(v,f,b),...rest})},done:()=>({version:2,lines:[...lines.keys()],programs})}
}
// Long work in play: a pause for the picture after every 4 ms.
const inSteps=async(list,f)=>{let t=performance.now();for(const e of list){f(e);if(performance.now()-t>4){await new Promise(ok=>setTimeout(ok,20));t=performance.now()}}}
export function programBank(gl,{fullTown=false,cores=globalThis.navigator?.hardwareConcurrency||4,clock=()=>performance.now(),later=f=>setTimeout(f,4)}={}){
 // Without this question the driver may not be asked whether it has finished.
 let parallel=!!gl.getExtension?.('KHR_parallel_shader_compile'),fence=null,marked=0,submitted=0
 const text=new WeakMap(),raw=new WeakSet(),made=new WeakMap(),real=new WeakMap(),entries=new Map(),waiting=[],linking=[],known=[],used=new Map()
 const stats={listed:0,started:0,ready:0,given:0,late:0,missed:0,dropped:0,failed:0,ms:0,doneAt:0}
 const mine=new Map()
 let timer=0,open=false,shut=false
 const old={};for(const k of ['shaderSource','compileShader','attachShader','bindAttribLocation','linkProgram','deleteShader','deleteProgram','useProgram','getProgramParameter','getProgramInfoLog','getShaderParameter','getShaderInfoLog','getShaderSource','getActiveUniform','getActiveAttrib','getUniformLocation','getAttribLocation','getUniformBlockIndex','uniformBlockBinding','validateProgram'])old[k]=gl[k].bind(gl)
 // Alone on 20 cores 206 programs took 22.9 s with 9 in flight, 12.0 s with 17 and 9.5 s
 // with 40. The town needs about as long as the first number to be built.
 const PACE={first:Math.max(2,cores-Math.min(6,cores>>1)),build:Math.min(12,Math.max(2,Math.round(cores*.5))),ask:0,interactive:0,entry:Math.max(4,Math.round(cores*.8)),play:2,again:Math.min(40,Math.max(4,cores*2))}
 // 'first': the early view of the town (first-view.js) waits for its own programs and for nothing
 // else. The card compiles only these, all others wait in `rest` until the first picture is there.
 let phase='build',ahead=PACE.build
 const far=[],rest=[],depth=new Set()
 function begin(e){
  e.state='linking';stats.started++
  const p=e.program=gl.createProgram(),shaders=[[0x8B31,e.v],[0x8B30,e.f]].map(([type,list])=>{const s=gl.createShader(type);old.shaderSource(s,list);old.compileShader(s);old.attachShader(p,s);return s})
  for(const [i,n] of e.b)old.bindAttribLocation(p,i,n)
  old.linkProgram(p)
  // An attached shader lives as long as its program.
  for(const s of shaders)old.deleteShader(s)
  linking.push(e)
 }
 function step(){
  timer=0;if(shut||gl.isContextLost?.())return
  const t=clock()
  // On drivers without KHR do not query the unsupported completion enum.
  // Submit programs in batches, then poll a single WebGL2 fence without
  // blocking. Only the marked prefix has crossed this fence.
  let count=linking.length
  if(!parallel&&count){
   if(!fence){
    fence=gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE,0)
    marked=count;submitted=t
    if(fence)gl.flush()
   }
   if(fence&&t-submitted<1800&&gl.clientWaitSync(fence,0,0)===gl.TIMEOUT_EXPIRED){timer=later(step);return}
   if(fence)gl.deleteSync(fence)
   fence=null;count=marked
  }
  for(let k=count;k--;){
   const e=linking[k]
   if(e.gone){depth.delete(e);linking.splice(k,1);continue}
   if(parallel&&old.getProgramParameter(e.program,DONE)===false)continue
   linking.splice(k,1);if(e.state==='linking')e.state='ready';stats.ready++
   if(e.depth){
    // Shadow casters outside the camera bypass the visible material gate.
    if(parallel)old.getProgramParameter(e.program,UNIFORMS)
    depth.delete(e)
   }else if(parallel)known.push(e)
  }
  while(waiting.length&&linking.length<(waiting[0].depth?Math.max(2,ahead):ahead)&&clock()-t<6){const e=waiting.shift();if(e.state==='waiting')begin(e)}
  // The first question about the uniforms goes to the card's process and back. Asked here
  // for all of them, one after the other, it costs nothing when the scene is drawn.
  if(ahead&&!waiting.length&&!linking.length)while(known.length&&clock()-t<6){const e=known.pop();if(!e.gone)old.getProgramParameter(e.program,UNIFORMS)}
  stats.ms+=clock()-t
  if(linking.length||waiting[0]?.depth||ahead&&(waiting.length||known.length))timer=later(step);else if(!waiting.length)stats.doneAt=Math.round(clock())
 }
 const wake=()=>{if(!timer&&open&&!shut)timer=later(step)}
 // Hands the kept sources to the driver.
 function push(s){if(raw.has(s))return;const t=text.get(s);if(t===undefined)return;raw.add(s);old.shaderSource(s,t);old.compileShader(s)}
 const row=p=>{let r=made.get(p);if(!r)made.set(p,r={s:[],b:[]});return r}
 gl.shaderSource=(s,t)=>{t=plainText(t);if(raw.has(s))old.shaderSource(s,t);text.set(s,t)}
 gl.compileShader=s=>{if(raw.has(s))old.compileShader(s)}
 gl.attachShader=(p,s)=>{row(p).s.push(s);old.attachShader(p,s)}
 gl.bindAttribLocation=(p,i,n)=>{row(p).b.push([i,n]);old.bindAttribLocation(p,i,n)}
 gl.deleteShader=s=>old.deleteShader(s)
 for(const k of ['getShaderParameter','getShaderInfoLog'])gl[k]=(s,...a)=>{push(s);return old[k](s,...a)}
 gl.getShaderSource=s=>text.get(s)??old.getShaderSource(s)
 gl.linkProgram=p=>{
  const r=row(p)
  if(open&&r.s.length===2&&!r.s.some(s=>raw.has(s))){
   const v=text.get(r.s[0])||'',f=text.get(r.s[1])||'',key=programKey(v,f,r.b),list=entries.get(key)
   const u=used.get(key);if(u)u.n++;else used.set(key,{v,f,b:r.b.slice(),n:1,w:phase==='play'||phase==='interactive'?1:0,...(phase==='first'?{s:1}:{})})
   const e=list&&(list.find(e=>e.state==='ready')||list.find(e=>e.state==='linking')||list.find(e=>e.state==='waiting'))
   if(e){
    if(e.state!=='ready')stats.late++
    if(e.state==='waiting'){begin(e);wake()}
    // The old state of linking stays visible through the program itself.
    e.state='given';real.set(p,e.program);stats.given++;return
   }
   stats.missed++
   // An old list: three of four programs have another text by now. Nothing more of it.
   if(!stats.dropped&&stats.missed>=24&&stats.given*3<stats.missed){stats.dropped=waiting.length+far.length||1;waiting.length=far.length=rest.length=0;for(const e of depth)if(e.state==='waiting')waiting.push(e)}
  }
  r.s.forEach(push);old.linkProgram(p)
 }
 const of=p=>p?real.get(p)||p:p
 for(const k of ['useProgram','getProgramParameter','getProgramInfoLog','getActiveUniform','getActiveAttrib','getUniformLocation','getAttribLocation','getUniformBlockIndex','uniformBlockBinding','validateProgram']){
  const f=old[k];gl[k]=(p,a,b)=>a===undefined?f(of(p)):b===undefined?f(of(p),a):f(of(p),a,b)
 }
 gl.deleteProgram=p=>{const q=real.get(p);if(q){real.delete(p);for(const l of [linking,known])for(const e of l)if(e.program===q)e.gone=true;old.deleteProgram(q)}old.deleteProgram(p)}
 function add(list,mode,daylight=false,exact=false){
  const unpack=source=>source.map?source.map(i=>list.lines[i]).join('\n'):source
  for(const e of list.programs){
   if(mode&&e.m&&!(e.m&mode))continue
   let key=e.k,first=e.s,v,f
   const original=unpack(e.f)
   f=exact?original:sunReceiver(original)
   if(!exact&&(first||mode||f!==original)){
    f=currentFragment(f)
    if(/^#define ZV_TILE\b/m.test(f)){
     // The original opaque preview was recorded with an empty if at the
     // end of zvDirectional. Repair it before classifying the shader or
     // it looks like a full program and gets queued behind the first view.
     if(f.includes('void zvDirectional(')&&!/^#define ZS_POM\b/m.test(f)&&!f.includes('light.color*=zvVisibility;'))f=quickText(f)
     // Older records include the evening preview and the full tiles requested
     // during streaming. Warm the visitor's daytime variant first. The bank
     // only hands it out if Three asks for exactly this program and bindings.
     if(fullTown&&f.includes('void zvDirectional(')&&!/^#define ZS_POM\b/m.test(f)&&!f.includes('light.color*=zvVisibility;'))continue
     v=currentVertex(unpack(e.v))
     if(daylight&&first){
      if(quickText(f,{night:true,snow:false})!==f)first=0
      else f=quickText(f,{night:false,snow:false})
     }
     key=programKey(v,f,e.b)
    }else if(f!==original){v=unpack(e.v);key=programKey(v,f,e.b)}
   }
   // The same text can be asked for more than once, each time for another owner.
   if(!entries.has(key))entries.set(key,[])
   const owners=entries.get(key)
   for(let n=owners.length;n<(e.n||1);n++){
    v??=unpack(e.v);f??=unpack(e.f)
    const row={v,f,b:e.b,a:e.a||0,w:e.w,s:first,k:key,state:'waiting',program:null}
    owners.push(row)
    if(f.includes('packDepthToRG( fragCoordZ )')&&v.includes('vHighPrecisionZW = gl_Position.zw;')){
     row.depth=true;row.s=1;row.w=0;depth.add(row);waiting.unshift(row)
     continue
    }
    ;(phase==='first'&&!first?rest:e.w&&phase!=='again'&&phase!=='play'&&phase!=='entry'?far:waiting).push(row)
   }
  }
  stats.listed=waiting.length+far.length+rest.length
 }
 let kept=[]
 function rowsNow(){
  const rows=[...used.entries()].map(([k,u])=>({...u,k,a:0}))
  for(const [k,a] of mine)if(!used.has(k)&&a<3){const e=entries.get(k);if(e?.length)rows.push({v:e[0].v,f:e[0].f,b:e[0].b,k,n:e.length,a:a+1,w:1})}
  return rows
 }
 const bank={stats,
  // Several lists may follow each other: what this browser asked for the last time first.
  open(list,{mode:m=0,own=false,daylight=false,exact=false}={}){
   open=true;if(!list?.programs?.length)return
   const source=[list,m,daylight&&!own,exact]
   kept.push(source);add(...source)
   if(own)for(const e of list.programs)mine.set(e.k,e.a||0)
   wake()
  },
  pace(name){
   if(name==='build'&&phase!=='first')return
   if(phase==='first'&&name!=='first')for(const e of rest.splice(0))(name==='build'&&e.w?far:waiting).push(e)
   if(name==='first')for(let k=waiting.length;k--;)if(!waiting[k].s)rest.unshift(...waiting.splice(k,1))
   phase=name;ahead=PACE[name];if(name==='play'||name==='entry')waiting.push(...far.splice(0));wake()},
  // Chrome keeps only the last few megabytes of programs. The ones of the first picture are linked
  // once more when everything else is done, so the next visit finds just these.
  async again(){
   if(!parallel)return
   for(const u of [...used.values()].filter(u=>u.s)){
    if(shut||gl.isContextLost?.())return
    const e={v:u.v,f:u.f,b:u.b,state:''};begin(e);stats.started--;linking.pop()
    while(!shut&&old.getProgramParameter(e.program,DONE)===false)await new Promise(ok=>setTimeout(ok,50))
    old.deleteProgram(e.program);await new Promise(ok=>setTimeout(ok,200))
   }
  },
  // Programs that are being linked right now, and those that still wait for their turn.
  busy:()=>linking.length,
  shadowPending:()=>depth.size,
  left:()=>waiting.length+far.length+rest.length,
  // The programs of this visit, and those of the last three that were not needed today.
  list(){return packPrograms(rowsNow())},
  // The same without holding up the picture (at once it took 219 ms in play).
  async listSlowly(){const p=packer();await inSteps(rowsNow(),r=>p.add(r));return p.done()},
  // True when the next visit would profit from remembering this one.
  news:()=>stats.missed>0||[...used.keys()].some(k=>!mine.has(k)),
  asked:()=>used.size,
  close(){if(fence)gl.deleteSync(fence);fence=null;shut=true;open=false;depth.clear();waiting.length=far.length=rest.length=linking.length=known.length=0;for(const l of entries.values())for(const e of l)if(e.program&&e.state!=='given')old.deleteProgram(e.program);entries.clear()},
  // Share of the asked programs that were in the list.
  hits:()=>stats.given+stats.missed?stats.given/(stats.given+stats.missed):1
 }
 // A new context knows none of the old programs. three.js makes its own again, and the
 // list helps a second time.
 gl.canvas?.addEventListener?.('webglcontextrestored',()=>{fence=null;parallel=!!gl.getExtension?.('KHR_parallel_shader_compile');entries.clear();depth.clear();waiting.length=far.length=rest.length=linking.length=known.length=0;clearTimeout(timer);timer=0;phase='again';ahead=PACE.again;if(kept.length&&!shut&&!stats.dropped){gl.getExtension?.('KHR_parallel_shader_compile');for(const k of kept)add(...k);wake()}})
 return bank
}

// A visit remembers its own programs. The next one links exactly these, also when the
// list of the build is older than the modules or the driver of this computer asks for
// other sources. Everything here may fail (private window, full disk) without effect.
const BASE='zv-programs'
const store=()=>new Promise((ok,no)=>{const r=indexedDB.open(BASE,1);r.onupgradeneeded=()=>r.result.createObjectStore('lists');r.onsuccess=()=>ok(r.result);r.onerror=r.onblocked=()=>no(r.error||Error('blocked'))})
const deal=async(kind,f)=>{const db=await store();try{return await new Promise((ok,no)=>{const t=db.transaction('lists',kind),r=f(t.objectStore('lists'));t.oncomplete=()=>ok(r.result);t.onerror=t.onabort=()=>no(t.error)})}finally{db.close()}}
const through=async(data,Stream)=>new Response(new Blob([data]).stream().pipeThrough(new Stream('gzip'))).arrayBuffer()
export async function recall(name){
 try{
  const row=await Promise.race([deal('readonly',s=>s.get(name)),new Promise(ok=>setTimeout(ok,1500,null))])
  return row?JSON.parse(new TextDecoder().decode(await through(row,DecompressionStream))):null
 }catch{return null}
}
// The same text as JSON.stringify(list), in steps.
async function written({programs,...head}){
 const out=[];await inSteps(programs,p=>out.push(JSON.stringify(p)))
 return JSON.stringify(head).slice(0,-1)+',"programs":['+out.join()+']}'
}
export async function remember(name,list){
 try{const data=await through(await written(list),CompressionStream);await deal('readwrite',s=>s.put(data,name));return data.byteLength}catch{return 0}
}
