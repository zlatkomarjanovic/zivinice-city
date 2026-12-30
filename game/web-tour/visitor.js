const narrowMap=matchMedia('(max-width:960px)')
// Let a press and its resulting dialog reach the screen before starting
// another district. Downloads and worker jobs keep running in the meantime.
const tourDialog=$('dialog')
window.tourMenuActive=()=>tourDialog.open||!!window.tourPaint
function paintControls(){
 if(window.tourPaint)return
 window.tourPaint=new Promise(done=>{
  let pending=true
  const finish=()=>{if(pending){pending=false;window.tourPaint=null;done()}}
  const fallback=setTimeout(finish,120)
  requestAnimationFrame(()=>{clearTimeout(fallback);setTimeout(finish,0)})
 })
}
for(const element of [$('header'),tourDialog]){
 for(const type of ['pointerdown','click','keydown'])element.addEventListener(type,paintControls,true)
}
function placeMap(){
 const map=$('#routeMap')
 if(narrowMap.matches)$('header nav').prepend(map)
 else $('#stage').append(map)
}
placeMap()
narrowMap.addEventListener('change',()=>{placeMap();drawRoute()})
$('#routeMap').onclick=showMap
function markVisit(i){
 const name=stops[i][0]
 const button=$('#routeMap')
 button.setAttribute('aria-label','Karta obilaska, '+name)
 $('#walk').setAttribute('aria-label','Prošetaj ovdje, '+name)
 $('#walk').title=name
 document.body.classList.toggle('returning',i===18)
 drawRoute()
}
// The small map is not on narrow screens, and one drawing per place is enough.
let drawnStop
function drawRoute(){
 const i=Math.max(0,index)
 if(!ready||narrowMap.matches||drawnStop===i||!api().drawTourMap)return
 drawnStop=i
 api().drawTourMap($('#routeMap canvas'),i)
}
function visitCurrent(){
 // Use the actual view. The scroll target can be several blocks ahead.
 const id=Math.max(0,index)
 const at=api().visitorStart?.(id)??[-409,-432,-.11,.4]
 if(!at.every(Number.isFinite))return
 history.replaceState(history.state,'','#stop-'+id)
 location.assign('/igra?at='+at.map(a=>+a.toFixed(4)).join(',')+'&tour='+id)
}

// The title belongs to the first picture. It does not wait for the city.
function openTitle(){
 if(titled||ready||exploring||index>0||location.hash)return
 const [,title,desc,region]=stops[0]
 $('#region').textContent=region;$('h1').textContent=title;$('#description').textContent=desc
 titled=true
 heading.style.opacity=shownText=1
}
openTitle()
// Progress is useful on the opening view as well as on a direct link.
const count=window.phase
let share=0
window.phase=(stage,fraction)=>{
 count(stage,fraction)
 if(ready||exploring||interrupted)return
 if(fraction)share=fraction
 waitingText()
}
function waitingText(){
 if(ready||exploring||interrupted||loader.querySelector('button'))return
 const text=!share?'Učitavanje grada…':share<1?'Učitavanje grada · '+Math.floor(share*100)+'%':'Priprema grada…'
 if(loader.textContent!==text)loader.textContent=text
}
waitingText()
// The walk is fetched as soon as the hand is on its way to the button.
let walkFetched=false
async function fetchWalk(){
 if(walkFetched||navigator.connection?.saveData)return
 walkFetched=true
 try{
  const page=new DOMParser().parseFromString(await(await fetch('/igra')).text(),'text/html')
  for(const from of page.querySelectorAll('link[rel=preload][href],link[rel=modulepreload][href],link[rel=stylesheet][href],script[src]')){
   const link=document.createElement('link')
   link.rel='prefetch'
   link.href=new URL(from.getAttribute('href')||from.getAttribute('src'),location.origin+'/igra').href
   if(from.as)link.as=from.as
   if(from.hasAttribute('crossorigin'))link.crossOrigin='anonymous'
   document.head.append(link)
  }
 }catch{walkFetched=false}
}
for(const e of ['pointerenter','pointerdown','focus','touchstart'])walk.addEventListener(e,fetchWalk,{passive:true})
// Two towns do not fit on a small card: give this one back when the visitor leaves.
addEventListener('pagehide',()=>{
 clearTimeout(reconnect)
 interrupted=true
 try{for(const c of [api().document.querySelector('#world'),$('#intro')])c?.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext()}catch{}
})
addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
