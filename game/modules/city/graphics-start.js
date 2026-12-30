// Opens the graphics card for the town, or says in plain words why the browser refuses.
// A browser that has just lost its graphics process gives nothing for a moment, so it is asked
// a few times. three.js then takes the context that already stands on the canvas.
const LOST='zv-graphics-lost',WEEK=6048e5
const store=()=>{try{return localStorage}catch{return null}}
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))
export async function openGraphics(canvas){
 let why='';const hear=e=>{why=e.statusMessage||why}
 canvas.addEventListener('webglcontextcreationerror',hear)
 try{
  for(const pause of [0,400,1500,3000]){
   if(pause)await wait(pause)
   for(const powerPreference of ['high-performance','default','low-power']){
    const gl=canvas.getContext('webgl2',{alpha:true,depth:true,stencil:false,antialias:false,premultipliedAlpha:true,preserveDrawingBuffer:false,powerPreference,failIfMajorPerformanceCaveat:false})
    if(gl&&!gl.isContextLost())return gl
   }
  }
 }finally{canvas.removeEventListener('webglcontextcreationerror',hear)}
 const error=Error(advice(navigator.userAgent));error.graphics=true;console.error('[graphics] refused:',why||'no reason given');throw error
}
// What the visitor can do. The browser decides about the card, a page cannot switch it on.
export function advice(agent){
 const mac=/Macintosh|Mac OS X/.test(agent),phone=/iPhone|iPad|Android/.test(agent),restart=phone?'Zatvori browser potpuno i otvori ga ponovo.':mac?'Zatvori browser potpuno (Cmd+Q) i otvori ga ponovo.':'Zatvori sve prozore browsera i otvori ga ponovo.'
 const more=/Firefox\//.test(agent)?'Ako ne pomogne: Settings, General, Performance, uključi hardware acceleration.':/Edg\/|OPR\/|Chrome\//.test(agent)?'Ako ne pomogne: Settings, System, uključi graphics acceleration, pa Relaunch.':/Safari\//.test(agent)?'Ako ne pomogne, ažuriraj macOS i Safari ili otvori igru u Chromeu.':'Ako ne pomogne, otvori igru u novom Chromeu.'
 return 'Browser ne daje igri pristup grafičkoj kartici. '+restart+' '+more
}
// A computer that lost the picture lately, draws without a card or is an older Mac with Intel
// graphics gets the lighter town. ?gpu=full still asks for everything.
export function weakGraphics(gl){
 try{if(Date.now()-Number(store()?.getItem(LOST)||0)<WEEK)return true}catch{}
 const info=gl.getExtension('WEBGL_debug_renderer_info'),name=String(info?gl.getParameter(info.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER))
 return /SwiftShader|llvmpipe|Software|Basic Render/i.test(name)||/Macintosh/.test(navigator.userAgent)&&/Intel/i.test(name)
}
export function noteLoss(){try{store()?.setItem(LOST,String(Date.now()))}catch{}}
