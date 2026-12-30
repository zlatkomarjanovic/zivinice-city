// Ulica Alije Izetbegovica, stretch 3 (408 to 630 m from the northern end: Mese Selimovica to Pase Gogica, with the market).
// Owned by the alije3 workstream (ALIJE.md). Receives the city object plus
// city.street (alije-data.js). Return {places:[[name,x,z,yaw,pitch],...]}.
// Facts: ../Reference/Alije Izetbegovica/survey-3.md, data: alije-3-data.js.
import {hedgeLine} from './nature-hedge.js'
import * as data from './alije-3-data.js'
import {ready,building,clear} from './street-building.js'
import {crown} from './alije-ground.js'

export function segment(city){
 const {T,scene,ground,street,kit,pbr,D}=city
 const group=new T.Group();group.name='alije-3'
 const P=(m,o)=>street.point(m,o)
 const gy=(x,z)=>ground(x,z)
 const has=n=>kit&&kit.has&&kit.has(n)
 const log=(what,e)=>console.error('[alije-3] '+what+': '+(e?.stack||e))
 const stats={buildings:0,trees:0,removedTrees:0,fences:0,kiosks:0,props:0}
 // frame at (m, off): local x runs along the street (south), local z towards the west (increasing offset)
 const frameYaw=p=>Math.atan2(-p.dz,p.dx)
 const mat=(c,r=.8,m=0)=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:m})
 const pb=(key,color,scale=1)=>{try{return pbr.get(key,{color,scale})}catch(e){return mat(color)}}
 const natural=(()=>{const c=new Map();return n=>{if(!c.has(n)){const b=new T.Box3().setFromObject(kit.get(n));c.set(n,Math.max(.5,b.max.y-b.min.y))}return c.get(n)}})()
 // lettered fascia, drawn at run time (no external imagery)
 function signMesh(text,w,h,bg,fg,{rot=false,font='Arial'}={}){
  const c=document.createElement('canvas');c.width=rot?128:512;c.height=rot?512:Math.max(64,Math.round(512*h/w))
  const x=c.getContext('2d');x.fillStyle=bg;x.fillRect(0,0,c.width,c.height)
  x.fillStyle=fg;x.textAlign='center';x.textBaseline='middle'
  if(rot){x.translate(c.width/2,c.height/2);x.rotate(-Math.PI/2);let s=c.width*.7;x.font='bold '+s+'px '+font
   while(x.measureText(text).width>c.height*.9&&s>8){s-=4;x.font='bold '+s+'px '+font}x.fillText(text,0,0)}
  else if(text){let s=c.height*.62;x.font='bold '+s+'px '+font;while(x.measureText(text).width>c.width*.92&&s>8){s-=4;x.font='bold '+s+'px '+font}x.fillText(text,c.width/2,c.height/2+s*.04)}
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4
  return new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map:t,roughness:.6}))
 }
 const place=(obj,m,off,yawExtra=0,lift=.16)=>{const p=P(m,off);obj.position.set(p.x,gy(p.x,p.z)+lift,p.z);obj.rotation.y=frameYaw(p)+yawExtra;return p}

 // ---- 0. what the game draws that does not exist: the thin sapling street trees of the base map ----
 try{
  if(D&&D.trees){
   const before=D.trees.length
   D.trees=D.trees.filter(([x,z])=>{const l=street.locate(x,z);return !(l.metres>405&&l.metres<632&&Math.abs(l.offset)<12.5)})
   stats.removedTrees=before-D.trees.length
  }
 }catch(e){log('base trees',e)}

 // ---- 0a. sweep other modules' leftovers inside the park edge, arcade and promenade
 try{
  for(const [a,b,o0,o1] of data.clears){
   const poly=[P(a,o0),P(b,o0),P(b,o1),P(a,o1)].map(p=>[p.x,p.z])
   clear(city,poly)
  }
 }catch(e){log('clear',e)}

 // ---- 0b. paver aprons: now drawn by roads (alije-roads.js reads data.aprons); own stopgap meshes off to avoid z-fighting
 try{ if(false){
  const pm=pb('paver_grey','#b58f80',.9);pm.polygonOffset=true;pm.polygonOffsetFactor=-2;pm.polygonOffsetUnits=-2
  const strip=(m0,m1,o0,o1)=>{const n=Math.max(2,Math.ceil((m1-m0)/3)),pos=[],uv=[],idx=[]
   for(let i=0;i<=n;i++){const m=m0+(m1-m0)*i/n;for(const o of [o0,o1]){const p=P(m,o);pos.push(p.x,gy(p.x,p.z)+.24,p.z);uv.push(m,o)};if(i<n){const a=i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2)}}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals()
   const me=new T.Mesh(g,pm);me.receiveShadow=true;group.add(me)}
  for(const [a,b,i,o] of data.aprons)strip(a,b,i,o)
 }}catch(e){log('aprons',e)}

 // ---- 1. buildings through the generator once it exists ----
 try{
  if(ready){
   for(const spec of data.buildings){
    try{const s={...spec};delete s.m;delete s.off;if(building(city,s))stats.buildings++}catch(e){log('building '+(spec.name||spec.id),e)}
   }
  }
 }catch(e){log('buildings',e)}

 // ---- 2. trees ----
 try{
  const kinds={
   plane:['tree_plane_a','tree_plane_b','tree_plane_c'].filter(has),
   willow:['tree_willow_a','tree_willow_b'].filter(has),
   spruce:['tree_spruce_a','tree_spruce_b','tree_spruce_c'].filter(has),
   birch:['tree_birch_a','tree_birch_b'].filter(has)
  }
  if(!kinds.plane.length)kinds.plane=['tree_linden_a','tree_linden_b','tree_linden_c'].filter(has)
  const rows=new Map()
  data.trees.forEach((t,i)=>{
   const list=kinds[t.kind]||kinds.plane;if(!list.length)return
   const n=list[(i*5+2)%list.length],p=P(t.m,t.off)
   const s=t.h/natural(n)*(.94+((i*13)%7)/60)
   if(!rows.has(n))rows.set(n,[])
   rows.get(n).push(t.kind==='plane'?crown(T,p.x,gy(p.x,p.z),p.z,(i*2.399)%6.28,s):[p.x,gy(p.x,p.z),p.z,(i*2.399)%6.28,s]);stats.trees++
  })
  for(const [n,r] of rows)group.add(kit.field(n,r,{near:[70,170],far:520}).group)
 }catch(e){log('trees',e)}

 // ---- 3. hedges ----
 try{
  const leafy=hedgeLine(city,data.hedges.map(h=>{const a=P(h.from,h.off),b=P(h.to,h.off);return [a.x,a.z,b.x,b.z,.8,h.h]}),'Alije Izetbegovića · živica 3',{lift:()=>.1})
  if(leafy)group.add(leafy)
  else if(has('plant_hedge_1m')){
   for(const h of data.hedges){
    for(let m=h.from;m<h.to;m+=1){
     const a=P(m,h.off),b=P(m+1,h.off)
     const o=kit.place('plant_hedge_1m',a.x,gy(a.x,a.z)+.1,a.z,Math.atan2(-(b.z-a.z),b.x-a.x),1)
     o.scale.y=h.h/natural('plant_hedge_1m');group.add(o)
    }
   }
  }
 }catch(e){log('hedges',e)}

 // ---- 4. iron fences with stone pillars ----
 try{
  const Y=new T.Vector3(0,1,0),one=new T.Vector3(1,1,1),m4=new T.Matrix4(),q=new T.Quaternion()
  for(const f of data.fences){
   const len=f.to-f.from,np=Math.round(len/f.pillarEvery)+1,step=len/(np-1),nb=Math.floor(len/.13)
   const pil=new T.InstancedMesh(new T.BoxGeometry(.42,f.height+.25,.42),pb('concrete',f.pillar,.8),np)
   const cap=new T.InstancedMesh(new T.BoxGeometry(.52,.1,.52),pb('concrete',f.pillar,.8),np)
   const iron=pb('iron_black',f.color)
   const bars=new T.InstancedMesh(new T.BoxGeometry(.022,f.height-.25,.022),iron,nb)
   const rails=new T.InstancedMesh(new T.BoxGeometry(.04,.05,step),iron,(np-1)*2)
   for(let i=0;i<np;i++){
    const m=f.from+i*step,p=P(m,f.off),y=gy(p.x,p.z)+.16
    q.setFromAxisAngle(Y,p.yaw)
    m4.compose(new T.Vector3(p.x,y+(f.height+.25)/2,p.z),q,one);pil.setMatrixAt(i,m4)
    m4.compose(new T.Vector3(p.x,y+f.height+.3,p.z),q,one);cap.setMatrixAt(i,m4)
    if(i===np-1)break
    const c=P(m+step/2,f.off)
    for(const [j,h] of [[0,f.height-.12],[1,.22]]){m4.compose(new T.Vector3(c.x,gy(c.x,c.z)+.16+h,c.z),q,one);rails.setMatrixAt(i*2+j,m4)}
   }
   for(let i=0;i<nb;i++){
    const p=P(f.from+i*.13,f.off);q.setFromAxisAngle(Y,p.yaw)
    m4.compose(new T.Vector3(p.x,gy(p.x,p.z)+.16+.12+(f.height-.25)/2,p.z),q,one);bars.setMatrixAt(i,m4)
   }
   for(const o of [pil,cap,bars,rails]){o.castShadow=true;o.receiveShadow=true;group.add(o)}
   stats.fences++
  }
 }catch(e){log('fences',e)}

 // ---- 5. kiosks (boxes with a lettered fascia) ----
 try{
  for(const k of data.kiosks){
   const g=new T.Group(),west=k.off>0
   const body=new T.Mesh(new T.BoxGeometry(k.w,k.h-.25,k.d),pb('plaster_painted',k.wall,.8));body.position.y=(k.h-.25)/2;g.add(body)
   const roof=new T.Mesh(new T.BoxGeometry(k.w+.3,.25,k.d+.35),mat(k.roof,.7));roof.position.set(0,k.h-.12,.08);g.add(roof)
   const glass=new T.Mesh(new T.BoxGeometry(k.w*.8,1.1,.04),pb('glass_dark','#2c3a40'));glass.position.set(0,1.45,k.d/2+.02);g.add(glass)
   const counter=new T.Mesh(new T.BoxGeometry(k.w*.84,.08,.35),mat('#bdb9b0'));counter.position.set(0,.98,k.d/2+.2);g.add(counter)
   const s=signMesh(k.sign,k.w*.95,.5,k.signColor,k.text);s.position.set(0,k.h-.55,k.d/2+.2);g.add(s)
   for(const mesh of g.children){mesh.castShadow=mesh.receiveShadow=true}
   place(g,k.m,k.off,west?Math.PI:0);group.add(g);stats.kiosks++
  }
 }catch(e){log('kiosks',e)}

 // ---- 6. the row with the arches (476 to 523 m) stands in centre-arches.js

 // ---- 7. props: pylon sign, benches, bins, cafe terrace ----
 try{
  const faceStreet=(p,side)=>side>0?Math.atan2(p.dz,-p.dx):Math.atan2(-p.dz,p.dx)
  for(const pr of data.props){
   const side=pr.off>0?1:-1,p=P(pr.m,pr.off),y=gy(p.x,p.z)+.16
   if(pr.kind==='pylon'){
    const g=new T.Group()
    const body=new T.Mesh(new T.BoxGeometry(.5,4.6,.34),mat('#1f4fa3',.5));body.position.y=2.3;g.add(body)
    for(const k of [-1,1]){const s=signMesh(pr.text,.46,4.4,'#1f4fa3','#ffffff',{rot:true});s.position.set(0,2.3,k*.175);if(k<0)s.rotation.y=Math.PI;g.add(s)}
    g.traverse(o=>{if(o.isMesh){o.castShadow=true}})
    place(g,pr.m,pr.off,Math.PI/2);group.add(g);stats.props++
   }else if(pr.kind==='bench'&&has('prop_bench')){group.add(kit.place('prop_bench',p.x,y,p.z,faceStreet(p,side)+Math.PI,1));stats.props++}
   else if(pr.kind==='bin'&&has('prop_bin')){group.add(kit.place('prop_bin',p.x,y,p.z,faceStreet(p,side),1));stats.props++}
   else if(pr.kind==='parasols'&&has('cafe_parasol_red')){
    for(let i=0;i<pr.n;i++){
     const q=P(pr.m+(i-1)*6.2,pr.off),yy=gy(q.x,q.z)+.16
     group.add(kit.place('cafe_parasol_red',q.x,yy,q.z,i*.6,1))
     if(has('cafe_table_square'))group.add(kit.place('cafe_table_square',q.x,yy,q.z,0,1))
     if(has('cafe_chair_alu'))for(let c=0;c<4;c++){const ang=c*Math.PI/2+i,cx=q.x+Math.cos(ang)*.85,cz=q.z+Math.sin(ang)*.85;group.add(kit.place('cafe_chair_alu',cx,yy,cz,-ang+Math.PI/2,1))}
     stats.props++
    }
   }
  }
 }catch(e){log('props',e)}

 group.userData.street=true;group.traverse(o=>{o.userData.street=true})
 scene.add(group)
 console.log('[alije-3] '+JSON.stringify(stats)+(ready?'':' (building generator not ready: facades are the base city mesh)'))
 const at=(name,m,o,turn)=>{const p=P(m,o);return [name,+p.x.toFixed(2),+p.z.toFixed(2),+(p.yaw+turn).toFixed(3),0]}
 return {places:[at('Alije 3 · park i kiosci',430,-4,0),at('Alije 3 · arkada',490,5,Math.PI),at('Alije 3 · pijaca i apoteka',545,-4,0),at('Alije 3 · Pase Gogica',610,0,0)]}
}
