import {sekaAtelier} from './seka-atelier.js'
import {monteBuilding} from './monte.js'
import {livingBeds} from './court-garden.js'
import {courtGround} from './court-ground.js'
import {courtS,courtV} from './sebilj-site.js'
import {fittings} from './square-kit.js'
import {gardenYaw} from './civic-garden.js'
import {parkFountain} from './park-fountain.js'
import {site,angle} from './mosque-shell.js'
const A=Math.atan2(6.78,2.61),C=Math.cos(A),S=Math.sin(A)
const walk=(s,v)=>[94.635+s*C+v*S,-437.2+s*S-v*C]
const ivory=0xe4ddce,iron=0x303438,oak=0x98623b
const flowers=[0xe7477e,0xff806a,0xfff5d9,0xbb82d5,0xa41c40,0xffdfae,0xf6b4be]
export function centreSquare(city){
 const {T,scene,D,ground,kit}=city
 const sites=[],places=[]
 let seed=931
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const group=(name,x,z,yaw=0,off=.29,range=110)=>{
  const g=fittings(T,scene,name,x,ground(x,z)+off,z,yaw)
  const xy=(u,v)=>[x+u*Math.cos(yaw)+v*Math.sin(yaw),z-u*Math.sin(yaw)+v*Math.cos(yaw)]
  g.at=xy
  g.block=(u,v,r)=>D.circles.push([...xy(u,v),r])
  g.position=(u,v,y=0)=>{const [x,z]=xy(u,v);return [x,g.root.position.y+y,z]}
  sites.push([g.root,x,z,range])
  return g
 }
 const plant=(name,rows,range=125)=>{
  if(kit?.has(name)){
   const field=kit.field(name,rows,{cell:28,near:[25,57],far:range,shadowFar:38,placed:true})
   scene.add(field.group)
  }
 }
 function bench(g,u,v){
  const {box,metal}=g
  for(let i=-2;i<=2;i++)box(u,.434,v+.095*i,1.813,.063,.082,i%2?oak:0x895437)
  for(let i=0;i<3;i++)box(u,.582+.123*i,v-.225-.019*i,1.81,.105,.062,oak,0,-.146)
  for(const k of [-1,1]){
   const t=u+.771*k
   for(const q of [-1,1])metal(t,.01,v+q*.176,.056,.435,.057,iron)
   metal(t,.39,v,.061,.064,.54,iron)
   metal(t,.41,v-.28,.049,.531,.047,iron,0,-.14)
   metal(t,.585,v,.059,.047,.474,iron)
   metal(t,.441,v+.205,.049,.162,.046,iron)
   g.block(u+.5*k,v,.33)
  }
 }
 function bloom(g,x,y,z,scale,col){
  for(let j=0;j<6;j++){
   const a=j*1.047
   const u=x+.04*scale*Math.cos(a),v=z+.04*scale*Math.sin(a)
   g.leaf(u,y,v,.074*scale,.054*scale,.061*scale,col,a,.4)
  }
  g.leaf(x,y+.012*scale,z,.055*scale,.057*scale,.055*scale,0xffc850)
 }
 // Customer correction: inside the wide setback of way 238953781.
 // Back wall [129.59,-257.87] to [140.20,-261.63], west return 9.57 m.
 const seka=group('Cvjećara Seka',134.895,-259.75,Math.atan2(3.76,10.61)-Math.PI,.188,82)
 {
  const g=seka,{box,metal,glow,post,label,part}=g
  const paint=0x26483d
  const atelier=sekaAtelier(T,scene,g)
  // Raised inset forecourt, the pavement and the drive stay unobstructed.
  box(0,-.204,3.73,10.88,.233,7.53,0xaba79e)
  for(let i=-4;i<=4;i++)for(let j=0;j<9;j++)
   box(i*1.2,.028,.425+j*.822,1.188,.026,.813,[0xb2afa8,0xbbb9b2,0xb9b6ac][(j*5+i+4)%3])
  // Sheltered forecourt. The glazing line is inside the 9.57 m return.
  box(0,.054,2.96,6.162,.052,4.181,0x896a4b)
  for(let i=0;i<28;i++)box((i-13.5)*.216,.106,2.966,.212,.023,4.104,i%4===1?0xb79069:0xc3a17b)
  box(0,.05,1.06,6.249,2.906,.179,0xe6dcc7)
  box(0,2.879,3.023,6.34,.161,4.398,ivory)
  for(let j=0;j<3;j++){
   const x=(j-1)*1.836
   metal(x,2.817,3.008,.061,.087,3.691,iron)
   for(let i=0;i<3;i++){
    post(x,2.708,1.72+i*1.273,.152,.184,.152,iron)
    glow(x,2.69,1.72+i*1.273,.133,.023,.133,0xffeac7)
   }
  }
  const pane=new T.MeshStandardMaterial({color:0xb3cfce,metalness:.17,roughness:.12,transparent:true,opacity:.186,side:T.DoubleSide,depthWrite:false})
  pane.forceSinglePass=true
  const solid=(x,v,w,d)=>D.blocks.push([[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>g.at(x+a*w*.5,v+b*d*.5)),0])
  function bouquet(x,y,v,height,c){
   part('pot',x,y,v,.223,.201,.223,0xb2ab92)
   for(let i=0;i<6;i++){
    const a=i*2.4,r=.145*Math.sqrt(i/6),h=height-.009*i
    const dx=r*Math.cos(a),dz=r*Math.sin(a)
    atelier.stem(x,y+.159,v,dx,h-.159,dz,.008)
    g.leaf(x+dx,y+h-.159,v+dz,.068,.152,.073,i%2?0x68853a:0x384c23,a,.75)
    atelier.cut(x+dx,y+h,v+dz,1.063,i===5?0xffecd9:c)
   }
  }
  for(const k of [-1,1]){
   box(k*3.072,.096,3.068,.171,2.821,4.089,0xdaceb2)
   solid(k*2.799,3.074,.744,4.053)
   solid(k*1.926,5.23,2.224,.512)
   box(k*1.934,.119,4.99,2.261,.236,.123,paint)
   g.mesh(new T.PlaneGeometry(2.147,2.04),pane,k*1.916,1.361,4.998)
   for(const i of [.813,1.924,3.031])metal(i*k,.131,5.011,.077,2.715,.089,paint)
   for(const y of [.341,2.345,2.749])metal(k*1.931,y,5.019,2.227,.067,.081,paint)
   for(const v of [1.547,3.01,4.411])metal(k*2.578,.125,v,.034,2.185,.038,iron)
   for(let j=0;j<4;j++){
    const y=.264+j*.536
    box(k*2.75,y,3,.482,.051,3.361,oak)
    for(let i=0;i<8;i++){
     const v=1.578+i*.416
     if(j===0||j===3){
      part('pot',k*2.71,y+.052,v,.331,.338,.331,[0xb7886a,0xecdab2,0x87a08e][i%3])
      post(k*2.71,y+.369,v,.354,.042,.354,ivory)
     }else bouquet(k*2.71,y+.056,v,.398,flowers[(i+3*j)%7])
    }
   }
  }
  // Till, wrapping and ribbon station.
  solid(1.479,3.193,1.871,.646)
  box(1.479,.127,3.193,1.871,.842,.646,paint)
  for(let j=0;j<28;j++)box(.61+j*.064,.173,3.533,.038,.737,.035,0x906441)
  box(1.479,.949,3.193,1.965,.072,.755,0xddcfb5)
  box(1.937,1.023,3.143,.383,.051,.281,iron)
  metal(1.937,1.046,3.143,.078,.221,.065,iron)
  box(1.937,1.174,3.127,.421,.251,.041,iron,0,.218)
  box(1.937,1.193,3.099,.393,.215,.018,0x618688,0,.218)
  bouquet(.785,1.024,3.216,.557,0xbb3867)
  for(let i=0;i<10;i++){
   const x=-2.262+i*.188,h=.722+.227*rand()
   post(x,.136,1.466,.153,h,.153,i%3?0xd2ba8c:0xe5dfd3)
   post(x,.134+h,1.466,.077,.006,.077,0x554533)
  }
  for(let j=0;j<3;j++){
   box(1.236,.881+j*.341,1.311,2.357,.031,.316,oak)
   for(let i=0;i<12;i++){
    const x=.216+i*.185
    post(x,.911+j*.341,1.337,.156,.162,.156,flowers[(i+j)%7])
    post(x,1.059+j*.341,1.337,.164,.021,.164,ivory)
   }
  }
  label('SEKA',-.987,1.943,1.174,2.213,.489,'#24453b','#e9dcc3')
  label('CVJEĆARA   SEKA',0,2.671,5.171,5.965,.53,'#224337','#fff0dc')
  box(0,2.374,5.085,6.291,.616,.161,paint)
  box(0,2.376,5.81,6.447,.082,1.633,0x44755e,0,.131)
  for(let i=-10;i<=10;i++){
   box(i*.305,2.091,6.604,.305,.204,.06,i%2?0x37634e:0x49705b)
   box(i*.305,2.112,6.643,.305,.021,.018,ivory)
  }
  for(const k of [-1,1]){
   metal(3.117*k,.02,6.481,.066,2.28,.066,paint)
   glow(k*1.78,2.265,5.677,1.921,.024,.095,0xffedc4)
   const mid=1.958*k
   for(let row=0;row<3;row++){
    const y=.353+.273*row,v=6.293-.3*row
    metal(mid,y,v,1.63,.04,.308,iron)
    for(const a of [-1,1])metal(mid+a*.768,0,v,.034,y,.044,iron)
    for(let j=0;j<5;j++){
     const x=mid+(j-2)*.316
     part('pot',x,y+.038,v,.238,.231,.238,0xb7b6a9)
     post(x,y+.241,v,.25,.028,.25,0xded8c9)
     const col=flowers[(j+row*2+(k===1?1:0))%7]
     for(let i=0;i<7;i++){
      const u=x+(rand()-.5)*.222,z=v+(rand()-.5)*.217
      const h=.349+rand()*.185
      g.leaf(u,y+.221,z,.073,h-.127,.082,i%2?0x3b6528:0x6d903e,i,rand()-.5)
      atelier.stem(x,y+.255,v,u-x,h-.255,z-v,.008)
      atelier.cut(u,y+h,z,.63+rand()*.554,col)
     }
    }
   }
   for(const a of [-1,1]){
    box(mid+a*.396,.055,6.352,.737,.239,.426,0xc0915a)
    for(let j=0;j<3;j++)box(mid+a*.396,.06+j*.091,6.581,.739,.073,.042,0xd4aa72)
    g.block(mid+a*.396,6.014,.527)
   }
  }
  // Roadside board of mos2.jpg: black with gold capitals, below it the yellow
  // green one of a lawyer. It faces those who come from the mosque. Only the
  // side of the street is known, the exact spot is an estimate.
  {
   const u=-5.18,v=5.95,turn=-Math.PI/2
   for(const k of [-1,1]){metal(u,-.05,v+k*1.36,.09,4.02,.09,0x2b2d2f);g.block(u,v+k*1.36,.13)}
   box(u,1.98,v,.07,1.96,2.92,0x141312)
   box(u,1.2,v,.05,.66,2.3,0x141312)
   label('CVJEĆARA',u-.041,3.46,v,2.6,.62,'#141312','#d9a94a',turn)
   label('←  SEKA',u-.041,2.86,v,2.2,.5,'#141312','#d9a94a',turn)
   label('ADVOKAT',u-.031,1.53,v,2.2,.5,'#c3c93a','#1c1d18',turn)
   for(let i=0;i<5;i++)for(let j=0;j<9;j++){
    const a=j*2.39996,r=.055*Math.sqrt(j)
    g.leaf(u-.05,2.28+r*Math.sin(a),v-1.12+i*.56+r*Math.cos(a),.012,.075,.075,j>6?0x4c6a34:flowers[(i+(j&1)*2)%7],0,0)
   }
  }
  const [x,z]=g.at(0,11.95)
  places.push(['Cvjećara Seka',x,z,Math.PI-Math.atan2(3.76,10.61),.044])
  D.florist={at:g.at,floor:g.root.position.y+.129,inside(x,z){
   const u=(x-134.895)*Math.cos(.34056)-(z+259.75)*Math.sin(.34056)
   const v=-(x-134.895)*Math.sin(.34056)-(z+259.75)*Math.cos(.34056)
   return Math.abs(u)<3.08&&v>=1&&v<=5.07
  }}
  places.push(['Seka · interijer',...g.at(-.238,4.397),Math.PI-.341+.335,-.101])
  g.finish()
  atelier.finish()
 }
 // The houses around the court are in merak.js and court-north.js.
 places.push(['Knjižara · Sebilj',...walk(57.2,-30.9),A-Math.PI/2,.066])
 const court=group('Sebilj · klupe',...walk(courtS,courtV),Math.PI-A,.286,130)
 D.courtBeds=[]
 D.courtSeats=[]
 const {box:slab,metal:ironwork}=court
 for(const k of [-1,1]){
  const side=4.59*k
  bench(court,side,-4.45)
  D.courtSeats.push([...court.position(side-.17,-4.4,0),A])
  court.post(k*5.975,0,-4.49,.428,.793,.428,0x37403c)
  for(let j=0;j<19;j++){
   const a=j*Math.PI*2/19
   slab(k*5.975+.215*Math.sin(a),.16,-4.49+.215*Math.cos(a),.051,.514,.019,j%2?oak:0x7c5540,a)
  }
  court.post(k*5.975,.764,-4.49,.461,.046,.461,iron)
  court.post(k*5.975,.811,-4.49,.254,.01,.254,0x20231e)
  court.block(k*5.975,-4.49,.231)
  for(const [x,z,w] of [[side,-5.383,3.26],[k*5.684,4.081,2.37]]){
   slab(x,-.18,z,w,.573,1.032,0xa6a59d)
   slab(x,.392,z,w-.121,.027,.933,0x4e4130)
   for(const q of [-1,1]){
    slab(x,.379,z+q*.513,w+.048,.102,.109,0xdddacf)
    slab(x+q*(w/2-.032),.379,z,.108,.102,.934,0xd1cfc6)
    ironwork(x,.241,z+q*.523,w,.022,.013,0x65635c)
   }
   for(let j=-1;j<=1;j++){
    court.block(x+j*w*.326,z,.548)
    D.courtBeds.push([...court.position(x+j*w*.294,z,.413),j===0?1.013:.841])
   }
  }
  // Slot drains sit flush with the slabs. Set each to the terrain height.
  for(let j=-6;j<=6;j++){
   const x=k*7.912,z=j*.826,h=ground(...court.at(x,z))+.285-court.root.position.y
   slab(x,h-.018,z,.142,.026,.819,0x555751)
   for(let i=-6;i<=6;i++)ironwork(x,h+.008,z+i*.058,.112,.006,.023,0x262c2d)
  }
 }
 court.finish()
 const floor=courtGround(city)
 const monte=monteBuilding(city)
 if(monte)places.push(...monte.places)
 // Raised planting beds and slatted seating at the turn in Walk01 08:54 and 09:30.
 const shrubs=[],trees=[],roses=[]
 for(const [p,v,len] of [[116.75,-8.64,5.82],[133.93,3.96,4.48]]){
  const bed=group('Žardinjera · Bulevar',...walk(p,v),-A,.29,112)
  const {box,leaf}=bed
  box(0,-.12,0,len,.635,2.372,0xb9b1a2)
  box(0,.524,0,len-.14,.057,2.217,0x483525)
  for(const k of [-1,1]){
   box(0,.48,k*1.182,len+.145,.106,.184,ivory)
   for(let i=0;i<3;i++)box(0,.41+.059*i,k*(1.275+i*.118),len,.067,.102,oak)
   for(const x of [-1.64,0,1.64])bed.block(x,k*.6,.81)
  }
  for(let i=0;i<110;i++){
   const x=(rand()-.5)*(len-.74),z=(rand()-.5)*1.811
   leaf(x,.55,z,.058,.14+rand()*.35,.065,rand()<.4?0x829442:0x536530,rand()*6,rand()-.5)
   if(i%3===0)bloom(bed,x,.82,z,1.04,i%2?0xb8513c:0xffd290)
  }
  trees.push([...bed.position(0,-.39,.551),p,.357])
  for(const k of [-1,1])roses.push([...bed.position(k*1.834,-.383,.552),k,.71])
  bed.finish()
 }
 // The stone profiles and the old water surface are from landmarks.py.
 // Keep the new moving skin just above the old plane, below the coping.
 const fountain=group('Park · česma',44,-289,0,0,194)
 {
  const {jets,drops}=parkFountain(T,scene,fountain,city.tex)
  sites.push([jets,44,-289,96],[drops,44,-289,35])
  if(!D.circles.some(([x,z])=>Math.hypot(x-44,z+289)<1))fountain.block(0,0,4.46)
  fountain.finish()
  places.push(['Fontana · park',44,-298.7,Math.PI,-.061])
 }
 // Between the angled return of 198669873 and its 3.6 m service road.
 const pocket=group('Iza Gradske uprave',38.3,-322,gardenYaw,.13,226)
 {
  const {box,metal,post}=pocket
  const dh=(u,v)=>ground(...pocket.at(u,v))+.182-pocket.root.position.y
  const onSoil=(u,v)=>pocket.position(u,v,dh(u,v)+.115)
  // The rear garden drops 21 cm across the plot. Follow the grade rather
  // than letting the south walk come through a single horizontal mesh.
  const slope=-.0113
  for(let i=-9;i<=9;i++){
   const y=dh(-1.76,i)
   box(-1.76,y-.164,i,8.807,.282,1.001,i%2?0x475329:0x4b592c,0,slope,-.003)
   for(const u of [-6.16,2.64])box(u,dh(u,i)-.056,i,.146,.219,.996,0xb4b3a9,0,slope)
  }
  for(const v of [-9.5,9.5])box(-1.76,dh(-1.76,v)-.052,v,8.96,.212,.146,0xb4b3a9,0,0,-.003)
  for(const v of [-6,0,6]){
   const [x,z]=pocket.at(3.061,v)
   const seat=group('Klupa · park',x,z,Math.PI/2+gardenYaw,.182,67)
   bench(seat,0,0);seat.finish()
   for(const i of [-1,1])shrubs.push([...onSoil(2.16,v+1.79*i),1.7,.94])
   post(3.086,dh(3.086,v+1.179),v+1.179,.34,.763,.34,iron)
   post(3.086,dh(3.086,v+1.179)+.746,v+1.179,.363,.05,.363,0x969e96)
   post(3.086,dh(3.086,v+1.179)+.794,v+1.179,.277,.01,.277,0x191919)
  }
  const rows=[]
  for(const [u,v,h] of [-4,.48].flatMap(u=>[-6.2,0,6.2].map(v=>[u,v,.74]))){
   rows.push([...onSoil(u,v),v,h])
   pocket.block(u,v,.22)
   for(let j=0;j<8;j++)roses.push([...onSoil(u+1.13*Math.sin(j*.785),v+1.13*Math.cos(j*.785)),j,.542])
  }
  if(kit?.has?.('tree_linden_a'))scene.add(kit.field('tree_linden_a',rows,{cell:64,near:[63,169],far:328,shadowFar:121,placed:true}).group)
  for(let i=0;i<890;i++){
   const x=rand()*8.19-5.81,z=rand()*17-8.5
   pocket.leaf(x,dh(x,z)+.107,z,.056,.073+.163*rand(),.038,i%3?0x4c602c:0x98a462,i,.4)
  }
  for(let j=0;j<6;j++){
   const v=j*.624-1.49
   for(const q of [-1,1])metal(4.03+q*.34,dh(4.03,v),v,.035,.708,.034,iron)
   metal(4.03,dh(4.03,v)+.693,v,.699,.032,.034,iron)
  }
  pocket.finish()
  places.push(['Iza Gradske uprave',...pocket.at(5.3,8.63),-.101,.015])
 }
 plant('tree_spruce_a',trees)
 plant('plant_hedge_1m',shrubs)
 plant('plant_rose_a',roses,56)
 const gardens=livingBeds(city)
 function tick(x,z,alt){
  gardens(x,z,alt)
  floor.tick(x,z)
  monte?.tick(x,z,alt)
  for(const [g,a,b,r] of sites){
   const d=(x-a)**2+(z-b)**2+alt**2
   g.visible=d<r*r
   if(g.visible&&g.userData.detail)g.userData.detail(d)
  }
  // The kit manager advances vegetation LOD in its regular visibility pass.
 }
 return {places,tick}
}
