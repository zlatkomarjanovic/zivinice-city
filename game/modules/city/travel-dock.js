export function travelDock(){
 const bar=document.getElementById('travelDock')
 if(!bar)return {select(){},bind(){}}
 const controls=bar.querySelectorAll('[data-mode]')
 let current
 function select(mode){
  if(current===mode)return
  current=mode
  bar.dataset.active=mode
  for(const b of controls)b.setAttribute('aria-pressed',String(mode===b.dataset.mode))
 }
 function bind(action,mode){
  select(mode)
  for(const b of controls)b.onclick=()=>{
   if(b.dataset.mode!==current)action(b.dataset.mode)
   document.getElementById('world').focus({preventScroll:true})
  }
  // Counter-translate the labels while the selected tab slides.
  const lens=document.createElement('span'),ink=document.createElement('span')
  lens.className='dockSelection';ink.className='dockInk'
  lens.setAttribute('aria-hidden','true')
  for(const b of controls){
   const label=document.createElement('span')
   label.className='dockLabel'
   for(const node of b.childNodes)label.append(node.cloneNode(true))
   ink.append(label)
  }
  lens.append(ink);bar.append(lens)
  bar.hidden=false
 }
 return {select,bind,get visible(){return !bar.hidden}}
}
