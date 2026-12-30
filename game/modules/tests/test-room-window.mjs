// Rooms behind shop windows: every trade in every usual size is furnished with what belongs there,
// nothing stands in a wall, in the door or in another piece, the lamps hang where light comes from.
import assert from 'node:assert/strict'
import {windowRoom,roomMesher,roomFrame,shopKind,KINDS,FOOD,SETS,ALIAS} from './room-window.js'
const BOOKS=/shelfwall|stationery|library|gifts/
const MUST={grill:/grill/,snack:/fryline/,doner:/doner/,pizza:/oven/,bakery:/bread/,sweets:/pastrycase/,cafe:/backbar|coffeebar/,pharmacy:/drawers/,herbs:/herbs/,grocery:/shelfwall|fridge/,clothes:/clothes/,shoes:/shoewall/,jewel:/jewelcase|goldwall/,optic:/opticwall/,phones:/phonewall/,salon:/mirrorseat/,bank:/teller|cabinet/,bet:/betwall/,office:/officedesk/,stationery:/stationery/,flowers:/flowerstand/,bikes:/bicycles/,textile:/textiles/,gifts:/gifts/,vacant:/vacant/}
const show=process.argv.includes('--list');let most=0,sum=0,n=0
for(const kind of KINDS)for(const [w,D,H] of [[2.6,3,2.6],[3.4,4.2,2.9],[4.6,4.2,3],[6,5.1,3.1],[9,5.1,3.3],[5,2,2.7],[4,.7,2.8]])for(const door of [null,'left','right']){
 const m=roomMesher(),F=roomFrame(10,2,20,.6,-.8),o={kind,a0:-w/2,a1:w/2,D,H,seed:kind+w,door:door&&{a:door==='left'?w/2-.65:.65-w/2,w:1}}
 const lamps=windowRoom(m,F,o),names=o.pieces.map(p=>p.name)
 const say=`${kind} ${w}x${D}x${H} ${door}`
 if(show&&door==='right')console.log(say.padEnd(26),String(m.count).padStart(5),names.join(' '),'| left out',(o.left||[]).join(' '))
 for(const [k,b] of m.bags){assert(SETS.includes(k),k);assert(b.p.every(Number.isFinite)&&b.c.every(v=>v>=0&&v<=1),say);assert.equal(b.p.length/3*2,b.uv.length);assert(b.i.every(i=>i<b.p.length/3),say)}
 const [a,,d,A,Y,d1]=m.bounds([0,new Map()],F);assert(a>-w/2-.02&&A<w/2+.02&&d>-.02&&d1<D+.02&&Y<H+.02,say+' outside')
 if(D>2.5&&w>3)assert(MUST[kind].test(names.join(' ')),say+': '+names)
 if(D>2.5&&w>4)assert(kind==='vacant'||names.length>=(/grocery|bet|flowers|bikes/.test(kind)?3:4),say+' looks empty: '+names)
 if(FOOD.has(kind)&&D>1.2)assert(!names.some(q=>BOOKS.test(q)),say+' has shelves of a shop: '+names)
 assert(kind==='vacant'||D<1.15||lamps.length,say+' dark')
 for(const l of lamps){
  assert(l.a>-w/2&&l.a<w/2&&l.d>0&&l.d<D&&l.y<H,say)
  const [x,y,z]=F.P(l.a,l.y,l.d)
  assert(['warm','cool'].some(key=>{
   const b=m.bags.get(key)
   if(!b)return false
   for(let i=0;i<b.i.length;i+=3){
    const v=b.i.slice(i,i+3).map(j=>j*3)
    if(!v.every(j=>b.p[j+1]>y&&b.p[j+1]<y+.06&&b.n[j+1]<-.99))continue
    if(Math.hypot(...[0,2].map(axis=>v.reduce((sum,j)=>sum+b.p[j+axis]/3,0)-(axis?z:x)))<.23)return true
   }
   return false
  }),say+' light missing a downward facing diffuser')
 }
 most=Math.max(most,m.count);sum+=m.count;n++
}
assert(most<11000,most+' triangles')
assert.equal(shopKind('ELVISA TREND'),'textile')
assert.equal(shopKind('HAME'),'clothes')
assert.equal(shopKind('FAST FOOD HAME'),'snack')
assert.equal(shopKind('Fast Food Jovo'),'snack')
for(const open of [{},{low:true},{high:true},{low:true,high:true}]){
 const m=roomMesher(),F=roomFrame(0,0,0,0,-1)
 const lamps=windowRoom(m,F,{kind:'cafe',open,a0:-2,a1:2,D:.75,H:2.8,seed:'corner'})
 for(const [x,skip] of [[-2,open.low],[2,open.high]]){
  // Inspect the actual mesh, including the low wood trim, rather than a flag.
  let wall=false,rail=false
  for(const b of m.bags.values())for(let i=0;i<b.i.length;i+=3){
   const I=b.i.slice(i,i+3).map(v=>v*3)
   if(!I.every(j=>Math.abs(b.p[j]-x)<.025))continue
   const depths=I.map(j=>b.p[j+2])
   if(Math.max(...depths)-Math.min(...depths)<.7)continue
   if(I.some(j=>b.p[j+1]>1.5))wall=true
   else rail=true
  }
  assert.equal(wall,!skip,'opaque partition at a glazed corner')
  assert.equal(rail,!skip,'floating rail at a glazed corner')
 }
 assert.equal(lamps.length,1)
 assert(m.bags.get('warm')?.p.length>0,'even shallow displays have a luminaire')
}
for(const [sign,kind] of [['ĆEVABDŽINICA BULEVAR','grill'],['Baščaršija','grill'],['NEW SNACK','snack'],['PEKARA','bakery'],['APOTEKA IBN SINA','pharmacy'],['Cafe bar','cafe'],['SLATKI','sweets'],['Saray döner','doner'],['MOZZART','bet'],['KNJIŽARA','stationery'],['INTESA SANPAOLO BANKA','bank'],['ZLATARNA NIKA','jewel'],['FRIZERSKI SALON','salon'],['dilVin','clothes'],['BILJOTEKA','herbs']])assert.equal(shopKind(sign),kind,sign)
for(let i=0;i<300;i++)assert(!['grill','snack','bakery'].includes(shopKind('',String(i))))
for(const k in ALIAS)assert(KINDS.includes(ALIAS[k]))
console.log(`shop window rooms ok, ${KINDS.length} trades, ${sum/n|0} triangles on average, ${most} at most`)
