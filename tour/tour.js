history.scrollRestoration='manual'
scrollTo(0,0)
const $=q=>document.querySelector(q)
const stops=[
 ['Vodotoranj Konjuh','Živinice','Grad između Spreče i Oskove, iz perspektive koju rijetko vidimo.','Bosna i Hercegovina'],
 ['Prva osnovna škola','Vladimir Nazor','Generacije Živiničana pamte Prvu osnovnu po imenu Vladimir Nazor. Odavde je do kapelice samo nekoliko minuta pješice.','Prva osnovna škola'],
 ['Kapelica sv. Ante','Kapelica sv. Ante','Iza svijetle ograde u Prvoj ulici dva reda tuja vode do kapelice sv. Ante Padovanskog. S ulice se iznad njenog pročelja vidi mali zvonik.','Prva ulica'],
 ['Crkva sv. Ivana Krstitelja','Sv. Ivan Krstitelj','Župna crkva okuplja katolike Živinica na nedjeljnim misama i proslavi blagdana sv. Ivana. Prepoznaje se po zelenom krovu i odvojenom zvoniku.','Župna crkva'],
 ['Unutrašnjost crkve','Crkvena lađa','Na kraju središnjeg prolaza plavi vitraj prikazuje Isusovo krštenje na Jordanu. Na njemu je i Ivan Krstitelj, zaštitnik župe.','Pogled prema oltaru'],
 ['Spomen-park','Ljiljan','Iznad tamnih čeličnih šipki uzdiže se srebrni ljiljan. U njegovom podnožju ispisana su imena branilaca kojima je park posvećen.','Spomen-park bosanskih branilaca'],
 ['Bista Nesiba Malkića','Nesib Malkić','Uz stazu kraj Ljiljana stoji bista Nesiba Malkića. Njegovo ime nosi i gradski bulevar, sljedeća stanica ove šetnje.','Spomen-park'],
 ['Bulevar Nesiba Malkića','Bulevar Nesiba Malkića','Između izloga i bašti kafića ostaje širok prostor za šetnju. Ovdje se put do centra lako pretvori u susret s nekim poznatim.','Gradsko šetalište'],
 ['Plava fontana','Plava fontana','Plave i zlatne trake prate lukove iznad vode. Fontana je jedan od orijentira na pješačkom putu prema Islamskom centru.','Bulevar Nesiba Malkića'],
 ['Islamski centar','Islamski centar','S Bulevara se vide velika kupola i dvije munare. Do glavnog ulaza džamije dolazi se s druge strane, preko dvorišta i širokog stepeništa.','Gradska džamija'],
 ['Unutrašnjost džamije','Pod kupolom','Zakrivljena galerija prati obod molitvenog prostora. Kroz visoke prozore svjetlost pada na redove tepiha ispod kupole.','Islamski centar'],
 ['Monte','Monte','Na uglu uz park fasada Montea prati zavoj ulice. Iza izloga i prolaza kroz ovaj blok otvara se trg s fontanom.','Alije Izetbegovića'],
 ['Gradska uprava','Gradska uprava','Stakleni ulaz spaja dva krila zgrade koju Živiničani i danas zovu Opština. Iza nje se gradske ulice otvaraju prema pješačkoj zoni.','Alije Izetbegovića'],
 ['Bosanski kulturni centar','Bosanski kulturni centar','Iza ovih vrata publika se okuplja na predstavama, izložbama i koncertima. Ljeti se program seli i na obližnju pozornicu pod otvorenim nebom.','II ulica'],
 ['Stari gater','Stari gater','Ovaj gater rezao je trupce u živiničkoj pilani još 1904. godine. S ulaza u Konjuh preseljen je uz BKC kao uspomena na generacije radnika koji su gradili grad.','Industrijska baština'],
 ['Ljetna scena','Ljetna scena','Na nekadašnjem igralištu danas se redovi sjedišta u polukrugu spuštaju do pozornice. Na poleđini je mural posvećen Dženi Brčaninoviću.','Omladinska scena'],
 ['Dženin mural','Dženo Brčaninović','Na lijevom zidu iza tribina Dženo je u narodnoj nošnji. Kraj njegovog portreta stoji poruka „Tvoj osmijeh zauvijek živi“.','Poleđina Ljetne scene'],
 ['Gradska dvorana','Gradska dvorana','Uz kulturni centar je i dom živiničkog rukometa. Kad igra Konjuh, ovdje se okupljaju generacije navijača.','Sport u Živinicama'],
 ['Povratak na vodotoranj','Vodotoranj Konjuh','Iznad krovova nekadašnjih fabričkih hala ponovo se pojavljuje Živinička kugla.','Povratak na Konjuh']
]
// Both canvases share the parent timeline. Skip lost time during shader
// compilation or tab suspension instead of jumping ahead in the orbit.
let lastStamp=document.timeline.currentTime??performance.now(),clockMs=1
window.sceneTime=()=>{
 const stamp=document.timeline.currentTime??performance.now()
 clockMs+=Math.min(46,Math.max(0,stamp-lastStamp))
 lastStamp=stamp
 return clockMs
}
let start=1,ready=0,index=-1,goal=0,exploring=false
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
// Keep the scroll target and give the browser a chance to restore the same
// context. After a prolonged failure rebuild just the city iframe once.
let reconnect,lowMemory=false,interrupted=false
window.lostGraphics=()=>{
 if(interrupted)return
 interrupted=true
 $('#loader').textContent='Obnavljamo 3D prikaz…'
 reconnect=setTimeout(()=>{
  if(lowMemory){window.failed();return}
  lowMemory=true
  const city=$('#city'),url=new URL(city.src)
  url.searchParams.set('recover','1')
  ready=0;interrupted=false
  city.src=url.href
 },4500)
}
window.recoveredGraphics=()=>{
 if(!interrupted)return
 clearTimeout(reconnect);interrupted=false;$('#loader').textContent=''
}
window.failed=()=>{ $('#loader').innerHTML='<button onclick="location.reload()">Pokušaj ponovo</button>';document.body.classList.remove('ready') }
window.pullBack=()=>ready?1-Math.exp(-Math.max(0,sceneTime()-ready-210)/1130):0
let phase=.23
// Keep the startup orbit just off the sun even on a long first load.
// Repeatable lighting checks. Normal visits retain the live orbit.
const lightCheck=new URLSearchParams(location.search).get('lightCheck')
const checkAngles={sun:1.535,centre:4.678,roof:1.03,east:3.85}
let fixedBearing=checkAngles[lightCheck]
if(Number.isFinite(fixedBearing))addEventListener('hashchange',()=>{fixedBearing=checkAngles[location.hash.slice(1)]})
window.orbitAngle=()=>{
 if(Number.isFinite(fixedBearing))return fixedBearing
 const elapsed=(sceneTime()-start)*.001
 if(reduced)return .92
 return phase+(ready?elapsed*.053:.68*(1-Math.exp(-elapsed*.07)))
}
window.syncOrbit=a=>{phase=a;start=sceneTime()}
let frames=[],stamp=0
window.frameTime=(now,ms,detail)=>{
 if(!location.search.includes('stats'))return
 frames.push(now)
 if(!stamp)stamp=now
 if(now-stamp>1000){
  document.title=Math.round((frames.length-1)*1000/(now-frames[0]))+' FPS | '+(exploring?'Šetnja i vožnja':stops[goal>17.8?18:Math.max(0,index)][0])
  stamp=now;frames=[now]
 }
}
window.arrival=p=>{
 const i=Math.min(18,Math.round(p))
 const f=$('footer')
 f.style.transform='translateY('+100*(1-Math.min(1,Math.max(0,(p-17.4)/.6)))+'%)'
 if(p>17.3||!f.inert)measureGlass()
 f.inert=p<17.8
 const opacity=ready&&i<18?window.pullBack()*(1-Math.min(1,Math.max(0,Math.abs(p-i)-.16)/.255)):0
 $('main').style.opacity=opacity
 if(index===i)return
 index=i
 const [place,title,desc,region]=stops[i]
 $('#region').textContent=region
 $('h1').textContent=title;$('#description').textContent=desc
 document.body.classList.toggle('away',i>0)
}
const max=()=>document.documentElement.scrollHeight-innerHeight
function scroll(){goal=Math.max(0,Math.min(18,18*scrollY/max()));if(ready&&!exploring)window.routePosition=goal}
addEventListener('resize',scroll);addEventListener('scroll',scroll,{passive:true})
function go(i){$('dialog').close();scrollTo({top:Math.max(0,Math.min(i,18))*max()/18,behavior:'instant'});scroll()}
const prev=()=>go(Math.ceil(goal-.01)-1)
const next=()=>go(goal>17.98?0:Math.floor(goal+.01)+1)
$('#brand').onclick=e=>{e.preventDefault();if(exploring)leaveWalk();go(0)}
for(const item of document.querySelectorAll('[data-stop]'))item.onclick=()=>go(+item.dataset.stop)
$('#close').onclick=()=>$('dialog').close()
window.openTourMap=showMap
function showMap(){
 if($('dialog').open||exploring&&!document.body.classList.contains('playing'))return
 const panel=$('#panel')
 panel.innerHTML='<h2>Karta obilaska</h2><div class="atlas"><canvas width="680" height="720" aria-label="Položaj znamenitosti i ulica"></canvas><div class="destinations"></div></div>'
 const map=panel.querySelector('canvas'),choice=panel.querySelector('.destinations')
 const paint=i=>api().drawTourMap?.(map,i)
 stops.slice(0,-1).forEach(([name],i)=>{
  const b=document.createElement('button')
  b.textContent=name
  if(i===index&&!exploring)b.setAttribute('aria-current','location')
  b.onmouseenter=b.onfocus=()=>paint(i)
  b.onclick=()=>{
   if(exploring){
    if(!ready)return
    $('dialog').close()
    api().walkToStop(i)
    api().focus()
   }else go(i)
  }
  choice.append(b)
 })
 paint(index===18?0:index)
 map.hidden=!ready
 $('dialog').showModal()
}
$('#about').onclick=()=>{
 $('#panel').innerHTML='<h2>Živinice 3D</h2><p>Pogledi na grad u jednom letu. Koristi točkić miša, dodir ili strelice za kretanje.</p><p>Podaci karte © OpenStreetMap contributors. Lokacije i modeli su rekonstrukcije.</p><p>Dženin mural potpisuju Ela Klopić, Šejla Ramić, Umihana Jerlagić i Šaban Šerifović. <a href="https://www.facebook.com/photo/?fbid=1166760542160941" target="_blank" rel="noopener">Fotografija KUD-a Živinice</a>. Tekstura biste prema <a href="https://www.youtube.com/watch?v=eOtKJPRiXvM&amp;t=511s" target="_blank" rel="noopener">snimku Merak Video</a>.</p>'
 $('dialog').showModal()
}
addEventListener('keydown',e=>{if(exploring||$('dialog').open)return
 if(e.key==='m'||e.key==='M')showMap()
 if(e.key==='i')$('#about').click()
 if(e.key==='ArrowRight')next()
 if(e.key==='ArrowLeft')prev()})
