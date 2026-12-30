// The apartment building Omega Home from the developer's plans, checked against drone and
// street photographs of 2024 and 2025. Measures, errors and estimates are in omega.md.
import {kit,place} from './school-kit.js'
import {clear} from './street-building.js'
import {addFixture} from './fixture-lights.js'
import {frame,BASE,OLD,floors,sixth,ground,body,roof,piers,ramp,rampLevel,solids} from './omega-home-data.js'
import {surround,height,paved,parked} from './omega-home-site.js'
const {min,max,abs,round,hypot}=Math
// Colours read from the overcast drone pictures FB01 and FB02 against the white penthouse.
const finishes={
 beige:['plaster_painted',{color:'#c6c2b6'}],soffit:['plaster_painted',{color:'#b5b1a6'}],white:['plaster_white',{color:'#e9e9e6'}],
 dark:['plaster_painted',{color:'#5c5f66'}],black:['plaster_painted',{color:'#34353a'}],
 yellow:['plaster_painted',{color:'#efb73a'}],edge:['plaster_painted',{color:'#565a62'}],cap:['metal_painted',{color:'#33363b',roughness:.55}],
 frame:['metal_painted',{color:'#2f3236',roughness:.5}],sill:['metal_painted',{color:'#33363b',roughness:.55}],
 plinth:['concrete',{color:'#a29d95'}],concrete:['concrete',{color:'#b0aca4'}],ramp:['concrete',{color:'#85817b'}],tile:['tile_porcelain',{color:'#a39e96'}],
 gravel:['river_stones',{color:'#838281'}],vent:['plaster_white',{color:'#dcdcd8'}],metal:['metal_galvanized',{color:'#a7abad'}],
 timber:['wood_planks',{color:'#965a33'}],door:['paint',{color:0x4d5156,roughness:.55}],louvre:['metal_painted',{color:'#5c6066'}],
 room:['paint',{color:0x23211f,roughness:1}],shopRoom:['paint',{color:0x5a5751,roughness:1}],
 curtain:['paint',{color:0xb9b5ab,roughness:.95}],curtainWarm:['paint',{color:0xa6927a,roughness:.95}],
 // Opaque enough for the engine to draw a furnished room behind it, see engine/cook/material-scene.mjs.
 glass:['glass',{opacity:.62}],shopGlass:['glass',{opacity:.6,roughness:.06}],
 rail:['glass',{opacity:.34,color:0xa9bdb8}],frost:['glass',{opacity:.5,roughness:.6,color:0xc4cccb}],
 asphalt:['asphalt_worn',{color:'#75736f'}],paving:['paver_grey',{color:'#8e8a83'}],kerb:['curb_concrete',{color:'#a19e98'}],
 lawn:['grass_lawn',{color:'#424f20'}],line:['paint',{color:0xd4d3cc,roughness:.9}],earth:['earth',{}]
}
export function finishing(city){
 const {T,pbr}=city,own=new Map(),lit=[]
 const get=key=>{
  if(own.has(key))return own.get(key)
  let m
  if(key==='litRoom'||key==='litCloth'){
   // Homes with somebody in: warm cloth and wall, only after dark.
   m=new T.MeshStandardMaterial({color:key==='litRoom'?0x6b5f50:0xc9b797,roughness:1,emissive:key==='litRoom'?0xc98a4a:0xffc27e,emissiveIntensity:0})
   m.name='omega '+key;lit.push(m)
  }else if(key==='lens'){
   m=new T.MeshStandardMaterial({color:0xe4e2da,roughness:.5,emissive:0xffe0b0,emissiveIntensity:0});m.name='omega lens';lit.push(m)
  }else{
   const [name,opts]=finishes[key]
   m=pbr?.get?.(name,opts)
   if(!m){
    // Headless tests run without the scans.
    m=new T.MeshStandardMaterial({color:opts.color??0x8b98a0,roughness:opts.roughness??.8});m.name=key
    if(opts.opacity){m.transparent=true;m.opacity=opts.opacity}
   }
  }
  own.set(key,m);return m
 }
 get.night=v=>{for(const m of lit)m.emissiveIntensity=m.name==='omega litRoom'?v*.6:v*.75}
 return get
}
const W=2.02,D=2.52,win=(a,b)=>[a,b,.5,W,'win'],door=(a,b)=>[a,b,.02,D,'door']
export function omegaHome(city){
 const {T,D:map,scene}=city,at=(s,t)=>place(frame,s,t)
 clear(city,map.blocks.find(b=>b[1]===OLD)?.[0]||ground.map(p=>at(...p)),{margin:1.2,above:.1,shell:true})
 const own={...city,ground:(x,z)=>city.ground(x,z)-BASE},K=kit(own,frame),shop=kit(own,frame),mat=finishing(city)
 const {poly,box,bar,fine,prism,wall,window,tube}=K
 // ---- helpers for the four sides ----
 // P(side,u,h,n): u along the axis of the side, n on the axis it looks along.
 const P=(side,u,h,n)=>side==='N'||side==='S'?[u,h,n]:[n,h,u]
 const out={N:[0,0,-1],S:[0,0,1],E:[1,0,0],W:[-1,0,0]},sign={N:-1,S:1,E:1,W:-1}
 const block=(side,key,lo,hi,h,H,n,m,skip='',k=K)=>side==='N'||side==='S'?k.box(key,lo,h,min(n,m),hi,H,max(n,m),skip):k.box(key,min(n,m),h,lo,max(n,m),H,hi,skip)
 let count=0
 // One wall plane. open: [from, to, sill, head, kind], heights from the floor given in o.floor.
 function face(side,n,lo,hi,h,H,key,open=[],o={}){
  const k=o.kit||K,turn=side==='N'||side==='E',a=turn?hi:lo,b=turn?lo:hi,q=v=>side==='N'||side==='S'?[v,n]:[n,v]
  const holes=open.map(([x,X,y,Y,kind])=>({u:turn?hi-X:x-lo,U:turn?hi-x:X-lo,y:y+(o.floor||0),Y:Y+(o.floor||0),kind}))
  const F=k.wall(key,q(a),q(b),h,H,holes,{skin:o.skin})
  for(const p of holes)opening(k,F,p,o)
  return F
 }
 function opening(k,F,q,o){
  const w=q.U-q.u,n=count++,luck=(n*7919%97)/97
  if(q.kind==='void')return
  if(q.kind==='louvre'||q.kind==='gate'||q.kind==='door2'){
   const d=q.kind==='louvre'?.08:.18
   k.ringFaces(F,F.key,[[q.u,q.y],[q.U,q.y],[q.U,q.Y],[q.u,q.Y]],0,-d)
   k.poly(q.kind==='louvre'?'cap':'door',[F.W(q.u,q.y,-d),F.W(q.U,q.y,-d),F.W(q.U,q.Y,-d),F.W(q.u,q.Y,-d)],F.out)
   const rows=q.kind==='louvre'?round((q.Y-q.y)/.11):q.kind==='gate'?5:0
   k.fine(()=>{for(let i=0;i<rows;i++){
    const y=q.y+(q.Y-q.y)*(i+.5)/rows
    if(q.kind==='louvre')k.poly('louvre',[F.W(q.u,y-.05,-.02),F.W(q.U,y-.05,-.02),F.W(q.U,y+.03,-d+.01),F.W(q.u,y+.03,-d+.01)],[F.out[0],.6,F.out[2]])
    else k.poly('cap',[F.W(q.u,y-.012,-d+.006),F.W(q.U,y-.012,-d+.006),F.W(q.U,y+.012,-d+.006),F.W(q.u,y+.012,-d+.006)],F.out)
   }})
   if(q.kind==='door2')k.fine(()=>k.bar('metal',F.W(q.U-.14,q.y+.95,-d+.05),F.W(q.U-.14,q.y+1.15,-d+.05),.025))
   return
  }
  const tall=q.kind==='door',big=q.kind==='shop',stair=q.kind==='stair'
  const lit=!big&&!stair&&luck<.36
  k.window(F,q,{depth:big?.24:.2,frame:'frame',sill:tall||big?'':'sill',w:big?.06:.075,
   pattern:big?max(0,round(w/1.45)-1):tall?(w<1.1?0:w<2.75?1:2):0,cross:big?.78:tall||stair?0:.36,room:big?2.6:.6,
   curtain:big||stair?'':lit?(luck<.17?['litCloth',0,luck<.09?.3:.45]:['litCloth',0,1]):luck<.6?['curtain',0,.42]:luck<.85?['curtain',.5,1]:luck<.95?['curtainWarm',0,1]:''})
  // Lit back wall: the stairs glow in Fasada-noc.jpg, and some homes leave the cloth half open.
  if(stair||lit&&luck<.17)k.poly('litRoom',[[q.u+.05,q.y+.05],[q.U-.05,q.y+.05],[q.U-.05,q.Y-.05],[q.u+.05,q.Y-.05]].map(([u,y])=>F.W(u,y,-.8)),F.out)
  if(big||stair)return
  // Box of the roller shutter behind the head of the frame.
  const y=q.Y-.24,z=-.19
  k.poly('frame',[F.W(q.u+.02,y,z),F.W(q.U-.02,y,z),F.W(q.U-.02,q.Y-.01,z),F.W(q.u+.02,q.Y-.01,z)],F.out)
 }
 // The same windows on each of the five full floors.
 const stack=(side,n,lo,hi,h,H,key,open,o={})=>{
  if(!open.length)return face(side,n,lo,hi,h,H,key,[],o)
  let y=h
  floors.forEach((L,i)=>{const Y=i<4?L+2.8:H;face(side,n,lo,hi,y,Y,typeof key==='function'?key(i):key,open,{...o,floor:L});y=Y})
 }
 // Parapet of the terrace on top of an outer wall: inner side and dark metal cover.
 const crown=(side,n,lo,hi,H=20,thick=.26,h=sixth)=>{
  const m=n-sign[side]*thick
  poly('beige',[P(side,lo,h,m),P(side,hi,h,m),P(side,hi,H,m),P(side,lo,H,m)],out[side].map(v=>-v))
  block(side,'cap',lo-.03,hi+.03,H,H+.05,m-sign[side]*.03,n+sign[side]*.04)
 }
 // Solid beige frame part, a pier or an end wall, with its cover.
 const pier=(side,lo,hi,back,front,h=3.95,H=20,key='beige')=>{block(side,key,lo,hi,h,H,back,front);block(side,'cap',lo-.03,hi+.03,H,H+.05,back,front+sign[side]*.04)}
 // Frameless panes with open joints in a dark base channel.
 const rail=(side,n,lo,hi,h,H,key='rail')=>{
  const l=hi-lo,c=max(1,round(l/1.28))
  for(let i=0;i<c;i++){
   const a=lo+l*i/c+.008,b=lo+l*(i+1)/c-.008,p=[P(side,a,h,n),P(side,b,h,n),P(side,b,H,n),P(side,a,H,n)]
   poly(key,p,out[side]);poly(key,p,out[side].map(v=>-v))
  }
  block(side,'cap',lo,hi,h-.02,h+.05,n-.03,n+.03)
  fine(()=>block(side,'metal',lo,hi,H,H+.012,n-.008,n+.008))
 }
 // Slab of one balcony: pale ceiling, tiled floor, edge beam in front of the glass.
 const slab=(side,lo,hi,L,back,front,glass,{key='edge',low=L-.45,high=L+.03,cover=false}={})=>{
  // The lowest slab is boxed in down to the overhang.
  block(side,'soffit',lo,hi,L===floors[0]?3.95:L-.3,L-.04,back,glass,'t')
  poly('tile',[P(side,lo,L,back),P(side,hi,L,back),P(side,hi,L,glass),P(side,lo,L,glass)],[0,1,0])
  block(side,key,lo,hi,low,high,glass-sign[side]*.06,front)
  if(cover)block(side,'cap',lo,hi,high,high+.035,glass-sign[side]*.07,front+sign[side]*.03)
  // Round ceiling lamps.
  fine(()=>{const n=max(1,round((hi-lo)/4.4));for(let i=0;i<n;i++){const u=lo+(hi-lo)*(i+.5)/n,m=(back+glass)/2,[s,,t]=P(side,u,0,m);tube('lens',[[s,L-.36,t],[s,L-.3,t]],.13,10)}})
 }
 const levels=[...floors,sixth]
 // Balcony tower between two beige piers. The lowest beam is beige and closes the frame to a U.
 function tower(side,{lo,hi,back,front,glass,doors=[],posts=[],div=[],ac=[],top=true}){
  for(const [a,b] of posts)pier(side,a,b,back-sign[side]*.02,front)
  levels.forEach((L,i)=>{
   if(i===5&&!top)return
   if(i===0){
    slab(side,lo,hi,L,back,front,glass,{key:'beige',low:3.95,high:L+.05,cover:true});rail(side,glass,lo,hi,L+.1,L+1.1)
   }else{
    slab(side,lo,hi,L,back,front,glass,i===5?{low:18.4,high:19.3}:{});rail(side,glass,lo,hi,i===5?19.32:L+.05,i===5?20.12:L+1.1)
   }
   if(i<5){
    face(side,back,lo,hi,L-.05,L+2.62,'dark',doors.map(([a,b])=>door(a,b)),{floor:L})
    for(const d of div)divide(side,d,L,back,glass)
    for(const a of ac)machine(side,a,L,back)
   }
  })
 }
 // Screens between two flats are solid and nearly black (FB05).
 const divide=(side,u,L,back,glass)=>{
  const m=glass-sign[side]*.06,p=[P(side,u,L+.05,back),P(side,u,L+.05,m),P(side,u,L+2.05,m),P(side,u,L+2.05,back)],x=side==='N'||side==='S'?[1,0,0]:[0,0,1]
  poly('black',p,x);poly('black',p,x.map(v=>-v))
  fine(()=>bar('cap',P(side,u,L+2.05,back),P(side,u,L+2.05,m),.035))
 }
 // Outdoor unit behind a lattice screen, 1.45 by 0.65 m in the plans.
 const machine=(side,u,L,back)=>fine(()=>{
  const n=back+sign[side]*.62
  block(side,'vent',u+.25,u+1.2,L+.1,L+.75,back+sign[side]*.15,back+sign[side]*.5)
  for(let i=0;i<9;i++)block(side,'louvre',u,u+1.45,L+.06+i*.1,L+.12+i*.1,n,n+sign[side]*.02)
  for(const a of [u,u+1.41])block(side,'louvre',a,a+.04,L,L+.98,n-sign[side]*.02,n+sign[side]*.03)
 })
 // Yellow band that winds up the facade. main says at which end the tall legs stand, on the
 // third floor the leg changes the end. The two bands in the south are no mirror images.
 // cheek: depth of the beige wall that closes the main end. It stops on the third floor, where the
 // balcony is open to the side and the glass turns the corner (FB02, FB05).
 function meander(side,{lo,hi,main,back,front,glass,doors,leg=1.09,div=[],ac=[],inner=()=>'dark',cheek=0,low=4}){
  const legs={lo:[lo,lo+leg],hi:[hi-leg,hi]},other=main==='lo'?'hi':'lo',deep=front-sign[side]*.4
  const band=(h,H,end)=>{
   block(side,'yellow',lo,hi,h,H,deep,front)
   const a=end&&legs[end][0]===lo?lo+leg:lo-.01,b=end&&legs[end][1]===hi?hi-leg:hi+.01
   block(side,'cap',a,b,H,H+.035,deep-sign[side]*.02,front+sign[side]*.03)
  }
  band(low,5.05,main);band(9.8,10.75,other);band(12.65,13.65,main);band(18.45,19.45)
  const inset=cheek?.12:0,from=main==='lo'?lo+inset:lo,to=main==='hi'?hi-inset:hi
  if(cheek){
   const [a,b]=main==='lo'?[lo,lo+cheek]:[hi-cheek,hi]
   for(const [h,H] of [[3.95,10.75],[12.65,19.45]]){block(side,'beige',a,b,h,H,back-sign[side]*.02,deep);block(side,'cap',a-.01,b+.01,H,H+.035,back,deep)}
   rail(main==='lo'?'W':'E',main==='lo'?lo+.06:hi-.06,min(back,glass),max(back,glass),10.79,11.4)
  }
  const column=(end,h,H)=>block(side,'yellow',...legs[end],h,H,deep,front,'tb')
  column(main,5.05,9.8);column(other,10.75,12.65);column(main,13.65,18.45)
  levels.forEach((L,i)=>{
   const end=i===2?other:main,[a,b]=i===5?[lo,hi]:end==='lo'?[lo+leg,hi]:[lo,hi-leg]
   if(i===1||i===4){
    const [m,n]=legs[end];slab(side,a,b,L,back,front,glass)
    const M=max(m,from),N=min(n,to);block(side,'soffit',M,N,L-.3,L-.04,back,deep,'t');poly('tile',[P(side,M,L,back),P(side,N,L,back),P(side,N,L,deep),P(side,M,L,deep)],[0,1,0])
   }else{
    block(side,'soffit',from,to,i?L-.3:3.98,L-.04,back,deep,'t')
    poly('tile',[P(side,from,L,back),P(side,to,L,back),P(side,to,L,deep),P(side,from,L,deep)],[0,1,0])
   }
   const foot=[5.09,7.45,10.79,13.69,16.15,19.49][i]
   rail(side,glass,a,b,foot,i===5?20.12:L+1.1)
   if(i<5){
    face(side,back,lo,hi,L-.05,L+2.62,inner(i),doors.map(([x,X,sill])=>sill?win(x,X):door(x,X)),{floor:L})
    for(const d of div)divide(side,d,L,back,glass)
    for(const u of ac)machine(side,u,L,back)
   }
  })
 }
 // Recess between two frame parts: beige lintel in the front plane, closed at the top.
 const lintel=(side,lo,hi,back,front,h=18.4,H=19.95)=>{
  const m=front-sign[side]*.28
  block(side,'beige',lo,hi,h,H,m,front);block(side,'soffit',lo,hi,h,18.96,back,m,'t');poly('tile',[P(side,lo,sixth,back),P(side,hi,sixth,back),P(side,hi,sixth,m),P(side,lo,sixth,m)],[0,1,0])
  block(side,'cap',lo-.03,hi+.03,H,H+.05,m-sign[side]*.04,front+sign[side]*.04)
 }

 // ---- north side ----
 pier('N',-9.8,-7.7,-10.95,-11.44)
 face('N',-11.44,-7.7,-3.63,3.95,20,'beige');crown('N',-11.44,-7.7,-3.63)
 face('E',-3.63,-11.44,-10.86,3.95,20,'beige');crown('E',-3.63,-11.44,-10.86)
 stack('N',-10.86,-3.63,-1.23,3.95,20,'dark',[win(-2.86,-2)]);crown('N',-10.86,-3.4,-1.23)
 face('W',-1.23,-12.33,-10.86,3.95,20,'beige');crown('W',-1.23,-12.33,-10.86)
 // Loggia of the corner, open to the west.
 pier('N',-1.23,2.8,-15.04,-15.44);pier('N',2.4,2.8,-14.74,-15.04)
 levels.forEach((L,i)=>{
  poly('tile',[[-1.05,L,-15.04],[2.8,L,-15.04],[2.8,L,-12.33],[-1.05,L,-12.33]],[0,1,0]);box('soffit',-1.05,i?L-.3:3.95,-15.04,2.8,L-.04,-12.33,'t')
  if(i===0)box('beige',-1.23,3.95,-15.04,-.99,L+.05,-12.33);else box('edge',-1.23,i===5?18.4:L-.45,-15.04,-.99,i===5?19.3:L+.03,-12.33)
  rail('W',-1.05,-15.04,-12.33,i===5?19.32:L+(i?.05:.1),i===5?20.12:L+1.1)
  if(i<5){divide('N',2.6,L,-13.33,-14.68);face('N',-12.33,-1.23,2.37,L-.05,L+2.62,'dark',[door(-.44,1.95)],{floor:L});face('W',2.37,-13.33,-12.33,L-.05,L+2.62,'soffit')}
 })
 meander('N',{lo:2.8,hi:12.92,main:'hi',cheek:.5,back:-13.33,front:-15.13,glass:-14.83,doors:[[2.98,4.3],[7.28,8.59],[9.52,11.9]],div:[5.82],ac:[4.35],inner:i=>i===2?'white':'dark'})
 // The two stairs: white field, dark strip, a window at every half landing.
 for(const [a,b,c,d] of [[12.87,15.09,13.6,14.4],[33.54,35.71,34.26,35.03]]){
  const mid=(c+d)/2,x=mid-.62,X=mid+.62
  face('N',-13.33,a,x,3.95,20,'white');face('N',-13.33,X,b,3.95,20,'white')
  let y=3.95
  floors.forEach((L,i)=>{const Y=i<4?L+4:20;face('N',-13.33,x,X,y,Y,'black',i<5?[[c,d,min(2.45,20-L-1.5),min(3.9,20-L-.05),'stair']]:[],{floor:L});y=Y})
  block('N','cap',a,b,20,20.05,-13.1,-13.37)
 }
 for(const [a,b,H] of [[15.09,15.57,21.5],[33.02,33.54,21.5]])pier('N',a,b,-13.33,-15.48,3.95,H)
 tower('N',{lo:15.57,hi:20.33,back:-13.33,front:-15.48,glass:-15.12,doors:[[17.13,20.05]],posts:[[20.33,20.84]],ac:[15.6]})
 tower('N',{lo:20.84,hi:27.87,back:-12.43,front:-14.54,glass:-14.33,doors:[[21.42,24.15],[25.15,26.4]],ac:[26.42]})
 face('E',20.84,-13.33,-12.43,3.95,20,'soffit');face('W',27.87,-13.33,-12.43,3.95,20,'soffit')
 tower('N',{lo:28.36,hi:33.02,back:-13.33,front:-15.48,glass:-15.12,doors:[[28.6,31.52]],posts:[[27.87,28.36]],ac:[31.55]})
 meander('N',{lo:35.71,hi:45.92,main:'lo',cheek:.5,back:-13.33,front:-15.13,glass:-14.83,doors:[[36.82,39.02],[39.8,41.26],[43.63,44.43]],div:[42.75],ac:[41.28,44.45],inner:i=>i===2?'white':'dark'})
 face('N',-15.48,45.92,50.23,3.95,21.5,'beige');face('W',45.92,-15.48,-13.33,3.95,21.5,'beige');crown('N',-15.48,45.92,50.23,21.5)
 pier('N',50.23,52.38,-15.08,-15.48)

 // ---- east side ----
 pier('E',-10.28,-9.76,50.23,52.38);pier('E',-15.48,-15.08,52.0,52.38)
 tower('E',{lo:-15.08,hi:-10.28,back:50.23,front:52.38,glass:52.1,doors:[[-14.66,-13.16],[-11.76,-10.3]]})
 stack('E',50.23,-9.76,-5.02,3.95,18.4,'dark',[win(-8.4,-7.5),win(-7.27,-6.37)]);lintel('E',-9.76,-5.02,50.23,51.98)
 pier('E',-5.02,-4.52,50.23,51.98)
 meander('E',{lo:-4.52,hi:1.17,main:'lo',back:50.23,front:51.98,glass:51.6,doors:[[-3.78,-2.93,1],[-2.2,-.3]],ac:[-.28]})
 stack('E',51.98,1.17,9.48,3.95,20,'beige',[win(2.33,3.25),win(3.52,4.4)]);crown('E',51.98,1.17,9.48)
 face('N',1.17,50.23,51.98,3.95,20,'beige')

 // ---- south side, east block ----
 pier('S',51.48,51.97,8.33,9.48)
 stack('S',8.33,47.48,51.48,3.95,18.4,'dark',[win(47.93,48.81),win(50.1,50.97)]);lintel('S',47.48,51.48,8.33,9.48)
 tower('S',{lo:42.82,hi:46.99,back:8.33,front:10.43,glass:10.25,doors:[[42.95,45.2]],posts:[[42.32,42.82],[46.99,47.48]],ac:[45.4]})
 stack('S',8.33,39.4,41.95,3.35,18.4,'dark',[win(39.85,40.72),win(40.98,41.86)]);face('S',8.33,39.4,41.95,18.4,20,'white');face('S',8.33,41.95,42.32,3.95,20,'white');crown('S',8.33,39.4,42.32)
 meander('S',{lo:30,hi:39.58,main:'hi',cheek:.5,back:8.33,front:10.12,glass:9.83,doors:[[30.2,31],[31.6,33.7],[36.68,38.9]],div:[35.2],ac:[33.72,35.22],inner:i=>i===2?'white':'dark'})
 for(const L of floors){face('S',8.33,28.22,30,L-.05,L+2.62,'dark',[[28.9,29.6,.5,W,'win']],{floor:L});box('soffit',28.22,L===floors[0]?3.95:L-.3,8.33,30,L-.04,9.75,'t');poly('tile',[[28.22,L,8.33],[30,L,8.33],[30,L,9.75],[28.22,L,9.75]],[0,1,0])}
 face('N',9.75,28.22,30,3.95,20,'soffit')

 // ---- south side, south block ----
 face('E',30,9.75,15.92,3.95,20,'beige');crown('E',30,9.75,15.92);pier('S',29.5,29.99,14.83,15.92)
 stack('S',14.83,25.39,29.5,3.95,18.4,'dark',[win(26,26.9),win(28.2,29.1)]);lintel('S',25.39,29.5,14.83,15.92)
 tower('S',{lo:20.85,hi:24.9,back:14.83,front:16.95,glass:16.75,doors:[[21,23.3]],posts:[[20.33,20.85],[24.9,25.39]],ac:[23.4]})
 meander('S',{lo:10.71,hi:20.33,main:'lo',cheek:.4,back:14.83,front:16.6,glass:16.3,doors:[[11.2,12.9],[14.45,16.8],[17.3,18.86]],div:[17.2],ac:[12.92,18.86],inner:i=>i===2?'white':'dark'})
 face('S',14.83,8.12,9,3.95,20,'white');face('S',14.83,9.97,10.86,3.95,20,'white');stack('S',14.83,9,9.97,3.2,20,'black',[win(9.04,9.93)]);crown('S',14.83,8.12,10.86)
 tower('S',{lo:3.56,hi:7.62,back:14.83,front:16.95,glass:16.75,doors:[[3.9,5.17],[6.37,7.58]],posts:[[3.06,3.56],[7.62,8.12]],div:[5.62]})
 // One grey: the near black strip beside the pier in FB05 is its shadow, FB01 shows none.
 stack('S',14.83,-1.03,3.06,3.98,18.4,'dark',[win(-.57,.32),win(1.82,2.7)]);lintel('S',-1.03,3.06,14.83,15.82)
 pier('S',-1.52,-1.03,14.83,15.82,3.48)

 // ---- west side ----
 stack('W',-1.53,7.83,15.82,3.45,20,'beige',[win(8.84,9.74),win(10.13,11.01),win(11.43,12.32)]);crown('W',-1.53,7.83,15.82)
 face('N',7.83,-1.53,.82,3.95,20,'beige');crown('N',7.83,-1.53,.82)
 meander('W',{lo:1.65,hi:7.83,main:'lo',low:3.42,back:.82,front:-1.24,glass:-1,doors:[[2.76,4.97],[5.28,6.18,1]],ac:[6.3]})
 face('W',-1.24,.05,1.65,3.42,20,'white');face('S',1.65,-1.24,.82,3.95,20,'soffit');crown('W',-1.24,.05,1.65)
 stack('S',.05,-3.63,-1.72,3.2,20,'dark',[win(-2.78,-1.9)]);face('S',.05,-1.72,-1.24,3.95,20,'white');crown('S',.05,-3.63,-1.24)
 face('E',-3.63,.05,1.9,3.95,20,'beige');crown('E',-3.63,.05,1.9)
 stack('S',1.9,-7.7,-3.63,3.95,20,'beige',[win(-6.6,-5.71)]);crown('S',1.9,-8.9,-3.63);pier('W',1.42,1.9,-7.7,-8.9)
 // No picture of the finished west recess exists: dark like the other three.
 stack('W',-7.7,-4.52,1.42,3.95,18.4,'dark',[win(-4.2,-3.32),win(-3,-2.1),win(0,.86)]);lintel('W',-4.52,1.42,-7.7,-8.9)
 pier('W',-5.02,-4.52,-7.7,-9.8)
 tower('W',{lo:-10.95,hi:-5.02,back:-7.7,front:-9.8,glass:-9.55,doors:[[-8.9,-5.96]]})

 // Underside of the overhang and the floor of the roof terraces.
 const flat=(key,line,h,up)=>{for(const t of T.ShapeUtils.triangulateShape(line.map(p=>new T.Vector2(...p)),[]))poly(key,t.map(i=>[line[i][0],h,line[i][1]]),[0,up,0])}
 flat('soffit',body,3.95,-1);flat('tile',body,sixth,1)

 // ---- pergolas ----
 const post=(s,t,a=.24,b=.2)=>box('beige',s-a,20.05,t-b,s+a,20.95,t+b,'b')
 const beam=(s,t,S,U)=>{box('beige',s,20.95,t,S,21.55,U);box('cap',s-.03,21.55,t-.03,S+.03,21.6,U+.03)}
 // Rows of upright timber boards between two beams, they run outward and share one purlin.
 const slats=(s,t,S,U,along)=>{
  box('timber',along?s:(s+S)/2-.04,21.34,along?(t+U)/2-.04:t,along?S:(s+S)/2+.04,21.46,along?(t+U)/2+.04:U)
  const l=along?S-s:U-t,n=round(l/.27)
  for(let i=0;i<n;i++){const v=(i+.5)*l/n;if(along)box('timber',s+v-.02,21.18,t,s+v+.02,21.34,U);else box('timber',s,21.18,t+v-.02,S,21.34,t+v+.02)}
  if(along){const e=t<0?t:U-.05;box('timber',s,21.16,e,S,21.38,e+.05)}else{const e=s<0?s:S-.05;box('timber',e,21.16,t,e+.05,21.38,U)}
 }
 for(const [a,b,t,U] of [[3.06,8.12,14.85,16.95],[20.33,25.39,14.85,16.95],[42.32,47.48,8.32,10.43]]){
  for(const s of [a,b-.5]){post(s+.25,U-.22);beam(s,t,s+.5,U)}
  slats(a+.5,t,b-.5,U-.05,true)
 }
 for(const s of [20.33,27.86]){post(s+.25,-15.26);beam(s,-15.48,s+.5,-13.35)}
 slats(20.83,-15.43,27.86,-13.35,true)
 post(52.16,-15.26,.2);post(52.16,-10.02,.2);beam(50.23,-15.48,52.38,-15.08);beam(50.23,-10.28,52.38,-9.8);slats(50.4,-15.08,52.33,-10.28,false)
 post(-9.58,-11.22,.2);post(-9.58,-4.78,.2);beam(-9.8,-11.44,-7.7,-10.95);beam(-9.8,-5.02,-7.7,-4.52);slats(-9.75,-10.95,-7.8,-5.02,false)

 // ---- white penthouse ----
 const g=(a,b,H=2.55)=>[a,b,.16,H,'door']
 const attic=[['N',-13.33,2.4,3.97],['E',3.97,-13.33,-12.3],['W',2.4,-13.33,-8.3],['N',-12.3,3.97,12.38,[g(3.99,5.55),g(6.87,8.66),g(9.54,11.33)]],
  ['N',-12.3,15.5,33.2,[g(16.3,19.2),g(21.4,24.2),g(25.15,27.1),g(29.1,32.1)]],['N',-12.3,36.2,42.6,[g(37.3,39.3),g(39.85,41.85)]],['W',42.6,-13.3,-12.3],
  ['N',-13.3,42.6,46.2,[g(43.7,44.5)]],['E',46.2,-13.3,-10.2],['N',-10.2,46.2,48.35],['E',48.35,-10.2,-4.95,[g(-8.85,-5.35)]],['N',-4.95,48.35,50.2],
  ['E',50.2,-4.95,1.5,[g(-3.97,-3.07),g(-2.15,-1.25),g(-.35,.55)]],['S',1.5,48.35,50.2],['E',48.35,1.5,4.9,[g(2.2,3.9)]],['S',4.9,47.2,48.35],['E',47.2,4.9,6.28],
  ['S',6.28,28.25,47.2,[g(29.3,31.1),g(32,35),g(36.15,37),g(37.35,38.2),g(39.7,41.5),g(43.6,44.5),g(44.8,45.7)]],['E',28.25,6.28,11.42],['S',11.42,24.75,28.25,[g(25.45,27.75)]],
  ['E',24.75,11.42,12.97],['S',12.97,3.7,24.75,[g(4.1,5),g(6.3,8.9),g(9.1,10.67),g(13.35,16.3),g(17.55,20.1),g(21.1,24.1)]],['W',3.7,8.25,12.97,[g(8.4,10.1)]],['S',8.25,.85,3.7],
  ['W',.85,1.2,8.25,[g(2.6,4.37),g(5.1,6.9)]],['N',1.2,.85,1.65],['W',1.65,.07,1.2],['S',.07,-1.2,1.65,[g(.14,1.28)]],['W',-1.2,-1.44,.07],['S',-1.44,-5.95,-1.2,[g(-3.88,-1.32)]],
  ['W',-5.95,-8.3,-1.44,[g(-7.58,-5.06),g(-4.2,-3.2)]],['N',-8.3,-5.95,2.4,[g(-4.69,-1.2),g(-.95,-.12)]]]
 // The walls behind the white columns are anthracite, returns and flush walls white (FB01, FB02).
 for(const [side,n,lo,hi,open] of attic)face(side,n,lo,hi,sixth,21.6,open&&n!==50.2?'dark':'white',open,{floor:sixth})
 for(const q of [[20.4,-13.33,20.85,-12.3],[27.9,-13.33,28.35,-12.3],[28.25,7.9,30,8.2],
  [-7.65,-1.3,-7.25,.1],[-7.25,-.25,-6.35,.1],[-7.65,-9.8,-7.25,-8.45],[-4.65,-9.8,-3.75,-9.1],[.15,13.35,.5,14.8],[.5,14.45,1.55,14.8],
  ...[[3.05,3.55],[7.62,8.1],[12.95,13.35],[16.95,17.3],[20.3,20.8],[24.5,25.35]].map(([a,b])=>[a,14.25,b,14.7]),[27.95,13.5,28.3,14.8],[26.9,14.45,27.95,14.8],
  [35.1,7.95,36.2,8.2],[42.3,7.7,42.8,8.25],[47,7.7,47.5,8.25],[49.85,6.7,50.2,8.3],[48.5,7.95,49.85,8.3],[49.75,-13.3,50.2,-12.05],[49.5,-10.3,50.2,-9.8]])box('white',q[0],sixth,q[1],q[2],21.6,q[3],'tb')
 // Roof slab: white fascia with a dark cover, gravel behind the parapet.
 prism('white',roof,21.6,23.2,{top:'',bottom:true})
 const shift=(line,d)=>line.map((p,i)=>{
  const n=(a,b)=>{const l=hypot(b[0]-a[0],b[1]-a[1]);return [-(b[1]-a[1])/l,(b[0]-a[0])/l]},a=n(line.at(i-1),p),b=n(p,line[(i+1)%line.length])
  return [p[0]+(a[0]+b[0])*d,p[1]+(a[1]+b[1])*d]
 })
 const rim=shift(roof,.32),lip=shift(roof,-.05)
 roof.forEach((p,i)=>{
  const j=(i+1)%roof.length,q=rim[i],r=rim[j],m=[-(roof[j][1]-p[1]),0,roof[j][0]-p[0]]
  poly('white',[[q[0],22.8,q[1]],[r[0],22.8,r[1]],[r[0],23.2,r[1]],[q[0],23.2,q[1]]],m)
  const a=lip[i],b=lip[j]
  poly('cap',[[a[0],23.25,a[1]],[b[0],23.25,b[1]],[r[0],23.25,r[1]],[q[0],23.25,q[1]]],[0,1,0])
  poly('cap',[[a[0],23.13,a[1]],[b[0],23.13,b[1]],[b[0],23.25,b[1]],[a[0],23.25,a[1]]],m.map(v=>-v))
  poly('cap',[[q[0],23.2,q[1]],[r[0],23.2,r[1]],[r[0],23.25,r[1]],[q[0],23.25,q[1]]],m)
 })
 flat('gravel',rim,22.85,1)
 // The two stair and lift towers.
 for(const [a,b,c,d] of [[12.46,15.25,13.6,14.4],[33.25,36.08,34.26,35.03]]){
  face('N',-13.36,a,b,sixth,25.4,'white',[[c,d,20.6,24.4,'stair']]);face('S',-4.72,a,b,22.8,25.4,'white',[[a+.55,a+1.5,22.95,25,'door2']])
  face('W',a,-13.36,-4.72,sixth,25.4,'white');face('E',b,-13.36,-4.72,sixth,25.4,'white')
  box('cap',a-.04,25.4,-13.4,b+.04,25.46,-4.68,'b')
  box('gravel',a+.3,25.4,-13.06,b-.3,25.47,-5.02,'b')
 }
 // Vent heads, feet read from the straightened drone pictures FB01 and FB02 (0.4 m).
 for(const [s,t] of [[.2,-2.3],[4.3,-2.8],[6,-3.7],[6.8,-2.3],[10.2,-2.5],[12,-3.2],[10.5,-.5],[15.7,-1.5],[16.5,-2.5],[21.8,-2.5],[23.2,-4.3],[23.7,-2.2],[23.6,.5],[27.2,.2],[28.6,-3.6],[28.4,-2.1],[31,-5.6],[4.9,2.2],[4.9,3.7],[14,2.3],[12.2,3.5],
  [13.7,5.6],[11,7.6],[18.2,6.3],[21.3,5.8],[23.2,6.4],[21.2,8],[23.3,7.6],[9.2,9.6],[22.8,10.1],[25,9.5],[25,3.4],[23.3,3.5],[32.6,1.7],[32.3,2.6],[30.2,6.5],[36.8,1.4],[37,-2.3],[38.3,-2.4],[41,2],[41.3,.6],[42.8,2.2],[46,3],[46.4,.7],[47.8,1.4],[48.4,-1.8],[44.7,-7],[42.5,-4.4],[44,-4.6]]){
  // Black foot, white shaft, slab on a dark gap. Size and height differ from vent to vent in FB02.
  const v=abs(s*7.3+t*3.1)%1,a=.2+.1*(v*3%1),top=23.27+.3*v
  box('cap',s-a-.02,22.85,t-a-.02,s+a+.02,23.06,t+a+.02,'b');box('vent',s-a,23.06,t-a,s+a,top,t+a,'b');box('cap',s-a+.05,top,t-a+.05,s+a-.05,top+.08,t+a-.05,'tb');box('vent',s-a-.06,top+.08,t-a-.06,s+a+.06,top+.14,t+a+.06)
 }
 for(const [s,t,a,b,h] of [[17.6,4.4,.5,.4,.95],[20.4,4.4,.5,.4,.95],[15.6,11.2,.55,.4,.9],[18.2,9.6,.35,.35,.9],[37.3,4.2,.6,.45,.95],[12.7,-.3,.5,.45,.9]])box('metal',s-a,22.9,t-b,s+a,22.9+h,t+b)
 for(const q of [[[17.6,23.55,4.2],[20.4,23.55,4.2]],[[15.6,23.5,11.1],[18.3,23.5,11.1]],[[37.3,23.6,4.2],[40.6,23.6,2.2]]])bar('metal',...q,.28,.24)

 // ---- white ground floor ----
 const base=[[.39,'plinth']],low=-1.6
 const G=(side,n,lo,hi,open=[],key='white')=>face(side,n,lo,hi,low,3.97,key,open,{kit:shop,skin:base})
 const sh=(a,b)=>[a,b,.04,3.2,'shop'],lv=(a,b)=>[a,b,2.35,3.2,'louvre']
 G('W',-7.65,-9.87,.1,[sh(-8.9,-5.95),sh(-4.15,-2.33),sh(-2.28,-1.3)])
 G('S',.1,-7.65,5.53,[sh(-6.75,-4.03),sh(-2.75,-1.87),sh(1.83,4.83)])
 // West wall of the south block, the ramp runs below its floor.
 G('W',5.53,.1,ramp.n);G('W',5.53,ramp.s,14.8,[sh(8.65,9.85),sh(9.93,10.9),sh(12.9,13.95)])
 face('W',5.53,ramp.n,ramp.s,-.3,3.97,'white',[sh(2.35,4.45),sh(5.5,7.65)],{kit:shop,skin:base})
 G('S',14.8,5.53,28.35,[sh(6.3,7.65),sh(9.05,9.95),sh(11.1,12.85),sh(14.45,16.85),sh(17.3,19.3),sh(21,23.35),[25.85,26.9,.04,3.2,'shop']])
 G('E',28.35,8.35,14.8,[sh(11.4,13.7)])
 // Parking behind the east part: ventilation grilles high in the white wall. In the south they
 // sit in one black band (reel of the finished wall), in the north singly (photo of February 2025).
 const band=(side,n,lo,hi,a,b,open,key)=>{
  face(side,n,lo,hi,low,2.2,'white',[],{kit:shop,skin:base});face(side,n,lo,a,2.2,3.97,'white',[],{kit:shop});face(side,n,b,hi,2.2,3.97,'white',[],{kit:shop})
  face(side,n,a,b,2.2,3.35,key,open,{kit:shop});face(side,n,a,b,3.35,3.97,'white',[],{kit:shop})
 }
 band('S',8.35,28.35,50.2,29.9,48.95,[lv(30.2,31.05),lv(31.7,33.65),lv(36.55,38.5),lv(39.85,41.8),lv(43.25,45.2),lv(47.95,48.85)],'black')
 G('E',50.2,-13.35,8.35,[[-3.9,.55,0,2.3,'gate']])
 band('N',-13.35,35.7,50.2,36.4,48.7,[lv(36.8,38.8),lv(40.25,42.2),lv(43.25,45.2),lv(46.5,48.5)],'white')
 G('N',-13.35,27.85,35.7,[[29.4,31.1,.02,3.2,'shop'],[34.25,35.05,.42,2.52,'stair']])
 G('W',27.85,-13.35,-12.4);G('N',-12.4,20.85,27.85,[[21.45,22.75,.02,2.3,'door2'],lv(25.1,27.1)]);G('E',20.85,-13.35,-12.4)
 G('N',-13.35,2.35,20.85,[lv(3.1,5.05),lv(6.65,8.6),[9.5,10.95,.02,2.3,'door2'],[13.6,14.4,.42,2.52,'stair'],[17.5,19.2,.02,3.2,'shop']])
 G('W',2.35,-13.35,-12.33);G('N',-12.33,-1.2,2.35,[sh(-.45,1.95)]);G('W',-1.2,-12.33,-10.85);G('N',-10.85,-4.1,-1.2,[sh(-2.85,-2)]);G('W',-4.1,-10.85,-9.87);G('N',-9.87,-7.65,-4.1,[sh(-6.7,-4.6)])
 for(const [s,t,a,b] of piers){box('white',s-a,.39,t-b,s+a,3.97,t+b,'t');box('plinth',s-a+.04,low,t-b+.04,s+a-.04,.39,t+b-.04,'tb')}
 // White fascia flush with the south pier, downstand beams of the passage ceiling. Heights
 // solved in FB05: 3.45 for every lower edge over the passage, within 0.06 m.
 box('white',-1.03,3.45,14.2,5.53,3.98,14.83);box('soffit',.85,3.42,.1,1.45,3.95,14.2,'t')
 for(const t of [1.05,7.87])box('soffit',t<2?-1.2:-1.5,3.42,t,5.53,3.95,t+.6,'t')
 box('soffit',-1.51,3.45,7.85,-1.08,3.95,14.83,'t');box('soffit',-1.22,3.42,.07,-.8,3.95,7.85,'t')
 // Lamps of the passage, the doors and the ramp.
 const lamp=(s,h,t,power=5,radius=9)=>{box('cap',s-.17,h-.07,t-.17,s+.17,h,t+.17,'t');poly('lens',[[s-.12,h-.075,t-.12],[s+.12,h-.075,t-.12],[s+.12,h-.075,t+.12],[s-.12,h-.075,t+.12]],[0,-1,0]);const [x,z]=at(s,t);addFixture(scene,{x,y:BASE+h-.1,z},0xffe2b8,radius,power)}
 lamp(3.3,3.95,11.6);lamp(3.3,3.95,4.6);lamp(-5,3.95,1);lamp(18.35,3.95,-14.4,4,7);lamp(30.25,3.95,-14.4,4,7)

 // ---- garage ramp ----
 {
  const {west,cut,door:end,n,s,floor,wall:w,top}=ramp,N=14
  for(let i=0;i<N;i++){const a=west+(ramp.foot-west)*i/N,b=west+(ramp.foot-west)*(i+1)/N;poly('ramp',[[a,rampLevel(a),n],[b,rampLevel(b),n],[b,rampLevel(b),s],[a,rampLevel(a),s]],[0,1,0])}
  poly('ramp',[[ramp.foot,floor,n],[end,floor,n],[end,floor,s],[ramp.foot,floor,s]],[0,1,0])
  for(const [t,d,k] of [[n,1,-1],[s,-1,1]]){
   poly('concrete',[[west,floor-.1,t],[end,floor-.1,t],[end,-.3,t],[cut,-.3,t],[cut,top,t],[west,top,t]],[0,0,d])
   box('concrete',west,-1.4,min(t,t+k*w),cut+w,top,max(t,t+k*w),k<0?'s':'n')
   box('cap',west-.03,top,min(t,t+k*w)-.03,cut+w+.03,top+.05,max(t,t+k*w)+.03)
  }
  box('concrete',cut,-.3,n,cut+w,top,s);box('cap',cut-.03,top,n,cut+w+.03,top+.05,s)
  poly('concrete',[[cut,-.3,n],[end,-.3,n],[end,-.3,s],[cut,-.3,s]],[0,-1,0])
  // Floor of the passage behind the opening, then the sectional door.
  poly('paving',[[cut+w,-.02,n],[5.55,-.02,n],[5.55,-.02,s],[cut+w,-.02,s]],[0,1,0])
  face('W',end,n,s,floor,-.3,'concrete',[[1.95,7.45,floor+.02,floor+2.3,'gate']])
  for(const x of [-5.7,7.4]){const y=rampLevel(x)+.006;poly('cap',[[x-.13,y,n],[x+.13,rampLevel(x+.13)+.006,n],[x+.13,rampLevel(x+.13)+.006,s],[x-.13,y,s]],[0,1,0])}
  const [x,z]=at(7.5,4.7);addFixture(scene,{x,y:BASE-.5,z},0xfff0d2,7,5)
 }
 // ---- collision ----
 for(const p of solids)map.blocks.push([p.map(q=>at(...q)),0])
 // ---- group, levels and night ----
 const far=new T.Group(),near=new T.Group();far.name='Omega Home';near.name='Omega Home · detalji'
 let triangles=0
 triangles+=surround(city,{K,shop,far,near,mat,at})
 triangles+=K.finish(far,near,mat,'Omega Home')
 triangles+=shop.finish(far,near,key=>mat({glass:'shopGlass',room:'shopRoom'}[key]||key),'Omega Home izlog')
 for(const group of [far,near]){
  group.userData.street=true
  group.traverse(m=>{if(!m.isMesh)return;m.geometry.translate(0,BASE,0);m.geometry.computeBoundingSphere();if(m.name.endsWith('rail')||m.name.endsWith('frost'))m.name=m.name.replace(/ · .*/,' ograda');if(/lit(Room|Cloth)|lens/.test(m.name))m.castShadow=false;m.userData.street=true})
  scene.add(group)
 }
 const [cx,cz]=at(22,1);let last=-1
 function tick(p,night=0){
  near.visible=hypot(p.x-cx,p.z-cz)<130&&(p.y===undefined||abs(p.y-BASE)<90)
  if(abs(night-last)>.01||night!==last&&(night===0||night===1)){last=night;mat.night(night)}
 }
 return {group:far,detail:near,tick,height,paved,cars:parked.map(([s,t,a])=>[...at(s,t),a+.1954769]),triangles}
}
