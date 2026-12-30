// Generate presentation anchors against the existing, unchanged house and garden meshes.
// No cadastral overlay or photographic data is read. Run after changing door or plot layouts.
import {full} from './geo-state.mjs'
import {homeHooks} from './homes-hooks.js'
import {writeFileSync} from 'node:fs'
const {min,max,abs,ceil,hypot,sin,cos,round}=Math
const s=await full(),{D}=s,plan=D.yardPlan
if(!homeHooks.dress||!plan)throw Error('Missing houses')
const windows=new Map(),entries=[],plots=[],original=[],access=[],ornaments=[]
D.captureOpening=(i,o,x,y,z,yaw,front)=>{
 const style=Math.abs(Math.imul(D.blocks[i][1],723709019))%20
 if(o.kind==='door'||o.kind==='garage')entries.push([x,y,z,yaw,style,o.kind==='garage'?1:0])
 if(o.kind==='win'&&o.lv===0&&o.rw>=.9){
  if(!windows.has(i))windows.set(i,[])
  windows.get(i).push([x,y,z,yaw,style,o.rw,front])
 }
}
D.captureGarden=({i,seekPlace,world,YAW,mid,hu0,hu1,deep,p,gates,bad,stands,there,fenced})=>{
 const patch=seekPlace(1.7,1.1,(u,v)=>v*2+abs(u-mid),{step:1.25,slope:.13})||seekPlace(1.1,.8,(u,v)=>v+abs(u-hu1),{step:1.1,slope:.12})
 if(patch){const [x,z]=world(...patch);ornaments.push([x,z,YAW,i])}
 const runs=[]
 for(const [k,v] of p.entries()){
  const w=p[(k+1)%p.length],L=hypot(v.x-w.x,v.z-w.z)
  if(L<.9||v.tag==='far'||v.tag==='open'||v.tag==='river'||v.tag==='rail'||v.tag==='path')continue
  if(typeof v.tag==='number'&&v.tag<i&&sites.has(v.tag))continue
  const ux=(w.x-v.x)/L,uz=(w.z-v.z)/L,n=ceil(L/.19),at=j=>[v.x+ux*j*L/n,v.z+uz*j*L/n]
  let start=-1
  for(let j=0;j<=n+1;j++){
   const [x,z]=at(j)
   if(j<=n&&!bad(x,z,v.tag)&&!there(x,z,ux,uz)&&!gates.some(g=>hypot(x-(g.a[0]+g.b[0])/2,z-(g.a[1]+g.b[1])/2)<hypot(g.a[0]-g.b[0],g.a[1]-g.b[1])/2)){
    if(start<0)start=j
   }else if(start>=0){
    const a=at(start),b=at(j-1),len=hypot(a[0]-b[0],a[1]-b[1])
    if(len>.6&&stands({a,b}))runs.push({a,b,front:v.tag==='street',house:i,kind:'extra'})
    start=-1
   }
  }
 }
 plots.push(...runs)
 for(const g of gates)access.push({a:g.a,b:g.b,gate:true,house:i,car:g.car,posts:fenced,kind:'portal'})
}
const sites=new Set(plan.sites)
for(const i of sites)original.push(...plan.yard(i).lines)
for(const cell of homeHooks.dress.bake()){}
console.log('replay',sites.size,entries.length,windows.size,ornaments.length,original.length,plots.length,access.length,'rss',round(process.memoryUsage().rss/1e6))
writeFileSync('.venv/residential-local.json',JSON.stringify({entries,windows:[...windows],ornaments,original,plots,access}))
await import('./residential-index.mjs')
process.exit(0)
