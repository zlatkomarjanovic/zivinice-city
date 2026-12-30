// The map draws footpaths of the Spomen-park a few metres beside the red walks that were surveyed
// there. They lay under and across the red paving. What runs beside it goes, the rest ends at it.
import {PAVING,onPaving,inSteps} from './lily-park.js'
const {hypot,cos,sin,atan2,ceil}=Math
const a0=-atan2(14.83,32.61),O=[1,-415.91]
export const toPark=(x,z)=>[(x-O[0])*cos(a0)-(z-O[1])*sin(a0),(x-O[0])*sin(a0)+(z-O[1])*cos(a0)]
const seg=(p,a,b)=>{const l=(b[0]-a[0])**2+(b[1]-a[1])**2||1e-9,t=Math.max(0,Math.min(1,((p[0]-a[0])*(b[0]-a[0])+(p[1]-a[1])*(b[1]-a[1]))/l));return hypot(a[0]+(b[0]-a[0])*t-p[0],a[1]+(b[1]-a[1])*t-p[1])}
export function parkGap(x,z){
 const p=toPark(x,z);if(onPaving(...p)||inSteps(...p))return 0
 let d=1e9;for(const r of PAVING)for(let i=0;i<r.length;i++)d=Math.min(d,seg(p,r[i],r[(i+1)%r.length]));return d
}
// The survey replaces two additional sources: the 28 cm raised concrete
// network in sidewalks.json and the 16 cm Blender paths under it.
const limits=[[-14,-17],[-4,-31.5],[4,-31.5],[40,-4],[40,6],[6,35.9],[-6,35.9],[-14,17]]
const survey=limits.map(([u,v])=>[O[0]+u*cos(a0)+v*sin(a0),O[1]-u*sin(a0)+v*cos(a0)])
export function oldMemorialPath(x,z){
 if(x< -24||x>42||z< -450||z> -376)return false
 const [u,v]=toPark(x,z)
 for(let i=0,j=limits.length-1;i<limits.length;j=i++){
  const [a,b]=limits[j],[c,d]=limits[i]
  if((c-a)*(v-b)<(d-b)*(u-a))return false
 }
 return true
}
export function trimParkPaths(D){
 const cuts=D.walkMouths??=[]
 if(!cuts.includes(survey))cuts.push(survey)
 // The other tables count roads by their place, so every road keeps its own.
 const more=[]
 D.roads.slice().forEach((road,at)=>{const out=[]
  const line=road[2]
  if(road[0]!=='path'||!line.some(([x,z])=>hypot(x-O[0],z-O[1])<75))return
  const pts=[line[0]]
  for(let i=1;i<line.length;i++){const [a,b]=line[i-1],[c,d]=line[i],n=ceil(hypot(c-a,d-b));for(let k=1;k<=n;k++)pts.push([a+(c-a)*k/n,b+(d-b)*k/n])}
  const gap=pts.map(p=>parkGap(...p))
  if(Math.min(...gap)>4.5)return
  let run=[]
  const close=end=>{
   if(run.length>6){
    // Up to the red stones, no farther.
    let i=run[0]-1,j=end;const head=[],tail=[]
    if(i>=0&&gap[i]<=4.5)for(let k=0;k<6&&i>=0&&gap[i]<gap[i+1];k++,i--){head.unshift(i);if(gap[i]<=0)break}
    if(j<pts.length)for(let k=0;k<6&&j<pts.length&&gap[j]<gap[j-1];k++,j++){tail.push(j);if(gap[j]<=0)break}
    out.push([road[0],road[1],[...head,...run,...tail].map(k=>pts[k]).filter((_,k,q)=>k%3===0||k===q.length-1),...road.slice(3)])
   }
   run=[]
  }
  for(let i=0;i<pts.length;i++)if(gap[i]>4.5)run.push(i);else close(i)
  close(pts.length)
  D.roads[at]=out.shift()||[road[0],.2,[[O[0]-1,O[1]],[O[0]-.9,O[1]]],...road.slice(3)];more.push(...out)
 })
 D.roads.push(...more)
}
