// The three signal junctions and their light plan. One source for the lamps (signals.js), the
// drivers (traffic.js) and the Node simulation (traffic.mjs), so nobody drives by other lights
// than the ones that are seen. Times are game estimates, no reference shows the real plan.
//
// Aspects: 0 red, 1 amber after green, 2 green, 3 red and amber before green.
export const junctions=[
 {name:'Toplička',centre:[601.84,814.38],phase:4,arms:[
  [[602.39,888.92],8,0],[[598.8,718.23],8,0],[[736.15,791.87],7,1],[[472.57,839.54],5,1]]},
 {name:'Rudarska',centre:[589.73,612.93],phase:17,arms:[
  [[598.8,718.23],8,0],[[586.43,577.53],8,0],[[640.64,644.49],5,1],[[581.37,607.87],5,1]]},
 {name:'Bingo',centre:[-581.84,-1028.9],phase:31,wide:true,arms:[
  [[-612,-1041.89],12.7,0], [[-552.67,-1016.17],12.7,0],
  [[-585.68,-1065.22],12.7,1],[[-580.61,-1009.22],12.7,1]]}
]
export const heading=(a,b)=>Math.atan2(b[0]-a[0],a[1]-b[1])
// Distance of the stop bar from the middle of the junction.
export const barAt=(wide,axis)=>wide?13:axis===0?11.7:12.9
// Green from, amber from, red from, per axis. The wide junction has an own phase for its left
// turn pockets. Between two phases everybody has red for two seconds or more.
const PLAN={plain:{cycle:48,go:[[0,23,26],[28,43,46]]},
 wide:{cycle:64,go:[[0,17,20],[35,46,49]],left:[[22,30,32],[51,60,62]]}}
export const cycle=wide=>(wide?PLAN.wide:PLAN.plain).cycle
const RISE=1.6
export function aspect(wide,axis,left,seconds){
 const plan=wide?PLAN.wide:PLAN.plain,[green,amber,red]=(wide&&left?plan.left:plan.go)[axis]
 const t=(seconds%plan.cycle+plan.cycle)%plan.cycle
 if(t>=green&&t<amber)return 2
 if(t>=amber&&t<red)return 1
 return (green-t+plan.cycle)%plan.cycle<RISE?3:0
}
// Rows as signals.js keeps them, without lamps. For the simulation.
export const controllers=()=>junctions.flatMap(({centre,wide,arms,phase})=>arms.map(([approach,,axis])=>{
 const angle=heading(approach,centre),p=barAt(wide,axis)
 return {axis,angle,phase,centre,wide,stop:[centre[0]-p*Math.sin(angle),centre[1]+p*Math.cos(angle)],nodes:[],state:0,left:0}}))
export function advance(rows,seconds){for(const r of rows){r.state=aspect(r.wide,r.axis,false,seconds+r.phase);r.left=r.wide?aspect(true,r.axis,true,seconds+r.phase):r.state}}
// What a driver on the lane l sees for the turn m.
export const lampFor=(l,m)=>l.light.wide&&(l.pocket==='left'||m.turn<-.6)?l.light.left:l.light.state
