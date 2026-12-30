// Enabled only in a local review tab. No player display name grants access.
export function review({T,scene,cam,canvas,sky,query,snapshot,restore,pause,canMark}){
 const $=id=>document.getElementById(id)
 const dialog=$('reviewPanel'),tools=$('reviewTools'),field=$('reviewBody')
 if(location.origin!=='http://127.0.0.1:8765'||query.get('admin')!=='1')return {dialog}
 const slot='zivinice.review.device'
 let key
 try{
  key=localStorage.getItem(slot)
  if(!key){
   key=Array.from(crypto.getRandomValues(new Uint8Array(32)),n=>n.toString(16).padStart(2,'0')).join('')
   localStorage.setItem(slot,key)
  }
 }catch{tools.hidden=false;$('reviewKeys').hidden=true;$('reviewStatus').hidden=false;$('reviewStatus').textContent='Za komentare dozvoli lokalnu pohranu.';return {dialog}}
 let entries=[],pending=null,editing=null,filter='open',cooldown,busy=false
 const pins=new T.Group(),marks=new Map(),ray=new T.Raycaster()
 pins.name='Bilješke';scene.add(pins)
 function notify(msg){
  clearTimeout(cooldown);$('reviewStatus').textContent=msg;$('reviewStatus').hidden=false
  cooldown=setTimeout(()=>{$('reviewStatus').hidden=true},3700)
 }
 function pin(item){
  const label=document.createElement('canvas');label.width=128;label.height=160
  const c=label.getContext('2d')
  c.beginPath();c.arc(64,63,57,0,2*Math.PI);c.moveTo(26,99);c.lineTo(64,159);c.lineTo(102,99)
  c.fillStyle='#ffca61';c.fill()
  c.beginPath();c.arc(64,63,48,0,2*Math.PI);c.fillStyle='#102133';c.fill()
  c.fillStyle='#fff';c.font='bold 58px Arial';c.textAlign='center';c.textBaseline='middle'
  c.fillText(String(item.number),64,67,82)
  const map=new T.CanvasTexture(label);map.colorSpace=T.SRGBColorSpace
  const sprite=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false,depthTest:true,toneMapped:false,fog:false}))
  sprite.center.set(.5,.01);sprite.position.fromArray(item.point)
  sprite.userData.anchor=sprite.position.clone();sprite.userData.note=item.id
  sprite.renderOrder=24;pins.add(sprite);marks.set(item.id,sprite)
 }
 const state=o=>o.done?'done':o.tackled?'tackled':'open'
 const labels={open:'Otvoreno',tackled:'Djelimično',done:'Završeno'}
 function sync(){
  const open=entries.filter(note=>state(note)==='open')
  $('noteCount').textContent=open.length
  const active=new Set(open.map(e=>e.id))
  for(const [id,m] of marks)if(!active.has(id)){
   m.material.map.dispose();m.material.dispose();m.removeFromParent();marks.delete(id)
  }
  for(const item of open)if(!marks.has(item.id))pin(item)
 }
 async function send(action,values={}){
  if(busy)return false
  busy=true;$('saveNote').disabled=true;$('reviewError').textContent=''
  try{
   const res=await fetch('/review',{method:'POST',headers:{'Content-Type':'application/json','X-Review-Key':key},body:JSON.stringify({...values,action}),cache:'no-store'})
   if(!res.ok)throw Error(res.status===403?'Ovaj preglednik nema pristup privatnim komentarima.':res.status===409?'Komentar je promijenjen u drugoj kartici. Otvori listu ponovo.':'Server nije prihvatio zahtjev. Provjeri lokalni server i pokušaj ponovo.')
   entries=await res.json();sync();return true
  }catch(e){if(dialog.open)$('reviewError').textContent=e.message;else notify(e.message);return false}
  finally{busy=false;$('saveNote').disabled=false}
 }
 function open(title,meta,list){
  pause()
  if(document.pointerLockElement)document.exitPointerLock()
  $('reviewTitle').textContent=title;$('reviewMeta').textContent=meta
  $('editNote').hidden=list;$('reviewLibrary').hidden=!list;$('reviewError').textContent=''
  if(!dialog.open)dialog.showModal()
 }
 const meta=o=>[o.street||o.mode,o.subject,Math.round(o.point[0])+' m E / '+Math.round(-o.point[2])+' m N'].filter(Boolean).join(' · ')
 function editor(item){
  editing=item;open(item?'Komentar #'+item.number:'Novi komentar',meta(item||pending),false)
  field.value=item?.text||'';field.focus()
 }
 function aim(ndc=new T.Vector2()){
  if(busy||!canMark()||dialog.open)return
  // Pick exactly once on demand. Do not raycast the complete city each frame.
  ray.setFromCamera(ndc,cam);ray.camera=cam;ray.far=5600;ray.near=.2
  let hit
  scene.traverseVisible(o=>{
   if(!o.isMesh||o===sky||o.count===0)return
   const materials=Array.isArray(o.material)?o.material:null
   if(!materials&&(!o.material?.visible||o.material.depthWrite===false||o.material.alphaTest>.1))return
   if(o.isInstancedMesh&&o.count>6000)return
   if(!o.geometry?.attributes.position||o.geometry.index?.count===0)return
   const hits=ray.intersectObject(o,false)
   const h=materials?hits.find(p=>{
    const m=materials[p.face?.materialIndex]
    return m?.visible&&m.depthWrite!==false&&!(m.alphaTest>.1)
   }):hits[0]
   if(h&&(!hit||h.distance<hit.distance)){hit=h;ray.far=h.distance}
  })
  if(!hit||Math.abs(hit.point.x)>4050||Math.abs(hit.point.z)>3050||hit.point.y>3500){
   notify('Usmjeri pogled na objekat ili tlo unutar grada.');return
  }
  const r=cam.rotation
  const name=hit.object.name||hit.object.parent?.name||''
  const shot=snapshot()
  pending={...shot,eye:shot.eye||[...cam.position.toArray(),Math.atan2(-Math.sin(r.y),Math.cos(r.y)),r.x,r.z],point:hit.point.toArray(),subject:name.slice(0,120)}
  editor(null)
 }
 function rows(){
  const notes=entries.filter(o=>state(o)===filter)
  open('Komentari',labels[filter]+' · '+notes.length+' od '+entries.length+' · Samo na ovom računaru',true)
  for(const [key,title] of Object.entries(labels)){
   const tab=$(key+'Only'),selected=filter===key
   tab.classList.toggle('primary',selected);tab.setAttribute('aria-pressed',String(selected))
   tab.textContent=title+' '+entries.filter(o=>state(o)===key).length
  }
  const list=$('reviewCards');list.replaceChildren()
  if(!notes.length)list.textContent=filter==='open'?'Ciljaj detalj i pritisni B ili klikni desnom tipkom na njega.':'Nema komentara u ovoj grupi.'
  for(const o of notes){
   const card=document.createElement('article'),top=document.createElement('small'),line=document.createElement('p'),actions=document.createElement('div')
   top.textContent='#'+o.number+' · '+o.mode+' · '+(o.street||'Živinice')
   line.textContent=o.text;actions.className='reviewRow'
   const button=(name,fn)=>{
    const b=document.createElement('button');b.type='button';b.textContent=name;b.onclick=fn;actions.append(b);return b
   }
   button('Vrati kadar',()=>{dialog.close();restore(o)}).className='primary'
   button('Uredi',()=>editor(o))
   const change=(label,action)=>button(label,async()=>{
    if(await send(action,{id:o.id,revision:o.updated||o.at}))rows()
   })
   if(state(o)!=='open')change('Ponovo otvori','reopen')
   if(state(o)==='open')change('Djelimično','tackled')
   if(!o.done)change('Završi','done')
   card.append(top,line)
   if(o.progress){
    const detail=document.createElement('div');detail.className='reviewProgress'
    detail.textContent=o.progress;card.append(detail)
   }
   card.append(actions);list.append(card)
  }
 }
 async function list(){
  if(busy)return
  rows()
  if(await send('list')&&dialog.open&&!$('reviewLibrary').hidden)rows()
 }
 $('editNote').onsubmit=async e=>{
  e.preventDefault()
  const text=field.value.trim()
  if(!text||busy)return
  const ok=await send(editing?'edit':'add',editing?{text,id:editing.id,revision:editing.updated||editing.at}:{...pending,text})
  if(ok){dialog.close();notify('Sačuvano · komentar #'+(editing||entries[0]).number)}
 }
 $('leaveReview').onclick=()=>dialog.close()
 $('showNotes').onclick=list
 $('exportNotes').onclick=()=>{
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([JSON.stringify(entries,null,2)],{type:'application/json'}));a.download='Zivinice-komentari.json'
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),8000)
 }
 for(const name of Object.keys(labels))$(name+'Only').onclick=()=>{filter=name;rows();dialog.scrollTop=0}
 $('makeNote').onclick=()=>aim();$('listNotes').onclick=list
 let pressed
 canvas.addEventListener('pointerdown',e=>{pressed=[e.clientX,e.clientY]})
 canvas.addEventListener('click',e=>{
  if(!pressed||!pins.visible||!canMark()||document.pointerLockElement||Math.hypot(pressed[0]-e.clientX,pressed[1]-e.clientY)>5)return
  const rect=canvas.getBoundingClientRect()
  const p=new T.Vector2((e.clientX-rect.left)*2/rect.width-1,1-(e.clientY-rect.top)*2/rect.height)
  ray.setFromCamera(p,cam);ray.far=5600
  const target=ray.intersectObjects(pins.children.filter(m=>m.visible),false)[0]
  const item=target&&entries.find(r=>r.id===target.object.userData.note)
  if(item)editor(item)
 })
 canvas.addEventListener('contextmenu',e=>{
  if(!canMark()||tools.hidden)return
  e.preventDefault()
  if(document.pointerLockElement)return aim()
  const r=canvas.getBoundingClientRect()
  const p=new T.Vector2((e.clientX-r.left)*2/r.width-1,1-(e.clientY-r.top)*2/r.height)
  const {optics,mode}=snapshot()
  if(optics&&mode!=='FPV')p.multiplyScalar(1+.104*(mode==='Auto'?.25:1)*(p.lengthSq()*.25-.5))
  aim(p)
 })
 dialog.addEventListener('keydown',e=>{
  if(e.key==='Enter'&&e.ctrlKey&&e.target===field){e.preventDefault();$('editNote').requestSubmit()}
 })
 addEventListener('keydown',e=>{
  if(tools.hidden||e.ctrlKey||e.altKey||e.metaKey||e.repeat||dialog.open||!canMark())return
  if(e.code==='KeyB'){e.preventDefault();aim()}
  if(e.code==='KeyL'){e.preventDefault();list()}
 })
 tools.hidden=false
 send('activate').then(ok=>{
  if(!ok){$('reviewKeys').hidden=true;$('reviewAim').hidden=true;return}
  const requested=entries.find(o=>o.number===Number(query.get('note')))
  if(requested)restore(requested)
 })
 return {dialog,tick(){
  pins.visible=!document.body.classList.contains('cinema')&&!document.body.classList.contains('compare')
  if(!pins.visible)return
  for(const m of marks.values()){
   const anchor=m.userData.anchor,d=anchor.distanceTo(cam.position)
   m.visible=d<Math.max(260,cam.position.y*3)
   if(m.visible){
    // Move the billboard slightly towards the eye on its sightline. The tip
    // still projects onto the saved point, and walls cannot cut the badge in half.
    const s=Math.max(.08,2*d*Math.tan(cam.fov*Math.PI/360)*36/canvas.clientHeight)
    m.position.copy(anchor).lerp(cam.position,Math.min(.09,s*.62/Math.max(d,.01)))
    m.scale.set(s*.8,s,1)
   }
  }
 }}
}
