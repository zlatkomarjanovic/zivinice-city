// Rooms behind shop windows that nobody walks into: floor, walls, ceiling, lamps, back door and
// what a place of that kind really has. The furniture is that of rooms.js in its light form
// (room-base.js, mesher.lite). They are ordinary geometry of the building, so the cook takes them.
//   shopKind(label,seed)   which kind a sign stands for, a fitting one for shops without a sign
//   windowRoom(m,F,o)      sets a room up (o.simple: with less in it, for the backs of houses), returns its lamps [{a,y,d,hex,power,radius}]
//   roomMesher()           collects the faces by material, roomMeshes() makes meshes of them
import {ONE,tone,frame,sub,box,tube,text,seeded} from './room-base.js'
import {furniture} from './rooms.js'
import {WIDE,DISHES} from './room-shops.js'
import {measure} from './street-building-geo.js'
const {min,max,abs,floor,ceil,round,hypot}=Math

// ---- which kind --------------------------------------------------------------------------
const WORDS=[
 [/elvisa\s*trend/i,'textile'],
 [/[cć]evab|ro[sš]tilj|grill|ba[sš][cč]ar[sš]ij|a[sš][cč]inic|zdravljak|restoran|gostion|pe[cč]enjar/i,'grill'],[/d[oö]ner|kebab|saray|burek[dt]/i,'doner'],[/pizz|pica\b/i,'pizza'],[/snack|fast ?food|burger|sendvi|tortilj/i,'snack'],[/pekar|bakery|hljeb|pecivo|burek/i,'bakery'],
 [/slasti|slatk|torte|kola[cč]|sladoled/i,'sweets'],[/biljo|herb|[cč]aj(evi|nic)|zdrava hrana/i,'herbs'],[/apotek|pharm|ljekarn/i,'pharmacy'],[/caff?e|kafe|kafi[cć]|espresso|coffee|sokovi|bar\b|pub\b/i,'cafe'],
 [/zlat(ar|n)|juvel|nakit|gold|sat(ov)?i\b/i,'jewel'],[/opti[kc]|nao[cč]al/i,'optic'],[/frizer|salon|hair|beauty|kozmeti[cč]|nokt/i,'salon'],[/bank|sparkasse|raiffeis|unicredit|intesa|osigur|kredit/i,'bank'],[/mozzart|kladion|lutrij|premier|bet\b|williams/i,'bet'],
 [/notar|advokat|odvjet|agenc|biro|geodet|ured|turist|auto[ -]?[sš]kol|usluge|media|atm\b/i,'office'],[/mobi|gsm|phone|tel(e|\b)|mytech|skytec|elektro|kompjut|computer|tehno|servis/i,'phones'],[/obu[cć]|cipel|shoe|leptir/i,'shoes'],
 [/knji[zž]|papir|[sš]kolsk|grafik|print|kopir|art\b/i,'stationery'],[/cvije|flower|cvje[cć]/i,'flowers'],[/bicikl|bike|igra[cč]|djecij|dje[cč]ij/i,'bikes'],[/zavjes|tekstil|tepih|posteljin|eternal|home|namje[sš]t/i,'textile'],[/poklon|gift|sve za|bazar|suven/i,'gifts'],
 [/\bhame\b/i,'clothes'],[/market|bingo|prehran|mini|trgovin|samoposl|vo[cć]e|mesnic|jovo/i,'grocery'],[/butik|boutique|fashion|moda|sammy|semco|dilvin|bordo|adonis|number|lima|plus|m&m|jeans|wear|odje[cć]|tekst|alfadivit/i,'clothes'],
 [/ka[cć]a/i,'grill']]
// What stands in the shops of the street that show no name. Food needs a sign, so it is rare.
const NAMELESS=['clothes','gifts','shoes','office','salon','phones','grocery','stationery','textile','cafe','clothes','optic','flowers','bikes','gifts']
export const kindsIn=label=>[...new Set(WORDS.filter(([w])=>w.test(label||'')).map(w=>w[1]))]
export function shopKind(label,seed='0'){for(const [w,k] of WORDS)if(w.test(label||''))return k;return NAMELESS[floor(seeded('shop'+seed)()*NAMELESS.length)]}
// The names used by shopkit.js and by the older modules.
export const ALIAS={market:'grocery',boutique:'clothes',electro:'phones',books:'stationery',hatch:'grocery',restaurant:'grill',food:'snack',shop:'gifts',betting:'bet'}
export const KINDS=['grill','snack','doner','pizza','bakery','sweets','cafe','pharmacy','herbs','grocery','clothes','shoes','jewel','optic','phones','salon','bank','bet','office','stationery','flowers','bikes','textile','gifts','vacant']
export const FOOD=new Set(['grill','snack','doner','pizza','bakery','sweets','cafe'])

