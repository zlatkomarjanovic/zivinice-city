// Timed from the simulation clock so that leaving the camera does not
// restart a visit. Opposite halves of one bench alternate their outings.
const RISE=1.9
export function parkVisit({seatIndex,side},time){
 const period=44+seatIndex*3.73
 const t=(time+seatIndex*12.6+(side>0?period/2:0))%period
 const fade=(start,duration)=>{
  const x=Math.min(1,Math.max(0,(t-start)/duration))
  return x*x*(3-2*x)
 }
 // Rising and sitting down take as long as in the recordings.
 const seat=1-fade(0,RISE)+fade(15,RISE)
 const distance=fade(RISE,3.4)-fade(10.2,3.55)
 const walk=fade(RISE,.52)-fade(RISE+2.88,.52)+fade(10.2,.52)-fade(13.23,.52)
 const turn=Math.PI*(fade(9.1,1.1)-fade(13.75,1.25))
 const action=t<.14||t>15?'sit':t>5.3&&t<8.95?
  ((Math.floor(time/period)+seatIndex)%2?'look':'phone'):''
 return {seat,rising:t<RISE,walk,turn,action,offset:3.08*distance}
}
