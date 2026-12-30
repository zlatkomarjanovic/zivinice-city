// Gallery exhibits use the same geometry as the city. Keep asset transforms
// relative to each other when combining the base export with detail layers.

export function landmarks({T,scene,kit,D,exportParts,omega,ground}){
 const list=[]
 const add=(id,title,build,tag='Živinice')=>list.push([title,tag,build,null,id])
 const group=(...items)=>{
  const g=new T.Group()
  for(const item of items.flat()){
   const o=typeof item==='string'?scene.getObjectByName(item):item
   if(o)g.add(o.clone())
  }
  return g
 }
 const section=(key,first,last)=>{
  const i=D.parts.findIndex(([k])=>k===key)
  if(i<0)return []
  return exportParts.slice(i+first,i+last+1).filter(Boolean)
 }
 for(const [id,label] of [['kapelica','Kapelica sv. Ante Padovanskoga'],['gimnazija','Gimnazija Živinice'],['mjesovita','Mješovita srednja škola'],['prva-osnovna','Prva osnovna škola'],['cvijet','Cvijet Srebrenice']]){
  add(id,label,()=>group(label,label+' · detalji'))
 }
 add('kugla','Živinička kugla',()=>group(scene.children.filter(c=>c.name==='Živinička kugla')))
 if(kit.has('landmark_bezistan'))add('bezistan','Bezistan',()=>kit.get('landmark_bezistan'))
 add('bingo','TC Bingo Živinice',()=>group(section('bingoGreen',-10,2)))
 add('elvisa','Elvisa Trend',()=>group('ELVISA TREND · Dubravska'))
 if(omega)add('omega','TC Omega',()=>group(omega),'Bulevar · Sinsay')
 add('markanova','Zgrada na Markanovoj stanici',()=>group('Markanova stanica'))
 add('oslobodjenja','Zgrada kod Islamskog centra',()=>{
  const block=group('Oslobođenja 238953781')
  // The city supplies the shell via a combined mesh. Reconstruct just this
  // outline below its cornice, including the courtyard-facing elevations.
  const p=D.blocks.find(b=>b[1]===238953781)[0]
  const y=ground(...[0,1].map(i=>p.reduce((v,q)=>v+q[i]/p.length,0)))
  const shape=new T.Shape(p.map(([x,z])=>new T.Vector2(x,-z)))
  const shell=new T.ExtrudeGeometry(shape,{depth:15.37,bevelEnabled:false})
  shell.rotateX(-Math.PI/2);shell.translate(0,y-.25,0)
  const mesh=new T.Mesh(shell,[new T.MeshStandardMaterial({color:0x706965}),new T.MeshStandardMaterial({color:0xc3ad8e})])
  block.add(mesh)
  const cube=new T.BoxGeometry(),panes=new T.MeshStandardMaterial({color:0x47606c,roughness:.29,metalness:.37})
  const pieces=[]
  for(let i=22;i<p.length;i++){
   const [x,z]=p[i],[a,b]=p[(i+1)%p.length],r=Math.atan2(b-z,a-x),len=Math.hypot(a-x,b-z),n=Math.floor(len/3.3)
   for(let j=0;j<n;j++)for(let f=0;f<5;f++){
    const u=(j+.5)*len/n
    const m=new T.Matrix4().makeRotationY(-r).scale(new T.Vector3(1.61,1.62,.1))
    m.setPosition(x+u*Math.cos(r),y+1.64+3.05*f,z+u*Math.sin(r));pieces.push(m)
   }
  }
  const glass=new T.InstancedMesh(cube,panes,pieces.length)
  pieces.forEach((m,i)=>glass.setMatrixAt(i,m));block.add(glass)
  return block
 },'Oslobođenja · poslovna arkada')
 add('konjuh','Konjuh · kotlovnica i dimnjak',()=>group(section('kilnSoot',-16,0),'Konjuh · kotlovnica i dimnjak'))
 add('industrija','Industrijska zona Konjuh',()=>group(section('tankRib',-97,-4),scene.children.filter(c=>c.name.startsWith('Konjuh · '))))
 const hotel=scene.children.find(o=>o.name.startsWith('Hotel Konjuh · '))
 if(hotel)add('hotel-konjuh',hotel.name,()=>group(hotel))
 add('stanica','Željeznička stanica',()=>group('Željeznička stanica Živinice'))
 add('bkc','BKC i Gradska dvorana',()=>group('BKC · Gradska dvorana · Ljetna scena','BKC · detalji'))
 for(const o of scene.children.filter(o=>o.name.startsWith('Benzinska pumpa | '))){
  add(o.name.includes('OptiMax')?'hifa':null,o.name.split(' | ')[1],()=>group(o),'Benzinske pumpe')
 }
 return list
}
