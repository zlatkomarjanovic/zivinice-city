// Count only completed startup work. No timer advances the progress bar.
;(()=>{
 const root=document.getElementById('arrival')
 const progress=root.querySelector('progress'),pct=root.querySelector('output')
 const caption=root.querySelector('p'),views=__VIEWS__
 let timer=0,done=false,remaining=[],frame=0,current,active=-1
 const slow=root.querySelector('#slowStart'),[reload,light]=slow.querySelectorAll('button')
 const url=new URL(location.href)
 light.hidden=url.searchParams.get('gpu')==='light'
 reload.onclick=()=>location.reload()
 light.onclick=()=>{url.searchParams.set('gpu','light');location.replace(url.href)}
 let lastChange=performance.now(),completed=0
 const pick=n=>Math.floor(Math.random()*n)
 const start=pick(views.length)
 function change(){
  if(done||document.hidden)return
  if(performance.now()-lastChange>=35000)slow.hidden=false
  if(!remaining.length){
   remaining=cityFacts.slice()
  }
  let i=pick(remaining.length)
  if(remaining[i]===current)i=(i+1)%remaining.length
  current=remaining.splice(i,1)[0]
  caption.textContent=current
  const image=new Image(),sequence=++frame
  image.fetchPriority=frame===1?'high':'low'
  image.onload=()=>{
   if(done||sequence!==frame)return
   const prior=active
   active=(active+1)%2
   const layer=root.querySelectorAll('img')[active]
   layer.src=image.src;layer.style.opacity='1'
   if(prior>=0)root.querySelectorAll('img')[prior].style.opacity='0'
  }
  image.src=views[(start+frame-1)%views.length]
  timer=setTimeout(change,5200)
 }
 function visibility(){clearTimeout(timer);if(!document.hidden){lastChange=performance.now();slow.hidden=true;change()}}
 document.addEventListener('visibilitychange',visibility)
 change()
 function dismiss(){
  done=true;clearTimeout(timer)
  document.removeEventListener('visibilitychange',visibility)
  document.body.classList.remove('arriving')
  document.body.classList.remove('primed')
  root.remove()
  window.arrive=window.cancelArrival=undefined
 }
 window.cancelArrival=dismiss
 window.arrive=(value,linked=0)=>{
  if(!done&&value===progress.value&&linked>completed){
   completed=linked;lastChange=performance.now();slow.hidden=true
  }
  if(done||value<=progress.value)return
  lastChange=performance.now();slow.hidden=true
  progress.value=value;pct.textContent=value+'%'
  if(value<100)return
  done=true;clearTimeout(timer)
  // Let the completed bar reach the screen before revealing the world.
  progress.style.setProperty('--finish','0s')
  requestAnimationFrame(()=>requestAnimationFrame(dismiss))
 }
 if(window.arrivalCount)window.arrive(Math.floor(30*window.arrivalCount/window.arrivalFiles))
})()