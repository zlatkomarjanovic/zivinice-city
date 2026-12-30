import {buildSpans} from './history-buildings.js'
import {createTimelineSound} from './timeline-sound.js'
export const clockIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4v5h5M3.5 9a9 9 0 1 1 .5 7M12 7v5l3.5 2"/></svg>'
const css=`
:host{position:fixed;inset:0;z-index:26;pointer-events:none;color:#fff;font:400 15px/1.4 Geist,-apple-system,BlinkMacSystemFont,"Segoe UI Variable Text","Segoe UI",system-ui,sans-serif;font-variant-numeric:tabular-nums;letter-spacing:normal}
*{box-sizing:border-box}
[hidden]{display:none!important}
button,a,input{font:inherit;color:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}
button{display:grid;place-items:center;padding:0;border:0;background:transparent;touch-action:manipulation}
svg{display:block;width:21px;height:21px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
:focus-visible{outline:2px solid white;outline-offset:2px}
#memory,section{position:absolute;pointer-events:auto}
#memory{top:0;left:0;display:flex;align-items:center;gap:8px;height:35px;max-width:calc(100vw - 20px);padding:2px 3px 2px 13px;border:1px solid var(--rim);border-radius:99px;background:var(--surface);color:white;font:600 13px/1.15 system-ui;white-space:nowrap}
#memory strong{overflow:hidden;text-overflow:ellipsis;font-weight:inherit}
#memory span{position:relative;display:grid;place-items:center;flex:none;width:28px;height:28px;color:var(--blue);border-radius:50%;background:white}
#memory:is(:hover,:focus-visible,.aimed) span{background:var(--blue);color:white}
#memory small{font-size:9px}#memory svg{width:18px;height:18px}
#memory.aimed span:after{content:"";position:absolute;top:19px;left:19px;width:14px;height:18px;background:#fff;clip-path:polygon(0 0,100% 61%,55% 63%,28% 100%)}
article:not([hidden])::before{content:"";position:fixed;inset:0;z-index:-1;pointer-events:none;background:linear-gradient(to top,#000a 0%,#0008 15%,#0000 44%)}
article{position:absolute;left:clamp(22px,4vw,74px);bottom:clamp(118px,15vh,164px);width:min(425px,calc(100vw - 48px));color:white;}
article header{display:flex;align-items:baseline;gap:14px;min-height:24px;font-weight:600;font-size:12px;line-height:1.3}
small{font:inherit;font-size:11px;letter-spacing:.105em;text-transform:uppercase;text-wrap:balance}
small:empty,p:empty{display:none}
a{display:inline-flex;align-items:center;gap:3px;pointer-events:auto;text-decoration:underline;text-underline-offset:3px;text-decoration-color:#ffffff87;padding:5px 0;color:white;white-space:nowrap}
a svg{width:12px;height:12px;}
h2{font:540 clamp(34px,3.7vw,60px)/1.07 "Playfair Display",Georgia,serif;letter-spacing:-.04em;text-wrap:balance;margin:6px 0 0}
p{margin:12px 0 0;max-width:40ch;line-height:1.48;font-size:clamp(15px,1.12vw,18px);font-weight:500;text-wrap:pretty}
section{display:flex;align-items:center;gap:14px;left:50%;transform:translateX(-50%);bottom:max(28px,env(safe-area-inset-bottom));width:min(492px,calc(100vw - 32px));height:62px;padding:0 10px 0 22px;color:white;border-radius:28px}
output{font-size:22px;font-weight:520;letter-spacing:-.04em;line-height:1;min-width:57px}
output.phase{font-size:15px;letter-spacing:0}
#exit{width:40px;height:40px;flex:none}
#exit:hover{opacity:.76}
section{background:var(--chrome);border:1px solid var(--rim);backdrop-filter:var(--lens);border-radius:32px}
output,small,#today{color:white}#today{font-weight:600}
input:focus-visible{outline:none;--knob:radial-gradient(circle,#162f38 0 25%,white 30% 52%,#0b2933 54% 60%,white 63% 68%,transparent 70%)}
footer{position:relative;flex:1;min-width:0;display:flex;align-items:end;justify-content:space-between;height:42px;font-size:11px;font-weight:620;letter-spacing:.03em;line-height:1.15}
#today{position:absolute;left:calc(75% - 5.5px);transform:translateX(-50%);bottom:-7px;min-height:24px;padding:6px 9px 5px;font:inherit;letter-spacing:inherit}
#today:hover{text-decoration:underline;text-underline-offset:3px}
#today.last{left:auto;right:-9px;transform:none}
input{appearance:none;-webkit-appearance:none;position:absolute;inset:-7px 0 auto;width:100%;height:40px;margin:0;background:none;touch-action:none;padding:0;--track:linear-gradient(to right,#55acff var(--at),#ffffff65 var(--at));--knob:radial-gradient(circle,white 0 55%,#ffffff40 57% 70%,transparent 71%);}
input::-webkit-slider-runnable-track{height:2px;background:var(--track);}
input::-moz-range-track{height:2px;background:var(--track);}
input::-webkit-slider-thumb{-webkit-appearance:none;width:22px;height:22px;margin-top:-10px;background:var(--knob);border-radius:50%}
input::-moz-range-thumb{width:22px;height:22px;border:none;background:var(--knob);border-radius:50%}
@media(max-width:540px),(max-height:490px){section{gap:6px;padding-inline:15px 5px;bottom:max(12px,env(safe-area-inset-bottom))}article{bottom:98px}article header{font-size:11px}h2{font-size:29px}p{font-size:13px;margin-top:7px;line-height:1.35}}
@media(max-height:450px){article{width:min(450px,80vw);bottom:85px}h2{font-size:25px}p{max-height:23vh;overflow:auto;pointer-events:auto}}

`

