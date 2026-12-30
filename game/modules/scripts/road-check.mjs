// Streets, kerbs, posts and cables of the replayed town, without a browser:
//   node road-check.mjs            numbers, and the worst places of every kind with coordinates
//   node road-check.mjs --all      every place, --only=post-in-lane for one kind
// Writes all places to .venv/scratch/road-check.csv (kind,x,z,value,what). About 40 seconds.
// The limits are ours, not a road standard.
import {writeFileSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {full,SOURCE} from './geo-state.mjs'
import {kerbs,roadSurface} from './road-surface.js'
import {bends} from './road-lines.mjs'
import {inside,meet} from './geo-math.mjs'
const {abs,min,max,hypot,floor,ceil,round}=Math
export const KINDS={
 'post-in-lane':'posts, lamps, signs, trees and furniture on the asphalt',
 'post-at-kerb':'the same less than 0.3 m behind the kerb',
 'walk-blocked':'on a footway with less than 0.8 m free on both sides',
 'house-in-lane':'houses that reach more than 0.1 m over the asphalt (open passages excepted)',
 'part-in-lane':'modelled parts of buildings 0.35 to 2 m above the asphalt, per 4 m square, with the depth in the lane',
 'house-on-footway':'houses that reach more than 0.15 m over a footway',
 'square-corner':'inner corners of junctions without an arc',
 'bend':'bends over 12 degrees between short pieces of a centre line',
 'kerb-end':'footways that end in a full step instead of a slope',
 'grass-sliver':'grass under 0.6 m wide beside a footway, metres',
 'street-hidden':'middle of a street without asphalt, or with asphalt under the ground',
 'double-surface':'two surfaces within 6 mm of each other, sample points',
 'cable-end':'cables that end neither at a post nor at a wall',
 'cable-through-house':'cables between poles that cross a house'}

export function roadCheck(state){
 const {D,T,scene,walkData,walks}=state,rows=[],add=(kind,x,z,value=0,what='')=>rows.push({kind,x:round(x*100)/100,z:round(z*100)/100,value:round(value*100)/100,what})
 const none={points:[],drop:{},faces:{},paint:{},fills:[],mouths:[]},kerb=kerbs.get(D.roads)||roadSurface(D,none)
 // ---- houses, by 16 m cells
 const open=new Set(D.openSites),cells=new Map(),C=16,id=(x,z)=>floor(x/C)*8192+floor(z/C)
 D.blocks.forEach(([p,name])=>{
  if(open.has(name)||p.length<3)return
  const b=[min(...p.map(q=>q[0])),min(...p.map(q=>q[1])),max(...p.map(q=>q[0])),max(...p.map(q=>q[1]))],h={p,name,b}
  for(let i=floor(b[0]/C);i<=floor(b[2]/C);i++)for(let j=floor(b[1]/C);j<=floor(b[3]/C);j++){const k=i*8192+j;if(!cells.has(k))cells.set(k,[]);cells.get(k).push(h)}
 })
 const housed=(x,z)=>(cells.get(id(x,z))||[]).find(h=>x>h.b[0]&&x<h.b[2]&&z>h.b[1]&&z<h.b[3]&&inside(h.p,x,z))
 const toWall=(x,z)=>{let d=9;for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const h of cells.get(id(x+i*C,z+j*C))||[])for(let k=0,n=h.p.length-1;k<h.p.length;n=k++){const [a,b]=h.p[n],[c,e]=h.p[k],u=c-a,v=e-b,t=max(0,min(1,((x-a)*u+(z-b)*v)/(u*u+v*v||1)));d=min(d,hypot(a+u*t-x,b+v*t-z))}return d}
 // ---- everything that stands
 const posts=[],seen=new Set(),post=(x,z,what,r=.12)=>{const k=round(x*20)+','+round(z*20);if(!Number.isFinite(x)||abs(x)>1e6||seen.has(k))return;seen.add(k);posts.push([x,z,what,r])}
 const size=n=>/bench|container|recycling|shelter|rack|cabinet/i.test(n)?.45:.12
 const stands=/pole|sign|lamp|light|bench|(^|_)bin|container|recycling|cabinet|shelter|bollard|hydrant|mailbox|tree|rack/i,flat=/grate|manhole|bulb|glow|traffic_light_lens/i
 const v=new T.Vector3(),M=new T.Matrix4()
 scene.traverse(o=>{
  const n=o.name||'';if(!stands.test(n)||flat.test(n)||o.isMesh&&!o.isInstancedMesh)return
  if(n.startsWith('field:'))for(const q of o.userData.placements||[])post(q[0],q[2],n.slice(6),size(n))
  else if(o.isGroup&&/^(prop|tree)_/.test(n)){const im=o.children.find(c=>c.isInstancedMesh);if(im)for(let i=0;i<im.count;i++){im.getMatrixAt(i,M);v.setFromMatrixPosition(M);post(v.x,v.z,n,size(n))}else{o.getWorldPosition(v);post(v.x,v.z,n,size(n))}}
 })
 for(const l of state.lamps?.poles||[])post(l.x,l.z,'street lamp')
 for(const [x,z,what] of state.trafficLights?.posts||[])if(what!=='island plate'&&what!=='wide signal')post(x,z,what)
 for(const [x,z] of D.trees)post(x,z,'tree',.15)
 for(const [kind,x,z] of state.furnishings?.placements||[])post(x,z,['bench','bin','container','bike rack','post'][kind],kind===4?.12:.4)
 for(const [x,z,what,r] of posts){
  if(abs(x)>3900||abs(z)>2900)continue
  const g=kerb.gap(x,z)
  if(g<.02){add('post-in-lane',x,z,-g,what);continue}
  if(g<.3){add('post-at-kerb',x,z,g,what);continue}
  if(g>4||!walks?.paved(x,z)||walks.height(x,z)<.2)continue
  // Straight away from the kerb: how wide is the footway, and what is left on both sides.
  const a=kerb.gap(x+.05,z)-kerb.gap(x-.05,z),b=kerb.gap(x,z+.05)-kerb.gap(x,z-.05),l=hypot(a,b)||1,ux=a/l,uz=b/l
  let u=0,w=0;while(u<3&&walks.paved(x+ux*(u+.02),z+uz*(u+.02))&&!housed(x+ux*(u+.02),z+uz*(u+.02)))u+=.02
  while(w<g&&walks.paved(x-ux*(w+.02),z-uz*(w+.02)))w+=.02
  if(max(u-r,w-r)<.8&&u+w>1)add('walk-blocked',x,z,max(u-r,w-r),what)
 }
 // ---- houses over lanes and footways
 const over=new Map(),ped=new Map()
 for(const l of new Set([...cells.values()].flat()))for(let k=0,n=l.p.length-1;k<l.p.length;n=k++){
  const [a,b]=l.p[n],[c,e]=l.p[k],m=max(1,ceil(hypot(c-a,e-b)/.7))
  for(let i=0;i<m;i++){
   const x=a+(c-a)*i/m,z=b+(e-b)*i/m,g=kerb.gap(x,z);if(g<-.1&&!(over.get(l)?.[0]>-g))over.set(l,[-g,x,z])
   const dx=c-a,dz=e-b,q=hypot(dx,dz)||1
   for(const s of [-1,1]){const X=x-dz/q*.15*s,Z=z+dx/q*.15*s;if(inside(l.p,X,Z)&&walks?.height(X,Z)>.2)ped.set(l,[(ped.get(l)?.[0]||0)+hypot(c-a,e-b)/m,X,Z])}
  }
 }
 for(const [l,[d,x,z]] of over)add('house-in-lane',x,z,d,l.name)
 for(const [l,[d,x,z]] of ped)if(d>.7)add('house-on-footway',x,z,d,l.name)
 // ---- what is really modelled there: walls and shop fronts that leave their footprint
 {
  const M4=new Map(),skip=/road|grass|M-18|Kolovoz|wire|cable|canopy|leaves|tree|hedge|sign|Bingo|rail|water|forest|parking|Cvijet|Park sheet/i
  scene.traverse(o=>{
   if(!o.isMesh||o.isInstancedMesh)return
   let label='',q=o;while(q&&q!==scene){label+=' '+(q.name||'');q=q.parent}
   if(skip.test(label+' '+(o.material?.name||'')))return
   const p=o.geometry?.attributes.position;if(!p)return;o.updateMatrixWorld()
   for(let i=0;i<p.count;i++){
    v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);if(!(abs(v.x)<3900&&abs(v.z)<2900))continue
    const g=kerb.gap(v.x,v.z);if(g>-.3||hypot(v.x+581.8,v.z+1028.9)<50)continue
    const h=v.y-(state.land||state.ground)(v.x,v.z);if(h<.35||h>2)continue
    const k=round(v.x/4)+','+round(v.z/4),c=M4.get(k);if(!c||c[0]<-g)M4.set(k,[-g,v.x,v.z,label.trim().slice(0,60)||o.material?.name||''])
   }
  })
  for(const [d,x,z,l] of M4.values())add('part-in-lane',x,z,d,l)
 }
 // ---- lines and corners
 for(const [x,z,why] of walkData.road?.square||[])add('square-corner',x,z,0,why)
 for(const b of bends(D.roads))add('bend',b[1],b[2],b[3],'road '+b[0])
 // ---- footways: rim edges outside in
 const {points:P,edge:E,tri}=walkData,at=i=>[P[3*i]/100,P[3*i+1]/100,P[3*i+2]]
 const kerbAt=new Map(),near=new Set();for(let i=0;i<E.length;i+=2)if(E[i+1]<0){kerbAt.set(E[i],1);kerbAt.set(-E[i+1]-1,1)}
 for(let i=0;i<E.length;i+=2){
  const plain=E[i+1]>=0,a=at(E[i]),b=at(plain?E[i+1]:-E[i+1]-1),l=hypot(b[0]-a[0],b[1]-a[1]);if(!plain||l<.05)continue
  const nx=(b[1]-a[1])/l,nz=-(b[0]-a[0])/l,mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2
  const free=!walks?.paved(mx+nx*.25,mz+nz*.25)&&!housed(mx+nx*.25,mz+nz*.25)&&kerb.gap(mx+nx*.25,mz+nz*.25)>.02
  if(free&&l>.5&&(kerbAt.has(E[i])||kerbAt.has(E[i+1]))&&max(a[2],b[2])>23&&abs(kerb.gap(a[0],a[1])-kerb.gap(b[0],b[1]))>.6*l){add('kerb-end',mx,mz,max(a[2],b[2])/100);continue}
  if(!free)continue
  for(let s=.08;s<.6;s+=.08){
   const x=mx+nx*s,z=mz+nz*s
   if(housed(x,z)||kerb.gap(x,z)<=0||walks?.height(x,z)>.2){if(s>.1)add('grass-sliver',mx,mz,l,s.toFixed(2)+' m wide');break}
  }
 }
 // ---- asphalt that is there and lies on the ground: every 3 m along the middle of the streets
 {
  const bins=new Map(),B=8
  for(const [o] of state.chunks||[])if(o.material.name==='road'){
   const p=o.geometry.attributes.position.array
   for(let i=0;i<p.length;i+=9){const t=p.subarray(i,i+9)
    for(let u=floor(min(t[0],t[3],t[6])/B);u<=floor(max(t[0],t[3],t[6])/B);u++)for(let w=floor(min(t[2],t[5],t[8])/B);w<=floor(max(t[2],t[5],t[8])/B);w++){const k=u*8192+w;if(!bins.has(k))bins.set(k,[]);bins.get(k).push(t)}}
  }
  if(bins.size)for(const r of D.roads){
   if(r[0]!=='road'||r[4]||r[1]<3)continue
   for(let k=1;k<r[2].length;k++){
    const [a,b]=r[2][k-1],[c,e]=r[2][k],L=hypot(c-a,e-b)
    for(let u=.41;u<L;u+=3.03){
     const x=a+(c-a)*u/L,z=b+(e-b)*u/L;let top=-1e9
     for(const t of bins.get(floor(x/B)*8192+floor(z/B))||[]){
      const d=(t[5]-t[8])*(t[0]-t[6])+(t[6]-t[3])*(t[2]-t[8]),s=((t[5]-t[8])*(x-t[6])+(t[6]-t[3])*(z-t[8]))/d,q=((t[8]-t[2])*(x-t[6])+(t[0]-t[6])*(z-t[8]))/d
      if(s>=-1e-4&&q>=-1e-4&&s+q<=1.0001)top=max(top,t[1]*s+t[4]*q+t[7]*(1-s-q))
     }
     const deep=(state.land||state.ground)(x,z)-top;if(deep>.02)add('street-hidden',x,z,min(deep,99),r[3]||'width '+r[1])
    }
   }
  }
 }
 // ---- surfaces that fight each other: middle of every road and footway triangle, thinned out
 {
  const bins=new Map(),B=8
  scene.traverse(o=>{
   if(!o.isMesh||o.isInstancedMesh||o.material?.polygonOffset&&!/^(road|path|square|plaza)$/.test(o.material.name)||o.material?.transparent||o.visible===false&&!/Footways/.test(o.name))return
   const p=o.geometry?.attributes.position;if(!p||p.count<3||p.count>3e6)return
   const ix=o.geometry.index,n=ix?ix.count:p.count,W=o.matrixWorld,plain=W.elements.every((q,i)=>abs(q-(i%5?0:1))<1e-9)
   const q=[new T.Vector3(),new T.Vector3(),new T.Vector3()]
   for(let i=0;i<n;i+=3){
    for(let k=0;k<3;k++){q[k].fromBufferAttribute(p,ix?ix.getX(i+k):i+k);if(!plain)q[k].applyMatrix4(W)}
    const [a,b,c]=q,ar=(b.x-a.x)*(c.z-a.z)-(c.x-a.x)*(b.z-a.z);if(abs(ar)<.02||hypot(a.x+100,a.z+200)>1500)continue
    if(max(a.y,b.y,c.y)-min(a.y,b.y,c.y)>.25*Math.sqrt(abs(ar))+.3)continue
    const g=D.grid?state.land(a.x,a.z):0;if(a.y-g>.4||a.y-g<-.1)continue
    const t=[a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z,o]
    for(let u=floor(min(a.x,b.x,c.x)/B);u<=floor(max(a.x,b.x,c.x)/B);u++)for(let w=floor(min(a.z,b.z,c.z)/B);w<=floor(max(a.z,b.z,c.z)/B);w++){const k=u*8192+w;if(!bins.has(k))bins.set(k,[]);bins.get(k).push(t)}
   }
  })
  const name=o=>o.material?.name||o.name||o.parent?.name||'unnamed',done=new Set()
  for(const [key,l] of bins)for(let i=0;i<4;i++)for(let j=0;j<4;j++){
   const x=floor(key/8192)*B+i*2+1.03,z=(key-floor(key/8192)*8192)*B+j*2+.97,Z=z>4096*B?z-8192*B:z,X=z>4096*B?x+B:x
   const hits=[]
   for(const t of l){
    const d=(t[5]-t[8])*(t[0]-t[6])+(t[6]-t[3])*(t[2]-t[8]),s=((t[5]-t[8])*(X-t[6])+(t[6]-t[3])*(Z-t[8]))/d,u=((t[8]-t[2])*(X-t[6])+(t[0]-t[6])*(Z-t[8]))/d
    if(s>=0&&u>=0&&s+u<=1)hits.push([t[1]*s+t[4]*u+t[7]*(1-s-u),t[9]])
   }
   hits.sort((a,b)=>b[0]-a[0])
   if(hits.length>1&&hits[0][1]!==hits[1][1]&&hits[0][0]-hits[1][0]<.006){const k=X+','+Z;if(!done.has(k)){done.add(k);add('double-surface',X,Z,(hits[0][0]-hits[1][0])*1000,name(hits[0][1])+' / '+name(hits[1][1]))}}
  }
 }
 // ---- cables
 const kit=globalThis.__roadkit||{}
 for(const [x,z,wall] of kit.drops||[])if(toWall(x,z)>.6&&!housed(x,z))add('cable-end',x,z,toWall(x,z),wall||'house')
 for(const chain of kit.chains||[])for(let i=1;i<chain.length;i++){
  const a=chain[i-1],b=chain[i],n=ceil(hypot(a.x-b.x,a.z-b.z)/2)
  for(let k=1;k<n;k++){const x=a.x+(b.x-a.x)*k/n,z=a.z+(b.z-a.z)*k/n,h=housed(x,z);if(h){add('cable-through-house',x,z,0,h.name);break}}
 }
 return rows
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 globalThis.breathe??=async()=>{}
 const state=await full(),rows=roadCheck(state),arg=n=>process.argv.find(a=>a.startsWith('--'+n))?.split('=')[1]??process.argv.includes('--'+n)
 mkdirSync(join(SOURCE,'.venv','scratch'),{recursive:true})
 writeFileSync(join(SOURCE,'.venv','scratch','road-check.csv'),'kind,x,z,value,what\n'+rows.map(r=>[r.kind,r.x,r.z,r.value,'"'+r.what+'"'].join()).join('\n'))
 for(const [k,text] of Object.entries(KINDS)){
  const l=rows.filter(r=>r.kind===k);if(arg('only')&&arg('only')!==k)continue
  const what={};for(const r of l)what[r.what]=(what[r.what]||0)+1
  console.log(`${k.padEnd(20)} ${String(k==='grass-sliver'?round(l.reduce((s,r)=>s+r.value,0))+' m':l.length).padStart(6)}  ${text}`)
  const top=Object.entries(what).sort((a,b)=>b[1]-a[1]).slice(0,6);if(top.length>1&&l.length>12&&k!=='bend')console.log('    '+top.map(([a,b])=>a+' '+b).join(', '))
  for(const r of l.sort((a,b)=>b.value-a.value).slice(0,arg('all')?1e9:5))console.log(`    ${r.x}, ${r.z}  ${r.value} ${r.what}`)
 }
 if(state.complaints.length)console.log('replay:',state.complaints.join('; '))
}
