// Local s along the street wing's long parking face, t towards the flats.
// The public pavement is 14 cm higher than the car park. Use the same
// transition for the walking surface, tyres and the visible paving.
import {kit,finishOf,plan,inside,turned} from './school-kit.js'
const L=turned(28,-54.1,Math.atan2(14.4,38.4))
const strip=(a,b,c,d)=>[[a,c],[b,c],[b,d],[a,d]]
const clamp=t=>Math.min(1,Math.max(0,t))
const kerb=t=>46.39+.073*t
const rise=(s,t)=>{
 const left=44+1.45*clamp((t-4.6)/26.8)
 return .175+.137*clamp((s-left)/(kerb(t)-.12-left))
}
const throat=(s,t)=>.176+.115*clamp((s-46.94)/4.5)
const beds=[4,17,30,43]
const entry=[
 // Infill between the visitor apron and Alije Izetbegovica paving.
 ['paving',strip(46.93,51.71,-16.8,-11.76),throat],
 ['paving',[[40.97,-.03],[46.5,-.03],[46.76,4.6],[43.8,4.6],[43.8,2.18],[40.97,2.18]],rise],
 ['paving',[[43.8,4.6],[46.76,4.6],[48.95,31.42],[45.43,31.42]],rise],
 // Back of the parking lot and the two short sides of the neighbouring block.
 ['paving',[[-.14,0],[.29,0],[.29,2.2],[2.03,2.2],[2.03,28.99],[-1.52,28.83],[-1.52,25.94],[-1.16,25.94]],.182],
 ['paving',[[-.23,30.04],[2.03,30.16],[2.03,35.32],[.01,35.32]],.184],
 ['paving',[[2,35.29],[36,35.29],[36.4,36.39],[35.12,36.39],[35.1,41.5],[21.06,41.78],[20.91,36.9],[5.64,37.23],[2,37.36]],.18]
]
let first=.2
for(const s of beds){
 entry.push(['paving',strip(first,s-.81,2.18,4.61),.182])
 first=s+.81
}
const pits=beds.map(s=>strip(s-.81,s+.81,2.18,4.61))
for(const p of pits)entry.push(['earth',p,.162])
export function healthOffset(x,z){
 if(x<14||x>96||z< -110||z> -9)return 0
 const [s,t]=plan(L,x,z)
 for(const [type,p,h] of entry)if(inside(p,s,t))return type==='earth'?0:typeof h==='number'?h:h(s,t)
 // Support the existing visitor bays and service apron on their own slabs.
 if(s>=41&&s<=47&&t>=-40.7&&t<0)return .17
 if(t>=4.6&&t<=35.3&&s>=2&&s<=44+1.45*(t-4.6)/26.8){
  if(t>14.9&&t<25.1&&(s>7.4&&s<9||s>36.5&&s<38.1))return 0
  return .17
 }
 return 0
}
// These inputs store the frame rotation used by Object3D, but life.js
// takes the heading and applies its negative to both wheels and car body.
export const bayHeading=([x,z,angle])=>[x,z,-angle]
export function healthLinks(city,root){
 const K=kit(city,L),group=new city.T.Group()
 group.name='Dom zdravlja · spojevi'
 group.userData.live=true
 root.add(group)
 for(const [key,p,h] of entry)K.pave(key,p,typeof h==='number'?h:(s,t)=>K.g(s,t)+h(s,t),{step:1.3,skirt:'kerb'})
 for(const p of pits)K.kerb('kerb',[...p,p[0]],.085,.202,.11)
 // Bay dividers parallel to the actual facade, clear of the entry ramp.
 for(const t of [-37.2,-34.4,-31.6,-28.8,-15.8,-13,-10.2,-7.4,-4.6]){
  K.pave('line',strip(42.25,46.63,t-.045,t+.045),.183,{step:1.5})
 }
 K.finish(group,group,finishOf(city),group.name)
 return group
}
