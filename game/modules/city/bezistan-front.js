// Between the post office, the Bezistan and the street: the old asphalt yard with its cars, the way
// through to the yard behind, the barrier, the kiosk Jasna and the restaurant pavilion on the north side.
// Source: ../Reference/Master/posta.md (Street View from five points, September 2025; satellite). Which car stands
// where, the patches in the asphalt and the furniture of the terrace are estimates.
import {area,place,inside,deck} from './alije-kit.js'
import {front} from './alije-posta.js'
const {atan2,PI}=Math
const world=p=>p.map(q=>place(front,...q)),head=atan2(front.s,front.c)
// s along the post office from north to south, t from its wall to the street.
const YARD=[[-1.1,.05],[22.8,.05],[22.8,12.4],[-1.1,12.4]],WAY=[[22.8,-22.4],[26.95,-22.4],[26.95,12.4],[22.8,12.4]]
export const forecourt=world(YARD),passage=world(WAY)
export const forecourtCars=[[11.9,4.5,.02],[14.5,4.3,-.03],[17.1,4.6,.04],[21.6,4.4,.01],[.7,9.6,PI],[3.3,9.8,PI+.04],[5.9,9.5,PI-.03],[11.2,9.7,.03]].map(([s,t,a])=>[...place(front,s,t),head+a])
export const forecourtPaved=(x,z)=>x>62&&x<116&&z>-146&&z<-106&&(inside(forecourt,x,z)||inside(passage,x,z))
export function prepareForecourt(D){D.trees=D.trees.filter(([x,z])=>!forecourtPaved(x,z))}
export function bezistanFront(city){
 const K=area(city,front,'Pošta · dvorište'),{D,ground}=city,{box,slab,plane}=K,Q=.12
 // ---- old asphalt with patches, covers and a drain ----
 K.lay('asphaltOld',YARD,Q);K.lay('asphaltOld',WAY,Q)
 const P=(key,pts,h=.006)=>K.pave(key,pts,Q+h,{step:3})
 for(const pts of [[[1,5.4],[4.2,5.1],[4.6,7.4],[1.3,7.8]],[[12.6,7],[16.9,6.8],[17.3,8],[12.3,8.1]],[[23.4,2],[25.6,2.2],[25.4,8.8],[23.6,8.6]],[[23.2,-14],[26.2,-14.2],[26.4,-9.2],[23.3,-9]]])P('asphaltPatch',pts)
 for(const [s,t,r] of [[9.2,7.6,.34],[24.6,10.6,.34],[24.9,-3.2,.34],[19.4,7.2,.28]]){P('kerb',K.ring(s,t,r+.09,20),.008);P('gDark',K.ring(s,t,r,20),.012)}
 // Slab path along the wall, right of the portal, with its kerb.
 K.pave('slab',[[10.3,.05],[22.7,.05],[22.7,1.45],[10.3,1.45]],Q+.1,{step:3,skirt:'kerb'})
 // Green island with the old walnut: kerb all round, lawn, a ring of stones, the forgotten slab.
 {
  const isle=[];for(const [cs,ct,a0] of [[19.4,11.2,0],[15,11.2,PI/2],[15,9.1,PI],[19.4,9.1,-PI/2]])for(let i=0;i<=6;i++){const a=a0+PI/2*i/6;isle.push([cs+1*Math.cos(a),ct+1*Math.sin(a)])}
  K.lay('lawn',isle,Q+.1);const rim=[...isle,isle[0]];K.kerb('kerb',rim,.13,Q+.14,-.05)
  K.bed(17.6,10.2,.95,{high:Q+.24});K.put('tree_walnut_a',17.6,10.2,1.1,.98,Q);D.circles.push([...place(front,17.6,10.2),.42])
  box('slabOld',14.7,K.g(15.2,10.4)+.05,9.9,16.1,K.g(15.2,10.4)+Q+.26,10.7);K.put('plant_rose_a',19.3,11.3,0,.8,Q+.1);K.put('centre_shrub_ball',19.4,9.4,0,.9,Q+.1)
 }
 // ---- barrier: grey cabinet, arm up, rest post on the other side ----
 {
  const y=K.g(23.1,13.4)+.14;box('kerb',22.65,y-.2,13,23.45,y+.1,13.75);box('machine',22.86,y+.1,13.18,23.24,y+1.08,13.56);box('gOrange',22.84,y+1.08,13.16,23.26,y+1.16,13.58)
  const c=[23.05,y+.96,13.62],l=3.7,a=1.28,at=k=>[c[0]+Math.cos(a)*l*k,c[1]+Math.sin(a)*l*k,c[2]]
  for(let i=0;i<10;i++)K.bar(i%2?'signWhite':'signRed',at(i/10),at((i+1)/10),.05,.1);K.bar('gDark',[c[0]-.45,c[1]-1.4*.28,c[2]],c,.12,.12)
  box('steel',26.6,y-.1,13.55,26.68,y+.95,13.63);box('steel',26.54,y+.95,13.5,26.74,y+1,13.68);K.solid([[22.8,13.1],[23.3,13.1],[23.3,13.6],[22.8,13.6]])
  const F=plane([22.86,13.57],[23.24,13.57]);K.board(F,.03,.35,y+.45,y+.85,{bg:'#c0232b',fg:'#ffffff',text:'STOP',rim:'#ffffff'},{thick:.01})
 }
 // Bollards in blue and yellow against the terrace, bins, bench, bicycles.
 for(const t of [9.7,10.7,11.7]){const y=K.g(-.7,t)+Q;K.tube('gYellow',[[-.7,y-.1,t],[-.7,y+.55,t]],.055,12);K.tube('signBlue',[[-.7,y+.55,t],[-.7,y+.9,t]],.056,12);K.ball('signBlue',-.7,y+.9,t,.056,{n:10,m:5});D.circles.push([...place(front,-.7,t),.1])}
 K.put('prop_bench',12.6,13.1,0,1,.17);K.put('prop_bench',20,13.1,0,1,.17);K.put('prop_bin',14.3,13.1,0,1,.17);K.put('prop_bike_rack',20.7,1.9,0,1,Q)
 for(const s of [12.6,20])K.solid([[s-.9,12.85],[s+.9,12.85],[s+.9,13.4],[s-.9,13.4]])
 kiosk(city,K);pavilion(city,K)
 return K.done()
}
// Kiosk JASNA at the kerb, 3.6 x 2.4 m, counter to the pavement, and the drinks column beside it.
function kiosk(city,K){
 const {box,slab,plane,poly}=K,a=4.2,b=7.8,t0=15.9,t1=18.3,y=K.g(6,17)+.16,H=2.62
 box('slab',a-.08,y-.3,t0-.08,b+.08,y+.08,t1+.08)
 const F=plane([b,t0],[a,t0]),B=plane([a,t1],[b,t1]),L=plane([a,t0],[a,t1]),R=plane([b,t1],[b,t0]),Y=y+.08
 for(const G of [B,L,R]){slab(G,'aluWhite',0,G.l,Y,y+H,-.06,0,'r');K.fine(()=>{for(let u=.4;u<G.l-.1;u+=.4)slab(G,'signWhite',u-.012,u+.012,Y+.05,y+H-.05,0,.012,'r')})}
 // Front: door on the left, hatch with counter, room behind the glass.
 slab(F,'aluWhite',0,.95,Y,y+H,-.06,0,'r');slab(F,'signWhite',.12,.86,Y+.05,Y+2.05,0,.03,'r');K.tube('stainless',[F.W(.78,Y+.95,.06),F.W(.78,Y+1.15,.06)],.014,8)
 slab(F,'aluWhite',.95,F.l,Y,Y+.95,-.06,0,'r');slab(F,'aluWhite',.95,F.l,Y+2.05,y+H,-.06,0,'r');slab(F,'aluWhite',F.l-.1,F.l,Y+.95,Y+2.05,-.06,0,'r')
 for(const u of [.95,1.9,2.72,F.l-.14])slab(F,'aluWhite',u,u+.05,Y+.95,Y+2.05,-.05,.01);K.quad(F,'glass',.98,1.92,Y+.97,Y+2.05,-.02);K.quad(F,'glass',2.75,F.l-.1,Y+.97,Y+2.05,-.02);K.quad(F,'glass',1.95,2.75,Y+1.42,Y+2.05,-.02)
 slab(F,'counter',.95,F.l-.04,Y+.9,Y+.95,-.1,.34)
 K.fine(()=>{
  const S=K.shift(F,-1.9);K.quad(S,'shopWall',.02,F.l-.02,Y,y+H-.1,0);K.rack(S,.2,F.l-.2,Y+.2,{tiers:6,step:.34,keys:['gRed','gYellow','gBlue','gWhite','gGreen','gOrange'],w:[.07,.2]})
  for(let u=1.05;u<1.85;u+=.13)for(const h of [1,1.32,1.64])slab(F,['gRed','gYellow','gBlue','gWhite','gOrange'][Math.floor(K.rnd()*5)],u,u+.1,Y+h,Y+h+.26,-.12,-.1,'r')
  slab(F,'glowCool',1.2,2.4,y+H-.14,y+H-.1,-1.1,-1);K.floorQuad(F,'greyTile',0,F.l,-2.3,0,Y+.002)
 })
 K.lamp(F.W(1.9,Y+2.1,-.6),{hex:0xf4f3ff,radius:4.5,power:2.2,floor:.34})
 K.awning(F,.05,F.l-.05,y+2.36,{keys:['canvasBlue'],band:.6,reach:1.15,drop:.36})
 // Roof edge with the name on all four sides.
 box('signBlue',a-.12,y+H,t0-.12,b+.12,y+H+.46,t1+.12);const name={bg:'#1f3a78',fg:'#f3f3ee',text:'ROYAL   JASNA   ROYAL',lit:true}
 for(const G of [F,B])K.board(K.shift(G,.12),.1,G.l-.1,y+H+.05,y+H+.41,name,{thick:.02,edge:'signBlue'})
 for(const G of [L,R])K.board(K.shift(G,.12),.1,G.l-.1,y+H+.05,y+H+.41,{bg:'#1f3a78',fg:'#f3f3ee',text:'JASNA',lit:true},{thick:.02,edge:'signBlue'})
 K.board(F,1.05,2.6,Y+.3,Y+.75,{bg:'#e6b422',fg:'#1f2f66',text:'LUTRIJA BiH'},{thick:.015});K.board(R,.35,2,Y+.5,Y+1.9,{paint:poster},{thick:.02,edge:'alu'});K.board(L,.4,1.7,Y+.55,Y+1.75,{bg:'#b3202a',fg:'#ffffff',text:'DUHAN\nSTAMPA\nSOKOVI',small:.8},{thick:.02})
 K.solid([[a,t0],[b,t0],[b,t1],[a,t1]])
 // Column of the drinks maker: black drum with a yellow belt.
 const c=[9.3,17.1],h=(y0,y1,r,key)=>K.tube(key,[[c[0],y+y0,c[1]],[c[0],y+y1,c[1]]],r,26);h(-.1,.16,.5,'slab');h(.16,.8,.42,'gDark');h(.8,1.7,.425,'gYellow');h(1.7,2.3,.42,'gDark');h(2.3,2.4,.48,'gDark')
 for(const G of [plane([c[0]+.4,c[1]],[c[0]-.4,c[1]]),plane([c[0]-.4,c[1]],[c[0]+.4,c[1]])])K.board(G,.12,.68,y+1,y+1.5,{film:true,fg:'#141414',text:'Schweppes',italic:true},{o:.43,thick:0})
 K.solid([[c[0]-.4,c[1]-.4],[c[0]+.4,c[1]-.4],[c[0]+.4,c[1]+.4],[c[0]-.4,c[1]+.4]])
 // Fridge and ice cream chest under the awning.
 const e=y+.01;box('gRed',a+.05,e,t0-.72,a+.7,e+1.85,t0-.1);const D_=plane([a+.7,t0-.72],[a+.05,t0-.72]);K.quad(D_,'glassDark',.06,.59,e+.25,e+1.5,.006);K.board(D_,.05,.6,e+1.54,e+1.8,{bg:'#b3202a',fg:'#fff',text:'Hladno piće',lit:true},{thick:.01})
}
// Restaurant pavilion on the L-shaped outline 944704844: glass to the street and the yard, pergola with lamellas.
function pavilion(city,K){
 const {box,slab,plane,wall,window}=K,g=Math.max(K.g(-6,8),K.g(-2,2),K.g(-9,-7)),Y=g+.17,H=Y+3.25,low=g-.6,A=-10.4,B=-1.25,T=8.8
 const F=plane([A,T],[B,T]),S=plane([B,T],[B,1.3]),units=[{u:.35,U:4.35,y:Y,Y:Y+2.75},{u:4.75,U:8.8,y:Y,Y:Y+2.75}]
 wall('darkWall',[A,T],[B,T],low,H,units);wall('darkWall',[B,T],[B,1.3],low,H,[{u:.5,U:4.2,y:Y+.4,Y:Y+2.75},{u:5.2,U:6.9,y:Y+.9,Y:Y+2.4}])
 K.shop({...F,key:'darkWall'},units[0],{kind:'cafe',depth:5.2,recess:.12,frame:'aluDark',door:'right',leaf:2,riser:.15});K.shop({...F,key:'darkWall'},units[1],{kind:'cafe',depth:5.2,recess:.12,frame:'aluDark',door:false,riser:.15})
 for(const q of [{u:.5,U:4.2,y:Y+.4,Y:Y+2.75},{u:5.2,U:6.9,y:Y+.9,Y:Y+2.4}])window(S,q,{depth:.16,pattern:q.u<1?3:2,frame:'aluDark'})
 wall('darkWall',[B,1.3],[-4.6,1.2],low,H,[]);wall('darkWall',[-4.6,1.2],[-4.1,-7.9],low,H,[{u:1.2,U:2.4,y:Y+1,Y:Y+2.3},{u:4.2,U:5.2,y:Y+.02,Y:Y+2.15},{u:6.6,U:7.8,y:Y+1,Y:Y+2.3}]).key='darkWall'
 const E=plane([-4.6,1.2],[-4.1,-7.9]);for(const q of [{u:1.2,U:2.4,y:Y+1,Y:Y+2.3},{u:6.6,U:7.8,y:Y+1,Y:Y+2.3}])window(E,q,{depth:.16,pattern:1,frame:'aluDark'})
 slab(E,'greyTin',4.2,5.2,Y,Y+2.15,-.14,-.08);K.ringFaces(E,'darkWall',[[4.2,Y+.02],[5.2,Y+.02],[5.2,Y+2.15],[4.2,Y+2.15]],0,-.14);box('step',-4.35,low,-3.95,-3.6,Y-.02,-2.8)
 wall('darkWall',[-4.1,-7.9],[-9.2,-8.2],low,H,[]);wall('darkWall',[-9.2,-8.2],[A,T],low,H,[])
 const roof=[[A-.12,T+.12],[B+.12,T+.12],[B+.12,1.18],[-4.45,1.08],[-3.98,-8.02],[-9.32,-8.34]];K.prism('aluDark',roof,H,H+.32,{top:'flatRoof',bottom:true});K.prism('darkTin',roof.map(([s,t])=>[s+(s<-6?-.05:.05),t+(t>0?.05:-.05)]),H+.32,H+.38,{top:'darkTin'})
 K.board(F,2.6,6.9,H-.44,H+.24,{bg:'#1b1c1f',fg:'#e8c987',text:'Restoran Orhideja',font:'Georgia,"Times New Roman",serif',italic:true,lit:true},{o:.13,thick:.06});box('greyTin',-8.8,H+.36,-6,-7.4,H+1.2,-4.6);K.tube('stainless',[[-6,H+.3,-6.6],[-6,H+1.5,-6.6]],.16,14)
 // Terrace on boards, posts and beams in anthracite, beige lamellas half open.
 const t1=12.25,D0=Y-.02,s0=A+.1,s1=B-.1,top=Y+2.75
 box('step',s0-.06,low,T,s1+.06,D0-.03,t1+.06);box('oak',s0,D0-.03,T,s1,D0,t1);K.fine(()=>{for(let t=T+.16;t<t1;t+=.16)slab(plane([s0,t],[s1,t]),'gDark',0,s1-s0,D0,D0+.002,-.004,.004,'rfadb')})
 for(const s of [s0+.08,(s0+s1)/2,s1-.08])for(const t of [t1-.08]){box('aluDark',s-.06,D0,t-.06,s+.06,top,t+.06);K.solid([[s-.07,t-.07],[s+.07,t-.07],[s+.07,t+.07],[s-.07,t+.07]])}
 for(const s of [s0+.08,(s0+s1)/2,s1-.08])box('aluDark',s-.05,top-.16,T+.02,s+.05,top+.02,t1);box('aluDark',s0,top-.16,t1-.14,s1,top+.04,t1)
 for(const [a,b] of [[s0+.14,(s0+s1)/2-.06],[(s0+s1)/2+.06,s1-.14]])for(let t=T+.25;t<t1-.15;t+=.2)K.bar('canvasBeige',[a,top-.06,t],[b,top-.06,t],.19,.03)
 K.fine(()=>{for(let s=s0+.8;s<s1;s+=1.25){K.tube('glow',[[s,top-.3,t1-.1],[s,top-.2,t1-.1]],.04,8)}});for(const s of [s0+2.2,s1-2.2])K.lamp([s,top-.3,T+1.8],{hex:0xffd9a0,radius:6.5,power:2.6,floor:.12})
 for(const [s,t] of [[-8.9,10.4],[-6.6,10.4],[-4.3,10.4]]){K.put('cafe_table_round',s,t,0,1,Y-K.g(s,t));for(const [k,a] of [[-1,PI/2],[1,-PI/2]])K.put('cafe_chair_rattan',s+k*.78,t,a,1,Y-K.g(s,t));K.put('cafe_chair_rattan',s,t+.78,PI,1,Y-K.g(s,t));K.solid([[s-.35,t-.35],[s+.35,t-.35],[s+.35,t+.35],[s-.35,t+.35]])}
 for(const s of [-9.4,-7.6,-4,-2.2])K.put('cafe_planter_trough',s,11.95,0,1,Y-K.g(s,11.95));K.put('cafe_icecream_freezer',-2,9.35,0,1,Y-K.g(-2,9.35));K.put('cafe_menu_board',-5.8,12.8,.2,1,.16)
 K.solid([[s0,t1-.35],[-6.6,t1-.35],[-6.6,t1],[s0,t1]]);K.solid([[-5,t1-.35],[s1,t1-.35],[s1,t1],[-5,t1]])
 deck('Orhideja',[[[[s0,T-.1],[s1,T-.1],[s1,t1+.06],[s0,t1+.06]].map(q=>place(front,...q)),(x,z)=>D0-city.ground(x,z)]])
}
function poster(g,w,h){g.fillStyle='#2a63a8';g.fillRect(0,0,w,h);g.fillStyle='#f4f2ea';g.fillRect(w*.08,h*.08,w*.84,h*.5);g.fillStyle='#d8432f';g.beginPath();g.arc(w*.5,h*.33,h*.17,0,7);g.fill();g.fillStyle='#fff';g.font=`700 ${h*.13}px Arial`;g.textAlign='center';g.fillText('SLADOLED',w/2,h*.75,w*.8);g.fillText('0,80 KM',w/2,h*.92,w*.6)}