// ---- how they look -------------------------------------------------------------------------
// floor and walls [material,tint], low: panel up to 1.1 m, late: open in the evening.
const W=(mid,...t)=>[mid,t.length?t:ONE]
const STYLE={
 grill:{floor:W('tile_beige',116,92,74),wall:W('render_vanilla',134,126,120),low:W('wood_oak',108,92,80),lamp:'pendant',hex:0xffc98a,late:true},
 snack:{floor:W('tile_grey',104,104,106),wall:W('render_white',134,126,116),low:W('plastic_red',112,110,110),lamp:'both',hex:0xffe0b4,late:true},
 doner:{floor:W('tile_grey',116,112,108),wall:W('render_white',136,122,106),low:W('tile_white',120,120,120),lamp:'both',hex:0xffdcb0,late:true},
 pizza:{floor:W('tile_beige',120,104,90),wall:W('render_peach',128,120,112),low:W('wood_walnut'),lamp:'pendant',hex:0xffcb92,late:true},
 bakery:{floor:W('tile_beige'),wall:W('render_vanilla'),low:W('tile_white',140,134,122),lamp:'both',hex:0xffd9a4,late:true},
 sweets:{floor:W('tile_beige',132,120,116),wall:W('render_rose',140,136,134),low:W('plastic_white',146,130,126),lamp:'pendant',hex:0xffdcb4,late:true},
 cafe:{floor:W('wood_walnut',150,144,138),wall:W('render_sand',112,100,86),low:W('wood_walnut'),lamp:'pendant',hex:0xffbf7a,late:true},
 pharmacy:{floor:W('tile_white',122,124,124),wall:W('render_smooth_white'),lamp:'panel',hex:0xeef6ff,late:true},
 herbs:{floor:W('wood_oak'),wall:W('render_sand'),lamp:'spots',hex:0xffe2ba},
 grocery:{floor:W('tile_grey',150,146,138),wall:W('render_smooth_white'),lamp:'panel',hex:0xfaf6ea,late:true},
 clothes:{floor:W('wood_oak',138,128,116),wall:W('render_smooth_white',134,130,124),lamp:'spots',hex:0xffe6c4},
 shoes:{floor:W('wood_oak',120,110,100),wall:W('render_smooth_white'),lamp:'spots',hex:0xffe9cc},
 jewel:{floor:W('stone_marble',150,146,138),wall:W('render_sand',96,84,70),low:W('wood_walnut'),lamp:'spots',hex:0xffe0b0},
 optic:{floor:W('tile_white',132,130,124),wall:W('render_smooth_white'),lamp:'panel',hex:0xf2f6ff},
 phones:{floor:W('tile_grey',126,128,132),wall:W('render_smooth_white',124,126,130),lamp:'panel',hex:0xe8f1ff},
 salon:{floor:W('tile_grey',136,130,126),wall:W('render_lilac',142,136,136),lamp:'spots',hex:0xfff0da},
 bank:{floor:W('stone_granite_grey',160,158,152),wall:W('render_smooth_white'),low:W('wood_oak'),lamp:'panel',hex:0xf4f4ee},
 bet:{floor:W('tile_grey',96,98,104),wall:W('render_sky',80,86,100),lamp:'panel',hex:0xe6f0ff,late:true},
 office:{floor:W('wood_oak',150,146,138),wall:W('render_smooth_white'),lamp:'panel',hex:0xf6f2e6},
 stationery:{floor:W('tile_grey',140,136,130),wall:W('render_smooth_white'),lamp:'panel',hex:0xfaf6ea},
 flowers:{floor:W('tile_grey',110,108,104),wall:W('render_mint'),lamp:'spots',hex:0xfff2dc},
 bikes:{floor:W('concrete_smooth'),wall:W('render_smooth_white'),lamp:'panel',hex:0xf6f6f0},
 textile:{floor:W('wood_oak'),wall:W('render_vanilla',138,134,130),lamp:'spots',hex:0xffe6c6},
 gifts:{floor:W('wood_oak',142,134,124),wall:W('render_peach',138,134,130),lamp:'spots',hex:0xffe4c0},
 vacant:{floor:W('concrete_smooth',110,108,104),wall:W('render_grey',142,140,136),lamp:'none'}}
const GOLD=[150,116,58]

