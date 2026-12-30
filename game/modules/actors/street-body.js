// Walkers blend their recorded poses with gestures and avoidance.
import {newPose,copyPose,reach,N} from './body-rig.js'
import {mover} from './body-moves.js'
const {sin,cos,atan2}=Math
export const wrap=a=>atan2(sin(a),cos(a))
// floor(x,z): height underfoot, wall(x,z): nobody gets through here.
export function acting({skeleton,scale=1,floor=()=>0,wall=null,x=0,z=0,turn=0}){
 const m=mover(skeleton,scale),out=newPose(),at=new Float64Array(N*3)
 const o={x,z,y:floor(x,z),turn,shape:out,mover:m,skeleton,scale,
  // The picture a recording left, in the frame of this body.
  from(p,over=.25){copyPose(p,out);m.enter(p,over)},
  play(name,opt){m.play(name,opt)},
  update(dt){
   const gone=m.update(dt,o.x,o.z,o.turn)
   // The movement carries the body along, unless something stands there.
   if(gone[0]||gone[1])if(!wall?.(o.x+gone[0],o.z+gone[1])){o.x+=gone[0];o.z+=gone[1]}
   o.y+=(floor(o.x,o.z)-o.y)*(1-Math.exp(-dt*18))
   copyPose(m.pose,out)
  },
  // Place of a joint in the town.
  joint(j,to=[0,0,0]){
   reach(skeleton,out,at);const S=sin(o.turn),C=cos(o.turn),X=at[3*j]*scale,Y=at[3*j+1]*scale,Z=at[3*j+2]*scale
   to[0]=o.x+S*Z-C*X;to[1]=o.y+Y;to[2]=o.z-C*Z-S*X;return to
  }}
 return o
}
