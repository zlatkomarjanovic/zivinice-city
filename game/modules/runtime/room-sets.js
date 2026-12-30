// Furniture and rooms of the buildings that are not homes: school, health centre, shop, café,
// bank, office, workshop, sports hall, mosque, church and the filling station. rooms.js mixes
// them into its lists, collapse.js opens them, room-enter.js sets them up to walk through.
//   pieces()  every piece stands with its back at d=0, reaches towards -d, centred on a=0
//   lists         what stands along the walls of a room when a wall has broken open
//   plans         which rooms lie behind the front of a kind: ground floor, upper floors
//   looks         floor and walls
//   SIZE          [half width, depth] of a piece for whoever walks around it
import {ONE,tone,sub,box,soft,tube,pick,text,widthOf} from './room-base.js'
import {packets} from './room-shops.js'
const {min,max,floor,round,sin,cos,PI}=Math
const RED=[150,40,38],GREEN=[52,96,70],INK=[70,72,76],WARM=[136,126,104]
export const SIZE={pupil:[.62,1.15],teacher:[.75,1.5],board:[2,.12],map:[.7,.1],hooks:[1,.3],glasscase:[.5,.42],couch:[.98,.72],scales:[.3,.55],waiting:[1.1,.6],reception:[1.45,.85],sink:[.35,.5],poster:[.35,.03],bar:[1.75,.75],backbar:[1.7,.42],cafetable:[.42,.42],stool:[.2,.4],till:[1.25,.8],smokes:[1.1,.36],fridge:[.66,.72],freezer:[.95,.75],rack:[.98,.86],coffeebar:[.85,.65],teller:[1.5,.85],cabinet:[.45,.5],meeting:[1.2,1.9],lift:[1.7,4],tools:[1.1,.12],workbench:[1,.7],tyres:[.7,.7],wallbars:[1,.16],hoop:[.9,1.1],gymbench:[1.2,.34],mats:[1,.7],pews:[1.5,1],shelfwall:[1.2,.4],stove:[.32,.6],curtain:[.9,.2],radiator:[.55,.13],plant:[.24,.48],coats:[.6,.3],bin:[.18,.36],bread:[1.1,.6],mirrorseat:[.45,1.55],door:[.5,.08],machine:[.45,.75]}
// A frame whose y runs out of the wall, for round things that hang on it (y of F is up).
const axesOf=(F,a,y,d)=>({P:(u,v,w)=>F.P(a+u,y+w,d-v),N:(u,v,w)=>F.N(u,w,-v)})
// Daylight behind a window: sky, paler towards the ground. Blinds or a net curtain hang before it.
function view(m,F,r,w,y0,y1){
 const h=y1-y0,q=(u,v,t)=>box(m,F,-w,w,u,v,-.031,-.03,'plastic_white',t,255,'BUTRL')
 for(let k=0;k<5;k++)q(y0+h*k/5,y0+h*(k+1)/5,[186-k*4,192-k*2,196+k*2])
}
// Colours of packets as they stand in a shop: much white, cream and brown, some red, blue and green.
const PACKS=[[140,138,130],[136,126,102],[132,112,72],[126,44,38],[120,30,34],[46,72,116],[70,104,134],[52,88,58],[96,112,70],[140,104,44],[92,62,42],[60,58,60],[138,120,60],[122,84,58]]
const FRUIT=[[[128,34,30],.042],[[112,132,52],.042],[[140,92,28],.045],[[142,128,48],.04],[[130,54,32],.036],[[58,92,46],.05],[[92,40,66],.03],[[132,108,76],.045],[[140,66,40],.044],[[70,104,52],.038]]
const WEAR=[[36,38,46],[128,120,104],[118,44,44],[70,92,112],[140,138,132],[92,96,74],[132,104,72],[58,70,60],[142,122,118],[84,58,48]]
// A garment on a hanger, seen from both sides; the rail runs along a.
function garment(m,F,a,y,l,w,t,mid){
 if(m.lite){const e=t.map(q=>q*.86|0),s=(x,k)=>{const c=[F.P(x,y-.02,-.06),F.P(x,y-l,-w/2+.03),F.P(x,y-l,w/2-.03),F.P(x,y-.02,.06)];m.quad(...(k?c:c.reverse()),mid,t,130)};s(a-.022,1);s(a+.022,0)
  m.quad(F.P(a+.022,y-l,-w/2+.03),F.P(a-.022,y-l,-w/2+.03),F.P(a-.022,y-.02,-.06),F.P(a+.022,y-.02,-.06),mid,e,120);return}
 const p=[[-.05,y],[.05,y],[w/2,y-.08],[w/2-.03,y-l],[-w/2+.03,y-l],[-w/2,y-.08]],h=.02
 for(let k=1;k<5;k++){m.face(F.P(a+h,p[0][1],p[0][0]),F.P(a+h,p[k][1],p[k][0]),F.P(a+h,p[k+1][1],p[k+1][0]),mid,t,130);m.face(F.P(a-h,p[0][1],p[0][0]),F.P(a-h,p[k+1][1],p[k+1][0]),F.P(a-h,p[k][1],p[k][0]),mid,t,130)}
 for(let k=0;k<6;k++){const [d,v]=p[k],[e,u]=p[(k+1)%6];m.quad(F.P(a-h,v,d),F.P(a-h,u,e),F.P(a+h,u,e),F.P(a+h,v,d),mid,t.map(q=>q*.9|0),120)}
 box(m,F,a-.003,a+.003,y,y+.07,-.003,.003,'metal_chrome')
}
const cloth=r=>pick(['fabric_linen','fabric_grey','fabric_curtain'],r)
// One slope of crates with fruit, 2 m wide, from the floor to the height of the chest.
function crates(m,F,r,deep,tiers){
 soft(m,F,-.98,.98,0,.3,-deep,-.02,.01,'wood_oak_dark')
 for(let j=0;j<tiers;j++){
  const d0=-deep+j*(deep-.04)/tiers,d1=d0+(deep-.04)/tiers,y=.34+j*.26;box(m,F,-.98,.98,.3,y,d0,d1,'wood_oak_dark')
  for(let k=0;k<4;k++){
   const a=-.97+k*.49,[t,s]=pick(FRUIT,r);for(const q of [[a,a+.47,d0,d0+.014],[a,a+.47,d1-.014,d1]])box(m,F,q[0],q[1],y,y+.11,q[2],q[3],'wood_pine_pale');for(const q of [a,a+.456])box(m,F,q,q+.014,y,y+.11,d0,d1,'wood_pine_pale');box(m,F,a,a+.47,y,y+.05,d0,d1,'wood_pine_pale',ONE,120,'UBFLR')
   const n=max(3,floor(.42/(s*2.05))),o=max(2,floor((d1-d0-.05)/(s*2)));for(let u=0;u<n;u++)for(let v=0;v<o;v++){const x=a+.03+s+u*(.41-2*s)/(n-1||1),z=d0+.025+s+v*(d1-d0-.05-2*s)/(o-1||1),c=t.map(q=>min(150,q*(.86+.26*r())|0)),h=y+.05+r()*.02;if(!m.lite)tube(m,F,x,h,h+s*.9,z,s*.8,'plastic_white',c,150,s,6);else if((u+v)%2&&n*o>8)continue;tube(m,F,x,h+(m.lite?.4:.9)*s,h+s*1.75,z,s,'plastic_white',c,170,s*.45,6)}
   box(m,F,a+.16,a+.31,y+.1,y+.2,d0-.006,d0-.002,'plastic_white',[140,138,120],170);box(m,F,a+.18,a+.29,y+.13,y+.145,d0-.008,d0-.006,'plain_dark',ONE,150,'B')
  }
 }
}
// A bottle for a room behind glass: the front of its body, its neck and a label.
function flask(m,F,a,y,d,s,h,neck,t){
 const q=(a0,a1,y0,y1,d,mid,t)=>m.quad(F.P(a1,y0,d),F.P(a0,y0,d),F.P(a0,y1,d),F.P(a1,y1,d),mid,t,170)
 box(m,F,a-s,a+s,y,y+h,d-s,d+s,'plastic_white',t,170,'UBT');q(a-s*.35,a+s*.35,y+h,y+h+neck,d-s*.3,'plastic_white',t);q(a-s*.8,a+s*.8,y+h*.3,y+h*.65,d-s-.002,'plastic_white',[134,126,104])
}
// Things on a shelf from a0 to a1: rows of the same box, tin or bottle, as in a real shop.
function goods(m,F,r,a0,a1,y,d,h,deep=.22){
 if(m.lite)return packets(m,F,r,a0,a1,y,d,h,deep)
 for(let a=a0;a<a1-.05;){
  const kind=r(),w=.055+r()*.09,tall=min(h,.1+r()*.17),n=2+floor(r()*4),base=pick(PACKS,r),t=base.map(v=>v*(.88+.2*r())|0)
  for(let q=0;q<n&&a+w<a1;q++,a+=w+.006){
   if(r()<.05)continue
   if(kind<.3){tube(m,F,a+w/2,y,y+tall*.72,d-deep*.55,w*.46,'plastic_white',t,130,w*.46,8);tube(m,F,a+w/2,y+tall*.72,y+tall,d-deep*.55,w*.42,'plastic_white',t,130,w*.16,8)}
   else if(kind<.45)tube(m,F,a+w/2,y,y+tall*.7,d-deep*.55,w*.48,'metal_aluminium',t,130,w*.48,9)
   else{box(m,F,a,a+w,y,y+tall,d-deep,d-.02,'plastic_white',t,130,'UB');box(m,F,a+w*.14,a+w*.86,y+tall*.3,y+tall*.62,d-deep-.002,d-deep,'plastic_white',[138,134,124],130,'UBRLT')}
  }
  a+=.012
 }
}
export function pieces(){
 const chair=(m,F,mid,tint,h=.46,steel='plastic_grey')=>{
  soft(m,F,-.2,.2,h-.03,h,-.42,-.03,.012,mid,tint);soft(m,F,-.2,.2,h+.18,h+.42,-.06,-.03,.012,mid,tint)
  for(const a of [-.17,.17]){tube(m,F,a,0,h-.03,-.38,.011,steel,ONE,130,.011,7);tube(m,F,a,0,h+.4,-.03,.011,steel,ONE,130,.011,7)}
 }
 const cup=(m,F,a,y,d)=>{tube(m,F,a,y,y+.012,d,.07,'tile_porcelain',ONE,150,.075,12);tube(m,F,a,y+.012,y+.07,d,.026,'tile_porcelain',ONE,150,.04,12)}
 return {
  // ---- school ----
  pupil(m,F,r){
   for(const a of [-.56,.56]){box(m,F,a-.015,a+.015,0,.7,-.86,-.83,'paint_metal_green');box(m,F,a-.015,a+.015,0,.7,-.5,-.47,'paint_metal_green');box(m,F,a-.015,a+.015,0,.03,-.9,-.42,'paint_metal_green')}
   soft(m,F,-.62,.62,.7,.73,-.95,-.42,.01,'wood_oak');box(m,F,-.56,.56,.52,.7,-.5,-.488,'wood_oak',tone(.92))
   for(const a of [-.3,.3]){chair(m,sub(F,a,0,.0),'wood_oak',tone(1.02),.43,'paint_metal_green');if(r()<.6)soft(m,F,a-.1,a+.1,.732,.742,-.78,-.55,.003,'plastic_white',pick([[60,90,140],[150,70,60],[134,134,130],[60,120,90]],r))}
  },
  teacher(m,F,r){soft(m,F,-.72,.72,.73,.76,-.8,-.12,.01,'wood_oak');box(m,F,-.68,.68,.2,.73,-.78,-.76,'wood_oak',tone(.94));for(const a of [-.66,.62])box(m,F,a,a+.04,0,.73,-.76,-.16,'wood_oak');soft(m,F,.2,.42,.76,.8,-.55,-.25,.01,'plastic_blue');soft(m,F,-.5,-.2,.76,.775,-.6,-.35,.004,'plastic_white');tube(m,F,.55,.76,.86,-.3,.035,'plastic_red',ONE,130,.035,10);chair(m,sub(F,0,0,.38),'wood_oak',ONE)},
  board(m,F,r){
   soft(m,F,-1.95,1.95,.85,2.12,-.045,0,.012,'wood_oak');box(m,F,-1.88,1.88,.92,2.05,-.05,-.045,'render_white',[40,78,60],110);soft(m,F,-1.9,1.9,.82,.86,-.12,0,.01,'wood_oak')
   text(m,F,'2 + 3 = 5'.replace(/=/g,'-'),1.0,1.62,-.052,.13,'render_white',[132,132,126],130,.1);text(m,F,'Živinice',-.7,1.62,-.052,.15,'render_white',[132,132,126],130,.1);text(m,F,'Domaća zadaća',-.6,1.24,-.052,.09,'render_white',[132,132,126],130,.1)
   for(const a of [-1.2,-.3,.9])box(m,F,a-.03,a+.03,.862,.875,-.1,-.085,'render_white');soft(m,F,1.3,1.46,.862,.9,-.11,-.05,.01,'fabric_grey')
  },
  // The country in broad strokes on a roll of cloth.
  map(m,F){
   box(m,F,-.7,.7,.95,2.05,-.02,-.014,'fabric_linen',[138,136,124]);for(const y of [.94,2.05])tube(m,sub(F,.76,y,-.02,0),0,0,.001,0,.02,'wood_oak');for(const y of [.93,2.05])soft(m,F,-.76,.76,y,y+.035,-.036,-.002,.012,'wood_oak_dark')
   const p=[[-.5,.62],[-.28,.86],[.02,.8],[.3,.86],[.46,.66],[.42,.42],[.3,.3],[.32,.1],[.14,-.02],[-.02,.12],[-.22,.32],[-.42,.44]].map(([a,y])=>[-a*.95,1.05+y])
   const c=[0,1.52];for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];m.face(F.P(...c,-.023),F.P(a[0],a[1],-.023),F.P(b[0],b[1],-.023),'render_white',i%3?[104,122,74]:[122,112,74]);m.face(F.P(...c,-.023),F.P(b[0],b[1],-.023),F.P(a[0],a[1],-.023),'render_white',i%3?[104,122,74]:[122,112,74])}
   text(m,F,'Bosna i Hercegovina',0,1.0,-.024,.05,'plain_dark')
  },
  hooks(m,F,r){
   soft(m,F,-1,1,1.36,1.46,-.03,0,.008,'wood_oak');soft(m,F,-1,1,.42,.46,-.32,-.04,.01,'wood_oak');for(const a of [-.9,0,.9])box(m,F,a-.02,a+.02,0,.42,-.28,-.08,'paint_metal_green')
   for(let k=0;k<8;k++){const a=-.87+k*.25;tube(m,F,a,1.38,1.4,-.06,.01,'metal_aluminium',ONE,130,.01,6);box(m,F,a-.008,a+.008,1.38,1.4,-.07,-.03,'metal_aluminium');if(r()<.55){const t=pick([[60,74,120],[130,52,50],[70,100,72],[60,60,64],[136,110,60],[120,80,120]],r);const e=.7+r()*.12;tube(m,F,a,e,1.24,-.12,.115,'fabric_linen',t,130,.085,12);tube(m,F,a,1.24,1.37,-.1,.085,'fabric_linen',t,130,.025,12);for(const q of [-.1,.1])tube(m,F,a+q,e+.12,1.23,-.13,.036,'fabric_linen',t.map(v=>v*.92|0),120,.044,8);if(r()<.4)soft(m,F,a-.11,a+.1,.46,.7,-.28,-.1,.07,'fabric_blue',t.map(v=>v*.8|0))}}
  },
  // ---- health ----
  glasscase(m,F,r){box(m,F,-.45,.45,.06,1.85,-.4,-.38,'metal_aluminium',ONE,130,'FTUB');soft(m,F,-.46,.46,.06,.8,-.4,-.02,.01,'plastic_white');box(m,F,-.46,.46,.8,1.84,-.05,-.02,'plastic_white');for(const a of [-.46,.44])box(m,F,a,a+.02,.8,1.84,-.4,-.02,'plastic_white');soft(m,F,-.46,.46,1.82,1.87,-.4,-.02,.01,'plastic_white');box(m,F,-.004,.004,.1,1.8,-.405,-.4,'plain_dark');for(const y of [.82,1.14,1.46]){box(m,F,-.44,.44,y,y+.012,-.37,-.05,'metal_stainless');for(let a=-.4;a<.38;a+=.08+r()*.05)r()<.6?tube(m,F,a+.03,y+.012,y+.1+r()*.07,-.2-r()*.1,.024,'plastic_white',pick([[136,136,132],[128,88,50],[70,100,130],[136,136,132]],r),140,.024,8):box(m,F,a,a+.07,y+.012,y+.07+r()*.06,-.3,-.16,'plastic_white',pick([[132,134,136],[80,120,140],[140,120,110]],r))}for(const a of [-.06,.06])tube(m,F,a,.42,.55,-.415,.008,'metal_chrome',ONE,130,.008,6)},
  couch(m,F){for(const a of [-.8,.8])for(const d of [-.62,-.12])tube(m,F,a,0,.58,d,.018,'metal_chrome',ONE,130,.018,8);soft(m,F,-.95,.95,.56,.6,-.68,-.06,.01,'metal_chrome');soft(m,F,-.95,.55,.6,.72,-.69,-.05,.04,'fabric_linen',[62,104,98]);for(let k=0;k<1;k++)soft(m,F,.5,.97,.66,.82,-.69,-.05,.05,'fabric_linen',[62,104,98]);soft(m,F,-.9,.5,.715,.727,-.6,-.14,.005,'fabric_linen',[142,142,140])},
  scales(m,F){soft(m,F,-.19,.19,.02,.09,-.52,-.1,.02,'plastic_white');box(m,F,-.15,.15,.09,.095,-.48,-.16,'rubber_black');soft(m,F,-.03,.03,.09,1.35,-.12,-.06,.01,'plastic_white');soft(m,F,-.24,.24,1.3,1.34,-.13,-.07,.008,'metal_chrome');box(m,F,-.2,.2,1.36,1.4,-.12,-.1,'metal_stainless');tube(m,F,.12,1.29,1.38,-.13,.03,'metal_iron',ONE,130,.03,10);box(m,F,-.012,.012,1.35,2.0,-.1,-.08,'metal_chrome');soft(m,F,-.1,.1,1.78,1.8,-.26,-.08,.005,'metal_chrome')},
  waiting(m,F,r,n=4){const w=n*.54/2;soft(m,F,-w,w,.36,.4,-.32,-.26,.01,'metal_aluminium');for(const a of [-w+.2,w-.2]){soft(m,F,a-.03,a+.03,.03,.38,-.31,-.27,.01,'metal_aluminium');soft(m,F,a-.03,a+.03,0,.04,-.55,-.06,.01,'metal_aluminium')}for(let k=0;k<n;k++){const a=-w+.27+k*.54;soft(m,F,a-.24,a+.24,.41,.45,-.52,-.1,.018,'plastic_grey',[84,102,116]);soft(m,F,a-.24,a+.24,.52,.86,-.12,-.07,.02,'plastic_grey',[84,102,116])}},
  reception(m,F,r){soft(m,F,-1.4,1.4,0,1.06,-.8,-.72,.012,'wood_oak');box(m,F,-1.4,1.4,0,.1,-.81,-.8,'metal_stainless');soft(m,F,-1.45,1.45,1.06,1.1,-.86,-.6,.012,'plastic_white');for(const a of [-1.4,1.33])soft(m,F,a,a+.07,0,1.06,-.8,-.05,.012,'wood_oak');soft(m,F,-1.33,1.33,.72,.75,-.72,-.05,.01,'plastic_white',[134,132,126]);soft(m,F,.25,.75,.86,1.2,-.42,-.39,.01,'plastic_black');soft(m,F,.45,.55,.75,.88,-.42,-.38,.005,'plastic_black');soft(m,F,.3,.7,.75,.77,-.3,-.16,.005,'plastic_grey');for(let k=0;k<3;k++)soft(m,F,-1.1+k*.1,-.8+k*.1,.75+k*.03,.78+k*.03,-.5,-.2,.004,'plastic_white',[134,130-k*8,118]);soft(m,F,-.3,-.1,1.1,1.24,-.74,-.72,.004,'plastic_white')},
  sink(m,F){soft(m,F,-.26,.26,.78,.9,-.44,-.02,.05,'tile_porcelain');box(m,F,-.19,.19,.901,.903,-.38,-.1,'tile_porcelain',tone(.6));tube(m,F,0,0,.78,-.16,.07,'tile_porcelain');tube(m,F,0,.9,1.08,-.07,.012,'metal_chrome',ONE,140,.012,8);soft(m,F,-.012,.012,1.06,1.084,-.2,-.07,.006,'metal_chrome');box(m,F,-.36,.36,.92,1.5,-.006,-.002,'tile_white');box(m,F,-.22,.22,1.5,1.95,-.014,-.004,'mirror');soft(m,F,.3,.42,1.15,1.36,-.11,-.01,.015,'plastic_white')},
  poster(m,F,r,title='PERITE RUKE',tint=[70,110,132]){box(m,F,-.32,.32,1.15,2,-.012,-.002,'plastic_white',[138,138,136]);box(m,F,-.29,.29,1.78,1.96,-.014,-.012,'plastic_white',tint);const h=min(.075,.5/widthOf(title,1));text(m,F,title,0,1.87-h/2,-.016,h,'render_white',[142,142,142],150,.17);for(let k=0;k<4;k++){box(m,F,.1,.26,1.62-k*.12,1.7-k*.12,-.014,-.012,'plastic_white',[tint[0]+20*(k%2),tint[1],tint[2]-20*(k%3)]);for(let q=0;q<2;q++)box(m,F,-.26,.06-q*.07,1.67-k*.12-q*.035,1.678-k*.12-q*.035,-.0135,-.012,'plain_dark')}},
  // ---- café and restaurant ----
  bar(m,F,r){
   const w=1.7;box(m,F,-w,w,.12,1.04,-.7,-.12,'wood_walnut',ONE,120);for(let k=0;k<11;k++)soft(m,F,-w+.02+k*(2*w-.04)/11,-w+(k+1)*(2*w-.04)/11,.14,1.02,-.72,-.7,.008,'wood_walnut',tone(.9+.1*(k%2)));box(m,F,-w,w,0,.12,-.66,-.12,'plain_dark');soft(m,F,-w-.05,w+.05,1.04,1.09,-.78,-.08,.015,'stone_granite_dark')
   tube(m,sub(F,0,.2,-.8),0,0,.001,0,.01,'metal_brass');soft(m,F,-w,w,.18,.21,-.84,-.81,.012,'metal_brass')
   // espresso machine with two groups
   const G=sub(F,.75,1.09,-.42);soft(m,G,-.4,.4,.06,.46,-.24,.24,.03,'metal_stainless');soft(m,G,-.4,.4,.0,.08,-.26,.22,.01,'metal_stainless',tone(.75));soft(m,G,-.41,.41,.4,.5,-.26,.26,.02,'plastic_red',[120,34,34])
   for(const a of [-.2,.2]){tube(m,G,a,.24,.3,.27,.034,'metal_chrome',ONE,150,.034,12);soft(m,G,a-.012,a+.012,.235,.26,.29,.44,.01,'plastic_black')}
   for(let k=0;k<9;k++)cup(m,G,-.32+k*.08,.5,-.05+.1*(k%2));tube(m,G,-.58,0,.34,0,.075,'plastic_black',ONE,130,.075);tube(m,G,-.58,.34,.52,0,.05,'glass_frosted',[100,74,52],130,.09)
   for(const a of [-1.1,-.85,-.6])cup(m,F,a,1.09,-.5);soft(m,F,-.35,-.02,1.09,1.36,-.45,-.2,.02,'plastic_black');tube(m,F,-1.45,1.09,1.42,-.4,.04,'metal_chrome');soft(m,F,-1.48,-1.42,1.42,1.47,-.55,-.36,.01,'metal_chrome')
  },
  backbar(m,F,r){
   const w=1.7;soft(m,F,-w,w,.0,.9,-.42,-.01,.01,'wood_walnut');soft(m,F,-w,w,.9,.94,-.44,-.01,.01,'stone_granite_dark');box(m,F,-w,w,.94,2.3,-.02,-.006,'mirror');for(const a of [-w,-.57,.55,w-.03])box(m,F,a,a+.03,.94,2.34,-.26,-.01,'wood_walnut');soft(m,F,-w,w,2.3,2.38,-.28,-.01,.01,'wood_walnut')
   for(const y of [1.32,1.66,2.0]){box(m,F,-w,w,y-.025,y,-.24,-.01,'wood_walnut');box(m,F,-w,w,y-.03,y-.026,-.22,-.2,'light_warm',ONE,200);for(let a=-w+.08;a<w-.06;a+=.085+r()*.03){if(r()<.1)continue;const t=pick([[70,44,24],[40,74,44],[120,116,104],[110,60,20],[60,30,28],[120,100,44]],r),h=.15+r()*.05,s=.028+r()*.008;if(m.lite){flask(m,F,a,y,-.13,s,h,.09,t);continue}tube(m,F,a,y,y+h,-.13,s,'glass_frosted',t,150,s,7);tube(m,F,a,y+h,y+h+.09,-.13,s,'glass_frosted',t,150,s*.32,7);box(m,F,a-s*.4,a+s*.4,y+h+.085,y+h+.11,-.13-s*.4,-.13+s*.4,'metal_brass',ONE,150,'UB');box(m,F,a-s*.8,a+s*.8,y+.04,y+.1,-.13-s-.001,-.13-s+.004,'plastic_white',[134,126,104],150,'UBRLT')}}
   for(let k=0;k<7;k++)tube(m,F,-1.5+k*.12,.94,1.08,-.3,.03,'glass_frosted',[140,146,146],170,.036,10)
  },
  cafetable(m,F,r){tube(m,F,0,.72,.75,0,.36,'wood_walnut',ONE,140,.36,24);tube(m,F,0,.04,.72,0,.03,'paint_metal_black',ONE,130,.03,10);tube(m,F,0,0,.04,0,.23,'paint_metal_black',ONE,130,.2,20);if(r()<.7)cup(m,F,.14,.75,.08);if(r()<.6)cup(m,F,-.13,.75,-.1);tube(m,F,0,.75,.84,.0,.03,'plastic_white',pick([RED,[134,130,120],GREEN],r),150,.026,10);soft(m,F,-.05,.05,.75,.755,.16,.24,.002,'plastic_white')},
  cafechair(m,F,r){soft(m,F,-.21,.21,.42,.48,-.44,-.02,.025,'velvet_black',[104,66,52]);soft(m,F,-.2,.2,.6,.88,-.05,-.005,.025,'velvet_black',[104,66,52]);for(const a of [-.18,.18]){tube(m,F,a,0,.43,-.4,.014,'wood_walnut',ONE,130,.018,8);tube(m,F,a,0,.86,-.02,.016,'wood_walnut',ONE,130,.016,8)}},
  stool(m,F){tube(m,F,0,.7,.76,-.2,.18,'velvet_black',[104,66,52],140,.18,18);tube(m,F,0,.02,.7,-.2,.022,'metal_chrome',ONE,140,.022,9);tube(m,F,0,0,.025,-.2,.2,'metal_chrome',ONE,140,.18,18);tube(m,F,0,.28,.3,-.2,.14,'metal_chrome',ONE,140,.14,16)},
  // ---- shops and the filling station ----
  till(m,F,r){
   soft(m,F,-1.2,1.2,.0,.94,-.76,-.1,.015,'plastic_white');box(m,F,-1.2,1.2,.0,.1,-.77,-.76,'plain_dark');box(m,F,-1.18,1.18,.3,.62,-.765,-.76,'plastic_red',[134,60,56]);soft(m,F,-1.24,1.24,.94,.98,-.8,-.06,.012,'stone_granite_grey')
   soft(m,F,.1,.52,.98,1.06,-.5,-.14,.012,'plastic_black');soft(m,F,.14,.48,1.08,1.36,-.34,-.31,.01,'plastic_black');box(m,F,.16,.46,1.1,1.34,-.308,-.306,'light_cool',ONE,150);soft(m,F,.28,.34,1.02,1.12,-.34,-.3,.006,'plastic_black')
   soft(m,F,.6,.72,.98,1.02,-.62,-.44,.01,'plastic_grey');box(m,F,.62,.7,1.02,1.024,-.6,-.52,'light_green')
   for(let k=0;k<3;k++){soft(m,F,-1.12+k*.3,-.86+k*.3,.98,1.02,-.74,-.5,.006,'plastic_white',[134,130,120]);for(let q=0;q<5;q++)box(m,F,-1.1+k*.3+q*.045,-1.065+k*.3+q*.045,1.0,1.1,-.72,-.54,'plastic_white',pick([[140,60,50],[140,120,50],[60,90,140],[70,120,70]],r))}
  },
  smokes(m,F,r){soft(m,F,-1.1,1.1,.0,.86,-.36,-.01,.012,'plastic_white');soft(m,F,-1.12,1.12,.86,.9,-.38,-.01,.01,'stone_granite_grey');box(m,F,-1.1,1.1,1.1,2.1,-.03,-.01,'plastic_grey');for(let y=1.12;y<2;y+=.19){box(m,F,-1.1,1.1,y,y+.012,-.16,-.02,'metal_aluminium');for(let a=-1.06;a<1.03;){const t=pick([[142,142,138],[140,48,44],[52,76,124],[120,112,70],[60,104,76],[46,46,50]],r),n=2+floor(r()*3);for(let q=0;q<n&&a<1.03;q++,a+=.064){box(m,F,a,a+.057,y+.012,y+.105,-.14,-.05,'plastic_white',t,140,m.lite?'UBLRT':'UB');if(m.lite)continue;box(m,F,a,a+.057,y+.02,y+.06,-.1405,-.14,'plain_dark',[96,90,84],140,'UBRLT')}}}soft(m,F,-1.12,1.12,2.1,2.28,-.2,-.01,.01,'plastic_red',[132,54,50])},
  fridge(m,F,r){
   soft(m,F,-.64,.64,.02,2.05,-.1,-.01,.01,'plastic_white');for(const a of [-.66,.62])box(m,F,a,a+.04,.02,2.05,-.7,-.02,'plastic_white');soft(m,F,-.66,.66,2.0,2.2,-.7,-.02,.015,'plastic_blue',[70,96,128]);soft(m,F,-.66,.66,.02,.22,-.7,-.02,.012,'plastic_grey')
   box(m,F,-.6,.6,1.97,1.985,-.6,-.2,'light_cool',ONE,220);for(let y=.24;y<1.8;y+=.33){box(m,F,-.62,.62,y,y+.016,-.62,-.1,'metal_stainless');box(m,F,-.62,.62,y-.01,y+.03,-.625,-.62,'plastic_white')
    for(let a=-.58;a<.55;){const t=pick([[126,34,32],[44,90,50],[134,96,36],[70,112,140],[140,140,138],[46,40,38],[136,120,40]],r),n=3+floor(r()*3);for(let q=0;q<n&&a<.55;q++,a+=.077){if(m.lite){flask(m,F,a+.035,y+.016,-.52,.03,.154,.07,t);continue}tube(m,F,a+.035,y+.016,y+.17,-.52,.032,'plastic_white',t,190,.032,6);tube(m,F,a+.035,y+.17,y+.24,-.52,.032,'plastic_white',t,190,.011,6);box(m,F,a+.02,a+.05,y+.24,y+.256,-.535,-.505,'plastic_white',pick([RED,[134,134,134],[50,80,130]],r),190,'UB')}}}
   box(m,F,-.64,-.6,.22,2,-.72,-.69,'metal_aluminium');box(m,F,.6,.64,.22,2,-.72,-.69,'metal_aluminium');box(m,F,-.02,.02,.22,2,-.72,-.69,'metal_aluminium');for(const a of [-.06,.06])tube(m,F,a,.95,1.35,-.745,.01,'metal_chrome',ONE,150,.01,7)
  },
  freezer(m,F,r){soft(m,F,-.92,.92,.08,.84,-.72,-.03,.03,'plastic_white');box(m,F,-.9,.9,0,.08,-.68,-.08,'plain_dark');box(m,F,-.86,.86,.6,.605,-.66,-.09,'plastic_white',[110,128,136]);soft(m,F,-.93,.93,.84,.88,-.74,-.02,.01,'metal_aluminium');for(let k=0;k<26;k++){const a=-.8+(k%13)*.128,d=-.24-.28*floor(k/13);box(m,F,a,a+.1,.88,.884,d-.1,d+.1,'plastic_white',pick([[70,110,140],[142,120,96],[140,80,90],[120,84,50],[140,138,130]],r),190,'U')}box(m,F,-.7,.7,.2,.56,-.725,-.72,'plastic_blue',[80,120,150]);text(m,F,'SLADOLED',0,.31,-.727,.14,'render_white',ONE,160,.2)},
  // Goods from two sides, stands free in the room: its middle is at d=-.43.
  rack(m,F,r,n=1){for(const [q,d] of [[0,-.43],[2,-.43]]){const G=sub(F,0,0,d,q);box(m,G,-.98,.98,0,1.5,-.015,.0,'plastic_white');box(m,G,-.98,.98,0,.14,-.43,-.015,'plastic_grey');for(const y of [.14,.5,.84,1.16]){const deep=y<.2?.42:.32;box(m,G,-.98,.98,y,y+.02,-deep,-.015,'plastic_white');box(m,G,-.98,.98,y-.012,y+.03,-deep-.008,-deep,'plastic_white',[136,132,60]);goods(m,G,r,-.95,.95,y+.02,-.03,.27,deep-.06)}}for(const a of [-1,.98])soft(m,F,a,a+.02,0,1.54,-.86,0,.006,'plastic_grey');for(const s of [-1,1]){const E=sub(F,s*1.002,0,-.43,s);box(m,E,-.3,.3,.7,1.36,-.006,0,'plastic_white',[150,140,60],160,'B');text(m,E,'AKCIJA',0,1.18,-.009,.11,'plastic_red',ONE,170,.26);box(m,E,-.2,.2,.84,1.08,-.009,-.006,'plastic_red',ONE,170,'BURLT')}},
  // ---- fruit shop ----
  fruitstand(m,F,r){crates(m,F,r,.86,3);box(m,F,-.98,.98,0,1.5,-.02,-.004,'wood_oak_dark')},
  fruitrack(m,F,r){for(const q of [0,2])crates(m,sub(F,0,0,-.43,q),r,.43,2)},
  scale(m,F){soft(m,F,-.16,.16,.98,1.05,-.72,-.44,.015,'plastic_white');box(m,F,-.14,.14,1.06,1.07,-.7,-.48,'metal_stainless');tube(m,F,0,1.05,1.32,-.45,.015,'metal_chrome');soft(m,F,-.12,.12,1.3,1.42,-.47,-.43,.01,'plastic_black')},
  // ---- clothes ----
  clothesrail(m,F,r){const G=sub(F,0,0,-.3),g=pick(WEAR,r),h=pick(WEAR,r);for(const s of [-1,1]){tube(m,G,s*.72,0,1.5,0,.014,'metal_chrome',ONE,140,.014,8);box(m,G,s*.72-.015,s*.72+.015,.02,.05,-.26,.26,'metal_chrome')}box(m,G,-.74,.74,1.48,1.505,-.013,.013,'metal_chrome');const c=cloth(r),l=.62+r()*.4;for(let a=-.66;a<.67;a+=.075+r()*.02)garment(m,G,a,1.42,l+(r()<.2?.12:0),.42+r()*.04,a<r()*.5-.1?g:h,c)},
  // Along a wall: folded things on boards above, two rails below.
  clotheswall(m,F,r){box(m,F,-1.2,1.2,0,2.5,-.03,-.004,'wood_oak');for(const a of [-1.2,-.01,1.18])box(m,F,a,a+.02,0,2.5,-.42,-.03,'wood_painted_white');for(const y of [1.72,2.1]){box(m,F,-1.2,1.2,y,y+.025,-.42,-.03,'wood_painted_white');for(let a=-1.1;a<1.0;a+=.36){const t=pick(WEAR,r),n=2+floor(r()*4);for(let k=0;k<n;k++)soft(m,F,a,a+.28,y+.027+k*.045,y+.069+k*.045,-.38,-.08,.012,'fabric_linen',t.map(v=>v*(1-.04*k)|0))}}
   box(m,F,-1.18,1.18,1.7,1.705,-.4,-.36,'light_warm',ONE,220);for(const s of [-1,1]){const G=sub(F,s*.59,0,-.23),t=pick(WEAR,r),u=pick(WEAR,r),c=cloth(r),l=.7+r()*.5;box(m,G,-.56,.56,1.56,1.58,-.012,.012,'metal_chrome');for(let a=-.5;a<.52;a+=.08+r()*.02)garment(m,G,a,1.5,l,.36,r()<.5?t:u,c)}box(m,F,-1.18,1.18,0,.12,-.4,-.03,'wood_painted_white')},
  foldtable(m,F,r){const G=sub(F,0,0,-.45);soft(m,G,-.8,.8,.74,.79,-.42,.42,.01,'wood_oak');for(const a of [-.72,.72])for(const d of [-.34,.34])box(m,G,a-.02,a+.02,0,.74,d-.02,d+.02,'plastic_black');soft(m,G,-.72,.72,.2,.23,-.36,.36,.008,'wood_oak');for(let i=0;i<4;i++)for(const d of [-.2,.2]){const t=pick(WEAR,r),n=2+floor(r()*4),a=-.6+i*.4;for(let k=0;k<n;k++)soft(m,G,a-.14,a+.14,.79+k*.04,.828+k*.04,d-.16,d+.16,.012,'fabric_linen',t.map(v=>v*(1-.03*k)|0))}},
  mannequin(m,F,r){const G=sub(F,0,0,-.3),W=[138,136,130],t=pick(WEAR,r),u=pick(WEAR,r),P='plastic_white',c='fabric_linen';soft(m,G,-.34,.34,0,.12,-.28,.28,.01,'wood_painted_white');for(const s of [-1,1]){tube(m,G,s*.09,.12,.56,0,.045,c,u,130,.06,10);tube(m,G,s*.09,.56,.98,0,.06,c,u,130,.085,10);tube(m,G,s*.215,1.18,1.5,0,.036,c,t,130,.05,9);tube(m,G,s*.23,.94,1.18,0,.026,P,W,130,.034,9)}
   tube(m,G,0,.92,1.06,0,.165,c,t,130,.145,14);tube(m,G,0,1.06,1.34,0,.145,c,t,130,.185,14);tube(m,G,0,1.34,1.52,0,.185,c,t,130,.075,14);tube(m,G,0,1.52,1.62,0,.05,P,W,130,.045,10);tube(m,G,0,1.6,1.7,0,.055,P,W,130,.09,12);tube(m,G,0,1.7,1.8,0,.09,P,W,130,.075,12);tube(m,G,0,1.8,1.85,0,.075,P,W,130,.025,12)},
  // Three cabins with curtains, a mirror on the side.
  fitting(m,F,r){for(let k=0;k<4;k++)box(m,F,-1.5+k*.99,-1.47+k*.99,0,2.15,-1.1,-.01,'wood_oak');box(m,F,-1.5,1.5,2.12,2.18,-1.12,-1.06,'wood_oak');for(let k=0;k<3;k++){const o=-1.47+k*.99,open=r()*.55;box(m,F,o+.2,o+.76,.4,1.95,-.02,-.008,'mirror');for(let q=0;q<9;q++){const w=(.94-open)/9,a=o+q*w;soft(m,F,a,a+w+.012,.12,2.12,-1.1+.03*(q%2),-1.04+.03*(q%2),.024,'fabric_curtain',[104,62,54],140)}soft(m,F,o+.62,o+.92,.42,.46,-.4,-.05,.01,'wood_oak')}},
  shelfwall(m,F,r){box(m,F,-1.2,1.2,0,2.2,-.02,-.005,'plastic_white');for(const a of [-1.2,-.01,1.18])box(m,F,a,a+.02,0,2.2,-.38,-.01,'plastic_white');for(let y=.12;y<2;y+=.36){box(m,F,-1.2,1.2,y,y+.02,-.37,-.02,'plastic_white');box(m,F,-1.2,1.2,y-.012,y+.03,-.378,-.37,'plastic_white',[132,64,58]);goods(m,F,r,-1.16,-.02,y+.02,-.03,.29,.26);goods(m,F,r,.02,1.16,y+.02,-.03,.29,.26)}},
  coffeebar(m,F,r){soft(m,F,-.85,.85,.02,.9,-.62,-.02,.012,'wood_walnut');soft(m,F,-.88,.88,.9,.94,-.65,-.01,.01,'stone_granite_dark');soft(m,F,-.5,-.02,.94,1.62,-.52,-.08,.02,'plastic_black');box(m,F,-.45,-.07,1.32,1.54,-.525,-.52,'light_warm',ONE,150);box(m,F,-.4,-.12,1.02,1.24,-.523,-.52,'metal_stainless',tone(.4));soft(m,F,-.32,-.2,1.2,1.28,-.58,-.5,.01,'metal_chrome');for(let k=0;k<3;k++)tube(m,F,.12+k*.1,.94,1.16+.04*k,-.2,.035,'plastic_white',[136,130,120],140,.03,10);soft(m,F,.45,.78,.94,1.2,-.5,-.15,.02,'glass_frosted',[136,134,124]);for(let k=0;k<4;k++)soft(m,F,.48+.07*k,.54+.07*k,.96,1.03,-.42,-.25,.025,'plastic_white',[128,88,44]);box(m,F,-.8,.8,1.75,2.12,-.02,-.005,'plastic_black');text(m,F,'KAFA  1,50 KM',0,1.95,-.022,.09,'light_warm');text(m,F,'Čaj 1,00 KM',0,1.8,-.022,.07,'light_warm')},
  bread(m,F,r){soft(m,F,-1.1,1.1,0,.86,-.6,-.02,.012,'wood_oak');for(const y of [.9,1.25,1.6]){box(m,F,-1.1,1.1,y,y+.025,-.5+(y-.9)*.2,-.02,'wood_oak');for(let a=-1;a<1;a+=.2)if(r()<.9){const t=pick([[128,88,46],[134,100,58],[112,74,38]],r);r()<.5?soft(m,F,a-.08,a+.08,y+.025,y+.12,-.42+(y-.9)*.2,-.1,.045,'fabric_linen',t):soft(m,F,a-.04,a+.04,y+.025,y+.1,-.44+(y-.9)*.2,-.08,.035,'fabric_linen',t)}}for(const a of [-1.1,1.07])box(m,F,a,a+.03,.86,1.95,-.34,-.02,'wood_oak')},
  mirrorseat(m,F){box(m,F,-.42,.42,.75,1.95,-.02,-.006,'mirror');soft(m,F,-.45,.45,.72,.76,-.32,-.01,.01,'wood_walnut');const G=sub(F,0,0,-1.15);soft(m,G,-.28,.28,.45,.58,-.25,.27,.05,'velvet_black');soft(m,G,-.26,.26,.6,1.05,-.33,-.23,.05,'velvet_black');for(const s of [-1,1])soft(m,G,s*.3-.04,s*.3+.04,.62,.7,-.22,.2,.02,'velvet_black');tube(m,G,0,.05,.45,0,.05,'metal_chrome');tube(m,G,0,0,.05,0,.28,'metal_chrome',ONE,140,.24,20)},
  // ---- bank, office, town hall ----
  teller(m,F,r){soft(m,F,-1.45,1.45,.06,1.02,-.78,-.68,.012,'wood_oak',tone(1.02));box(m,F,-1.45,1.45,0,.06,-.76,-.68,'metal_stainless');soft(m,F,-1.5,1.5,1.02,1.06,-.86,-.5,.012,'stone_granite_grey');soft(m,F,-1.42,1.42,.72,.75,-.68,-.05,.01,'plastic_white',[134,132,126]);for(const a of [-1.45,-.02,1.42])box(m,F,a,a+.03,1.06,1.85,-.7,-.68,'metal_aluminium');box(m,F,-1.45,1.45,1.83,1.87,-.71,-.67,'metal_aluminium');for(const a of [-.75,.75]){soft(m,F,a-.25,a+.25,.86,1.18,-.36,-.33,.01,'plastic_black');soft(m,F,a-.2,a+.2,.75,.77,-.26,-.12,.004,'plastic_grey');soft(m,F,a-.12,a+.12,1.06,1.075,-.8,-.62,.004,'metal_stainless');text(m,F,a>0?'1':'2',a,1.92,-.7,.16,'plain_dark')}},
  // Office cupboard of sheet steel: two doors with air slots, a lock and a card.
  cabinet(m,F,r){const g=[134,136,136];box(m,F,-.4,.4,0,.06,-.42,-.04,'plain_dark');soft(m,F,-.44,.44,.06,1.96,-.45,-.01,.008,'plastic_grey',g);for(const s of [-1,1]){const c=s*.215;soft(m,F,c-.208,c+.208,.09,1.93,-.468,-.45,.005,'plastic_grey',[142,144,144]);for(let k=0;k<4;k++)box(m,F,c-.09,c+.09,1.76+k*.03,1.768+k*.03,-.47,-.468,'plain_dark',ONE,130,'BUTRL');for(let k=0;k<4;k++)box(m,F,c-.09,c+.09,.2+k*.03,.208+k*.03,-.47,-.468,'plain_dark',ONE,130,'BUTRL');box(m,F,c-.05,c+.05,1.5,1.56,-.471,-.468,'plastic_white',ONE,150,'B')}box(m,F,-.004,.004,.09,1.93,-.4685,-.45,'plain_dark');soft(m,F,.02,.05,.96,1.1,-.49,-.468,.006,'metal_chrome')
   if(r&&r()<.7){soft(m,F,-.36,.0,1.96,2.18,-.4,-.08,.01,'plastic_beige',[120,96,70]);if(r()<.5)soft(m,F,.06,.34,1.96,2.1,-.36,-.1,.01,'plastic_white',[132,128,116])}},
  // Doors of steel lockers in the colours of the classes.
  lockers(m,F,r){const t=[[70,104,128],[126,112,62],[92,120,92]][floor(r()*3)];box(m,F,-.8,.8,0,.1,-.42,-.03,'plain_dark');soft(m,F,-.8,.8,.1,1.86,-.44,-.01,.008,'plastic_grey',[134,136,136]);for(let k=0;k<4;k++)for(const y of [.12,.99]){const a=-.8+k*.4;soft(m,F,a+.008,a+.392,y,y+.85,-.458,-.44,.005,'plastic_white',t);for(let q=0;q<3;q++)box(m,F,a+.12,a+.28,y+.7+q*.035,y+.708+q*.035,-.46,-.458,'plain_dark',ONE,130,'BUTRL');box(m,F,a+.16,a+.24,y+.58,y+.62,-.461,-.458,'plastic_white',ONE,150,'B');soft(m,F,a+.33,a+.355,y+.36,y+.44,-.475,-.458,.004,'metal_chrome')}},
  // Cork board with sheets and drawings, each a little askew.
  pinboard(m,F,r,w=.9,title=''){box(m,F,-w,w,1.05,2,-.02,0,'wood_oak');box(m,F,-w+.03,w-.03,1.08,1.97,-.023,-.02,'fabric_linen',[116,88,58],170,'B');for(let a=-w+.12;a<w-.24;a+=.26)for(const y of [1.13,1.42].concat(title?[]:[1.7])){if(r()<.12)continue;const u=a+r()*.04,h=.2+r()*.05,l=.17+r()*.05,t=pick([[142,142,138],[142,138,112],[118,134,142],[142,122,118],[126,140,116]],r);box(m,F,u,u+l,y,y+h,-.026,-.023,'plastic_white',t,190,'B')
    const k=r();if(k<.4){box(m,F,u+.02,u+l-.02,y+.02,y+h*.4,-.0268,-.026,'plastic_white',[80,116,64],180,'B');box(m,F,u+.05,u+.11,y+h*.3,y+h*.62,-.0274,-.0268,'plastic_white',pick([RED,[140,110,50],[70,100,140]],r),180,'B')}else for(let q=0;q<4;q++)box(m,F,u+.03,u+l-.03-r()*.05,y+h-.05-q*.035,y+h-.043-q*.035,-.0268,-.026,'plain_dark',ONE,150,'B')
    box(m,F,u+l/2-.008,u+l/2+.008,y+h-.02,y+h-.004,-.032,-.026,'plastic_red')}
   if(title){const h=min(.1,(2*w-.2)/widthOf(title,1));text(m,F,title,0,1.78,-.026,h,'plain_dark',ONE,170)}},
  clock(m,F){const G=axesOf(F,0,0,0);tube(m,G,0,0,.03,0,.17,'plastic_white',ONE,170,.17,28);tube(m,G,0,.03,.034,0,.155,'plastic_white',[142,142,140],190,.155,28);box(m,F,-.008,.008,-.01,.09,-.04,-.036,'plain_dark');box(m,F,-.12,.01,-.006,.006,-.042,-.038,'plain_dark');for(let k=0;k<12;k++){const u=k*PI/6,x=sin(u)*.135,y=cos(u)*.135;box(m,F,x-.006,x+.006,y-.006,y+.006,-.037,-.034,'plain_dark')}},
  // Wall rail of a corridor in the health centre.
  handrail(m,F,r,w=1){soft(m,F,-w,w,.84,.94,-.09,-.05,.02,'wood_oak');for(let a=-w+.15;a<w;a+=max(.4,(2*w-.3)/max(1,round(w/.7))-.001))box(m,F,a-.02,a+.02,.87,.91,-.055,0,'metal_aluminium');soft(m,F,-w,w,.22,.36,-.018,0,.008,'plastic_grey',[126,130,128])},
  dispenser(m,F){soft(m,F,-.16,.16,.02,1.02,-.34,-.03,.02,'plastic_white');soft(m,F,-.12,.12,.62,.86,-.35,-.33,.006,'plastic_grey',[96,100,104]);for(const [a,t] of [[-.05,[60,90,150]],[.05,RED]])soft(m,F,a-.015,a+.015,.82,.86,-.38,-.34,.006,'plastic_blue',t);tube(m,F,0,1.02,1.1,-.18,.06,'glass_frosted',[118,136,150],170,.13,18);tube(m,F,0,1.1,1.42,-.18,.135,'glass_frosted',[118,136,150],170,.135,18);tube(m,F,0,1.42,1.46,-.18,.135,'glass_frosted',[118,136,150],170,.06,18)},
  // A wide print over a sofa: field, hills, evening sky.
  canvas(m,F,r){const w=.62,t=pick([[[142,126,96],[104,112,120],[84,104,70]],[[120,136,144],[88,108,96],[126,118,72]],[[142,112,92],[96,86,104],[62,76,84]]],r);soft(m,F,-w,w,1.42,2.0,-.035,-.004,.006,'fabric_linen',ONE,160);box(m,F,-w+.02,w-.02,1.44,1.98,-.037,-.035,'awning_white',t[0],160,'B');let y=1.66;for(let k=0;k<12;k++){const a=-w+.02+k*(2*w-.04)/12,h=.05+.05*sin(k*.9+r())+.03*r();box(m,F,a,a+(2*w-.04)/12,1.44,y+h,-.038,-.037,'awning_white',t[1],160,'BUTRL');box(m,F,a,a+(2*w-.04)/12,1.44,1.54+h*.5,-.039,-.038,'awning_white',t[2],160,'BUTRL')}},
  sideboard(m,F,r){const c=pick(['wood_oak','wood_walnut','wood_painted_white'],r);soft(m,F,-.7,.7,.12,.78,-.4,-.02,.01,c);for(const a of [-.62,.62])for(const d of [-.36,-.07])tube(m,F,a,0,.12,d,.016,c,ONE,130,.022,8);for(let k=0;k<3;k++){const a=-.7+k*.4667;soft(m,F,a+.006,a+.461,.15,.75,-.416,-.4,.005,c,tone(.95));tube(m,F,a+.42,.42,.52,-.428,.007,'metal_brass',ONE,140,.007,6)}
   tube(m,F,-.45,.78,1.02,-.2,.05,'glass_frosted',pick([[80,110,130],[134,96,70],[110,128,104]],r),150,.03,14);soft(m,F,.1,.34,.78,1.0,-.12,-.1,.005,'wood_oak_dark');box(m,F,.12,.32,.8,.98,-.122,-.12,'plastic_white',[130,118,104],160,'B');for(let k=0;k<4;k++)soft(m,F,.42,.6,.78+k*.03,.806+k*.03,-.3,-.12,.004,'plastic_white',[60+r()*70|0,56+r()*60|0,50+r()*70|0])},
  meeting(m,F,r){const G=sub(F,0,0,-.95);soft(m,G,-1.1,1.1,.72,.76,-.45,.45,.02,'wood_walnut');for(const a of [-.8,.8])soft(m,G,a-.04,a+.04,0,.72,-.3,.3,.02,'paint_metal_anthracite');for(const a of [-.7,0,.7]){chair(m,sub(G,a,0,.85),'fabric_blue',ONE);chair(m,sub(G,a,0,-.85,2),'fabric_blue',ONE)}tube(m,G,0,.76,.98,0,.04,'glass_frosted',[120,140,146],150,.035)},
  // ---- workshop and garage ----
  lift(m,F,r){for(const s of [-1,1]){soft(m,F,s*1.42-.12,s*1.42+.12,.02,2.7,-2.2,-1.94,.02,'paint_metal_blue');soft(m,F,s*1.42-.25,s*1.42+.25,0,.03,-2.4,-1.74,.008,'paint_metal_blue');for(const q of [-1,1])soft(m,F,min(s*1.35,s*.62),max(s*1.35,s*.62),.16,.24,-2.07+q*.5-.05,-2.07+q*.5+.05,.012,'paint_metal_yellow')}soft(m,F,-1.45,1.45,2.66,2.78,-2.13,-2.01,.02,'paint_metal_blue');box(m,F,-1.7,1.7,0,.004,-4,-.2,'concrete_floor',tone(.62))},
  tools(m,F,r){box(m,F,-1.1,1.1,1.0,2.0,-.02,0,'paint_metal_blue',[90,108,128]);for(let k=0;k<13;k++){const a=-1+k*.165,l=.12+r()*.22;soft(m,F,a-.012,a+.012,1.75-l,1.8,-.035,-.02,.005,'metal_steel');tube(m,F,a,1.74-l,1.77-l,-.03,.028,'metal_steel',ONE,130,.028,8);if(r()<.5)soft(m,F,a-.02,a+.02,1.1,1.36,-.05,-.02,.01,pick(['plastic_red','plastic_yellow','wood_oak'],r))}},
  workbench(m,F,r){soft(m,F,-1,1,.82,.9,-.7,-.02,.01,'wood_planks_dark');for(const a of [-.92,.86])box(m,F,a,a+.06,0,.82,-.66,-.06,'paint_metal_blue');soft(m,F,-.1,.86,.2,.8,-.6,-.06,.01,'paint_metal_red');for(let k=0;k<4;k++)box(m,F,-.06,.82,.24+k*.14,.35+k*.14,-.606,-.6,'paint_metal_red',tone(.9));soft(m,F,-.8,-.5,.9,1.06,-.62,-.34,.02,'metal_iron');soft(m,F,-.72,-.58,.94,1.0,-.8,-.6,.01,'metal_iron');for(let k=0;k<5;k++)tube(m,F,-.2+k*.2,.9,1.02+r()*.12,-.2,.04,'plastic_white',pick([RED,[130,110,40],[50,60,90]],r),130,.035,9)},
  tyres(m,F,r){for(let k=0;k<4;k++)for(const a of [-.36,.36])if(k<3||a>0){const y=k*.21;tube(m,F,a,y,y+.2,-.35,.32,'rubber_black',ONE,110,.32,22);tube(m,F,a,y+.2,y+.202,-.35,.2,'metal_aluminium_dark',tone(.5),110,.2,16)}},
  // ---- sports hall ----
  wallbars(m,F){for(const a of [-1,-.02,.96])soft(m,F,a,a+.04,0,2.6,-.13,-.01,.006,'wood_oak');for(let k=0;k<14;k++)for(const a of [-.96,.02])soft(m,F,a,a+.94,.14+k*.175,.17+k*.175,-.12,-.085,.014,'wood_oak')},
  hoop(m,F){soft(m,F,-.9,.9,2.9,3.95,-.62,-.59,.01,'plastic_white');box(m,F,-.3,.3,3.05,3.09,-.625,-.62,'plastic_red');box(m,F,-.3,.3,3.46,3.5,-.625,-.62,'plastic_red');for(const a of [-.32,.28])box(m,F,a,a+.04,3.05,3.5,-.625,-.62,'plastic_red');for(let k=0;k<16;k++){const u=k/16*2*PI,v=(k+1)/16*2*PI,q=.225;const A=[q*sin(u),3.05,-.86+q*cos(u)],B=[q*sin(v),3.05,-.86+q*cos(v)];m.quad(F.P(...A),F.P(...B),F.P(B[0],3.075,B[2]),F.P(A[0],3.075,A[2]),'plastic_red');m.quad(F.P(...B),F.P(...A),F.P(A[0],3.075,A[2]),F.P(B[0],3.075,B[2]),'plastic_red')}for(const a of [-.5,.46])box(m,F,a,a+.04,3.3,3.34,-.6,0,'plastic_grey')},
  gymbench(m,F){soft(m,F,-1.2,1.2,.3,.34,-.32,-.06,.01,'wood_oak');for(const a of [-1,.94])box(m,F,a,a+.06,0,.3,-.3,-.08,'wood_oak');soft(m,F,-1.1,1.1,.08,.18,-.21,-.17,.01,'wood_oak')},
  mats(m,F){for(let k=0;k<4;k++)soft(m,F,-1+.02*(k%2),1-.02*((k+1)%2),k*.09,.085+k*.09,-.7,-.03,.03,'velvet_blue',[84,104,140])},
  // ---- church ----
  pews(m,F){soft(m,F,-1.5,1.5,.42,.46,-.5,-.1,.01,'wood_oak_dark');soft(m,F,-1.5,1.5,.5,.95,-.1,-.06,.01,'wood_oak_dark');for(const a of [-1.5,1.44])soft(m,F,a,a+.06,0,.98,-.54,-.04,.012,'wood_oak_dark');soft(m,F,-1.5,1.5,.14,.2,-.95,-.75,.02,'wood_oak_dark')},
  // ---- home ----
  stove(m,F){soft(m,F,-.3,.3,.08,.86,-.58,-.03,.012,'plastic_white');box(m,F,-.24,.24,.3,.68,-.585,-.58,'plastic_black');soft(m,F,-.22,.22,.72,.74,-.62,-.58,.006,'metal_chrome');for(let k=0;k<5;k++)tube(m,sub(F,-.2+k*.1,.79,-.585),0,0,.02,0,.018,'plastic_black',ONE,130,.018,8);box(m,F,-.3,.3,.86,.87,-.58,-.03,'plastic_black');for(const a of [-.14,.14])for(const d of [-.43,-.18])tube(m,F,a,.87,.876,d,.085,'metal_iron',ONE,130,.085,18);tube(m,F,-.14,.876,1.0,-.18,.09,'metal_stainless',ONE,140,.09,18);box(m,F,-.3,.3,1.6,1.68,-.46,-.02,'metal_stainless');soft(m,F,-.12,.12,1.68,2.3,-.28,-.02,.01,'metal_stainless')},
  // A window from inside: the light of the day behind a thin curtain, long side curtains.
  curtain(m,F,r,w=.7,y0=.9,y1=2.15,cloth=[128,120,96]){
   box(m,F,-w-.06,w+.06,y0-.06,y1+.06,-.03,0,'pvc_white',ONE,200);view(m,F,r,w,y0,y1);for(const a of [-w/1000,w*.98,-w])box(m,F,a-.025,a+.025,y0,y1,-.05,-.03,'pvc_white',ONE,200);soft(m,F,-w-.12,w+.12,y0-.1,y0-.06,-.2,0,.01,'pvc_white',ONE,200);soft(m,F,-w-.25,w+.25,y1+.12,y1+.15,-.13,-.1,.012,'wood_oak_dark')
   // net curtain in folds
   for(let k=0,n=round(w*2/.07);k<n;k++){const a=-w+k*w*2/n;soft(m,F,a,a+w*2/n+.01,y0-.05,y1+.1,-.085+.014*(k%2),-.065+.014*(k%2),.009,'fabric_curtain',[166,168,166],235)}
   for(const s of [-1,1])for(let k=0;k<6;k++){const a=s*(w+.18-k*.055);soft(m,F,a-.034,a+.034,.06,y1+.12,-.15+.025*(k%2),-.09+.025*(k%2),.028,'fabric_curtain',cloth,150)}
  },
  // The plain window of offices, schools and wards.
  window(m,F,r,w=.9,y0=.95,y1=2.3){
   box(m,F,-w-.06,w+.06,y0-.06,y1+.06,-.03,0,'pvc_white',ONE,210);view(m,F,r,w,y0,y1)
   for(const a of [-w,-w/3,w/3,w])box(m,F,a-.022,a+.022,y0,y1,-.055,-.03,'pvc_white',ONE,210);for(const y of [y0,y0+(y1-y0)*.7,y1-.04])box(m,F,-w,w,y,y+.04,-.055,-.03,'pvc_white',ONE,210);soft(m,F,w/3-.012,w/3+.012,y0+.42,y0+.54,-.08,-.055,.005,'metal_aluminium')
   soft(m,F,-w-.1,w+.1,y0-.1,y0-.06,-.2,0,.01,'stone_marble_white',ONE,200)
   // slats, a panel radiator below the sill
   const drop=(y1-y0)*(r()<.6?.97:.55);for(let y=y1-drop;y<y1;y+=.035)box(m,F,-w+.01,w-.01,y,y+.006,-.085,-.058,'plastic_white',[138,136,130],220,'RL');box(m,F,-w-.02,w+.02,y1-.01,y1+.04,-.09,-.03,'plastic_white',ONE,220)
   if(y0>.8){soft(m,F,-w*.82,w*.82,.14,y0-.24,-.13,-.05,.012,'plastic_white',[138,138,136],150);for(let a=-w*.82+.05;a<w*.82-.03;a+=.055)box(m,F,a,a+.006,.18,y0-.28,-.1315,-.13,'plastic_grey',[116,118,118],130,'BUTRL');tube(m,F,w*.82+.05,.0,.3,-.09,.011,'plastic_white',ONE,130,.011,7);tube(m,F,w*.82+.05,.3,.38,-.09,.02,'plastic_white',ONE,130,.018,10)}
  },
  radiator(m,F){for(let k=0;k<11;k++)soft(m,F,-.54+k*.1,-.455+k*.1,.14,.7,-.13,-.04,.03,'plastic_white');soft(m,F,-.55,.55,.17,.2,-.1,-.07,.01,'plastic_white')},
  plant(m,F,r){tube(m,F,0,0,.34,-.24,.13,'block_clay',ONE,130,.18,16);tube(m,F,0,.33,.335,-.24,.17,'plain_dark',ONE,120,.17,14);for(let k=0,o=m.lite?11:22;k<o;k++){const u=k*2.4,l=.35+r()*.45,w=(.035+r()*.02)*(22/o)**.6,x=sin(u),z=cos(u),q=.12+r()*.24,P=(t,s)=>F.P(x*q*t*1.5+z*s*w,.34+l*(t*1.55-.55*t*t),-.24+z*q*t*1.5-x*s*w),t=[52+r()*24|0,92+r()*26|0,48+r()*16|0];for(const [a,b] of [[0,.5],[.5,1]]){const A=P(a,-.6-a*.8),B=P(a,.6+a*.8),C=P(b,b===1?0:1),D=P(b,b===1?0:-1);m.quad(A,B,C,D,'plastic_green',t,170);m.quad(B,A,D,C,'plastic_green',t,170)}}},
  coats(m,F,r){soft(m,F,-.6,.6,1.55,1.68,-.03,0,.01,'wood_oak');for(let k=0;k<4;k++){const a=-.45+k*.3;soft(m,F,a-.01,a+.01,1.58,1.62,-.1,-.02,.005,'metal_brass');if(r()<.75)soft(m,F,a-.16,a+.16,.78,1.58,-.24,-.03,.08,'fabric_linen',pick([[54,60,78],[96,64,48],[60,72,58],[52,50,50]],r))}soft(m,F,-.55,.55,.02,.42,-.34,-.02,.012,'wood_oak')},
  bin(m,F){tube(m,F,0,.02,.48,-.18,.14,'metal_stainless',ONE,130,.15,18);tube(m,F,0,.48,.5,-.18,.155,'plastic_black',ONE,130,.13,18)},
  door(m,F,r,label='',mid='wood_oak'){box(m,F,-.48,.48,0,2.12,-.05,0,'wood_painted_white');soft(m,F,-.41,.41,.01,2.05,-.075,-.05,.008,mid);tube(m,sub(F,-.32,1.02,-.1),0,0,.02,0,.018,'metal_chrome');soft(m,F,-.36,-.24,1.02,1.045,-.125,-.1,.008,'metal_chrome');if(label){const h=min(.07,.5/widthOf(label,1));box(m,F,-.32,.32,1.55,1.7,-.08,-.075,'plastic_white');text(m,F,label,0,1.59,-.082,h,'plain_dark',ONE,150,.17)}},
  machine(m,F,r){soft(m,F,-.44,.44,.04,1.9,-.74,-.02,.02,'plastic_red',[120,40,42]);box(m,F,-.38,.16,.62,1.78,-.745,-.74,'light_warm',tone(.5),140);for(let y=.66;y<1.7;y+=.22)goods(m,F,r,-.36,.14,y,-.74,.16,.02);soft(m,F,.2,.38,1.1,1.5,-.75,-.74,.004,'plastic_black');box(m,F,-.36,.14,.24,.42,-.746,-.74,'plain_dark')}
 }
}
export const lists={
 classroom:[['board',4.1],['pupil',1.35],['pupil',1.35],['map',1.5],['pupil',1.35]],corridor:[['hooks',2.1],['door',1.1],['hooks',2.1],['radiator',1.2]],staff:[['desk',1.4],['cabinet',1],['shelf',1.1],['desk',1.4]],
 surgery:[['couch',2],['glasscase',1.05],['sink',.9],['scales',.7],['desk',1.4]],wardroom:[['waiting',2.3],['poster',.8],['door',1.1],['waiting',2.3],['poster',.8]],desk0:[['reception',3],['cabinet',1],['cabinet',1]],
 cafe:[['backbar',3.5],['stool',.6],['plant',.6]],tables:[['cafechair',.6],['cafetable',1],['cafechair',.6],['cafetable',1]],drug:[['smokes',2.3],['glasscase',1.05],['glasscase',1.05]],
 kiosk:[['smokes',2.3],['fridge',1.4],['coffeebar',1.8]],goods:[['shelfwall',2.5],['fridge',1.4],['shelfwall',2.5],['rack',2.1]],bakery:[['bread',2.3],['fridge',1.4]],
 bank:[['teller',3.1],['plant',.6],['waiting',2.3]],offices:[['desk',1.4],['cabinet',1],['desk',1.4],['shelf',1.1]],council:[['meeting',2.5],['cabinet',1],['plant',.6]],
 workshop:[['workbench',2.1],['tools',2.3],['tyres',1.5]],depot:[['crates',1.4],['cabinet',1],['workbench',2.1],['crates',1.4]],garage:[['workbench',2.1],['tyres',1.5],['crates',1.4]],
 gym:[['wallbars',2.1],['wallbars',2.1],['gymbench',2.5],['mats',2.1]],prayer:[],nave:[['pews',3.1],['pews',3.1]],books:[['shelf',1.1],['shelf',1.1],['shelf',1.1],['shelf',1.1],['desk',1.4]],salon:[['mirrorseat',1],['mirrorseat',1],['mirrorseat',1],['waiting',2.3]],toilets:[['sink',.9],['sink',.9],['bin',.5]]
}
export const deeps={pupil:1.2,teacher:1.4,couch:.8,reception:1.3,waiting:.7,scales:.7,rack:1,fridge:.8,teller:1.2,meeting:2.1,workbench:.8,tyres:.8,mats:.8,pews:1.1,mirrorseat:1.6,bread:.7,coffeebar:.75,board:.2,map:.15}
// Ground floor, then the floors above. A shop below often has flats above it.
const flats=['living','kitchen','bedroom']
export const plans={
 home:[['living','kitchen','hall'],['bedroom','bath','child']],school:[['classroom','corridor','staff'],['classroom','corridor','classroom']],kindergarten:[['child','corridor','classroom'],['child','staff']],
 health:[['desk0','wardroom','surgery'],['surgery','wardroom','staff']],pharmacy:[['drug','store'],flats],market:[['goods','goods','kiosk'],['offices','store']],cafe:[['cafe','tables'],flats],restaurant:[['cafe','tables','kitchen'],flats],bakery:[['bakery','store'],flats],
 bank:[['bank','offices'],['offices','council']],townhall:[['council','offices','corridor'],['offices','council','offices']],police:[['desk0','offices'],['offices','store']],mosque:[['prayer'],['prayer']],church:[['nave'],['nave']],
 hall:[['depot','workshop'],['offices','store']],workshop:[['workshop','garage'],['offices','store']],garage:[['garage'],['store']],station:[['kiosk','goods'],['store','offices']],sports:[['gym','gym','corridor'],['corridor','staff']],library:[['books','books'],['books','offices']],
 culture:[['corridor','offices'],['offices','council']],salon:[['salon','store'],flats],barn:[['store'],['store']],shed:[['store'],['store']]
}
const white={wall:'render_white',over:'render_white'}
export const looks={
 classroom:()=>({floor:'parquet',...white,wall:'render_white',tint:[116,130,104],upto:1.3}),corridor:()=>({floor:'terrazzo',...white,tint:[104,124,112],upto:1.4}),staff:()=>({floor:'parquet',...white}),
 surgery:()=>({floor:'terrazzo',...white,wall:'tile_white',upto:1.5}),wardroom:()=>({floor:'terrazzo',...white,tint:[118,136,126],upto:1.2}),desk0:()=>({floor:'terrazzo',...white,tint:[118,136,126],upto:1.2}),
 cafe:()=>({floor:'wood_planks_dark',wall:'render_sand',tint:[120,104,84]}),tables:()=>({floor:'wood_planks_dark',wall:'render_sand',tint:[120,104,84]}),drug:()=>({floor:'tile_porcelain',...white}),
 kiosk:()=>({floor:'tile_grey',...white}),goods:()=>({floor:'tile_grey',...white}),bakery:()=>({floor:'tile_beige',...white,wall:'tile_white',upto:1.5}),
 bank:()=>({floor:'stone_granite_grey',...white}),offices:()=>({floor:'parquet',...white}),council:()=>({floor:'parquet_herringbone',wall:'render_vanilla'}),
 workshop:()=>({floor:'concrete_floor',...white,tint:[96,112,122],upto:1.6}),depot:()=>({floor:'concrete_floor',wall:'concrete_smooth'}),garage:()=>({floor:'concrete_floor',wall:'render_grey'}),
 gym:()=>({floor:'parquet',...white,wall:'wood_oak',upto:2.2}),prayer:()=>({floor:'velvet_blue',...white,tint:[112,132,128]}),nave:()=>({floor:'stone_marble',...white}),books:()=>({floor:'parquet',...white}),salon:()=>({floor:'tile_beige',wall:'render_rose'}),toilets:()=>({floor:'tile_grey',...white,wall:'tile_white',upto:2.1})
}
