import {landmarks} from './landmark-gallery.js'
import {vehicle} from './vehicle.js'
import {m4} from './m4.js'
import {playerCar} from './player-car.js'

// Inspection mode reuses the game's canvas, decoder, 3D models and GPU.
export function library(city,renderer,kit,invalidate){
 const {T,scene,centre,kit:assets}=city
 const $=id=>document.getElementById(id)
 const studio=new T.Scene(),camera=new T.PerspectiveCamera(32,1,.02,220)
 const stage=new T.Group(),rig=new T.Group()
 studio.environment=scene.environment;studio.environmentIntensity=.85
 studio.background=new T.Color(0x17202b)
 studio.fog=new T.FogExp2(0x17202b,.039)
 const sun=new T.DirectionalLight(0xfff0d2,3.74)
 sun.position.set(4,9,6);sun.castShadow=true
 sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.006;sun.shadow.bias=-.00018
 Object.assign(sun.shadow.camera,{left:-5,right:5,bottom:-5,top:5,near:1,far:25})
 sun.shadow.camera.updateProjectionMatrix()
 const rim=new T.DirectionalLight(0x9bcdff,2.56);rim.position.set(-3,4,-7)
 const softbox=new T.DirectionalLight(0xfff5df,1.85)
 studio.add(softbox)
 studio.add(new T.HemisphereLight(0xcbddff,0xe2cab8,1.7),sun,rim,stage,rig)
 const floor=new T.Mesh(new T.CircleGeometry(70,100),new T.MeshStandardMaterial({color:0x151d26,roughness:.76}))
 floor.rotation.x=-Math.PI/2;floor.position.y=-.17;floor.receiveShadow=true;studio.add(floor)
 const plinth=new T.Mesh(new T.CylinderGeometry(3.46,3.51,.162,128),new T.MeshStandardMaterial({color:0x485665,metalness:.34,roughness:.52}))
 plinth.receiveShadow=true;plinth.position.y=-.085;stage.add(plinth)
 const ring=new T.Mesh(new T.RingGeometry(3.347,3.36,160),new T.MeshBasicMaterial({color:0xefbd61}))
 ring.rotation.x=-Math.PI/2;stage.add(ring)
 const source=name=>scene.getObjectByName(name).clone()
 // Landmarks rebuilt as kit assets replace their old entries here, so the
 // library shows the same model that stands in the city.
 const hero='landmark_islamski_centar',rebuilt=!!assets?.has(hero)
 const meshes=[
  ['Crkva sv. Ivana Krstitelja','Crkva i zvonik',()=>{
   const root=source('Crkva sv. Ivana Krstitelja')
   for(const key of ['Župno dvorište','Župni dvor','Dnevna svjetlost','Vjernici','Božić'])root.getObjectByName(key)?.removeFromParent()
   return root
  }],
  ['Islamski centar','Džamija i poslovni dio',()=>{if(rebuilt)return assets.get(hero);const root=new T.Group();for(const o of centre)root.add(o.clone());return root}],
  ['ŽFBiH 661','Dizel lokomotiva',()=>source('ŽFBH 661')],
  ['BMW M3 (E46)','Vozilo igrača',()=>playerCar().root],
  ['BMW M4','Vozilo igrača',()=>m4().root],
  ...[['golf2','VW Golf II',0xa3362e],['golf6','VW Golf VI',0x4b6576],['golf7','VW Golf VII',0xf6f4ed],
    ['passat','VW Passat',0x375b72],['tiguan','VW Tiguan',0xacadaf],['x1','BMW X1',0x303442],
    ['x6','BMW X6',0x2d353c],['q5','Audi Q5',0x96a1aa],['q8','Audi Q8',0x3e434a],
    ['italia','Ferrari 458 Italia',0xb81516],['huracan','Lamborghini Huracán',0xf1a017],
    ['police','Policija',0xf8f8f6]].map(([key,name,c])=>[name,'Vozila',()=>vehicle(T,key,c)]),
  ['Božićna jelka','Župa sv. Ivana',()=>{const tree=source('Božićna jelka');tree.position.set(0,0,0);return tree}],
  ['Župni dvor','Župa sv. Ivana',()=>source('Župni dvor')],
  ...Object.entries({bench:'Klupa',skip:'Kontejner',bin:'Korpa'}).map(([key,name])=>[name,'Ulična oprema',()=>new T.Mesh(kit[key],new T.MeshStandardMaterial({vertexColors:true,roughness:.68}))]),
  ...landmarks(city),
  // Production assets from the shared kit, the same objects placed in the city.
  ...(assets?assets.library().map((row,i)=>[...row,null,assets.entries[i].id]).filter(row=>row[4]!==hero&&row[4]!=='landmark_bezistan'):[])
 ]
 let item=null,angle=.66,tilt=.31,zoom=1,level=0,playing=true,hold=null,active=false,mode=0
 const options=$('modelList'), search=$('findModel')
 const slug=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('đ','d').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')
 const ids=new Map(),aliases={bazistan:'bezistan',church:'crkva',chapel:'kapelica',mosque:'islamski-centar',gymnasium:'gimnazija',fir:'bozicna-jelka'}
 const isWeb=/^https?:$/.test(location.protocol)
 const direct=()=>/^\/lib\/?$/.test(location.pathname)||new URLSearchParams(location.search).get('library')==='1'
 const originalTitle=document.title
 const cache=new Map()
 function writeRoute(push=false){
  if(!isWeb)return
  const u=new URL(location.href)
  u.pathname=active?'/lib':'/'
  u.searchParams.delete('library')
  if(active)u.searchParams.set('model',meshes[+options.value][4])
  else u.searchParams.delete('model')
  history[push?'pushState':'replaceState'](null,'',u)
 }
 // Group the list by category so a large production library stays browsable.
 const shelves=new Map()
 for(const [i,[title,label]] of meshes.entries()){
  let key=slug(meshes[i][4]||['crkva','islamski-centar','lokomotiva'][i]||title)
  if(ids.has(key))key+='-'+i
  meshes[i][4]=key;ids.set(key,i)
  const shelf=label.split(' · ')[0]
  if(!shelves.has(shelf)){
   const group=document.createElement('optgroup');group.label=shelf
   shelves.set(shelf,group);options.append(group)
  }
  shelves.get(shelf).append(new Option(title,String(i)))
 }
 const opts=[...options.options].sort((a,b)=>Number(a.value)-Number(b.value))
 function filter(){
  const q=slug(search.value)
  const key=aliases[q]||q
  for(const o of opts){
   const row=meshes[+o.value]
   o.hidden=!!q&&!slug(row[0]+' '+row[1]+' '+row[4]).includes(key)
  }
  for(const group of shelves.values())group.hidden=[...group.children].every(o=>o.hidden)
  const first=opts.find(o=>!o.hidden)
  $('noModel').hidden=!!first
  if(first&&opts[+options.value]?.hidden)choose(+first.value)
 }
 search.oninput=filter
 function step(n){
  let i=+options.value
  for(let k=0;k<meshes.length;k++){
   i=(i+n+meshes.length)%meshes.length
   if(!opts[i].hidden)return choose(i)
  }
 }
 function choose(index){
  const id=(index+meshes.length)%meshes.length
  const row=meshes[id]
  options.value=String(id);$('series').textContent=String(id+1).padStart(2,'0')+' / '+meshes.length+'     '+row[1]
  document.title=row[0]+' · Živinice 3D'
  if(active)writeRoute()
  if(item)rig.remove(item)
  if(!row[3]){
   const model=row[2]()
   if(id===0||id===2){model.position.set(0,0,0);model.rotation.set(0,0,0)}
   const remove=[]
   model.traverse(o=>{
    if(o.name==='Fuel LOD1'||o.isLight||o.isSprite)remove.push(o)
    o.visible=true
    if(o.isMesh){o.receiveShadow=true;o.castShadow=true}
   })
   for(const o of remove)o.removeFromParent()
   model.updateMatrixWorld(true)
   row[3]=model
  }
  cache.delete(id);cache.set(id,row)
  if(cache.size>8){
   const oldest=cache.keys().next().value,old=cache.get(oldest)
   old[3].traverse(o=>{if(o.isInstancedMesh)o.dispose()})
   old[3]=null;cache.delete(oldest)
  }
  item=row[3]
  rig.position.set(0,0,0);rig.scale.setScalar(1);rig.updateMatrixWorld(true);rig.add(item)
  const box=new T.Box3().setFromObject(item),size=box.getSize(new T.Vector3()),mid=box.getCenter(new T.Vector3())
  const factor=Math.min(5.4/Math.hypot(size.x,size.z),3.94/size.y)
  level=size.y*factor*.465
  rig.scale.setScalar(factor);rig.position.set(-mid.x*factor,-box.min.y*factor,-mid.z*factor)
  angle=({hifa:1.61,bingo:1.72,omega:1.75,konjuh:-2.13,industrija:2.22,oslobodjenja:-2.51})[row[4]]??(id===0?-.31:id===1?1.17:id===2?-.97:id<16?2.55:.63)
  tilt=id===0?.135:id===1?.356:.222;zoom=id===0?1.024:1;
  if(id===0)level=size.y*factor*.507
  if(row[1]==='Benzinske pumpe')angle=item.children[0].rotation.y-.58
  if(row[4]==='industrija')tilt=.58
  if(row[4]==='bingo')tilt=.19
  if(!item.children.length&&!item.isMesh||!Number.isFinite(factor))throw Error('Missing geometry '+row[0])
  renderer.shadowMap.needsUpdate=true
 }
 function open(){
  if(active)return
  const key=slug(new URLSearchParams(location.search).get('model')||'')
  const i=ids.get(aliases[key]||key)
  if(i!==undefined)options.value=String(i)
  search.value='';filter()
  playing=false;$('spin').textContent='Pokreni'
  if(!direct()&&isWeb)history.pushState(null,'',location.href)
  document.exitPointerLock?.();mode=renderer.toneMapping;renderer.toneMapping=T.ACESFilmicToneMapping
  active=true;document.body.classList.add('studio');$('gallery').hidden=false;choose(+options.value)
 }
 window.addEventListener('popstate',()=>{if(direct())open();else if(active)close()})
 function close(){
  active=false;document.title=originalTitle;writeRoute();hold=null;renderer.toneMapping=mode
  document.body.classList.remove('studio');$('gallery').hidden=true
  document.activeElement.blur();invalidate()
 }
 const surface=$('orbitPad')
 surface.onpointerdown=e=>{surface.setPointerCapture(e.pointerId);hold=[e.clientX,e.clientY]}
 surface.onpointermove=e=>{
  if(!hold)return
  angle-=(e.clientX-hold[0])*.009;tilt=T.MathUtils.clamp(tilt+(e.clientY-hold[1])*.007,.022,1.48)
  hold=[e.clientX,e.clientY];playing=false;$('spin').textContent='Pokreni'
 }
 surface.onlostpointercapture=()=>hold=null
 function magnify(k){zoom=T.MathUtils.clamp(zoom*k,.31,1.81)}
 surface.onwheel=e=>{e.preventDefault();magnify(Math.exp(e.deltaY*.001))}
 $('getCloser').onclick=()=>magnify(.84);$('getFurther').onclick=()=>magnify(1.19)
 $('spin').onclick=()=>{playing=!playing;$('spin').textContent=playing?'Pauza':'Pokreni'}
 $('galleryExit').onclick=close;$('models').onclick=open
 $('modelBack').onclick=()=>step(-1);$('modelNext').onclick=()=>step(1)
 window.addEventListener('keydown',e=>{
  if(!active||e.target===search||e.target===options)return
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();step(e.key==='ArrowLeft'?-1:1)}
 })
 options.onchange=()=>choose(+options.value)
 let previousView='',idle=0
 function render(dt){
  if(playing&&!hold)angle+=dt*.174
  const view=[angle,tilt,zoom,level,options.value,innerWidth,innerHeight].join('/')
  // A stationary exhibit needs only occasional redraws for asynchronously arriving textures.
  idle+=dt
  if(view===previousView&&idle<.24&&!renderer.shadowMap.needsUpdate)return
  previousView=view;idle=0
  const aspect=innerWidth/innerHeight
  if(camera.aspect!==aspect){camera.aspect=aspect;camera.updateProjectionMatrix()}
  const distance=Math.max(10.8,10.45/aspect)*zoom
  camera.position.set(Math.sin(angle)*Math.cos(tilt)*distance,level+Math.sin(tilt)*distance,Math.cos(angle)*Math.cos(tilt)*distance)
  softbox.position.copy(camera.position).normalize().add(new T.Vector3(-.42,.5,.08))
  camera.lookAt(0,level,0)
  renderer.render(studio,camera)
 }
 return {get active(){return active},open,close,render}
}
