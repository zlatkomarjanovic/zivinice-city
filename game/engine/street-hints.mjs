// Only the coarse street cells needed by coveredAt, never the entire district.
import {centreStart} from '../arrival.js'
import {storyArrival} from '../history-view.js'
import {historySites} from '../history-sites.js'

function discover(paths,points,base,version){
 const params=new URLSearchParams(location.search)
 if(params.get('engine')==='classic'||params.get('ahead')==='0'||params.get('gpu')==='compact')return
 const id=params.get('historija'),at=params.get('at')
 const [x,z]=Object.hasOwn(points,id)?points[id]:at?at.split(',').map(Number):points.centre
 if(!Number.isFinite(x)||!Number.isFinite(z)||Math.max(Math.abs(x),Math.abs(z))>4200)return
 for(let i=Math.floor((x-31)/128);i<=Math.floor((x+31)/128);i++){
  for(let j=Math.floor((z-31)/128);j<=Math.floor((z+31)/128);j++){
   const cell=i+'_'+j
   if(!paths[j]?.some(([a,b])=>i>=a&&i<=b))continue
   const link=document.createElement('link')
   link.rel='preload';link.as='fetch';link.crossOrigin='anonymous';link.fetchPriority='high'
   link.href=base+'1/'+cell+'.zt?v='+version
   document.head.append(link)
  }
 }
}
export function streetHints(city,map){
 const points={centre:centreStart.slice(0,2)}
 for(const site of historySites)points[site.id]=storyArrival(site).slice(0,2)
 const paths={},rows=new Map()
 for(const t of map.tiles){
  const cell=t.i+'_'+t.j
  if(t.level!==1||t.from>=0||t.file&&t.file!=='1/'+cell+'.zt')continue
  if(!rows.has(t.j))rows.set(t.j,[])
  rows.get(t.j).push(t.i)
 }
 for(const [j,row] of rows){
  const ranges=paths[j]=[]
  for(const i of row.sort((a,b)=>a-b)){
   const last=ranges.at(-1)
   if(last&&i===last[1]+1)last[1]=i
   else ranges.push([i,i])
  }
 }
 const args=[paths,points,city.base,city.v].map(x=>JSON.stringify(x).replaceAll('<','\\u003c'))
 return '<script>('+discover+')('+args[0]+','+args.slice(1).join(',')+')</script>'
}
