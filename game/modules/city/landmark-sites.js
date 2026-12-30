// Placement of the landmark_* kit assets (civic workstream). Each asset
// replaces its old stand-in only when it loads; see the .md notes for sources.
import {council} from './council.js'
import {kugla} from './kugla.js'
import {brickPaving} from './brick-paving.js'
// The photographs show the pavement running up to the steps of the Bezistan, without
// lawn. It falls from the footway (.28) to the lowest step. Local axes as in walk-centre.js.
const [bx,bz,ba]=[98.75,-110.35,1.212],FRONT=[-7.2,8.5,18,23.75]
export function bazaarFloor(x,z){
 const c=Math.cos(ba),s=Math.sin(ba),u=(x-bx)*c+(z-bz)*s,v=(z-bz)*c-(x-bx)*s,[a,b,near,far]=FRONT
 return u>a-.01&&u<b+.01&&v>near-.01&&v<far+.01?.03+.245*Math.min(1,Math.max(0,(v-19.6)/(far-19.6))):0
}
function bazaarPaving(city){
 const c=Math.cos(ba),s=Math.sin(ba),at=(u,v)=>[bx+u*c-v*s,bz+u*s+v*c],[a,b,near,far]=FRONT
 brickPaving(city,{name:'Bezistan / pločnik',area:[at(a,near),at(b,near),at(b,far),at(a,far)],dir:[c,s],from:at(0,near),
  height:(x,z)=>city.ground(x,z)+bazaarFloor(x,z)})
}
export function landmarkSites(city,lm){
 // The water tower needs no asset of the kit.
 if(city.D){const tower=kugla(city),tick=lm.tick;lm.tick=(x,z)=>{tick?.(x,z);tower.tick(x,z)}}
 if(!city.kit?.has)return
 const {ground}=city
 const at=(name,x,z,yaw=0,opt={})=>lm.place(name,x,ground(x,z)-.04,z,yaw,opt)
 // Replace the former short rear wing and tower as one assembly.
 if(city.kit.has('landmark_gradska_uprava')){
  const hall=council(city),tick=lm.tick
  lm.retire([[-2.18,-335.3,1.24,-32,32,-14,9],[-2.18,-335.3,1.24,13.5,31,-25,-12.5]])
  lm.tick=(x,z)=>{tick(x,z);hall.tick(x,z)}
 }
 if(city.kit.has('landmark_autobuska_stanica')){
  lm.retire([[-66,186,.856,-18,18,-8,5],[-66,186,.856,-24,16,-20,-12]])
  at('landmark_autobuska_stanica',-66,186)
 }
 if(city.kit.has('landmark_bezistan')){
  lm.retire([[98.75,-110.35,1.212,-8.2,8.2,-21.5,21.5]])
  at('landmark_bezistan',98.75,-110.35)
  bazaarPaving(city)
 }
}
