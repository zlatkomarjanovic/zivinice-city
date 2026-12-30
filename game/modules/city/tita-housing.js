// Marsala Tita from the Konjuh gate. Existing surveyed footprints, roof
// directions from aerials, approximate storeys and finishes from street views.
import {stationKit} from './station-kit.js'
const {min,max,hypot,abs}=Math
// Storeys, render, tile tint. Retain the little returns on the north plots.
const rows=new Map([
 // OSM city.json marks these two long, shallow lots as garages.
 [238956470,[0,0xd0c6b3]],[238961857,[0,0xc6bcaa]],
 [238953910,[4,0xd8cdb4,0xa45641]],[944704825,[4,0xb7b9ae,0x815044]],
 [944704823,[3,0xe1bb89,0x96563b]],
 [238953913,[2,0xe5c8ab,0xb46747]],[944704771,[2,0xe2d8bb,0xa25438]],
 [944704769,[2,0xd7ccb6,0x905340]],[238956304,[3,0xe8cfaa,0xa55a43]],
 [238956303,[3,0xdfb18e,0x915341]],[238953915,[3,0xded9cd,0x605c5c]],
 [238953911,[2,0xd4be96,0xb4643e]],[944704822,[2,0xe7d3b8,0xb86b4c]],
 [238953912,[2,0xdfcab0,0xab5c41]],[944704824,[2,0xdbbc96,0xb56647]]
])
export function titaHeight(id){const row=rows.get(id);if(row)return row[0]?row[0]*3.05+3.3:3.06}
function clip(P,H,side){
 const q=[]
 let a=P.at(-1),h=H(a)*side
 for(const b of P){
  const k=H(b)*side
  if(h*k<0)q.push(a.map((v,i)=>v+(b[i]-v)*h/(h-k)))
  if(k>=0)q.push(b)
  a=b;h=k
 }
 return q
}
function frame(p){
 let l=0,c,s
 for(const [j,[x,z]] of p.entries()){
  const [a,b]=p[(j+1)%p.length],d=hypot(a-x,b-z)
  if(d>l){l=d;c=(a-x)/d;s=(b-z)/d}
 }
 const u=p.map(([x,z])=>x*c+z*s),v=p.map(([x,z])=>x*s-z*c)
 const a=(min(...u)+max(...u))/2,b=(min(...v)+max(...v))/2
 return {x:c*a+s*b,z:s*a-c*b,r:Math.atan2(s,c),p:u.map((t,i)=>[t-a,v[i]-b]),half:max(...v)-b}
}
function near(p,x,y){
 let inside=false
 for(let i=0,j=p.length-1;i<p.length;j=i++){
  const [a,b]=p[j],[u,v]=p[i],dx=u-a,dy=v-b
  if((b>y)!==(v>y)&&x<a+dx*(y-b)/dy)inside=!inside
  const t=max(0,min(1,((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy||1)))
  if((x-a-t*dx)**2+(y-b-t*dy)**2<1.39**2)return true
 }
 return inside
}
// The street detail survey predates the mapped replacement buildings.
export function legacyTitaFronts(D){
 const lots=D.blocks.filter(([,id])=>rows.has(id)).map(([ring])=>ring)
 return ([x,z])=>x>=-262&&x<=-25&&z>=-405&&z<=-204&&lots.some(ring=>near(ring,x,z))
}
export function titaHousing(city,housing){
 const {D,scene,T,chunks,ground,mats}=city
 const sites=[],owned=new Set()
 D.blocks.forEach(([ring,id],i)=>{
  if(!rows.has(id)||D.retired?.has(id))return
  owned.add(i);sites.push({...frame(ring),ring,id})
 })
 if(housing)for(const key of ['links','doors'])housing[key]=housing[key].filter(([i])=>!owned.has(i))
 // Keep original lots and collision. Replace only the old elevated building
 // triangles, including the shop canopy and sill overhangs.
 const skins=new Set(['flat','ivory','blue','pink','white','cream','apricot','metal','wood','tile','rust','sand','vitrine','glass','silver','trim','charcoal'].map(k=>mats[k]))
 for(const [mesh,sphere] of chunks){
  if(!skins.has(mesh.material)||hypot(sphere.center.x+170,sphere.center.z+320)>sphere.radius+175&&hypot(sphere.center.x-192,sphere.center.z+15)>sphere.radius+28)continue
  const P=mesh.geometry.attributes.position
  if(!P)continue
  const a=P.array
  for(let i=0;i<a.length;i+=9){
   const x=(a[i]+a[i+3]+a[i+6])/3,z=(a[i+2]+a[i+5]+a[i+8])/3
   if((x< -260||x> -25||z< -405||z> -205)&&(x<166||x>218||z< -28||z> -3))continue
   if(!sites.some(q=>abs(x-q.x)<28&&abs(z-q.z)<28&&near(q.ring,x,z)))continue
   if((a[i+1]+a[i+4]+a[i+7])/3<ground(x,z)+.15)continue
   a.copyWithin(i+3,i,i+3);a.copyWithin(i+6,i,i+3)
  }
 }
 if(city.tileFacades)return
 for(const {x,z,r,p,half,id} of sites){
  const group=new T.Group(),[levels,paint,tile]=rows.get(id),eave=.48+levels*3.05
  group.name='Maršala Tita '+id
  group.position.set(x,ground(x,z),z);group.rotation.y=-r
  scene.add(group)
  const {wall,rect,face,opening,box,bar,commit}=stationKit(city,group,group.name)
  if(levels===0){
   // The access lanes lie at negative v on both sites. Keep the surveyed
   // party walls, give each bay its own door and follow the grade.
   const W=max(...p.map(q=>q[0]))*2,n=Math.round(W/3.27),bay=W/n
   const y=(u,v)=>ground(x+Math.cos(r)*u+Math.sin(r)*v,z+Math.sin(r)*u-Math.cos(r)*v)-group.position.y
   const tones=[0x65736f,0x767a74,0x7b5345,0x939389,0x686e72,0x837e70]
   for(let j=0;j<n;j++){
    const u=(j+.5)*bay-W/2,h=y(u,-half),top=h+2.65
    const colour=tones[(j*5+id)%tones.length]
    box('plaster',paint,u,0,h-.85,bay,2*half,3.5)
    box('rib',colour,u,-half-.038,h+.08,bay-.23,.085,2.22)
    box('sheet',0x443f37,u,-half-.092,h+.08,.035,.031,2.22)
    box('sheet',0x343434,u+.1,-half-.123,h+1.02,.17,.06,.038)
    box('cast',0x9c968a,u,-half-.16,h-.16,bay,.35,.27)
    box('sheet',0x4c514f,u,-half-.112,top-.07,bay,.11,.16)
    box('cast',0xb0aca2,u,0,top,bay,2*half+.32,.13)
    box('cast',0x908a80,u,half,top+.12,bay,.18,.26)
    for(const edge of [-1,1]){
     const a=u+edge*bay/2
     face('cast',0x938d85,[[a,-half,top+.12],[a,half,top+.12],[a,half,top+.38],[a,-half,top+.17]],[edge,0,0])
    }
    face('rib',0x766f69,[[u-bay/2,-half-.14,top+.17],[u+bay/2,-half-.14,top+.17],
     [u+bay/2,half+.12,top+.38],[u-bay/2,half+.12,top+.38]],[0,0,1])
    if(j%4===0)bar('sheet',0x666866,[u-bay/2+.05,-half-.12,h+.06],[u-bay/2+.05,-half-.12,top],.049,6)
   }
   commit()
   continue
  }
  const sign=Math.sign(p.reduce((a,[u,v],i)=>a+u*p[(i+1)%p.length][1]-v*p[(i+1)%p.length][0],0))
  const rise=([,v])=>eave+min(2.85,half*.47)*(1-abs(v)/half)
  for(const [i,A] of p.entries()){
   const B=p[(i+1)%p.length],dx=B[0]-A[0],dy=B[1]-A[1],L=hypot(dx,dy)
   const N=[sign*dy/L,-sign*dx/L,0],n=abs(dx)>abs(dy)?Math.round(L/3.34):Math.floor(L/4.4)
   const holes=[],entry=n>=4?Math.floor(n/2):-1
   for(let j=0;j<n;j++)for(let k=0;k<levels;k++){
    const t=(j+.5)*L/n,door=j===entry&&!k,b=.48+k*3.05,w=door?.85:n<3?.55:.79
    holes.push([t-w,t+w,door?.18:b+.79,b+2.27,door])
   }
   const w=wall('plaster',paint,A,B,rect(0,L,.42,eave),N,{holes:holes.map(([a,b,c,d,door])=>rect(a,b,door?.43:c,d))})
   wall('cast',0x847e74,A,B,rect(0,L,-1.15,.42),N)
   for(const [j,[a,b,c,d,door]] of holes.entries()){
    opening(w,[a,b,door?.43:c,d],{cols:n<3?1:2,rows:[],curtain:(j+id)%5*.13,door:door?{color:0x534238,top:.43}:null})
    if(door){
     const t=(a+b)/2,angle=Math.atan2(dy,dx)
     for(let k=0;k<3;k++){
      const [u,v]=w.at(t,0,-(.17+k*.32))
      box('cast',0xb6aea2,u,v,-.35,2.16,.32,.78-k*.135,{r:angle})
     }
     const [u,v]=w.at(t,0,-.53)
     box('conc',0xc6bfb5,u,v,d+.09,2.54,1.11,.135,{r:angle,open:''})
    }
   }
   for(const side of [-1,1]){
    if(A[1]*side<=0&&B[1]*side<=0)continue
    const mid=[A[0]-dx*A[1]/(dy||1),0]
    const a=A[1]*side>=0?A:mid,b=B[1]*side>=0?B:mid
    if(hypot(a[0]-b[0],a[1]-b[1])<.01)continue
    face('plaster',paint,[[...a,eave],[...b,eave],[...b,rise(b)],[...a,rise(a)]],N)
    bar('sheet',0x554d45,[...a,rise(a)],[...b,rise(b)],.095,6)
   }
   if(n>2)bar('sheet',0x71655b,w.at(.22,.15,-.09),w.at(.22,rise(A),-.09),.057,6)
  }
  const tris=T.ShapeUtils.triangulateShape(p.map(q=>new T.Vector2(...q)),[])
  for(const tri of tris)for(const side of [-1,1]){
   const q=clip(tri.map(i=>p[i]),v=>v[1],side)
   if(q.length>=3)face('aged',tile,q.map(a=>[...a,rise(a)]),[0,0,1],{uv:([u,v])=>[u,v*1.1]})
  }
  for(const u of [-.28,.28]){
   const a=u*(max(...p.map(q=>q[0]))-min(...p.map(q=>q[0])))
   const y=rise([a,.7])
   box('brick',0xaa7760,a,.7,y-.43,.57,.63,1.6)
   box('cast',0x91877d,a,.7,y+1.17,.72,.78,.1)
  }
  commit()
 }
}
