// Prva osnovna škola, four volumes as in the drone film of 2026: the three storey wing with
// 17 bays, the two storey L wing under dark red sheet, the low link with the boiler chimney
// and the windowless gym. All heights are absolute metres from a camera fit over 15 frames
// (ground 4.6 at the west end, 4.95 at the gym). See schools.md.
import {kit,finishOf,turned,place} from './school-kit.js'
import {rooms,shine} from './school-rooms.js'
export const frame=turned(-458.8,-744.1,5.4*Math.PI/180)
const {PI}=Math
export const size={
 main:{s:[0,40.8],t:[-19.2,0],eave:14.33,ridge:15.47,ridgeAt:-9.5,back:[[0,20.3,-19.2],[20.3,38.4,-16.7],[38.4,40.8,-17.6]]},
 rows:[[5.15,6.96],[8.25,10.42],[11.5,13.68]],bays:17,bay0:.19,bay1:40.5,wide:2,
 wing:{west:-10.3,east:17,south:29.4,north:19,arm:0,eave:11.31,ridge:15.25},
 annex:{s:[-11.3,-1.2],t:[-12,2.6],low:11.34,high:14.16},
 link:{s:[40.8,63],t:[-14.7,-.2],eave:11.2,ridge:11.4,ridgeAt:-8.46,rear:[9,8.3]},
 gym:{s:[63,79.9],t:[-20,8.6],eave:11.4,ridge:11.62,ridgeAt:71.2},
 canopy:{s:[-.3,10.3],t:[0,6.85],low:7.4,high:8.15,floor:5.2},
 leanto:{s:[28.3,52],t:[-28,-16.7]},shed:{s:[6.3,18.5],t:[-40.6,-25.1]},arch:{s:[-14.5,-4.1],t:[-23.9,-15.6]}
}
// Before December 2026: one flat roofed box 10.94 m high over the whole outline and a low hall.
export const before={outline:'missing[0] in schools.js',height:10.94,hall:7.74}
// Outline of the whole block for collision, map and grass, in local metres.
// The two open central leaves lead to the vestibule. Leave its clear opening
// in the same polygon used by players, pedestrians and the grass mask.
export const outline=[[-10.3,29.4],[17,29.4],[17,19],[0,19],[0,0],[4.87,0],[4.87,-1.34],[3.48,-1.34],[3.48,-4.78],[8.51,-4.78],[8.51,-1.34],[7.09,-1.34],[7.09,0],[62.9,0],[63,8.6],[79.9,8.6],[79.9,-20],[63,-20],[63,-14.7],
 [52,-14.7],[52,-28],[28.3,-28],[28.3,-16.7],[20.3,-16.7],[20.3,-19.2],[-.8,-19.2],[-.8,-15.6],[-10.8,-15.6],[-11.3,-12],[-11.3,2.6],[-10.3,2.6]]
 .map(([s,t])=>place(frame,s,t))
export const shedOutline=[[6.3,-25.1],[18.5,-25.1],[18.5,-40.6],[6.3,-40.6]].map(([s,t])=>place(frame,s,t))
export const archOutline=[[-14.5,-15.6],[-4.1,-15.6],[-4.1,-23.9],[-14.5,-23.9]].map(([s,t])=>place(frame,s,t))
export const canopyColumns=[[9.6,6.3],[9.6,3.6],[5.4,6.3],[1.1,6.3]].map(([s,t])=>place(frame,s,t))

