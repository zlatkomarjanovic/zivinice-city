import {pose,keys,chapters,duration,lastTime,cutTime} from './walk-route.js'

export function streetWalk({jump,place,clear,openMap}){
 const $=id=>document.getElementById(id)
 const panel=$('routePanel'),slider=$('routeTime'),play=$('routePlay'),label=$('routeNow'),menu=$('routeChapter')
 let active=false,running=false,seconds=9
 for(const [t,name] of chapters)menu.add(new Option(duration(t)+'   '+name,t))
 function pause(){running=false;play.textContent='▶';play.setAttribute('aria-label','Pusti šetnju')}
 function show(t,seek=false){
  const prev=seconds
  seconds=Math.min(lastTime,Math.max(0,t))
  const crossed=(prev<cutTime)!==(seconds<cutTime)
  const [x,z,a,b]=pose(seconds)
  place(x,z,a,b,seek||crossed)
  const i=Math.max(0,chapters.findLastIndex(([v])=>v<=seconds))
  if(menu.selectedIndex!==i)menu.selectedIndex=i
  label.textContent=duration(seconds)
  slider.value=seconds
  slider.style.setProperty('--pct',(100*seconds/lastTime).toFixed(3)+'%')
  if(seconds>=lastTime)pause()
 }
 function toggle(){
  if(!active)return start(seconds)
  if(running)return pause()
  if(seconds>=lastTime)show(9,true)
  running=true;play.textContent='Ⅱ';play.setAttribute('aria-label','Pauziraj šetnju')
 }
 function start(t=9,auto=true){
  if(document.pointerLockElement)document.exitPointerLock()
  clear();jump(...pose(t));active=true;panel.hidden=false
  document.body.classList.add('onRoute')
  pause();show(t,true);if(auto)toggle()
 }
 function exit(){
  if(!active)return
  pause();active=false;panel.hidden=true;document.body.classList.remove('onRoute')
 }
 function seek(t){pause();show(t,true)}
 slider.oninput=()=>seek(Number(slider.value))
 menu.onchange=()=>{seek(Number(menu.value));menu.blur()}
 play.onclick=()=>{toggle();play.blur()}
 $('routeLeave').onclick=exit
 $('routeMap').onclick=()=>{pause();openMap()}
 $('routeLaunch').onclick=()=>start(9)
 $('routeSpeed').onchange=e=>e.target.blur()
 return {start,pause,exit,toggle,get active(){return active},get running(){return running},get stamp(){return active?' · MV '+duration(seconds):''},
  tick(dt){if(running)show(seconds+dt*Number($('routeSpeed').value))},
  trace(ctx,x,z,scale,big){
   if(!active)return
   ctx.save()
   const U=a=>ctx.canvas.width*.5+(a-x)*scale,V=b=>ctx.canvas.height*.5+(b-z)*scale
   ctx.lineJoin=ctx.lineCap='round'
   function line(color,width,stop){
    ctx.beginPath();ctx.strokeStyle=color;ctx.lineWidth=width
    for(const [t,a,b] of keys){
     if(t>stop){const [u,v]=pose(stop);ctx.lineTo(U(u),V(v));break}
     if(!t||t===cutTime)ctx.moveTo(U(a),V(b));else ctx.lineTo(U(a),V(b))
    }
    ctx.stroke()
   }
   line('#1d2224',big?11:8,lastTime);line('#8fbbe0',big?6:4,lastTime);line('#ffffff',big?6:4,seconds)
   if(big)for(const [t] of chapters){
    const [a,b]=pose(t)
    ctx.beginPath();ctx.arc(U(a),V(b),t===9||t===519?10:5,0,Math.PI*2)
    ctx.fillStyle=t<=seconds?'#ffffff':'#8fbbe0';ctx.strokeStyle='#1d2224';ctx.lineWidth=3;ctx.fill();ctx.stroke()
   }
   ctx.restore()
  }
 }
}
