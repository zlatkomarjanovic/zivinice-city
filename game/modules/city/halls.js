// Halls, workshops and garages along the M-18, by the railway and in the industrial zones.
// The outline, the front and the paved yard are measured (corridor.py). What a hall is
// made of follows from its size, the shape of its outline, its use and the plot it stands
// on: four kinds that stand in Živinice, see TYPE below. The buildings that the film shows
// have their own row in SEEN. Colours and heights without such a row are estimates.
import {builder,frame,front,area,outward,inside} from './roadside-kit.js'
import plan from './engine/hall-plan.json' with {type:'json'}
import {hash,text} from './engine/cook/ledger.js'
import {retire} from './geo-shell.js'
const {abs,min,max,hypot,round,ceil,floor,PI,cos,sin,tan,atan2}=Math

// panel   sandwich panels on a steel frame, since about 2000: smooth bays, low roof, coloured edges
// sheet   trapezoid sheet, storage and saw mills: ribbed walls, sliding gates, light strips in the roof
// beton   concrete frame of the former combine: columns and beams visible, brick between them, steel windows
// zidana  older walled workshop: plaster, saddle roof with tiles, wooden or steel double doors
const TYPE={
 panel:{step:6,eave:6.2,pitch:.11,over:.14,gate:[4.2,4.4]},
 sheet:{step:5.4,eave:5.4,pitch:.19,over:.3,gate:[4.4,4.1]},
 beton:{step:5,eave:5.8,pitch:.2,over:.4,gate:[3.7,3.9]},
 zidana:{step:4.2,eave:3.7,pitch:.5,over:.5,gate:[3,2.9]}
}
const WHITE=0xd9dcda,GREY=0x8e9698,DARK=0x3b4248,MAROON=0x5c1f1e,GREEN=0x2f6b4a,ZINC=0x9ba1a3
// Drone.mp4 0:28 (the saw mill behind the filling station), 1:20 to 1:27 (the dark hall
// behind the station) and 7:21 to 7:57 (the halls south of Home & Garden).
const SEEN={
 966830327:{type:'sheet',wall:WHITE,trim:GREEN,roofs:[0xb9c0be],eave:5,goods:'wood'},
 966830328:{type:'sheet',wall:0xc9cecd,trim:GREEN,roofs:[0xb9c0be],eave:5.6,goods:'wood'},
 966830329:{type:'panel',wall:0x34403c,trim:GREEN,flat:true,eave:5.2,roofs:[0x7c2a21],goods:'none'},
 966830330:{type:'sheet',wall:WHITE,trim:MAROON,roofs:[0xb4b9b7],eave:4,goods:'none'},
 966830331:{type:'sheet',wall:WHITE,trim:MAROON,roofs:[MAROON],eave:4.4,goods:'none'},
 // two halls under one address: the light roof lies on the north side, the dark red one south
 966830333:{type:'panel',wall:WHITE,trim:DARK,roofs:[0xb9c0be,MAROON],eave:6,goods:'wood'},
 966830332:{type:'sheet',wall:0x9b8f88,trim:MAROON,roofs:[MAROON],eave:6,goods:'wood',gable:true},
 966829764:{type:'panel',wall:WHITE,trim:0x9c2f33,roofs:[MAROON],eave:4.6,goods:'none'},
 966829722:{type:'panel',wall:0x2f3640,trim:0x23282f,flat:true,eave:8.4,roofs:[0x3a4149],goods:'wrap',front:0},
 966829721:{type:'panel',wall:0xc6cbcb,trim:0x7f888b,flat:true,eave:10.6,roofs:[0xb5bbbb],goods:'wrap',front:0}
}
// Outlines that had no hall front in corridor.json: they get a row of D.blocks of their own.
const EXTRA=[966829722,966829721,966830328,966830330,966830331]
// The former combine and the plots beside the line: built between 1960 and 1985.
const OLD=[[-700,-820,-200,-20],[-200,-1700,-60,-1600]]
// Ground of the saw mill, brown with bark round the halls, and the rows of logs. Placed by a
// fit of thirteen roof corners of Drone.mp4 0:28 on the map, which meets them within 3 m.
const SAW=[[658,396],[706,396],[724,420],[752,468],[770,538],[744,554],[707,554],[704,545],[619,534],[619,497.5],[675,497.5],[675,472],[658,472]]
const LOGS=[[682,401,40,.02],[682,412,42,.03],[686,424,46,.02],[690,436,50,.04],[694,448,52,.03],[698,460,50,.04],[744,500,44,1.17],[752,496,46,1.17]]
// Two mapped shells of 24 and 75 m2 in the middle of that yard. The film shows open ground
// there, so they are taken out. Empty this list to have them back.
const GONE=[-4702,-156704]