addEventListener('cityloaded',()=>{
 if(ready)return
 window.recoveredGraphics()
 $('#loader').textContent=''
 window.syncOrbit(window.orbitAngle())
 const destination=({'#dzeno':16,'#bkc':13,'#gater':14,'#scena':15,'#dvorana':17,'#ljiljan':5,'#skola':1,'#bulevar':7})[location.hash]
 ready=sceneTime()
 document.body.classList.add('ready')
 if($('dialog').open&&$('#panel canvas')){ $('dialog').close();showMap() }
 if(destination&&!exploring&&goal===0)go(destination)
 else scroll()
 setTimeout(()=>{window.loadedCity=true},1200)
 if(exploring)beginWalk()
 else requestAnimationFrame(function confirmView(){
  if(exploring||goal>.03)return
  if(!reduced&&window.syncWave()<.93){requestAnimationFrame(confirmView);return}
  $('#sync').textContent='Synchronized'
  $('#sync').classList.add('done')
 })
})
const preferences=new URLSearchParams(location.search)
const profile=['full','compact'].includes(preferences.get('gpu'))?'&gpu='+preferences.get('gpu'):''
const temporalOption=['0','1'].includes(preferences.get('taa'))?'&taa='+preferences.get('taa'):''
$('#city').src='city.html?camera=first&time=19:42'+profile+temporalOption+(new URLSearchParams(location.search).has('cold')?'&cold':'')+(location.search.includes('stats')?'&stats&profileDraws':'')

