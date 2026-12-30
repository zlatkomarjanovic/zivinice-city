import {W,LIVE,STRIP,BEAM,TINT} from './lamp-town.js'

// The part of the lamp picture (lamp-town.js) that is written again every frame: the
// lights of the cars near the viewer, and the bodies that stand between a lamp and the
// ground: people, cars and trunks. 32 by 32 cells of 8 m around the viewer.
//   row LIVE    lights that reach a cell   three numbers of 7 bits in each channel, 12 in all
//   row LIVE+1  bodies near a cell         the same
//   row LIVE+2  the lights, three texels each, and from texel 512 the bodies, two each:
//               foot and height / direction, half length and half width, or radius and 0
export const SPAN=32,STEP=8,MANY=126
const BEAM_REACH=46,TAIL_REACH=9
const {sin,cos,floor,min,max,hypot,abs}=Math
export function liveLights({scene,ground=()=>0,trees=[],data}){
 const from=LIVE*W*4,many=new Uint8Array(SPAN*SPAN*2)
 const corner={x:0,z:0},state={lights:0,bodies:0,corner}
 let light=0,body=0,wood=null
 const near=[],pick=[]
 function mark(row,k,id){
  const n=many[row*SPAN*SPAN+k];if(n>11)return
  many[row*SPAN*SPAN+k]=n+1;data[from+(row*W+k)*4+floor(n/3)]+=id*128**(n%3)
 }
 function around(row,x,z,r,id){
  const a=max(0,floor((x-r)/STEP)-corner.x),b=min(SPAN-1,floor((x+r)/STEP)-corner.x),c=max(0,floor((z-r)/STEP)-corner.z),d=min(SPAN-1,floor((z+r)/STEP)-corner.z)
  for(let v=c;v<=d;v++)for(let u=a;u<=b;u++)mark(row,v*SPAN+u,id)
 }
 function lit(x,y,z,reach,rgb,power,kind,extra,ax,az,wide){
  const o=from+(2*W+3*(++light))*4
  data[o]=x;data[o+1]=y;data[o+2]=z;data[o+3]=reach
  data[o+4]=rgb[0]*power;data[o+5]=rgb[1]*power;data[o+6]=rgb[2]*power;data[o+7]=kind+extra
  data[o+8]=ax;data[o+9]=az;data[o+10]=wide;data[o+11]=0
  return light
 }
 const RED=[2.9,.10,.035]
 // Low beams and tail lamps. brake 0 to 1.
 function car(x,y,z,yaw,half,wide,power,brake,tint){
  const ax=sin(yaw),az=-cos(yaw)
  if(light>MANY-3)return
  if(power>0){
   const id=lit(x+ax*half,y+.66,z+az*half,BEAM_REACH,tint,power,BEAM,0,ax,az,wide-.24)
   const x0=x+ax*half,z0=z+az*half
   // Clip the cone to the cells the shader can actually reach. At most
   // 14x14 instead of visiting the full 32x32 grid per pair of headlights.
   const left=max(0,floor((x0-BEAM_REACH)/STEP)-corner.x),right=min(SPAN-1,floor((x0+BEAM_REACH)/STEP)-corner.x)
   const top=max(0,floor((z0-BEAM_REACH)/STEP)-corner.z),bottom=min(SPAN-1,floor((z0+BEAM_REACH)/STEP)-corner.z)
   for(let v=top;v<=bottom;v++)for(let u=left;u<=right;u++){
    const dx=(corner.x+u+.5)*STEP-x0,dz=(corner.z+v+.5)*STEP-z0,ahead=dx*ax+dz*az
    if(ahead>-6&&ahead<BEAM_REACH+5&&abs(dx*az-dz*ax)<7.5+ahead*.95)mark(0,v*SPAN+u,id)
   }
  }
  const id=lit(x-ax*(half+.04),y+.82,z-az*(half+.04),TAIL_REACH,RED,2.2+17*brake,STRIP,.012,-ax,-az,wide-.16)
  around(0,x-ax*(half+.04),z-az*(half+.04),TAIL_REACH,id)
 }
 function block(x,y,z,yaw,half,wide,high,r=5.5){
  if(body>=MANY)return
  const o=from+(2*W+512+2*(++body))*4
  data[o]=x;data[o+1]=y;data[o+2]=z;data[o+3]=high
  data[o+4]=sin(yaw);data[o+5]=-cos(yaw);data[o+6]=half;data[o+7]=wide
  around(1,x,z,r,body)
 }
 function person(x,y,z,high,radius=.24,r=4.6){
  if(body>=MANY)return
  const o=from+(2*W+512+2*(++body))*4
  data[o]=x;data[o+1]=y;data[o+2]=z;data[o+3]=high
  data[o+4]=0;data[o+5]=0;data[o+6]=radius;data[o+7]=0
  around(1,x,z,r,body)
 }
 function trunks(x,z){
  if(!wood){wood=new Map();for(const t of trees){const k=floor(t[0]/16)*4096+floor(t[1]/16);if(!wood.has(k))wood.set(k,[]);wood.get(k).push(t)}}
  pick.length=0
  for(let i=floor(x/16)-2;i<=floor(x/16)+2;i++)for(let j=floor(z/16)-2;j<=floor(z/16)+2;j++)for(const t of wood.get(i*4096+j)||[]){const d=hypot(t[0]-x,t[1]-z);if(d<34)pick.push([d,t])}
  pick.sort((a,b)=>a[0]-b[0]);if(pick.length>30)pick.length=30
  return pick
 }
 // me: {x,y,z,yaw,drive,half,wide,high,brake,seen,power}
 function update(x,z,yaw,me,night,shadows=true){
  data.fill(0,from,from+W*12);many.fill(0);light=body=0
  // The cells lie a little ahead of the viewer, where he looks.
  corner.x=floor((x+sin(yaw)*52)/STEP)-SPAN/2;corner.z=floor((z-cos(yaw)*52)/STEP)-SPAN/2
  if(night<.004)return state.lights=state.bodies=0,state
  if(me?.drive){
   car(me.x,me.y,me.z,me.yaw,me.half||2.2,me.wide||.9,1500,me.brake||0,TINT.cool)
   if(shadows)block(me.x,me.y,me.z,me.yaw,me.half||2.2,me.wide||.9,me.high||1.46)
  }else if(me?.seen&&shadows)person(me.x,me.y,me.z,1.8)
  near.length=0
  for(const c of scene.userData.rolling||[]){
   const px=c.px??c.x,pz=c.pz??c.z,yw=c.pyaw??c.yaw
   if(c.off||c.disabled||!Number.isFinite(px+pz+yw+c.renderY))continue
   const d=hypot(px-x,pz-z);if(d<150)near.push([d,px,c.renderY,pz,yw,c])
  }
  near.sort((a,b)=>a[0]-b[0])
  for(const [d,px,y,pz,yw,c] of near){
   const half=c.length||2.2,wide=c.width||.9,brake=(c.a||0)<-.7||c.v<.25&&(c.still||0)<40?1:0
   // One car in three still has halogen lamps.
   car(px,y,pz,yw,half,wide,(+c.id||0)%3?1150:760,brake,(+c.id||0)%3?TINT.cool:TINT.halogen)
   if(shadows&&d<70)block(px,y,pz,yw,half,wide,c.bodyHeight||1.46)
  }
  if(shadows){
   const crowd=(scene.userData.crowd?.shown||[]).map(a=>[hypot(a.x-x,a.z-z),a]).filter(q=>q[0]<42).sort((a,b)=>a[0]-b[0])
   for(const [,a] of crowd.slice(0,44)){const y=Number.isFinite(a.y)?a.y:ground(a.x,a.z);person(a.x,y,a.z,a.child?1.3:1.76)}
   const still=scene.userData.parkedAt?.(x,z)||(scene.userData.kerbCars||[]).filter(c=>abs(c[0]-x)<48&&abs(c[1]-z)<48).map(([X,Z,w])=>({x:X,z:Z,yaw:w,width:.88,length:2.15}))
   for(const c of still.slice(0,34))if(!c.disabled&&!c.away&&hypot(c.x-x,c.z-z)<52)block(c.x,ground(c.x,c.z)+.1+(c.level||0),c.z,c.yaw,c.length||2.2,c.width||.9,c.bus?3:1.45)
   for(const [,t] of trunks(x,z))person(t[0],ground(t[0],t[1])-.4,t[1],3.6,.15,4)
  }
  state.lights=light;state.bodies=body
  return state
 }
 return {update,state}
}