const SEATS=/^(dinerchair|cafechair|stool)$/,TABLES=/^(mealtable|cafetable|bar)$/
// o: {kind,a0,a1,D,H,door:{a,w}|null,seed,name}. F stands on the floor in the plane of the glass,
// d runs into the house, a to the left of somebody who looks in from the street.
export function windowRoom(m,F,o){
 const {a0,a1,D,H,seed}=o,kind=STYLE[o.kind]?o.kind:ALIAS[o.kind]||'gifts',S=STYLE[kind],w=a1-a0,mid=(a0+a1)/2,r=seeded(seed),lamps=[]
 const door=o.door||null,open=o.open||{},lane=a=>!!door&&abs(a-door.a)<.75
 // A piece that would stand in the wall, in the way of the door or in another piece is left out.
 const set=o.pieces=[],GAP=.035
 const put=(name,a,d,q=0,args=[],y=0)=>{
  const mark=m.mark(),G=sub(F,a,y,d,q);G.wall=!(q===2||q===0&&d<D-.5||abs(q)===1&&min(a-a0,a1-a)>.1);furniture[name](m,G,seeded(seed+name+a.toFixed(1)+d.toFixed(1)),...args)
  const b=m.bounds(mark,F),seat=SEATS.test(name)
  if(b[0]<a0-.012||b[3]>a1+.012||b[2]<-.012||b[5]>D+.012||b[1]<-.02||b[4]>H+.012||door&&b[1]<2&&b[0]<door.a+.42&&b[3]>door.a-.42&&b[2]<.98||set.some(p=>!(seat&&TABLES.test(p.name))&&b[0]<p.b[3]-GAP&&b[3]>p.b[0]+GAP&&b[1]<p.b[4]-GAP&&b[4]>p.b[1]+GAP&&b[2]<p.b[5]-GAP&&b[5]>p.b[2]+GAP)){m.back(mark);(o.left??=[]).push(name);return false}
  // Only for sealed shop interiors seen through one facade. Do this after
  // checking the bounds, so layout, paths and choice of props stay identical.
  if(o.front&&!open.low&&!open.high)m.trimBack?.(mark,F.D)
  set.push({name,b});return true
 }
 const lamp=(a,d,power=1.5,y=H-.18,radius=5.6)=>lamps.push({a,y,d,hex:S.hex,power:power*(S.late?1:.62),radius})
 // ---- shell
 const flat=(a,b,s,t,y,f,up)=>{const P=[F.P(a,y,t),F.P(b,y,t),F.P(b,y,s),F.P(a,y,s)];up?m.quad(...P,f[0],f[1],150):m.quad(...P.reverse(),f[0],f[1],150)}
 flat(a0,a1,0,D,0,S.floor,true);flat(a0,a1,0,D,H,W('render_smooth_white'),false)
 const tall=S.low?1.1:0,WALL=(p,q,y0,y1,f)=>m.quad(F.P(p[0],y0,p[1]),F.P(q[0],y0,q[1]),F.P(q[0],y1,q[1]),F.P(p[0],y1,p[1]),f[0],f[1],140)
 const steam=['grill','snack','doner','pizza','bakery'].includes(kind)
 // The wall beside and above the glass, seen by who looks in from the other street of a corner.
 if(o.front){const [f0,f1,head]=o.front;for(const [x,y,s,t] of [[a0,f0,0,H],[f1,a1,0,H],[f0,f1,head,H]])if(y-x>.02&&t-s>.02)m.quad(F.P(x,s,0),F.P(y,s,0),F.P(y,t,0),F.P(x,t,0),...S.wall,140)}
 // A second storefront can look into a corner unit. Do not seal it behind
 // a side wall, or leave its skirting and chair rail floating across the pane.
 const walls=[[[a1,D],[a0,D],1]]
 if(!open.low)walls.push([[a0,D],[a0,0],0])
 if(!open.high)walls.push([[a1,0],[a1,D],0])
 for(const [p,q,back] of walls){
  const f=back&&steam?W('tile_white',132,130,122):S.low,top=back&&steam?min(H-.4,2.1):tall
  if(f&&top)WALL(p,q,0,top,f);WALL(p,q,f?top:0,H,S.wall)
  const trim=(size,y0,y1,material,light)=>{
   const x=back?a0:p[0]===a0?a0:a1-size
   box(m,F,x,back?a1:x+size,y0,y1,back?D-size:0,D,material,ONE,light,back?'UBRL':'UFB')
  }
  trim(.018,0,.08,S.low?'wood_walnut':'wood_painted_white',110)
  if(S.low&&!(back&&steam))trim(back?.025:.022,tall-.02,tall+.025,'wood_walnut',130)
 }
 // ---- lamps, each one a thing that hangs there
 const emitters=[]
 const panels=(n,late=1)=>{
  const rows=D>3.4?2:1,half=min(.55,w*.42/n),depth=min(.11,D*.3)
  for(let j=0;j<rows;j++)for(let i=0;i<n;i++){
   const a=a0+w*(i+.5)/n,d=rows>1?D*(.28+.44*j):D*.45,on=late||(i+j)%2===0
   box(m,F,a-half,a+half,H-.06,H-.004,d-depth,d+depth,{side:'plastic_white',under:on?'light_cool':'plastic_white'},ONE,230,'T')
   if(on)emitters.push({a,d,y:H-.1})
  }
 }
 const pendant=(a,d,low=1.85)=>{
  if(d<.16||d>D-.16||a<a0+.16||a>a1-.16||low+.2>H)return
  tube(m,F,a,low+.2,H,d,.006,'plastic_black',ONE,130,.006,4)
  tube(m,F,a,low,low+.2,d,.16,'paint_metal_black',kind==='sweets'?[255,220,214]:ONE,150,.05,12)
  // tube caps are opaque. The diffuser must protrude below the shade.
  tube(m,F,a,low-.014,low+.004,d,.075,'light_warm',ONE,240,.075,8)
  emitters.push({a,d,y:low-.04})
 }
 const spots=n=>{
  const d=min(1.1,D*.4)
  box(m,F,a0+.25,a1-.25,H-.05,H-.02,d-.02,d+.02,'plastic_black',ONE,150,'')
  for(let i=0;i<n;i++){
   const a=a0+.45+(w-.9)*(n>1?i/(n-1):.5)
   box(m,F,a-.05,a+.05,H-.2,H-.05,d-.02,d+.08,'plastic_black',ONE,150,'')
   box(m,F,a-.04,a+.04,H-.206,H-.2,d-.01,d+.07,'light_warm',ONE,250,'TRLFB')
   emitters.push({a,d:d+.03,y:H-.246})
  }
 }
 const across=max(1,round(w/2.3))
 if(S.lamp==='panel')panels(across,S.late);if(S.lamp==='both')panels(across);if(S.lamp==='spots')spots(max(2,round(w/1.1)))
 // Snap the existing light budget to actual bulbs after laying out the tables.
 const finish=()=>{
  if(S.lamp==='none')return lamps
  if(!emitters.length){
   // A shallow or narrow display may have no table for a pendant.
   const a=mid,d=min(.65,D*.42),x=min(.26,w*.36),z=min(.1,D*.24)
   box(m,F,a-x,a+x,H-.07,H-.005,d-z,d+z,{side:'paint_metal_black',under:'light_warm'},ONE,230,'T')
   emitters.push({a,d,y:H-.11})
  }
  const targets=lamps.splice(0)
  for(let i=0,n=w>6?2:1;i<n;i++)targets.push({a:a0+w*(i+.5)/n,d:min(1.5,D*.45),power:1.7*(S.late?1:.62),radius:5.6,hex:S.hex})
  for(const target of targets){
   if(!emitters.length)break
   let best=0,dist=Infinity
   for(let j=0;j<emitters.length;j++){
    const e=emitters[j],q=(e.a-target.a)**2+(e.d-target.d)**2
    if(q<dist){best=j;dist=q}
   }
   lamps.push({...target,...emitters.splice(best,1)[0]})
  }
  return lamps
 }
 // ---- rows along the walls. The first piece stands on the left hand of who looks in.
 const width=(name,args)=>/^(foodcounter|pastrycase|drugcounter|jewelcase|shopdesk)$/.test(name)&&args.length&&typeof args.at(-1)==='number'?args.at(-1):WIDE[name]||1
 const row=(list,d=D-.02,from=a0+.06,to=a1-.06)=>{
  const set=[];let free=to-from;for(const e of list){const [name,...args]=[].concat(e),l=width(name,args)+.04;if(l<=free){set.push([name,args,l]);free-=l}}
  if(FOOD.has(kind)&&set.length>1)[set[0],set[1]]=[set[1],set[0]] // the fire stands beside the counter, not behind it
  if(away>0)set.reverse()
  const gap=free/(set.length+1);let a=to-gap;for(const [name,args,l] of set){put(name,a-l/2,d,0,args);a-=l+gap}return set.length
 }
 // Side wall, k=1 the wall at a1. From the back to the front, leaves the window free.
 const side=(k,list,from=D-.5,to=.6)=>{if((k>0?open.high:open.low)||o.simple&&k!==away)return;let d=from;for(const e of list){const [name,...args]=[].concat(e),l=width(name,args)+.05;if(d-l<to)continue;put(name,k>0?a1-.01:a0+.01,d-l/2,k>0?-1:1,args);d-=l}return d}
 const repeat=(...list)=>Array.from({length:4},()=>list).flat()
 const has=name=>set.some(p=>p.name===name)
 const away=door&&door.a>mid?1:-1 // the side of the wall that is far from the entrance: 1 is a0
 const counterAt=(name,args,W,d)=>{const l=min(W,w-1.05);if(l<1.1)return null;const a=away>0?a0+l/2+.08:a1-l/2-.08;put(name,a,d,0,[...args,l]);return {a,l}}
 const board=(a,d,title,list,W)=>{const y=min(2.26,H-.7);if(y<1.85)return;put('menuboard',a,d-.12,0,[title,list,y,W]);for(const s of [-1,1])if(H-y>.66)box(m,F,a+s*W*.4-.006,a+s*W*.4+.006,y+.58,H,d-.15,d-.138,'plastic_black',ONE,130,'UT')}
 // Tables with chairs between the window and the counter.
 const tables=(d0,d1,what,{wood='wood_oak',seat=null,round:rnd=false,l=.8}={})=>{
  const n=floor((w-.1)/1.86),k=floor((d1-d0)/.95);if(n<1||k<1)return
  for(let j=0;j<min(k,3);j++)for(let i=0;i<n;i++){const a=a0+w*(i+.5)/n,d=d0+(d1-d0)*(j+.5)/k;if(door&&abs(a-door.a)<1.15&&(k<2||j===0||n>1))continue
   if(rnd){if(put('cafetable',a,d))for(const q of [1,-1])put('cafechair',a-q*.84,d,q)}else if(put('mealtable',a,d+.4,0,[what,l,wood])){for(const q of [1,-1])put('dinerchair',a-q*(l/2+.4),d+(q>0?.02:-.03),q,[wood,seat])}
   if(S.lamp!=='panel'&&S.lamp!=='spots')pendant(a,d)}
 }
 // The first free place: from the back to the window, first on the side away from the door.
 const seek=(name,args=[],q=0,ds=[D-.95,D-1.3,D-1.7],ins=[.55,.9,1.25,1.7,2.2,2.8])=>{for(const d of ds)for(const i of ins)for(const s of [away,-away]){const a=s>0?a0+i:a1-i;if(i<w-.4&&d>.3&&d<D&&put(name,a,d,q,args))return true}return false}
 const desk=(tint,W=1.4)=>seek('shopdesk',[tint,min(W,w-1.4)],0,[D-.95,D-1.25,D-1.6],[W/2+.1,W/2+.45,W/2+.8,W/2+1.2])
 const picture=(k,d,y=1.45)=>!(k>0?open.high:open.low)&&put('view',k>0?a1-.01:a0+.01,d,k>0?-1:1,[.8,.55,y])
 const service=(label='SAMO OSOBLJE',wood='wood_oak')=>['door',label,wood]
 if(D<1.15){ // hardly more than a display: one row along its back
  const thin={grill:['copperwall'],snack:['view'],doner:['view'],pizza:['view'],bakery:['bread'],sweets:['view'],cafe:['view'],pharmacy:['drawers'],herbs:['herbs'],grocery:['shelfwall'],clothes:['clotheswall'],shoes:['shoewall'],jewel:['goldwall'],optic:['opticwall'],phones:['phonewall'],salon:['view'],bank:['view'],bet:['betwall'],office:['view'],stationery:['stationery'],flowers:['gifts'],bikes:['gifts'],textile:['textiles'],gifts:['gifts'],vacant:[]}[kind]
  const free=!door?[a0,a1]:door.a-a0>a1-door.a?[a0,door.a-.44]:[door.a+.44,a1]
  row(repeat(...(D>.42||kind==='jewel'||kind==='phones')&&thin.length?thin:['view']),D-.02,free[0]+.04,free[1]-.04);return finish()
 }
 const deep=D>=3.3,C=D-(D>=3?1.5:1.25) // where the back of a counter stands
 const n=ceil(w/2.4)
 if(kind==='grill'||kind==='snack'||kind==='doner'||kind==='pizza'){
  const what={grill:'cevapi',snack:'burger',doner:'burger',pizza:'pizza'}[kind],dish=DISHES[{grill:'cevapi',snack:'snack',doner:'doner',pizza:'pizza'}[kind]],title={grill:'ROŠTILJ',snack:'BRZA HRANA',doner:'DÖNER',pizza:'PIZZERIA'}[kind].replace('Ö','O')
  row(kind==='grill'?[['grill',H],['prep','cevapi'],'fridge',service('KUHINJA'),['prep','cevapi']]:kind==='pizza'?['oven',['prep','pizza'],'fridge',service('KUHINJA'),'coffeebar']:kind==='doner'?['doner',['fryline',H],service('KUHINJA'),'fridge','doner',['prep','snack']]:[['fryline',H],['prep','snack'],'fridge',service('KUHINJA'),['prep','snack']])
  const c=counterAt('foodcounter',[kind==='grill'?'grill':'snack'],w>7?3.6:2.8,C+.72-.36)
  if(c){board(c.a,C+.5,title,dish.map(([q,p])=>[q.replace('Ö','O'),p]),min(2.3,c.l));lamp(c.a,C+.4,1.1)}
  const front=C-.55
  if(front>1.35)tables(.35,front,what,{wood:kind==='snack'?'wood_oak':'wood_oak_dark',seat:kind==='grill'?'fabric_linen':null})
  else if(w>2.6)for(const s of [1,-1]){const a=s>0?a0+w*.27:a1-w*.27;if(!lane(a)&&(!door||abs(a-door.a)>1.2))put('windowbar',a,.08,2,[min(1.5,w*.42),what])}
  if(kind==='grill'){if(!open.low)put('copperwall',a0+.01,min(D-1.6,1.7),1);if(!open.high)put('copperwall',a1-.01,min(D-1.6,1.7),-1)}else for(const k of [1,-1])picture(k,min(D-1.7,1.5))
 }else if(kind==='bakery'){
  row(['bread',...n>1&&D>2.7?['oven']:[],'bread',service('PEKARA'),...n>2?['trolley','bread']:[]]);const c=counterAt('pastrycase',['pekara'],w>6?4.4:3.2,C+.36)
  if(c){board(c.a,C+.55,'PEKARA',DISHES.pekara,min(2.1,c.l));for(let i=0,k=max(1,round(c.l/1.1));i<k;i++)pendant(c.a-c.l/2+c.l*(i+.5)/k,C-.05,2.0)}
  if(C>1.9&&w>4)tables(.3,C-.6,'nothing',{round:true});for(const k of [1,-1])if(D>2.4)picture(k,1.2)
 }else if(kind==='sweets'){
  row(['backbar',service('KUHINJA'),'coffeebar','fridge']);const c=counterAt('pastrycase',['slatko'],w>6?3.6:2.6,C+.36);if(c){board(c.a,C+.5,'SLASTIČARNA',DISHES.slatko,min(2,c.l));lamp(c.a,C,1)}
  if(C>1.5)tables(.3,C-.5,'cake',{round:true});for(const k of [1,-1])picture(k,1.3)
 }else if(kind==='cafe'){
  row(['backbar','coffeebar',service('KUHINJA','wood_walnut'),'fridge'])
  const a=away>0?min(a1-1.76,a0+1.82):max(a0+1.76,a1-1.82)
  if(w>=3.9&&D>=2.6&&put('bar',a,C+.36)){for(let k=0;k<3;k++)put('stool',a-1+k*.95,C-.42);for(const s of [-.8,.8])pendant(a+s,C,1.95);lamp(a,C,1.1);if(D>3.4)board(a,C+.55,'KAFA',DISHES.cafe,1.7)}
  else{const c=counterAt('shopdesk',[[62,42,32]],2,C+.42);if(c){pendant(c.a,C+.1,1.95);board(c.a,C+.6,'KAFA',DISHES.cafe,min(1.6,c.l))}}
  if(C>1.7)tables(.3,C-.75,'nothing',{round:true});for(const k of [1,-1])picture(k,1.2)
 }else if(kind==='pharmacy'){
  row([...Array(max(1,floor((w-1.1)/2.44))).fill('drawers'),service('OSOBLJE','plastic_white'),'glasscase','glasscase']);counterAt('drugcounter',[],w>6?4.2:2.8,C+.3)
  side(away>0?1:-1,[['drawers','KOZMETIKA'],['drawers','VITAMINI']],D-.6,.5);if(D>3.6)side(away,[['drawers','ZA BEBE']],D-1.7,.3);if(w>4.4)seek('waiting',[2],2,[.06],[1.3,1.6,2]);if(w>4)put('scales',away>0?a0+.5:a1-.5,1.5,away>0?1:-1)
 }else if(kind==='herbs'){row([...Array(max(1,floor((w-1)/2.44))).fill('herbs'),service(),'cabinet']);counterAt('shopdesk',[[126,118,100]],2.2,C+.3);side(1,['herbs'],D-.5,.7);side(-1,['herbs'],D-.5,.7)
 }else if(kind==='grocery'){
  row(['shelfwall','fridge','shelfwall','smokes',service(),'fridge','shelfwall']);if(w>3.6&&D>2.6)put('till',away>0?a0+1.4:a1-1.4,D-1.15);side(away>0?1:-1,repeat('shelfwall'),D-.6,.5)
  for(let a=a0+2.2;a<a1-1.9&&D>3.6;a+=2)if(!lane(a+.4)&&!lane(a-.4))put('rack',a,min(D-1.7,2.1),1);if(w>5)put('fruitrack',mid+away*.4,1.1)
 }else if(kind==='clothes'){
  row([...Array(max(1,floor((w-1)/2.48))).fill('clotheswall'),service('KABINE','wood_painted_white'),'bagshelf']);for(const k of [1,-1])side(k,['clotheswall','clothesrail'],D-.55,.9)
  const k=max(1,floor(w/(o.simple?2.6:1.5)));for(let i=0;i<k;i++){const a=a0+w*(i+.5)/k;if(!lane(a))put('mannequin',a,.78)};if(D>2.9){if(w>4)put('foldtable',mid-away*.5,min(D-1.1,2.5));if(D>2.4&&w>2.8)desk([128,120,108])}
 }else if(kind==='shoes'){
  row(repeat('shoewall'));for(const k of [1,-1])side(k,['shoewall'],D-.45,.7);if(D>2.6){put('gymbench',mid,min(D-1.2,1.9));if(D>2.4&&w>2.8)desk([120,110,98])}for(let i=0,k=floor(w/1.6);i<k;i++){const a=a0+w*(i+.5)/k;if(!lane(a))put('bagshelf',a,.5)}
 }else if(kind==='jewel'){
  row(repeat('goldwall'));const k=max(1,floor((w-1)/1.64));for(let i=0;i<k;i++)put('jewelcase',a1-.9-i*1.64+(away>0?-1:0)*(w-k*1.64-.2),D-.95);for(let i=0;i<floor(w/1.7);i++){const a=a0+w*(i+.5)/floor(w/1.7);if(!lane(a))put('jewelcase',a,.68)}if(w>4)put('stool',mid,D-1.6)
 }else if(kind==='optic'){
  row([...Array(max(1,floor((w-1)/2.24))).fill('opticwall'),service('ORDINACIJA','wood_painted_white')]);for(const k of [1,-1])side(k,['opticwall'],D-.4,.6);if(D>2.6)put('officedesk',mid+away*.3,D-.9);if(w>3.4)put('jewelcase',away>0?a0+1:a1-1,.7)
 }else if(kind==='phones'){
  row([...Array(max(1,floor((w-1)/2.04))).fill('phonewall').map((q,i)=>i%2?'tvwall':q),service('SERVIS','plastic_white')]);for(const k of [1,-1])side(k,['phonewall','tvwall'],D-.5,.7);if(D>2.6)for(let i=0,k=max(1,floor(w/2.4));i<k;i++){const a=a0+w*(i+.5)/k;if(!lane(a))put('phonetable',a,min(D-1.1,2))}if(D>2.4&&w>2.8)desk([70,82,104])
 }else if(kind==='salon'){
  row(repeat('mirrorseat').slice(0,max(1,floor((w-1.9)/1.1))).map(q=>q).concat(['hairwash','hairwash',service('WC','wood_painted_white')]));for(const k of [1,-1])side(k,['mirrorseat','mirrorseat','mirrorseat'],D-1.5,.7);if(w>3.2)seek('sofa',[],2,[.12],[1.1,1.4,1.8,2.2]);if(D>2.6)put('hooddryer',mid,D-1.7);if(D>2.4&&w>2.8)desk([140,120,128])
 }else if(kind==='bank'){
  const k=max(1,floor((w-.6)/3.06));row(['cabinet','cabinet',service('OSOBLJE'),'cabinet','cabinet','cabinet']);for(let i=0;i<k;i++)put('teller',a0+w*(i+.5)/k,C+.4);text(m,F,(o.name||'BANKA').slice(0,22),mid,min(2.3,H-.4),D-.012,.17,'wood_walnut');if(D>3)seek('waiting',[3],2,[.1],[1.4,1.8])||seek('waiting',[2],2,[.1],[1.1,1.4]);if(w>4)picture(-away,1.8)
 }else if(kind==='bet'){
  row(repeat('betwall'));if(D>2.6){const l=min(2.6,w-1.2);put('windowbar',mid+away*.2,1.9,0,[l,'nothing']);side(away>0?-1:1,['betwall'],D-.5,.6)}if(D>2.4&&w>2.8)desk([160,126,40])
 }else if(kind==='office'){
  const k=max(1,floor(w/2.5));row(repeat('cabinet').slice(0,3).concat([service('OSOBLJE'),'cabinet','cabinet','cabinet']));for(let i=0;i<k;i++){const a=a0+w*(i+.5)/k;if(!(lane(a)&&D<3.4))put('officedesk',a,D-.85)}for(const s of [1,-1])picture(s,D*.45);if(w>4.4&&D>3.2)seek('waiting',[2],2,[.08],[1.2,1.6])
 }else if(kind==='stationery'){row([...Array(max(1,floor((w-1)/2.24))).fill('stationery'),service()]);for(const k of [1,-1])side(k,['stationery','gifts'],D-.45,.6);if(D>2.4&&w>2.8)desk([112,124,138],2.2);seek('copier',[],0,[D-.6,D-1.1])
 }else if(kind==='flowers'){row(['gifts',service(),'shelfwall','gifts']);for(let i=0,k=floor(w/1.9);i<k;i++){const a=a0+w*(i+.5)/k;if(!lane(a))put('flowerstand',a,1.1)}if(!has('flowerstand'))seek('flowerstand',[],0,[1.1,1.9]);if(D>2.4&&w>2.8)desk([104,124,100],1.8)
 }else if(kind==='bikes'){row(['gifts','gifts',service('SERVIS'),'gifts','tools']);for(let i=0,k=max(1,floor(w/2.7));i<k;i++){const a=a0+w*(i+.5)/k;if(!lane(a)||w<4)put('bicycles',a,1.3)}if(!has('bicycles'))seek('bicycles',[],0,[1.9,2.3],[1.35,1.6,1.9]);if(D>2.4&&w>2.8)desk([120,110,90],1.8)
 }else if(kind==='textile'){row(repeat('textiles').slice(0,max(1,floor((w-.9)/2.04))).concat([service()]));for(const k of [1,-1])side(k,['textiles'],D-.6,.8);if(D>2.6&&w>3.4)put('foldtable',mid-away*.4,min(D-1.1,2.1));if(D>2.4&&w>2.8)desk([128,118,104])
 }else if(kind==='vacant'){put('vacant',mid,D-.1);row([service('OSOBLJE','wood_painted_white')],D-.02,a0+.1,a0+1.2)
 }else{row(repeat('gifts').slice(0,max(1,floor((w-.9)/2.04))).concat([service()]));for(const k of [1,-1])side(k,['gifts'],D-.5,.7);if(D>2.6&&w>3)put('gifttable',mid-away*.3,min(D-1.2,2));if(D>2.4&&w>2.8)desk([132,120,110])}
 if(kind!=='vacant'&&kind!=='flowers'&&w>2.6&&!o.simple)seek('plant',[],0,[.62,1.1],[.38])
 return finish()
}

