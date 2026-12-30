// IN VIVO in Željeznička, the pink station of the town. Rebuilt from the owner's walk film,
// 36:36 to 37:14: the shop fills its mapped outline, the canopy reaches almost to the
// pavement, and the forecourt is one asphalt sheet up to the edge of the street.
// u runs along the shop front, v towards the street. The street edge is at v 28.6.
import {builder,front,frame,inside} from './roadside-kit.js'
import {addFixture} from './fixture-lights.js'
const {hypot,min,max,floor,ceil,PI,sin,cos,atan2}=Math

export const PINK_STATION=8230214371
const SITE=[-24.84,72.73,-2.158],MAGENTA=0xb3205c,PINK=0xc63273,PALE=0xc9cbcb,GREY=0x8b8f91,DARK=0x25282a
// asphalt and the pavement behind the low wall
const YARD=[[-19,28.55],[36,28.55],[36,-8],[16.2,-8],[14.9,7.8],[-19,7.8]]

export const pinkYard=()=>{const F=frame(...SITE);return YARD.map(p=>F.at(...p))}

export function preparePink(D){
 if(!D.trees)return
 const F=frame(...SITE),f=(x,z)=>inside(YARD,...F.local(x,z))
 D.trees=D.trees.filter(t=>!f(t[0],t[1]))
}

