// Furniture of places that sell something: grill houses, fast food, bakeries, pharmacies and the
// small shops of the town. The same pieces stand behind shop windows (room-window.js) and in the
// rooms to walk into (room-enter.js). rooms.js mixes them into its list.
//   trade()   every piece stands with its back at d=0, reaches towards -d, centred on a=0
//   WIDE      width along the wall, for whoever sets them up in a row
// Panes of display cases go to m.pane(a,b,c,d) when the mesher has one.
import {ONE,tone,sub,box,soft,tube,pick,text,widthOf} from './room-base.js'
const {min,max,floor,round,sin,cos,PI}=Math
export const WIDE={grill:1.92,doner:.68,fryline:2.22,prep:1.5,oven:1.7,drawers:2.4,herbs:2.4,shoewall:2.2,phonewall:2,betwall:2.4,opticwall:2.2,tvwall:2.2,gifts:2,foodcounter:2.4,pastrycase:2.2,drugcounter:2.4,jewelcase:1.6,shopdesk:1.5,flowerstand:1.8,textiles:2,hairwash:.8,stationery:2.2,
 fridge:1.34,trolley:1.26,shelfwall:2.44,clotheswall:2.44,bread:2.24,door:1,till:2.5,backbar:3.44,bar:3.5,coffeebar:1.76,teller:3,cabinet:.92,bicycles:2.6,sideboard:1.5}