const centre=p=>[p.reduce((s,q)=>s+q[0],0)/p.length,p.reduce((s,q)=>s+q[1],0)/p.length]
// The smallest rectangle round an outline: frame at its front left corner, long side along u.
function around(p){
 let best=null
 for(let i=0;i<p.length;i++){
  const [a,b]=p[i],[x,z]=p[(i+1)%p.length];if(hypot(x-a,z-b)<2)continue
  let t=atan2(z-b,x-a);const c=cos(t),s=sin(t),U=p.map(q=>q[0]*c+q[1]*s),V=p.map(q=>q[1]*c-q[0]*s)
  const u0=min(...U),u1=max(...U),v0=min(...V),v1=max(...V)
  if(!best||(u1-u0)*(v1-v0)<best.A-.01)best={A:(u1-u0)*(v1-v0),t,u0,u1,v0,v1,c,s}
 }
 let {t,u0,u1,v0,v1,c,s}=best,W=u1-u0,S=v1-v0,o=[c*u0-s*v1,s*u0+c*v1]
 if(S>W){o=[c*u1-s*v1,s*u1+c*v1];t-=PI/2;[W,S]=[S,W]}
 return {F:frame(o[0],o[1],t),W,S,A:best.A}
}

// Takes the ground of the saw mill out of the mapped crop fields (landscape.fields, triangles
// of [x,z]). Triangles across the edge are halved until the pieces are about 4 m long.
export function clearCrops(landscape){
 const box=[min(...SAW.map(q=>q[0])),max(...SAW.map(q=>q[0])),min(...SAW.map(q=>q[1])),max(...SAW.map(q=>q[1]))]
 for(const f of landscape?.fields||[]){
  const out=[];let cut=false
  const put=t=>{
   const X=t.map(q=>q[0]),Z=t.map(q=>q[1])
   if(max(...X)<box[0]||min(...X)>box[1]||max(...Z)<box[2]||min(...Z)>box[3]){out.push(...t);return}
   const l=[0,1,2].map(i=>hypot(t[i][0]-t[(i+1)%3][0],t[i][1]-t[(i+1)%3][1])),i=l.indexOf(max(...l))
   if(l[i]<4){if(inside(SAW,(X[0]+X[1]+X[2])/3,(Z[0]+Z[1]+Z[2])/3))cut=true;else out.push(...t);return}
   const [a,b,c]=[t[i],t[(i+1)%3],t[(i+2)%3]],m=[(a[0]+b[0])/2,(a[1]+b[1])/2]
   put([a,m,c]);put([m,b,c])
  }
  for(let i=0;i+2<f.tri.length;i+=3)put([f.tri[i],f.tri[i+1],f.tri[i+2]])
  if(cut)f.tri=out
 }
}

export function prepareHalls(D){
 const rows=D.halls=[]
 for(const id of EXTRA){const i=D.blocks.findIndex(b=>b[1]===id);if(i<0||!retire(D,id))continue;rows.push([i,id])}
 for(const id of GONE)retire(D,id)
 if(D.trees)D.trees=D.trees.filter(t=>!(t[0]>610&&t[0]<800&&t[1]>390&&t[1]<560&&inside(SAW,t[0],t[1])))
}

function describe(id,p,kind,seen){
 const [x,z]=centre(p),a=abs(area(p)),R=around(p),fill=a/R.A,old=OLD.some(r=>x>r[0]&&x<r[2]&&z>r[1]&&z<r[3])
 const n=abs(id)%97
 let type=seen?.type
 if(!type)type=kind==='garage'||a<240||(R.S<12.6&&!old&&a<430)?'zidana':old?(a<420?'zidana':'beton'):kind==='factory'?(a>1150||R.S>24?'panel':'beton'):a>1050||fill<.96?'panel':'sheet'
 const t=TYPE[type]
 const pick=q=>q[n%q.length]
 const wall=seen?.wall??{panel:pick([0xc3c8c8,0x99a1a4,WHITE,0x5d666b]),sheet:pick([0xa7b0b1,0xb9bcb2,0x7f9196]),beton:pick([0xb3a894,0xa9a69c,0xbcb09a]),zidana:pick([0xcfc6b0,0xc4beb0,0xb9b19a,0xd2ccbd])}[type]
 const trim=seen?.trim??{panel:pick([0x2f5f94,0x8d2d2d,DARK,GREEN]),sheet:pick([0x5e6c70,0x36566e,0x6c3a34]),beton:0x9b978c,zidana:0x6b5a4a}[type]
 const roofs=seen?.roofs??[{panel:pick([0x868d90,0x6f777a,0x979c9b]),sheet:pick([0x8c9596,MAROON,0x4f6b7e]),beton:pick([0x7d7a73,0x88857c]),zidana:0xffffff}[type]]
 const eave=seen?.eave??t.eave+(type==='zidana'?0:min(1.6,max(0,(R.S-14)*.07)))
 return {type,wall,trim,roofs,eave:kind==='garage'?3.2:eave,flat:seen?.flat??fill<.96,R,a,old,goods:seen?.goods??(kind==='garage'?'tyres':kind==='factory'?'drums':type==='zidana'?'boards':'blocks')}
}

