// Drone.mp4, 06:19, 06:26 and 06:28, May 2026. Match the clipped service
// corner, sectional door, fascia, canopy profile, tanker and pylon.
// Small hardware and dispenser faces below the canopy are inferred.
// Live meshes also fit the immutable, already shipped town tiles.
import {builder} from './centre-build.js'
import {toWorld,angle,origin,HIFA} from './bingo-levels.js'
import {pumps,pylon} from './bingo-hifa.js'
const steel=0x858e93,alloy=0xc6cbca,white=0xe9eae6,red=0xc3243c
const charcoal=0x292c31,rubber=0x202224,gold=0xc3a765
function serviceWing(front,base,level){
 const S=front(-49.4,44.4,base)
 // Grey panel shutter and separate wicket on the road side.
 const sill=level(-51,42)-base,top=4.35
 S.box('metal',.24,6.47,sill-.085,top,.005,.062,charcoal)
 for(let i=0;i<8;i++){
  const y=sill+(top-sill)*i/8,t=sill+(top-sill)*(i+1)/8
  S.box('metal',1.855,6.26,y,t-.012,.055,.109,i%2?0x989fa1:0x9da4a6)
  S.bar('metal',[1.88,t-.022,.109],[6.24,t-.022,.109],.012,.012,alloy)
 }
 for(const u of [.28,1.55,1.789,6.34])S.box('metal',u-.065,u+.065,sill-.02,top,.056,.15,steel)
 S.box('metal',.37,1.465,sill+.035,sill+2.45,.061,.102,0x73797c)
 S.box('metal',.37,1.465,sill+2.49,top,.061,.102,steel)
 S.box('metal',.3,6.41,top-.046,top,.063,.175,charcoal)
 S.box('metal',.373,1.46,sill-.02,sill+.05,.101,.18,alloy)
 S.tube('metal',[[1.27,sill+1,.103],[1.27,sill+1,.196],[1.08,sill+1,.196]],.017,alloy,8)
 S.rect('metal',.76,1.05,sill+1.43,sill+1.65,.109,white)
 for(const x of [.53,1.27,2.08,6.04])S.box('metal',x-.05,x+.05,sill+.06,sill+.103,.11,.13,rubber)
 // Aluminium corner trims, downpipes, rainwater collars and wall light.
 for(const u of [.031,6.858])S.box('metal',u-.04,u+.04,.47,5.56,0,.092,steel)
 const side=front(-51.1,34.5,base,-1,0)
 for(const u of [.42,7.128]){
  side.tube('metal',[[u,5.51,.158],[u,1.12,.158],[u,.84,.266]],.053,steel,10)
  for(const h of [1.36,2.7,4.1,5.2])side.box('metal',u-.078,u+.078,h,h+.045,.022,.219,alloy)
 }
 const chamfer=front(-51.1,41.8,base,-2.6/Math.hypot(2.6,1.7),-1.7/Math.hypot(2.6,1.7))
 chamfer.box('metal',.53,1.4,4.46,4.62,.082,.262,steel)
 chamfer.box('globe',.564,1.376,4.435,4.468,.111,.241,white)
 const wash=front(HIFA.wash[0],HIFA.wash[2],base,-1,0)
 for(const u of [.55,4.75,5.3,9.35]){
  wash.box('metal',u-.043,u+.043,.76,4.26,-.095,.114,alloy)
  wash.box('metal',u-.059,u+.059,.74,1.25,.111,.136,charcoal)
 }
 for(const [l,r] of [[.55,4.75],[5.3,9.35]])wash.box('metal',l,r,4.18,4.26,0,.099,alloy)
}
function roofEdge(front,base){
 const [l,r,a,b]=HIFA.roof,[m,n,t]=HIFA.stem
 // Folded caps. Leave the connection to the stem open.
 for(const [F,len] of [[front(l,b,base),r-l],[front(l,a,base,-1,0),b-a],
  [front(r,b,base,1,0),b-a],[front(m,t,base,-1,0),a-t],[front(n,a,base,1,0),a-t],
  [front(n,t,base,0,1),n-m],[front(m,a,base,0,1),m-l],[front(r,a,base,0,1),r-n]]){
  F.box('metal',0,len,7.01,7.078,-.22,.076,gold)
  F.box('metal',0,len,6.09,6.124,.045,.084,red)
  F.box('metal',0,len,6.125,6.206,.027,.058,white)
  F.box('metal',0,len,5.924,5.95,-.26,.029,charcoal)
 }
 const g=front(l,b,base)
 g.box('metal',.245,6.437,6.314,6.959,.031,.064,0x26282b)
 g.text('HIFA PETROL',.455,6.229,6.379,6.896,.077,{font:'italic 900 {}px Arial',px:84,fg:'#d12a40'})
 // Wide welded strips on each arm of the T.
 for(let i=1;i<4;i++)g.box('metal',.237,r-l-.237,6.855,6.897,-i*(b-a)/4-.056,-i*(b-a)/4+.056,0xaaa4a0)
 for(let i=1;i<3;i++)g.box('metal',m-l+.251,n-l-.251,6.858,6.895,t-b+i*(a-t)/3-.061,t-b+i*(a-t)/3+.061,0xaca6a1)
}
function pylonFace(front,level){
 const [x,z]=pylon,y=level(x,z)
 for(const s of [-1,1]){
  const F=front(x,z,y,s,0)
  F.box('metal',-1.31,1.31,-.06,.15,0,.49,red)
  F.box('metal',-1.198,1.198,2.53,6.847,.223,.263,0x1c1d20)
  F.box('metal',-1.211,1.211,2.26,2.47,.246,.29,alloy)
  for(const u of [-1.17,1.17])F.box('metal',u-.027,u+.027,2.47,6.85,.226,.285,charcoal)
  // A shaped crest rises above the panel. The drone cannot resolve prices.
  for(const u of [-.56,-.08,.4])F.bar('globe',[u,6.105,.295],[u+.34,7.017,.295],.269,.096,white)
  F.text('HIFA PETROL',-.91,.91,5.55,5.885,.286,{px:61,fg:'#f3f2ef',font:'italic 900 {}px Arial'})
  F.rect('metal',-.993,-.86,5.56,5.879,.291,red)
  for(let j=0;j<5;j++){
   const h=5.06-j*.51
   F.box('metal',-1.119,1.119,h-.257,h+.169,.258,.281,j%2?0x333638:charcoal)
   F.box('metal',-.996,-.821,h-.202,h+.106,.28,.306,[red,0x399d46,steel,0x34774f,0xb79d56][j])
   F.rect('metal',-.765,-.28,h-.108,h+.013,.303,alloy)
   F.rect('metal',.066,.992,h-.206,h+.122,.302,rubber)
  }
 }
}
function dispenser(front,u,v,y){
 for(const s of [-1,1]){
  const F=front(u,v,y,0,s)
  F.box('metal',-.454,.454,.645,1.785,.267,.315,0x323638)
  F.rect('metal',-.349,.34,1.408,1.682,.318,0x98b6a9)
  for(const h of [1.454,1.546,1.63])F.rect('metal',-.299,-.14,h,h+.023,.322,charcoal)
  for(let i=0;i<3;i++)for(let j=0;j<4;j++){
   const x=-.344+i*.067,h=.827+j*.076
   F.box('metal',x,x+.052,h,h+.056,.31,.338,i===2&&j===0?red:alloy)
  }
  F.rect('metal',-.338,-.142,1.177,1.227,.318,steel)
  F.box('metal',.052,.359,.87,1.187,.31,.35,rubber)
  F.box('metal',.085,.324,.936,.965,.348,.386,steel)
  for(const k of [-1,1]){
   const tint=k<0?0x24623e:charcoal
   F.tube('metal',[[k*.499,1.12,.207],[k*.664,1.363,.222],[k*.719,1.417,.217]],.028,alloy,8)
   F.bar('metal',[k*.649,1.332,.202],[k*.73,1.08,.158],.092,.097,tint)
   F.bar('metal',[k*.771,1.316,.202],[k*.817,1.105,.158],.036,.045,steel)
   F.tube('room',[[k*.719,1.08,.158],[k*.766,.764,.223],[k*.726,.423,.318],[k*.617,.26,.37],[k*.562,.276,.386],[k*.462,.432,.403],[k*.482,.591,.386],[k*.828,1.54,.231],[k*.82,1.997,.115],[k*.515,2.11,.054]],.021,rubber,7)
  }
 }
}
function tanker(front,y){
 const cab=front(-19,47.55,y,-1,0)
 cab.box('metal',-1.193,1.193,2.99,3.164,2.39,4.195,charcoal,'')
 cab.rect('metal',-1.132,1.132,1.884,2.86,4.287,0x242930)
 cab.rect('film',-1.073,1.073,1.956,2.817,4.302,0x263640)
 cab.box('metal',-.967,.967,.664,1.643,4.241,4.317,rubber)
 for(let i=0;i<8;i++){const h=.743+i*.108;cab.box('metal',-.945,.945,h,h+.024,4.309,4.339,steel)}
 cab.bar('metal',[-.62,.777,4.347],[.635,1.545,4.347],.046,.037,alloy)
 cab.box('metal',-.297,.297,.488,.622,4.302,4.353,white)
 for(const s of [-1,1]){
  cab.bar('metal',[.178*s,1.93,4.338],[s*.91,2.038,4.338],.029,.022,rubber)
  cab.tube('metal',[[s*1.189,2.882,4.089],[s*1.424,2.784,4.129],[s*1.424,2.138,4.129]],.026,charcoal)
  cab.box('globe',s*.949-.163,s*.949+.163,.676,.769,4.248,4.315,0xf4b445)
  const flank=front(-19,47.55,y,0,-s)
  flank.box('metal',-1.545,1.481,.477,.848,1.11,1.203,charcoal,'')
  for(const h of [.583,.776])flank.box('metal',-1.545,1.481,h,h+.034,1.203,1.228,alloy)
  for(const d of [-3.4,-2.1,3.1])for(let k=0;k<8;k++){
   const u=-s*d+.182*Math.sin(k*.785398),v=.5+.182*Math.cos(k*.785398)
   flank.box('metal',u-.025,u+.025,v-.027,v+.027,1.222,1.248,steel)
  }
 }
 // Retaining hoops follow the round vessel. Handrail on the service walk.
 for(const d of [-3.92,-2.68,-.32,1.17]){
  const ring=Array.from({length:25},(_,i)=>[1.129*Math.cos(Math.PI*i/12),1.95+1.129*Math.sin(Math.PI*i/12),d])
  cab.tube('metal',ring,.019,steel,6)
  cab.tube('metal',[[.541,2.904,d],[.541,3.427,d]],.019,steel,6)
 }
 cab.tube('metal',[[.541,3.427,-3.92],[.541,3.427,1.17]],.025,steel,6)
}
export function hifaFinish(city){
 const b=builder(city,'HIFA · servis',{atlasWidth:1024,atlasHeight:256})
 const base=city.ground(...origin),level=(u,v)=>city.ground(...toWorld(u,v))+.152
 const front=(u,v,y,x=0,z=-1)=>b.front(u,-v,x,z,y)
 b.root.userData.live=true
 b.root.position.set(origin[0],0,origin[1])
 b.root.rotation.y=-angle
 serviceWing(front,base,level)
 roofEdge(front,base)
 pylonFace(front,level)
 for(const [u,v] of [...pumps,[-21.9,28.2]])dispenser(front,u,v,level(u,v)+.15)
 tanker(front,level(-19,47.55))
 b.finish()
 return b.root
}
