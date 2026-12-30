// Ulica Alije Izetbegovica, stretch 2 (247 to 408 m from the northern end: Oslobodjenja to Mese Selimovica).
// Owned by the alije2 workstream (ALIJE.md). Receives the city object plus
// city.street (alije-data.js). Return {places:[[name,x,z,yaw,pitch],...]}.
// Facts: ../Reference/Alije Izetbegovica/survey-2.md, data: alije-2-data.js.
import * as data from './alije-2-data.js'
import {ready,building,clear} from './street-building.js'
import {surface,strip as roadStrip} from './alije-roads.js'
import {crown} from './alije-ground.js'

// Set to false once the roads workstream draws the red/grey paver footway itself from `ground`.
const OWN_PAVING=false

export function segment(city){
 const {T,scene,ground,street}=city
 const group=new T.Group();group.name='alije-2'
 const P=(m,o)=>street.point(m,o)
 const gy=(x,z)=>ground(x,z)
 const log=(what,e)=>console.error('[alije-2] '+what+': '+(e?.stack||e))
 const stats={buildings:0,skipped:0,trees:0,props:0}
 const Y=new T.Vector3(0,1,0)

 // ---- buildings (street-building.js, generic until the builder delivers) -------------
 try{
  if(ready){
   // base-city box that stood on the kerb at 322 to 338 m east (not in reality: kiosks there are small)
   try{const fpoly=[[322,-5.8],[338,-5.8],[338,-12.5],[322,-12.5]].map(([m,o])=>{const p=P(m,o);return [p.x,p.z]});clear(city,fpoly)}catch(e){log('clear',e)}
   for(const spec of data.buildings){
    try{if(building(city,spec))stats.buildings++;else stats.skipped++}catch(e){log('building '+(spec.name||spec.id),e)}
   }
  }else stats.skipped=data.buildings.length
 }catch(e){log('buildings',e)}

 // ---- red and grey paver footway and the plaza in front of the shops -----------------
 try{
  if(OWN_PAVING){
   const mat=city.pbr.get('paver_grey',{color:'#a67a63',scale:1.5})
   mat.side=T.DoubleSide;mat.polygonOffset=true;mat.polygonOffsetFactor=-2;mat.polygonOffsetUnits=-2
   const strip=(m0,m1,o0,o1,lift=.2)=>{
    const n=Math.max(2,Math.ceil((m1-m0)/3)),pos=[],uv=[],idx=[]
    for(let i=0;i<=n;i++){
     const m=m0+(m1-m0)*i/n
     for(const o of [o0,o1]){const p=P(m,o);pos.push(p.x,gy(p.x,p.z)+lift,p.z);uv.push(m,o)}
     if(i<n){const a=i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2)}
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setIndex(idx);g.computeVertexNormals()
    const mesh=new T.Mesh(g,mat);mesh.receiveShadow=true;mesh.name='alije2-paver';return mesh
   }
   // [from, to, inner offset, outer offset]; east is negative. Side-street mouths are left open.
   const E=[[247,270,-3.7,-6],[270,300,-3.7,-14],[300,354,-3.7,-6.5],[364,408,-3.7,-6.5]]
   const W=[[247,285,3.7,6.5],[285,354,3.7,6.5],[364,408,3.7,9.5]]
   for(const [a,b,i,o] of E)group.add(strip(a,b,i,o))
   for(const [a,b,i,o] of W)group.add(strip(a,b,i,o))
   // car parks behind the west kerb: pink house forecourt and the slabs' perpendicular bays
   const lot=city.pbr.get('paver_grey',{color:'#8a8784',scale:1.5});lot.side=T.DoubleSide;lot.polygonOffset=true;lot.polygonOffsetFactor=-2
   for(const [a,b,i,o] of [[311,324,-6.5,-30]]){const m=strip(a,b,i,o,.18);m.material=lot;group.add(m)}
   for(const [a,b,i,o] of [[268,284,6.5,14],[286,346,6.5,24],[374,408,10.5,26]]){const m=strip(a,b,i,o,.18);m.material=lot;group.add(m)}
  }
 }catch(e){log('paving',e)}

 // ---- hard surfaces through the shared roads helper (flush, merged, no flicker)
 try{
  for(const a of data.aprons){
   surface(city,roadStrip(a.from,a.to,a.inner,a.outer),{type:a.surface})
  }
 }catch(e){log('surfaces',e)}

 // ---- plane trees with stone rings ----------------------------------------------------
 try{
  const names=['tree_plane_a','tree_plane_b','tree_plane_c'].filter(n=>city.kit.has(n))
  const fallback=['tree_maple_a','tree_maple_b','tree_maple_c'].filter(n=>city.kit.has(n))
  const use=names.length?names:fallback
  if(use.length){
   const heights=new Map()
   for(const n of use){const b=new T.Box3().setFromObject(city.kit.get(n));heights.set(n,Math.max(4,b.max.y-b.min.y))}
   const rows=use.map(()=>[])
   data.trees.forEach((t,i)=>{
    const k=(i*7+3)%use.length,p=P(t.metres,t.offset)
    const s=t.height/heights.get(use[k])*(.92+((i*13)%9)/50)
    rows[k].push(crown(T,p.x,gy(p.x,p.z),p.z,(i*2.399)%6.28,s))
   })
   use.forEach((n,k)=>{if(rows[k].length)group.add(city.kit.field(n,rows[k],{near:[60,160],far:520}).group)})
   stats.trees=data.trees.length
   // low ring of grey cobbles around the east plaza trees (stops 11 and 14, d about 2 m)
   // round stone rings: drawn for the whole street by alije-ground.js
   const rings=[]
   if(rings.length){
    const inst=new T.InstancedMesh(new T.CylinderGeometry(1.05,1.15,.42,18,1,false),city.pbr.get('river_stones',{color:'#8f8f8c',scale:.6}),rings.length)
    const m4=new T.Matrix4()
    rings.forEach((t,i)=>{const p=P(t.metres,t.offset);m4.makeTranslation(p.x,gy(p.x,p.z)+.34,p.z);inst.setMatrixAt(i,m4)})
    inst.castShadow=inst.receiveShadow=true;group.add(inst)
   }
  }
 }catch(e){log('trees',e)}

 // ---- props: kiosks, spheres, ad column, benches, bins ---------------------------------
 try{
  const stone=city.pbr.get('concrete',{color:'#8e8d88'})
  const spheres=data.props.filter(p=>p.type==='sphere')
  if(spheres.length){
   const inst=new T.InstancedMesh(new T.SphereGeometry(.3,16,12),stone,spheres.length),m4=new T.Matrix4()
   spheres.forEach((s,i)=>{const p=P(s.metres,s.offset);m4.makeTranslation(p.x,gy(p.x,p.z)+.46,p.z);inst.setMatrixAt(i,m4)})
   inst.castShadow=inst.receiveShadow=true;group.add(inst);stats.props+=spheres.length
  }
  const faceStreet=(p,side)=>side>0?Math.atan2(p.dz,-p.dx):Math.atan2(-p.dz,p.dx)
  for(const pr of data.props){
   const p=P(pr.metres,pr.offset),y=gy(p.x,p.z)+.16,side=pr.offset>0?1:-1
   if(pr.type==='kiosk'&&city.kit.has('shop_kiosk')){
    group.add(city.kit.place('shop_kiosk',p.x,y,p.z,faceStreet(p,side),1));stats.props++
   }else if(pr.type==='bench'&&city.kit.has('prop_bench')){
    group.add(city.kit.place('prop_bench',p.x,y,p.z,faceStreet(p,side)+Math.PI,1));stats.props++
   }else if(pr.type==='bin'&&city.kit.has('prop_bin')){
    group.add(city.kit.place('prop_bin',p.x,y,p.z,faceStreet(p,side),1));stats.props++
   }else if(pr.type==='column'){
    // Dark foot and cap, between them a drum with pasted sheets. The sheets are only colours,
    // the film does not show what they say.
    const dark=city.pbr.get('metal_painted',{color:'#2d2f33'})
    const part=(r,h,at,m)=>{const g=new T.Mesh(new T.CylinderGeometry(r,r,h,24),m);g.position.set(p.x,y+at,p.z);g.castShadow=true;group.add(g)}
    part(.6,.42,.21,dark);part(.66,.16,2.98,dark);part(.4,.14,3.12,dark)
    part(.55,2.5,1.66,typeof document==='undefined'?dark:new T.MeshStandardMaterial({map:posters(T),roughness:.86}))
    stats.props++
   }
  }
 }catch(e){log('props',e)}

 // ---- railing fence with white stone pillars in front of the yellow building ----------
 try{
  for(const f of data.fences){
   const len=f.to-f.from,step=f.pillars.every,np=Math.floor(len/step)+1
   const pil=new T.InstancedMesh(new T.BoxGeometry(f.pillars.w,f.pillars.h,f.pillars.w),city.pbr.get('concrete',{color:f.pillars.color}),np)
   const iron=city.pbr.get('iron_black',{color:f.color})
   const nb=Math.floor(len/.14)
   const bars=new T.InstancedMesh(new T.BoxGeometry(.025,f.height-.35,.025),iron,nb)
   const rails=new T.InstancedMesh(new T.BoxGeometry(.04,.04,step),iron,np*2)
   const m4=new T.Matrix4(),one=new T.Vector3(1,1,1),q=new T.Quaternion()
   // boxes are long in z, the street direction at yaw 0 faces +z
   for(let i=0;i<np;i++){
    const m=f.from+i*step,p=P(m,f.offset),y=gy(p.x,p.z)+.16
    q.setFromAxisAngle(Y,p.yaw)
    m4.compose(new T.Vector3(p.x,y+f.pillars.h/2,p.z),q,one);pil.setMatrixAt(i,m4)
    const c=P(m+step/2,f.offset)
    for(const [j,h] of [[0,f.height-.1],[1,.25]]){
     m4.compose(new T.Vector3(c.x,gy(c.x,c.z)+.16+h,c.z),q,one);rails.setMatrixAt(i*2+j,m4)
    }
   }
   for(let i=0;i<nb;i++){
    const p=P(f.from+i*.14,f.offset)
    q.setFromAxisAngle(Y,p.yaw)
    m4.compose(new T.Vector3(p.x,gy(p.x,p.z)+.16+.2+(f.height-.35)/2,p.z),q,one);bars.setMatrixAt(i,m4)
   }
   for(const o of [pil,bars,rails]){o.castShadow=true;o.receiveShadow=true;group.add(o)}
  }
 }catch(e){log('fences',e)}

 scene.add(group)
 console.log('[alije-2] '+JSON.stringify(stats)+(ready?'':' (building generator not ready: facades are the base city mesh)'))
 const at=(name,m,o,turn)=>{const p=P(m,o);return [name,+p.x.toFixed(2),+p.z.toFixed(2),+(p.yaw+turn).toFixed(3),0]}
 return {places:[at('Alije 2 · Oslobođenja',250,0,0),at('Alije 2 · Sparkasse',285,0,0),at('Alije 2 · Alfadivit',345,0,0),at('Alije 2 · Žuta zgrada',398,-4,0)]}
}
function posters(T){
 const c=document.createElement('canvas');c.width=1024;c.height=512;const g=c.getContext('2d')
 g.fillStyle='#8c8a80';g.fillRect(0,0,1024,512)
 const tones=['#c9c3b2','#a8483c','#3d5f86','#d6b65a','#e4e0d4','#4f7a5c','#b8b4a8','#7a4d6b']
 let k=7;const rnd=()=>(k=(k*16807)%2147483647)/2147483647
 for(let i=0;i<16;i++){
  const w=104+rnd()*26,h=150+rnd()*62,x=(i%8)*128+4+rnd()*10,y=(i>7?262:18)+rnd()*22
  g.fillStyle=tones[(i*5+(i>>3))%8];g.fillRect(x,y,w,h)
  g.fillStyle='rgba(20,20,24,.55)';g.fillRect(x+10,y+14,w-20,20)
  g.fillStyle='rgba(255,255,255,.4)';g.fillRect(x+12,y+46,w-24,h*.42)
  g.fillStyle='rgba(20,20,24,.4)';for(let n=0;n<3;n++)g.fillRect(x+12,y+h-34+n*9,(w-24)*(.6+.4*rnd()),4)
 }
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.wrapS=T.RepeatWrapping;map.anisotropy=8
 return map
}
