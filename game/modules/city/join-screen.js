// The first thing somebody sees: name, On or Ona, the person, the clothes. It is there while the
// town loads behind it, everything is remembered, and Enter goes on. No account, nothing is sent
// anywhere before the button is pressed.
import {GENDERS,CAST,has,titleOf,outfits} from './join-cast.js'
import {cleanName} from './net-protocol.mjs'
import {joinView} from './join-view.js'
export const STORE='zv-character'
export function recallCharacter(storage){
 try{
  const c=JSON.parse(storage?.getItem(STORE)||'null')
  if(c&&cleanName(c.name)&&(c.gender==='m'||c.gender==='f')&&has(c.gender,c.id))return {id:c.id,gender:c.gender,name:cleanName(c.name),outfit:Number.isInteger(c.outfit)&&c.outfit>=0&&c.outfit<6?c.outfit:0}
 }catch{}
 return null
}
export const newcomer=(r=Math.random)=>{const gender=r()<.5?'m':'f',l=CAST[gender];return {id:l[Math.floor(r()*8)][0],gender,name:'',outfit:0}}
const CSS=`
#join{position:fixed;inset:0;z-index:80;display:grid;grid-template-columns:minmax(0,1fr) minmax(320px,430px) minmax(24px,9vw);color:#fff;font:400 15px/1.4 "Bahnschrift","Roboto Condensed","Segoe UI",sans-serif;background:radial-gradient(90% 120% at 30% 55%,#26343c 0%,#141c21 48%,#0a0e11 100%);transition:background-color .5s,opacity .35s}
#join.ready{background:linear-gradient(90deg,rgba(10,15,19,.62) 0%,rgba(10,15,19,.5) 40%,rgba(8,12,15,.84) 72%,rgba(8,12,15,.92) 100%);backdrop-filter:blur(26px) saturate(.8)}
#join.out{opacity:0;pointer-events:none}
#join .cond{font-family:"Bahnschrift SemiCondensed","Bahnschrift","Roboto Condensed","Arial Narrow",sans-serif;font-stretch:condensed;text-transform:uppercase;letter-spacing:.05em}
#join .town{position:absolute;left:clamp(20px,3.2vw,56px);top:clamp(18px,3.6vh,42px);pointer-events:none}
#join .town b{display:block;font-weight:600;font-size:clamp(34px,4.4vw,68px);line-height:.92;letter-spacing:.015em}
#join .town span{display:block;margin-top:8px;font-size:13px;color:rgba(255,255,255,.72)}
#join .stage{position:relative;min-width:0;min-height:0;touch-action:pan-y;cursor:grab}
#join .stage:active{cursor:grabbing}
#join .stage canvas{position:absolute;inset:0;width:100%;height:100%}
#join .turner{position:absolute;bottom:clamp(8px,2.2vh,24px);left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:18px;cursor:default}
#join .turner output{min-width:190px;text-align:center;font-size:26px;font-weight:600;line-height:1}
#join .turner small{display:block;margin-top:7px;font-size:12px;font-weight:400;color:rgba(255,255,255,.66);letter-spacing:.08em}
#join button{appearance:none;border:1px solid rgba(255,255,255,.55);background:rgba(10,14,17,.42);color:#fff;border-radius:3px;height:auto;padding:0;font:inherit;cursor:pointer;transition:background-color .12s,color .12s,border-color .12s}
#join button:hover{background:rgba(255,255,255,.16);border-color:#fff}
#join button:focus-visible,#join input:focus-visible{outline:2px solid #fff;outline-offset:3px}
#join .arrow{width:46px;height:46px;display:grid;place-items:center}
#join .arrow svg{width:22px;height:22px;stroke:#fff;stroke-width:1.6;fill:none}
#join form{align-self:center;display:flex;flex-direction:column;gap:26px;padding:24px 0;min-width:0}
#join h1{margin:0;font-size:30px;font-weight:600;line-height:1.05}
#join fieldset{border:0;margin:0;padding:0;min-width:0}
#join label,#join legend{display:block;padding:0;margin:0 0 9px;font-size:13px;color:rgba(255,255,255,.76)}
#join input{width:100%;height:50px;padding:0 2px;border:0;border-bottom:1px solid rgba(255,255,255,.7);border-radius:0;background:none;color:#fff;font:500 24px/1 "Bahnschrift","Roboto Condensed","Segoe UI",sans-serif;user-select:text}
#join input::placeholder{color:rgba(255,255,255,.42)}
#join .pair{display:grid;grid-template-columns:1fr 1fr}
#join .pair button{height:50px;font-size:19px;font-weight:600}
#join .pair button+button{margin-left:-1px}
#join .pair button:first-child{border-radius:3px 0 0 3px}#join .pair button:last-child{border-radius:0 3px 3px 0}
#join [aria-pressed=true],#join .go{background:#fff;color:#0d1215;border-color:#fff}
#join [aria-pressed=true]:hover,#join .go:hover{background:#e6ebed;color:#0d1215}
#join .dress{display:flex;gap:12px;flex-wrap:wrap}
#join .dress button{width:44px;height:44px;border-radius:50%;padding:4px;background:none;border-color:rgba(255,255,255,.35)}
#join .dress button i{display:block;width:100%;height:100%;border-radius:50%;box-shadow:inset 0 0 0 1px rgba(255,255,255,.22)}
#join .dress [aria-pressed=true]{background:none;border:2px solid #fff;padding:3px}
#join .go{height:60px;font-size:23px;font-weight:600;border-color:#fff}
#join .alone{border:0;background:none;align-self:center;padding:8px 14px;font-size:15px;color:rgba(255,255,255,.8);text-decoration:underline;text-underline-offset:4px;text-decoration-thickness:1px}
#join .state{position:absolute;left:clamp(20px,3.2vw,56px);bottom:clamp(16px,3vh,34px);display:flex;align-items:center;gap:10px;font-size:13px;color:rgba(255,255,255,.72);max-width:30vw}
#join .state i{width:8px;height:8px;border-radius:50%;border:1.5px solid #fff;flex:none}
#join:not(.ready) .state i{border-right-color:transparent;animation:joinTurn .9s linear infinite}
#join.ready .state i{background:#4fd06a;border-color:#4fd06a}
@keyframes joinTurn{to{transform:rotate(1turn)}}
#join .shut{position:absolute;top:22px;right:22px;width:44px;height:44px;display:grid;place-items:center}
#join .shut svg{width:20px;height:20px;stroke:#fff;fill:none;stroke-width:1.6}
body.joining>:not(#join):not(#world):not(#boot):not(#fileDesk):not(script):not(style):not(svg){visibility:hidden!important}
body.joining #boot{visibility:hidden}
@media (max-width:760px),(max-aspect-ratio:1/1){
 #join{grid-template-columns:1fr;grid-template-rows:minmax(0,1fr) auto;background:linear-gradient(#1d282e,#0c1114)}
 #join.ready{background:linear-gradient(rgba(8,12,15,.2),rgba(8,12,15,.88) 58%)}
 #join form{padding:14px 20px 18px;gap:14px;width:min(100%,520px);justify-self:center}#join h1,#join .town span{display:none}
 #join .town b{font-size:32px}#join .turner{bottom:4px}#join input{height:44px;font-size:21px}#join .pair button{height:44px}#join .go{height:52px}
 #join .state{left:auto;right:18px;bottom:auto;top:22px;max-width:44vw}#join .dress button{width:38px;height:38px}
}
@media (max-height:520px) and (min-aspect-ratio:1/1){#join form{gap:9px;padding:6px 0}#join h1{display:none}#join input{height:36px}#join .pair button{height:38px}#join .go{height:44px}#join .alone{padding:2px}#join .town b{font-size:28px}#join .dress button{width:34px;height:34px}}
#join{max-height:100dvh;box-sizing:border-box;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)}
#join form{box-sizing:border-box;max-height:100%;overflow-y:auto;overscroll-behavior:contain;min-height:0}
#join form>*{flex-shrink:0}
#join .turner{width:min(100%,360px);justify-content:center;gap:clamp(6px,2vw,18px)}
#join .turner output{min-width:0;flex:1;max-width:190px;font-size:clamp(18px,4vw,26px);overflow-wrap:anywhere}
#join .arrow{flex:none;border-radius:50%}
#join .go{border-radius:12px}
#join .state{pointer-events:none}
#join .shut{top:calc(env(safe-area-inset-top) + 8px);right:calc(env(safe-area-inset-right) + 8px)}
#join:has(.shut:not([hidden])) .state{display:none}
@media(max-width:760px),(max-aspect-ratio:1/1){
 #join{grid-template-rows:minmax(145px,1fr) minmax(0,auto)}
 #join .town{top:calc(env(safe-area-inset-top) + 12px);left:16px}
 #join .town b{font-size:25px}
 #join .state{right:14px;top:calc(env(safe-area-inset-top) + 12px);text-align:right;font-size:12px}
 #join form{gap:10px;padding:12px 16px}
 #join .dress{gap:5px;justify-content:space-between}
 #join .dress button{width:clamp(38px,12.5vw,44px);height:clamp(38px,12.5vw,44px)}
 #join .turner{bottom:0}
 #join label,#join legend{margin-bottom:4px}
}
@media(orientation:landscape) and (max-height:560px){
 #join{grid-template-columns:minmax(0,1fr) minmax(265px,44%);grid-template-rows:minmax(0,1fr)}
 #join form{width:100%;padding:12px;gap:8px}
 #join .town,#join .state{display:none}
 #join .shut{left:calc(env(safe-area-inset-left) + 8px);right:auto}
 #join .turner{width:96%;bottom:4px}
}
@media (prefers-reduced-motion:reduce){#join,#join *{animation:none!important;transition:none!important}}`
const hex=v=>'#'+v.toString(16).padStart(6,'0')
// people: the promise of rigs.json (kind people). enter(character,mode) is called once for each
// time the screen closes with the button; mode 'world' or 'solo'.
export function joinScreen({people,storage=null,enter=()=>{},root=document.body}){
 const known=recallCharacter(storage),me=known||newcomer()
 const style=document.createElement('style');style.textContent=CSS;document.head.append(style)
 const box=document.createElement('div');box.id='join';box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-label','Izbor lika')
 box.innerHTML=`<div class="stage"><canvas aria-hidden="true"></canvas><div class="turner"><button type="button" class="arrow" data-step="-1" aria-label="Prethodni lik"><svg viewBox="0 0 24 24"><path d="m14.5 5-7 7 7 7"/></svg></button><output class="cond" aria-live="polite"></output><button type="button" class="arrow" data-step="1" aria-label="Sljedeći lik"><svg viewBox="0 0 24 24"><path d="m9.5 5 7 7-7 7"/></svg></button></div></div>
<form autocomplete="off"><h1 class="cond">Izaberi svog lika</h1><div><label for="joinName">Ime (neobavezno)</label><input id="joinName" maxlength="20" placeholder="Kako te zovu?" spellcheck="false" autocomplete="off" enterkeyhint="go"></div>
<fieldset><legend>Spol</legend><div class="pair">${GENDERS.map(([g,t])=>`<button type="button" class="cond" data-g="${g}">${t}</button>`).join('')}</div></fieldset>
<fieldset class="clothes"><legend>Odjeća</legend><div class="dress"></div></fieldset>
<button class="go cond" type="submit">Prošetaj u društvu</button><button class="alone" type="button">Samostalna šetnja</button></form>
<div class="town"><b class="cond">Živinice</b><span>Prošetaj samostalno ili u društvu</span></div><div class="state" role="status"><i></i><span>Grad se učitava</span></div>
<button type="button" class="shut" aria-label="Zatvori" hidden><svg viewBox="0 0 24 24"><path d="m5 5 14 14M19 5 5 19"/></svg></button>`
 const $=s=>box.querySelector(s),name=$('#joinName'),out=$('output')
 let view=null,doc=null,ready=false,open=false,where=CAST[me.gender].findIndex(c=>c[0]===me.id),back=null
 name.value=me.name||''
 try{if(!name.value)name.value=cleanName(storage?.getItem('zv-guest')||'')}catch{}
 const last={m:me.gender==='m'?me.id:CAST.m[0][0],f:me.gender==='f'?me.id:CAST.f[0][0]}
 function paint(){
  const list=CAST[me.gender];where=Math.max(0,list.findIndex(c=>c[0]===me.id))
  out.textContent=titleOf(me.id);const s=document.createElement('small');s.textContent=(where+1)+' / '+list.length;out.append(s)
  for(const b of box.querySelectorAll('[data-g]'))b.setAttribute('aria-pressed',String(b.dataset.g===me.gender))
  const spec=view?.specs.get(me.id),dress=$('.dress'),kinds=spec?outfits(spec):[]
  if(kinds.length&&!kinds.some(k=>k.n===me.outfit))me.outfit=0
  dress.replaceChildren(...kinds.map(({n,colours},i)=>{
   const b=document.createElement('button'),c=document.createElement('i'),u=colours.filter(Boolean).map(hex)
   b.type='button';b.setAttribute('aria-pressed',String(n===me.outfit));b.setAttribute('aria-label',n?'Boja '+i:'Kao na slici')
   c.style.background=!n?'conic-gradient(#c9b28f,#5e7383,#7a3b3b,#c9b28f)':u.length>1?`linear-gradient(${u[0]} 50%,${u[1]} 50%)`:u[0]
   b.append(c);b.onclick=()=>{
    if(me.outfit===n)return
    me.outfit=n
    for(const item of dress.children)item.setAttribute('aria-pressed',String(item===b))
    show()
   };return b
  }))
  $('.clothes').hidden=kinds.length<2
 }
 function show(){
  if(!view)return
  const list=CAST[me.gender],id=me.id
  view.show(id,me.outfit).then(ok=>{if(ok){box.classList.add('seen');view?.ahead([1,-1].map(d=>list[(where+d+list.length)%list.length][0]))}},e=>console.error('[join] '+id,e))
 }
 function step(d){const l=CAST[me.gender];me.id=l[(where+d+l.length)%l.length][0];last[me.gender]=me.id;me.outfit=0;paint();show()}
 // Nothing that is typed or clicked here may reach the game behind.
 const guard=e=>{
  if(!open||e.isComposing)return
  // Retry has its own buttons. Enter must not also submit the visitor.
  if(e.target?.closest?.('#fileDesk'))return
  if(!box.contains(e.target)){e.stopImmediatePropagation();if(e.type==='keydown'){if(e.key==='Enter'){e.preventDefault();done('world')}else if(e.key.length===1&&!e.ctrlKey&&!e.metaKey&&!e.altKey||e.key==='Tab'){e.preventDefault();name.focus()}}return}
  if(e.type==='keydown'){
   if(e.key==='Escape'&&back){e.preventDefault();shut()}
   if(/^Arrow(Left|Right)$/.test(e.key)&&e.target!==name){e.preventDefault();step(e.key==='ArrowLeft'?-1:1)}
   if(e.key==='Tab'){
    const all=[...box.querySelectorAll('button,input'),...document.querySelectorAll('#fileDesk button:enabled')].filter(b=>b.offsetParent),k=all.indexOf(document.activeElement)
    if(e.shiftKey?k<=0:k===all.length-1){e.preventDefault();all.at(e.shiftKey?-1:0).focus()}
   }
  }
 }
 for(const k of ['keydown','keyup','keypress'])addEventListener(k,guard,true)
 for(const k of ['keydown','keyup','keypress','pointerdown','pointerup','pointermove','mousedown','mouseup','click','wheel','touchstart','touchmove'])box.addEventListener(k,e=>e.stopPropagation(),{passive:true})
 let grab=null,saved=null,replaceCanvas=false
 $('.stage').addEventListener('pointerdown',e=>{
  if(grab||e.button!==0||e.target.closest('button'))return
  $('.stage').setPointerCapture(e.pointerId);grab={id:e.pointerId,x:e.clientX}
 })
 $('.stage').addEventListener('pointermove',e=>{
  if(grab?.id!==e.pointerId)return
  view?.spin((e.clientX-grab.x)*.011);grab.x=e.clientX
 })
 for(const k of ['pointerup','pointercancel','lostpointercapture'])$('.stage').addEventListener(k,e=>{if(grab?.id===e.pointerId)grab=null})
 for(const b of box.querySelectorAll('[data-step]'))b.onclick=()=>step(+b.dataset.step)
 for(const b of box.querySelectorAll('[data-g]'))b.onclick=()=>{if(me.gender===b.dataset.g)return;me.gender=b.dataset.g;me.id=last[me.gender];me.outfit=0;paint();show()}
 $('form').onsubmit=e=>{e.preventDefault();done('world')}
 $('.alone').onclick=()=>done('solo');$('.shut').onclick=()=>shut()
 function shut(){
  if(!open)return
  if(saved){
   Object.assign(me,saved.me);Object.assign(last,saved.last);name.value=saved.name;saved=null
  }
  grab=null;replaceCanvas=!!view
  open=false;box.classList.add('out');document.body.classList.remove('joining');view?.end();view=null
  setTimeout(()=>{if(!open)box.remove()},380)
 }
 let entered=false
 function done(mode){
  if(!open)return
  me.name=cleanName(name.value)||'Gost '+(100+Math.floor(Math.random()*900))
  const c={id:me.id,gender:me.gender,name:me.name,outfit:me.outfit}
  try{storage?.setItem(STORE,JSON.stringify(c));storage?.setItem('zv-guest',c.name)}catch{}
  saved=null;name.value=c.name;name.blur();const again=entered||back;entered=true;shut();enter(c,again?'':mode)
 }
 function openUp(more=false){
  if(open)return
  open=true;back=more
  if(more)saved={me:{...me},last:{...last},name:name.value}
  if(replaceCanvas){
   // A picture that has ended needs a new canvas.
   const old=$('.stage canvas'),fresh=old.cloneNode();old.replaceWith(fresh)
   replaceCanvas=false;box.classList.remove('seen')
  }
  box.classList.remove('out');$('.shut').hidden=!more;$('.alone').hidden=more;$('.go').textContent=more?'Sačuvaj':'Prošetaj u društvu'
  document.body.classList.add('joining');root.append(box);document.exitPointerLock?.();paint();begin()
  if(matchMedia('(pointer:fine)').matches)setTimeout(()=>{if(open)name.focus()},30)
 }
 function begin(){if(view||!doc||!open)return;try{view=joinView($('.stage canvas'),doc);paint();show()}catch(e){console.error('[join] picture',e)}}
 people.then(d=>{doc=d.find?.(r=>r.kind==='people')||d;begin()},e=>console.error('[join] people',e))
 return {open:openUp,close:shut,get isOpen(){return open},get entered(){return entered},character:()=>({...me}),
  // The town behind is ready: the dark ground opens.
  ready(){if(ready)return;ready=true;box.classList.add('ready');$('.state span').textContent='Grad je spreman'},
  progress(text){if(!ready)$('.state span').textContent=text}}
}
