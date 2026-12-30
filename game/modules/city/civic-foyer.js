import {inTurns} from './engine/in-turns.js'
import {lobbySteps} from './civic-lobby.js'
// Local axes follow the measured portals. +z faces the street. Interiors
// are set dressing, bounded behind the existing doorway collisions.
const bronze=0x484647,alum=0xacaea8,black=0x23282b,red=0xa4382d
export function foyer(...args){return inTurns(null,foyerSteps(...args))}
export function* foyerSteps(f,sport,kit){
 const {box:b,pipe:q}=f
 const spacing=sport?1.987:2.735
 const half=spacing*2.5,z=sport?.48:.337
 const sill=sport?.231:.196,head=sport?3.16:3.32
 const ceiling=head+.054
 const paint=sport?red:0xe5e1d8
 // Continuous room, with a single pane per leaf and a warm light shelf.
 b(0x303536,0,head-.009,z-.043,2*half+.085,.121,.19,1)
 b(0x777571,0,sill-.059,z-.014,2*half+.115,.124,.224,1)
 for(let i=-2;i<=2;i++){
  const x=i*spacing,door=sport?Math.abs(i)<2:i===-2||i===0
  const mid=door?2.319:2.441
  const span=spacing-.138,part=span/(door||sport?2:3)
  const pieces=door||sport?2:3
  for(let k=0;k<pieces;k++){
   const u=x+(k-(pieces-1)*.5)*part
   for(const [l,h] of [[sill,mid],[mid,head]]){
    b(0x80949a,u,(h+l)/2,z,part-.026,h-l-.029,.012,11)
    for(const side of [-1,1]){
     b(black,u+side*(part/2-.014),(h+l)/2,z+.005,.028,h-l-.024,.025,1,true)
     b(alum,u+side*(part/2-.013),(h+l)/2,z+.031,.025,h-l,.039,1,true)
    }
   }
   if(door){
    b(0xa9aaa5,u,sill+.088,z+.031,part-.021,.158,.046,1)
    b(bronze,u,sill+.016,z+.072,part-.023,.022,.036,1,true)
    for(const h of [1.142,1.184])b(0xe7ede6,u,h,z+.011,part-.094,.017,.005,0,true)
    const handle=u+(k===0?1:-1)*(part*.5-.122)
    q(alum,[handle,.94,z+.148],[handle,1.648,z+.148],.039,1,true)
    for(const h of [.993,1.59])q(bronze,[handle,h,z+.041],[handle,h,z+.147],.033,1,true)
    for(const h of [.483,1.943])b(0x777c79,u+(k?1:-1)*(part/2-.043),h,z+.069,.048,.122,.044,1,true)
    b(0x676b69,u,mid-.103,z-.086,.307,.086,.091,1,true)
   }
  }
  for(const s of [-1,1]){
   b(sport?bronze:alum,x+s*(spacing/2-.032),(head+sill)/2,z,.073,head-sill,.193,1)
   b(black,x+s*(spacing/2-.075),(head+sill)/2,z+.078,.016,head-sill,.041,1,true)
  }
  for(const y of [mid,sill+.025,head-.03])b(alum,x,y,z+.039,span+.024,.064,.102,1)
 }
 // Behind the glass: a slab under the frame, the painted reveals outside
 // the outer posts, and the furnished room of civic-lobby.js.
 const floor=sill-.003,side=half+.08
 b(0x555450,0,floor-.075,-3+z/2,2*side,.12,6+z,0)
 for(const s of [-1,1])b(paint,s*(side+.11),head*.5,z-.147,.298,head,.488)
 // The boarded soffit of the hall porch runs on at 3.15 m: stay below it.
 yield* lobbySteps({kit,pt:f.pt,sport,half,z,floor,ceiling:sport?3.135:ceiling})
}