const city=$('#city'),walk=$('#walk'),loader=$('#loader')
const api=()=>city.contentWindow
function beginWalk(){
 loader.textContent='Bulevar Nesiba Malkića'
 api().beginWalk()
}
function leaveWalk(sync=true){
 if(!exploring)return
 if(sync&&history.state?.tour){history.back();return}
 if(sync)history.replaceState(null,'','/'+location.search)
 document.title='Živinice 3D · Grad iz zraka'
 exploring=false
 document.body.classList.remove('exploring','playing')
 lastMode=undefined;$('#controls').hidden=true
 $('#walk span').textContent='Prošetaj Živinicama'
 loader.textContent=''
 if(ready)api().leaveWalk()
 scroll()
 walk.focus({preventScroll:true})
}
function openStreet(){
 if(exploring)return
 document.title='Prošetaj Živinicama · Živinice 3D'
 exploring=true
 document.body.classList.add('exploring')
 $('#walk span').textContent='Povratak na turu'
 if(ready)beginWalk()
 else loader.textContent='Učitavanje grada…'
}
walk.onclick=()=>{
 if(exploring)return leaveWalk()
 history.pushState({tour:true},'','/igra/'+location.search)
 openStreet()
}
function syncPage(){
 if(location.pathname.replace(/\/$/,'')==='/igra')openStreet()
 else leaveWalk(false)
}
addEventListener('popstate',syncPage)
syncPage()
window.phase=(stage,fraction)=>{
 if(exploring&&!ready)loader.textContent=fraction?'Učitavanje grada · '+Math.round(fraction*100)+'%':'Priprema grada…'
}
window.onStreet=()=>{
 if(!exploring)return
 loader.textContent=''
 document.body.classList.add('playing')
 $('#controls').hidden=false
 api().focus()
}
let lastMode,tip
window.driveStatus=(car,kmh,gear)=>{
 if(lastMode!==car){
  clearTimeout(tip)
  $('#switch').textContent=car?'Izađi':'Vozi'
  lastMode=car
  if(!car){
   $('#guide').textContent='WASD za hodanje · Povuci mišem za pogled'
   tip=setTimeout(()=>{if(!lastMode)$('#guide').textContent=''},6500)
  }
 }
 if(car){
  const label=kmh+' km/h · '+gear
  if($('#guide').textContent!==label)$('#guide').textContent=label
 }
}
$('#switch').onclick=()=>{api().switchVehicle();api().focus()}
