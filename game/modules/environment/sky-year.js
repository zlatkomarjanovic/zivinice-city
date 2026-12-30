import {Vector4} from 'three'
// What the year does to leaves, grass and ground, for every shader that wants it: one
// shared vector zvYear = (turn, bare, bloom, dry), all 0 to 1. weather.js fills it once a
// frame from the clock of the world (leafAt in world-clock.js), so nothing is recompiled
// and every change is as slow as the season. turn: leaves turn yellow and red. bare: they
// have fallen. bloom: blossom of spring. dry: grass without green.
export const zvYear={value:new Vector4()}
export const yearPars=`
 #ifndef ZV_YEAR
 #define ZV_YEAR
 uniform vec4 zvYear;
 #endif
`
const clamp=v=>Math.max(0,Math.min(1,v))
// leaf: of the clock, or null. held: values of a weather that the player chose. Its winter
// also takes the leaves and its fog belongs to October, as before the clock existed.
export function yearly(leaf,held=null){
 const v=zvYear.value,l=leaf||{turn:0,bare:0,bloom:0,dry:0}
 v.set(l.turn,l.bare,l.bloom,l.dry)
 if(held){
  v.x=Math.max(v.x,clamp((held.fog-.3)/.6));v.y=Math.max(v.y,held.snow);v.z*=1-held.snow;v.w=Math.max(v.w,held.snow*.8)
 }
}