// ---- from faces to meshes --------------------------------------------------------------------
// Which finish a material of the furniture has here and its colour. The set of finishes is small,
// so a house gets few meshes. The colours are those of engine/materials/library.json.
const BASE={block_clay:['wall',0xa5623f],awning_white:['cloth',0xd9d6cc],pvc_white:['plastic',0xdedcd5],wood_oak:['wood',0xa58058],wood_oak_dark:['wood',0x6b4a2e],wood_walnut:['wood',0x5a3d29],wood_pine_pale:['wood',0xc7a274],wood_mahogany:['wood',0x602f21],wood_planks:['wood',0x7d6348],wood_planks_dark:['wood',0x3f2d22],wood_painted_white:['plastic',0xd3cfc4],wood_painted_blue:['plastic',0x4d7590],
 plastic_white:['plastic',0xdcdad3],plastic_black:['plastic',0x232325],plastic_grey:['plastic',0x8d8f90],plastic_red:['plastic',0xa5302a],plastic_blue:['plastic',0x2f649b],plastic_green:['plastic',0x3a7048],plastic_yellow:['plastic',0xd5a92e],plastic_beige:['plastic',0xc9b893],plain_dark:['plastic',0x2a2a2b],rubber_black:['plastic',0x1f1f20],
 paint_metal_black:['plastic',0x1f2022],paint_metal_anthracite:['plastic',0x34373a],paint_metal_white:['plastic',0xd8d7d0],paint_metal_green:['plastic',0x2f5341],paint_metal_blue:['plastic',0x2a5b92],paint_metal_red:['plastic',0x9e2b26],paint_metal_grey:['plastic',0x85898b],paint_metal_cream:['plastic',0xd8cda9],paint_metal_yellow:['plastic',0xd3a52b],
 metal_stainless:['metal',0xb4b5b3],metal_aluminium:['metal',0xc6c8c9],metal_aluminium_dark:['metal',0x5b5f63],metal_iron:['metal',0x5a5856],metal_steel:['metal',0x9b9ea0],metal_brass:['metal',0xb48d47],metal_chrome:['chrome',0xc9cccd],mirror:['chrome',0xcfd2d2],
 tile_white:['tile',0xdad9d3],tile_grey:['tile',0x8d8c88],tile_beige:['tile',0xc4b193],tile_porcelain:['gloss',0x9a978f],stone_granite_dark:['gloss',0x3d3c3d],stone_granite_grey:['gloss',0x8c8c8c],stone_marble:['gloss',0xb9b3a8],stone_marble_white:['gloss',0xd9d7d2],glass_frosted:['gloss',0x9aa3a2],
 render_smooth_white:['wall',0xe8e5de],render_white:['wall',0xeae6dc],render_sand:['wall',0xd0bf9c],render_vanilla:['wall',0xead9a2],render_sky:['wall',0x97b1c1],render_rose:['wall',0xc9a196],render_peach:['wall',0xdfb798],render_mint:['wall',0xb4c8b2],render_lilac:['wall',0xb9aebf],render_grey:['wall',0x9f9d96],render_pistachio:['wall',0xb8c290],concrete_smooth:['wall',0xa9a69f],concrete_floor:['wall',0x74726d],terrazzo:['wall',0xa39d92],brick_facing:['wall',0x9a5f48],
 fabric_linen:['cloth',0xc0b59d],fabric_grey:['cloth',0x6d6d70],fabric_curtain:['cloth',0xd5cfc2],fabric_blue:['cloth',0x3b4a63],velvet_black:['cloth',0x222124],velvet_blue:['cloth',0x26324f],
 light_warm:['warm',0xffffff],light_cool:['cool',0xffffff],light_amber:['amber',0xffffff],light_green:['green',0xffffff],light_red:['amber',0xffffff]}
