const fs=require('fs'),path=require('path'),esbuild=require('esbuild')
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8')
module.exports=out=>{
 const scene=esbuild.buildSync({stdin:{resolveDir:__dirname,contents:`
 import {konjuhSequence} from './konjuh-sequence.js'
 import {polish} from './landmark-polish.js'
 import {industry} from './industry.js'
 window.enrichTour=(T,s,g,t)=>{window.worksScene=konjuhSequence(T,s,g);for(const fn of [polish,industry])try{fn(T,s,g,t)}catch(e){console.error(e)}}`},bundle:true,minify:true,write:false}).outputFiles[0].text
 const ui=read('visitor.js')+'\n'+read('flight-controls.js')+'\n'+read('heritage.js')+'\n;(()=>{\n'+read('../timeline-sound.js').replace('export function','function')+'\n'+read('konjuh-intro.js')+'\n})()'
 const css=read('heritage.css')+'\n'+read('flight-ui.css')
 const version=require('crypto').createHash('sha256').update(scene+ui+css+read('experience.cjs')).digest('hex').slice(0,12)
 return (f,data)=>{
  if(!['index.html','tour.js','tour.css','city.html'].includes(f))return data
  let s=data.toString().replaceAll('d1c8e2c91baa',version)
  function sub(a,b){if(s.split(a).length!==2)throw Error('Tour source changed '+a);s=s.replace(a,()=>b)}
  if(f==='index.html'){
   sub('<title>Živinice 3D · Grad iz zraka</title>','<title>Živinice 360° · Obilazak grada</title>')
   sub('<button id="walk"><span>Prošetaj Živinicama</span></button>','<button id="timelines" aria-haspopup="dialog" aria-label="Historija grada u 3D">Historija</button><button id="walk"><span>Prošetaj ovdje</span></button>')
   sub('<body>', '<body><section id="launch" aria-label="Učitavanje grada"><div><b>Živinice <em>360°</em></b><progress max="100" value="0" aria-label="Učitavanje"></progress><output>Učitavanje grada</output></div></section>')
   sub('<nav aria-label="Istraži grad">','<nav aria-label="Istraži grad"><button id="fly">Slobodan let</button><button id="screen" aria-label="Cijeli ekran"><svg viewBox="0 0 24 24"><path d="M3 9V3h6m6 0h6v6m0 6v6h-6M9 21H3v-6"/></svg></button>')
   sub('<main>',`<button id="routeMap" aria-label="Otvori kartu obilaska" aria-haspopup="dialog"><canvas width="680" height="720" aria-hidden="true"></canvas><span>Karta<em> obilaska</em></span></button><main>`)
   sub('Živinice 3D · Bosna i Hercegovina','Živinice 360° · Bosna i Hercegovina')
  }
  if(f==='tour.css'){
   s=s.replace(/(?:backdrop-)?filter:blur\([^)]+\)(?: saturate\([^)]+\))?;?/g,'').replace('rgba(14,34,38,.79)','rgba(14,34,38,.96)')
   s+='\n'+css
  }
  if(f==='city.html'){
   s=require('./chapel-flight.cjs')(s)
   sub('en=.52+.52*Math.abs(qt)','en=1.22+.68*Math.abs(qt)')
   sub('74*qt-17.3*j1','111*qt-21*j1')
   sub('let Ht=mf===void 0?0:Math.atan2',`{
    const free=parent.flyFrame?.(Ke,wt,Mt,Qt+ue(wt,Mt),yn,Rn,J.fov,window.flightFloor)
    if(free){[wt,Mt,Qt,yn,Rn,J.fov]=free;Qt-=ue(wt,Mt);Zt=true}
   }let Ht=mf===void 0?0:Math.atan2`)
   sub('lx(performance.now()),a("Frame")','(()=>{'+scene+';window.enrichTour(mo,B,ue,typeof pe==="undefined"?{}:pe)})(),lx(performance.now()),a("Frame")')
   sub('-.021,47]];function W_', '-.021,47],[19,2070,1240,100,-.76,-.46,56]];function W_')
   sub('if(ja){let At=ja,Bt=(Ke-At.at)/2150',`{
    const pose=window.worksScene?.(Ie,as,wt,Mt,Qt,yn,Rn,J.fov,J.aspect)
    if(pose)[wt,Mt,Qt,yn,Rn,J.fov]=pose
   }if(ja){let At=ja,Bt=(Ke-At.at)/2150`)
   sub('rx>0&&--rx===0','B.userData.millShadows&&(B.userData.millShadows=false,true)||rx>0&&--rx===0')
   sub('B.userData.fogScale=.26','B.userData.fogScale=.26-.19*(B.userData.millLight||0)')
   sub('let nt=parent.routePosition||0;', 'let nt=parent.showCiljuge?19:parent.routePosition||0;')
   sub('Math.abs(vt)>1.65&&','(Math.abs(vt)>1.65||nt!==as&&(nt===19||as===19))&&')
   sub('as=qo(as+j1*Bt,0,18)','as=qo(as+j1*Bt,0,19)')
   sub('if(as>17.3){let At=', 'if(as===19){Qt=100;Zt=true}else if(as>17.3){let At=')
   // The camera and pedestrian renderer share metre coordinates and radians.
   sub('window.drawTourMap=(Ie,Ke)=>{',`window.visitorStart=id=>{
    const override={0:[-409,-432,-.11,.4],18:[-409,-432,-.11,.4],19:[2205,1197,.94,.06],12:[-18.4,-326.7,1.44,.22]}
    const row=N1.find(t=>t[0]===id)
    return override[id]||[row[1],row[2],row[4],row[5]]
   };window.drawTourMap=(Ie,Ke)=>{`)
   sub('let nt=Ie.getContext("2d"),vt=([yt,Ct])=>[340+(yt+293)*.61,360+(Ct+766)*.61];if(!xu)',`const zone=Ke===19
    if(window.atlasZone!==zone){const kept=window.atlasKept||={};kept[window.atlasZone]=xu;window.atlasZone=zone;xu=kept[zone]||null}
    let nt=Ie.getContext("2d"),vt=([yt,Ct])=>zone?[340+(yt-2205)*1.25,360+(Ct-1197)*1.25]:[340+(yt+293)*.61,360+(Ct+766)*.61];if(!xu)`)
   sub('for(let[,Ct,Pt]of N1)yt.lineTo','for(let[id,Ct,Pt]of N1)if(id!==19)yt.lineTo')
   sub('mt(J0[Ke]||J0[0],!0)','mt(zone?window.visitorStart(19):J0[Ke]||J0[0],!0)')
   sub('J0=N1.filter(Ie=>Number.isInteger','J0=N1.filter(Ie=>Ie[0]<19&&Number.isInteger')
  }
  if(f==='tour.js'){
   // An early destination skips the tower's white reveal for good, even on return.
   sub("window.syncWave=()=>!ready||exploring||reduced?1:", "window.syncWave=()=>1; // ")
   sub('return phase+(ready?elapsed*.053:.68*(1-Math.exp(-elapsed*.07)))','return phase+(ready?elapsed*.053:0)')
   sub('if(exploring||goal>.03)return','if(exploring||goal>.03||window.historyMill)return')
   sub('Math.min(18,Math.round(p))','Math.min(19,Math.round(p))')
   sub('(p-17.4)','((i===19?0:p)-17.4)')
   // Style and layout are touched only when a value really changes.
   sub("const f=$('footer')\n f.style.transform='translateY('+100*","const f=foot,slide=100*")
   sub(".6)))+'%)'\n",`.6)))
 if(slide!==shownSlide){
  shownSlide=slide
  f.style.transform='translateY('+slide+'%)'
  measureGlass()
 }
`)
   sub(" if(p>17.3||!f.inert)measureGlass()\n f.inert=p<17.8"," const still=p<17.8||i===19\n if(f.inert!==still)f.inert=still")
   sub(" $('main').style.opacity=opacity"," if(opacity!==shownText){shownText=opacity;heading.style.opacity=opacity}")
   sub("window.arrival=p=>{","const foot=$('footer'),heading=$('main')\nlet shownSlide=NaN,shownText=NaN\nwindow.arrival=p=>{")
   // The first title stands over the opening picture and stays while the city takes over.
   sub('window.pullBack()*(1-','(i===0&&titled?1:window.pullBack())*(1-')
   // The page has one height until the window changes.
   sub("const max=()=>document.documentElement.scrollHeight-innerHeight","let span=0,titled=false\nconst max=()=>span||(span=document.documentElement.scrollHeight-innerHeight)")
   sub("addEventListener('resize',scroll);","addEventListener('resize',()=>{span=0;scroll()});")
   sub('ready&&i<18','(ready||titled&&i===0)&&i!==18')
   sub('if(index===i)return','heritage(i,opacity);if(index===i)return')
   // Keep the original continuous camera path. The optional detour sits
   // between the arena and the footer, with a scroll exit in either direction.
   sub('function go(i){',`function go(i){
    window.endSpecial?.()
    window.showCiljuge=i===19
    if(window.showCiljuge)i=17.5
    `)
   sub('function scroll(){goal=Math.max(0,Math.min(18,18*scrollY/max()));if(ready',`function scroll(){
    if(window.historyMill||window.freeTour)return
    goal=Math.max(0,Math.min(18,18*scrollY/Math.max(1,max())))
    window.showCiljuge=Math.abs(goal-17.5)<.17
    const select=$('#places select')
    const target=window.showCiljuge?19:Math.round(goal)
    if(select&&+select.value!==target)select.value=target
    if(ready`)
   sub('const prev=()=>go(Math.ceil(goal-.01)-1)','const prev=()=>go(window.showCiljuge?17:goal>17.98?19:goal<.01?18:Math.ceil(goal-.01)-1)')
   sub('const next=()=>go(goal>17.98?0:Math.floor(goal+.01)+1)','const next=()=>go(window.showCiljuge?18:goal>17.98?0:goal>=16.99?19:Math.floor(goal+.01)+1)')
   sub('&camera=first&time=19:42','&camera=first&tourOnly=1&time=19:42')
   sub("get('gpu'):''","get('gpu'):matchMedia('(pointer: coarse), (max-width: 760px)').matches?'&gpu=compact':''")
   sub("url.searchParams.set('recover','1')","url.searchParams.set('recover','1');url.searchParams.set('gpu','compact');watchCity()")
   sub("window.failed=()=>{",`let cityTimeout
    function watchCity(){
     clearTimeout(cityTimeout)
     cityTimeout=setTimeout(()=>{if(!ready)window.failed()},60000)
    }
    watchCity()
    window.failed=()=>{
     clearTimeout(cityTimeout)
     ready=0
     heritage(0,0)
     `)
   sub('onclick="location.reload()"','onclick="const u=new URL(location.href);u.searchParams.set(&quot;gpu&quot;,&quot;compact&quot;);location.replace(u)"')
   sub('window.phase=(stage,fraction)=>{','window.phase=(stage,fraction)=>{if(!ready)watchCity();')
   sub('ready=sceneTime()', 'clearTimeout(cityTimeout);ready=sceneTime();window.launchPhase?.(100)')
   sub("return location.assign('/igra')","return visitCurrent()")
   sub("const destination=({","const destination=/^#stop-(?:[0-9]|1[0-9])$/.test(location.hash)?Number(location.hash.slice(6)):({")
   sub("if(destination&&!exploring&&goal===0)go(destination)","if(destination!==undefined&&!exploring)go(destination)")
   sub("stops.slice(0,-1).forEach(([name],i)=>{",";[...Array(18).keys(),19].forEach(i=>{const name=stops[i][0]")
   sub("Živinice 3D</h2>","Živinice 360°</h2>")
   sub("$('#walk span').textContent='Prošetaj Živinicama'","$('#walk span').textContent='Prošetaj ovdje'")
   sub("$('#sync').textContent='Synchronized'","$('#sync').textContent='Pokreni obilazak skrolanjem'")
   sub("['Vodotoranj Konjuh','Živinice','Grad između Spreče i Oskove, iz perspektive koju rijetko vidimo.'","['Vodotoranj Konjuh','Živinice 360°','Od Konjuhovog vodotornja do gradskih trgova. Skrolaj kroz grad ili izaberi mjesto na karti i prošetaj njegovim ulicama.'")
   sub("index=i\n const [place,title,desc,region]", "index=i\n if(i>0)window.worksOff?.()\n markVisit(i)\n const [place,title,desc,region]")
   sub("document.body.classList.add('ready')","document.body.classList.add('ready');markVisit(Math.max(0,index))")
   sub('paint(index===18?0:index)','paint(index===18||index<0?0:index)')
   sub("keydown',e=>{if(exploring","keydown',e=>{if(window.freeTour||window.historyMill||e.target.closest?.('input,select')||exploring")
   sub("const glassNodes=['#walk','#switch'", "const glassNodes=[null,'#switch'")
   sub("setTimeout(()=>{window.loadedCity=true},1200)", "window.loadedCity=true")
   sub('function beginWalk(){','function beginWalk(){window.worksOff?.();')
   s+='\n;'+ui
   new (require('vm').Script)(s)
  }
  return s
 }
}
