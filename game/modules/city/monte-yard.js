// The yard behind HT Eronet, the pharmacy and the long block 238956302, between Maršala Tita and
// Ulica Alije Izetbegovića. Bare grass reached the shop windows here. Outlines of the houses come
// from the map (measured), the walk, the seats and the planting are an estimate: no photograph or
// film of this yard was found.
import {brickPaving} from './brick-paving.js'
import {GREY,RED} from './fountain-paths.js'
import {boxwood} from './park-details.js'
const d=[.3222,.9467],n=[-.9467,.3222],o=[-18.2,-302.5]
// t runs along the back wall of the block to the south, v away from it.
export const yardAt=(t,v)=>[o[0]+d[0]*t+n[0]*v,o[1]+d[1]*t+n[1]*v]
const LEVEL=.262
export const yardWalk=[yardAt(-7,.2),yardAt(35.9,.2),[3.3,-271.8],[4.7,-267.9],[-8.47,-263.86],yardAt(14.4,3.3),yardAt(14.4,8.2),yardAt(6.4,8.2),yardAt(6.4,3.3),yardAt(-7,3.3)]
const inside=(x,z)=>{let c=false;for(let i=0,j=yardWalk.length-1;i<yardWalk.length;j=i++){const [a,b]=yardWalk[i],[u,v]=yardWalk[j];if((b>z)!==(v>z)&&x<(u-a)*(z-b)/(v-b)+a)c=!c}return c}
export const yardHeight=(x,z)=>x>-32&&x<6&&z>-312&&z<-262&&inside(x,z)?LEVEL:0
export const yardTrees=[[-28.6,-302.4,.62],[-30.4,-295.6,.7],[-27.2,-288.8,.58]]
export function monteYard(city){
 const {T,scene,ground,kit,D}=city,root=new T.Group();root.name='Dvorište iza Eroneta i apoteke';root.userData.street=true;scene.add(root)
 brickPaving(city,{name:'Dvorište / behaton',area:yardWalk,height:(x,z)=>ground(x,z)+LEVEL,dir:d,from:yardAt(0,0),field:GREY,bands:[[.5,.9,RED],[2.6,3,RED]],edge:{width:.1,drop:.26},parent:root})
 const yaw=Math.atan2(n[0],n[1])
 if(kit?.has?.('tree_linden_b'))root.add(kit.field('tree_linden_b',yardTrees.map(([x,z,k],i)=>[x,ground(x,z)+.02,z,2.4*i,k]),{near:[40,110],far:300,shadowFar:80,placed:true}).group)
 for(const [x,z] of yardTrees)D.circles.push([x,z,.28])
 const seats=[[8,7.5,Math.PI],[12.8,7.5,Math.PI]].map(([t,v,r])=>{const [x,z]=yardAt(t,v);D.circles.push([x,z,.55]);return [x,ground(x,z)+LEVEL,z,yaw+r,1]})
 if(kit?.has?.('prop_bench'))root.add(kit.field('prop_bench',seats,{cell:56,near:[30,76],far:210,placed:true}).group)
 const hedge=[]
 for(const [a,b,v] of [[-4,5.6,3.85],[15.4,23.5,3.85]])for(let t=a;t<b;t+=.66){const [x,z]=yardAt(t,v);hedge.push([x,ground(x,z)+.02,z,Math.atan2(-d[1],d[0]),.7+.08*Math.sin(9*t)])}
 const leaves=boxwood(T,root,hedge,scene.userData.surfaceTime)
 return (x,z)=>{const far=Math.hypot(x+16,z+288);root.visible=far<330;leaves.visible=far<70}
}
