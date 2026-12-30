// Writes ../Assets/Street/road-overrides.json: the smallest sideways move that takes a mapped
// road out of the buildings beside it.
//   node geo-roads.mjs [--dry] [--roads=278,992,...]
// The footprints come from the full replay, so houses made by a module count as well.
// Method: walls left and right are measured every 0.5 m. The centreline keeps half its width
// plus 0.5 m to a wall (less only where there are walls on both sides), eases in and out over
// 15 m and stays exactly on its junctions. Where the gap itself is too narrow the width of the
// way is reduced, never under 3.2 m.
import {writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {full,ASSETS} from './geo-state.mjs'
import {solidsOf,waysOf} from './geo-check.mjs'
import {Grid,meet,box,lengthOf,smooth} from './geo-math.mjs'
const {abs,min,max,hypot,round,floor}=Math
const TAPER=15,MARGIN=.5,STEP=.5,NARROW=3.2,FAR=9
// Audit rows 38 to 40 and recommendation 9. Alije Izetbegovića and the M-18 are surveyed and never moved.
export const ROADS=[278,992,104,9,935,1075,1054,927,280,103,417,259]
// Yard in the far south-west. Its service roads were mapped in 2026, the halls in 2011 from
// other imagery, about 10 m apart. Nothing on the ground is confirmed, so the roads go around
// the west walls of the halls, which is the shortest change that opens them.
const YARD=[
 {road:1118,vertices:[[1,-1780.6,-2503.7],[2.35,-1849.2,-2516.9]],why:'junction with way 1117 moved to the west side of hall 123452141 and 2 m off hall 123452137'},
 {road:1117,vertices:[[0,-1849.2,-2516.9],[1,-1845.6,-2559.6],[2,-1838.4,-2564.1],[4,-1784.6,-2563.2],[5,-1780.6,-2566.6],[6,-1779.4,-2548.2],[7,-1780.6,-2503.7]],why:'crosses halls 123452141 and 123452142 on the map, led around their west walls'},
 {road:1116,vertices:[[0,-1780.6,-2566.6],[.45,-1778.2,-2585]],why:'starts inside hall 123452142 on the map'}
]
// Recommendation 11: the only isolated footpath in town ends short of Željeznička on both sides.
const JOIN=[
 {road:907,vertices:[[-1,-8,205.45],[3,73.29,159.65]],why:'footpath joined to way 277 at both ends'}
]
const r2=v=>round(v*100)/100

export function fit(road,ways,solids,{exact=false}={}){
 const r=ways[road],path=r.path,total=lengthOf(path),grid=new Grid(24);for(const s of solids)if(!s.open)grid.add(s.box,s)
 const at=[0];for(let i=1;i<path.length;i++)at.push(at[i-1]+hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]))
 const pose=s=>{
  let i=1;while(i<path.length-1&&at[i]<s)i++
  const a=path[i-1],b=path[i],L=at[i]-at[i-1]||1,t=max(0,min(1,(s-at[i-1])/L))
  return {i:i-1+t,x:a[0]+(b[0]-a[0])*t,z:a[1]+(b[1]-a[1])*t,nx:-(b[1]-a[1])/L,nz:(b[0]-a[0])/L}
 }
 const n=Math.ceil(total/STEP)+1,wallL=new Float64Array(n).fill(FAR),wallR=new Float64Array(n).fill(FAR)
 for(let k=0;k<n;k++){
  const p=pose(k*STEP)
  for(const s of grid.near([p.x-FAR,p.z-FAR,p.x+FAR,p.z+FAR]))for(let e=0,f=s.p.length-1;e<s.p.length;f=e++){
   const u=meet([p.x,p.z],[p.x+p.nx*FAR,p.z+p.nz*FAR],s.p[f],s.p[e]),v=meet([p.x,p.z],[p.x-p.nx*FAR,p.z-p.nz*FAR],s.p[f],s.p[e])
   if(u!==null)wallR[k]=min(wallR[k],u*FAR)
   if(v!==null)wallL[k]=min(wallL[k],v*FAR)
  }
 }
 // A corner just ahead counts already.
 const near=(w,k)=>min(w[max(0,k-2)],w[max(0,k-1)],w[k],w[min(n-1,k+1)],w[min(n-1,k+2)])
 let gap=1e9,from=n,to=-1;const L=[],R=[];for(let k=0;k<n;k++){L.push(near(wallL,k));R.push(near(wallR,k));const g=L[k]+R[k];gap=min(gap,g);if(g<r.w+.05){from=min(from,k);to=k}}
 // Only the stretch between the walls gets narrower, with 3 m before and after. A rest of less
 // than 8 m joins it.
 const want=gap<r.w+.05?max(NARROW,floor((gap-.05)*10)/10):r.w;let slim=null
 if(want<r.w){slim=[max(0,from*STEP-3),min(total,to*STEP+3)];if(slim[0]<8)slim[0]=0;if(slim[1]>total-8)slim[1]=total}
 const half=L.map((_,k)=>(slim&&k*STEP>=slim[0]&&k*STEP<=slim[1]?want:r.w)/2)
 const target=L.map((l,k)=>{
  if(l>=r.w/2-.02&&R[k]>=r.w/2-.02)return 0
  const lo=half[k]+MARGIN-l,hi=R[k]-half[k]-MARGIN
  return lo<=hi?max(lo,min(hi,0)):(lo+hi)/2
 })
 // Junctions stay where they are.
 const fixed=path.map((p,i)=>ways.some(w=>w.i!==road&&(w.kind==='road'||w.kind==='path')&&w.path.some(q=>hypot(q[0]-p[0],q[1]-p[1])<.05))?at[i]:null).filter(v=>v!==null)
 const reach=Math.ceil(TAPER/STEP),off=target.map((_,k)=>{
  let best=0
  for(let j=max(0,k-reach);j<=min(n-1,k+reach);j++){const v=target[j]*smooth(1-abs(j-k)*STEP/TAPER);if(abs(v)>abs(best))best=v}
  // The easing must not push the road into the wall opposite.
  const lo=half[k]+.05-L[k],hi=R[k]-half[k]-.05
  best=lo<=hi?max(lo,min(hi,best)):(lo+hi)/2
  const s=k*STEP,d=fixed.length?min(...fixed.map(f=>abs(f-s))):1e9
  return best*smooth(d/min(TAPER,6))
 })
 if(!off.some(v=>abs(v)>.02)&&want===r.w)return null
 const value=s=>{const k=min(n-1.001,s/STEP),i=k|0;return off[i]+(off[i+1]-off[i])*(k-i)}
 // Keep a sample only where the moved line would otherwise leave the curve by more than 4 cm.
 const keep=new Set([...at,...(slim||[])]),all=[...at,...off.map((_,k)=>min(total,k*STEP))].sort((a,b)=>a-b)
 for(let pass=0;pass<40;pass++){
  const s=[...keep].sort((a,b)=>a-b);let added=false
  for(let i=1;i<s.length;i++){
   let worst=.04,pick=null
   for(const q of all)if(q>s[i-1]+1&&q<s[i]-1){const e=abs(value(q)-(value(s[i-1])+(value(s[i])-value(s[i-1]))*(q-s[i-1])/(s[i]-s[i-1])));if(e>worst){worst=e;pick=q}}
   if(pick!==null){keep.add(pick);added=true}
  }
  if(!added)break
 }
 const vertices=[]
 for(const s of [...keep].sort((a,b)=>a-b)){
  const v=value(s),k=at.indexOf(s);if(abs(v)<.005&&(k>=0||!slim?.includes(s)))continue
  if(k>=0){
   // At a bend move along the mean normal of both sides.
   const a=pose(max(0,s-.01)),b=pose(min(total,s+.01)),f=max(.5,1+a.nx*b.nx+a.nz*b.nz);vertices.push([k,r2(path[k][0]+(a.nx+b.nx)/f*v),r2(path[k][1]+(a.nz+b.nz)/f*v)])
  }else{const p=pose(s);vertices.push([round(p.i*1e4)/1e4,r2(p.x+p.nx*v),r2(p.z+p.nz*v)])}
 }
 const far=off.reduce((m,v)=>max(m,abs(v)),0)
 return {road,name:r.name,vertices,...(slim?{narrow:[...slim.map(s=>at.includes(s)?at.indexOf(s):round(pose(s).i*1e4)/1e4),want]}:{}),why:`moved up to ${far.toFixed(2)} m away from the footprints beside it`+(slim?`, ${(slim[1]-slim[0]).toFixed(0)} m of it ${want} m wide instead of ${r.w} because the walls are ${gap.toFixed(2)} m apart`:'')}
}

