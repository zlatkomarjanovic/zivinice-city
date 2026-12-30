// Sharpness that follows the computer. When the picture stays under about 28 frames a second,
// it gets fewer points, one step at a time, and says so on the screen. A step that does not
// help is taken back (then the processor is the slow part) and nothing more is tried.
// Setting "auto" in the menu, page Grafika, turns it off. It never goes up again by itself:
// a picture that keeps changing its size is worse than a soft one.
export const STEPS=[1,.85,.72,.6]
const SLOW=36,FRAMES=90,CALM=30000
export function autoScale({on,apply,say}){
 let step=0,list=[],last=0,rest=0,before=0,done=false,slow=0
 const begin=()=>{list=[];before=0;slow=0}
 return {
  get factor(){return on()?STEPS[step]:1},
  reset(){step=0;done=false;begin()},
  // now: time of this frame in ms. busy: loading, menu, travel, nothing to judge by.
  tick(now,busy){
   const ms=now-last;last=now
   if(busy||!on()){rest=now+CALM;list=[];slow=0;return}
   if(done||now<rest||ms>400)return
   list.push(ms);if(list.length<FRAMES)return
   const mid=list.sort((a,b)=>a-b)[FRAMES>>1];list=[]
   if(before&&mid>before*.94){step--;done=true;before=0;apply();say('Oštrina slike je vraćena, jer manja nije pomogla.');return}
   before=0
   if(mid<=SLOW){slow=0;return}
   // Three slow stretches in a row: the town around the player may still be arriving.
   if(++slow<3)return
   slow=0
   if(step===STEPS.length-1){done=true;return}
   step++;before=mid;rest=now+1500;apply()
   say('Slika je smanjena na '+Math.round(STEPS[step]*100)+' % da igra teče. Meni, Grafika: Automatska oštrina.')
  }
 }
}
