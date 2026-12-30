// Živinička kugla, the water tower of the Konjuh works, on its own pins.
// Measured on the silhouette of the drone film at second 53 (diameter 8.9 m, 78.6
// pixels per metre) and checked on seconds 616, 622 and 628:
//   sphere centre 31.79 m above the yard, four riveted seams at 48, 16.4, -14.7 and
//   -46.3 deg, a straight cone below the last seam, a green neck, 24 standing ribs
//   with remains of the ribs between them, three arms with two cables each.
// Heights in this file count from the ground at the shaft. It replaces the baked
// tower of kugla.py, which retireTower() takes out of the base mesh.
const {sin,cos,PI,hypot,abs,min,max}=Math
export const tower=[-411.37,-452.67]
export const CENTRE=31.79,RADIUS=4.45
const deg=v=>v*PI/180,TAU=2*PI
export const seams=[48,16.4,-14.7,-46.3].map(deg)
// Bearing of each arm and distance of its anchor. The bearings come from the cables
// in seconds 622 and 628 (within about 9 deg). The southern pair would run through
// hall 944706704 at the solved 24 m, so its anchor stands in front of the hall.
export const arms=[[333,22],[93,22],[213,14.4]]
const NECK=CENTRE-5.57,FLANGE=CENTRE-6.93,CONE=CENTRE-4.85
const OWN=new Set(['iron0','iron1','iron2','iron3','iron4','iron5','tankRib','tankCap','shaft','verdigris','stone'])
export function anchors(){
 return arms.flatMap(([a,r],k)=>[-1,1].map(s=>{
  const t=deg(a),o=s*(k===2?.9:1.7)
  return [tower[0]+r*sin(t)+o*cos(t),tower[1]-r*cos(t)+o*sin(t)]
 }))
}
// The foot of every cable is a place nobody can walk through, and no tree of the
// extract grows into the shaft or a block.
export function prepareTower(D){
 const feet=anchors()
 if(D.trees)D.trees=D.trees.filter(([x,z])=>hypot(x-tower[0],z-tower[1])>4&&!feet.some(q=>hypot(q[0]-x,q[1]-z)<1.3))
 if(D.circles)for(const [x,z] of feet)if(!D.circles.some(q=>q[0]===x&&q[1]===z))D.circles.push([x,z,.46])
}
// The old steel inside ten metres of the shaft. Only the materials of the tower are
// touched, so the yard and the trees around it stay.
export function retireTower({chunks,mats}){
 const own=new Set([...OWN].map(k=>mats?.[k]).filter(Boolean))
 let removed=0
 for(const [mesh,sphere] of chunks||[]){
  if(!own.has(mesh.material)||!sphere||hypot(sphere.center.x-tower[0],sphere.center.z-tower[1])>sphere.radius+12)continue
  const a=mesh.geometry.attributes.position,p=a.array;let changed=false
  for(let j=0;j<p.length;j+=9){
   const x=(p[j]+p[j+3]+p[j+6])/3-tower[0],z=(p[j+2]+p[j+5]+p[j+8])/3-tower[1]
   if(hypot(x,z)<10){p.copyWithin(j+3,j,j+3);p.copyWithin(j+6,j,j+3);changed=true;removed++}
  }
  if(changed){a.needsUpdate=true;mesh.geometry.computeBoundingSphere()}
 }
 return removed
}
// Radius of the shell at a height above the centre of the sphere.
const cap=deg(78.6),low=seams[3]
const shell=t=>t>=low?[RADIUS*cos(t),RADIUS*sin(t)]:null
export function profile(){
 const row=[]
 for(let i=0;i<=30;i++)row.push(shell(cap+(low-cap)*i/30))
 const [r,y]=shell(low)
 for(let i=1;i<=4;i++)row.push([r+(1.24-r)*i/4,y+(-4.85-y)*i/4])
 return row
}
export function kugla(city){
 const {T,scene,ground}=city,base=ground(...tower)
 retireTower(city)
 const root=new T.Group();root.name='Živinička kugla';root.position.set(tower[0],base,tower[1])
 const near=new T.Group();near.name='Živinička kugla · detalji'
 const steel=new T.MeshStandardMaterial({vertexColors:true,roughness:.86,metalness:.1,envMapIntensity:.7})
 steel.name='kugla · čelik'
 const concrete=city.pbr?.get('concrete_weathered')||new T.MeshStandardMaterial({color:0x7f7c73,roughness:.9})
 const lin=h=>new T.Color(h).toArray()
 const brown=lin(0x625250),red=lin(0x7a4238),sooty=lin(0x38312f),pale=lin(0x857870),rib=lin(0x3b302d),green=lin(0x5f9485),shaftTone=lin(0x7a6d69),bright=lin(0xb3a08f)
 const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),clamp=v=>min(1,max(0,v))
 // Repeats once around the tower, so there is no joint at the back.
 const wave=(a,seed)=>{let s=0;for(let k=1;k<6;k++)s+=sin(a*(k*k*3+k*5+seed)+seed*k*1.7)/(k+.6);return s*.42}
 let seed=41;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 function builder(){
  const p=[],n=[],c=[],q=[]
  const vertex=(P,N,C)=>{p.push(...P);n.push(...N);c.push(...C);return p.length/3-1}
  // The normals of the corners decide which way a face looks.
  const quad=(a,b,d,e)=>{
   const v=[a,b,d,e].map(i=>[p[i*3],p[i*3+1],p[i*3+2]]),f=v[2].map((k,i)=>k-v[0][i]),g=v[3].map((k,i)=>k-v[1][i])
   const w=[f[1]*g[2]-f[2]*g[1],f[2]*g[0]-f[0]*g[2],f[0]*g[1]-f[1]*g[0]],look=[a,b,d,e].reduce((s,i)=>s+w[0]*n[i*3]+w[1]*n[i*3+1]+w[2]*n[i*3+2],0)
   if(look<0)q.push(a,d,b,a,e,d);else q.push(a,b,d,a,d,e)
  }
  // A surface of revolution. rows: [radius, height], tone(angle, height, row).
  function lathe(rows,seg,tone){
   const first=p.length/3,up=rows.at(-1)[1]>rows[0][1],s=up?1:-1
   rows.forEach(([r,y],i)=>{
    const [r0,y0]=rows[max(0,i-1)],[r1,y1]=rows[min(rows.length-1,i+1)],l=hypot(r1-r0,y1-y0)||1
    for(let j=0;j<=seg;j++){const a=j*TAU/seg;vertex([r*cos(a),y,r*sin(a)],[s*(y1-y0)/l*cos(a),-s*(r1-r0)/l,s*(y1-y0)/l*sin(a)],tone(a,y,i))}
   })
   const w=seg+1
   for(let i=1;i<rows.length;i++)for(let j=0;j<seg;j++){
    const a=first+(i-1)*w+j,b=a+w
    if(up)quad(a,b,b+1,a+1);else quad(b,a,a+1,b+1)
   }
  }
  // Any convex plate: outline points in the plane (e, up) through a centre.
  function box(P,X,Y,Z,w,h,d,C,open=false){
   const at=(i,j,k)=>P.map((v,m)=>v+X[m]*w*i+Y[m]*h*j+Z[m]*d*k)
   for(const [N,s] of [[X,1],[X,-1],[Y,1],[Y,-1],[Z,1],[Z,-1]]){
    if(open&&N===Z&&s<0)continue
    const o=N===X?[[s,-1,-1],[s,1,-1],[s,1,1],[s,-1,1]]:N===Y?[[-1,s,-1],[-1,s,1],[1,s,1],[1,s,-1]]:[[-1,-1,s],[1,-1,s],[1,1,s],[-1,1,s]]
    const id=o.map(v=>vertex(at(...v.map(e=>e/2)),N.map(v=>v*s),C))
    if(s<0)id.reverse();quad(...id)
   }
  }
  function tube(A,B,r,C,sides=6){
   const d=B.map((v,i)=>v-A[i]),l=hypot(...d),e=d.map(v=>v/l),u=hypot(e[0],e[2])>1e-4?[-e[2]/hypot(e[0],e[2]),0,e[0]/hypot(e[0],e[2])]:[1,0,0]
   const v=[e[1]*u[2]-e[2]*u[1],e[2]*u[0]-e[0]*u[2],e[0]*u[1]-e[1]*u[0]],first=p.length/3
   for(const O of [A,B])for(let j=0;j<=sides;j++){const a=j*TAU/sides,N=u.map((k,i)=>k*cos(a)+v[i]*sin(a));vertex(O.map((k,i)=>k+N[i]*r),N,C)}
   for(let j=0;j<sides;j++)quad(first+j,first+j+1,first+sides+2+j,first+sides+1+j)
  }
  function mesh(parent,name,material=steel){
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3))
   g.setIndex(q);g.computeBoundingSphere()
   const m=new T.Mesh(g,material);m.name=name;m.castShadow=m.receiveShadow=true;parent.add(m);return m
  }
  return {vertex,quad,lathe,box,tube,mesh}
 }
 const Y=[0,1,0],out=a=>[cos(a),0,sin(a)],side=a=>[-sin(a),0,cos(a)],P=(r,a,y)=>[r*cos(a),y,r*sin(a)]
 const ring=[seams[0],seams[1],seams[2],seams[3]].map(t=>RADIUS*sin(t))
 // One rust brown. The rain draws narrow red and pale lines down from each seam and
 // the underside, which never gets washed, stays sooty.
 function rust(a,y){
  const h=y-CENTRE,above=ring.filter(v=>v>=h).at(-1)??4.4,run=clamp(1-(above-h)/2.6)
  const w=wave(a,3+ring.indexOf(above)),v=wave(a*2,7)
  let c=mix(brown,red,clamp((w-.05)*2.2)*(.45+.55*run))
  c=mix(c,pale,clamp((v-.15)*1.6)*.55*clamp((h+2.4)/4))
  c=mix(c,sooty,min(.92,clamp((-h-.5)/2.9)*.8+.45*clamp(-w)))
  return mix(c,green,clamp((-h-3.6)/1.3)*clamp(v)*.32)
 }
 // Shell and shaft, always drawn: the tower is seen from the whole town.
 {
  const s=builder()
  s.lathe(profile().map(([r,y])=>[r,CENTRE+y]),240,(a,y)=>rust(a,y))
  // Rolled steel shaft with the welds of its plates, green where the neck drips.
  const drip=(a,y)=>{
   const h=y-NECK,w=wave(a,5)
   let c=mix(shaftTone,brown,clamp(.45+w*.6));c=mix(c,sooty,clamp(wave(a*2,2))*.35)
   return mix(c,green,clamp(1.25+h/(1.5+w*1.8)))
  }
  const shaft=[[.82,.3],[.82,1.6],[.8,5.6],[.79,9.7],[.785,9.71],[.77,14.5],[.765,19.3],[.76,19.31],[.755,23],[.75,FLANGE],[.75,FLANGE+.4],[.75,FLANGE+.9],[.75,NECK]]
  s.lathe(shaft,48,drip)
  s.lathe([[.75,NECK],[.97,NECK+.36],[1.2,CONE]],48,(a,y)=>mix(green,sooty,clamp(wave(a,4)*.9+.1)*.7))
  // Flat plate on the crown with its turned edge.
  const plate=(a,y)=>mix(red,sooty,.25+.3*clamp(wave(a,6)))
  const crown=CENTRE+RADIUS*sin(cap)
  s.lathe([[.86,crown-.03],[.9,crown-.03],[.9,crown+.04],[.87,crown+.05],[.02,crown+.08],[0,crown+.08]],48,plate)
  s.tube([.22,crown+.06,.1],[.22,crown+.4,.1],.045,sooty)
  s.mesh(root,'Živinička kugla · plašt')
 }
 // Everything that stands proud of the plates.
 {
  const s=builder(),rows=profile(),at=i=>{const f=min(rows.length-1.001,max(0,i)),k=Math.floor(f),t=f-k;return rows[k].map((v,j)=>v+(rows[k+1][j]-v)*t)}
  // Row index of a latitude on the sphere part.
  const rowOf=t=>30*(cap-t)/(cap-low)
  function strip(a,from,to,w,h,C,bend=0){
   const steps=max(2,Math.ceil((to-from)/1.6)),E=side(a),O=out(a);let last=null
   for(let i=0;i<=steps;i++){
    const f=from+(to-from)*i/steps,[r,y]=at(f),[r2,y2]=at(f+.4),[r1,y1]=at(f-.4),l=hypot(r2-r1,y2-y1),nr=-(y2-y1)/l,ny=(r2-r1)/l
    const N=[O[0]*nr,ny,O[2]*nr],drift=bend*(i/steps)**2
    const Q=P(r,a,CENTRE+y).map((v,k)=>v+E[k]*drift),pt=(e,o)=>Q.map((v,k)=>v+E[k]*e*w/2+N[k]*o)
    const tone=mix(C,red,.3*clamp(wave(a+f*.05,9)))
    const now=[[-1,-.01,E.map(v=>-v)],[-1,h,E.map(v=>-v)],[-1,h,N],[1,h,N],[1,h,E],[1,-.01,E]].map(([e,o,M])=>s.vertex(pt(e,o),M,tone))
    if(last)for(const k of [0,2,4])s.quad(last[k],last[k+1],now[k+1],now[k])
    last=now
   }
  }
  const bands=[0,...seams.map(rowOf),34]
  for(let j=0;j<24;j++){
   const a=j*TAU/24
   for(let b=0;b<5;b++){
    // A few ribs have lost a length between two seams.
    const lost=[[3,1],[3,2],[10,0],[14,2],[17,1],[20,3],[21,1]].some(([m,n])=>m===j&&n===b)
    if(lost)strip(a,bands[b],bands[b]+(bands[b+1]-bands[b])*.35,.034,.05,rib)
    else strip(a,bands[b],bands[b+1],.034,.052,rib)
   }
  }
  // Remains of the ribs between them, bright where the steel has torn.
  for(const [j,b,f,t,c,d] of [[1,1,.1,.95,1,.05],[4,2,.2,1,0,.1],[6,3,.05,.8,0,-.12],[8,1,.25,1,1,0],[9,2,.05,.6,1,.06],[12,2,.3,1,0,.09],[13,3,.1,.7,0,.14],[16,1,.1,.8,1,.03],[18,2,.15,.9,0,-.08],[19,3,.1,.6,0,.1],[22,2,.2,1,1,.05],[11,0,.3,1,1,0],[23,0,.3,.9,1,.04]]){
   const l=bands[b+1]-bands[b];strip((j+.5)*TAU/24,bands[b]+l*f,bands[b]+l*t,.03,.06,c?bright:rib,d)
  }
  // Riveted seams, and the flange where the cone meets the neck.
  for(const t of seams){
   const r=RADIUS*cos(t),y=CENTRE+RADIUS*sin(t),e=.05
   s.lathe([[r+sin(t)*e-.01,y-e],[r+.042,y-e],[r+.042,y+e],[r-sin(t)*e-.01,y+e]],96,(a)=>mix(rib,brown,.35+.3*clamp(wave(a,8))))
   for(let j=0;j<96;j++){const a=(j+.5)*TAU/96;s.box(P(r+.05,a,y),side(a),Y,out(a),.05,.05,.03,rib,true)}
  }
  s.lathe([[1.2,CONE-.05],[1.3,CONE-.05],[1.3,CONE+.05],[1.2,CONE+.05]],64,a=>mix(rib,red,.4*clamp(wave(a,8))))
  // Studs of the lost cladding: a row in the middle of every plate and one beside each rib.
  for(let j=0;j<48;j++)for(let k=0;k<13;k++){
   const mid=j%2,a=j*TAU/48+(mid?0:.028),f=1.6+k*2.45+(mid?.7:0)
   if(rand()<.07||bands.some(b=>abs(b-f)<.4))continue
   const [r,y]=at(f),t=Math.atan2(y,r),O=out(a),N=[O[0]*cos(t),sin(t),O[2]*cos(t)],U=[-O[0]*sin(t),cos(t),-O[2]*sin(t)]
   s.box(P(r,a,CENTRE+y).map((v,i)=>v+N[i]*.02),side(a),U,N,mid?.1:.05,.045,.06,rib,true)
  }
  // Stiffeners through the ring below the neck, and the weld collars of the shaft.
  s.lathe([[.75,FLANGE-.035],[.83,FLANGE-.035],[.83,FLANGE+.035],[.75,FLANGE+.035]],48,a=>mix(rib,green,.25*clamp(wave(a,3))))
  for(let j=0;j<18;j++){const a=j*TAU/18;s.box(P(.768,a,FLANGE+.05*(j%3)),out(a),Y,side(a),.05,.86,.026,rib)}
  for(const y of [9.7,19.3])s.lathe([[.76,y-.03],[.805,y-.03],[.805,y+.03],[.76,y+.03]],40,()=>rib)
  // Foot: base ring, gussets and nuts on the plinth.
  s.lathe([[.81,.39],[1.12,.39],[1.12,.43],[.81,.43]],48,()=>mix(rib,red,.3))
  for(let j=0;j<14;j++){const a=j*TAU/14+.1;s.box(P(.95,a,.62),out(a),Y,side(a),.26,.4,.022,rib);s.box(P(1.04,a+.22,.46),out(a),side(a),Y,.07,.07,.07,sooty,true)}
  // Three arms. A beam under the cone, a web below it, a cross bar with two lugs.
  arms.forEach(([bearing],k)=>{
   const a=deg(bearing)-PI/2,O=out(a),E=side(a),g=mix(green,sooty,.12+.1*k),tip=CENTRE-5.36
   s.box(P(1.15,a,tip+.06),O,Y,E,.94,.16,.15,g)
   const web=(e)=>{const n=E.map(v=>v*Math.sign(e)),v=[[.75,tip-.62],[.75,tip],[1.5,tip],[1.5,tip-.08]].map(([r,y])=>s.vertex(P(r,a,y).map((q,i)=>q+E[i]*e),n,g));if(e>0)v.reverse();s.quad(...v)}
   web(.012);web(-.012)
   s.box(P(1.6,a,tip+.06),E,Y,O,.62,.13,.13,g)
   anchors().slice(k*2,k*2+2).forEach(([X,Z],m)=>{
    const o=(m?1:-1)*.25,from=P(1.62,a,tip).map((v,i)=>v+E[i]*o),to=[X-tower[0],ground(X,Z)-base+.42,Z-tower[1]]
    const d=to.map((v,i)=>v-from[i]),l=hypot(...d),e=d.map(v=>v/l)
    s.box(from.map((v,i)=>v+e[i]*.2),E,e,[E[1]*e[2]-E[2]*e[1],E[2]*e[0]-E[0]*e[2],E[0]*e[1]-E[1]*e[0]],.045,.52,.17,mix(g,red,.2))
    // The cable hangs a little between its two ends.
    const point=t=>from.map((v,i)=>v+d[i]*t-(i===1?1.1*t*(1-t):0))
    let last=from.map((v,i)=>v+e[i]*.4)
    for(let i=1;i<=8;i++){const next=point(i/8);s.tube(last,next,.017,sooty,5);last=next}
    const up=point(.95);s.tube(up,to,.04,rib,6)
   })
  })
  s.mesh(near,'Živinička kugla · rebra i sajle')
 }
 // Concrete: the round plinth and one block under each cable.
 {
  const s=builder(),grey=[1,1,1]
  s.lathe([[1.5,-.5],[1.46,.24],[1.43,.27],[1.29,.27],[1.27,.37],[1.25,.39],[0,.39]],40,()=>grey)
  for(const [X,Z] of anchors()){
   const y=ground(X,Z)-base,a=Math.atan2(Z-tower[1],X-tower[0])
   s.box([X-tower[0],y+.02,Z-tower[1]],out(a),Y,side(a),.7,.72,.6,grey)
  }
  const m=s.mesh(root,'Živinička kugla · temelj',concrete),g=m.geometry,p=g.attributes.position,uv=[]
  for(let i=0;i<p.count;i++)uv.push(p.getX(i)+p.getZ(i)*.4,p.getY(i)+p.getZ(i))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 }
 root.add(near);scene.add(root)
 return {root,near,tick(x,z,far=0){near.visible=hypot(x-tower[0],z-tower[1])<340+far}}
}
