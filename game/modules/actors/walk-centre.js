import {addFixture,addPost} from './fixture-lights.js'
import {corner,contacts,entry} from './tito-corner.js'
import {memorialDetail} from './city-memorial.js'
import {soften} from './soft-box.js'
import {bazaarFloor} from './landmark-sites.js'
import {lilyPark,parkHeight,LIFT,BUST,WILLOW,loc} from './lily-park.js'
import {plants} from './monument-plants.js'
// Reference sections 07:35 to 08:37, 12:58 to 14:29 and 27:35.
// All mesh and lettering are authored locally. Measurements are estimates.
import {boulevardStone,stoneUV} from './paving.js'
const {sin,cos,PI,hypot,abs,max}=Math
const Z=.346
const axis=(x,z,a)=>(u,v)=>[x+u*cos(a)+v*sin(a),z-u*sin(a)+v*cos(a)]
const road=axis(-59,-472,Z)
// At the fork the street follows the surveyed road edge back toward
// II ulica. A straight extension here enters the north wing of the hotel.
const forkAngle=Math.atan2(21.59,28.69),fork=axis(-5.64,-498.02,forkAngle)
// Timber booths. The film passes them after second 777 with the hotel behind them, so the
// row of four stands on the north side. The nearest was found from three cameras, the rest
// from one bearing each and the spacing. Before: [6.3,-4.87],[7,5.08],[12,5.08],[15.45,5.08],[25,5.08].
const sites=[[20,6.15],[23.3,-5.9],[26.8,-5.9],[35.4,-5.9],[45.5,-5.9]]
function boothRow(x,z){
 const u=(x+5.64)*cos(forkAngle)-(z+498.02)*sin(forkAngle)
 const v=(z+498.02)*cos(forkAngle)+(x+5.64)*sin(forkAngle)
 return u>2&&u<41&&v>2.6&&v<4.74||u>19&&u<49&&v< -3&&v> -7.2
}
// Measured path crossing in the city extract, confirmed by the local pin.
export const lily=[1,-415.91],azimuth=-Math.atan2(14.83,32.61)
// Alije Izetbegovića centreline (-40.17,-417.14) to (-22.97,-368.25).
// The emblem looks square at that street, as the owner confirmed and the film shows
// (bearing 252 measured, 251 for the street). Value before: streetFace-PI/4.
// Bust before: garden(9.1,6.5), looking to bearing 24. The film shows it at the end of
// its own path, looking north-west to the lily.
const garden=axis(...lily,azimuth),bust=garden(...BUST.at)
const toGarden=(x,z)=>[(x-1)*cos(azimuth)-(z+415.91)*sin(azimuth),(x-1)*sin(azimuth)+(z+415.91)*cos(azimuth)]
const normal=Math.atan2(38.19,-11.36)
export const stops=[1,-1].map(side=>({
 x:side>0?-512.5:-527.31-6.52*sin(normal),z:side>0?-862.5:-865-6.52*cos(normal),
 yaw:side>0?-PI/2:normal,name:side>0?'BANOVIĆI  ›  TUZLA':'TUZLA  ›  BANOVIĆI',side
}))
// Intersect the forecourt with the three street edges instead of extending
// the rectangular bus platform into the diagonal branch of II ulica.
const stopBoundary=[[-524.79,-871.83],[-519.7,-854.24],[-504.2,-855.1],[-504.2,-864.28],[-515.97,-872.65]]
function apron(x,z){
 if(x< -525||x> -504||z< -873||z> -854)return false
 return stopBoundary.every(([a,b],j)=>{
  const [u,v]=stopBoundary[(j+1)%stopBoundary.length]
  return (x-a)*(v-b)>=(z-b)*(u-a)
 })
}
const paperColumn=[19.1,20.56],bankBenches=[-11.34,-1.49,7.85,15.53]
const bankA=-1.2,bank=axis(-44.535,-509.835,bankA)
export const bankCars=[[-15.3,4.05],[-12.61,4.05],[-7.26,4.05],[.8,4.05],[8.85,4.05],[11.53,4.05],[14.22,4.05],[-10.1,14.38],[-7.4,14.38],[-4.7,14.38],[3.4,14.38],[6.1,14.38],[8.8,14.38]]
 .map(([u,v],i)=>[...bank(u,v),-bankA+(i%3===0?PI:0)])
