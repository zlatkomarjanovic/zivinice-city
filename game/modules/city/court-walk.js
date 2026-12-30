import {courtAt,courtS,courtV} from './sebilj-site.js'

// Fillet the corners so the body can lead a change of direction without
// crossing the planter edges. Doors and benches are in the same local frame.
export function squareLoop(reverse=false){
 const left=reverse?53.96:53.17,right=reverse?70.63:71.51
 const near=reverse?-11.15:-10.18,back=courtV-(reverse?8.04:8.95)
 const points=[]
 const radius=2.46
 for(const [x,v,angle] of [[left+radius,near-radius,Math.PI/2],[left+radius,back+radius,Math.PI],
   [right-radius,back+radius,Math.PI*1.5],[right-radius,near-radius,0]]){
  for(let i=0;i<=10;i++){
   const a=angle+i*Math.PI/20
   points.push(courtAt(x+radius*Math.cos(a),v+radius*Math.sin(a)))
  }
 }
 points.push(points[0])
 return reverse?points.reverse():points
}
export function squareWalkers(D,path,add){
 for(const [x,y,z,yaw] of D.courtSeats){
  add({known:'seated',fixedY:y,atCourt:true,speed:0,pace:0,phase:0,r:{total:1,sample:()=>[x,z,yaw]}})
 }
 for(const reverse of [false,true]){
  const r=path(squareLoop(reverse),0,'Sebilj')
  const stops=[[53.17,-20.79,51.08,-20.79],[71.51,-23.43,73.58,-23.43],[courtS,courtV-(reverse?8.04:8.95),courtS,courtV]]
  const count=reverse?2:3
  for(let i=0;i<count;i++){
   const [s,v,a,b]=stops[(i+(reverse?1:0))%3]
   const phase=(i+(reverse?.61:.28))*r.total/count
   add({known:'square',atCourt:true,phase,r,pace:1,speed:(reverse?1.27:1.07)+i*.119,
     stop:courtAt(s+(reverse?(i===0?-.88:0):0),v),focus:courtAt(a,b)})
  }
 }
}
// Follow the fitted pavement around both corner chamfers. Cut the
// corners slightly so the heading and the centre of mass turn together.
export function monteWalk(plan){
 const v=4.06,pts=[]
 for(const i of [7,6,5,4]){
  const f=plan.edges[i]
  const a=f.lo(v)+(i===7?2:.54),b=f.hi(v)-(i===4?2:.54)
  const end=f.at(a,v)
  if(pts.length){
   const p=pts.at(-1),q=f.at(f.lo(v),v)
   for(let j=1;j<6;j++){
    const t=j/6,s=1-t
    pts.push([s*s*p[0]+2*s*t*q[0]+t*t*end[0],s*s*p[1]+2*s*t*q[1]+t*t*end[1]])
   }
  }
  pts.push(end,f.at(b,v))
 }
 return pts
}
// Consecutive seat anchors are on opposite sides of the same table.
// Keep the chairs fixed even when someone walks under the gallery.
export function cafeGuests(seats,add){
 for(let i=0;i<seats.length;i++){
  const [x,y,z,angle,h=.44]=seats[i],other=seats[i^1]
  const facing=other?Math.atan2(other[0]-x,z-other[2]):angle
  const table=i>>1
  const paired=!!other&&Math.hypot(other[0]-x,other[2]-z)<2.5
  add({known:'seated',atCafe:true,fixedY:y,seatHeight:h,table,guest:i%2,paired,
   phase:0,pace:0,speed:0,
   headAngle:paired?Math.atan2(Math.sin(facing-angle),Math.cos(facing-angle)):0,
   r:{total:1,sample:()=>[x,z,angle]}})
 }
}
// Pauses between speakers and longer breaks between exchanges. Pairs share
// one clock, so changing render distance cannot reset the conversation.
export function cafeTalk(a,t){
 const clock=(t+9.73*a.table)%23
 const first=clock<3.6||clock>8.9&&clock<10.6||clock>16.6&&clock<18.5
 const second=clock>4.1&&clock<8.5||clock>14.3&&clock<16.2
 a.speaking=a.paired&&(a.guest?second:first)
 a.listening=a.paired&&(a.guest?first:second)
}
// The hips of the seated recordings are above the origin, so the origin is the
// middle of the seat. The body goes down until it touches it: spec.seat is the
// height of the thighs and the seat of that body in the sitting pose, measured on
// its corners by prepare-walkers.mjs. SEAT metres lie between standing and sitting.
export const SEAT=.43
export function castTransform(o,a,spec,scale){
 const w=a.known==='seated'?a.seatBlend??1:0
 o.position.set(a.x,a.y+.008*(1-w)+(w?w*((a.seatHeight??.45)-(spec.seat??.44)*scale):0),a.z)
 // Shoes stay on the floor in front of a low seat.
 if(w)o.position.y=Math.max(a.y-.06,o.position.y)
 o.rotation.set(0,Math.PI-a.turn,0,'YXZ')
 o.scale.setScalar(scale)
}
