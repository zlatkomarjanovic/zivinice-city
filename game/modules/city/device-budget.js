// Safari can mask both the GPU model and memory. Touch iPads use the phone policy.
function macDesktop(nav){
 return !(nav.maxTouchPoints>1)&&(/^Mac/.test(nav.platform||'')||/Macintosh/.test(nav.userAgent||''))
}
// How many threads read the tiles. Each of them keeps 20 to 60 MB, and on a computer with four
// cores the page, the browser and the graphics process need three of them for themselves.
export function readers(nav=globalThis.navigator||{}){
 const cores=nav.hardwareConcurrency||6,ram=nav.deviceMemory||8
 return ram<=2||cores<=2?1:Math.min(ram<=4||macDesktop(nav)&&!nav.deviceMemory?2:4,Math.max(1,cores-2>>1))
}
// Files at the same time. On a slow line many at once only make every single one late.
export function lines(nav=globalThis.navigator||{}){
 const cores=nav.hardwareConcurrency||6,line=nav.connection,slow=line?.saveData||/2g/.test(line?.effectiveType||'')?2:line?.effectiveType==='3g'?3:6
 return Math.min(slow,Math.max(2,cores>>1))
}
// No persistent identifiers. An explicit graphics or distance selection wins.
export function hardware(gl,nav,mode,weak,compact,phone,settings){
 let name=''
 try{const ext=gl.getExtension('WEBGL_debug_renderer_info');name=String(gl.getParameter(ext?ext.UNMASKED_RENDERER_WEBGL:gl.RENDERER))}catch{}
 const cores=nav.hardwareConcurrency||6,ram=nav.deviceMemory||8
 const mac=macDesktop(nav)
 const strong=mode==='full'||!mode&&!weak&&!mac&&/RTX [345]\d{3}|RX [6789]\d{3}/i.test(name)
 const soft=/swiftshader|llvmpipe|software|basic render/i.test(name)
 const integrated=/Intel.*(HD|Iris)|Vega [368]\b/i.test(name)
 const fallback=mac&&(!gl.getExtension?.('EXT_texture_compression_bptc')||!gl.getExtension?.('EXT_texture_compression_rgtc'))
 // Missing texture codecs constrain uploads, not the geometry of nearby buildings.
 const constrained=weak||phone||ram<=4||cores<=4||integrated||soft
 const light=!compact&&(mode==='light'||!mode&&settings.auto&&constrained)
 const limitedTextures=light||fallback&&mode!=='full'
 const localDetail=mac&&!mode&&!compact&&!constrained&&settings.auto&&settings.preset!=='svoje'&&
  (settings.distance==='standard'||settings.distance==='high')
 const profile=localDetail?'desktop':settings.distance!=='high'||!settings.auto||settings.preset==='svoje'?settings.distance:
  strong?'high':phone||soft?'phone':light?'low':mac||cores<8?'standard':'high'
 return {mac,strong,light,limitedTextures,soft,profile,lanes:lines(nav),pixels:strong?8294400:light?1000000:limitedTextures?2073600:compact?1500000:3100000}
}
// Coalesce new positions without starving the last districts at high speed.
// A scene cut is different: make everything consistent before its first draw.
export function districtWork(tasks,clock=()=>performance.now()){
 let left=0,next=0
 function request(immediate=false){
  left=tasks.length
  if(immediate){left=next=0;for(const tick of tasks)tick()}
 }
 function frame(ms=1.2){
  if(!left)return 0
  const until=clock()+ms,limit=Math.max(1,Math.ceil(left/3))
  let n=0
  do{
   tasks[next]();next=(next+1)%tasks.length;left--;n++
  }while(left&&n<limit&&clock()<until)
  return n
 }
 return {request,frame}
}
export function streamedPhone(nav,mode,source,settings){
 return !!source&&!mode&&settings.auto&&(nav.deviceMemory||0)>=6&&(nav.hardwareConcurrency||0)>=6
}
export function frameClock(){
 let due=0,prior=0
 return (now,limit)=>{
  if(!limit){prior=due=0;return true}
  const interval=1000/limit
  if(limit!==prior||now-due>interval*2)due=now
  prior=limit
  if(now+.4<due)return false
  due+=interval
  return true
 }
}