export function pinkStation({T,scene,D,pbr,kit=null},land){
 const B=builder({T,scene,D,pbr},'Benzinska pumpa IN VIVO',{range:700,near:130,atlas:1024})
 const {face,box,bar,post,wall,room,slab,sign,paint,text,detail}=B
 const F=frame(...SITE),W=frame(0,0,0,0),level=(u,v)=>land(...F.at(u,v))+.155
 const base=level(0,16),f=F.lift(base),low=(u,v)=>level(u,v)-base
 const solid=(q)=>D.blocks.push([q.map(p=>F.at(...p)),'fuel-pink-'+D.blocks.length])
 const rect=(a,b,c,d)=>solid([[a,c],[a,d],[b,d],[b,c]])
 B.at('sve',...F.at(0,14),base)

 // ---- lettering -----------------------------------------------------------------------
 // the folded shirt of the brand with the small square beside its collar
 const shirt=(g,x,y,s,fill)=>{
  g.save();g.translate(x,y);g.scale(s,s);g.fillStyle=fill
  g.beginPath();g.moveTo(.06,.3);g.lineTo(.42,.12);g.lineTo(.62,.36);g.lineTo(.98,.24);g.lineTo(1.02,.6);g.lineTo(.74,.62);g.lineTo(.74,1);g.lineTo(.24,1);g.lineTo(.24,.68);g.lineTo(.04,.62);g.closePath();g.fill()
  g.translate(.95,.08);g.rotate(.5);g.fillRect(-.09,-.09,.18,.18);g.restore()
 }
 const font='700 {}px "Trebuchet MS", Arial, sans-serif'
 const brand=(g,w,h,mark,a,b)=>{shirt(g,2,h*.04,h*.86,mark);text(g,'iN',h*1.12,h*.24,h*.86,h*.56,{fill:a,font});text(g,'VIVO',h*2.06,h*.24,w-h*2.1,h*.56,{fill:b,font})}
 paint('logo',420,96,(g,w,h)=>brand(g,w,h,'#c22267','#f1f1ef','#c22267'));paint('logo~',420,96,(g,w,h)=>brand(g,w,h,'#7d1845','#8f9395','#7d1845'))
 const fill=(key,w,h,bg,draw)=>paint(key,w,h,(g)=>{g.fillStyle=bg;g.fillRect(0,0,w,h);draw(g,w,h)})
 fill('board',560,90,'#bb2464',(g,w,h)=>{shirt(g,w*.09,h*.12,h*.72,'#f0eeec');text(g,'BP',w*.12,h*.42,h*.42,h*.24,{fill:'#bb2464'});text(g,'iN VIVO',w*.27,h*.26,w*.55,h*.48,{fill:'#f3f0ee',font})})
 fill('fascia',900,62,'#8f1d4b',(g,w,h)=>{shirt(g,w*.015,h*.18,h*.6,'#e9dfe0');text(g,'VIVO',w*.075,h*.27,w*.12,h*.46,{fill:'#eee6e4',font});text(g,'SHOP',w*.3,h*.27,w*.13,h*.46,{fill:'#eee6e4',font});text(g,'CAFFE BAR',w*.51,h*.27,w*.23,h*.46,{fill:'#eee6e4',font});shirt(g,w*.82,h*.18,h*.6,'#e9dfe0');text(g,'VIVO',w*.875,h*.27,w*.11,h*.46,{fill:'#eee6e4',font})})
 fill('open',300,70,'#ece9e6',(g,w,h)=>{text(g,'OTVORENO',w*.04,h*.27,w*.5,h*.48,{fill:'#b3204f',font:'700 {}px "Arial Narrow", Arial, sans-serif'});text(g,'0-24',w*.62,h*.18,w*.33,h*.64,{fill:'#b3204f'})})
 fill('wash',620,72,'#a81d57',(g,w,h)=>text(g,'AUTOPRAONICA',w*.07,h*.22,w*.86,h*.56,{fill:'#f3ece8'}))
 fill('power',460,60,'#1c1e21',(g,w,h)=>{text(g,'VIVO',w*.03,h*.16,w*.34,h*.68,{fill:'#c8307b',font:'italic 900 {}px Arial, sans-serif'});text(g,'power',w*.41,h*.16,w*.54,h*.68,{fill:'#d3d02e',font:'italic 900 {}px Arial, sans-serif'})})
 // the screen of that day ran food pictures; the changing advert itself is left out
 fill('screen',300,170,'#241d1f',(g,w,h)=>{let r=5;const n=()=>(r=r*16807%2147483647)/2147483647;for(let i=0;i<70;i++){g.fillStyle=['#7a3b22','#a5562f','#c98a4c','#5a2a1c','#8d4a35','#3b2422'][floor(n()*6)];g.beginPath();g.ellipse(w*(.28+n()*.72),h*(.25+n()*.75),w*(.03+n()*.07),h*(.03+n()*.05),n()*3,0,7);g.fill()}g.fillStyle='#1b1d3a';g.fillRect(0,0,w*.26,h)})
 fill('totem',130,220,'#3b2163',(g,w,h)=>{g.fillStyle='#e8e4ee';g.fillRect(0,0,w,h*.14);shirt(g,w*.32,h*.24,w*.36,'#c8307b');for(let k=0;k<3;k++){g.fillStyle=k?'#6a3b96':'#c8307b';g.fillRect(w*.12,h*(.54+k*.13),w*.76,h*.08)}})
 fill('mural',210,170,'#1a5f8f',(g,w,h)=>{g.fillStyle='#1f8f8c';g.fillRect(0,h*.55,w,h*.45);g.fillStyle='#e6e9ea';g.beginPath();g.ellipse(w*.7,h*.5,w*.2,h*.15,-.4,0,7);g.fill();g.beginPath();g.ellipse(w*.86,h*.8,w*.22,h*.12,-.3,0,7);g.fill();shirt(g,w*.07,h*.08,h*.14,'#c8307b');text(g,'INVIVO',w*.2,h*.1,w*.3,h*.09,{fill:'#f0f2f2',font});text(g,'OPEN',w*.07,h*.56,w*.34,h*.11,{fill:'#eef6f4'});text(g,'TO',w*.07,h*.72,w*.16,h*.11,{fill:'#eef6f4'})})
 paint('disc',72,72,(g,w,h)=>{g.fillStyle='#b3202e';g.beginPath();g.arc(w/2,h/2,w*.48,0,7);g.fill();g.fillStyle='#f1f1ee';g.beginPath();g.arc(w/2,h/2,w*.38,0,7);g.fill();text(g,'4,5',w*.2,h*.33,w*.6,h*.32,{fill:'#1c1e20'})})
 const raised=(g,key,u,y,v,w,h)=>{for(let k=0;k<3;k++)sign(g,key+'~',u,y,v+k*.03,w,h,{cut:true});sign(g,key,u,y,v+.09,w,h,{cut:true})}

 // ---- ground --------------------------------------------------------------------------
 // Strips of about 2 m follow the fall of the land. shape(v) gives the ends of each strip.
 const sheet=(key,color,v0,v1,shape,h=0,wear=.12)=>{
  const n=ceil((v1-v0)/2)
  for(let i=0;i<n;i++){
   const a=v0+(v1-v0)*i/n,b=v0+(v1-v0)*(i+1)/n,p=shape(a),q=shape(b),m=ceil(max(p[1]-p[0],q[1]-q[0])/2)
   for(let k=0;k<m;k++){
    const P=(s,v,t)=>{const u=s[0]+(s[1]-s[0])*t,[x,z]=F.at(u,v);return [x,level(u,v)+h,z]},t=k/m,s=(k+1)/m
    const c=[P(q,b,t),P(q,b,s),P(p,a,s),P(p,a,t)]
    face(key,color,W,c,null,c.map(([x,,z])=>1-wear*(.5+.5*sin(x*.41+z*.19)*cos(x*.17-z*.33))))
   }
  }
 }
 const stripe=(u0,v0,u1,v1,w=.12,color=0xc4c3bc)=>{
  const L=hypot(u1-u0,v1-v0),n=max(1,ceil(L/2)),x=-(v1-v0)/L*w/2,y=(u1-u0)/L*w/2
  for(let k=0;k<n;k++){const p=t=>[u0+(u1-u0)*t/n,v0+(v1-v0)*t/n],[a,b]=p(k),[c,d]=p(k+1),q=[[a+x,b+y],[c+x,d+y],[c-x,d-y],[a-x,b-y]].map(([u,v])=>[u,low(u,v)+.012,v]);face('flat',color,f,q)}
 }
 sheet('asph',0x585653,7.8,28.55,()=>[-19,36]);sheet('asph',0x555350,-8,7.8,v=>[14.9+(7.8-v)*.08,36])
 // concrete slab under the canopy, darker from years of oil
 sheet('conc',0x646665,8.6,23.6,()=>[-15.8,11.5],.006,.24)
 detail(true,()=>{for(let u=-15.8;u<11.6;u+=3.9)stripe(u,8.6,u,23.6,.022,0x494a49);for(let v=8.6;v<23.7;v+=3.75)stripe(-15.8,v,11.5,v,.022,0x494a49);for(let u=-15;u<11;u+=1)box('sheet',0x3d4143,f,u,low(u,23.9),23.9,.96,.014,.24)})
 // pavement: the broad worn stripes across it, and the kerb line of the street
 for(let u=-11.5;u<18;u+=1.02)stripe(u,26.75,u,28.35,.44,0xb3b1a8)
 for(const [a,b] of [[-9.6,8.4]])for(let u=a;u<b;u+=1.5)box('conc',0xa9a7a0,f,u+.75,low(u+.75,28.52)-.25,28.52,1.47,.29,.14)
 stripe(12,25.4,12,20,.42);stripe(12,20,20,16.4,.12);stripe(21,15.9,25,14.4,.12)
 stripe(22,23,24.6,22,.14);stripe(24.6,22,24.3,23.1,.14);stripe(24.3,23.1,22,23,.14)
 for(let k=0;k<5;k++)stripe(18.3+k*2.75,-1.6,17.9+k*2.75,3.4,.1);

 // ---- shop ------------------------------------------------------------------------------
 const V=7.8,H=4.7,FL=low(0,V)
 solid([[-16.6,7.9],[14.8,7.9],[16.1,-10.5],[-16.7,-10.7]])
 const s=f.turn(0,V,0).lift(FL),holes=[[-16.2,-11.6,.02,3.1],[-11.2,-9.9,.02,2.5],[-9,14.2,.12,3.15]]
 wall('plast',0xd7d6d2,s,-16.6,14.8,-.7,H,0,holes,.2,0xb5b4b0)
 room(s,-16.2,-11.6,.02,3.1,-.2,6,[0x33353a,0x2b2d30,0x5c5c5a])
 detail(true,()=>{for(const [u,h,c] of [[-15.4,1.7,0x8a2734],[-14.2,1.1,0x57606a],[-12.9,1.9,0x3a4a5c]])box('flat',c,s,u,.02,-5.6,.9,h,.6);for(const u of [-15,-12.8])box('lamp',0xffffff,s,u,3,-3,.12,.05,2.4)})
 B.window(s,holes[1],0,{cols:1,color:0xd2d4d3,deep:1})
 room(s,-9,14.2,.12,3.15,-.2,5.4,[0xa89a88,0x978b7c,0x8d857a])
 face('shop',0xffffff,s,[[-9,.12,-.12],[14.2,.12,-.12],[14.2,3.15,-.12],[-9,3.15,-.12]])
 for(let k=0;k<=20;k++)box('sheet',0xcfd1d0,s,-9+23.2*k/20,.12,-.09,k%5?.07:.12,3.03,.12,{open:'btu'})
 for(const y of [.12,2.35,3.05])box('sheet',0xcfd1d0,s,2.6,y,-.09,23.2,.09,.12,{open:'blr'})
 detail(true,()=>{
  B.reseed(9)
  for(let u=-8.2;u<13.8;u+=1.25){const c=[0x8b2f3a,0x3f5c7a,0xc9a24a,0x4f7a52,0xd6d1c6,0x7a5a42][floor(B.rand()*6)];box('wood',0x6d665c,s,u,.12,-3.1,1.1,1.7,.4);for(let y=.35;y<1.7;y+=.42)box('flat',c,s,u,y,-2.87,1.02,.26,.1)}
  for(let u=-7;u<14;u+=2.6)box('lamp',0xffffff,s,u,3.07,-2.4,1.5,.04,.2)
  for(let u=5;u<13.5;u+=2.1){post('wood',0x5b4a3c,s,u,.12,-1.4,.03,.72,6);bar('wood',0x6e5a48,s,[u,.84,-1.4],[u,.88,-1.4],.38,12)}
 })
 // fascia of the shop, the banner over the service bay and the lamps on its lower edge
 box('sheet',MAGENTA,s,2.6,3.25,.09,23.4,1.05,.2);sign(s,'fascia',2.6,3.3,.2,23.3,.95)
 sign(s,'open',-13.6,3.3,.12,5,1.05,{back:0xdedcd9})
 box('sheet',0x9a9d9d,s,-.9,H-.1,0,31.6,.2,.3)
 // things standing in front of the glass
 for(const [u,w,h,c] of [[-8.3,.75,1.9,0xe3e6e6],[-7.4,.75,1.9,0xe3e6e6],[-.2,1.5,1.05,0x9b2430],[1.6,1.5,1.25,0x9b2430],[9.7,1.1,1.5,0x9b2430]]){box('flat',c,s,u,.02,.62,w,h,.7);if(h>1.5)box('sheet',0x2f5f8f,s,u,h-.35,.985,w-.06,.3,.02)}
 rect(-8.8,-6.9,8,8.8);rect(-1,2.4,8,8.8);rect(9.1,10.3,8,8.8)
 // end wall to the car park: big board, mural, window, and the far walls
 const e=front(F.at(14.8,7.9),F.at(16.1,-10.5),base+min(low(15,7),low(16,-9))),L=18.45
 wall('plast',0xd9dad8,e,0,L,-.7,H,0,[[4.6,10.6,.5,3],[12.2,13.3,.02,2.2]],.2,0xb9bab8)
 B.window(e,[4.6,10.6,.5,3],0,{cols:4,color:0x4a4e51,deep:3,tones:[0x6d655b,0x5b554d,0x7d766c],sill:0xb9bcbc});B.window(e,[12.2,13.3,.02,2.2],0,{cols:1,color:0xd2d4d3})
 box('sheet',0x6f7475,e,7.6,3.05,.55,6.4,.1,1.1);sign(e,'mural',2.3,.35,.03,3.5,2.7,{back:0xd9dad8})
 box('sheet',0xd8cfd2,e,5.1,3.62,.26,10.3,1.72,.4);sign(e,'board',5.1,3.72,.475,10.05,1.52);box('sheet',DARK,e,5.1,3.45,.3,10.3,.16,.42)
 box('sheet',0xd4d6d3,e,2.4,3.12,.2,.5,.34,.3);box('sheet',0xd4d6d3,e,14.6,2.6,.2,.9,.7,.36)
 const k=front(F.at(16.1,-10.5),F.at(-16.7,-10.7),base+low(0,-10)),l=front(F.at(-16.7,-10.7),F.at(-16.6,7.9),base+low(-16,0))
 wall('plast',0xcfcecb,k,0,32.8,-.9,H);wall('plast',0xcfcecb,l,0,18.6,-.9,H)
 slab('rib',0x8d9192,f,[[-16.7,-10.6],[16.1,-10.5],[14.8,7.9],[-16.6,7.9]],FL+H-.25,FL+H-.02,{sides:false})
 for(const u of [-9,3,10])box('zinc',0xb6bbbd,f,u,FL+H-.05,-4,1.5,.9,1.1)

 // ---- canopy ------------------------------------------------------------------------------
 // A high slab over the pumps and a lower one back to the shop. Its end towards the car
 // park runs askew, so the logo faces the drivers who come down the street.
 const Y=5,TOP=6.15,y2=4.72,T2=5.62
 const high=[[-16.5,24.3],[10.2,24.3],[14.6,13.2],[-16.5,13.2]],back=[[-16.5,13.2],[14.6,13.2],[16.4,8.7],[15.6,7.5],[-16.5,7.5]]
 slab('sheet',PALE,f,high,Y,TOP,{topKey:'rib',topColor:0x7f8485});slab('sheet',PALE,f,back,y2,T2,{topKey:'rib',topColor:0x7f8485})
 slab('rib',0x2b2928,f,high.map(([u,v])=>[u*.995,v]),Y-.012,Y,{top:false,sides:false,under:true});slab('rib',0x2b2928,f,back,y2-.012,y2,{top:false,sides:false,under:true})
 for(const [a,b,y] of [[high[0],high[1],Y],[high[1],high[2],Y],[back[1],back[2],y2]]){
  const q=front(f.at(...a),f.at(...b),base),n=hypot(b[0]-a[0],b[1]-a[1]),t=y===Y?TOP:T2
  box('sheet',0x9fa3a4,q,n/2,t-.02,.0,n+.1,.07,.16);box('sheet',0x5b5f60,q,n/2,y-.05,.0,n,.06,.05)
  detail(true,()=>{for(let u=2.95;u<n-.4;u+=2.95)box('sheet',0x8f9394,q,u,y+.04,.004,.018,t-y-.08,.008)})
  const from=a===high[0]?.8:a===high[1]?6.2:.6
  for(let u=from;u<n-.8;u+=2.35){if(a===high[0]&&u>n-7.2)break;box('sheet',PINK,q,u+.45,y+.26,.05,.92,.1,.06)}
  if(a===high[1])raised(q,'logo',3.1,y+.12,.02,5,1.14);if(a===high[0])raised(q,'logo',n-3.2,y+.12,.02,5,1.14)
 }
 // beam between the two slabs, soffit lamps
 box('conc',0x9b9891,f,-1,y2-.32,13.2,31,.46,.42)
 for(const v of [10.4,15.4,18.3,22.4])for(const u of [-13.4,-8,-2.7,2.7,8]){
  const y=v<13?y2:Y;box('lamp',0xffffff,f,u,y-.075,v,.46,.06,.24)
  const [x,z]=f.at(u,v);if(v!==18.3)addFixture(scene,{x,y:base+y-.1,z},0xfff0da,8.4,1.7)
 }
 // islands with the two round columns of each row
 const pumps=[]
 for(const v of [13.6,20])for(const u of [-6.6,6.4]){
  const h=low(u,v),g=f.lift(h),x0=u-3.9,x1=u+2.2
  box('conc',0x8d8e8b,g,(x0+x1)/2,-.3,v,x1-x0,.44,1.15)
  for(let j=0;j<10;j++)for(const d of [-1,1])box('conc',j%2?0xdbd9d4:0xa3252e,g,x0+(x1-x0)*(j+.5)/10,-.28,v+d*.6,(x1-x0)/10-.01,.435,.12)
  for(let j=0;j<2;j++)for(const d of [x0,x1])box('conc',j?0xdbd9d4:0xa3252e,g,d,-.28,v+(j-.5)*.6,.12,.435,.59)
  const top=(v>13.2?Y:y2)-h
  post('plast',0xb52c69,g,u+1.1,.12,v,.33,1.42,20);post('plast',GREY,g,u+1.1,1.54,v,.325,1.35,20);post('plast',PINK,g,u+1.1,2.89,v,.33,top-2.89,20)
  sign(g.turn(u+1.1,v,-1),'disc',0,2.95,.345,.42,.42,{cut:true});sign(g.turn(u+1.1,v,1),'disc',0,2.95,.345,.42,.42,{cut:true});sign(g,'disc',u+1.1,2.95,v+.345,.42,.42,{cut:true})
  for(const p of [u-.6,u-2.7])pumps.push([...F.at(p,v),base+h+.14])
  for(const p of [x0+.35,x1-.3]){bar('sheet',0xd8b32a,g,[p,.12,v],[p,.95,v],.055,10);bar('sheet',0x2a2c2e,g,[p,.62,v],[p,.75,v],.057,10)}
  rect(x0,x1,v-.66,v+.66)
  // red extinguisher trolley beside the column
  detail(true,()=>{bar('sheet',0xa81f27,g,[u+1.85,.3,v+.2],[u+1.85,1.05,v+.2],.15,10);bar('sheet',0x26282a,g,[u+1.85,1.05,v+.2],[u+1.85,1.2,v+.2],.05,8);for(const d of [-1,1])bar('flat',0x1b1c1d,g,[u+1.85+d*.2,.3,v+.12],[u+1.85+d*.25,.3,v+.12],.17,12)})
 }
 // white tank in its cage on the island next to the street
 {const g=f.lift(low(9.6,20.2));B.pallet(g,-1.2,20,'wrap',{h:1});detail(true,()=>{for(const y of [.35,.6,.85,1.1])box('zinc',0xb9bdbf,g,-1.2,y,20,1.2,.025,1.03);for(const x of [-.58,-.2,.2,.58])for(const z of [-.51,.51])box('zinc',0xb9bdbf,g,-1.2+x,.14,20+z,.025,1.05,.02)});rect(-1.9,-.5,19.4,20.6)}
 if(kit?.has?.('fuel_dispenser')){
  const g=kit.field('fuel_dispenser',pumps.map(([x,z,y])=>[x,y,z,-F.a,1]),{near:[45,110],far:420,shadowFar:90});scene.add(g.group)
 }else for(const [x,z,y] of pumps){const [u,v]=F.local(x,z);box('flat',0xc3c6c6,f,u,y-base,v,.95,1.75,.5)}

 // ---- screen, totem, walls ----------------------------------------------------------------
 {
  const q=front(f.at(10.2,24.3),f.at(14.6,13.2),base),g=q.turn(0,0,0),w=4.1,h=2.35,y=TOP+.18,u=2.5,v=-.75
  box('sheet',0x3a3e41,g,u,y,v,w,h,.42);for(const [a,b,c,d] of [[u,y-.05,w+.12,.07],[u,y+h,w+.12,.07],[u-w/2-.03,y,.07,h],[u+w/2+.03,y,.07,h]])box('sheet',0xc4c7c8,g,a,b,v+.03,c,d,.5)
  sign(g,'screen',u,y+.03,v+.225,w-.1,h-.06)
  // the finished back: cabinet doors, vents and braces down to the roof
  const r=g.turn(u,v-.21,2);for(let j=-1;j<=1;j++){box('sheet',0x565b5e,r,j*w/3,y+.12,.02,w/3-.08,h-.24,.03);detail(true,()=>{for(let n=0;n<6;n++)box('sheet',0x33373a,r,j*w/3,y+.4+n*.07,.04,.7,.03,.02)})}
  for(const s of [-1.6,0,1.6]){bar('zinc',0xa9afb1,g,[u+s,y+h*.8,v-.2],[u+s,TOP,v-1.7],.04,6);bar('zinc',0xa9afb1,g,[u+s,TOP-.02,v],[u+s,y+.05,v],.05,6)}
 }
 {
  // pink yard wall with the car wash lettering, seen from the street
  const y=u=>min(low(-18.7,u),low(-18.7,u+1)),A=F.at(-18.7,27),C=F.at(-18.7,14.8),q=front(A,C,base+low(-18.7,21)),n=12.2
  box('plast',0xb82e68,q,n/2,-.7,-.1,n,2.45,.2);box('conc',0x8f2450,q,n/2,1.73,-.1,n+.1,.07,.28);sign(q,'wash',5.9,.42,.015,9.2,1.05)
  detail(true,()=>{for(let u=2.4;u<n;u+=2.4)box('plast',0x8f2450,q,u,-.1,.004,.03,1.82,.01)})
  box('sheet',0xb3242c,q,.9,.35,.12,.6,.75,.25);rect(-18.9,-18.7,14.8,27)
 }
 {
  // low black wall along the pavement; its near end runs down to the ground
  const v=26.35,a=-9.4,b=6.8,q=f.turn(0,v,0),y=u=>low(u,v),top=.92
  const P=[a,-6,-2.6,.8,4.2,b]
  for(let j=1;j<P.length;j++){
   const [m,n]=[P[j-1],P[j]],c=y(m),d=y(n),s=j===P.length-1?.42:top
   for(const [z,o] of [[.13,1],[-.13,-1]]){const t=[[m,c-.3,z],[n,d-.3,z],[n,d+s,z],[m,c+top,z]];face('conc',0x232528,q,o>0?t:t.reverse())}
   face('conc',0x3a3d40,q,[[m,c+top,.13],[n,d+s,.13],[n,d+s,-.13],[m,c+top,-.13]])
  }
  face('conc',0x232528,q,[[b,y(b)-.3,.13],[b,y(b)-.3,-.13],[b,y(b)+.42,-.13],[b,y(b)+.42,.13]]);face('conc',0x232528,q,[[a,y(a)-.3,-.13],[a,y(a)-.3,.13],[a,y(a)+top,.13],[a,y(a)+top,-.13]])
  for(const u of [-6.6,0]){const [uv]=[B.uv('power')],w=4.6,h=.56,e=.24,m=u-w/2,n=u+w/2;face('sign',0xffffff,q,[[m,y(m)+e,.136],[n,y(n)+e,.136],[n,y(n)+e+h,.136],[m,y(m)+e+h,.136]],[[uv[0],uv[1]],[uv[2],uv[1]],[uv[2],uv[3]],[uv[0],uv[3]]])}
  rect(a,b,v-.14,v+.14)
 }
 {
  // price totem at the far mouth; its figures change daily and stay blank
  const g=frame(...F.at(-15.6,26.6),F.a-PI/2-.16,base+low(-15.6,26.6));post('sheet',0x3a3e41,g,0,-.2,0,.09,1.5,10);box('sheet',0x2c2140,g,0,1.25,0,1.6,2.7,.26);sign(g,'totem',0,1.3,.135,1.5,2.6);sign(g.turn(0,0,2),'totem',0,1.3,.135,1.5,2.6)
  D.circles?.push([g.x,g.z,.5])
  // back of a round sign at the near mouth
  const p=frame(...F.at(9.6,26.9),F.a-PI/2,base+low(9.6,26.9));post('zinc',0x9ea3a5,p,0,-.2,0,.032,2.9,8);bar('zinc',0x8d9294,p,[0,2.4,-.04],[0,2.4,-.055],.3,20);bar('sheet',0xa3252e,p,[0,2.4,-.056],[0,2.4,-.06],.3,20);D.circles?.push([p.x,p.z,.08])
 }
 const total=B.commit()
 return {...total,tick:B.tick,groups:B.groups,paved:(x,z)=>inside(YARD,...F.local(x,z))}
}
