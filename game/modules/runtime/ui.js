// Behaviour of the bars and panels around the picture. The page is index.html,
// the look is hud.css. The game itself keeps its handlers in app.js.
//
// For the other modules:
//   ui.weather(w)   the object of weather.js. Shows the weather button, which
//                   stays hidden without it.
//   soundToggle     button, aria-pressed="true" means sound on. sound.js sets it.
//   soundVolume     slider 0 to 100. sound.js reads it and restores its value.
const MOVE=/^(Key[WASDQE]|Arrow\w+|Space|Shift\w*)$/
const SLIDE=/^(Arrow\w+|Home|End|Page\w+)$/

// Keys that belong to the focused control and must not reach the game.
// Escape always goes on, it closes panels and opens the game menu.
export function belongs(target,code){
 if(code==='Escape'||!target?.tagName)return false
 const tag=target.tagName,type=target.type
 if(tag==='INPUT'&&type==='range')return SLIDE.test(code)||MOVE.test(code)
 if(tag==='INPUT'&&type==='checkbox')return code==='Space'
 if(tag==='INPUT'||tag==='TEXTAREA'||tag==='SELECT')return true
 if(tag==='BUTTON'||tag==='SUMMARY')return code==='Space'||code==='Enter'
 return tag==='A'&&code==='Enter'
}

// The four choices of the page and the states of weather.js.
const WEATHER={suncano:['weatherSunny','i-sun'],kisa:['weatherRain','i-rain'],magla:['weatherFog','i-fog'],zima:['weatherWinter','i-snow']}

export function createUI(doc=document,win=window){
 const $=id=>doc.getElementById(id)
 const sheets=[['weatherOpen','weatherPanel'],['panelOpen','panel']].map(([b,p])=>({button:$(b),panel:$(p)}))
 const isOpen=()=>sheets.find(s=>!s.panel.hidden)
 function close(focus=false){
  const s=isOpen()
  if(!s)return false
  s.panel.hidden=true;s.button.setAttribute('aria-expanded','false')
  if(focus)s.button.focus();else if(s.panel.contains(doc.activeElement))doc.activeElement.blur()
  return true
 }
 for(const s of sheets)s.button.addEventListener('click',e=>{
  const show=s.panel.hidden
  close()
  if(!show)return
  s.panel.hidden=false;s.button.setAttribute('aria-expanded','true')
  // Opened from the keyboard: go on inside the panel.
  if(e.detail===0)s.panel.querySelector('button:not(:disabled)')?.focus()
 })
 doc.addEventListener('pointerdown',e=>{
  const s=isOpen()
  if(s&&!s.panel.contains(e.target)&&!s.button.contains(e.target))close()
 },true)
 for(const s of sheets)s.panel.addEventListener('click',e=>{if(e.target.closest('[data-shut]'))close()})

 // A clicked button must not keep the focus: the next Space is a jump.
 let byKey=false
 doc.addEventListener('click',e=>{
  byKey=e.isTrusted&&e.detail===0
  if(byKey)return
  const b=e.target.closest?.('button')
  if(b&&!b.closest('dialog'))setTimeout(()=>{if(doc.activeElement===b)b.blur()})
 },true)
 // A window opened with a key starts at its own top, not on the cross that closes it: arrows scroll at once.
 for(const d of doc.querySelectorAll('dialog[tabindex]'))d.addEventListener('toggle',()=>{if(d.open&&doc.activeElement?.classList.contains('close'))d.focus()})
 for(const d of doc.querySelectorAll('dialog'))d.addEventListener('close',()=>{if(!byKey)doc.activeElement?.blur?.()})
 for(const r of doc.querySelectorAll('input[type=range]'))if(!r.closest('dialog'))r.addEventListener('pointerup',()=>r.blur())

 const slider=$('daytime')
 const shift=minutes=>{
  slider.value=(+slider.value+minutes+1440)%1440
  slider.dispatchEvent(new win.Event('input',{bubbles:true}))
 }
 win.addEventListener('keydown',e=>{
  if(e.code==='Escape'&&!doc.querySelector('dialog[open]')&&close(true)){e.preventDefault();e.stopImmediatePropagation();return}
  if(e.target?.closest?.('dialog')||e.ctrlKey||e.metaKey||e.altKey)return
  if(e.target===slider&&/^Page(Up|Down)$/.test(e.code)){e.preventDefault();shift(e.code==='PageUp'?60:-60)}
  if(belongs(e.target,e.code))e.stopImmediatePropagation()
 },true)
 // One notch of the wheel over the clock is five minutes, with Shift one minute.
 $('clockBar').addEventListener('wheel',e=>{
  e.preventDefault()
  const d=e.deltaY||e.deltaX
  if(d)shift((d<0?1:-1)*(e.shiftKey?1:5))
 },{passive:false})

 $('routeStart').onclick=()=>$('routeLaunch').click()

 function mode(name){
  for(const id of ['walk','drive','fly']){
   $(id).classList.toggle('selected',id===name)
   $(id).setAttribute('aria-pressed',String(id===name))
  }
 }
 function weather(w){
  function paint(){
   for(const {id,label} of w.list){
    const [button,icon]=WEATHER[id],now=id===w.current
    $(button).setAttribute('aria-pressed',String(now))
    if(!now)continue
    $('weatherNow').setAttribute('href','#'+icon)
    $('weatherName').textContent=label
    $('weatherOpen').setAttribute('aria-label','Vrijeme: '+label)
   }
   $('weatherAuto').setAttribute('aria-pressed',String(w.mode==='auto'))
  }
  for(const id in WEATHER)$(WEATHER[id][0]).onclick=()=>w.set(id)
  // Switching the automatic off keeps the weather that is there.
  $('weatherAuto').onclick=()=>w.mode==='auto'?w.set(w.current):w.auto()
  w.listen(paint);paint()
  $('weatherOpen').hidden=false
 }
 return {mode,weather,close,get open(){return !!isOpen()}}
}
