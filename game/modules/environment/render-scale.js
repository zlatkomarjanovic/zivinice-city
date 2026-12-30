// Frame pacing uses whole windows and a recovery dead band. The former
// half-second stop timer resized the entire HDR stack on every short pause.
// The size drops only while the GPU is what limits the frame rate: busy is the
// share of a frame that the page itself spends, and when that is high (streaming,
// physics, thousands of draw calls) fewer pixels would only cost sharpness.
// A card that needs 22 ms for a full picture went down, had time again, went up and
// down again, every three seconds for ever: the owner saw that as flicker by day. A size
// that was too large is now left alone, for 20 s first and twice as long each time after.
export function renderScale(reduced=false){
 const levels=reduced?[.5,.6,.72,.82,.92,1]:[.6,.68,.76,.84,.92,1]
 const top=levels.length-1
 let i=top,total=0,frames=0,fast=0,slow=0,load=0,skip=.9,time=0,rose=-1e9,cap=top,until=0,wait=20
 function step(dt,still,busy=0,goal=60,lock=false,pause=false){
  if(lock||pause){
   total=frames=fast=slow=load=0;skip=.5
   if(lock)i=top
   return levels[i]
  }
  const target=Math.min(60,goal||60),low=target*55/60
  if(dt>0&&dt<.12){
   time+=dt
   if(skip>0){skip-=dt;return levels[i]}
   total+=dt;frames++;load+=busy
   if(total>=1.2){
    const fps=frames/total,paged=load/frames>.7
    slow=fps<low&&!paged?slow+1:0
    fast=fps>target*.966||paged&&fps<low?fast+1:0
    const down=!paged&&(fps<target*.45||slow>=2)&&i>0
    if(time>until)cap=top
    const up=fast>=(reduced?2:3)&&i<cap
    if(up)rose=time
    // Too much after all: this size was tried a moment ago.
    if(down&&time-rose<9){cap=i-1;until=time+wait;wait=Math.min(600,wait*2)}
    if(down||up){
     i+=down?-(reduced&&fps<32?Math.min(i,2):1):1
     slow=fast=0;skip=.55
    }
    total=frames=load=0
   }
  }
  return levels[i]
 }
 return step
}
