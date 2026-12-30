// Low park fittings visible in Drone 06:54 to 07:00. Dimensions in m.
// Fence coordinates are shared by the mesh, the paved base and collisions.
const u=47.4,v=-24.5,a=-.51,c=Math.cos(a),s=Math.sin(a)
export const yard=(x,z)=>[u+x*c-z*s,v+x*s+z*c]
export const yardRing=[[-3.34,-3.04],[3.34,-3.04],[3.34,3.04],[-3.34,3.04]].map(p=>yard(...p))
export const parkPosts=[[23.21,-74.32],[28.64,-40.53]]
const iron=0x323937,galv=0x939995,fir=0x355345

export function parkFittings({kit,frame,ground,world,base,stageU,stageV,stage,angle,plaza,end}){
 const level=(x,z)=>ground(...world(x,z))-base
 const lamps=[]
 // Square tapered, glazed heads with a spun finial. Share the emitter
 // position with the wet-road atlas and night spotlights.
 function lantern(x,z,y,l){
  const {box:b,face,pipe}=frame(x,z,.31,y)
  const h=l+.221
  pipe(iron,[0,-.07,0],[0,l+.044,0],.083,1,false)
  pipe(iron,[0,-.046,0],[0,.315,0],.147,1,false)
  pipe(iron,[0,.31,0],[0,.381,0],.169)
  pipe(iron,[0,l-.133,0],[0,l,0],.138)
  b(iron,0,l,0,.255,.061,.255,1)
  const corner=(i,r,t)=>[(i%4<2?1:-1)*r,t,((i+1)%4<2?1:-1)*r]
  for(let j=0;j<4;j++){
   const q=corner(j,.103,l),r=corner(j,.189,l+.396)
   face(0xe8e2cd,[q,corner(j+1,.103,l),corner(j+1,.189,l+.396),r],5)
   face(0x37403e,[corner(j,.232,l+.439),corner(j+1,.232,l+.439),[0,l+.63,0]],1)
   pipe(iron,q,r,.026,1,false)
   pipe(iron,corner(j,.232,l+.439),[0,l+.63,0],.016)
  }
  b(iron,0,l+.411,0,.472,.057,.472,1)
  pipe(iron,[0,l+.601,0],[0,l+.768,0],.047,1,false)
  const [X,Z]=world(x,z)
  lamps.push({x:X,y:y+h+base,z:Z,h})
 }
 for(const side of [-1,1]){
  lantern(stageU+7.96,stageV+side*8.93,stage+plaza,3.988)
  lantern(stageU+(end+.143)*Math.cos(angle-.009),stageV+side*(end+.143)*Math.sin(angle-.009),stage+plaza+7*.394+1.864,3.509)
 }
 for(const [x,z] of parkPosts)lantern(x,z,level(x,z)+.145,5.238)

 // Low white service cabin. The fence is open mesh so that the grass,
 // heat pump and rear facade remain visible through it from the Gater.
 const floor=level(u,v)+.168
 const {box:b,pipe:q}=frame(u,v,a,floor)
 const paint=0xe7e7df,frameColor=0xa9aca7
 b(0xa6a49d,-.176,.003,.143,3.499,.242,3.126)
 // Insulated panel cabin: white coated sheet, not weathered masonry.
 kit.frame(frame(u,v,a,floor).pt).box('sheet',0xe6e8e4,-.176,1.406,.143,3.23,2.656,2.893,{grid:1})
 b(frameColor,-.176,2.771,.143,3.474,.135,3.127,1)
 b(0xe8e9e5,-.176,2.845,.143,3.406,.081,3.098,1)
 for(let j=-6;j<=6;j++)b(0xc6c9c5,-.176+j*.251,2.903,.143,.048,.042,3.1,1,true)
 for(const side of [-1,1]){
  for(const d of [-1,1])b(frameColor,-.176+side*1.612,1.425,.143+d*1.45,.083,2.657,.085,1)
  for(let i=1;i<8;i++)b(0xc2c4bd,-.176+side*1.616,1.414,.143+(i-4)*.365,.014,2.595,.012,1,true)
 }
 b(0x919b9a,.302,1.197,1.604,1.133,2.19,.079,1)
 b(paint,.302,1.185,1.659,1.012,2.108,.067,1)
 b(iron,.687,1.142,1.714,.175,.033,.07,1,true)
 for(let j=0;j<6;j++)b(0x959b99,.302,.432+j*.051,1.707,.662,.023,.03,1,true)
 b(frameColor,-1.039,2.152,1.644,.864,.567,.081,1)
 b(0x617079,-1.039,2.152,1.689,.726,.469,.043,2)
 b(galv,-1.818,2.078,-.193,.19,.602,.806,1)
 b(0xdcdcd5,-2.035,2.068,-.193,.414,.653,.924)
 q(iron,[-2.232,2.081,-.253],[-2.281,2.081,-.253],.465,1,false)
 for(let j=-3;j<=3;j++)b(galv,-2.291,2.09+j*.052,-.253,.024,.02,.41,1,true)
 q(galv,[-2.071,1.804,.196],[-2.071,.149,.196],.046)
 q(0xb2b3ad,[1.203,.114,-1.376],[1.203,4.902,-1.376],.054,1,false)
 q(0xdcded8,[1.203,4.15,-1.383],[1.203,4.2,-1.533],.528,0,false)
 for(const side of [-1,1]){
  for(const [vertical,len,offset] of [[true,6.08,3.34],[false,6.68,3.04]]){
   const rail=(x,y,w,h,d,color,near=false)=>{
    const p=vertical?yard(side*offset,x):yard(x,side*offset)
    frame(...p,a,level(...p)+.103).box(color,0,y,0,vertical?d:w,h,vertical?w:d,1,near)
   }
   for(let i=0;i<=4;i++)if(vertical||i>0&&i<4){
    const x=len*(i/4-.5)
    rail(x,.847,.067,1.893,.067,fir)
    rail(x,.075,.153,.286,.152,0x80847c)
    rail(x,1.812,.084,.048,.084,iron,true)
   }
   for(let i=0;i<4;i++){
    if(side===1&&!vertical&&i===2){
     rail(.84,1.697,1.612,.057,.064,fir)
     rail(1.562,.923,.136,.137,.092,iron,true)
    }
    for(const y of [.114,.461,.829,1.202,1.62])
     rail(len*((i+.5)/4-.5),y,len/4,.021,.03,fir,y!==1.62)
   }
   const count=Math.ceil(len/.109)
   for(let i=1;i<count;i++)rail(len*(i/count-.5),.86,.014,1.551,.014,fir,true)
  }
 }
 // A red cabinet beside the shop parking and two flush utility lids.
 const fire=frame(68.75,-73.48,.183,level(68.75,-73.48)+.085)
 fire.box(0x8b8980,0,.111,0,.752,.237,.428)
 fire.box(0xb42431,0,.749,0,.709,1.18,.383,1)
 fire.box(0xd13939,0,.764,.2,.623,1.074,.044,1,true)
 fire.box(0x92323a,0,1.37,0,.766,.075,.42,1)
 fire.box(galv,.193,.747,.233,.04,.157,.038,1,true)
 for(const [x,z] of [[22.76,-50.76],[23.26,-61.82]]){
  const lid=frame(x,z,.041,level(x,z)+.167)
  lid.box(0x756e65,0,-.029,0,.813,.073,.812,1)
  lid.box(0x50524f,0,.011,0,.674,.021,.662,1)
  for(let i=-4;i<=4;i++)lid.box(0x757871,i*.068,.024,0,.017,.007,.576,1,true)
 }
 return lamps
}
