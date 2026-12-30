export function socialHud(net,{can,release,resume,locked}){
 const box=document.createElement('section')
 box.id='roomChat'
 box.innerHTML='<div role="log"></div><button type="button">Enter · Razgovor</button><form hidden><select aria-label="Kanal"></select><select aria-label="Posjetilac"></select><input maxlength="220" autocomplete="off" placeholder="Napiši poruku"><button>Pošalji</button></form><aside hidden></aside>'
 document.body.append(box)
 const [log,open,form,menu]=box.children,[channel,person,input]=form.elements
 const labels={global:'Svi',local:'Blizu',party:'Grupa',whisper:'Šapat'}
 for(const [id,label] of Object.entries(labels))channel.add(new Option(label,id))
 let invite='',members=[]
 function recipients(){
  const id=person.value;person.replaceChildren()
  for(const p of net.peers.values())person.add(new Option(p.name,p.id))
  if(net.peers.has(id))person.value=id
  person.hidden=channel.value!=='whisper'
 }
 function close(back=true){form.hidden=menu.hidden=true;open.hidden=false;input.blur();if(back)resume()}
 function button(text,act){
  const b=document.createElement('button');b.textContent=text;b.type='button';b.onclick=act;menu.append(b)
 }
 function edit(id){
  release();open.hidden=true;menu.hidden=form.hidden=false;menu.replaceChildren()
  if(id)channel.value='whisper'
  recipients();if(id)person.value=id;input.focus()
  if(id)button('Pozovi u grupu · '+net.peers.get(id).name,()=>{net.social({op:'invite',to:id});close()})
  if(invite)button('Prihvati poziv · '+(net.peers.get(invite)?.name||''),()=>{net.social({op:'accept',to:invite});invite='';close()})
  if(members.length)button('Napusti grupu',()=>{net.social({op:'leave'});close()})
  button('Zatvori',()=>close())
 }
 channel.onchange=recipients;open.onclick=()=>edit()
 form.onsubmit=e=>{e.preventDefault();if(input.value.trim())net.social({op:'chat',channel:channel.value,to:person.value,text:input.value});input.value='';close()}
 function status(){
  box.hidden=!net.online;document.body.classList.toggle('inRoom',net.online)
  if(!net.online){close(false);members=[];invite='';log.replaceChildren();input.value=''}
  else if(!form.hidden)recipients()
 }
 status();net.on('status',status)
 net.on('social',m=>{
  if(m.group){members=m.group;open.textContent='Enter · Razgovor'}
  if(m.invite){invite=m.invite;open.textContent='Enter · Poziv u grupu';setTimeout(()=>{if(invite===m.invite){invite='';open.textContent='Enter · Razgovor'}},30000)}
  const line=document.createElement('div')
  line.textContent=[labels[m.channel],m.name,m.to&&'→ '+m.to,m.text].filter(Boolean).join(' · ')
  log.append(line);if(log.children.length>35)log.firstChild.remove()
  log.scrollTop=log.scrollHeight
 })
 window.addEventListener('keydown',e=>{
  if(box.hidden)return
  if(!form.hidden){
   e.stopImmediatePropagation()
   if(e.key==='Escape'){e.preventDefault();close()}
   return
  }
  if(e.key==='Enter'&&can()&&!e.repeat){e.preventDefault();e.stopImmediatePropagation();edit()}
 },true)
 window.addEventListener('mousedown',e=>{
  if(e.button!==2||box.hidden||!can())return
  const x=locked()?innerWidth/2:e.clientX,y=locked()?innerHeight/2:e.clientY
  for(const t of document.querySelectorAll('.netTag:not([hidden])')){
   const b=t.getBoundingClientRect()
   if(x<b.left-6||x>b.right+6||y<b.top-6||y>b.bottom+Math.min(120,innerHeight*.13)||!net.peers.has(t.dataset.peer))continue
   e.preventDefault();e.stopImmediatePropagation();edit(t.dataset.peer);return
  }
 },true)
}
