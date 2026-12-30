// The menu of the game: one window over the whole picture with ten pages. Tab opens and closes it.
// The page is in index.html, the old controls live in it with their old ids, so app.js, sound.js
// and ui.js keep their handlers. #atlas and #about were windows of their own: they still answer
// to open, showModal() and close(), but are pages now.
import {metres} from './hud-route.js'
import {weatherPage} from './hud-weather.js'
export const PAGES=['mapa','lik','igraci','igra','grafika','okolina','zvuk','komande','pristup']
const ROWS={
 grafika:[
  ['preset','Kvalitet','Mijenja sve ispod odjednom.',[['nisko','Nisko'],['srednje','Srednje'],['visoko','Visoko']]],
  ['scale','Rezolucija slike','Manje tačaka, više sličica u sekundi.',[50,100,5,'%']],
  ['auto','Automatska oštrina','Ako računar ne stiže, slika dobije manje tačaka i to piše na ekranu.',[[0,'Isključeno'],[1,'Uključeno']]],
  ['distance','Daljina prikaza','Dokle se grad crta u punom detalju i koliko sitnih predmeta stoji na ulici.',[['low','Blizu'],['standard','Srednje'],['high','Daleko']]],
  ['shadows','Sjene','Jednostavne su manje i grublje.',[[0,'Jednostavne'],[1,'Pune']],true],
  ['detail','Teksture i detalji','Štedljivo troši manje memorije grafičke kartice.',[[0,'Štedljivo'],[1,'Puno']],true],
  ['relief','Reljef podloge i zidova','Fuge, kamen, cigla, crijep i pukotine imaju pravu dubinu kad si blizu.',[[0,'Isključeno'],[1,'Uključeno']]],
  ['mirror','Odrazi u vodi i lokvama','',[[0,'Isključeno'],[1,'Uključeno']],true],
  ['smooth','Zaglađivanje ivica','',[[0,'Isključeno'],[1,'Uključeno']],true],
  ['fog','Magla i snopovi svjetla','',[[0,'Isključeno'],[1,'Uključeno']]],
  ['blur','Zamućenje pri kretanju','',[[0,'Isključeno'],[1,'Uključeno']]],
  ['plants','Trava i rastinje','Dokle oko tebe raste gusta trava.',[30,100,10,'%']],
  ['traffic','Saobraćaj','Koliko auta vozi oko tebe.',[20,100,10,'%']],
  ['people','Pješaci','Koliko ljudi hoda oko tebe.',[20,100,10,'%']],
  ['fps','Najviše sličica u sekundi','',[[0,'Bez granice'],[30,'30'],[45,'45'],[60,'60'],[90,'90'],[120,'120']]]
 ],
 igra:[['fov','Vidno polje','Dodaje ili oduzima stepene na svakoj kameri.',[-10,20,1,'°']]],
 pristup:[
  ['hud','Veličina prikaza','Mapa, trake i natpisi u igri.',[80,140,5,'%']],
  ['text','Veličina teksta','Razgovori, obavijesti i meni.',[90,140,5,'%']],
  ['contrast','Jači kontrast','Tamnija podloga iza natpisa.',[[0,'Isključeno'],[1,'Uključeno']]],
  ['calm','Mirniji prikaz','Bez treperenja i klizanja na ekranu.',[[0,'Isključeno'],[1,'Uključeno']]],
  ['north','Mala mapa','',[[0,'Okreće se s tobom'],[1,'Sjever je gore']]],
  ['map','Prikaz mape u igri','',[[0,'Sakrij'],[1,'Prikaži']]]
 ]
}
export function createMenu(settings,doc=document,win=window){
 const $=id=>doc.getElementById(id),dialog=$('gameMenu'),nav=$('menuNav'),pages=new Map([...dialog.querySelectorAll('[data-page]')].filter(e=>e.tagName==='SECTION').map(e=>[e.dataset.page,e])),tabs=new Map([...nav.querySelectorAll('button[data-page]')].map(b=>[b.dataset.page,b]))
 let page='mapa',world=null,escaped=false,choice=null
 const paints=[]
 function select(name,focus=false){
  if(!pages.has(name))return
  page=name
  for(const [k,e] of pages)e.hidden=k!==name
  for(const [k,b] of tabs){b.setAttribute('aria-selected',String(k===name));b.tabIndex=k===name?0:-1}
  dialog.dataset.now=name
  if(focus)tabs.get(name)?.focus({preventScroll:true})
  if(dialog.open)tabs.get(name)?.scrollIntoView?.({block:'nearest',inline:'nearest'})
  if(name==='mapa')win.setTimeout(()=>{if(dialog.open&&page==='mapa')world?.openMap?.()})
  refresh()
 }
 function show(name=page){
  if(!dialog.open){escaped=false;world?.leaveMouse?.();doc.body.classList.add('menuOpen');dialog.showModal()}
  select(name);tabs.get(name)?.focus({preventScroll:true})
 }
 // Rows of settings from the table above.
 for(const [where,rows] of Object.entries(ROWS)){
  const box=pages.get(where)?.querySelector('.rows');if(!box)continue
  for(const [key,title,hint,kind,later] of rows){
   const row=doc.createElement('div');row.className='row';const words=doc.createElement('div'),name=doc.createElement('b');name.textContent=title;name.id='set-'+key;words.append(name)
   if(hint||later){const small=doc.createElement('small');small.textContent=[hint,later?'Vrijedi nakon novog učitavanja.':''].filter(Boolean).join(' ');words.append(small)}
   row.append(words)
   if(typeof kind[0]==='number'){
    const [lo,hi,step,unit]=kind,r=doc.createElement('input'),o=doc.createElement('output');Object.assign(r,{type:'range',min:lo,max:hi,step});r.setAttribute('aria-labelledby',name.id)
    r.oninput=()=>settings.set(key,r.valueAsNumber);row.append(r,o);paints.push(s=>{r.value=s[key];o.textContent=(unit==='°'&&s[key]>0?'+':'')+s[key]+unit})
   }else{
    const g=doc.createElement('div');g.className='pick';g.setAttribute('role','group');g.setAttribute('aria-labelledby',name.id)
    for(const [v,label] of kind){const b=doc.createElement('button');b.type='button';b.textContent=label;b.onclick=()=>settings.set(key,v);g.append(b);paints.push(s=>b.setAttribute('aria-pressed',String(s[key]===v)))}
    row.append(g)
   }
   box.append(row)
  }
 }
 settings.listen(s=>{for(const f of paints)f(s);$('reloadRow').hidden=!settings.waiting})
 $('reloadNow').onclick=()=>win.location.reload()
 $('settingsReset').onclick=()=>settings.reset()
 for(const [k,b] of tabs)b.onclick=()=>select(k)
 // The optional catalogue is empty until its library loads.
 const models=$('models')
 if(models&&!models.hasAttribute('aria-label')&&!models.hasAttribute('aria-labelledby')&&!models.textContent.trim())models.setAttribute('aria-label','Modeli')
 // What leads out of the menu closes it.
 for(const id of ['walk','drive','fly','routeStart','photo','full','models','frame1','frame2','frame3'])$(id)?.addEventListener('click',()=>{if(dialog.open)dialog.close()})
 // Up, down: the next control. Left, right: the pages, unless a control needs them itself.
 const list=()=>[...dialog.querySelectorAll('button,input,select,a[href]')].filter(e=>!e.disabled&&e.tabIndex>=0&&e.getClientRects().length)
 win.addEventListener('keydown',e=>{
  // The character editor is an ARIA dialog, not a native dialog[open].
  // Let Tab cycle through the editor, and never steal it from chat.
  if(e.ctrlKey||e.metaKey||e.altKey||e.isComposing||doc.body.classList.contains('joining')||e.target.closest?.('#roomChat'))return
  if(e.code==='Tab'){
   const other=doc.querySelector('dialog[open]');if(other&&other!==dialog)return
   if(!dialog.open&&!world?.canOpen())return
   e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)dialog.open?dialog.close():show(e.shiftKey?'okolina':page);return
  }
  if(!dialog.open||!dialog.contains(e.target)&&e.target!==doc.body)return
  if(e.code==='Escape'){escaped=true;return}
  e.stopImmediatePropagation()
  const tag=e.target.tagName,types=/^(TEXTAREA|SELECT)$/.test(tag)||tag==='INPUT'&&e.target.type!=='range'&&e.target.type!=='checkbox'
  if(/^Arrow(Up|Down)$/.test(e.code)&&tag!=='SELECT'&&tag!=='TEXTAREA'){
   const l=list(),i=l.indexOf(doc.activeElement);l[Math.max(0,Math.min(l.length-1,i+(e.code==='ArrowDown'?1:-1)))]?.focus();e.preventDefault();return
  }
  if(types)return
  if(/^Arrow(Left|Right)$/.test(e.code)&&tag!=='INPUT'){const i=PAGES.indexOf(page);select(PAGES[(i+(e.code==='ArrowRight'?1:-1)+PAGES.length)%PAGES.length],true);e.preventDefault()}
  else if(e.code==='KeyM'){page==='mapa'?dialog.close():select('mapa',true)}
  else if(e.code==='KeyK'){page==='komande'?dialog.close():select('komande',true)}
 },true)
 dialog.addEventListener('close',()=>{pick(null);for(const id of ['atlas','about'])$(id).dispatchEvent(new win.Event('close'));world?.back?.(escaped)})
 for(const [id,name] of [['atlas','mapa'],['about','komande']])Object.defineProperties($(id),{open:{get:()=>dialog.open&&page===name},showModal:{value:()=>show(name)},close:{value:()=>{if(dialog.open)dialog.close()}}})
 // A place that was touched on the large map: a way there, or straight there.
 const card=$('choice')
 card.setAttribute('role','status')
 $('search').type='search';$('search').enterKeyHint='search'
 $('map').setAttribute('aria-label','Karta grada. Odredište možeš izabrati i iz spiska.')
 const results=$('places'),empty=doc.createElement('p')
 empty.className='quiet';empty.setAttribute('role','status');empty.hidden=true
 empty.textContent='Nema rezultata. Probaj kraći naziv.'
 results.after(empty)
 const syncPlaces=()=>{
  empty.hidden=!!results.childElementCount||!$('search').value.trim()
  for(const b of $('tabs').children)b.setAttribute('aria-pressed',String(b.classList.contains('selected')))
 }
 new win.MutationObserver(syncPlaces).observe(results,{childList:true})
 $('search').addEventListener('input',()=>{pick(null);syncPlaces()})
 $('tabs').addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return
  pick(null);syncPlaces();b.scrollIntoView({block:'nearest',inline:'nearest'})
 })
 function pick(c){
  choice=c;card.hidden=!c;if(!c)return
  $('choiceName').textContent=c.name||'Odabrana tačka';const s=world.state();$('choiceFar').textContent=metres(Math.hypot(c.x-s.x,c.z-s.z))+' od tebe'
 }
 $('choiceRoute').onclick=()=>{if(choice&&world.hud.route(choice.x,choice.z,choice.name))dialog.close()}
 $('choiceGo').onclick=async()=>{
  const c=choice,go=$('choiceGo'),route=$('choiceRoute')
  if(!c||go.disabled)return
  const task=c.go()
  if(task?.then){
   go.disabled=route.disabled=true
   go.textContent='Pripremam…'
   try{await task}finally{go.disabled=route.disabled=false;go.textContent='Idi odmah'}
  }
  if(choice===c){pick(null);if(dialog.open)dialog.close()}
 }
 const terms=[...dialog.querySelectorAll('[data-season]')]
 for(const b of terms)b.onclick=()=>{world?.season?.(b.dataset.season);refresh()}
 $('worldTime').onclick=()=>{world?.worldTime?.();refresh()}
 $('choiceOff').onclick=()=>{world.hud.route(null);refresh()}
 const outside=weatherPage(doc,win,()=>world)
 function refresh(){
  if(!world)return
  const s=world.state(),on=s.online
  $('choiceOff').hidden=!world.hud.target
  $('worldLock').hidden=!on;for(const f of dialog.querySelectorAll('fieldset[data-world]'))f.disabled=false
  for(const b of terms)b.setAttribute('aria-pressed',String(b.dataset.season===s.season))
  $('worldSky').textContent=world.sky?.()||''
  outside.paint()
  $('meName').textContent=s.name||'Gost'
  $('meCar').textContent=s.carName||'Pješke';$('mePlace').textContent=s.street
  $('meOutfit').textContent=s.outfit||'Svakodnevna odjeća'
  const box=$('playerList');box.replaceChildren()
  const line=(a,b,go)=>{const p=doc.createElement('p'),n=doc.createElement('b'),t=doc.createElement('span');n.textContent=a;t.textContent=b;p.append(n,t);if(go){const g=doc.createElement('button');g.textContent='Idi do';g.onclick=()=>{dialog.close();go()};p.append(g)}box.append(p)}
  if(on)line(s.name||'Ti','ti');for(const p of world.peers())line(p.name||'Posjetilac',(p.drive||p.driving?'vozi':'pješice')+' · '+metres(Math.hypot(p.x-s.x,p.z-s.z)),world.city.goTo&&p.id!=null?()=>world.city.goTo(p.id):null)
  if(!on)line('Samostalna šetnja','Uđi u zajednički svijet da vidiš druge.')
  else if(box.children.length<2)line('Trenutno nema drugih posjetilaca','Pozovi nekoga.')
  // The doors of the shared world (net-client.js, join-screen.js), as far as they are there.
  const net=world.net(),city=world.city,row=$('netRow'),button=(label,f)=>{const b=doc.createElement('button');b.textContent=label;b.onclick=f;row.append(b)};row.replaceChildren()
  if(net?.world&&net.mode!=='world')button('Zajednički svijet',()=>{net.world();refresh()})
  if(net?.solo&&net.mode!=='solo')button('Prošetaj samostalno',()=>{net.solo();refresh()})
  if(city.inviteLink)button('Kopiraj poziv',()=>city.inviteLink())
  const me=$('menuCharacter');if(city.join?.open&&!me.firstChild){const b=doc.createElement('button');b.textContent='Promijeni ime i lik';b.onclick=()=>{dialog.close();city.join.open(true)};me.append(b)}
 }
 win.setInterval(()=>{if(dialog.open&&page!=='mapa'&&!doc.activeElement?.closest?.('#playerList,#netRow'))refresh()},1000)
 select('mapa')
 return {show,select,pick,refresh,connect(w){world=w},get open(){return dialog.open},get page(){return page},
  // Pages whose choices are seen in the town behind them.
  get live(){return dialog.open&&(page==='okolina'||page==='grafika'||page==='pristup'||page==='igra')}}
}
