import {icon} from './hud-icons.js'
const BUTTONS=[
 ['run','Trči','Trk'],['jump','Skok','Skok'],['use','Razgovor ili vrata',''],['car','Uđi u auto','']
]
const KEY={run:'ShiftLeft',jump:'Space',use:'KeyE',car:'KeyF'}
export function touchPad({root,state,doc=document}){
 const box=doc.createElement('div');box.id='touchPad';box.setAttribute('role','group');box.setAttribute('aria-label','Radnje')
 box.innerHTML=BUTTONS.map(([id,name,word])=>`<button type="button" data-do="${id}" aria-label="${name}">${!word?icon(id==='use'?'hand':id):`<span>${word}</span>`}</button>`).join('')
 root.append(box)
 const send=(code,down)=>doc.body.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true,cancelable:true}))
 const active=new Map();let running=false
 const run=on=>{if(on===running)return;running=on;send(KEY.run,on);box.querySelector('[data-do=run]').setAttribute('aria-pressed',String(on))}
 function press(id,down){
  if(id==='run'){if(down)run(!running)}
  else send(KEY[id],down)
 }
 const buttons=new Map([...box.querySelectorAll('button')].map(b=>[b.dataset.do,b]))
 buttons.get('run').setAttribute('aria-pressed','false')
 const held=id=>{for(const value of active.values())if(value===id)return true;return false}
 const up=e=>{
  const id=active.get(e.pointerId);if(!id)return
  active.delete(e.pointerId)
  if(!held(id)){buttons.get(id).classList.remove('on');press(id,false)}
 }
 const release=()=>{for(const pointerId of active.keys())up({pointerId});run(false)}
 doc.defaultView?.addEventListener('blur',release)
 doc.defaultView?.addEventListener('pagehide',release)
 doc.addEventListener('visibilitychange',()=>{if(doc.hidden)release()})
 const mode=()=>{
  const s=state()
  const body=doc.body.classList
  return s.air||s.menu||s.hidden||s.photo||doc.hidden||body?.contains('joining')||body?.contains('cinema')?'none':s.driving||s.riding?'drive':'foot'
 }
 const allowed=id=>{const now=mode();return now==='foot'||now==='drive'&&id==='car'}
 box.onpointerdown=e=>{
  const b=e.target.closest('button');if(!b||e.button!==0||active.has(e.pointerId)||!allowed(b.dataset.do))return
  e.preventDefault();e.stopPropagation();b.setPointerCapture(e.pointerId)
  const id=b.dataset.do,first=!held(id)
  active.set(e.pointerId,id)
  if(first){b.classList.add('on');press(id,true)}
 }
 // Keyboard and assistive controls can click without a pointer.
 box.onclick=e=>{
  const id=e.target.closest('button')?.dataset.do
  if(id&&e.detail===0&&!held(id)&&allowed(id)){press(id,true);press(id,false)}
 }
 box.onpointerup=up
 box.onpointercancel=box.onlostpointercapture=e=>{
  if(active.get(e.pointerId)==='run')run(false)
  up(e)
 }
 box.oncontextmenu=e=>e.preventDefault()
 let shown=''
 return {box,
  tick(){
   const now=mode()
   if(now===shown)return
   // What is held when the buttons change must not stay held.
   for(const pointerId of active.keys())up({pointerId})
   if(now!=='foot')run(false)
   shown=now;box.dataset.mode=now
   buttons.get('car').setAttribute('aria-label',now==='drive'?'Izađi iz auta':'Uđi u auto')
   for(const b of box.querySelectorAll('.on'))b.classList.remove('on')
  }}
}
