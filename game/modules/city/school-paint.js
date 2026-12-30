// Where the graffiti of Prva osnovna sit, in the frame of the building (school-block.js).
import {kit,place} from './school-kit.js'
import {frame,size} from './school-block.js'
import {sprayed} from './school-graffiti.js'
export function schoolPaint(city,body,detail){
 const K=kit(city,frame),{f,g}=K,N=(s,t)=>[s*f.c+t*f.s,-s*f.s+t*f.c]
 const at=(s,y,t)=>{const [x,z]=place(f,s,t);return [x,y,z]},{gym,wing}=size
 const field=(parent,name,a,b,y,high,n,o)=>sprayed(city,parent,name,at(a[0],y,a[1]),at(b[0],y,b[1]),high,N(...n),o)
 // Yard side of the gym, almost the whole wall, lower third.
 field(body,'gym',[gym.s[0]+.35,gym.t[1]],[gym.s[1]-.25,gym.t[1]],g(71,8.9)+.24,2.66,[0,1])
 // Bay between the long link and the gym.
 field(body,'link',[58.8,3.3],[62.8,3.3],g(61,3.6)+.2,2,[0,1])
 // End of the L wing, from the gate to the corner, under the lower row of slits.
 field(body,'wing',[wing.east,wing.south-.3],[wing.east,wing.north+.35],g(17.4,24)+.12,1.42,[1,0])
 field(detail,'marks',[wing.east-3.2,wing.north],[wing.east-8.6,wing.north],g(12,18.6)+.62,1.35,[0,-1])
}