// Steps of the Bezistan (landmark_bezistan.py): grey in front of the middle entrance,
// red brick in front of the shops and along both sides. The model stands on one level.
function bazaar(x,z){
 const floor=bazaarFloor(x,z)
 const c=cos(1.212),s=sin(1.212),u=(x-98.75)*c+(z+110.35)*s,v=(z+110.35)*c-(x-98.75)*s,d=v-18,e=abs(u)-7.02
 if(d>0&&d<1.59&&abs(u)<7.05)return u>-2.62&&u<2.92?max(floor,(d<.95?.45:d<1.27?.3:.15)-.1):d<.75?.35:max(floor,d<1.39?.125:0)
 return e>0&&e<1&&abs(v)<18?e<.4?.35:.125:bazaarFloor(x,z)
}
function near(x,z){
 if(abs(x-98.75)<22&&abs(z+110.35)<16)return bazaar(x,z)
 if(apron(x,z))return .211
 if(x> -92&&x< -30&&z< -423&&z> -548){
  const u=(x+44.535)*cos(bankA)-(z+509.835)*sin(bankA),v=(x+44.535)*sin(bankA)+(z+509.835)*cos(bankA)
  if(abs(u)<19&&v>=0&&v<=17.1)return v>6.82&&v<11.5?.139:.188
  if(abs(u)<20.4&&v>20.1&&v<23.74)return .219
  const front=entry(x,z);if(front)return front
 }
 if(abs(x+527)<19&&abs(z+865)<13){
  for(const p of stops){
   const u=(x-p.x)*cos(p.yaw)-(z-p.z)*sin(p.yaw),v=(x-p.x)*sin(p.yaw)+(z-p.z)*cos(p.yaw)
   if(p.side<0&&abs(u)<6.22&&v<2.93&&v> -1.17)return .233
  }
  if(abs(x+511.5)<1.4&&abs(z+857.5)<2.35)return .215
 }
 const u1=(x+528.305)*-.1457-(z+800.61)*.9893,v1=(x+528.305)*.9893-(z+800.61)*.1457
 if(abs(u1)<11.52&&v1>-.29&&v1<2.61)return .218
 const u=(x+59)*cos(Z)-(z+472)*sin(Z),v=(x+59)*sin(Z)+(z+472)*cos(Z)
 if(boothRow(x,z))return .207
 if(u>2&&u<39&&abs(v+1.04+.021*u)<4.83)return abs(v+1.04+.021*u)>2.65?.23:.132
 if(u>35&&u<46&&v< -4&&v> -40)return .213
 if(x> -21&&x<44&&z< -375&&z> -448){
  return parkHeight(...toGarden(x,z),0)
 }
 return 0
}
export function prepareWalkCentre(D){
 const [wx,wz]=garden(...WILLOW)
 D.trees=D.trees.filter(([x,z])=>hypot(x-wx,z-wz)>3.85&&!near(x,z)&&hypot(x-1,z+416)>7.9&&hypot(x-bust[0],z-bust[1])>2.55)
 for(const u of [-16.4,-6.1,3,12.7]){
  const [x,z]=bank(u,18.67)
  if(!D.trees.some(([a,b])=>hypot(a-x,b-z)<2))D.trees.push([x,z,9.6+.8*sin(u)])
 }
 const circles=[...[-.6,0,.6].map(d=>[...garden(...loc(3.5+d,7)),.36]),[...garden(...WILLOW),.42],[...garden(...loc(6.1,9.6)),.6],[...bank(...paperColumn),.58],
  ...bankBenches.flatMap(u=>[-.64,0,.64,1.57].map(t=>[...bank(u+t,20.43),t===1.57?.24:.34])),[...garden(-2.7,34),.63],...contacts,...[-1.12,0,1.12].map(t=>[-511.5,-857.5+t,1.24]),[-513.68,-856.64,.54],
  ...stops.flatMap(p=>(p.side>0?[-2,-1,0,1,2]:[-.85,0,.85]).map(u=>[...axis(p.x,p.z,p.yaw)(u,-.31),.42])),[...lily,2.2],[...bust,.48],...sites.map(([a,b])=>[...fork(a,b),1.23])]
 for(const p of circles)if(!D.circles.some(q=>q[0]===p[0]&&q[1]===p[1]))D.circles.push(p)
}
export function walkCentre(city){
 const {T,scene,ground,mats,kit,pbr}=city
 const groups=[],d=new T.Object3D(),color=new T.Color()
 const material=new T.MeshStandardMaterial({roughness:.79})
 const stone=new T.MeshStandardMaterial({...boulevardStone(T,mats),color:0x8f908c})
 const geometry=[new T.BoxGeometry(),new T.SphereGeometry(.5,20,14),new T.CylinderGeometry(.5,.5,1,18)]
 function area(name,x,z,range){
  const root=new T.Group(),batches=[[],[],[]]
  root.name=name;scene.add(root);groups.push({root,x,z,range})
  function frame(x,z,a,h=ground(x,z)+.21){
   const local=axis(x,z,a)
   function box(c,u,y,v,w,H,l,k=0,turn=0,tilt=0,pitch=0){
    const [X,V]=local(u,v)
    d.position.set(X,h+y,V);d.scale.set(w,H,l);d.rotation.set(pitch,a+turn,tilt,'YXZ');d.updateMatrix()
    batches[k].push([d.matrix.clone(),c])
   }
   function text(lines,ink,bg,u,y,v,w,b,reverse=false){
    const c=document.createElement('canvas');c.width=768;c.height=384
    const ctx=c.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,768,384)
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=ink
    ctx.font='bold '+Math.round(Math.min(288/lines.length,720*b/w))+'px Arial'
    for(let i=0;i<lines.length;i++)ctx.fillText(lines[i],384,192+(.5+i-lines.length/2)*300/lines.length,716)
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
    const m=new T.Mesh(new T.PlaneGeometry(w,b),new T.MeshStandardMaterial({map,roughness:.74}))
    const [X,V]=local(u,v);m.position.set(X,h+y,V);m.rotation.y=a+(reverse?PI:0);m.receiveShadow=true;root.add(m)
   }
   function slab(l,r,back,front,height,mat=stone){
    const edge=typeof front==='function'?front:null
    if(edge)front=Math.max(...Array.from({length:17},(_,i)=>edge(l+(r-l)*i/16)))
    if(front<back)[front,back]=[back,front]
    const p=[],uv=[],idx=[],n=Math.ceil((r-l)/2),m=Math.ceil((front-back)/2)
    for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
     const u=l+(r-l)*i/n
     const [x,z]=local(u,back+((edge?edge(u):front)-back)*j/m)
     const k=p.length/3
     p.push(x,ground(x,z)+height,z)
     uv.push(...(mat===stone?stoneUV(x,z):mat.userData.pbr?[x,z]:[x*.14,z*.14]))
     if(i&&j)idx.push(k-m-2,k-m-1,k,k-m-2,k,k-1)
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setIndex(idx);g.computeVertexNormals()
    const mesh=new T.Mesh(g,mat);mesh.receiveShadow=true;root.add(mesh)
   }
   return {box,text,slab,local,h}
  }
  function finish(){
   for(let k=0;k<3;k++){
    const items=batches[k]
    if(!items.length)continue
    const g=new T.InstancedMesh(geometry[k],material,items.length)
    items.forEach(([a,c],i)=>{g.setMatrixAt(i,a);g.setColorAt(i,color.setHex(c))})
    g.receiveShadow=g.castShadow=true;g.computeBoundingSphere();root.add(g);if(!k)soften(T,g,{ground})
   }
  }
  return {frame,root,finish}
 }
 {
  const {frame,root,finish}=area('Spomen-park · Ljiljan',1,-416,320)
  const iron=0x242930
  // Bench of the park: yellow boards between green cast sides.
  const bench=(u,v,turn)=>{
   const p=garden(u,v),seat=frame(...p,azimuth+turn,ground(...p)+LIFT).box
   for(const k of [-1,1]){
    for(const z of [-.178,.178])seat(0x1f6a45,k*.762,.261,z,.055,.409,.052)
    seat(0x1f6a45,k*.762,.554,-.225,.052,.935,.057)
    seat(0x1f6a45,k*.762,.653,0,.063,.044,.48)
    seat(0x1f6a45,k*.762,.539,.211,.046,.25,.048)
    seat(0x1f6a45,k*.762,.421,0,.087,.058,.504)
   }
   for(let j=0;j<4;j++)seat(0xd9c21c,0,.484,j*.115-.173,1.94,.045,.1)
   for(let j=0;j<2;j++)seat(0xd9c21c,0,.713+j*.17,-.166,1.94,.12,.04)
  }
  lilyPark({T,kit,ground,scene},root,garden,azimuth,lily,bench,plants)
const entry=frame(...garden(-2.7,34),azimuth)
  for(const u of [-.78,.78])entry.box(iron,u,.819,0,.058,2.092,.058)
  entry.box(0x414852,0,1.415,0,1.69,.93,.083)
  entry.text(['SPOMEN PARK','BOSANSKIH BRANILACA'],'#efefe6','#222b38',0,1.415,.046,1.61,.862)
 memorialDetail(T,root,garden,azimuth,ground,BUST)

  for(const [u,v] of [[-12,4],[5,14],[19,10],[16,-7],[-9,-5],[-6,21],[6,27]]){
   const [x,z]=garden(u,v)
   const name=v>10?'tree_linden_a':'tree_oak_a'
   if(kit.has(name))root.add(kit.field(name,[[x,ground(x,z),z,v,.83]],{near:[52,180],far:280,placed:true}).group)
  }

for(let i=1;i<7;i++){
   const side=i%2?1:-1
   const f=frame(...garden(side*2.8,8.9+i*3.86),azimuth-side*PI/2)
   for(let k=-1;k<2;k++)f.box(0xc99849,0,.461,k*.147,1.84,.062,.126)
   for(let k=0;k<3;k++)f.box(0xb08a4b,0,.66+k*.126,-.24,1.84,.108,.053)
   for(const side of [-.72,.72])f.box(0x2c5145,side,.463,-.178,.061,.94,.062)

  }
  // Globe lamps with paired arms along the central path.
  // The west, east and north arms had none, and none of them gave light (owner, 27 Dec 2026).
  // No lamp beside the bust in second 500.
  for(const [u,v] of [[-5.21,10.7],[-4.36,19],[4.36,19],[-4.36,32],[4.36,32],[-10,-2.6],[17,1.2],[25,3.9],[33,-2.4],[41,2.4],[-6.2,-9],[-.6,-14],[-4,-23],[1.6,-29]]){
   const [lx,lz]=garden(u,v),fixture=frame(lx,lz,azimuth)
   {const y=ground(lx,lz)+3.4;addFixture(scene,{x:lx,y,z:lz},0xffdfad,9,2.8);addPost(scene,{x:lx,y,z:lz})}
   fixture.box(iron,0,1.65,0,.092,3.35,.092,2)
   for(const [y,w,l] of [[.18,.27,.36],[.53,.191,.49],[.83,.226,.1],[2.91,.16,.142],[3.35,.15,.19]])
    fixture.box(iron,0,y,0,w,l,w,2)
   for(const k of [-1,1]){
    fixture.box(iron,k*.21,3.08,0,.5,.057,.059,0,0,k*.42)
    fixture.box(iron,k*.44,3.25,0,.167,.113,.167,2)
    fixture.box(0xffefd3,k*.44,3.46,0,.408,.396,.408,1)
   }
  }
  finish()
 }

 {
  const {frame,finish}=area('Alije Izetbegovića · poslovnica i bista',-47,-488,325)
  const f=frame(...bank(0,0),bankA),b=f.box
  const pearl=0xdddcd1,white=0xefeeea,navy=0x232548,glass=0x3a4950
  for(const [a,z] of [[0,6.82],[11.5,17.1]])f.slab(-19,19,a,z,.188)
  f.slab(-20.4,20.4,20.1,23.74,.219)
  for(const v of [4.06,14.31])for(let i=0;i<14;i++){
   const u=-16.65+i*2.687,[x,z]=bank(u,v)
   b(0xe4dfce,u,ground(x,z)+.196-f.h,v,.065,.012,4.88)
  }
  // Projecting bays and railings follow the west face of way 238952184.
  b(pearl,0,9.18,.209,38.21,12.84,.55)
  for(let row=0;row<5;row++)for(let i=0;i<10;i++){
   const u=(i-4.5)*3.782,y=3.06+row*2.51,wide=i%2===0||i===9
   const w=wide?3.48:1.98,v=wide?1.29:.53
   if(wide){
    b((row+i)%4?pearl:0xc2b8a7,u,y+.39,.84,w,.78,1.24)
    b(0x9a9a91,u,y+.81,1.39,w,.07,.31)
    b(white,u,y+2.426,.855,w,.164,1.28)
   }
   const open=wide&&(row+3*i)%5<2
   const shade=[0x586469,0x445058,0x838383,0x616e78,0x444649][(i*3+row)%5]
   b(open?0x615b52:shade,u,y+1.599,open?.523:v,w-.12,1.526,.112)
   if(!open){
    for(let k=0;k<=3;k++)b(white,u+(k-1.5)*(w-.125)/3,y+1.599,v+.071,.071,1.574,.063)
    for(const h of [.819,2.355])b(white,u,y+h,v+.08,w,.081,.105)
    if((row+i)%3===0)b(0xc0beb6,u,y+2.08,v+.067,w-.08,.492,.036)
   }else{
    for(let k=0;k<12;k++)b(0x686769,u-1.527+.278*k,y+1.01,1.402,.03,.35,.035)
    b(0x636763,u,y+1.19,1.402,w,.04,.046)
    if(row%2)b(0x506640,u-.81,y+1.01,1.341,.77,.37,.258,1)
   }
  }
  b(navy,4.3,1.441,.487,28.8,3.09,.286)
  for(let j=0;j<11;j++){
   const u=-17.02+3.39*j
   b(j===2||j===8?0x252927:j%2?glass:navy,u,1.236,.66,3.22,2.304,.104)
   b(0xbabbb3,u-1.64,1.42,.656,.149,2.85,.169)
   b(0x454845,u,3.004,.731,3.36,.116,.552)
   b(j<3?0x827f72:0x242738,u,2.607,1.037,3.409,.726,1.196)
   for(let k=0;k<4;k++)b(0x83888b,u,2.369+.158*k,1.654,3.37,.044,.065)
   b(0xc3c3ba,u,1.26,.75,.059,2.11,.059)
   if(j%2===0)b(white,u,1.85,.74,3.1,.058,.072)
  }
  for(const u of [-3.46,10.1,16.89])f.text(['◉ NLB Banka'],'#f5f5ed','#22213d',u,2.614,1.704,3.34,.707)
  for(const u of [-3.47,10.1]){
   b(0x858687,u-.76,1.108,.842,1.129,2.11,.18)
   b(0x242438,u-.76,1.108,.97,.93,1.94,.124)
   b(0x93baca,u-.76,1.328,1.04,.472,.318,.04)
   b(0xacaeb3,u-.76,1.011,1.092,.597,.073,.242)
  }
  f.text(['STAMBENI KREDITI'],'#e8e7ec','#272743',3.35,1.398,.802,2.83,.496)
  for(const u of [-16,-7,6,12,17])b(0xa7a494,u,.289,20.21,.41,.627,.41,2)
  // Recessed shopfront. The tenant and furnishing are illustrative.
  f.text(['C A F F E'],'#f1e4cc','#353937',-13.63,2.607,1.702,3.32,.68)
  for(const u of [-17.02,-13.63,-10.24]){
   b(0x363b38,u,2.183,1.363,3.386,.083,1.151)
   b(0x383b34,u,2.092,1.921,3.376,.164,.043)
   for(const k of [-1,1]){
    b(0xb8966a,u+k*.823,.986,1.01,1.568,.086,.495)
    b(0x383b34,u+k*.823,.504,1.01,.071,.91,.071,2)
    b(0xf4e2c5,u+k*.823,1.728,.972,.218,.125,.218,2)
    b(0x322f2a,u+k*.823,1.963,.972,.019,.346,.019,2)
   }
  }
  for(const u of bankBenches){
   const a=frame(...bank(u,20.43),bankA)
   for(const k of [-1,1])a.box(0xcac8b9,k*.728,.211,0,.161,.434,.557)
   for(let i=0;i<5;i++)a.box(0x976341,0,.453,.108*(i-2),1.922,.062,.093)
   a.box(0xadafa5,1.57,.384,0,.467,.802,.467,2)
   a.box(0x393b34,1.57,.793,0,.358,.024,.358,2)
  }
  const column=frame(...bank(...paperColumn),bankA)
  column.box(0xc6c3b6,0,1.265,0,1.028,2.56,1.028,2)
  for(const [y,r] of [[.133,1.161],[2.465,1.167],[2.551,1.058],[2.619,.842],[2.671,.597]])
   column.box(0x868886,0,y,0,r,.134,r,2)
  for(let i=0;i<8;i++){
   const a=frame(...bank(...paperColumn),bankA+i*PI/4)
   for(let k=0;k<3;k++){
    a.box([0x525963,0xc09c78,0x953526,0xe7dfca][(k+i)%4],0,.62+k*.664,.514,.381,.603,.009)
    for(let j=0;j<3;j++)a.box(0xf9f3da,0,.8+k*.664-.064*j,.522,.311-.023*j,.019,.009)
   }
  }
  corner(city,area)
  finish()
 }
 {
  const {frame,finish}=area('Trg veterana policije',-11,-491,332)
  const base=frame(-59,-472,Z)
  const west=frame(-59.3,-472.48,.379)
  for(const k of [-1,1])west.slab(3.6,37.6,2.65*k,4.83*k,.23)
  const east=frame(-5.64,-498.02,forkAngle)
  // Asphalt on both sides behind concrete kerbs, no slabs.
  const footway=pbr?.get('asphalt_worn',{color:0x6d6b69})||stone
  east.slab(2,41,2.6,4.74,.207,footway)
  east.slab(19,49,-7.2,-3,.207,footway)
  for(const [a,b,v] of [[2,41,2.54],[2,41,4.8],[19,49,-2.94],[19,49,-7.26]])for(let u=a+.5;u<b;u++)frame(...fork(u,v),forkAngle).box(0xa6a39b,0,-.1,0,.99,.22,.13)
  for(const [u,v,w] of [[41,3.67,2.26],[49,-5.1,4.45],[19,-5.1,4.45]])frame(...fork(u,v),forkAngle).box(0xa6a39b,0,-.1,0,.13,.22,w)
  // The green netting that hung here belongs to the site of the hotel: konjuh-hotel.js.
  base.slab(35,46,-40,-4.8,.213)
  // Timber booths at 13:20 and the covered bins beside the square.
  for(const [u,v] of sites){
   const f=frame(...fork(u,v),forkAngle+(v>0?PI:0)),b=f.box
   b(0xece9ec,0,1.04,0,2.54,2.16,2.01)
   for(let i=1;i<16;i++)b(0xc5bcb1,0,i*.133,1.009,2.526,.009,.012)
   b(0x176953,0,1.362,1.032,1.853,1.163,.079)
   for(let i=0;i<10;i++)b(0x418e74,0,.854+i*.11,1.086,1.78,.099,.045)
   b(0x33755a,0,.78,1.209,2.028,.084,.527)
   for(const side of [-1,1]){
    b(0x275b47,side*1.275,1.42,0,.058,.68,.68)
    b(0x907876,side*.733,2.403,0,1.628,.121,2.63,0,0,-.376*side)
    for(let j=-7;j<=7;j++)b(v>0?0x99988e:0x995553,side*.733,2.477,j*.176,1.632,.06,.167,0,0,-.376*side)
   }
   for(let i=0;i<7;i++)b(0xeaded3,0,2.137+i*.081,1.01,2.594-i*.366,.084,.053)
  }
  const f=frame(...road(38,-6.41),Z+PI/2)
  f.box(0xbbbdbd,0,1.36,0,.09,3.04,.09,2)
  f.box(0xd6dada,.478,2.4,0,1.02,.954,.086)
  f.text(['TRG','VETERANA','POLICIJE'],'white','#1e4589',.478,2.402,.048,.96,.899)
  f.box(0x91928e,1.96,.63,-1.22,.671,1.41,.53)
  for(let k=0;k<3;k++){
   const {box:b}=frame(...road(31.25+1.45*k,-5.92),Z)
   b(0x707675,0,.676,0,1.362,.908,.899)
   b(0x333636,0,1.114,0,1.389,.419,.944,1)
   for(const i of [-.51,.51])b(0x31383c,i,.127,.33,.195,.252,.212,1)
   b(0xbfc5bd,0,2.238,0,1.461,.083,1.712)
   b(0x565e57,-.697,1.097,-.619,.061,2.241,.06)
  }
  for(let i=0;i<7;i++){
   const [x,z]=axis(-59.3,-472.48,.379)(35.4,(i-3)*.741)
   west.box(0xe6e6d9,35.4,ground(x,z)-west.h+.148,(i-3)*.741,2.577,.013,.378)
  }
  for(let i=0;i<7;i++)frame(...axis(-59.3,-472.48,.379)(11+i*3.38,-3.34),.379).box(0xaaa9a4,0,.31,0,.5,.65,.5,2)
  finish()
 }
 {
  const {frame,finish}=area('Pekara Bosna',-383,-490,191)
  const {box:b,text}=frame(-382.86,-490.46,2.13)
  b(0x68605e,0,2.983,.07,6.638,6.276,.239)
  for(const k of [-1,1]){
   b(0x343531,k*1.54,1.213,.21,2.164,2.46,.134)
   b(0x4e6065,k*1.54,1.22,.301,1.95,2.275,.058)
   b(0x302f2f,k*1.54,1.85,.355,2.04,.088,.041)
   b(0xe2dbd2,k*1.54,4.97,.237,1.62,1.594,.126)
   for(let j=0;j<19;j++)b(0xbab6ae,k*1.54,4.435+j*.068,.307,1.525,.064,.029)
   b(0x563b2b,k*1.602,7.116,.11,3.88,.152,.85,0,0,-.564*k)
   for(let j=0;j<14;j++)b(0x736a66,k*(j*.111+.08),7.876-j*.066,.078,.115,1.77-j*.127,.147)
  }
  text(['PEKARA'],'#be3631','#eee7dc',-1.674,3.198,.289,1.954,.688)
  text(['BOSNA'],'#c5342a','#68605e',1.059,3.198,.318,3.082,.718)
  finish()
 }
 // The south wing of TC Bingo, its corner board and signs are built in bingo-centre.js.
 // In the approach shot at 22:44 the cabin sits to the right of the
 // southern leg of the fork. Local +v faces II ulica.
 {
  const {frame,root,finish}=area('Kiosk · skretanje prema Bingu',-511.5,-857.5,164)
  // One contiguous apron with a clipped left tip.
  const poly=stopBoundary
  const vertices=[],uv=[]
  for(const [x,z] of poly){
   vertices.push(x,ground(x,z)+.211,z);uv.push(...stoneUV(x,z))
  }
  const apronGeo=new T.BufferGeometry()
  apronGeo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  apronGeo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  apronGeo.setIndex([0,1,2,0,2,3,0,3,4]);apronGeo.computeVertexNormals()
  const paving=new T.Mesh(apronGeo,stone);paving.receiveShadow=true;root.add(paving)
  const f=frame(-511.5,-857.5,-PI/2),{box:b,text}=f
  const blue=0x154ea7,silver=0xb2b1a6,cream=0xe6e1cd
  f.slab(-2.35,2.35,-1.39,1.39,.215)
  b(0x5d5c50,0,.111,0,3.55,.25,2.59)
  b(0xc6c4b5,0,1.395,0,3.47,2.38,2.54)
  for(let i=0;i<15;i++)b(silver,-1.615+i*.231,1.302,1.286,.017,2.297,.029)
  for(const d of [-1,1]){
   b(cream,d*1.737,1.395,1.267,.088,2.43,.101)
   for(let i=0;i<9;i++)b(silver,d*1.745,1.261,-1.159+i*.266,.039,2.173,.025)
  }
  b(cream,1.097,1.24,1.307,.97,2.256,.084)
  b(silver,1.362,1.119,1.399,.229,.039,.075)
  b(0x343938,-.568,1.588,1.313,2.217,1.381,.181)
  for(let k=0;k<3;k++){
   b([0x58636a,0x283133,0x5a6b72][k],-1.297+k*.728,1.589,1.417,.699,1.315,.049)
   b(cream,-1.65+k*.728,1.589,1.447,.042,1.355,.048)
  }
  for(let j=0;j<2;j++)for(let i=0;i<5;i++)b([0xe5dcbb,0x6994b8,0xb05034,0xac9991][(i+3*j)%4],-1.557+i*.122,1.072+j*.173,1.462,.108,.135,.033)
  b(cream,-.492,.887,1.541,2.474,.091,.57)
  b(blue,0,2.623,.238,4.71,.535,3.294)
  b(cream,0,2.929,.236,4.754,.073,3.332)
  b(cream,0,2.428,1.83,3.804,.057,.16)
  text(['DUHAN'],'#f2eedc','#114694',0,2.622,1.89,1.47,.295)
  for(let i=0;i<16;i++)for(let j=0;j<5;j++){
   const u=-1.586+i*.131
   b([0x739ac3,0xeadeb7,0x995f3e,0x3a6494,0xc14731,0xa29a64][(i*7+j*5)%6],u,1.48+j*.145,1.468,.118,.125,.025)
   b(cream,u,1.512+j*.145,1.482,.109,.022,.009)
  }
  b(0x709fbb,.86,.433,2.18,1.08,.846,.67)
  b(0xe1e2da,.86,.872,2.18,1.11,.045,.69)
  for(let i=0;i<32;i++)b(i%2?0xd7d3c8:0xe9e4db,-2.17+.14*i,2.246,1.935,.14,.068,1.08,0,0,0,.205)
  b(0x235c41,-1.99,1.023,.785,.68,1.998,.791)
  b(0x212d32,-1.99,.926,1.195,.58,1.668,.054)
  for(let k=0;k<5;k++){
   b(0xabaeae,-1.99,.22+k*.303,1.233,.58,.034,.056)
   for(let n=0;n<5;n++)b([0x9e3523,0x587347,0xcc982b][(n+k)%3],-2.192+n*.102,.351+k*.303,1.233,.076,.207,.072,2)
  }
  b(0x4c664e,2.268,.485,.84,.62,.893,.688)
  b(0x61795b,2.268,.934,.827,.683,.113,.745)
  for(const d of [-1,1])b(0x212426,2.268+d*.275,.103,.618,.15,.19,.172,1)
  finish()
 }
 // The two Markanova stops serve opposite directions along I ulica.
 // Follow the north leg from the node shared with II ulica. Dimensions
 // and street furniture are inferred from 22:44 and local feedback.
 {
  const {frame,finish}=area('Markanova stanica · autobuska stajališta',-527,-865,184)
  for(const {x,z,yaw,name,side} of stops){
   const f=frame(x,z,yaw),b=f.box,steel=0x5c6366,azure=0x19548d
   if(side<0)f.slab(-6.22,6.22,-1.17,2.93,.233)
   if(side>0){
    // September 2025 survey. Five translucent barrel vault bays, four
    // enclosed poster cases at the back and an open connection to Duhan.
    const grey=0xc6c9c7
    for(let i=0;i<=5;i++){
     const u=-2.45+.98*i
     b(grey,u,1.22,-.71,.072,2.44,.072)
     b(steel,u,.06,-.71,.155,.12,.155)
     for(let j=0;j<12;j++){
      const v=-.94+(j+.5)*1.88/12,y=2.77-.36*v*v
      const tilt=Math.atan(-.72*v),depth=1.88/12/Math.cos(tilt)+.006
      b(grey,u,y,v,.055,.08,depth,0,0,0,tilt)
      if(i<5)b(0x9eaeb2,u+.49,y,v,.932,.037,depth,0,0,0,tilt)
     }
    }
    for(const v of [-.91,.91])b(grey,0,2.446,v,5.03,.156,.07)
    for(let i=0;i<4;i++){
     const u=-1.815+i*1.21
     b(steel,u,1.39,-.643,1.205,1.85,.075)
     b(grey,u,1.39,-.594,1.16,1.795,.031)
     f.text([['MODA','ŽIVINICE'],['KONCERT','BKC'],['LJETNA','SCENA'],['POZORIŠTE','BKC']][i],'#efece3',['#9b5446','#232529','#253853','#30352e'][i],u,1.39,-.572,1.076,1.71)
    }
    for(const u of [-1.15,1.15]){
     for(const j of [-.79,.79]){
      b(0x70482e,u+j,.24,-.207,.092,.48,.364)
      b(0x70482e,u+j,.664,-.433,.072,.53,.071)
     }
     for(let j=0;j<4;j++)b(0x95623f,u,.481,-.39+j*.122,2.108,.066,.112)
     for(let j=0;j<2;j++)b(0x996c46,u,.716+j*.126,-.382,2.108,.108,.052)
    }
    b(grey,-2.45,1.213,.69,.071,2.426,.071)
    b(steel,-2.45,1.41,0,.06,1.78,1.33)
    b(0xe1d9c6,-2.402,1.41,0,.04,1.66,1.21)
    for(let j=0;j<13;j++)b(j%4?steel:azure,-2.373,2.1-j*.113,0,.009,.024,1.03)
    b(steel,-2.48,.211,1.31,.062,.422,.062)
    b(0x264b3d,-2.48,.658,1.31,.394,.68,.394,2)
    b(0x162b28,-2.48,1.01,1.31,.41,.04,.41,2)
    continue
   }
   b(steel,2.33,1.407,1.071,.071,2.836,.071,2)
   b(azure,2.33,2.704,1.071,.722,.848,.075)
   b(0xf8f7f1,2.33,2.717,1.115,.593,.691,.032)
   // Bus pictogram, windshield, lights and wheels.
   b(0x232731,2.33,2.753,1.141,.396,.458,.044)
   b(0xefefeb,2.33,2.811,1.168,.321,.182,.023)
   for(const k of [-1,1]){
    b(0x20252b,2.33+k*.139,2.496,1.143,.079,.087,.056)
    b(0xfff1ce,2.33+k*.138,2.599,1.176,.046,.04,.018)
   }
   b(azure,2.33,2.135,1.05,1.456,.29,.058)
   f.text([name],'#fff','#164d87',2.33,2.136,1.084,1.421,.273)
   f.text([name],'#fff','#164d87',2.33,2.136,1.017,1.421,.273,true)
   b(steel,2.33,1.417,1.045,.505,.658,.093)
   b(0xe6e5dc,2.33,1.411,1.101,.464,.609,.027)
   for(let j=0;j<11;j++)b(j%3?0xadb2ae:azure,2.33,1.669-.05*j,1.119,.391,j%3?.01:.026,.007)
   for(const k of [-1,1]){
    b(steel,k*.981,.274,-.331,.092,.536,.377)
    b(steel,k*.981,.62,-.551,.075,.65,.059)
   }
   for(let j=0;j<5;j++)b(0x946a49,0,.483,-.52+j*.103,2.51,.064,.087)
   for(let j=0;j<3;j++)b(0x996c46,0,.684+j*.105,-.517,2.51,.086,.051)
   // Short yellow kerb markings aligned to the actual road grade.
   for(let i=0;i<12;i++){
    const v=side>0?9.37:3.74,u=-5.65+i*1.021,[X,Z]=f.local(u,v)
    b(0xe2b34c,u,ground(X,Z)+.151-f.h,v,.81,.015,.105)
   }
  }
  finish()
 }
 // Way 944706688. The SE corner is the origin of the measured street
 // elevation. The setback top floor and north return are photo estimates.
 {
  const {frame,finish}=area('ALU-KAL · Prva ulica',-534,-800,217)
  const a=Math.atan2(22.34,-3.29),f=frame(-528.305,-800.61,a),{box:b,text}=f
  const plaster=0xc2a790,wood=0x634032,rim=0x483935,steel=0x2b3034
  f.slab(-11.53,11.47,-.3,2.63,.218)
  b(plaster,0,5.283,-6.174,22.576,11.85,12.346)
  b(0x938575,0,.213,-6.182,22.59,.59,12.422)
  for(const [y,h] of [[3.53,.32],[10.852,.448],[11.296,.145]])b(y>11?rim:plaster,0,y,-6.15,22.86,h,12.74)
  b(0x796b62,0,11.19,-6.176,22.507,.275,12.219)
  b(plaster,-1.77,12.217,-5.707,13.159,2.26,8.968)
  b(steel,-1.77,13.422,-5.707,13.648,.3,9.466)
  for(let j=0;j<9;j++)b(0x415761,-7.61+1.459*j,12.251,-1.181,1.231,1.456,.114)
  // Dark framing has real reveals on each side of the three curtain walls.
  for(const [x,w,n] of [[-9.17,1.83,2],[-6.57,1.926,2],[.442,10.668,9],[8.37,2.97,3]]){
   for(let j=0;j<3;j++){
    const y=1.837+3.54*j
    b(rim,x,y,.083,w+.199,3.424,.233)
    for(let i=0;i<n;i++){
     const dx=x-w*.5+(i+.5)*w/n
     b([0x344852,0x31404a,0x47626e,0x3f5560][(j*2+i)%4],dx,y,.245,w/n-.065,3.147,.137)
     b(steel,dx-w/n*.5,y,.334,.068,3.24,.127)
    }
    b(steel,x,y+.713,.34,w,.067,.122)
   }
   for(const k of [-1,1])b(wood,x+k*(w*.5+.152),6.982,.21,.394,7.046,.681)
   for(const y of [3.596,10.404])b(wood,x,y,.21,w+.697,.443,.682)
  }
  b(rim,.44,7.008,.286,10.954,.42,.569)
  b(0x4e4743,.44,3.176,.743,11.09,.148,1.474)
  text(['ALU-KAL'],'#ede3ca','#4a322b',.44,3.612,.566,3.64,.409)
  for(const x of [-10.665,-5.22,6.489,10.49])b(plaster,x,1.771,.239,.537,3.473,.575)
  // The north end sign turns to face viewers approaching from Bingo.
  const side=frame(-529.95,-811.78,a+PI/2,f.h)
  for(const x of [2.216,8.316]){
   side.box(wood,x,6.988,.148,1.91,6.886,.388)
   for(const y of [5.265,8.671])side.box(0x37464b,x,y,.362,1.37,2.891,.111)
  }
  for(const y of [5.639,8.658]){
   side.box(0xb8b4aa,4.064,y,.21,.93,.63,.564)
   side.box(0x616162,4.235,y,.516,.491,.486,.06,1)
  }
  for(let j=0;j<10;j++)side.box(steel,1.896+j*.924,11.923,.114,.057,2.124,.057)
  side.text(['NAMJEŠTAJ   KUHINJE','ALU I PVC','STOLARIJA I OGRADE'],'#e7e2d2','#373234',6.055,12.163,.186,8.41,1.624)
  for(let j=0;j<15;j++){
   const u=-11.49-j*1.776
   b(0x393938,u,.839,.248,.097,1.754,.095)
   for(let i=0;i<9;i++)b(0xb9b4a9,u-.885,.164+.16*i,.232,1.688,.148,.067)
  }
  finish()
 }
 return {tick(x,z,alt=0){for(const q of groups)q.root.visible=hypot(q.x-x,q.z-z)<q.range+alt},
  height:near,paved:(x,z)=>!!near(x,z),places:[
   ['Ljiljan · Spomen-park',...garden(-9.4,9.4),PI/4-azimuth,.2],['Nesib Malkić · bista',...garden(BUST.at[0]+2.9*sin(BUST.turn),BUST.at[1]+2.9*cos(BUST.turn)),-azimuth-BUST.turn,.03],
   ['Trg veterana policije',-18,-489,-.682,.115],['Pekara Bosna',-379,-493,-2.16,.24],
   ['Markanova · prema Tuzli',-522.78,-864.48,1.19,.032],['Markanova · prema Banovićima',-530.6,-867,-2.41,.058],
   ['Kiosk · kod Binga',-522.51,-861.51,1.194,.043],['ALU-KAL',-510,-798,-1.41,.306]]}
}
