// In the optional history chapter captions follow the camera,
// including when the user changes direction faster than it can follow.
;(()=>{
 const chapters=[
  [0,'Konjuh','Povuci klizač za prikaz razvoja fabrike i prenamjene dijela zemljišta. Fazna gradnja je rekonstrukcija.','Historija fabrike'],
  [.09,'Konjuh','Nakon požara u Višći, pilana je 1908. preseljena ovdje. Na tom je mjestu izrastao kompleks za preradu drveta.','1908. · Počeci'],
  [.29,'Grad uz fabriku','U Pionirskoj su 1948. dovršene zgrada uprave i četiri stambene zgrade. Iza vodotornja nižu se proizvodne hale.','1948. · Širenje'],
  [.47,'Pet kontinenata','Sredinom osamdesetih Konjuh je zapošljavao oko 5.300 ljudi. Namještaj iz Živinica stizao je na pet kontinenata.','1985. · Izvoz'],
  [.635,'Promjena vlasnika','Konjuh 2000. prelazi u vlasništvo dioničara.','2000. · Privatizacija'],
  [.735,'Stečaj 2016.','Stečaj je otvoren 2016. I pet godina kasnije, radnici su ovdje još pravili stolove i stolice.','2016. · Konjuh'],
  [.798,'Stare hale','Urbanistički projekt iz 2021. predviđa uklanjanje dijela objekata. Redoslijed rušenja ovdje je približan.','2021. · Prenamjena'],
  [.874,'Policijska uprava','Na dijelu nekadašnjeg Konjuha 27. aprila 2026. položen je kamen temeljac za zgradu Policijske uprave.','2026. · Gradilište'],
  [.979,'Živinička kugla','Na spojevima čeličnih ploča vide se tragovi hrđe. Vodotoranj je i danas orijentir iznad nekadašnjih pogona.','Danas · Vodotoranj']
 ]
 const fx=createTimelineSound()
 function preferences(){
  try{
   const s=JSON.parse(localStorage.getItem('zv-sound')||'{}')
   fx.setVolume((s.volume??70)/100);fx.setMuted(s.on===false)
  }catch{}
 }
 preferences()
 let chapter=-1
 const era=$('#places strong')
 window.worksCaption=(p,t)=>{
  if(!window.historyMill||exploring||index>0||!ready)return
  fx.update(p,{industrial:rampUp(t/.4)*rampUp((1-t)/.33)})
  const next=chapters.findLastIndex(row=>p>=row[0])
  if(next===chapter)return
  chapter=next
  const [,title,desc,region]=chapters[next]
  document.body.classList.toggle('works',next!==0)
  era.textContent=next>0&&next<chapters.length-1?region.slice(0,4):next===0?'Konjuh':'Danas'
  window.millLabel?.(era.textContent)
  $('#region').textContent=region
  $('h1').textContent=title
  $('#description').textContent=desc
 }
 function rampUp(x){return Math.min(1,Math.max(0,x))}
 window.worksOff=()=>{chapter=-1;era.textContent='Danas';document.body.classList.remove('works');fx.stop()}
 window.worksInput=e=>{
  if(!window.historyMill||exploring||$('dialog').open)return
  fx.gesture(e)
 }
 for(const name of ['wheel','pointerdown','touchmove','keydown'])addEventListener(name,window.worksInput,{passive:true})
 addEventListener('pagehide',e=>e.persisted?fx.stop():fx.dispose())
 addEventListener('pageshow',preferences)
})()
