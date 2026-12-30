const heritage=(()=>{
 stops.push(['Industrijska zona Ciljuge','Ciljuge','Između proizvodnih hala otvaraju se servisna dvorišta i široki prilazi za kamione.','Industrijska zona'])
 $('header').insertAdjacentHTML('afterbegin','<div id="places"><strong>Danas</strong><select aria-label="Izaberi znamenitost"></select><a id="timeJump" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4v5h5M3.5 9a9 9 0 1 1 .5 7M12 7v5l3.5 2"/></svg><span>3D</span></a><button aria-label="Prethodna lokacija">‹</button><button aria-label="Sljedeća lokacija">›</button></div>')
 const epochs=[
  ['grad','Panorama Živinica'],['kugla','Vodotoranj Konjuh',[0,18]],['konjuh','Fabrika Konjuh',[14]],
  ['bulevar','Bulevar Nesiba Malkića',[7,8]],['gradska','Gradska uprava',[12]],
  ['dzamija','Islamski centar',[9,10]],['crkva','Crkva sv. Ivana Krstitelja',[3,4]],['kapelica','Kapelica sv. Ante',[2]],
  ['prva','Prva osnovna škola',[1]],['druga','Druga osnovna škola'],['gimnazija','Gimnazija'],['mjesovita','Mješovita srednja škola']
 ]
 const epochAt=[],jump=$('#timeJump'),href=id=>'/igra?historija='+id
 for(const row of epochs)for(const i of row[2]||[])epochAt[i]=row
 function rememberStop(e){
  if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.button>0)return
  if(ready&&index>=0)history.replaceState(history.state,'','#stop-'+index)
 }
 jump.onclick=rememberStop
 $('#timelines').onclick=()=>{
  const panel=$('#panel')
  panel.innerHTML='<h2>Živinice kroz vrijeme</h2><p>Odaberi mjesto pa pomjeri klizač kroz godine u 3D prikazu.</p><nav id="timeList" aria-label="Historija po lokacijama"></nav>'
  const list=$('#timeList')
  const mill=document.createElement('button')
  mill.textContent='Izgradnja i preobrazba Konjuha'
  mill.onclick=()=>window.openMill()
  list.append(mill)
  for(const row of epochs){
   const link=document.createElement('a')
   link.href=href(row[0]);link.textContent=row[1];link.onclick=rememberStop
   if(row===epochAt[index])link.setAttribute('aria-current','location')
   list.append(link)
  }
  $('dialog').showModal()
 }
 let currentEpoch=null
 function showJump(i,opacity){
  const row=ready&&(opacity>.58||i===18)?epochAt[i]||null:null
  if(currentEpoch===row)return
  currentEpoch=row;jump.hidden=!row
  if(!row)return
  jump.href=href(row[0]);jump.title=row[1]+' kroz vrijeme u 3D prikazu'
  jump.setAttribute('aria-label',jump.title)
 }
 const select=$('#places select'), buttons=document.querySelectorAll('#places button')
 const route=[...Array(18).keys(),19,18]
 for(const i of route)select.add(new Option(stops[i][0],i))
 select.onchange=()=>go(+select.value)
 buttons.forEach((b,j)=>b.onclick=()=>j?next():prev())
 return showJump
})()
