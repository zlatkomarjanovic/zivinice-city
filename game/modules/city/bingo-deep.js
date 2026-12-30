// The covered street level is the only parking deck.
const {floor}=Math
export const PITCH=2.5
export function bayRows({columnsU,core,stair,lanes}){
 const edges=[-61.7,...columnsU,-7,1.2,9.1],rows=[]
 // Behind the second aisle only the two lanes at u -10.9 and -43.7 run on to the rear.
 const cross=(a,b)=>a<lanes.exit&&b>lanes.exit||a<lanes.entrySouth&&b>lanes.entrySouth
 const through=(a,b)=>cross(a,b)||a<lanes.entryNorth&&b>lanes.entryNorth
 for(let i=0;i<edges.length-1;i++){
  const a=edges[i],b=edges[i+1]
  let n=floor((b-a-.5)/PITCH),u=(a+b-n*PITCH)/2
  if(!through(a,b)&&a>=-61.7&&b>-56.95){
   // Beside the hall one bay stays free: the marked way to the doors and to the stair.
   if(b<=core[0])rows.push([u,n,-5.6,-.7],[u,n,-16.55,-11.7],[u,n,-21.4,-16.65])
   else rows.push([a+.3,2,-16.95,-12.5],[a+.3,2,-21.5,-17.05])
  }
  if(cross(a,b))continue
  rows.push([u,n,-32.8,-27.9],[u,n,-37.75,-32.85],[u,n,-49.15,-44.25])
  if(!(a<stair[1]&&b>stair[0]))rows.push([u,n,-54.1,-49.2])
  rows.push([u,n,-65.5,-60.6],[u,n,-70.4,-65.55])
 }
 return rows
}
// Legacy import used by traffic and the terrain composer. No negative lift.
export const isBelow=()=>false
export const withGarage=span=>span
