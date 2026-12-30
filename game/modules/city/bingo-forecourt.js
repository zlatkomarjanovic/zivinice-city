// Measured footprints, apron datum and approach in fuel.js, bingo-hifa.js.
// Equipment placements are estimates. No extra enclosure across either drive.
import {builder} from './centre-build.js'
import {sites} from './fuel.js'
import {HIFA_STATION,pumps,shop} from './bingo-hifa.js'
import {HIFA} from './bingo-levels.js'
import {hifaFinish} from './hifa-finish.js'

const coal=0x272a2c,steel=0xa1a7a7,silver=0xd8d8ce,red=0xc82b36
const stock=[0x267687,0x78a441,0xd0992c,0xaf3931,0x255a94,0x5e6271]
// Shop display rack. Four levels of moulded bottles in independent cradles.
function supplies(F,color,tag){
 F.box('metal',-.586,.586,-.094,.119,0,.44,coal)
 F.box('metal',-.56,.56,.116,1.89,0,.046,steel)
 for(const u of [-.55,.55]){
  F.box('metal',u-.017,u+.017,.07,1.87,.038,.43,coal)
  F.box('metal',u-.032,u+.032,1.85,2.03,.027,.46,color)
 }
 for(let j=0;j<4;j++){
  const y=.113+j*.436
  F.box('metal',-.54,.54,y,y+.034,.035,.437,steel)
  F.box('metal',-.545,.545,y+.007,y+.052,.426,.451,color)
  for(let i=0;i<5;i++){
   const u=(i-2)*.207,col=stock[(i+2*j)%6],h=y+.291+.027*((i+j)%3)
   F.box('room',u-.083,u+.083,y+.034,h,.134,.36,col)
   F.box('room',u-.057,u+.057,h,h+.043,.157,.333,col)
   F.tube('metal',[[u-.025,h+.043,.24],[u-.025,h+.079,.24]],.036,coal,8)
   F.rect('room',u-.068,u+.068,y+.085,y+.213,.363,0xe5dbce)
   F.rect('room',u-.068,u+.068,y+.165,y+.209,.365,col)
   F.rect('room',u-.051,u+.027,y+.123,y+.137,.366,coal)
  }
 }
 F.box('metal',-.585,.585,1.823,2.036,.023,.472,color)
 F.text(tag,-.534,.534,1.864,1.993,.477,{px:42,bg:'#292b2a',fg:'#f7f2e4'})
 F.box('globe',-.472,.472,1.79,1.821,.375,.426,0xfff2da)
}
function cooler(F,color){
 F.box('metal',-.491,.491,-.09,2.14,0,.581,coal)
 F.box('metal',-.49,.49,1.85,2.153,.56,.654,color)
 F.text('HLADNA PIĆA',-.438,.438,1.942,2.072,.659,{px:48,fg:'#fff4e1'})
 F.rect('litB',-.435,.435,.208,1.835,.59,0x91a0a5)
 for(const u of [-.461,.461])F.box('metal',u-.026,u+.026,.203,1.861,.57,.802,steel)
 for(let j=0;j<5;j++){
  const y=.215+j*.32
  F.box('metal',-.451,.451,y,y+.021,.589,.797,steel)
  for(let i=0;i<7;i++){
   const x=(i-3)*.118,c=stock[(j+1)%6]
   F.tube('room',[[x,y+.025,.682],[x,y+.215,.682]],.047,c,8)
   F.tube('metal',[[x,y+.215,.682],[x,y+.224,.682]],.043,silver,8)
   F.rect('room',x-.03,x+.03,y+.107,y+.153,.73,0xf3e9d6)
  }
 }
 F.rect('glass',-.448,.448,.208,1.848,.786,0xaabac1)
 F.tube('metal',[[.39,.826,.791],[.39,.826,.854],[.39,1.426,.854],[.39,1.426,.791]],.014,steel,8)
 for(let j=0;j<4;j++)F.rect('metal',-.414,.414,.051+.038*j,.067+.038*j,.59,steel)
}
function bay(F,h,color,n,back=false){
 // Back-to-back suspended markers, deliberately no invented pump prices.
 if(!back){
  for(const u of [-.59,.59])F.tube('metal',[[u,h-.47,0],[u,h+.013,0]],.014,steel,6)
  F.box('metal',-.791,.791,h-.86,h-.423,-.077,.077,coal)
  F.box('metal',-.79,.79,h-.876,h-.828,-.082,.082,color)
  F.box('globe',-.56,.56,h-.894,h-.877,-.06,.06,0xffedd5)
 }
 F.text('0'+n,-.718,-.425,h-.775,h-.502,.082,{px:56})
 F.rect('metal',-.346,-.338,h-.779,h-.498,.082,silver)
 F.text('DIZEL   /   95',-.269,.69,h-.727,h-.56,.083,{px:40})
}
function wash(F,k,top){
 F.box('metal',-.48,.48,top-.438,top,-.09,.119,red)
 F.text('BOKS '+k,-.398,.397,top-.332,top-.097,.126,{px:48})
 F.tube('metal',[[-.23,top-1.117,-1.7],[-.23,top-1.179,-1.7],[-.23,top-1.179,-.53],[-.23,top-1.33,-.46]],.035,silver,10)
 // Hose from the overhead swivel down the wall to a holstered lance.
 F.tube('room',[[-.23,top-1.33,-.46],[-.35,3.28,-.52],[-.79,2.83,-.63],[-1.39,2.24,-.79],[-1.51,1.35,-.85],[-1.52,.91,-.82],[-1.46,.66,-.77],[-1.39,.63,-.75],[-1.31,.69,-.73],[-1.27,1.09,-.67]],.018,coal,7)
 F.bar('metal',[-1.27,1.064,-.67],[-1.247,1.391,-.68],.083,.096,red)
 F.tube('metal',[[-1.247,1.38,-.68],[-1.495,2.193,-.78]],.024,steel,8)
 F.box('metal',-1.61,-1.39,1.71,1.87,-.865,-.706,coal)
}
export function bingoForecourt(city,land=city.ground){
 const groups=[]
 for(const key of [4786179738,HIFA_STATION]){
  const site=sites.find(a=>a[0]===key)
  const [,,X,Z,a,name,,[sx,,face],,,lanes]=site
  const hp=key===HIFA_STATION,b=builder(city,name+' · oprema',{atlasWidth:512,atlasHeight:256}),c=Math.cos(a),s=Math.sin(a)
  b.root.userData.live=true
  b.root.position.set(X,0,Z);b.root.rotation.y=-a
  const world=(u,v)=>[X+c*u-s*v,Z+s*u+c*v]
  const floor=(u,v)=>(hp?city.ground:land)(...world(u,v))+(hp?.152:.123)
  const front=(u,v,y)=>b.front(u,-v,0,-1,y)
  const color=hp?0xcf1f3c:0x04613e
  const y=hp?floor((shop[0]+shop[1])/2,shop[3])+.02:floor(sx,face)
  for(const [u,cold] of (hp?[[-29.67,true],[-25.506,false]]:[[9.314,false],[17.136,false]])){
   const v=(hp?shop[3]:face)+.242,F=front(u,v,y)
   if(cold)cooler(F,color)
   else supplies(F,color,hp||u<14?'AUTO KOZMETIKA':'MOTORNA ULJA')
   for(const du of [-.29,.29])city.D.circles?.push([...world(u+du,v+(cold?.4:.22)),cold?.364:.318])
  }
  const h=hp?city.ground(X,Z)+5.95:Math.max(...lanes.map(v=>floor(.5,v)))+5.083
  const bays=hp?[...pumps,[-21.9,28.2]]:lanes.map(v=>[.828,v])
  bays.forEach(([u,v],i)=>{
   bay(front(u,v,0),h,color,i+1)
   bay(b.front(u,-v,0,1,0),h,color,i+1,true)
  })
  if(hp){
   const [u,,v]=HIFA.wash
   for(const [i,x] of [2.65,7.325].entries())wash(b.front(u,-v-x,-1,0,floor(u,v)),i+1,city.ground(X,Z)+5.3-floor(u,v))
  }
  b.finish()
  const [x,z]=hp?world(-32,36):world(8,0)
  groups.push({x,z,root:b.root,station:hp?hifaFinish(city):null})
 }
 return {groups,tick(x,z,alt=0){
  for(const g of groups){
   const d=(x-g.x)**2+(z-g.z)**2+alt*alt
   g.root.visible=d<109*109
   if(g.station)g.station.visible=d<165*165
  }
 }}
}