export function historyGlass({onSelect,onSlide,onClose}){
 const fx=createTimelineSound()
 globalThis.addEventListener?.('pagehide',e=>{if(e.persisted)fx.stop();else fx.dispose()})
 const host=document.createElement('div'),root=host.attachShadow({mode:'open'})
 host.id='historyGlass'
 root.innerHTML=`<style>${css}</style>
 <button id="memory" hidden type="button"><strong></strong><small>Historija</small><span>${clockIcon}</span></button>
 <article hidden>
  <header><small id="caption"></small><a hidden target="_blank" rel="noopener noreferrer">Izvor<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 12 12 4M4 4h8v8"/></svg></a></header>
  <h2 id="place"></h2><p id="fact" aria-live="polite" aria-atomic="true"></p>
 </article>
 <section hidden role="region" aria-labelledby="place">
  <output for="date" aria-live="off"></output>
  <footer><span></span><input id="date" type="range" aria-label="Godina" aria-describedby="caption fact" step="any" min="0" max="100"><button type="button" id="today" aria-label="Vrati današnji prikaz">Danas</button><span>2030</span></footer>
  <button type="button" id="exit" aria-label="Zatvori vremensku traku"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button>
 </section>`
 document.body.append(host)
 const get=q=>root.querySelector(q),pin=get('#memory'),panel=get('section'),info=get('article'),title=get('h2'),caption=get('#caption'),fact=get('p'),source=get('a'),range=get('input'),year=get('output'),first=get('footer span')
 let site=null,active=false,min=0,longHistory=false,lastURL='',lastValue=null,lastX,lastY
 const text=(el,value)=>{if(el.textContent!==value)el.textContent=value}
 const shield=e=>e.stopPropagation()
 for(const type of ['pointerdown','pointerup','pointermove','pointercancel','mousedown','mouseup','mousemove','click','dblclick','touchstart','touchmove','touchend','wheel','keyup','keypress'])root.addEventListener(type,shield)
 root.addEventListener('keydown',e=>{
  e.stopPropagation()
  if(active&&e.key==='Escape'){e.preventDefault();onClose()}
 })
 pin.setAttribute('aria-keyshortcuts','U')
 source.setAttribute('aria-label','Otvori izvor u novoj kartici')
 pin.onclick=()=>{if(site&&!active)onSelect(site)}
 get('#exit').onclick=()=>onClose(true)
 // Piecewise linear travel with exact inverse. A year may be fractional
 // all the way through both boundaries. Only the label is rounded.
 let focus=null,span=null,max=2030,storyID=''
 const today=get('#today'),last=get('footer span:last-child')
 function seek(n){
  fx.stop();lastHeard=null;setYear(n);sound(lastValue,lastFlight);onSlide(lastValue,true)
 }
 function arm(e){
  if(e?.isTrusted)fx.gesture(e)
 }
 range.onpointerdown=e=>{syncMix();arm(e)}
 today.onclick=()=>{seek(2026);range.focus({preventScroll:true})}
 function fromTrack(x){
  if(max===2026)x*=.75
  if(focus&&x<75){
   const [a,b,l,r]=focus
   return x<l?min+(a-min)*x/l:x<r?a+(b-a)*(x-l)/(r-l):b+(2026-b)*(x-r)/(75-r)
  }
  if(x>=75)return 2026+(x-75)*4/25
  if(!longHistory)return min+(2026-min)*x/75
  return x<30?min+(1926-min)*x/30:1926+100*(x-30)/45
 }
 function toTrack(n){return max===2026?position(n)*100/75:position(n)}
 function position(n){
  if(focus&&n<2026){
   const [a,b,l,r]=focus
   return n<a?(n-min)*l/(a-min):n<b?l+(n-a)*(r-l)/(b-a):r+(n-b)*(75-r)/(2026-b)
  }
  if(n>=2026)return 75+(n-2026)*25/4
  if(!longHistory)return 75*(n-min)/(2026-min)
  return n<1926?30*(n-min)/(1926-min):30+45*(n-1926)/100
 }
 range.oninput=e=>{arm(e);const n=fromTrack(range.valueAsNumber);setYear(n);onSlide(n,false)}
 range.onkeydown=e=>{
  if(!active||e.altKey||e.ctrlKey||e.metaKey)return
  let n=lastValue
  switch(e.key){
   case 'Home':n=min;break
   case 'End':n=max;break
   case 'PageUp':n+=10;break
   case 'PageDown':n-=10;break
   case 'ArrowRight':case 'ArrowUp':n+=e.shiftKey?.1:1;break
   case 'ArrowLeft':case 'ArrowDown':n-=e.shiftKey?.1:1;break
   default:return
  }
  e.preventDefault()
  if(e.key==='Home'||e.key==='End'){seek(n);return}
  syncMix();arm(e)
  setYear(n);onSlide(lastValue,true)
 }
 function syncMix(){
  if(!globalThis.window)return
  try{
   const pref=JSON.parse(globalThis.localStorage?.getItem('zv-sound')||'{}')
   fx.setMuted(pref.on===false);fx.setVolume((pref.volume??70)/100)
  }catch{}
 }
 function setYear(n){
  n=Number.isFinite(n)?Math.min(max,Math.max(min,n)):min
  if(lastValue===n)return
  lastValue=n
  const x=toTrack(n),label=String(Math.floor(n+1e-7))
  if(Math.abs(range.valueAsNumber-x)>1e-7)range.valueAsNumber=x
  range.style.setProperty('--at','calc('+x+'% + '+(11-.22*x)+'px)')
  const spoken=n.toFixed(1).replace(/\.0$/,'').replace('.',',')
  range.setAttribute('aria-valuetext',spoken==='2026'?'2026, danas':spoken)
  text(year,label)
 }
 // Follow the moving camera and the displayed year, not pointer event bursts.
 let lastHeard=null,lastFlight=0
 function sound(n,approach){
  if(!active||lastHeard===n&&lastFlight===approach)return
  lastHeard=n;lastFlight=approach
  const industrial=(storyID==='konjuh'||storyID==='kugla') ? .93 : span&&n>=span[0]&&n<=span[1] ? .43 : 0
  fx.update(toTrack(n)*.01,{industrial,approach})
 }
 function dot(next,x,y,aimed=false){
  if(active||!next||!Number.isFinite(x)||!Number.isFinite(y)){
   if(!pin.hidden)pin.hidden=true
   site=null;return
  }
  if(next!==site){
   site=next;pin.title=site.title+' · Pogledaj kroz vrijeme (U)'
   pin.setAttribute('aria-label',pin.title)
   text(get('#memory strong'),site.title)
  }
  pin.classList.toggle('aimed',aimed)
  if(x!==lastX||y!==lastY){
   pin.style.transform='translate3d('+x+'px,'+y+'px,0) translate(-50%,-50%)'
   lastX=x;lastY=y
  }
  if(pin.hidden)pin.hidden=false
 }
 function open(next,n){
  storyID=next.id;syncMix();fx.begin();lastHeard=null
  active=true;dot(null);min=Math.min(2025,Math.floor(next.from))
  focus=null;span=next.track??buildSpans[next.id]
  max=next.until??2026
  last.hidden=max===2026;today.classList.toggle('last',last.hidden)
  text(today,last.hidden?'2026':'Danas')
  const years=span
  if(years){
   const a=Math.max(min,years[0]),b=Math.min(2026,years[1])
   if(b>a&&b-a<2026-min){
    const left=28*(a-min)/(2026-min-b+a)
    focus=[a,b,left,left+47]
   }
  }
  longHistory=next.id==='grad'&&min<1926
  lastValue=null;lastURL='';source.hidden=true;source.removeAttribute('href')
  text(title,next.title);text(caption,'');text(fact,'')
  text(first,String(min));setYear(n);sound(n,0)
  info.hidden=panel.hidden=false;panel.scrollTop=0
  range.focus({preventScroll:true})
 }
 function update(n,label,detail,url){
  if(!active)return
  setYear(n)
  if(caption.textContent!==(label||'')||fact.textContent!==(detail||'')){
   text(caption,label||'');text(fact,detail||'')
  }
  if((url||'')!==lastURL){
   lastURL=url||'';source.hidden=true;source.removeAttribute('href')
   if(lastURL)try{
    const ref=new URL(lastURL,document.baseURI)
    if(/^https?:$/.test(ref.protocol)){source.href=ref.href;source.hidden=false}
   }catch{}
  }
 }
 function close(){
  if(!active)return
  active=false;fx.stop();root.activeElement?.blur();info.hidden=panel.hidden=true
 }
 function draw(){}
 // Use the same construction-weighted scale for both camera and thumb.
 return {dot,open,update,close,seek,draw,sound,position,fromPosition:n=>fromTrack(max===2026?n*4/3:n)}
}
