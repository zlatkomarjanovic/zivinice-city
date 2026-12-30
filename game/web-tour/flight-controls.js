// One renderer, two optional camera controls. Both hand back to the same tour.
;(()=>{
 const section=$('#launch'),bar=section.querySelector('progress'),label=section.querySelector('output')
 const stages=['Loading models','Building terrain','Decoding 3D','Building streets','Building the church','Placing homes','Alije','Aligning','Combining','Lighting','Preparing characters','Preparing visible','Preparing the first']
 const names=['Raspakivanje modela','Teren i ceste','Obrada 3D modela','Ulice i znamenitosti','Crkva i centar','Kuće i dvorišta','Fasade','Izlozi','Spajanje geometrije','Rasvjeta','Prolaznici','Materijali','Prvi kadar']
 let received=0,step=0,last='',pending=0
 function update(){
  pending=0
  if(ready)return
  const pct=Math.floor(received*64+step*35/stages.length)
  const title=(step>1?names[step-1]:'Učitavanje grada')+' · '+pct+'%'
  if(last!==title){label.textContent=last=title;bar.value=pct}
 }
 window.launchPhase=(v)=>{
  if(v===100){bar.value=100;label.textContent='Grad je spreman'}
  else{step=received=0;last='';update()}
 }
 const prior=window.phase
 window.phase=(name,share)=>{
  prior(name,share)
  if(ready||interrupted)return
  if(share>0)received=Math.max(received,Math.min(1,share))
  if(name)step=Math.max(step,stages.findIndex(a=>name.startsWith(a))+1)
  if(!pending)pending=requestAnimationFrame(update)
 }
 $('#screen').onclick=async()=>{
  try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
  catch{$('#screen').hidden=true}
 }
 if(!document.fullscreenEnabled)$('#screen').hidden=true
 document.addEventListener('fullscreenchange',()=>$('#screen').setAttribute('aria-label',document.fullscreenElement?'Izađi iz cijelog ekrana':'Cijeli ekran'))
 const stage=$('#stage')
 stage.insertAdjacentHTML('beforeend','<div id="specialBar" hidden><div><span></span><input type="range" min="0" max="1" step="any" value="0" aria-label="Historija Konjuha"></div><button type="button">Povratak</button></div><div id="flyPad" hidden></div>')
 const panel=$('#specialBar'),hint=panel.querySelector('span'),range=panel.querySelector('input'),pad=$('#flyPad')
 let pose=null,tick=0,back=0,startBack,held=new Set(),drag=null,move=[0,0,0],dy=0,dp=0
 const clamp=(a,x,b)=>Math.max(a,Math.min(x,b))
 const end=()=>{
  if(!window.freeTour&&!window.historyMill)return
  if(window.freeTour&&pose){back=performance.now();startBack=pose.slice()}
  if(window.historyMill){
   window.worksTarget=0;window.worksOff?.()
   const [,title,desc,region]=stops[0]
   $('#region').textContent=region;$('h1').textContent=title;$('#description').textContent=desc
  }
  window.freeTour=window.historyMill=false
  held.clear();drag=null;panel.hidden=pad.hidden=true
  document.body.classList.remove('flying','mill')
  document.body.style.overflow=''
  scroll()
 }
 window.endSpecial=end
 panel.querySelector('button').onclick=end
 $('#fly').onclick=()=>{
  if(!ready)return
  window.freeTour=true;pose=null;back=0;tick=0;move=[0,0,0];dy=dp=0
  document.body.classList.add('flying')
  document.body.style.overflow='hidden'
  panel.hidden=pad.hidden=false;range.hidden=true
  hint.textContent=matchMedia('(pointer:coarse)').matches?'Povuci za pogled':'WASD · Pogled mišem · Q / E visina'
 }
 window.openMill=()=>{
  $('dialog').close()
  go(0)
  window.historyMill=true;window.worksTarget=0
  document.body.classList.add('mill')
  document.body.style.overflow='hidden'
  range.value=0;range.hidden=panel.hidden=false
  hint.textContent='Konjuh';range.focus({preventScroll:true})
 }
 addEventListener('cityloaded',()=>{
  if(new URLSearchParams(location.search).get('konjuh')==='1'){
   window.openMill();window.worksCaption?.(0,0)
  }
 },{once:true})
 range.oninput=()=>{window.worksTarget=+range.value;window.worksInput?.({target:stage})}
 window.millLabel=year=>{hint.textContent=year;range.setAttribute('aria-valuetext',year)}
 addEventListener('keydown',e=>{
  if(e.key==='Escape'){end();return}
  if(window.freeTour&&/^(Key[WASDQE]|ShiftLeft|Arrow(Up|Down|Right|Left))$/.test(e.code)){
   e.preventDefault();held.add(e.code)
  }
 })
 addEventListener('keyup',e=>held.delete(e.code))
 addEventListener('blur',()=>{held.clear();drag=null})
 for(const [key,text] of [['Q','−'],['W','↑'],['E','+'],['A','←'],['S','↓'],['D','→']]){
  const button=document.createElement('button');button.textContent=text;pad.append(button)
  button.onpointerdown=e=>{button.setPointerCapture(e.pointerId);held.add('Key'+key)}
  button.onlostpointercapture=()=>held.delete('Key'+key)
 }
 stage.addEventListener('pointerdown',e=>{
  if(!window.freeTour||e.target.closest('button,#specialBar'))return
  stage.setPointerCapture(e.pointerId);drag=e
 })
 stage.addEventListener('pointermove',e=>{
  if(drag&&drag.pointerId===e.pointerId){dy+=(e.clientX-drag.clientX)*.004;dp-=(e.clientY-drag.clientY)*.004;drag=e}
 })
 stage.addEventListener('lostpointercapture',e=>{if(drag?.pointerId===e.pointerId)drag=null})
 stage.addEventListener('wheel',e=>{
  if(window.historyMill){e.preventDefault();window.worksTarget=clamp(0,window.worksTarget+e.deltaY*(e.deltaMode?.022:.00055),1);range.value=window.worksTarget}
  if(window.freeTour){e.preventDefault();move[2]-=clamp(-120,e.deltaY,120)*.25}
 },{passive:false})
 window.flyFrame=(time,x,z,y,yaw,tilt,fov,floor)=>{
  if(!window.freeTour&&!back)return
  const minHeight=(x,z)=>floor?.(x,z)??9
  if(back){
   const t=clamp(0,(performance.now()-back)/1450,1),q=t*t*(3-2*t)
   if(t>=1){back=0;pose=null;return}
   const target=[x,z,y,yaw,tilt,fov]
   pose=startBack.map((v,i)=>v+(i===3?Math.atan2(Math.sin(yaw-v),Math.cos(yaw-v)):target[i]-v)*q)
   const lift=Math.min(130,Math.hypot(x-startBack[0],z-startBack[1])*.21)*Math.sin(Math.PI*q)
   pose[2]+=lift
   pose[2]=Math.max(pose[2],minHeight(pose[0],pose[1])-Math.max(0,q-.9)*10*Math.max(0,minHeight(x,z)-y))
   return pose
  }
  if(!pose)pose=[x,z,Math.max(y,minHeight(x,z)),yaw,tilt,fov]
  const dt=clamp(0,(time-tick)*.001,.06);tick=time
  const key=(k,a)=>Number(held.has('Key'+k)||held.has('Arrow'+a))
  const rate=held.has('ShiftLeft')?87:34,blend=1-Math.exp(-dt*8)
  const force=[key('D','Right')-key('A','Left'),key('W','Up')-key('S','Down'),key('E')-key('Q')]
  for(let i=0;i<3;i++)move[i]+=(rate*force[i]-move[i])*blend
  pose[3]+=dy*blend;pose[4]=clamp(-1.45,pose[4]+dp*blend,.55)
  dy*=1-blend;dp*=1-blend
  const s=Math.sin(pose[3]),c=Math.cos(pose[3])
  pose[0]=clamp(-2010,pose[0]+(c*move[0]+s*move[1])*dt,2650)
  pose[1]=clamp(-2350,pose[1]+(s*move[0]-c*move[1])*dt,1900)
  pose[2]=clamp(minHeight(pose[0],pose[1])+1,pose[2]+move[2]*dt,440)
  return pose
 }
})()