const HOT=[150,58,22],MEAT=[[104,56,34],[92,48,30],[112,64,40]],CRUST=[[128,88,46],[136,102,58],[112,74,38]],BRASS=[150,118,60]
// A frame whose y runs out of the wall, and one whose y runs along the wall.
const outOf=(F,a,y,d)=>({P:(u,v,w)=>F.P(a+u,y+w,d-v),N:(u,v,w)=>F.N(u,w,-v)})
const along=(F,a,y,d)=>({P:(u,v,w)=>F.P(a+v,y-u,d+w),N:(u,v,w)=>F.N(v,-u,w)})
// A clear pane in the plane d, seen from both sides, and one that lies or leans: four corners in (a,y,d).
const glaze=(m,F,...q)=>{if(m.pane)m.pane(...q.map(p=>F.P(...p)))}
const upright=(m,F,a0,a1,y0,y1,d)=>glaze(m,F,[a1,y0,d],[a0,y0,d],[a0,y1,d],[a1,y1,d])
// Rows of packets on a shelf. A window room gets one front for each packet and one body for a group.
const BOXES=[[140,138,130],[136,126,102],[126,44,38],[46,72,116],[70,104,134],[52,88,58],[140,104,44],[60,58,60],[122,84,58],[138,120,60]]
export function packets(m,F,r,a0,a1,y,d,h,deep,colours=BOXES){
 for(let a=a0;a<a1-.05;){
  const w=.06+r()*.09,n=2+floor(r()*4),t=pick(colours,r).map(v=>v*(.88+.2*r())|0),tall=min(h,.09+r()*.17),b=min(a1,a+n*w)
  box(m,F,a,b-.012,y,y+tall,d-deep+.02,d-.02,'plastic_white',t.map(v=>v*.8|0),130,'UBF')
  for(let u=a;u+w<=b+.001;u+=w){m.quad(F.P(u+w-.01,y,d-deep),F.P(u,y,d-deep),F.P(u,y+tall,d-deep),F.P(u+w-.01,y+tall,d-deep),'plastic_white',t,140)
   m.quad(F.P(u+w*.8,y+tall*.3,d-deep-.002),F.P(u+w*.14,y+tall*.3,d-deep-.002),F.P(u+w*.14,y+tall*.62,d-deep-.002),F.P(u+w*.8,y+tall*.62,d-deep-.002),'plastic_white',[140,136,126],150)}
  a=b+.015
 }
}
// A plate with what the house serves.
export function plate(m,F,a,y,d,what,r){
 tube(m,F,a,y,y+.016,d,.085,'tile_porcelain',[210,208,200],170,.125,14)
 const top=y+.016
 if(what==='cevapi'){
  // half a somun, ten rolls of meat, chopped onion
  soft(m,F,a-.095,a+.03,top,top+.035,d-.07,d+.08,.016,'fabric_linen',[140,104,60])
  for(let k=0;k<5;k++)tube(m,along(F,a-.03,top+.035+(k%2)*.012,d-.055+k*.026),0,0,.095,0,.0115,'fabric_linen',pick(MEAT,r),150,.0115,6)
  soft(m,F,a+.045,a+.095,top,top+.02,d-.04,d+.03,.008,'plastic_white',[146,144,128])
 }else if(what==='burger'){
  tube(m,F,a-.02,top,top+.025,d,.055,'fabric_linen',CRUST[0],150,.058,12);tube(m,F,a-.02,top+.025,top+.034,d,.062,'plastic_white',[70,110,44],150,.062,12);tube(m,F,a-.02,top+.034,top+.05,d,.056,'fabric_linen',MEAT[1],150,.056,12);tube(m,F,a-.02,top+.05,top+.085,d,.058,'fabric_linen',CRUST[1],150,.03,12)
  for(let k=0;k<7;k++){const u=a+.05+(k%3)*.013,v=d-.05+k*.014;box(m,F,u,u+.05,top+.004*(k%3),top+.012+.004*(k%3),v,v+.009,'fabric_linen',[176,140,66],160)}
 }else if(what==='pizza'){tube(m,F,a,top,top+.012,d,.115,'fabric_linen',CRUST[1],150,.115,16);tube(m,F,a,top+.012,top+.016,d,.1,'plastic_white',[150,70,34],150,.1,16);for(let k=0;k<6;k++)tube(m,F,a+cos(k*2.4)*.06,top+.016,top+.021,d+sin(k*2.4)*.06,.016,'plastic_white',k%2?[140,48,36]:[150,140,96],150,.016,7)}
 else if(what==='cake'){soft(m,F,a-.04,a+.04,top,top+.05,d-.055,d+.05,.008,'fabric_linen',pick([[96,52,30],[150,132,100],[140,70,70]],r));box(m,F,a-.041,a+.041,top+.018,top+.026,d-.056,d+.051,'plastic_white',[150,146,136])}
}
const chalk=[134,132,124]
export function trade(){
 const goldBar=(m,F,a,y,d,r)=>r()<.5?tube(m,F,a,y,y+.006,d,.013,'metal_brass',ONE,200,.013,7):box(m,F,a-.018,a+.018,y,y+.006,d-.004,d+.004,'metal_brass',ONE,200,'U')
 // Body of a counter: front in the colour of the house, plinth, top.
 const body=(m,F,w,h,deep,front,tint,top='stone_granite_dark',topTint=ONE)=>{box(m,F,-w,w,.1,h,-deep,-.04,front,tint,130,'UT');box(m,F,-w+.03,w-.03,0,.1,-deep+.05,-.08,'plain_dark',ONE,90,'UTB');soft(m,F,-w-.02,w+.02,h,h+.04,-deep-.04,-.02,.01,top,topTint,150)}
 // Glass case on a counter: a leaning front pane, sides, a lit rail, a shelf. y0 foot, h height, deep.
 const cased=(m,F,w,y0,h,d1,deep)=>{
  const f=d1-deep,lean=.1,top=y0+h
  box(m,F,-w,w,top-.02,top,f+lean,d1,'metal_stainless',ONE,160,'');box(m,F,-w,w,y0,y0+.02,f,d1,'metal_stainless',ONE,140,'U')
  for(const a of [-w,0,w])box(m,F,a-.008,a+.008,y0+.02,top-.02,d1-.02,d1,'metal_stainless',ONE,140,'UT')
  box(m,F,-w+.02,w-.02,top-.04,top-.02,f+lean+.02,f+lean+.06,'light_warm',ONE,250,'T')
  glaze(m,F,[w,y0+.02,f],[-w,y0+.02,f],[-w,top,f+lean],[w,top,f+lean]);for(const a of [-w,w])glaze(m,F,[a,y0+.02,f],[a,y0+.02,d1],[a,top,d1],[a,top,f+lean])
 }
 return {
  // ---- grill house ----
  // Charcoal grill under a steel hood with its duct to the ceiling. H is the height of the room.
  grill(m,F,r,H=2.7){
   const w=.82;box(m,F,-w,w,0,.84,-.78,-.02,'brick_facing',[128,112,104],120,'UB');box(m,F,-w+.12,w-.12,.18,.62,-.782,-.78,'metal_iron',tone(.7),100,'UB');for(const a of [-.36,.36]){box(m,F,a-.3,a+.3,.24,.56,-.79,-.782,'metal_stainless',tone(.8),120,'UB');box(m,F,a-.1,a+.1,.5,.515,-.82,-.79,'metal_chrome',ONE,140,'B')}
   for(const q of [[-w-.02,w+.02,-.82,-.72],[-w-.02,w+.02,-.12,-.02],[-w-.02,-w+.1,-.72,-.12],[w-.1,w+.02,-.72,-.12]])box(m,F,q[0],q[1],.84,.92,q[2],q[3],'metal_stainless',ONE,140,'U')
   box(m,F,-w+.1,w-.1,.84,.85,-.72,-.12,'plain_dark',ONE,100,'UBRLF');for(let k=0;k<9;k++){const a=-w+.2+k*.155;box(m,F,a-.05,a+.05,.85,.868,-.64+.05*(k%3),-.5+.06*(k%3),k%2?'light_amber':'plain_dark',k%2?ONE:[180,170,160],200,'U')}
   for(let a=-w+.14;a<w-.1;a+=.075)box(m,F,a-.005,a+.005,.915,.925,-.72,-.12,'metal_iron',ONE,150,'UBF')
   for(let i=0;i<4;i++)for(let k=0;k<8;k++){if(r()<.16)continue;const a=-.62+k*.1;tube(m,along(F,a,.937,-.62+i*.075),0,0,.078,0,.0125,'fabric_linen',pick(MEAT,r),180,.0125,6)}
   for(let k=0;k<4;k++)tube(m,F,-.5+k*.2,.926,.944,-.24,.07,'fabric_linen',pick(MEAT,r),180,.066,12)
   for(let k=0;k<3;k++)tube(m,F,.42+k*.02,.93+k*.03,.956+k*.03,-.3,.095,'fabric_linen',[146,112,66],180,.08,12)
   // hood
   const y=1.72,q=(a,b,c,d,mid='metal_stainless',t=ONE)=>m.quad(F.P(...a),F.P(...b),F.P(...c),F.P(...d),mid,t,150),W=.95,u=.24,f=-.92,e=-.4,h=.42
   box(m,F,-W,W,y-.1,y,f,f+.02,'metal_stainless',ONE,160,'');for(const a of [-W,W-.02])box(m,F,a,a+.02,y-.1,y,f,-.01,'metal_stainless',ONE,150)
   q([W,y,f],[-W,y,f],[-u,y+h,e],[u,y+h,e]);q([-W,y,f],[-W,y,0],[-u,y+h,-.02],[-u,y+h,e]);q([W,y,0],[W,y,f],[u,y+h,e],[u,y+h,-.02])
   q([-W+.02,y-.02,-.01],[-W+.02,y-.02,f+.02],[W-.02,y-.02,f+.02],[W-.02,y-.02,-.01],'metal_iron',tone(.6));for(const a of [-.45,.45])box(m,F,a-.2,a+.2,y-.045,y-.022,-.56,-.44,{side:'plastic_white',under:'light_warm'},ONE,240,'T')
   if(H>y+h+.05)box(m,F,-u,u,y+h,H,e,-.02,'metal_stainless',tone(.96),140,'UTB')
   for(let k=0;k<4;k++){const a=-.66+k*.09;tube(m,F,a,1.2,1.5,-.05,.008,'metal_chrome',ONE,140,.008,6);soft(m,F,a-.03,a+.03,1.12,1.22,-.06,-.045,.008,'metal_stainless')}
  },
  // Griddle, two fryers, warm shelf and a long hood of a snack bar.
  fryline(m,F,r,H=2.7){
   const w=1.04;box(m,F,-w,w,.12,.88,-.74,-.02,'metal_stainless',ONE,130,'UBT');for(const a of [-w+.05,w-.09])for(const d of [-.7,-.1])box(m,F,a,a+.04,0,.12,d,d+.04,'metal_iron',ONE,90,'UT');box(m,F,-w-.02,w+.02,.88,.91,-.77,-.02,'metal_stainless',tone(1.05),150,'U')
   for(const a of [-.78,-.3,.36,.8]){box(m,F,a-.2,a+.2,.2,.8,-.746,-.74,'metal_stainless',tone(.86),130,'UB');box(m,F,a-.12,a+.12,.72,.74,-.775,-.746,'metal_chrome',ONE,150,'B')}
   // fryers with baskets
   for(const a of [-.76,-.42]){box(m,F,a-.15,a+.15,.911,.913,-.66,-.16,'metal_iron',[150,110,50],130,'UBRLF');box(m,F,a-.13,a+.13,.93,1.03,-.5,-.18,'metal_chrome',tone(.7),150,'U');box(m,F,a-.11,a+.11,1.0,1.035,-.48,-.2,'fabric_linen',[176,140,66],180,'UB');box(m,F,a-.012,a+.012,1.0,1.02,-.86,-.5,'plastic_black',ONE,150,'')}
   // griddle
   box(m,F,-.18,.62,.91,.96,-.68,-.12,'metal_iron',tone(.8),130,'UB');for(let k=0;k<8;k++)if(r()<.85){const a=-.06+(k%4)*.18,d=-.54+.26*floor(k/4);tube(m,F,a,.96,.98,d,.06,'fabric_linen',pick(MEAT,r),190,.057,12);if(k%3===1)box(m,F,a-.05,a+.05,.98,.986,d-.05,d+.05,'plastic_white',[168,136,44],190,'UB')}
   box(m,F,-.18,.62,.96,1.1,-.14,-.11,'metal_stainless',ONE,140,'U')
   for(let k=0;k<3;k++){tube(m,F,.74+k*.11,.91,1.1,-.24,.035,'plastic_white',[[150,40,34],[160,130,40],[140,136,124]][k],160,.03,9);tube(m,F,.74+k*.11,1.1,1.15,-.24,.012,'plastic_white',[[150,40,34],[160,130,40],[140,136,124]][k],160,.004,6)}
   for(let k=0;k<4;k++)tube(m,F,.86,.92+k*.028,.946+k*.028,-.52,.075,'fabric_linen',CRUST[k%3],170,.062,11)
   // shelf and hood
   box(m,F,-w,w,1.42,1.45,-.34,-.02,'metal_stainless',ONE,140,'B');for(let k=0;k<7;k++){const a=-w+.16+k*.29;k%2?soft(m,F,a-.1,a+.1,1.45,1.6,-.3,-.08,.01,'metal_stainless',tone(.92)):tube(m,F,a,1.45,1.62,-.19,.07,'plastic_white',pick([[120,130,138],[140,60,40],[130,126,110]],r),140,.07,10)}
   const y=1.86;box(m,F,-w-.06,w+.06,y,y+.34,-.86,-.01,'metal_stainless',ONE,140,'U');box(m,F,-w,w,y-.004,y,-.8,-.06,'metal_iron',tone(.6),110,'BRLFT');for(const a of [-.55,.55])box(m,F,a-.28,a+.28,y-.03,y-.004,-.5,-.4,{side:'plastic_white',under:'light_cool'},ONE,240,'T');if(H>y+.36)box(m,F,-.2,.2,y+.34,H,-.5,-.1,'metal_stainless',tone(.95),130,'UT')
  },
  // Meat on an upright spit in front of glowing burners.
  doner(m,O){soft(m,O,-.33,.33,.08,.88,-.64,-.02,.01,'metal_stainless');box(m,O,-.3,.3,0,.08,-.58,-.08,'plain_dark',ONE,90,'UTB');box(m,O,-.26,.26,.2,.78,-.646,-.64,'metal_stainless',tone(.85),130,'UB');const F=sub(O,0,.88,0);soft(m,F,-.3,.3,.0,.06,-.58,-.02,.01,'metal_stainless');tube(m,F,0,.06,.09,-.34,.22,'metal_stainless',tone(.85),140,.22,16);box(m,F,-.2,.2,.06,.98,-.1,-.02,'metal_stainless',ONE,140,'UB');for(let k=0;k<4;k++)box(m,F,-.15,.15,.16+k*.19,.29+k*.19,-.108,-.1,'light_amber',ONE,230,'B');tube(m,F,0,.09,1.0,-.34,.012,'metal_chrome',ONE,150,.012,7)
   for(let k=0;k<7;k++)tube(m,F,0,.14+k*.1,.24+k*.1,-.34,.08+.012*k,'fabric_linen',MEAT[k%3],170,.094+.012*k,14);tube(m,F,0,.84,.88,-.34,.17,'metal_stainless',ONE,160,.17,14)},
  // Steel table for salad, onion, bread and the plates.
  prep(m,F,r,what='cevapi'){
   const w=.73;for(const a of [-w+.02,w-.06])for(const d of [-.62,-.08])box(m,F,a,a+.04,0,.86,d,d+.04,'metal_stainless',ONE,120,'UT');soft(m,F,-w,w,.86,.9,-.66,-.02,.006,'metal_stainless');box(m,F,-w+.03,w-.03,.3,.32,-.62,-.06,'metal_stainless',tone(.9),110,'B');box(m,F,-w,w,.9,1.0,-.03,-.01,'metal_stainless',ONE,140,'UB')
   for(let k=0;k<3;k++)tube(m,F,-.5+k*.36,.32,.5+.06*(k%2),-.32,.13,'metal_stainless',tone(.9-.1*k),110,.14,12)
   soft(m,F,-.2,.22,.9,.925,-.56,-.26,.006,'wood_pine_pale');box(m,F,.0,.16,.926,.93,-.44,-.42,'metal_chrome',ONE,170,'U');soft(m,F,-.06,0,.926,.944,-.445,-.415,.006,'plastic_black')
   for(let k=0;k<3;k++){const a=-.6+k*.17;tube(m,F,a,.9,.96,-.22,.06,'metal_stainless',ONE,150,.078,12);tube(m,F,a,.945,.965,-.22,.068,'plastic_white',[[146,144,128],[150,56,36],[84,120,52]][k],170,.05,11)}
   for(let k=0;k<9;k++)tube(m,F,.42,.9+k*.017,.915+k*.017,-.4,.075,'tile_porcelain',[210,208,200],160,.115,14)
   if(what==='cevapi')for(let k=0;k<4;k++)tube(m,F,-.42+.02*(k%2),.925+k*.032,.955+k*.032,-.46,.1,'fabric_linen',[146,112,66],170,.085,12)
  },
  // Counter of a grill house or snack bar. The case shows what there is today.
  foodcounter(m,F,r,what='grill',W=2.4){
   const w=W/2,front=what==='snack'?['plastic_red',[104,96,96]]:what==='grill'?['wood_oak_dark',[150,140,130]]:['plastic_white',[132,128,118]]
   body(m,F,w,.94,.72,front[0],front[1]);for(let k=0,n=round(W/.3);k<n;k++)if(what!=='snack')box(m,F,-w+.02+k*(W-.04)/n,-w+(k+1)*(W-.04)/n,.16,.9,-.732,-.72,front[0],front[1].map(v=>v*(.92+.1*(k%2))|0),130,'UBT');if(what==='snack')box(m,F,-w,w,.62,.72,-.726,-.72,'plastic_white',[168,130,40],150,'UBRL')
   const g=W*.62;cased(m,sub(F,-w+g/2+.03,0,0),g/2-.03,.98,.44,-.14,.5)
   const G=sub(F,-w+g/2+.03,0,0),n=max(2,round((g-.1)/.3)),fill=what==='snack'?[[146,144,128],[150,56,36],[84,120,52],[168,136,44],[120,70,40],[150,130,90]]:[[112,58,40],[126,66,48],[150,56,36],[84,120,52],[146,144,128],[100,52,34]]
   for(let k=0;k<n;k++){const a=-(g-.1)/2+(k+.5)*(g-.1)/n,e=(g-.1)/n/2-.012;box(m,G,a-e,a+e,1.0,1.05,-.6,-.2,'metal_stainless',ONE,170,'UT');const t=fill[(k+floor(r()*2))%fill.length];if(t[0]<130&&t[1]<70&&what==='grill')for(let i=0;i<3;i++)for(let j=0;j<4;j++)tube(m,along(G,a-e+.02+i*(2*e-.04)/3,1.055,-.55+j*.09),0,0,(2*e-.05)/3,0,.014,'fabric_linen',pick(MEAT,r),190,.014,6);else for(let j=0;j<3;j++)soft(m,G,a-e+.015,a+e-.015,1.03,1.058+.012*(j%2),-.585+j*.125,-.47+j*.125,.02,'plastic_white',t.map(v=>v*(.9+.08*j)|0),190)}
   // till, plates, napkins on the free end
   const a=w-W*.19;soft(m,F,a-.17,a+.17,.98,1.05,-.42,-.12,.01,'plastic_black');soft(m,F,a-.15,a+.15,1.08,1.3,-.26,-.235,.008,'plastic_black');box(m,F,a-.02,a+.02,1.04,1.12,-.25,-.23,'plastic_black',ONE,130,'UT');for(let k=0;k<7;k++)tube(m,F,a-.27,.98+k*.017,.995+k*.017,-.56,.075,'tile_porcelain',[210,208,200],170,.112,12)
   soft(m,F,a+.06,a+.18,.98,1.08,-.66,-.56,.008,'metal_chrome');box(m,F,a+.075,a+.165,1.02,1.09,-.664,-.56,'plastic_white',[150,148,142],170,'U')
  },
  // Lit board with dishes and prices, hangs from the ceiling or on the wall. y is its lower edge.
  menuboard(m,F,r,title='ĆEVAPI',list=[['ĆEVAPI 10','8'],['PLJESKAVICA','8'],['SUDŽUKICA','9'],['SOMUN','1']],y=2.02,W=1.9,tint=[44,32,27]){
   const w=W/2,h=.56;box(m,F,-w-.03,w+.03,y-.03,y+h+.03,-.05,-.005,'wood_walnut',ONE,130);box(m,F,-w,w,y,y+h,-.055,-.05,'plastic_white',tint,190,'BURLT');box(m,F,-w,w,y+h+.05,y+h+.08,-.16,-.13,'light_warm',ONE,250);for(const a of [-w+.1,w-.12])box(m,F,a,a+.02,y+h+.06,y+h+.075,-.14,-.01,'metal_iron')
   const k=min(.105,W*.5/widthOf(title,1));text(m,F,title,0,y+h-.05-k,-.058,k,'plastic_white',[172,140,70],220,.2)
   const cols=W>1.5?2:1,per=Math.ceil(list.length/cols),room=(h-.2)/per,s=min(.06,room*.56);list.forEach(([name,price],i)=>{const c=floor(i/per),a=cols===1?0:c?-w/2:w/2,z=min(s,(W/cols-.3)/widthOf(name,1)),q=y+h-.17-(i%per+.8)*room,l=widthOf(name,z);text(m,F,name,a+W/cols/2-.06-l/2,q,-.058,z,'plastic_white',[150,146,132],210,.2);text(m,F,price,a-W/cols/2+.09,q,-.058,z,'plastic_white',[172,140,70],210,.22)})
  },
  // A table with places laid. what: cevapi, burger, pizza, cake, nothing.
  mealtable(m,F,r,what='cevapi',l=1.15,wood='wood_oak'){
   const w=l/2,G=sub(F,0,0,-.4);soft(m,G,-w,w,.72,.755,-.39,.39,.01,wood);for(const a of [-w+.06,w-.1])for(const d of [-.33,.29])box(m,G,a,a+.045,0,.72,d,d+.045,wood,tone(.85),110,'UT');box(m,G,-w+.08,w-.08,.64,.72,-.31,-.29,wood,tone(.8),110,'UT');box(m,G,-w+.08,w-.08,.64,.72,.29,.31,wood,tone(.8),110,'UT')
   for(const s of [-1,1])for(const a of l>.9?[-w*.5,w*.5]:[0])if(what&&r()<.62){plate(m,G,a,.755,s*.22,what,r);if(r()<.7)tube(m,G,a+.17,.755,.86,s*.16,.028,'glass_frosted',what==='cevapi'?[190,188,180]:[130,70,30],180,.034,9);box(m,G,a-.16,a-.15,.756,.76,s*.3-.08,s*.3+.08,'metal_chrome',ONE,180,'U')}
   for(const a of [-.05,.03])tube(m,G,a,.755,.83,0,.016,'glass_frosted',a<0?[200,198,190]:[90,76,60],180,.013,8);soft(m,G,-.02,.09,.755,.84,.05,.09,.006,'metal_chrome');box(m,G,-.01,.08,.8,.86,.055,.085,'plastic_white',[146,144,138],180,'U')
  },
  dinerchair(m,F,r,wood='wood_oak',seat=null){for(const a of [-.18,.155]){box(m,F,a,a+.028,0,.44,-.4,-.372,wood,tone(.9),110,'UT');box(m,F,a,a+.028,0,.9,-.035,-.007,wood,tone(.9),120,'U')}soft(m,F,-.2,.2,.43,.465,-.42,-.01,.01,seat||wood,seat?[104,44,38]:ONE);for(const y of [.58,.7,.82])soft(m,F,-.17,.17,y,y+.05,-.032,-.014,.006,wood)},
  // A bench along the wall with a woven back, as in the old eating houses.
  wallbench(m,F,r,l=1.6,red=[118,40,34]){const w=l/2;box(m,F,-w,w,0,.4,-.44,-.02,'wood_oak_dark',ONE,110,'UBT');soft(m,F,-w,w,.4,.47,-.48,-.02,.025,'fabric_linen',red);soft(m,F,-w,w,.52,.9,-.1,-.02,.025,'fabric_linen',red);for(let k=0;k*.16<l-.1;k++){const a=-w+.09+k*.16;box(m,F,a-.02,a+.02,.67,.75,-.105,-.1,'fabric_linen',k%2?[150,124,64]:[60,66,84],150,'UBRLT')}box(m,F,-w,w,.9,.94,-.12,-.02,'wood_oak_dark',ONE,150)},
  // Copper trays and coffee pots on the wall.
  copperwall(m,F,r){for(const [a,y,s] of [[-.42,1.72,.23],[.12,1.86,.17],[.5,1.62,.14]]){const G=outOf(F,a,y,0);tube(m,G,0,.004,.02,0,s,'metal_brass',[128,92,70],160,s*.94,22);tube(m,G,0,.02,.024,0,s*.7,'metal_brass',[150,112,84],180,s*.66,22);tube(m,G,0,.024,.028,0,s*.2,'metal_brass',[110,76,56],180,s*.16,12)}
   box(m,F,-.6,.6,1.3,1.325,-.16,-.01,'wood_oak_dark');for(let k=0;k<4;k++){const a=-.45+k*.3;tube(m,F,a,1.325,1.4,-.08,.045,'metal_brass',[128,92,70],160,.028,10);tube(m,F,a,1.4,1.44,-.08,.028,'metal_brass',[128,92,70],160,.034,10);box(m,F,a+.03,a+.13,1.4,1.41,-.085,-.075,'metal_brass',[128,92,70],160)}},
  // Picture of a dish or a place on the wall: frame and broad colours.
  view(m,F,r,w=.9,h=.6,y=1.35){const a=w/2;soft(m,F,-a,a,y,y+h,-.03,-.004,.008,'wood_walnut');const c=pick([[[120,140,150],[88,104,70],[140,120,90]],[[150,120,70],[110,60,40],[80,96,60]],[[130,136,140],[104,96,90],[70,90,110]]],r);box(m,F,-a+.05,a-.05,y+.05,y+h*.42,-.033,-.03,'plastic_white',c[1],150,'BURLT');box(m,F,-a+.05,a-.05,y+h*.42,y+h-.05,-.033,-.03,'plastic_white',c[0],150,'BURLT');for(let k=0;k<5;k++){const u=-a+.12+k*(w-.24)/5,t=h*(.12+.2*r());box(m,F,u,u+(w-.24)/6,y+h*.4,y+h*.42+t,-.036,-.033,'plastic_white',c[2].map(v=>v*(.8+.3*r())|0),150,'BU')}},
  // High board along the window with stools.
  windowbar(m,F,r,l=1.6,what='burger'){const w=l/2;soft(m,F,-w,w,1.02,1.06,-.42,-.02,.01,'wood_oak');for(const a of [-w+.1,w-.14])box(m,F,a,a+.04,0,1.02,-.24,-.2,'paint_metal_black',ONE,110,'UT');for(let k=0,n=max(1,round(l/.7));k<n;k++){const a=-w+(k+.5)*l/n;if(r()<.5)plate(m,F,a,1.06,-.22,what,r);else tube(m,F,a,1.06,1.2,-.2,.032,'plastic_white',pick([[150,40,34],[140,136,126]],r),170,.04,10);tube(m,F,a,.7,.75,-.62,.16,'fabric_linen',[104,44,38],140,.16,14);tube(m,F,a,.02,.7,-.62,.02,'metal_chrome',ONE,130,.02,7);tube(m,F,a,0,.02,-.62,.18,'metal_chrome',ONE,120,.16,14)}},
  // ---- bakery ----
  oven(m,F,r){
   box(m,F,-.84,.84,.1,1.96,-.86,-.02,'metal_stainless',ONE,130,'UB');for(const a of [-.76,.7])box(m,F,a,a+.06,0,.1,-.8,-.1,'metal_iron',ONE,90,'UT');for(let k=0;k<3;k++){const y=.5+k*.42;box(m,F,-.74,.5,y,y+.32,-.875,-.86,'metal_iron',tone(.9),130,'UB');box(m,F,-.62,.38,y+.06,y+.24,-.878,-.875,'light_amber',ONE,220,'BURLT');for(let q=0;q<5;q++)soft(m,F,-.56+q*.19,-.44+q*.19,y+.07,y+.14,-.884,-.878,.003,'fabric_linen',CRUST[q%3],200);box(m,F,-.7,.46,y+.29,y+.31,-.92,-.88,'metal_chrome',ONE,160);box(m,F,.56,.8,y,y+.32,-.868,-.86,'plastic_black',ONE,130,'UB');for(const q of [.08,.2])tube(m,outOf(F,.68,y+q,-.868),0,0,.02,0,.03,'metal_aluminium',ONE,170,.026,10)}
   box(m,F,-.9,.9,1.96,2.1,-.98,-.02,'metal_stainless',tone(.95),140);tube(m,F,.5,2.1,2.7,-.4,.09,'metal_stainless',tone(.9),120,.09,12)
  },
  // Glass counter with trays of pastry, two levels. what: pekara, slasticarna.
  pastrycase(m,F,r,what='pekara',W=2.2){
   const w=W/2,cake=what!=='pekara';body(m,F,w,.42,.8,cake?'plastic_white':'wood_oak',cake?[146,118,116]:ONE,'metal_stainless');cased(m,F,w,.46,.8,-.1,.68);box(m,F,-w+.02,w-.02,.86,.87,-.56,-.12,'metal_stainless',ONE,170);soft(m,F,-w,w,1.26,1.29,-.7,-.02,.008,'stone_granite_grey')
   for(const [y,d0,d1] of [[.485,-.72,-.14],[.875,-.52,-.14]]){const n=max(2,round((W-.1)/.36));for(let k=0;k<n;k++){const a=-w+.05+(k+.5)*(W-.1)/n,e=(W-.1)/n/2-.015,d=(d0+d1)/2;box(m,F,a-e,a+e,y,y+.018,d0,d1,cake?'plastic_white':'metal_aluminium',cake?[150,148,142]:tone(.9),180,'U')
     const kind=floor(r()*4)
     if(cake){const t=pick([[88,46,28],[156,140,110],[150,74,78],[150,120,60],[120,140,90]],r);if(kind<2){tube(m,F,a,y+.018,y+.1,d,min(.13,e),'fabric_linen',t,190,min(.13,e),16);tube(m,F,a,y+.1,y+.112,d,min(.12,e-.01),'plastic_white',[158,152,140],200,min(.11,e-.02),16);for(let q=0;q<6;q++)tube(m,F,a+cos(q)*.085,y+.112,y+.13,d+sin(q)*.085,.014,'plastic_white',[150,40,40],200,.004,6)}else for(let i=0;i<3;i++)for(let j=0;j<3;j++)soft(m,F,a-e+.02+i*e*.62,a-e+.02+i*e*.62+e*.5,y+.018,y+.075,d-.17+j*.12,d-.08+j*.12,.008,'fabric_linen',t.map(v=>v*(.92+.05*j)|0),190)}
     else if(kind===0){for(let q=0;q<4;q++)tube(m,F,a,y+.018+q*.008,y+.05,d,.15-q*.036,'fabric_linen',CRUST[q%2],190,.142-q*.036,18)} // burek
     else if(kind===1)for(let i=0;i<4;i++)for(let j=0;j<2;j++)tube(m,along(F,a-e+.02+j*e,y+.045,d-.17+i*.1),0,0,e*.85,0,.024,'fabric_linen',pick(CRUST,r),190,.012,8)
     else if(kind===2)for(let i=0;i<3;i++)for(let j=0;j<3;j++)tube(m,F,a-e*.62+i*e*.62,y+.018,y+.06,d-.14+j*.13,.045,'fabric_linen',pick(CRUST,r),190,.026,10)
     else for(let i=0;i<4;i++)soft(m,F,a-e+.03,a+e-.03,y+.018,y+.06,d-.18+i*.095,d-.105+i*.095,.02,'fabric_linen',pick(CRUST,r),190)
     box(m,F,a-.04,a+.04,y+.02,y+.065,d0-.004,d0,'plastic_white',[150,146,130],190,'UB')}}
   soft(m,F,w-.42,w-.12,1.29,1.35,-.5,-.2,.01,'plastic_black');soft(m,F,w-.4,w-.14,1.38,1.56,-.34,-.32,.008,'plastic_black');soft(m,F,w-.29,w-.25,1.33,1.4,-.34,-.32,.004,'plastic_black');soft(m,F,-.2,.12,1.29,1.35,-.52,-.2,.01,'metal_stainless');box(m,F,-.18,.1,1.352,1.356,-.5,-.22,'metal_chrome',ONE,180,'U')
  },
  // Trolley with trays and sacks of flour beside it.
  trolley(m,O,r){const F=sub(O,-.3,0,0);for(const a of [-.3,.28])for(const d of [-.6,-.06])box(m,F,a,a+.02,.08,1.7,d,d+.02,'metal_stainless',ONE,120,'UT');for(let k=0;k<7;k++){const y=.22+k*.21;box(m,F,-.29,.29,y,y+.014,-.6,-.05,'metal_aluminium',tone(.9),140,'U');if(r()<.8)for(let i=0;i<3;i++)soft(m,F,-.25+i*.18,-.1+i*.18,y+.014,y+.07,-.55,-.1,.02,'fabric_linen',pick(CRUST,r),150)}for(let k=0;k<2;k++)soft(m,F,.42,.9,.02+k*.17,.19+k*.17,-.5,-.12,.05,'fabric_linen',[150,142,122],120)},
  // ---- pharmacy and herbs ----
  drawers(m,F,r,title='APOTEKA'){
   const w=1.18,wt=[146,148,146];box(m,F,-w,w,0,.98,-.34,-.01,'plastic_white',wt,140,'UB');box(m,F,-w,w,.98,2.04,-.04,-.01,'plastic_white',wt,140,'UTB');for(const a of [-w,-.01,w-.02])box(m,F,a,a+.02,.98,2.04,-.34,-.04,'plastic_white',wt,140,'UTB');for(let i=0;i<8;i++)for(let j=0;j<5;j++){const a=-w+.02+i*(2*w-.04)/8,b=a+(2*w-.04)/8-.014,y=.1+j*.17;box(m,F,a,b,y,y+.155,-.356,-.34,'plastic_white',[150,151,149],150,'UB');box(m,F,(a+b)/2-.045,(a+b)/2+.045,y+.1,y+.11,-.366,-.356,'metal_chrome',ONE,160,'UB');box(m,F,(a+b)/2-.04,(a+b)/2+.04,y+.05,y+.08,-.3575,-.356,'plastic_white',[110,136,124],160,'UBRLT')}
   for(const y of [1.0,1.27,1.54,1.8]){box(m,F,-w,w,y,y+.016,-.34,-.05,'plastic_white',ONE,160,'B');packets(m,F,r,-w+.03,w-.03,y+.016,-.12,.2,.2,[[148,150,148],[148,150,148],[96,130,120],[90,120,144],[148,120,90],[136,70,66],[120,140,90]])}
   box(m,F,-w-.02,w+.02,2.02,2.26,-.37,-.01,'plastic_white',[40,116,70],160);text(m,F,title,.12,2.08,-.374,.12,'plastic_white',[152,152,148],210,.2);for(const [x,y,u,v] of [[-w+.22,2.14,.075,.026],[-w+.22,2.14,.026,.075]])box(m,F,x-u,x+u,y-v,y+v,-.385,-.37,'light_green',ONE,230,'B')
   box(m,F,-w,w,2.0,2.018,-.36,-.3,'light_cool',ONE,250,'T')
  },
  drugcounter(m,F,r,W=2.4){const w=W/2;body(m,F,w,.94,.72,'plastic_white',[148,150,148],'plastic_white',[150,150,148]);box(m,F,-w,w,.5,.56,-.726,-.72,'plastic_white',[48,104,72],150,'UBRL');for(const a of [-w*.5,w*.5]){soft(m,F,a-.22,a+.22,1.1,1.4,-.3,-.275,.008,'plastic_black');box(m,F,a-.2,a+.2,1.12,1.38,-.274,-.272,'light_cool',ONE,190,'F');soft(m,F,a-.05,a+.05,.98,1.12,-.29,-.27,.004,'plastic_black');soft(m,F,a+.3,a+.38,.98,1.03,-.6,-.46,.008,'plastic_black')}
   for(let k=0;k<3;k++){const a=-.2+k*.2;soft(m,F,a-.07,a+.07,.98,1.16,-.64,-.56,.006,'plastic_white',[[110,140,120],[150,150,146],[150,120,80]][k]);for(let q=0;q<3;q++)box(m,F,a-.06+q*.042,a-.025+q*.042,1.1,1.2,-.62,-.58,'plastic_white',pick(BOXES,r),170,'U')}box(m,F,-w+.05,w-.05,.98,1.5,-.445,-.44,'metal_stainless',ONE,150,'BUFRL');upright(m,F,-.36,.36,1.02,1.6,-.42)},
  // Jars and bags of dried herbs on wood.
  herbs(m,F,r,title='BILJNI ČAJEVI'){const w=1.18;box(m,F,-w,w,0,2.2,-.04,-.01,'wood_oak',tone(.9),130,'UB');for(const a of [-w,-.01,w-.02])box(m,F,a,a+.02,0,2.2,-.36,-.04,'wood_oak');for(let y=.12,k=0;y<2;y+=.34,k++){box(m,F,-w,w,y,y+.022,-.35,-.04,'wood_oak',ONE,150,'B');for(let a=-w+.08;a<w-.06;a+=.135){if(r()<.08||Math.abs(a)<.05)continue;const t=pick([[92,110,60],[130,112,60],[110,76,50],[140,120,96],[120,60,56],[84,100,84]],r);if(k%2){tube(m,F,a,y+.022,y+.17,-.2,.052,'glass_frosted',t,150,.052,9);tube(m,F,a,y+.17,y+.2,-.2,.046,'wood_pine_pale',ONE,150,.046,9);box(m,F,a-.03,a+.03,y+.06,y+.11,-.256,-.252,'plastic_white',[150,144,124],160,'UBRLT')}else{m.lite?box(m,F,a-.05,a+.05,y+.022,y+.2,-.26,-.14,'fabric_linen',t.map(v=>min(160,v*1.2)|0),130,'UB'):soft(m,F,a-.05,a+.05,y+.022,y+.2,-.26,-.14,.015,'fabric_linen',t.map(v=>min(160,v*1.2)|0));box(m,F,a-.035,a+.035,y+.07,y+.14,-.264,-.26,'plastic_white',[150,146,130],160,'UBRLT')}}}soft(m,F,-w-.02,w+.02,2.2,2.42,-.38,-.01,.01,'wood_oak_dark');text(m,F,title,0,2.26,-.384,.095,'metal_brass',ONE,200,.18)},
  // ---- shops of the street ----
  shoewall(m,F,r){const w=1.08;box(m,F,-w,w,0,2.2,-.03,-.01,'plastic_white',[136,130,120],130,'UB');for(let k=0;k<6;k++){const y=.28+k*.31;box(m,F,-w,w,y,y+.02,-.3,-.03,'plastic_white',ONE,150,'B');box(m,F,-w,w,y-.012,y,-.26,-.24,'light_warm',ONE,240,'BT');for(let a=-w+.16;a<w-.1;a+=.31){if(r()<.1)continue;const t=pick([[36,34,36],[100,62,40],[140,136,128],[60,70,100],[130,44,42],[120,104,80]],r);if(m.lite){box(m,F,a-.095,a+.095,y+.02,y+.045,-.29,-.05,k%2?'rubber_black':'plastic_white',ONE,130,'UBTRL');for(const s of [-.05,.05]){box(m,F,a+s-.036,a+s+.036,y+.04,y+.085,-.275,-.05,'fabric_linen',t,130,'UBRL');if(k>3)box(m,F,a+s-.036,a+s+.036,y+.085,y+.24,-.15,-.06,'fabric_linen',t,130,s<0?'UBL':'UBR')}continue}for(const s of [-.055,.055]){soft(m,F,a+s-.04,a+s+.04,y+.02,y+.05,-.29,-.05,.012,k%2?'rubber_black':'plastic_white',ONE);soft(m,F,a+s-.036,a+s+.036,y+.045,y+.085,-.275,-.14,.018,'fabric_linen',t);soft(m,F,a+s-.036,a+s+.036,y+.045,y+(k>3?.24:.125),-.15,-.06,.018,'fabric_linen',t)}}}},
  // Pegs with covers and cables, a lit strip with the name on top.
  phonewall(m,F,r,title='MOBITELI'){const w=.98;box(m,F,-w,w,.1,2.1,-.05,-.01,'plastic_white',[60,64,72],130,'UB');for(let i=0;i<11;i++)for(let j=0;j<8;j++){if(r()<.1)continue;const a=-w+.1+i*.178,y=.32+j*.2,t=pick([[140,138,134],[40,42,46],[60,100,140],[140,60,70],[130,120,70],[70,120,96],[110,80,130]],r);box(m,F,a-.05,a+.05,y,y+.16,-.075,-.055,'plastic_white',t,150,m.lite?'BUTR':'B');box(m,F,a-.03,a+.03,y+.03,y+.12,-.0765,-.075,'plastic_white',t.map(v=>v*.7|0),150,'UBRLT')}box(m,F,-w,w,2.1,2.34,-.12,-.01,'plastic_blue',ONE,150);text(m,F,title,0,2.16,-.124,.12,'plastic_white',[150,150,146],220,.2);box(m,F,-w,w,2.085,2.1,-.12,-.07,'light_cool',ONE,250,'T')},
  phonetable(m,F,r){const G=sub(F,0,0,-.4);soft(m,G,-.75,.75,.86,.91,-.38,.38,.01,'wood_oak');for(const a of [-.6,.54])box(m,G,a,a+.06,0,.86,-.3,.3,'plastic_white',ONE,110,'UT');for(let k=0;k<5;k++)for(const s of [-1,1]){const a=-.6+k*.3,d=s*.19;box(m,G,a-.02,a+.02,.91,.95,d-.02,d+.02,'metal_aluminium',ONE,150,'U');soft(m,G,a-.04,a+.04,.95,.962,d-.08,d+.08,.004,'plastic_black');box(m,G,a-.034,a+.034,.962,.9635,d-.07,d+.07,k%2?'light_cool':'light_warm',ONE,220,'URLFB')}},
  tvwall(m,F,r){const w=1.08;box(m,F,-w,w,0,.5,-.44,-.01,'plastic_white',[60,62,66],130,'UB');for(const [a,y,u,h] of [[-.54,.62,.5,.6],[.54,.62,.5,.6],[-.54,1.36,.5,.6],[.54,1.36,.5,.6]]){soft(m,F,a-u,a+u,y,y+h,-.08,-.03,.01,'plastic_black');const t=pick(['light_cool','light_warm'],r);box(m,F,a-u+.03,a+u-.03,y+.04,y+h-.03,-.083,-.08,t,ONE,190,'BURLT');box(m,F,a-u+.03,a+u-.03,y+.04,y+h*.4,-.085,-.083,'plastic_white',pick([[60,100,60],[60,90,130],[120,70,50]],r),190,'BURLT')}for(let k=0;k<4;k++)soft(m,F,-.95+k*.52,-.6+k*.52,.5,.58+.05*(k%2),-.36,-.1,.01,'plastic_black')},
  // Glass case with rings and chains on dark velvet.
  jewelcase(m,F,r,W=1.6){const w=W/2;box(m,F,-w,w,.08,.74,-.56,-.04,'wood_walnut',ONE,120,'UBT');box(m,F,-w+.03,w-.03,0,.08,-.52,-.08,'plain_dark',ONE,90,'UTB');cased(m,F,w,.74,.34,-.04,.52);box(m,F,-w+.02,w-.02,.762,.8,-.5,-.08,'velvet_blue',[90,84,128],150,'U');for(let i=0,n=round(W/.12);i<n;i++)for(let j=0;j<4;j++)if(r()<.8)goldBar(m,F,-w+.1+i*(W-.2)/(n-1),.8,-.44+j*.1,r);for(let k=0;k<3;k++){const a=-w*.6+k*w*.6;soft(m,F,a-.05,a+.05,.8,.94,-.18,-.1,.03,'velvet_blue',[90,84,128]);for(let q=0;q<5;q++)box(m,F,a-.03+q*.014,a-.022+q*.014,.9-.012*(2-Math.abs(2-q)),.91-.012*(2-Math.abs(2-q)),-.186,-.18,'metal_brass',ONE,220,'UBRLT')}},
  goldwall(m,F,r){box(m,F,-.8,.8,.95,2.1,-.05,-.01,'wood_walnut');box(m,F,-.76,.76,1.0,2.05,-.055,-.05,'velvet_blue',[90,84,128],140,'BURLT');for(let i=0;i<6;i++)for(let j=0;j<4;j++){const a=-.65+i*.26,y=1.86-j*.24;for(let q=0;q<6;q++){const u=(q-2.5)*.018;box(m,F,a+u-.005,a+u+.005,y-.06+.014*(q-2.5)**2,y-.045+.014*(q-2.5)**2,-.062,-.055,'metal_brass',ONE,220,'UBRL')}}box(m,F,-.78,.78,2.07,2.09,-.1,-.05,'light_warm',ONE,250,'T')},
  opticwall(m,F,r){const w=1.08;box(m,F,-w,w,.0,2.2,-.03,-.01,'plastic_white',[142,142,138],140,'UB');box(m,F,-w,w,0,.7,-.36,-.03,'plastic_white',[120,132,138],130,'UB');for(let k=0;k<6;k++){const y=.84+k*.21;box(m,F,-w+.02,w-.02,y,y+.012,-.14,-.03,'glass_frosted',[180,190,190],180);box(m,F,-w+.02,w-.02,y-.008,y,-.05,-.03,'light_cool',ONE,230,'BT');for(let a=-w+.14;a<w-.08;a+=.2){const t=pick([[60,40,30],[40,40,46],[130,60,50],[70,80,120],[150,120,80]],r);for(const s of [-.032,.032]){box(m,F,a+s-.026,a+s+.026,y+.012,y+.046,-.125,-.12,'plastic_white',t,180,'UB');box(m,F,a+s-.02,a+s+.02,y+.017,y+.041,-.1265,-.125,'mirror',ONE,200,'BURLT')}}}},
  // Screens with lists of odds, rail and slips. Betting shops and lottery.
  betwall(m,F,r,title='KLADIONICA'){const w=1.18;box(m,F,-w,w,.0,2.34,-.04,-.01,'plastic_white',[44,52,78],130,'UB');for(let k=0;k<3;k++){const a=-.78+k*.78;soft(m,F,a-.36,a+.36,1.42,1.96,-.09,-.04,.008,'plastic_black');box(m,F,a-.34,a+.34,1.45,1.93,-.093,-.09,'plastic_white',[30,52,40],190,'BURLT');for(let q=0;q<7;q++){box(m,F,a-.3,a+.02+.1*r(),1.5+q*.058,1.518+q*.058,-.095,-.093,'plastic_white',[150,150,140],220,'BURLT');box(m,F,a+.2,a+.3,1.5+q*.058,1.518+q*.058,-.095,-.093,'plastic_white',[170,150,50],220,'BURLT')}}soft(m,F,-w,w,1.0,1.04,-.36,-.03,.01,'wood_walnut');for(let k=0;k<7;k++)box(m,F,-w+.1+k*.33,-w+.26+k*.33,1.041,1.044,-.28,-.08,'plastic_white',[150,148,138],170,'U');box(m,F,-w,w,2.06,2.32,-.06,-.04,'plastic_white',[168,130,36],160,'UB');text(m,F,title,0,2.12,-.064,.14,'plain_dark',ONE,200,.2);box(m,F,-w,w,2.03,2.05,-.12,-.06,'light_cool',ONE,250,'T')},
  // Toys, cups, frames, vases: shelves of a gift shop, open and mixed.
  gifts(m,F,r){const w=.98;box(m,F,-w,w,0,2.1,-.03,-.01,'plastic_white',[140,134,122],130,'UB');for(const a of [-w,-.01,w-.02])box(m,F,a,a+.02,0,2.1,-.34,-.03,'wood_pine_pale');for(let y=.1;y<2;y+=.38){box(m,F,-w,w,y,y+.022,-.34,-.03,'wood_pine_pale',ONE,150,'B');for(let a=-w+.12;a<w-.08;a+=.17+r()*.07){if(Math.abs(a)<.07)continue;const t=pick([[140,60,60],[60,100,140],[150,140,120],[150,120,50],[90,130,100],[130,90,130],[146,146,142]],r),k=r();if(k<.3)tube(m,F,a,y+.022,y+.2,-.18,.05,'tile_porcelain',t.map(v=>v*1.5|0),150,.028,10);else if(k<.55)soft(m,F,a-.06,a+.06,y+.022,y+.18,-.22,-.19,.006,'wood_oak',t);else if(k<.75){tube(m,F,a,y+.022,y+.14,-.18,.055,'fabric_linen',t,150,.05,10);tube(m,F,a,y+.14,y+.22,-.18,.05,'fabric_linen',t,150,.03,10);for(const s of [-1,1])tube(m,F,a+s*.035,y+.2,y+.235,-.18,.018,'fabric_linen',t,150,.012,7)}else soft(m,F,a-.05,a+.05,y+.022,y+.13,-.26,-.12,.01,'plastic_white',t)}}},
  stationery(m,F,r){const w=1.08;box(m,F,-w,w,0,2.1,-.03,-.01,'plastic_white',ONE,130,'UB');for(const a of [-w,w-.02])box(m,F,a,a+.02,0,2.1,-.34,-.03,'plastic_white');for(let y=.12,k=0;y<1.95;y+=.36,k++){box(m,F,-w,w,y,y+.02,-.34,-.03,'plastic_white',ONE,150,'B');if(k%2===0)for(let a=-w+.04;a<w-.12;){const n=3+floor(r()*4),t=pick([[140,60,50],[60,90,140],[70,120,80],[150,130,60],[140,138,132],[50,54,70]],r);for(let q=0;q<n&&a<w-.06;q++,a+=.045)box(m,F,a,a+.038,y+.02,y+.24+.02*(q%2),-.28,-.06,'plastic_white',t.map(v=>v*(.9+.05*q)|0),150,m.lite?'UBRL':'UB');a+=.03}else packets(m,F,r,-w+.03,w-.03,y+.02,-.04,.24,.24)}},
  // Rolls and folded cloth for homes.
  textiles(m,F,r){box(m,F,-.98,.98,0,2.1,-.03,-.01,'wood_pine_pale',ONE,130,'UB');for(let k=0;k<9;k++)tube(m,F,-.86+k*.215,.06,1.5+.2*r(),-.2,.085,'fabric_linen',pick([[140,60,50],[120,110,90],[70,90,120],[146,140,128],[90,110,80],[120,90,60]],r),140,.085,14);for(const y of [1.78,2.06]){box(m,F,-.98,.98,y,y+.02,-.38,-.03,'wood_pine_pale');for(let a=-.9;a<.8;a+=.36)for(let q=0;q<3;q++)soft(m,F,a,a+.3,y+.02+q*.05,y+.066+q*.05,-.34,-.06,.015,'fabric_linen',pick([[146,140,128],[120,60,60],[80,100,130],[140,120,90]],r))}},
  flowerstand(m,F,r){for(let j=0;j<3;j++){box(m,F,-.88,.88,0,.16+j*.24,-.9+j*.3,-.6+j*.3,'wood_oak_dark',ONE,120,'UB');for(let k=0;k<6;k++){const a=-.74+k*.295,d=-.75+j*.3,y=.16+j*.24;tube(m,F,a,y,y+.24,d,.085,'metal_stainless',tone(.85),140,.11,10);const t=pick([[150,40,50],[156,130,50],[150,146,138],[150,90,120],[120,80,140],[156,100,50]],r);tube(m,F,a,y+.2,y+.42,d,.05,'fabric_linen',[60,90,48],150,.13,8);for(let q=0;q<(m.lite?4:7);q++)tube(m,F,a+cos(q*2.4)*.09*(q?1:0),y+.4+.03*(q%3),y+.46+.03*(q%3),d+sin(q*2.4)*.09*(q?1:0),.034,'fabric_linen',t,170,.018,7)}}},
  bicycles(m,F,r){for(let k=0;k<3;k++){const G=sub(F,-.85+k*.85,0,-.5,1),t=pick([[150,50,44],[60,110,140],[150,130,50],[140,90,120],[80,130,80]],r),s=k===1?.24:.19;for(const x of [-.42,.42]){const W=outOf(sub(F,-.85+k*.85,0,-.5+x,1),0,s+.01,0);for(let q=0;q<14;q++){const a=q/14*2*PI,b=(q+1)/14*2*PI,P=(u,v,w)=>W.P(cos(u)*v,w,sin(u)*v);for(const [w,o] of [[-.018,1],[.018,-1]]){const v=[P(a,s,w),P(b,s,w),P(b,s-.03,w),P(a,s-.03,w)];o>0?m.quad(...v,'rubber_black',ONE,130):m.quad(v[3],v[2],v[1],v[0],'rubber_black',ONE,130)}m.quad(P(a,s,.018),P(b,s,.018),P(b,s,-.018),P(a,s,-.018),'rubber_black',ONE,130)}}
    const G2=sub(F,-.85+k*.85,0,-.5);box(m,G2,-.018,.018,s,s+.03,-.42,.0,'paint_metal_white',t,150);box(m,G2,-.018,.018,s+.02,s+.42,-.02,.012,'paint_metal_white',t,150);box(m,G2,-.018,.018,s+.3,s+.33,-.36,.0,'paint_metal_white',t,150);box(m,G2,-.016,.016,s,s+.48,-.4,-.37,'paint_metal_white',t,150);box(m,G2,-.2,.2,s+.48,s+.505,-.4,-.375,'metal_chrome',ONE,150);soft(m,G2,-.06,.06,s+.42,s+.47,-.08,.1,.02,'plastic_black')}},
  shopdesk(m,F,r,tint=[120,126,132],W=1.5){const w=W/2;body(m,F,w,.94,.6,'plastic_white',tint,'wood_oak');soft(m,F,w-.5,w-.2,.98,1.05,-.42,-.14,.01,'plastic_black');soft(m,F,w-.5,w-.2,1.08,1.3,-.24,-.22,.008,'plastic_black');box(m,F,w-.37,w-.33,1.04,1.12,-.24,-.22,'plastic_black',ONE,130,'UT');for(let k=0;k<3;k++)box(m,F,-w+.12+k*.2,-w+.27+k*.2,.981,.99+.01*k,-.5,-.3,'plastic_white',[150,146,130],160,'U');soft(m,F,-w+.1,-w+.24,.98,1.2,-.2,-.1,.01,'plastic_white',[150,110,60])},
  // Work place of an office as seen from the street: desk, screen, chair, two seats for visitors.
  officedesk(m,F,r){soft(m,F,-.8,.8,.72,.75,-.86,-.16,.01,'wood_oak');for(const a of [-.78,.74])box(m,F,a,a+.04,0,.72,-.84,-.18,'plastic_grey',ONE,110,'UT');box(m,F,-.74,.74,.3,.72,-.82,-.8,'wood_oak',tone(.9),120,'UT');soft(m,F,-.28,.28,.88,1.2,-.42,-.395,.008,'plastic_black');soft(m,F,-.06,.06,.75,.9,-.41,-.39,.004,'plastic_black');soft(m,F,.42,.68,.75,.86,-.6,-.32,.008,'plastic_white',[140,138,130]);for(let k=0;k<3;k++)box(m,F,-.66,-.44,.75+k*.012,.76+k*.012,-.7,-.38,'plastic_white',[150,148,142],160,'U');soft(m,F,-.24,.24,.44,.5,-.12,.36,.03,'velvet_black');soft(m,F,-.23,.23,.56,1.1,.3,.36,.03,'velvet_black');tube(m,F,0,.04,.44,.12,.03,'metal_chrome',ONE,110,.03,7);for(const a of [-.42,.42]){const G=sub(F,a,0,-1.62,2);soft(m,G,-.22,.22,.42,.47,-.44,-.02,.02,'fabric_grey');soft(m,G,-.22,.22,.6,.88,-.06,-.02,.02,'fabric_grey');for(const u of [-.2,.18])for(const d of [-.42,-.04])box(m,G,u,u+.02,0,.43,d,d+.02,'metal_chrome',ONE,110,'UT')}},
  // Basin with a seat that leans back, and a dryer beside the mirrors.
  hairwash(m,F){soft(m,F,-.27,.27,.78,.98,-.46,-.02,.06,'tile_porcelain',[210,208,204]);box(m,F,-.2,.2,.981,.983,-.4,-.1,'plastic_grey',[90,92,94],140,'BURLF');tube(m,F,0,0,.8,-.2,.09,'plastic_white',ONE,120,.09,10);tube(m,F,.12,.98,1.12,-.08,.014,'metal_chrome',ONE,150,.014,7);soft(m,F,-.26,.26,.4,.5,-1.2,-.56,.04,'velvet_black');soft(m,F,-.26,.26,.5,.88,-.62,-.5,.04,'velvet_black');box(m,F,-.2,.2,0,.4,-1.1,-.62,'plastic_black',ONE,100,'UT')},
  hooddryer(m,F){tube(m,F,0,0,.05,-.2,.24,'plastic_black',ONE,110,.18,12);tube(m,F,0,.05,1.62,-.2,.022,'metal_chrome',ONE,130,.022,7);tube(m,F,0,1.24,1.44,-.44,.19,'plastic_black',ONE,150,.19,14);tube(m,F,0,1.44,1.56,-.44,.19,'plastic_grey',ONE,150,.09,14);box(m,F,-.03,.03,1.5,1.55,-.4,-.18,'plastic_black',ONE,140);box(m,F,-.05,.05,1.3,1.38,-.64,-.62,'plastic_red',ONE,160,'B')},
  // Tall display of a boutique: a rail at the window side with two bags.
  bagshelf(m,F,r){for(const y of [.6,1.05,1.5])box(m,F,-.6,.6,y,y+.025,-.3,-.02,'wood_oak',ONE,150);for(const y of [.625,1.075,1.525])for(let k=0;k<3;k++)if(r()<.88){const a=-.4+k*.4,t=pick([[110,64,42],[40,38,42],[140,50,50],[140,130,112],[80,90,110]],r);soft(m,F,a-.13,a+.13,y,y+.19,-.23,-.1,.02,'fabric_linen',t);for(const s of [-.07,.07])box(m,F,a+s-.006,a+s+.006,y+.19,y+.29,-.17,-.158,'plastic_black',ONE,150);box(m,F,a-.076,a+.076,y+.28,y+.292,-.17,-.158,'plastic_black',ONE,150)}},
  // Wrapped boxes on a table.
  gifttable(m,F,r){const G=sub(F,0,0,-.4);soft(m,G,-.7,.7,.7,.74,-.38,.38,.01,'wood_pine_pale');for(const a of [-.64,.6])for(const d of [-.32,.28])box(m,G,a,a+.04,0,.7,d,d+.04,'wood_pine_pale',tone(.9),110,'T');for(let i=0;i<4;i++)for(const d of [-.18,.18]){const a=-.51+i*.34,u=.07+r()*.06,h=.08+r()*.14,t=pick([[140,50,56],[60,96,130],[150,130,60],[90,120,80],[146,142,130],[120,80,120]],r);box(m,G,a-u,a+u,.74,.74+h,d-u,d+u,'plastic_white',t,150,'U');box(m,G,a-.012,a+.012,.74,.746+h,d-u-.003,d+u+.003,'plastic_white',[150,146,130],160,'URL');box(m,G,a-u-.003,a+u+.003,.74,.746+h,d-.012,d+.012,'plastic_white',[150,146,130],160,'UBF')}},
  copier(m,F){soft(m,F,-.3,.3,.04,.86,-.62,-.04,.02,'plastic_white',[128,128,126]);for(const y of [.16,.36])box(m,F,-.27,.27,y,y+.16,-.63,-.62,'plastic_grey',ONE,130,'B');soft(m,F,-.31,.31,.86,1.02,-.63,-.03,.02,'plastic_grey');soft(m,F,-.12,.28,1.02,1.06,-.56,-.06,.01,'plastic_white');box(m,F,-.28,-.15,1.03,1.05,-.6,-.4,'light_cool',ONE,200,'U');box(m,F,.3,.52,.66,.68,-.5,-.14,'plastic_white',ONE,150)},
  // An empty place to let: ladder, bucket, boards against the wall.
  vacant(m,F,r){for(const s of [-1,1])box(m,F,s*.24-.02,s*.24+.02,0,2.0,-.5,-.46,'metal_aluminium',ONE,120);for(let k=0;k<6;k++)box(m,F,-.22,.22,.28+k*.3,.31+k*.3,-.5,-.45,'metal_aluminium',ONE,120);tube(m,F,.6,0,.3,-.4,.13,'plastic_white',ONE,120,.15,12);for(let k=0;k<3;k++)soft(m,F,-1.1+k*.06,-.55+k*.06,0,1.6,-.1-k*.04,-.07-k*.04,.006,'wood_pine_pale')}
 }
}
export const DISHES={cevapi:[['ĆEVAPI 5','5'],['ĆEVAPI 10','9'],['PLJESKAVICA','9'],['SUDŽUKICA','9'],['ŠIŠ ĆEVAP','10'],['JOGURT','2']],snack:[['BURGER','6'],['CHEESE','7'],['TORTILJA','7'],['POMFRIT','3'],['HOT DOG','4'],['SOK','2.5']],
 doner:[['DÖNER','7'],['DÜRÜM','8'],['TORTILJA','7'],['POMFRIT','3'],['AYRAN','2'],['SOK','2.5']],pizza:[['MARGARITA','9'],['CAPRICCIOSA','11'],['FUNGHI','10'],['KULEN','12'],['CALZONE','11'],['SOK','2.5']],pekara:[['BUREK','4'],['SIRNICA','4'],['KIFLA','1'],['HLJEB','2'],['SOMUN','1'],['JOGURT','1.5']],slatko:[['BAKLAVA','4'],['TUFAHIJA','4'],['TRILEĆE','4'],['KREMPITA','4'],['SLADOLED','2'],['BOZA','2']],cafe:[['BOSANSKA','2'],['ESPRESSO','2'],['CAPPUCCINO','2.5'],['ČAJ','2'],['LIMUNADA','4'],['CEDEVITA','3']]}