const lin=v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4,shade=new Map()
function colour(mid,tint){
 const k=mid+tint;let c=shade.get(k);if(c)return c
 const [set,hex]=BASE[mid]||['plastic',0x999999],t=/^light_/.test(mid)?ONE:tint
 c={set,rgb:[hex>>16&255,hex>>8&255,hex&255].map((v,i)=>min(1,lin(v/255)*t[i]/128))};shade.set(k,c);return c
}
export function roomMesher(){
 const bags=new Map(),of=k=>{let b=bags.get(k);if(!b)bags.set(k,b={p:[],n:[],c:[],uv:[],i:[]});return b}
 const vert=(b,p,n,c)=>{b.p.push(p[0],p[1],p[2]);b.n.push(n[0],n[1],n[2]);b.c.push(c[0],c[1],c[2]);const h=hypot(n[0],n[2]);if(h<.5)b.uv.push(p[0],p[2]);else b.uv.push((n[2]*p[0]-n[0]*p[2])/h,p[1])}
 const plain=(a,b,c)=>{const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=hypot(...n)||1;return n.map(q=>q/l)}
 const m={lite:true,bags,count:0}
 // Where a piece begins, the room it takes in the frame F, and how to take it away again.
 m.mark=()=>[m.count,new Map([...bags].map(([k,b])=>[k,[b.p.length,b.i.length]]))]
 m.bounds=([,at],F)=>{
  const o=F.P(0,0,0),x=F.N(1,0,0),z=F.N(0,0,1),r=[1e9,1e9,1e9,-1e9,-1e9,-1e9]
  for(const [k,b] of bags)for(let i=at.get(k)?.[0]||0;i<b.p.length;i+=3){const u=b.p[i]-o[0],v=b.p[i+1]-o[1],w=b.p[i+2]-o[2],q=[u*x[0]+w*x[2],v,u*z[0]+w*z[2]];for(let c=0;c<3;c++){r[c]=min(r[c],q[c]);r[c+3]=max(r[c+3],q[c])}}
  return r
 }
 m.back=([n,at])=>{m.count=n;for(const [k,b] of bags){const [v,i]=at.get(k)||[0,0];b.p.length=b.n.length=b.c.length=v;b.uv.length=v/3*2;b.i.length=i}}
 const four=(k,rgb,q)=>{const b=of(k),n=plain(q[0],q[1],q[2]),s=b.p.length/3;for(const p of q)vert(b,p,n,rgb);b.i.push(s,s+1,s+2,s,s+2,s+3);m.count+=2}
 m.quad=(a,b,c,d,mid,tint=ONE)=>{const {set,rgb}=colour(mid,tint);four(set,rgb,[a,b,c,d])}
 m.face=(a,b,c,mid,tint=ONE,open,n=null)=>{const {set,rgb}=colour(mid,tint),g=of(set),s=g.p.length/3,f=n||plain(a,b,c);[a,b,c].forEach((p,k)=>vert(g,p,Array.isArray(f[0])?f[k]:f,rgb));g.i.push(s,s+1,s+2);m.count++}
 // A one-sided quad facing exactly into the room can never face a camera
 // looking through its front window. Preserve glass, curved surfaces, corners
 // and all enterable rooms. Compact the vertex attributes along with indices.
 m.trimBack=([,at],D)=>{
  for(const [k,b] of bags){
   if(k==='pane')continue
   const [p0,i0]=at.get(k)||[0,0]
   let v=p0/3,j=i0
   for(let i=i0;i<b.i.length;){
    const s=b.i[i],quad=b.i[i+3]===s,count=quad?4:3,len=quad?6:3
    if(quad&&b.n[3*s]*D[0]+b.n[3*s+2]*D[2]>1-1e-10){m.count-=2;i+=len;continue}
    if(v!==s){
     b.p.copyWithin(3*v,3*s,3*(s+count))
     b.n.copyWithin(3*v,3*s,3*(s+count))
     b.c.copyWithin(3*v,3*s,3*(s+count))
     b.uv.copyWithin(2*v,2*s,2*(s+count))
     for(let q=0;q<len;q++)b.i[j+q]=b.i[i+q]-s+v
    }
    v+=count;j+=len;i+=len
   }
   b.i.length=j;b.p.length=b.n.length=b.c.length=v*3;b.uv.length=v*2
  }
 }
 m.pane=(a,b,c,d)=>four('pane',[.55,.62,.62],[a,b,c,d])
 return m
}
export const SETS=['wood','plastic','metal','chrome','tile','gloss','wall','cloth','warm','cool','amber','green','pane']
// One set of materials for all these rooms. Their name keeps the cook from taking them for outdoor ones.
const made=new WeakMap()
export function roomMaterials(city){
 const key=city.pbr||city;let M=made.get(key);if(M)return M
 const {T}=city,own=(name,o)=>new T.MeshStandardMaterial({name,vertexColors:true,...o})
 const scan=(set,name,o)=>{const m=city.pbr?.get?.(set,{scale:1.0007});if(!m)return own(name,o);m.name=name;m.vertexColors=true;m.color.setRGB(1,1,1);if(m.map)m.userData.streetBase??={value:1};return m}
 M={wood:scan('wood_natural','unutra drvo',{roughness:.6}),tile:scan('tile_porcelain','unutra keramika',{roughness:.35}),wall:scan('plaster_white','unutra zid',{roughness:.9}),cloth:own('unutra linen',{roughness:.92}),
  plastic:own('unutra plastic',{roughness:.5}),gloss:own('unutra plastic glatko',{roughness:.22}),metal:own('unutra stainless',{roughness:.34,metalness:.9}),chrome:own('unutra chrome',{roughness:.1,metalness:1}),
  warm:own('emissive unutra toplo',{color:0x2a2114,vertexColors:false,emissive:0xffc57a,emissiveIntensity:1.7}),cool:own('emissive unutra bijelo',{color:0x20242a,vertexColors:false,emissive:0xf0f4ff,emissiveIntensity:1.6}),amber:own('emissive unutra zar',{color:0x201008,vertexColors:false,emissive:0xff6a1c,emissiveIntensity:1.1}),green:own('emissive unutra zeleno',{color:0x06180c,vertexColors:false,emissive:0x2bd46a,emissiveIntensity:1.2}),
  pane:own('unutra glass',{roughness:.05,metalness:0,transparent:true,opacity:.16,depthWrite:false,side:T.DoubleSide})}
 for(const k in M)M[k].userData.street=true
 made.set(key,M);return M
}
// The room as a group of meshes in metres of the world, for modules that draw their own front.
export function roomMeshes(city,m,name,x0=0,z0=0){
 const {T}=city,M=roomMaterials(city),g=new T.Group();g.name=name
 for(const [k,b] of m.bags){
  if(x0||z0)for(let i=0;i<b.p.length;i+=3){b.p[i]-=x0;b.p[i+2]-=z0}
  const q=new T.BufferGeometry();for(const [n,a,s] of [['position',b.p,3],['normal',b.n,3],['color',b.c,3],['uv',b.uv,2]])q.setAttribute(n,new T.Float32BufferAttribute(a,s))
  q.setIndex(b.i);q.computeBoundingSphere();const o=new T.Mesh(q,M[k]);o.name='Soba · '+k;o.userData.street=true;o.receiveShadow=k!=='pane';if(M[k].userData.streetBase)o.onBeforeRender=()=>measure(M[k]);g.add(o)
 }
 return g
}
// Frame of a room behind a front at (x,z), floor y, outward normal (nx,nz).
export const roomFrame=(x,y,z,nx,nz)=>frame({x,y,z,nx:-nx,nz:-nz})
export const lampAt=(F,l)=>{const [x,y,z]=F.P(l.a,l.y,l.d);return {x,y,z}}