export function halls(...a){const run=hallsSteps(...a);for(;;){const r=run.next();if(r.done)return r.value}}
export function* hallsSteps(city,facades,paved){
 const {T,D,ground,pbr,scene}=city
 // Only whole cells verified by engine/cook/halls.mjs. Keep yard layout,
 // all random draws, signs on the shared atlas and every collision shape.
 const rows=city.facts?.rest?.['roadside-kit']
 let baked=null
 if(!globalThis.bakeStart&&city.tileFacades&&rows&&city.facts.source===plan.source&&
    city.facts.whole?.includes('roadside-kit')&&hash(text(rows))===plan.stamp&&
    city.drawnRows?.('roadside-kit',Object.values(plan.groups).flatMap(q=>q.ids))){
  baked=new Set(Object.keys(plan.groups))
 }
 const B=builder({T,D,scene,pbr},'Hale i radionice',{range:1500,near:150,atlas:1024,baked})
 const {box,bar,post,face,wall,slab,detail}=B
 const done=new Set(GONE),report=[]
 const solid=(f,u0,u1,v0,v1)=>D.blocks.push([[f.at(u0,v0),f.at(u0,v1),f.at(u1,v1),f.at(u1,v0)],'hala-'+D.blocks.length])
 const segments=D.roads?.flatMap(r=>(r.find?.(q=>Array.isArray(q)&&Array.isArray(q[0]))||[]).map((a,i,l)=>[a,l[i+1]]).filter(q=>q[1]))||[]
 // road segments by 40 m squares, each square also knows those of its neighbours
 const near40=new Map()
 for(const q of segments){const [[a,b],[c,e]]=q;for(let i=floor(min(a,c)/40)-1;i<=floor(max(a,c)/40)+1;i++)for(let j=floor(min(b,e)/40)-1;j<=floor(max(b,e)/40)+1;j++){const k=i*4096+j;near40.has(k)?near40.get(k).push(q):near40.set(k,[q])}}
 const road=(x,z)=>{let d=99;for(const [[a,b],[c,e]] of near40.get(floor(x/40)*4096+floor(z/40))||[]){const l=(c-a)**2+(e-b)**2||1,k=max(0,min(1,((x-a)*(c-a)+(z-b)*(e-b))/l));d=min(d,hypot(x-a-k*(c-a),z-b-k*(e-b)))}return d}

 // ---- openings -------------------------------------------------------------------
 const hood=(f,u,y,w,c)=>{box('sheet',c,f,u,y,.42,w,.07,.84);for(const s of [-1,1])bar('sheet',c,f,[u+s*w*.44,y-.42,.02],[u+s*w*.44,y,.74],.022,4)}
 function gate(f,q,type,trim,n){
  const [a,b,c,d]=q,w=b-a,h=d-c,m=(a+b)/2
  const jamb=(col,t=.16)=>{for(const u of [a-t/2,b+t/2])box('sheet',col,f,u,c,.03,t,h+t,.1,{open:'b'});box('sheet',col,f,m,d,.03,w,t,.1,{open:'b'})}
  if(type==='panel'){
   const col=[0xc9cccb,0xb8bdbe,0x737c80][n%3]
   face('sheet',col,f,[[a,c,-.13],[b,c,-.13],[b,d,-.13],[a,d,-.13]])
   detail(true,()=>{for(let y=c+.55;y<d-.1;y+=.55)box('sheet',0x6f7678,f,m,y,-.125,w,.022,.02,{open:'blr'})})
   const y=c+min(1.55,h*.42);for(const k of [-1,0,1])box('flat',0x1c2225,f,m+k*w*.29,y,-.12,w*.2,.3,.03,{open:'b'})
   jamb(trim);box('flat',0x25282a,f,m,c,-.1,w,.09,.08)
   detail(true,()=>{for(const s of [-1,1]){post('sheet',0xd9b22c,f,m+s*(w/2+.42),c-.15,.55,.07,1.05,8);box('sheet',0x24282a,f,m+s*(w/2+.42),c+.45,.55,.16,.14,.16)}})
  }else if(type==='sheet'){
   // sliding leaf that hangs in front of the wall, with its rail
   const l=a-.12,r=b+.12
   box('sheet',trim,f,m,d+.1,.12,w*1.75,.13,.16)
   face('rib',0x8b9698,f,[[l,c+.05,.13],[r,c+.05,.13],[r,d+.1,.13],[l,d+.1,.13]])
   for(const u of [l,m,r])box('sheet',trim,f,u,c+.03,.1,.09,h+.06,.12);for(const y of [c+.03,c+h*.5,d])box('sheet',trim,f,m,y,.1,w+.24,.09,.11)
   box('zinc',0xb9bdbf,f,m+.3,c+1,.2,.05,.34,.06)
  }else if(type==='beton'){
   // roller shutter: the slats lie across
   face('rib',[0x7d8486,0x5f7480,0x8a8272][n%3],f,[[a,c,-.2],[b,c,-.2],[b,d,-.2],[a,d,-.2]],[[c,a],[c,b],[d,b],[d,a]])
   box('sheet',0x5f6567,f,m,d-.34,-.12,w,.34,.2);for(const u of [a+.05,b-.05])box('sheet',0x5f6567,f,u,c,-.14,.1,h,.12,{open:'b'})
  }else{
   const col=[0x6a4b34,0x44584a,0x70706a][n%3]
   for(const s of [-1,1]){
    const u=m+s*w/4
    face('wood',col,f,[[u-w/4+.02,c+.05,-.09],[u+w/4-.02,c+.05,-.09],[u+w/4-.02,d,-.09],[u-w/4+.02,d,-.09]])
    for(const y of [c+.25,d-.45])box('wood',col,f,u,y,-.075,w/2-.1,.13,.05,{open:'b'})
    detail(true,()=>bar('wood',col,f,[u-s*(w/4-.12),c+.38,-.055],[u+s*(w/4-.12),d-.45,-.055],.045,4))
   }
   box('flat',0x1b1c1c,f,m,c+.05,-.085,.03,h-.05,.03,{open:'b'});jamb(0x5a4433,.1)
  }
 }

 function hall(p,id,kind,label,edge,Y){
  const seen=SEEN[id],o=describe(id,p,kind,seen),{type,wall:tone,trim,roofs,flat,R}=o,t=TYPE[type],n=abs(id)%89
  const c=centre(p),g=p.map(q=>ground(...q)),Y0=min(...g,Y??1e9),E=o.eave+max(0,(Y??Y0)-Y0)*.6
  B.at(floor(c[0]/260)+','+floor(c[1]/260),c[0],c[1],Y0)
  B.reseed(abs(id))
  const key={panel:'sheet',sheet:'rib',beton:'plast',zidana:'plast'}[type]
  const ring=outward(p),gates=[]
  const top=E+(flat?.55:0)
  ring.forEach((A,i)=>{
   const C=ring[(i+1)%ring.length],L=hypot(C[0]-A[0],C[1]-A[1]);if(L<.05)return
   const f=front(A,C,Y0),low=(u,v=.7)=>ground(...f.at(u,v))-Y0
   const main=edge&&hypot(A[0]-edge[1][0],A[1]-edge[1][1])<.05&&hypot(C[0]-edge[0][0],C[1]-edge[0][1])<.05
   const foot=min(low(0),low(L/2),low(L))-.5,bays=max(1,round(L/t.step)),step=L/bays,holes=[],doors=[],panes=[]
   for(let j=0;j<bays;j++){
    const m=(j+.5)*step,y=low(m,1)+.15,[x,z]=f.at(m,1.1)
    const want=kind==='garage'?main:main?(bays<3?j===bays>>1:(j+n)%3===1):bays<4&&L>7&&j===bays>>1
    const w=min(t.gate[0]*(kind==='garage'?.72:1),step-1),h=min(t.gate[1],E-y-.75)
    // a gate only where the yard is paved right in front of it over its whole width
    const open=want&&w>2&&h>2.1&&[-.5,0,.5].every(k=>paved(...f.at(m+k*w,1.1)))
    if(open){
     const q=[m-w/2,m+w/2,y,y+h];if(type!=='sheet')holes.push(q);doors.push(q)
     gates.push({f,m,w,x,z});continue
    }
    // the small door stands beside the first gate
    if(main&&!panes.some(q=>q.door)&&paved(x,z)&&(j===0||doors.length)&&step>3.2){
     const q=[m-step/2+.7,m-step/2+1.72,y,y+2.12];holes.push(q);panes.push({q,door:true})
    }
    if(step<2.4||L<4)continue
    const left=m-step/2+(panes.at(-1)?.door&&panes.at(-1).q[0]>m-step/2?2.2:.7),right=m+step/2-.7
    if(right-left<1.1||o.goods==='none'&&!main&&type==='sheet')continue
    let q=null
    if(type==='panel')q=(main||(j+n)%2===0)?[left,right,E-2.05,E-1.05]:null
    else if(type==='sheet')q=(j+n)%2===0?[left,right,E-1.7,E-.8]:null
    else if(type==='beton')q=[left,right,max(y+1.35,E-3.9),E-1]
    else{const w=min(1.35,right-left),u=(left+right)/2;q=[u-w/2,u+w/2,y+1.05,min(E-.55,y+2.2)]}
    if(q&&q[3]-q[2]>.5&&q[2]>y+.4){holes.push(q);panes.push({q})}
   }
   wall(key,tone,f,0,L,foot,top,0,holes,type==='beton'?.24:.18,type==='panel'?trim:0x8f8a80)
   for(const q of doors)gate(f,q,type,trim,n)
   for(const {q,door} of panes){
    if(door){
     face('sheet',type==='zidana'?0x5a4433:0x6f787b,f,[[q[0],q[2],-.12],[q[1],q[2],-.12],[q[1],q[3],-.12],[q[0],q[3],-.12]])
     box('flat',0x1c2225,f,(q[0]+q[1])/2,q[2]+1.3,-.11,.5,.55,.03,{open:'b'});box('zinc',0xb9bdbf,f,q[1]-.14,q[2]+1,-.09,.04,.2,.06)
     if(type!=='zidana')hood(f,(q[0]+q[1])/2,q[3]+.12,1.5,trim)
    }else if(type==='sheet')face('flat',0xa9b8b6,f,[[q[0],q[2],-.05],[q[1],q[2],-.05],[q[1],q[3],-.05],[q[0],q[3],-.05]])
    else B.window(f,q,0,type==='beton'?{cols:4,rows:3,color:0x5b5f5c,bar:.045,set:.16,plain:true}:type==='panel'?{cols:max(2,round((q[1]-q[0])/1.5)),color:0x2d3134,plain:true}:{cols:2,color:0x7a624b,sill:0xb4b0a6,plain:true})
   }
   // foot of the wall, columns, edges
   const cuts=[...doors,...panes.filter(q=>q.door).map(q=>q.q)].sort((a,b)=>a[0]-b[0])
   let u=0;for(const q of [...cuts,[L,L]]){if(q[0]-u>.1){const a=low(u),b=low(q[0]),h=type==='zidana'?.35:.45;face('conc',0x8f8c85,f,[[u,foot,.05],[q[0],foot,.05],[q[0],b+h,.05],[u,a+h,.05]]);face('conc',0xa19e96,f,[[u,a+h,.05],[q[0],b+h,.05],[q[0],b+h,0],[u,a+h,0]])}u=max(u,q[1])}
   if(type==='beton'){
    for(let j=0;j<=bays;j++)box('cast',0x9a968c,f,min(L-.2,max(.2,j*step)),foot,.05,.4,top-foot-(flat?0:.02),.16,{open:'bu'})
    box('cast',0xa09c92,f,L/2,E-.62,.055,L,.5,.15,{open:'b'})
   }else if(type==='panel'){
    detail(true,()=>{for(let j=1;j<bays*2;j++)box('flat',0x596063,f,j*step/2,low(j*step/2)+.45,.004,.02,top-low(j*step/2)-.5,.012,{open:'btu'})})
    for(const u of [.09,L-.09])box('sheet',trim,f,u,foot,.02,.2,top-foot,.07,{open:'bu'})
   }else if(type==='sheet')for(const u of [.07,L-.07])box('sheet',trim,f,u,foot,.03,.16,top-foot,.08,{open:'bu'})
   if(flat){box('sheet',trim,f,L/2,top-.32,.03,L+.1,.36,.1,{open:'b'});box('sheet',trim,f,L/2,top+.02,-.13,L+.08,.05,.42);face(key,tone,f,[[L,E-.05,-.34],[0,E-.05,-.34],[0,top+.02,-.34],[L,top+.02,-.34]])}
   if(main&&label){
    const w=min(9,L*.55,max(3,label.length*.55)),h=min(.9,w*.16)
    B.paint('h'+id,min(620,round(w/h*72)),72,(pen,W,H)=>{pen.fillStyle='#22282c';pen.fillRect(0,0,W,H);B.text(pen,label,W*.05,H*.2,W*.9,H*.56,{fill:'#eef0ee',font:'700 {}px Arial, sans-serif'})})
    const q=doors[0];B.sign(f,'h'+id,q?min(L-w/2-.3,max(w/2+.3,(q[0]+q[1])/2)):L/2,E-1,.13,w,h,{back:0x22282c})
   }
   for(const q of doors.slice(0,6))box('lamp',0xffffff,f,(q[0]+q[1])/2,min(E-.35,q[3]+.42),.2,.5,.1,.2)
  })

  // ---- roof ---------------------------------------------------------------------
  const F=R.F.lift(Y0),W=R.W,S=R.S,roofKey={panel:'seam',sheet:'rib',beton:'rib',zidana:'tile'}[type]
  if(flat){
   slab(type==='beton'?'cast':'seam',type==='beton'?0x6d6a64:roofs[0],{x:0,z:0,a:0,y:Y0,c:1,s:0},ring,E-.02,E,{sides:false})
   const q=n%2?.3:.7,[x,z]=F.at(W*q,-S/2);if(inside(p,x,z)&&S>9)for(let k=0;k<3;k++){const [a,b]=F.at(W*q+k*3,-S/2);if(inside(p,a,b)){const s=frame(a,b,F.a,Y0+E);box('zinc',ZINC,s,0,0,0,1.5,.85,1.1);post('zinc',0x7e8587,s,0,.85,0,.3,.22,10)}}
   return report.push({id,type,flat,a:o.a,gates:gates.length}),{gates,o,c,ring,Y0}
  }
  const wide=S/roofs.length,over=t.over,rise=wide/2*t.pitch
  roofs.forEach((col,k)=>{
   const a=-k*wide,b=a-wide,m=(a+b)/2,yr=E+rise,first=k===0,last=k===roofs.length-1
   const oa=first?over:0,ob=last?over:0,ya=E-oa*t.pitch+.06,yb=E-ob*t.pitch+.06,u0=-over,u1=W+over,r=yr+.06
   face(roofKey,col,F,[[u0,ya,a+oa],[u1,ya,a+oa],[u1,r,m],[u0,r,m]])
   face(roofKey,col,F,[[u1,yb,b-ob],[u0,yb,b-ob],[u0,r,m],[u1,r,m]])
   for(const [y,v] of [[ya,a+oa],[yb,b-ob]])face(type==='zidana'?'wood':'sheet',type==='zidana'?0x8a7458:0xa9adab,F,v>m?[[u0,r-.09,m],[u1,r-.09,m],[u1,y-.09,v],[u0,y-.09,v]]:[[u1,r-.09,m],[u0,r-.09,m],[u0,y-.09,v],[u1,y-.09,v]])
   // gable triangles
   face(key,tone,F,[[W,E,a],[W,E,b],[W,yr,m]]);face(key,tone,F,[[0,E,b],[0,E,a],[0,yr,m]])
   const edge=type==='zidana'?0x7b6248:trim
   for(const u of [u0,u1])for(const [y,v] of [[ya,a+oa],[yb,b-ob]])bar(type==='zidana'?'wood':'sheet',edge,F,[u,y-.05,v],[u,r-.05,m],.075,4)
   box(type==='zidana'?'tile':'sheet',type==='zidana'?0xffffff:trim,F,W/2,r-.03,m,W+2*over,.09,.36,{open:'u'})
   for(const [y,v,s] of [first&&[ya,a+oa,1],last&&[yb,b-ob,-1]].filter(Boolean)){
    bar('zinc',ZINC,F,[u0,y-.07,v+s*.07],[u1,y-.07,v+s*.07],.075,6)
    for(let j=0,q=max(2,ceil(W/15));j<q;j++){const u=.35+(W-.7)*j/(q-1),v2=v-s*(over-.09);bar('zinc',ZINC,F,[u,y-.1,v+s*.05],[u,y-.42,v2],.045,6);bar('zinc',ZINC,F,[u,y-.42,v2],[u,ground(...F.at(u,v2))-Y0+.05,v2],.045,6)}
   }
   if(!first)box('zinc',0x767c7e,F,W/2,E+.01,a,W+.1,.1,.5,{open:'u'})
   const up=(u,k)=>[u,ya+(r-ya)*k+.035,a+oa+(m-a-oa)*k],dn=(u,k)=>[u,yb+(r-yb)*k+.035,b-ob+(m-b+ob)*k]
   if(type==='sheet'||type==='panel')for(let u=4+n%3;u<W-3;u+=type==='sheet'?7.5:11)for(const q of [up,dn]){const e=[q===up?u:u+1.1,q===up?u+1.1:u];face('flat',0xb9c6c3,F,[q(e[0],.16),q(e[1],.16),q(e[1],.86),q(e[0],.86)])}
   if(type==='beton')for(let u=W*.12;u<W*.95;u+=max(8,W/5)){box('zinc',0x7a7f80,F,u,r-.05,m,1.1,.5,.8);box('zinc',0x8d9293,F,u,r+.45,m,1.4,.07,1.1)}
   if(type==='zidana'){const u=W*(.25+n%5*.1),v=m-wide*.13,y=r-wide*.13*t.pitch;box('brick',0xffffff,F,u,y-.3,v,.5,1.25,.5,{open:'u'});box('conc',0x9d9a92,F,u,y+.95,v,.62,.07,.62)}
  })
  report.push({id,type,a:o.a,gates:gates.length})
  return {gates,o,c,ring,Y0}
 }

 // ---- yards -------------------------------------------------------------------------
 // Nothing stands in the way of a gate: a corridor as wide as the gate stays free up to
 // the end of the paving, and everything keeps 5.4 m from the axis of a road.
 function yard(p,H,tris,A,C,id){
  if(!tris.length)return 0
  const f=front(C,A),L=hypot(A[0]-C[0],A[1]-C[1]),level=(x,z)=>ground(x,z)+.15,n=abs(id)%53
  const V=tris.map(q=>f.local(...q)[1]),deep=max(...V),used=[]
  const free=(u,v,w,d,near=1)=>{
   for(const a of [-.5,0,.5])for(const b of [-.5,0,.5]){
    const [x,z]=f.at(u+a*w,v+b*d);if(!paved(x,z)||road(x,z)<5.4)return false
    for(const r of near5)if(inside(r,x,z))return false
   }
   for(const g of H.gates){const [q,s]=f.local(g.x,g.z),k=g.f.local(...f.at(u,v));if(abs(k[0]-g.m)<g.w/2+w/2+near&&k[1]>-1)return false}
   return !used.some(q=>abs(q[0]-u)<(q[2]+w)/2+.5&&abs(q[1]-v)<(q[3]+d)/2+.5)
  }
  const near5=D.blocks.filter(([q,i])=>i!==id&&!D.openSites?.includes(i)&&abs(q[0][0]-H.c[0])<90&&abs(q[0][1]-H.c[1])<90).map(b=>b[0])
  const kind={wood:['boards','boards','wrap'],blocks:['blocks','bags','wrap','tiles'],drums:['wrap','drums','wrap'],boards:['boards','bags'],wrap:['wrap'],tyres:null,none:null}[H.o.goods]
  const at=(u,v,r=0)=>{const [x,z]=f.at(u,v);return frame(x,z,f.a-r,level(x,z))}
  let count=0
  // stock along the wall between the gates
  if(kind)for(let u=1.4;u<L-1.2&&count<6;u+=1.7){
   if(B.rand()<.35||!free(u,1.15,1.4,1.3,.9))continue
   const k=kind[floor(B.rand()*kind.length)];if(k==='boards'&&!free(u,1.5,1.4,2.4,.9))continue
   const g=at(u,k==='boards'?1.55:1.15);B.pallet(g,0,0,k,{r:(B.rand()-.5)*.1});if(B.rand()<.4&&k!=='drums')B.pallet(g,0,0,k,{y:k==='boards'?.95:k==='wrap'?1.64:k==='bags'?.9:1.1})
   solid(g,-.7,.7,-.6,.6);used.push([u,1.15,1.6,2]);count++
  }
  if(H.o.goods==='tyres')for(let u=.8;u<L;u+=1.1)if(free(u,.7,.8,.8,.5)){const g=at(u,.65);for(let k=0;k<3;k++)bar('flat',0x1b1c1d,g,[0,k*.21,0],[0,k*.21+.19,0],.33,12);solid(g,-.35,.35,-.35,.35);used.push([u,.65,1.8,1]);break}
  // parked trailers and a container at the far edge
  let trucks=0,wish=H.o.a>900?2:H.o.a>380?1:0
  for(let v=deep-1.8;v>5&&trucks<wish;v-=1.5)for(let u=2+n%3;u<L-1&&trucks<wish;u+=2.2){
   const long=trucks===0&&H.o.a>700
   if(long&&free(u+6.8,v,14.4,2.9,2)){const g=at(u+6.8,v,PI/2);B.trailer(g,{color:[0x2e5f9e,0xb9bdbb,0x55606a,0x8e3330][n%4],ends:0x2b2f32});solid(g,-1.3,1.3,-6.9,6.9);used.push([u+6.8,v,14.4,3]);trucks++}
   else if(!long&&free(u+3.1,v,6.4,2.7,2)){
    const g=at(u+3.1,v),c=[0x9a5b2c,0x2f5a7a,0x7c3a33,0xc39a2c][(n+trucks)%4]
    box('rib',c,g,0,.12,0,6.06,2.46,2.44);for(const a of [-1,1])for(const b of [-1,1])box('sheet',c,g,a*3,0,b*1.19,.14,2.62,.14)
    detail(true,()=>{for(const b of [-.55,-.2,.2,.55])bar('zinc',0xa9adaf,g,[3.09,.2,b],[3.09,2.5,b],.018,5)})
    solid(g,-3.05,3.05,-1.25,1.25);used.push([u+3.1,v,6.4,2.7]);trucks++
   }
  }
  return count+trucks
 }
 // Fence on the outer edge of the paving, open for 8 m where it comes closest to the road.
 function border(p,H,tris,id){
  if(H.o.a<650)return 0
  const edges=new Map(),k=q=>q[0].toFixed(1)+' '+q[1].toFixed(1)
  for(let i=0;i<tris.length;i+=3)for(let j=0;j<3;j++){const a=tris[i+j],b=tris[i+(j+1)%3],s=[k(a),k(b)].sort().join('|');edges.has(s)?edges.set(s,null):edges.set(s,[a,b])}
  const list=[...edges.values()].filter(Boolean).filter(([a,b])=>hypot(a[0]-b[0],a[1]-b[1])>1.2)
  let mouth=null
  const pieces=[]
  for(const [a,b] of list){const l=hypot(b[0]-a[0],b[1]-a[1]),m=max(1,round(l/2.5));for(let j=0;j<m;j++){const q=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],s=[q(j/m),q((j+1)/m)],c=q((j+.5)/m),d=road(...c);pieces.push([s,c,d]);if(!mouth||d<mouth[1])mouth=[c,d]}}
  const other=D.blocks.filter(([q,i])=>!D.openSites?.includes(i)&&abs(q[0][0]-H.c[0])<110&&abs(q[0][1]-H.c[1])<110).map(b=>b[0])
  const wall=(x,z)=>other.some(q=>q.some(([a,b],i)=>{const [c,d]=q[(i+1)%q.length],l=(c-a)**2+(d-b)**2||1,t=max(0,min(1,((x-a)*(c-a)+(z-b)*(d-b))/l));return hypot(x-a-t*(c-a),z-b-t*(d-b))<1.6})||inside(q,x,z))
  // the way out of every gate stays open as well
  const lane=(x,z)=>H.gates.some(g=>{const [u,v]=g.f.local(x,z);return v>0&&abs(u-g.m)<g.w/2+1.2})
  let m=0
  for(const [[a,b],c,d] of pieces){
   if(d<4.6||hypot(c[0]-mouth[0][0],c[1]-mouth[0][1])<4.2||wall(...c)||wall(...a)||wall(...b)||lane(...c))continue
   B.fence((x,z)=>ground(x,z)+.1,a,b,{h:1.8,color:0x4b5a52,kind:'mesh',base:0,wire:.42});const f=front(a,b);solid(f,0,hypot(b[0]-a[0],b[1]-a[1]),-.05,.05);m++
  }
  return m
 }

 let stock=0,fences=0
 const run=(idx,id,kind,label,edge,Y,tris,key=id)=>{
  const p=D.blocks[idx][0],H=hall(p,id,kind,label,edge,Y)
  if(edge&&tris){stock+=yard(p,H,tris,edge[0],edge[1],key);fences+=border(p,H,tris,key)}
  done.add(id);return H
 }
 for(const [idx,first,,Y,,kind,label,,tris] of facades){
  if(!['hall','factory','garage'].includes(kind))continue
  const [p,id]=D.blocks[idx];if(D.retired?.has(id))continue
  yield
  run(idx,id,kind,label,[p[first],p[(first+1)%p.length]],Y,tris)
 }
 for(const [idx,id] of D.halls||[]){
  yield
  const p=D.blocks[idx][0]
  run(idx,id,'hall','',null,null,null)
  D.blocks.push([p,'hala-'+id])
 }

 yield
 // ---- the saw mill --------------------------------------------------------------------
 const W={x:0,z:0,a:0,y:0,c:1,s:0}
 if(D.blocks.some(b=>b[1]===966830333)){
  B.at('pilana',712,480,ground(712,480))
  // bark and trodden earth, as a grid that follows the ground, over the sheet of the field
  const G=2.5,y=(x,z)=>ground(x,z)+.15
  // corners outside the yard move to its edge, so that no steps show against the grass
  const snap=(x,z)=>{
   if(inside(SAW,x,z))return [x,z]
   let best=[x,z],d=2.4
   for(let i=0;i<SAW.length;i++){const [a,b]=SAW[i],[c,e]=SAW[(i+1)%SAW.length],k=max(0,min(1,((x-a)*(c-a)+(z-b)*(e-b))/((c-a)**2+(e-b)**2))),p=[a+k*(c-a),b+k*(e-b)],l=hypot(x-p[0],z-p[1]);if(l<d){d=l;best=p}}
   return best
  }
  for(let x=618;x<772;x+=G)for(let z=395;z<556;z+=G){
   if(z===395)yield
   const c=[x+G/2,z+G/2];if(!inside(SAW,...c)||paved(...c))continue
   const s=.82+.18*sin(x*.31+z*.17)*cos(z*.23-x*.11)
   face('grav',0x74695a,W,[[x,z+G],[x+G,z+G],[x+G,z],[x,z]].map(q=>{const [a,b]=snap(...q);return [a,y(a,b),b]}),null,[s,s,s,s])
  }
  // round logs, 5 m long, piled in rows
  LOGS.forEach(([x,z,l,a],k)=>{
   const f=frame(x,z,a,ground(x,z)),rows=3+k%2,r=.24;B.reseed(k*31+5)
   for(let j=0;j<rows;j++)for(let u=-l/2+j*.8;u<l/2-j*.8;u+=.66){
    const [X,Z]=f.at(u,0),q=ground(X,Z)-f.y,e=r*(.72+B.rand()*.5),v=(B.rand()-.5)*.5,c=[0x9c8468,0xb09a7c,0x8a7560,0xc0ab8c][floor(B.rand()*4)]
    bar('wood',c,f,[u,q+.24+j*.42,-2.4+v],[u+(B.rand()-.5)*.1,q+.24+j*.42,2.4+v],e,5)
   }
   solid(f,-l/2,l/2,-2.6,2.6)
  })
  // sawn boards on the open middle of the yard
  for(const [x,z] of [[640,502],[646,503],[652,502],[658,503],[664,504],[646,509],[685,499],[691,512]]){const f=frame(x,z,.05,ground(x,z)+.08);B.pallet(f,0,0,'boards');B.pallet(f,0,0,'boards',{y:.95});solid(f,-.7,.7,-1.2,1.2)}
  // heap of sawdust behind the small hall
  {const h=frame(730,501,0,ground(730,501));bar('grav',0xb89c6c,h,[0,-.3,0],[0,2.1,0],3.9,14,.5);D.circles?.push([730,501,3.2])}
  // silo for the shavings and the low open shed beside it
  const f=frame(714.2,550.2,.03,ground(714.2,550.2))
  for(const [a,b] of [[-1.4,-1.4],[1.4,-1.4],[-1.4,1.4],[1.4,1.4]])box('sheet',0x6d7577,f,a,-.3,b,.22,3.6,.22)
  bar('zinc',0x8b979c,f,[0,3.1,0],[0,13.6,0],2.1,20);bar('zinc',0x7d888d,f,[0,13.6,0],[0,14.5,0],2.1,20,.4);bar('zinc',0x7d888d,f,[0,1.7,0],[0,3.1,0],.45,16,2.1)
  for(const h of [5.2,7.6,10,12.4])bar('zinc',0x77838a,f,[0,h,0],[0,h+.09,0],2.14,20)
  bar('zinc',0x9aa1a3,f,[2,12.6,.4],[13,6.4,8],.28,8);solid(f,-2,2,-2,2)
  const s=frame(716.5,545,-PI/2+.03,ground(716.5,530))
  for(let u=0;u<=30;u+=5)for(const v of [0,7])box('sheet',0x5d5a55,s,u,-.4,v,.18,(v?3.6:4.4)+.4,.18)
  face('rib',MAROON,s,[[-.4,3.62,7.4],[30.4,3.62,7.4],[30.4,4.5,-.4],[-.4,4.5,-.4]]);face('sheet',0xa3a7a5,s,[[-.4,4.44,-.4],[30.4,4.44,-.4],[30.4,3.56,7.4],[-.4,3.56,7.4]])
  face('rib',0x8d8a84,s,[[0,-.3,0],[30,-.3,0],[30,4.3,0],[0,4.3,0]]);face('rib',0x8d8a84,s,[[30,-.3,-.05],[0,-.3,-.05],[0,4.3,-.05],[30,4.3,-.05]])
  for(let u=3;u<28;u+=2.6)B.pallet(s,u,2+B.rand()*1.6,'boards',{r:PI/2})
  solid(s,0,30,-.2,.2);for(let u=0;u<=30;u+=5)D.circles?.push([...s.at(u,7),.14])
  // lattice mast at the edge of the field
  const m=frame(764,487,0,ground(764,487)),foot=[[0,.9],[-.78,-.45],[.78,-.45]],H=26
  box('conc',0xa7a49b,m,0,-.4,0,2.6,.6,2.6)
  for(const [a,b] of foot)bar('sheet',0xb3b6b6,m,[a,0,b],[a*.34,H,b*.34],.05,5)
  for(let h=0;h<H-1;h+=1.6)foot.forEach(([a,b],i)=>{const [c,d]=foot[(i+1)%3],k=1-.66*h/H,q=1-.66*(h+1.6)/H;bar('sheet',floor(h/6.5)%2?0xb8392f:0xd7d9d7,m,[a*k,h,b*k],[c*q,h+1.6,d*q],.024,4)})
  D.circles?.push([764,487,1.2])
 }
 const total=B.commit()
 return {done,report,stock,fences,...total,groups:B.groups,tick:(x,z,alt)=>B.tick(x,z,alt)}
}