if(process.argv[1]?.endsWith('geo-roads.mjs')){
 const pick=process.argv.find(a=>a.startsWith('--roads='))?.slice(8).split(',').map(Number)||ROADS
 const state=await full({roads:null}),solids=solidsOf(state),ways=waysOf({roads:state.rawRoads})
 const rows=[...pick.map(i=>fit(i,ways,solids)).filter(Boolean),...YARD,...JOIN].map(r=>{const p=state.rawRoads[r.road][2];return {road:r.road,name:state.rawRoads[r.road][3]||'',count:p.length,first:p[0],...(r.narrow?{narrow:r.narrow}:{}),vertices:r.vertices,why:r.why}})
 for(const r of rows)console.log(r.road,r.name,r.vertices.length,'vertices',r.narrow?JSON.stringify(r.narrow):'',r.why)
 if(!process.argv.includes('--dry')){
  writeFileSync(join(ASSETS,'Street','road-overrides.json'),'{\n"note":"Centreline corrections for road-overrides.js. Index is a position on the original line of world.json. Written by geo-roads.mjs, checked with geo-check.mjs --roads. Estimated from footprints, not surveyed.",\n"roads":[\n'+rows.map(r=>JSON.stringify(r)).join(',\n')+'\n]}\n')
  console.log('road-overrides.json written,',rows.length,'roads')
 }
}
