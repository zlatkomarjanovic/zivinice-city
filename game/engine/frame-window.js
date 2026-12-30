// Rolling frame intervals for the diagnostics overlay. Only the stats view allocates this.
export function frameWindow(size=600){
 const samples=new Float64Array(size)
 let count=0,next=0,last=null
 function push(now,playing=true){
  if(!playing){last=null;return}
  if(last!==null&&now>last){
   samples[next]=now-last
   next=(next+1)%size
   if(count<size)count++
  }
  last=now
 }
 function read(){
  if(!count)return null
  const sorted=samples.slice(0,count).sort()
  const percentile=q=>sorted[Math.ceil(count*q)-1]
  let total=0,slow=0,hitches=0
  for(const dt of sorted){total+=dt;if(dt>18)slow++;if(dt>50)hitches++}
  return {count,ms:Math.round(total),fps:+(1000*count/total).toFixed(2),p95:+percentile(.95).toFixed(2),p99:+percentile(.99).toFixed(2),worst:+sorted[count-1].toFixed(2),slow,hitches}
 }
 return {push,read}
}
