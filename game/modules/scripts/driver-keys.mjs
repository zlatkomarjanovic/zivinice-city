// A driver with a keyboard for the driving tests: every key is up or down, and what the car does
// is seen a moment late. slide(goal) keeps the tail out at an angle, hold(x) follows a line.
import {H} from './car-physics.js'
const {abs,sign,sin,cos,atan2,max}=Math
export function late(seconds=.13){
 const line=[],n=Math.round(seconds/H)
 return v=>{line.push(v);return line.length>n?line.shift():line[0]}
}
// dir 1: a bend to the right with the tail out on the left. Gives [throttle, key].
export function slide(goal=.45,dir=1,seconds=.13){
 const eye=late(seconds)
 return c=>{
  const [b,r,v,ay]=eye([-c.slip*dir,c.r*dir,c.speed,c.ay*dir]),e=b+.3*(r-ay/max(5,v))-goal
  return [b>goal+.45?0:1,e>.12?-dir:e<-.12?dir:0]
 }
}
// Follows a path x(z) going north the way people do it with keys: they know how much they want to
// turn and tap so that the wheel stays about there.
export function follow(path,seconds=.13,ahead=.55){
 const eye=late(seconds);let key=0,wheel=0
 return c=>{
  const [x,z,way,v,r]=eye([c.x,c.z,c.yaw+c.slip*.5,c.speed,c.r]),t=seconds+.1
  // Where the car is by now, and the bend that leads from there to a point further on.
  const yaw=way+r*t,nx=x+v*t*sin(way+r*t/2),nz=z-v*t*cos(way+r*t/2),far=4+v*ahead,e=atan2(path(nz-far)-nx,far)-yaw
  const want=max(-1,Math.min(1,2*v*sin(e)/far/Math.min(1.5,9.6/max(4,v))))
  wheel+=Math.max(-H*(key?5:10),Math.min(H*(key?5:10),key-wheel))
  key=abs(want)<.05?0:sign(want)*(key?want*key>0&&abs(wheel)<abs(want)+.12:abs(wheel*sign(want))<abs(want)-.08||wheel*want<0)
  return key||0
 }
}
// One lap of a test: go(car, seconds, c=>[throttle,key,hand]) at the fixed step.
export function go(c,seconds,keys,watch){
 for(let i=0,n=Math.round(seconds/H);i<n;i++){const [a,b,h]=keys(c,i*H);c.step(H,a,b,!!h);watch?.(c,i*H)}
 return c
}
export {H,sin,cos}