export function schoolBlock(city,body,detail){
 const K=kit(city,frame),{g,fine,poly,box,bar,tube,wall,window,sheet,cap,gutter,downpipe,seat}=K
 // Deep enough for the slope of the raised ground along the longest wall.
 const foot=(s,t)=>g(s,t)-1.6
 let mark=11
 const pick=()=>(mark=(mark*48271)%2147483647)/2147483647
 // Cloth behind the panes: mostly pale blue, some dark red, some rooms open and dark.
 const cloth=()=>{const r=pick();return r<.52?['curtain',0,1]:r<.68?['curtainRed',0,pick()<.5?1:.55]:r<.84?['curtain',.56,1]:''}
 const row=(F,list,y,Y,opt)=>{for(const [u,U] of list)window(F,{u,U,y,Y},{curtain:cloth(),...opt})}
 const holes=(list,y,Y)=>list.map(([u,U])=>({u,U,y,Y}))

 // Three storey wing.
 const lift=seat(10,0)
 {
  const {main:M,rows,bays,bay0,bay1,wide}=size,pitch=(bay1-bay0-wide)/(bays-1)
  const bay=Array.from({length:bays},(_,i)=>[bay0+i*pitch,bay0+i*pitch+wide])
  const skin=[[rows[0][0],'plinth'],[rows[0][1]+.02,'strip'],[rows[1][0],'spandrel'],[rows[1][1],'strip'],[rows[2][0],'spandrel'],[rows[2][1],'strip'],[99,'spandrel']]
  const door=[bay[1][0],bay[3][1]],low=bay.filter((_,i)=>i<1||i>3)
  const cuts=[...holes(low,...rows[0]),{u:door[0],U:door[1],y:size.canopy.floor,Y:7.32},...holes(bay,...rows[1]),...holes(bay,...rows[2])]
  const F=wall('spandrel',[0,0],[40.8,0],foot(20,0),M.eave,cuts,{skin})
  const style={pattern:1,cross:.5,w:.075,reveal:'strip',depth:.24,lip:.11,open:true}
  row(F,low,...rows[0],style);row(F,bay,...rows[1],style);row(F,bay,...rows[2],style)
  // The leaves, side glazing and furnished vestibule live in school-access.js.
  // Raised lip over and under each ribbon of windows, it draws the long shadow lines.
  for(const [y,Y] of rows.slice(1)){box('spandrel',0,y-.11,0,40.8,y-.05,.075,'n');box('spandrel',0,Y+.02,0,40.8,Y+.09,.075,'n')}
  // Concrete ribs between the bays stand 9 cm in front of the glass wall, a plinth course below,
  // the edge of the roof slab above. They carry the relief of the front.
  bay.forEach(([u,U],i)=>{const q=bay[i+1];if(!q)return;box('strip',U+.05,i<3?8.0:4.98,0,q[0]-.05,14.1,.09,'n')})
  box('strip',0,4.98,0,bay[0][0]-.02,14.1,.09,'n');box('strip',bay[16][1]+.02,4.98,0,40.8,14.1,.09,'n')
  box('plinth',12.24,foot(20,0),0,40.8,4.98,.13,'n');box('gable',-.1,14.1,-.1,40.95,14.31,.3,'n')
  fine(()=>{
   // Grates of the cellar airing, two outdoor units and the lightning wire.
   for(const v of [14.6,21.8,28.9,36.1]){box('iron',v,4.66,.13,v+.5,4.86,.15,'n');for(let k=1;k<6;k++)bar('steel',[v+k*.083,4.67,.156],[v+k*.083,4.85,.156],.012,.008,false)}
   for(const [v,y] of [[33.45,7.32],[23.86,10.74]]){box('machine',v,y,.09,v+.8,y+.56,.4,'n');tube('iron',[[v+.3,y+.28,.4],[v+.3,y+.28,.41]],.2,14);bar('pipe',[v+.86,y+.1,.1],[v+.86,y-1.4,.1],.03)}
   tube('steel',[[40.7,4.6,.12],[40.7,14.1,.12],[40.7,14.34,.36]],.008,5)
  })
  // Rooms behind the glass: storey floors at 4.75, 7.55 and 10.9.
  {
   const cut=list=>[.05,...list.map(i=>(bay[i][1]+bay[i+1][0])/2),40.75],R=(y,Y,cuts,use)=>rooms(K,city,F,{y,Y,cuts,use,deep:6.3})
   R(4.75,7.42,[(bay[3][1]+bay[4][0])/2,...cut([7,11,14]).slice(1)],'OccS')
   R(7.55,10.75,cut([0,3,7,11,14]),'occCcS');R(10.9,14.05,cut([0,3,7,11,14]),'occcoH')
  }
  // Rear walls step twice. The openings there are not visible in the film: same rhythm, estimated.
  M.back.forEach(([a,b,t],k)=>{
   const n=[8,7,1][k],p=(b-a)/n,list=Array.from({length:n},(_,i)=>[(i+.5)*p-(k<2?.95:.55),(i+.5)*p+(k<2?.95:.55)]),B=wall('spandrel',[b,t],[a,t],foot(b,t),M.eave+.25,
    [1,2].flatMap(i=>holes(list,...rows[i])).concat(k?[]:holes(list,...rows[0])),{skin})
   if(k<2){
    for(let i=0;i<=n;i++){const u=Math.min(Math.max(i*p,.16),b-a-.16),[x,,z]=B.W(u,0,0);box('strip',x-.13,k?8:4.98,z-.08,x+.13,14.1,z,'s')}
    for(const [y,Y] of k?[[7.55,10.75],[10.9,14.05]]:[[4.75,7.42],[7.55,10.75],[10.9,14.05]])rooms(K,city,B,{y,Y,cuts:[.06,(b-a)*.6,b-a-.06],use:y===7.55?'Hh':'hh',deep:3.1})
   }
   if(!k)row(B,list,...rows[0],style)
   row(B,list,...rows[1],style);row(B,list,...rows[2],style)
  })
  wall('gable',[20.3,-16.7],[20.3,-19.2],foot(20,-19),14.6);wall('gable',[38.4,-17.6],[38.4,-16.7],foot(38,-17),14.6)
  const top=t=>t>M.ridgeAt?M.eave+(M.ridge-M.eave)*(t-.25)/(M.ridgeAt-.25):M.ridge-(M.ridge-M.eave)*(M.ridgeAt-t)/9.7
  for(const [s,o,back] of [[0,-1,-19.2],[40.8,1,-17.6]]){
   const p=[[s,14.3,0],[s,14.3,back],[s,top(back)-.06,back],[s,M.ridge-.06,M.ridgeAt],[s,14.33,0]]
   poly('gable',p,[o,0,0])
   if(o<0)wall('gable',[s,back],[s,0],foot(s,back),14.3)
   else{
    const q={u:3.4,U:4.5,y:11.95,Y:13.4},E=wall('gable',[s,0],[s,back],foot(s,back),14.3,[q])
    window(E,q,{pattern:1,curtain:['curtain',0,1]})
   }
  }
  // Old sheet roof: grey at the west, a striped stretch, then brown rust.
  const strips=[[-.2,9.1,'greySheet']]
  for(let s=9.1,i=0;s<15.4;s+=1.05,i++)strips.push([s,s+1.05,i%2?'greySheet':'rustSheet'])
  strips.push([15.4,26.6,'rustSheet'],[26.6,27.7,'greySheet'],[27.7,41,'rustSheet'])
  const slope=(list,t0,y0)=>{for(const [a,b,key] of list)sheet(key,[[a,y0,t0],[b,y0,t0],[b,M.ridge,M.ridgeAt],[a,M.ridge,M.ridgeAt]],{pitch:.52,high:.045,width:.06,thick:.07,soffit:'soffit'})}
  slope(strips,.25,M.eave)
  // Pale cover strips over every joint of the rusty sheets, the pattern everybody knows from above.
  for(let s=9.1;s<41;s+=1.15)bar('greySheet',[s,M.eave+.045,.25],[s,M.ridge+.045,M.ridgeAt+.3],.11,.05,false)
  slope([[-.2,1,'greySheet'],[1,6.2,'paleSheet'],[6.2,8.3,'greySheet'],[8.3,15.2,'paleSheet'],[15.2,20.4,'greySheet']],-19.45,top(-19.45))
  slope([[20.4,31,'greySheet'],[31,35.2,'paleSheet'],[35.2,38.3,'greySheet']],-16.95,top(-16.95))
  slope([[38.3,41,'greySheet']],-17.85,top(-17.85))
  cap('paleSheet',[-.2,M.ridge+.02,M.ridgeAt],[41,M.ridge+.02,M.ridgeAt],.24,.05)
  gutter('pipe',[-.2,M.eave-.03,.33],[41,M.eave-.03,.33])
  fine(()=>{
   // Snow rail above the south eave and the small vent on the ridge.
   for(let s=.4;s<40.8;s+=1.5)bar('steel',[s,top(-.4)+.02,-.35],[s,top(-.4)+.2,-.35],.03)
   for(const y of [.1,.19])tube('steel',[[0,top(-.35)+y,-.35],[40.8,top(-.35)+y,-.35]],.016,5)
  })
  tube('steel',[[17.66,15.2,-8.26],[17.66,15.9,-8.26]],.07,8);tube('steel',[[17.66,15.9,-8.26],[17.66,16.02,-8.26]],.12,8)
  for(const s of [.12,20.45,30.55,40.62])downpipe('pipe',s,0,[0,1],M.eave-.1,g(s,0),.055)
  for(const s of [.4,20.1])downpipe('pipe',s,-19.2,[0,-1],14.2,g(s,-19),.055)
 }

 // L wing: peach plaster, hipped roof of dark red ribbed sheet.
 {
  const {west:w,east:e,south:s,north:n,arm:a,eave:y,ridge:Y}=size.wing
  const up=[9.45,10.85],dn=[5.9,7.5],skin=[[5.05,'plinth'],[6.1,'peachLow'],[99,'peach']],white={pattern:1,cross:.62,depth:.2,lip:.1,open:true}
  // Both floors behind one wall of the wing.
  const inner=(F,cuts,low,high,deep)=>{rooms(K,city,F,{y:5,Y:8.15,cuts,use:low,deep});rooms(K,city,F,{y:8.35,Y:11.15,cuts,use:high,deep})}
  const glaze=(F,list,row_,o={})=>row(F,list,...row_,{...white,sill:row_===dn?'sillDark':'sill',...o})
  // White panels fill the ribbon between the upper windows.
  const panels=(F,u,U,list)=>{let x=u;for(const [p,q] of [...list,[U,U]]){if(p-x>.03)poly('infill',[F.W(x,up[0]-.02,.012),F.W(p,up[0]-.02,.012),F.W(p,up[1]+.02,.012),F.W(x,up[1]+.02,.012)],F.out);x=q}}
  // South.
  {
   const o=v=>v-w,U=[[-2.2,0],[1.9,4.2],[5.6,7.9],[9.6,11.9],[13.3,15.6]].map(v=>v.map(o)),L=[[-2.2,0],[1.9,3.9],[5.7,7.7],[9.7,11.7]].map(v=>v.map(o)),small=[[13.9,15].map(o)]
   const F=wall('peach',[w,s],[e,s],foot(w,s),y,[...holes(U,...up),...holes(L,...dn),...holes(small,7.25,7.85)],{skin})
   glaze(F,U,up);glaze(F,L,dn);window(F,{u:small[0][0],U:small[0][1],y:7.25,Y:7.85},{pattern:0,depth:.2,open:true});panels(F,o(-2.2),o(16.4),U)
   inner(F,[.3,9.4,15.3,22.9],'cco','coc',4.7)
   downpipe('pipe',-9.5,s,[0,1],y,g(-9.5,s));downpipe('pipe',16.7,s,[0,1],y,g(16.7,s))
  }
  // East end: two rows of six slits, the upper ones in a white band.
  {
   const slit=[[28.1,27.6],[26.8,26.3],[25.2,24.8],[24,23.6],[22.6,22.1],[21.2,20.7]].map(v=>v.map(t=>s-t))
   const F=wall('peach',[e,s],[e,n],foot(e,s),y,[...holes(slit,10.1,10.8),...holes(slit,6.6,7.5)],{skin:[[5.05,'plinth'],[6.1,'peachLow'],[10,'peach'],[11,'infill'],[99,'peach']]})
   for(const r of [[10.1,10.8],[6.6,7.5]])row(F,slit,...r,{pattern:0,sill:r[0]>9?'':'sillDark'})
  }
  // Court side of both arms.
  {
   const U=[[1.3,3.5],[5.2,7.4],[9.1,11.3],[13,15.2]],F=wall('peach',[e,n],[a,n],foot(e,n),y,[...holes(U,...up),...holes(U,...dn)],{skin})
   glaze(F,U,up);glaze(F,U,dn);panels(F,.6,16,U);inner(F,[.2,12.4,16.7],'HS','hH',2.4)
   const V=[[14.2,12],[10.4,8.1],[6.5,4.2],[2.6,.6]].map(v=>v.map(t=>n-t)),L=[[n-14.2,n-12],[n-10,n-8.1]],E=wall('peach',[a,n],[a,0],foot(a,n),y,[...holes(V,9.4,11.05),...holes(L,...dn)],{skin})
   row(E,V,9.4,11.05,white);glaze(E,L,dn);rooms(K,city,E,{y:5,Y:8.15,cuts:[1.2,18.7],use:'h',deep:2.4});rooms(K,city,E,{y:8.35,Y:11.15,cuts:[1.2,18.7],use:'H',deep:2.4})
   let x=n-15.8
   for(const [p,q] of [...V,[n-.1,n]]){poly('infill',[E.W(x,9.38,.012),E.W(p,9.38,.012),E.W(p,11.07,.012),E.W(x,11.07,.012)],E.out);x=q}
   downpipe('pipe',a,18.6,[1,0],y,g(a,18.6))
  }
  // West side along the park lane: six windows on each floor.
  {
   const t0=2.6,T=[[3.6,5.3],[7.9,9.4],[11.7,13.5],[16,17.9],[20.6,22.6],[25.3,27.2]].map(v=>v.map(t=>t-t0))
   const F=wall('peach',[w,t0],[w,s],foot(w,s),y,[...holes(T,...up),...holes(T,...dn)],{skin})
   glaze(F,T,up);glaze(F,T,dn);panels(F,.4,s-t0-1.2,T);inner(F,[.3,7.6,14.2,21.8],'coc','Ccc',4.7)
   for(const t of [19.6])downpipe('pipe',w,t,[-1,0],y,g(w,t))
  }
  // Projecting plinth and the boxed edge of the eaves round the wing.
  for(const [p,q,o] of [[[w,2.6],[w,s],[-1,0]],[[w,s],[e,s],[0,1]],[[e,s],[e,n],[1,0]],[[e,n],[a,n],[0,-1]],[[a,n],[a,7.1],[1,0]]]){
   const x0=Math.min(p[0],q[0]),x1=Math.max(p[0],q[0]),z0=Math.min(p[1],q[1]),z1=Math.max(p[1],q[1]),band=(key,y,Y,k)=>box(key,x0+Math.min(0,o[0])*k,y,z0+Math.min(0,o[1])*k,x1+Math.max(0,o[0])*k,Y,z1+Math.max(0,o[1])*k)
   band('plinth',foot((x0+x1)/2,(z0+z1)/2),5.05,.07);band('infill',11.02,11.26,.11);band('peachLow',8.42,8.54,.05)
  }
  const r1=[11.96,Y,24.14],r2=[-5.2,Y,24.14],r3=[-5.2,Y,4.85],c={nw:[-11,y,-.25],sw:[-11,y,29.85],se:[17.68,y,29.85],ne:[17.68,y,18.43],in:[.6,y,18.43],n:[.6,y,-.25]}
  const o={rib:'redRib',pitch:.28,high:.035,width:.07,thick:.07,soffit:'soffit'}
  for(const p of [[c.nw,c.sw,r2,r3],[c.sw,c.se,r1,r2],[c.se,c.ne,r1],[c.ne,c.in,r2,r1],[c.in,c.n,r3,r2],[c.n,c.nw,r3]])sheet('redSheet',p,o)
  for(const [p,q] of [[r1,r2],[r2,r3],[c.sw,r2],[c.se,r1],[c.ne,r1],[c.nw,r3],[c.n,r3]])cap('redCap',p,q,.15,.05)
  for(const [p,q] of [[c.nw,c.sw],[c.sw,c.se],[c.se,c.ne],[c.ne,c.in],[c.in,c.n]]){
   const x=Math.sign(p[0]-q[0]||0)
   const off=v=>p[0]===q[0]?[v[0]+(p[0]<-5||p[0]>10?Math.sign(p[0]):1)*.07,y-.02,v[2]]:[v[0],y-.02,v[2]+(p[2]>25?1:-1)*.07]
   gutter('redCap',off(p),off(q),.07)
  }
  // Snow stops: two staggered rows of metre long angles above the eaves.
  fine(()=>{
   const k=(Y-y)/5.72
   for(const [r,shift] of [[.95,0],[1.65,1.05]]){
    const h=y+r*k+.05
    for(let v=-9.4+shift;v<16.2-r;v+=2.1)if(v>-10.6+r)bar('redRib',[v,h+.03,29.85-r],[v+1,h+.03,29.85-r],.03,.09)
    for(let v=2.4+shift;v<15.6-r;v+=2.1)bar('redRib',[v,h+.03,18.43+r],[v+1,h+.03,18.43+r],.03,.09)
    for(let v=1+shift;v<28-r;v+=2.1)bar('redRib',[-11+r,h+.03,v],[-11+r,h+.03,v+1],.03,.09)
    for(let v=.8+shift;v<16-r;v+=2.1)bar('redRib',[.6-r,h+.03,v],[.6-r,h+.03,v+1],.03,.09)
   }
  })
 }

 // Annex between both, single pitch of white sheet over an arcade on the park side.
 {
  const {s:[a,b],t:[n,s],low,high}=size.annex
  const arch=[[-10.35,-7.45],[-5,-1.8],[-.1,2.3]].map(([p,q])=>({u:p-n,U:q-n,y:g(a,p)+.02,Y:8,arch:true,rise:1.15}))
  const upper=[{u:7.6,U:9,y:9.2,Y:10.4}]
  const F=wall('peach',[a,n],[a,s],foot(a,n),low-.06,[...arch,...upper],{skin:[[5.05,'plinth'],[6.1,'peachLow'],[99,'peach']]})
  window(F,upper[0],{pattern:1})
  arch.forEach((q,i)=>{
   // Open porch behind the arch, with its own back wall and a door.
   const deep=-1.7,W=F.W,floor=g(a,n+(q.u+q.U)/2)+.18
   K.ringFaces(F,'peachLow',[[q.u,q.y],[q.U,q.y],...K.archLine(q).reverse()],0,-.38)
   poly('plinth',[W(q.u-.3,floor,-.38),W(q.U+.3,floor,-.38),W(q.U+.3,floor,deep),W(q.u-.3,floor,deep)],[0,1,0])
   poly('plinth',[W(q.u,floor,-.02),W(q.U,floor,-.02),W(q.U,floor,-.38),W(q.u,floor,-.38)],[0,1,0])
   poly('peachLow',[W(q.u-.3,floor,deep),W(q.U+.3,floor,deep),W(q.U+.3,8.4,deep),W(q.u-.3,8.4,deep)],F.out)
   poly('peachLow',[W(q.u-.3,8.4,-.38),W(q.U+.3,8.4,-.38),W(q.U+.3,8.4,deep),W(q.u-.3,8.4,deep)],[0,-1,0])
   for(const [u,k] of [[q.u-.3,1],[q.U+.3,-1]])poly('peachLow',[W(u,floor,-.38),W(u,floor,deep),W(u,8.4,deep),W(u,8.4,-.38)],[0,0,k])
   if(i)return
   const m=(q.u+q.U)/2,o=deep+.02
   for(const [u,U,y,Y] of [[m-.55,m-.48,floor,7],[m+.48,m+.55,floor,7],[m-.48,m+.48,6.92,7],[m-.48,m+.48,floor,5.75]])poly('frame',[W(u,y,o),W(U,y,o),W(U,Y,o),W(u,Y,o)],F.out)
   poly('room',[W(m-.48,5.75,o-.01),W(m+.48,5.75,o-.01),W(m+.48,6.92,o-.01),W(m-.48,6.92,o-.01)],F.out)
   poly('glass',[W(m-.48,5.75,o+.005),W(m+.48,5.75,o+.005),W(m+.48,6.92,o+.005),W(m-.48,6.92,o+.005)],F.out)
  })
  wall('peach',[b,n],[a,n],foot(a,n),low-.06)
  poly('peach',[[a,low-.06,n],[b,low-.06,n],[b,high-.06,n]],[0,0,-1])
  poly('gable',[[a,low-.06,-.2],[b,low-.06,-.2],[b,high-.06,-.2]],[0,0,1])
  sheet('whiteSheet',[[a-.1,low,n-.15],[a-.1,low,-.15],[0,high+.3,-.15],[0,high+.3,n-.15]],{pitch:.9,high:.02,width:.03,soffit:'soffit'})
  box('whiteSheet',a-.25,low-.14,n-.15,a-.1,low+.02,-.15)
  for(const t of [-6.7,2.45])downpipe('pipe',a,t,[-1,0],low,g(a,t))
  // Stair head above the roof, clad with upright boards, white sheet on two slim posts.
  const [p,q,h]=[-14.7,-10.7,14.75]
  box('gable',-5.4,g(-3,-13)-.3,p,-.8,h,q)
  fine(()=>{for(let v=-5.3;v<-.8;v+=.3)for(const t of [p-.01,q+.01])bar('strip',[v,12,t],[v,h-.05,t],.04)
   for(let t=p+.1;t<q;t+=.3)bar('strip',[-5.41,12,t],[-5.41,h-.05,t],.04)})
  sheet('whiteSheet',[[-5.65,h+.1,p-.25],[-.55,h+.1,p-.25],[-.55,h+.25,q+.25],[-5.65,h+.25,q+.25]],{pitch:.6,high:.02,soffit:'soffit'})
  // Low tiled piece towards the old house.
  // Seen from the chapel: a wide low arch with a white door below, an open loggia above.
  {
   const l=-10.8,N=-15.6,S=-12,y=g(l,-14),q=[{u:.35,U:3.3,y:y+.02,Y:7.35,arch:true,rise:1.1},{u:.12,U:3.48,y:8,Y:10.15}],deep=-1.5,D=y+.19
   const F=wall('peach',[l,N],[l,S],foot(l,-14),10.9,q,{skin:[[5.05,'plinth'],[99,'peach']]}),W=F.W
   for(const [o,Y,Z,ring] of [[q[0],D,7.5,[[.35,q[0].y],[3.3,q[0].y],...K.archLine(q[0]).reverse()]],[q[1],8.02,10.3,[[.12,8],[3.48,8],[3.48,10.15],[.12,10.15]]]]){
    K.ringFaces(F,'peach',ring,0,-.3)
    poly('plinth',[W(.05,Y,-.02),W(3.55,Y,-.02),W(3.55,Y,deep),W(.05,Y,deep)],[0,1,0])
    poly('peachLow',[W(.05,Y,deep),W(3.55,Y,deep),W(3.55,Z,deep),W(.05,Z,deep)],F.out)
    poly('soffit',[W(.05,Z,-.3),W(3.55,Z,-.3),W(3.55,Z,deep),W(.05,Z,deep)],[0,-1,0])
    for(const [u,k] of [[.05,1],[3.55,-1]])poly('peachLow',[W(u,Y,-.3),W(u,Y,deep),W(u,Z,deep),W(u,Z,-.3)],[0,0,k])
   }
   const door=(u,y,Y)=>{for(const [a,b,c,d] of [[u,y,u+.07,Y],[u+.88,y,u+.95,Y],[u+.07,Y-.07,u+.88,Y],[u+.07,y,u+.88,y+.85]])poly('frame',[W(a,b,deep+.03),W(c,b,deep+.03),W(c,d,deep+.03),W(a,d,deep+.03)],F.out)
    poly('room',[W(u,y,deep+.01),W(u+.95,y,deep+.01),W(u+.95,Y,deep+.01),W(u,Y,deep+.01)],F.out);poly('glass',[W(u+.07,y+.85,deep+.02),W(u+.88,y+.85,deep+.02),W(u+.88,Y-.07,deep+.02),W(u+.07,Y-.07,deep+.02)],F.out)}
   door(1.75,D,D+2.05);door(1,8.02,10.05)
   for(const h of [8.12,8.98])bar('iron',W(.12,h,-.06),W(3.48,h,-.06),.04)
   fine(()=>{for(let u=.25;u<3.4;u+=.12)bar('iron',W(u,8.12,-.06),W(u,8.98,-.06),.014,.014,false)})
   wall('peach',[-5.4,N],[l,N],foot(l,N),10.9)
  }
  sheet('tile',[[-11.25,10.85,-15.6],[-11.25,10.85,-12],[-5.4,12.35,-12],[-5.4,12.35,-15.6]],{pitch:0,thick:.12,rib:'tile'})
 }

 // Flat canopy at the entrance, thick rim, round yellowish columns and a stepped platform.
 {
  const {s:[a,b],t:[c,d],low,high,floor}=size.canopy
  box('canopyRim',a,low,d-.3,b,high,d);box('canopyRim',b-.3,low,c,b,high,d-.3,'s')
  poly('soffit',[[a,low+.12,c],[b-.3,low+.12,c],[b-.3,low+.12,d-.3],[a,low+.12,d-.3]],[0,-1,0])
  poly('canopyRim',[[a,low,d-.3],[b-.3,low,d-.3],[b-.3,low+.12,d-.3],[a,low+.12,d-.3]],[0,0,-1])
  poly('canopyRim',[[b-.3,low,c],[b-.3,low,d-.3],[b-.3,low+.12,d-.3],[b-.3,low+.12,c]],[-1,0,0])
  // Open west end under the arm of the wing.
  poly('canopyRim',[[a,low,c],[a,low,d],[a,high,d],[a,high,c]],[-1,0,0])
  poly('flatRoof',[[a,high-.14,c],[b-.12,high-.14,c],[b-.12,high-.14,d-.12],[a,high-.14,d-.12]],[0,1,0])
  // Standing water: two shallow pools seen from every drone frame.
  for(const [s,t,r,k] of [[3.1,2.2,1.7,.55],[6.6,3.4,1.3,.7]])poly('pond',K.ring(s,t,1,18).map(([x,z],i)=>[s+(x-s)*r*(1+.16*Math.sin(i*2.3)),high-.132,t+(z-t)*r*k*(1+.12*Math.cos(i*1.7))]),[0,1,0])
  for(const [p,q] of [[[a,high,d-.06],[b,high,d-.06]],[[b-.06,high,c],[b-.06,high,d]]])bar('redCap',[p[0],high+.02,p[2]],[q[0],high+.02,q[2]],.15,.05)
  for(const [s,t] of [[9.6,6.3],[9.6,3.6],[5.4,6.3],[1.1,6.3]]){tube('column',[[s,floor-.02,t],[s,low+.12,t]],.17,14);tube('column',[[s,floor,t],[s,floor+.12,t]],.21,14)}
  // Steps on the south and east sides.
  const base=g(8,7)+.02,rise=(floor-g(8,7)-.18)/3
  for(let i=0;i<3;i++){
   const y=floor-i*rise,o=.33*i
   box('step',i?0:0,base-.35,.01,12.2+o,y,6.95+o,'nw'+(i?'':''))
  }
  fine(()=>{for(let i=0;i<3;i++){const y=floor-i*rise,o=.33*i;bar('slabOld',[0,y-.012,6.95+o+.004],[12.2+o,y-.012,6.95+o+.004],.012,.024);bar('slabOld',[12.2+o+.004,y-.012,0],[12.2+o+.004,y-.012,6.95+o],.012,.024)}})
 }

 seat(52,-7)
 // Link: one long strip of windows on each floor, light fascia, red sheet, boiler chimney.
 {
  const {s:[a,b],t:[n,s],eave,ridge,ridgeAt:m,rear}=size.link
  const unit=2.42,list=Array.from({length:7},(_,i)=>[.9+i*unit,.9+i*unit+unit-.12]),rows=[[4.98,6.5],[8.12,9.8]]
  const F=wall('spandrel',[a,s],[b,s],foot(a,s),eave-.7,rows.flatMap(r=>holes(list,...r)),{skin:[[4.98,'plinth'],[99,'spandrel']]})
  for(const r of rows)row(F,list,...r,{pattern:2,cross:.68,reveal:'strip',depth:.2,lip:.1,open:true})
  list.forEach(([u,U],i)=>{const v=list[i+1];if(v){const x=a+(U+v[0])/2;box('strip',x-.055,4.9,s,x+.055,10.4,s+.09,'n')}})
  rooms(K,city,F,{y:4.75,Y:7.4,cuts:[.1,9,17.6],use:'Hh',deep:3.4});rooms(K,city,F,{y:7.75,Y:10.3,cuts:[.1,9,17.6],use:'hH',deep:3.4})
  box('fascia',a,eave-.72,s,b,eave-.02,s+.32,'n')
  const back=Array.from({length:4},(_,i)=>[1+i*2.6,1+i*2.6+1.8]),B=wall('spandrel',[b,n],[a,n],foot(b,n),rear[1],holes(back,6.1,7.4))
  row(B,back,6.1,7.4,{pattern:2})
  const o={rib:'redRib',pitch:.3,high:.035,width:.07,thick:.06,soffit:'soffit'}
  // One shallow pitch up to the clerestory wall, a second one much lower behind it.
  sheet('redSheet',[[a,eave,.5],[b,eave,.5],[b,ridge,m],[a,ridge,m]],o)
  wall('spandrel',[b,m],[a,m],rear[1],ridge-.05)
  sheet('redSheet',[[a,rear[1],n-.35],[b,rear[1],n-.35],[b,rear[0],m-.02],[a,rear[0],m-.02]],o)
  bar('redCap',[a,ridge+.02,m-.05],[b,ridge+.02,m-.05],.2,.06)
  gutter('pipe',[a,eave-.06,.57],[58.4,eave-.06,.57],.05)
  // Small covered bay against the gym with its white pier.
  box('gym',58.7,foot(60,3),.1,62.9,10.6,3.3,'nt')
  sheet('redSheet',[[58.5,10.6,3.65],[63,10.6,3.65],[63,10.95,.1],[58.5,10.95,.1]],o)
  box('white',58.45,foot(58,3),3.05,58.85,10.55,3.45)
  // Boiler chimney right behind the high roof: a broad brown grey block, three flues, a thin older one beside it.
  box('chimney',44.35,8.2,-10.9,47.85,15.55,m-.12,'b');box('strip',44.2,15.55,-11.05,48,15.75,m+.03)
  box('strip',44.3,12.3,-10.95,47.9,12.5,m-.07)
  for(const v of [44.95,46.1,47.25]){box('chimney',v-.32,15.75,-10.1,v+.32,16,-9.35,'b');poly('room',[[v-.2,16.005,-9.97],[v+.2,16.005,-9.97],[v+.2,16.005,-9.48],[v-.2,16.005,-9.48]],[0,1,0])}
  box('chimney',43.2,8.2,-11.2,44.1,15.1,-10.3,'b');box('strip',43.1,15.1,-11.3,44.2,15.22,-10.2)
  fine(()=>{for(const y of [10.4,14])bar('iron',[44.3,y,m-.09],[47.9,y,m-.09],.03,.07)})
 }

 seat(71,-6)
 // Gym: closed walls, light fascia, very low red roof with five ridge vents.
 {
  const {s:[a,b],t:[n,s],eave,ridge,ridgeAt:m}=size.gym,skin=[[6.6,'gymLow'],[99,'gym']],top=eave-.75
  wall('gym',[a,s],[b,s],foot(a,s),top,[],{skin});wall('gym',[b,s],[b,n],foot(b,n),top,[],{skin});wall('gym',[b,n],[a+2.2,n],foot(a,n),top,[],{skin});wall('gym',[a,-14.7],[a,s],foot(a,-14),top,[],{skin})
  // The north west corner is open under the roof, on two dark posts.
  wall('gym',[a+2.2,n],[a+2.2,-14.7],foot(a,n),top,[],{skin});wall('gym',[a+2.2,-14.7],[a,-14.7],foot(a,n),top,[],{skin})
  poly('soffit',[[a,top,n],[a+2.2,top,n],[a+2.2,top,-14.7],[a,top,-14.7]],[0,-1,0])
  for(const t of [n+.2,-17.4])bar('pipe',[a+.15,foot(a,t),t],[a+.15,top,t],.16)
  const o=.28
  for(const [x,t,X,Z] of [[a-o,s,b+o,s+o],[a-o,n-o,b+o,n],[a-o,n,a,s],[b,n,b+o,s]])box('fascia',x,top,t,X,eave-.02,Z)
  // The gable ends rise with the roof.
  for(const [t,k] of [[s+o,1],[n-o,-1]])poly('fascia',[[a-o,eave-.03,t],[b+o,eave-.03,t],[m,ridge-.03,t]],[0,0,k])
  const r={rib:'redRib',pitch:.3,high:.035,width:.07,thick:.06}
  sheet('redSheet',[[a-.4,eave,s+.4],[a-.4,eave,n-.4],[m,ridge,n-.4],[m,ridge,s+.4]],r);sheet('redSheet',[[b+.4,eave,s+.4],[b+.4,eave,n-.4],[m,ridge,n-.4],[m,ridge,s+.4]],r)
  cap('redCap',[m,ridge,n-.4],[m,ridge,s+.4],.2,.03)
  for(const t of [6.1,.6,-4.4,-10.8,-16.4]){box('pipe',m-.35,ridge-.1,t-.25,m+.35,ridge+.22,t+.25,'b')}
  for(const [v,t] of [[a,4],[b,5],[b,-6],[b,-17],[a,-17.5]])downpipe('pipe',v,t,[v===a?-1:1,0],top,g(v,t),.055)
 }

 seat(40,-22)
 // Low service rooms behind the wing: white sheet in two heights and a brown strip in front.
 {
  const list=[2.2,5.9,9.6,13.3,17,20.7].map(u=>[u,u+1.5]),F=wall('peachLow',[52,-26.4],[28.3,-26.4],foot(40,-26),7.7,holes(list,5.9,7.1))
  row(F,list,5.9,7.1,{pattern:1})
  wall('peachLow',[28.3,-26.4],[28.3,-16.7],foot(28,-20),8.4);wall('peachLow',[52,-14.7],[52,-26.4],foot(52,-20),8.2)
  sheet('whiteSheet',[[28.1,8.3,-26.6],[41,8.3,-26.6],[41,8.75,-16.7],[28.1,8.75,-16.7]],{pitch:.5,high:.03,soffit:'soffit'})
  sheet('paleSheet',[[41,8,-26.4],[52.4,8,-26.4],[52.4,8.4,-15],[41,8.4,-15]],{pitch:.5,high:.03,soffit:'soffit'})
  poly('strip',[[41,7.9,-26.5],[41,7.9,-15],[41,8.75,-15],[41,8.32,-26.5]],[1,0,0])
  // The brown strip is a lean-to on steel posts.
  sheet('rustSheet',[[31,7.35,-28.2],[52,7.35,-28.2],[52,7.75,-26.42],[31,7.75,-26.42]],{pitch:.4,high:.03,soffit:'soffit'})
  for(let v=31.3;v<52;v+=4.1)bar('steel',[v,g(v,-28)-.1,-27.95],[v,7.36,-27.95],.08)
 }

 seat(12,-33)
 // Workshop shed in the north yard: grey sheet, ridge along the yard.
 {
  const {s:[a,b],t:[n,s]}=size.shed,m=12.3,e=8.1,Y=9.35,skin=[[5.6,'peachLow'],[99,'peach']]
  const q=[{u:1.2,U:4.4,y:g(9,s)+.18,Y:7.5},{u:6.3,U:7.9,y:5.95,Y:7.3},{u:9.3,U:10.9,y:5.95,Y:7.3}]
  const F=wall('peach',[a,s],[b,s],foot(a,s),e,q,{skin})
  // Closed two leaf workshop door.
  poly('sillDark',[F.W(1.2,q[0].y,-.1),F.W(4.4,q[0].y,-.1),F.W(4.4,7.5,-.1),F.W(1.2,7.5,-.1)],F.out)
  K.ringFaces(F,'peachLow',[[1.2,q[0].y],[4.4,q[0].y],[4.4,7.5],[1.2,7.5]],0,-.1)
  fine(()=>{for(let i=1;i<16;i++)bar(i===8?'room':'pipe',F.W(1.2+i*.2,q[0].y,-.095),F.W(1.2+i*.2,7.5,-.095),.02)})
  for(const p of q.slice(1))window(F,p,{pattern:1})
  for(const [p,r] of [[[b,s],[b,n]],[[a,n],[a,s]]]){
   const side=[2.4,6.4,10.4].map(u=>({u,U:u+1.8,y:5.95,Y:7.2})),W=wall('peach',p,r,foot(a,n),e,side,{skin})
   for(const v of side)window(W,v,{pattern:2})
  }
  wall('peach',[b,n],[a,n],foot(a,n),e,[],{skin})
  for(const [t,k] of [[s,1],[n,-1]])poly('peach',[[a,e,t],[b,e,t],[m,Y-.05,t]],[0,0,k])
  const o={rib:'shedSheet',pitch:.22,high:.03,width:.08,soffit:'soffit'}
  sheet('shedSheet',[[5.6,e-.1,s+.35],[5.6,e-.1,n-.35],[m,Y,n-.35],[m,Y,s+.35]],o);sheet('shedSheet',[[19.1,e-.1,s+.35],[19.1,e-.1,n-.35],[m,Y,n-.35],[m,Y,s+.35]],o)
  cap('steel',[m,Y,n-.35],[m,Y,s+.35],.2,.04)
  // Low lean front on the yard side.
  sheet('yellow',[[a+.6,7.7,s+1.8],[b-1,7.7,s+1.8],[b-1,8,s],[a+.6,8,s]],{rib:'pipe',pitch:.6,width:.12,soffit:'soffit'})
  for(const v of [a+.8,m,b-1.2])bar('steel',[v,g(v,s+1.6)-.1,s+1.65],[v,7.7,s+1.65],.07)
 }

 seat(-9,-19)
 // Old two storey house on the park corner (way 238691549): beige plaster, orange hip roof.
 {
  const {s:[a,b],t:[n,s]}=size.arch,e=10.4,Y=13.5,skin=[[5.1,'plinth'],[6,'beigeLow'],[99,'beige']]
  const both=(F,list)=>{for(const [y,Y] of [[5.75,7.15],[8.45,9.85]])for(const [u,w] of list)window(F,{u,U:u+w,y,Y},{pattern:w>1.6?2:1,cross:.72,curtain:cloth()})}
  const cut=list=>[[5.75,7.15],[8.45,9.85]].flatMap(([y,Y])=>list.map(([u,w])=>({u,U:u+w,y,Y})))
  for(const [p,q,list] of [[[a,n],[a,s],[[.9,2],[3.9,1.3],[6.1,1.3]]],[[a,s],[b,s],[[1.2,1.3],[4.4,1.3]]],[[b,n],[a,n],[[1.1,1.3],[4.1,2],[7.7,1.3]]],[[b,s],[b,n],[[2.6,1.3],[5.6,1.3]]]]){
   const F=wall('beige',p,q,foot(a,n),e,cut(list),{skin});both(F,list)
  }
  const c=[[a-.5,e,n-.5],[b+.5,e,n-.5],[b+.5,e,s+.5],[a-.5,e,s+.5]],p=[-10.2,Y,-19.75],q=[-8.4,Y,-19.75]
  poly('soffit',c.map(v=>[v[0],e-.1,v[2]]),[0,-1,0])
  for(const v of [[c[0],c[1],q,p],[c[1],c[2],q],[c[2],c[3],p,q],[c[3],c[0],p]])sheet('tile',v,{pitch:0,thick:.12,rib:'tile'})
  for(const [u,v] of [[c[0],p],[c[1],q],[c[2],q],[c[3],p],[p,q]])cap('tile',u,v,.13,.06)
  c.forEach((v,i)=>gutter('pipe',[v[0],e-.06,v[2]],[c[(i+1)%4][0],e-.06,c[(i+1)%4][2]],.06))
  for(const [x,z] of [[-7.7,-18.6],[-10.9,-21.4]]){box('chimney',x-.3,11.4,z-.3,x+.3,14.5,z+.3,'b');box('strip',x-.38,14.5,z-.38,x+.38,14.6,z+.38)}
  for(const t of [n+.15,s-.15])downpipe('pipe',a,t,[-1,0],e,g(a,t))
  // Two outdoor units on the street wall.
  for(const [t,y] of [[-19.9,7.7],[-17.4,7.7]]){
   box('machine',a-.34,y,t-.42,a-.05,y+.58,t+.42)
   fine(()=>{tube('iron',[[a-.345,y+.29,t-.1],[a-.35,y+.29,t-.1]],.22,14);for(const v of [-.3,.3])bar('steel',[a,y-.02,t+v],[a-.36,y-.02,t+v],.03)})
  }
 }
 // Lamps on the outside: over the corner of the yard, the north yard and the shed.
 for(const [v,y,t,o] of [[11.9,7.9,.02,1],[30.5,7.9,.02,1],[70,8.2,8.6,1],[22.2,7.7,-16.72,-1],[12.4,7.9,-25.08,1],[60,7.5,-14.72,-1]]){
  seat(v>40?71:10,v>40?-6:0)
  box('machine',v-.16,y,Math.min(t,t+o*.3),v+.16,y+.12,Math.max(t,t+o*.3));box('lamp',v-.13,y-.03,Math.min(t+o*.08,t+o*.28),v+.13,y,Math.max(t+o*.08,t+o*.28))
  shine(K,city,v,y-.25,t+o*.6,{radius:11,power:3.2})
 }
 const count=K.finish(body,detail,finishOf(city),'Prva')

 // Name on the canopy rim, dark letters without a board. Readable in the film.
 const {T}=city,cv=document.createElement('canvas');cv.width=2048;cv.height=128
 const c=cv.getContext('2d')
 c.clearRect?.(0,0,2048,128);c.fillStyle='#26282b';c.textAlign='center';c.textBaseline='middle';c.font='bold 84px Arial'
 c.fillText('JU "Prva osnovna škola" Živinice',1024,68,2000)
 const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 const name=new T.Mesh(new T.PlaneGeometry(8.2,.512),new T.MeshStandardMaterial({map,alphaTest:.45,roughness:.6}))
 name.name='Prva · natpis';const [x,z]=place(frame,5,6.866)
 name.position.set(x,7.78+lift,z);name.rotation.y=5.4*PI/180;name.receiveShadow=true;detail.add(name)
 return count
}
