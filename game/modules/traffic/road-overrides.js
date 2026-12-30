// THE ROUNDED CENTRELINES FOR EVERYONE (traffic too): fitRoads() puts them into D.roads[i][2]
// before any other module runs, so D.roads, connections(D,network) and motorRoutes() already give
// smooth lines with the same row numbers. Bends are sampled every few metres (at most 6 degrees
// per piece), ends and junction points stay exactly where the map has them.
//   roundLines(roads,network)  the same step alone, for tools and tests, returns the rows changed
//   data: ../Assets/Street/road-lines.json, written by road-lines.mjs, {road,count,first,line:[cm x,cm z,...]}
//
// Measured corrections to the mapped centrelines, applied once right after loading.
// Data: ../Assets/Street/road-overrides.json, written by geo-roads.mjs.
//
//   {road, name, count, first:[x,z], vertices:[[index,x,z],...], narrow?:[from,to,width], why}
//
// index is a position on the ORIGINAL line. 3 moves vertex 3, 3.25 adds a vertex a quarter
// of the way from 3 to 4, -1 and count add one before the first and after the last.
// narrow cuts the way between two of those positions: the first part keeps its row, the narrow
// part and the rest become new rows at the end with the same traffic rule. So the row numbers
// that traffic rules, bridges and pins refer to stay valid.
// D.roads feeds the minimap, traffic, police zones, street furniture, gardens and lamps.
// Sidewalk points and the ends of garden walks beside the road move along with it, and
// mesh() moves the asphalt and the painted lines, so the visible road stays under the wheels.
// Since 24 December 2026 the asphalt, its round corners and its paint come finished from
// road-surface.py (key road of sidewalks.json), mesh() only puts them in the place of the old
// faces. Without that key everything below works on the old faces as before.
// It also ends the painted lines of the base mesh where another street opens (road-marks.js).
import {layoutKey,replayStreet} from './engine/street-bake.js'
import {roadEdges} from './roadedges.js'
import {roadArea,paintedEdges,baseLines,cutLines,edged} from './road-marks.js'
import {roadSurface,clearLanes} from './road-surface.js'
import rows from '../Assets/Street/road-overrides.json' with {type:'json'}
import scraps from '../Assets/Street/road-scraps.json' with {type:'json'}
import rounded from '../Assets/Street/road-lines.json' with {type:'json'}
const {min,max,hypot,floor,round}=Math

export function roundLines(roads,network,lines=rounded.roads,streets=[]){
 const done=[]
 if(globalThis.ZV_ROAD_LINES===false)return done // road-lines.mjs starts from the mapped line
 for(const row of lines){
  const road=roads[row.road],p=road?.[2]
  if(!p||p.length!==row.count||hypot(p[0][0]-row.first[0],p[0][1]-row.first[1])>.05||hypot(p.at(-1)[0]-row.last[0],p.at(-1)[1]-row.last[1])>.05)continue
  // Points that did not move stay the very same numbers, other modules look them up.
  const now=[];for(let i=0;i<row.line.length;i+=2){const x=row.line[i]/100,z=row.line[i+1]/100;now.push(p.find(q=>hypot(q[0]-x,q[1]-z)<.02)||[x,z])}
  const split=network?.splits?.[row.road]
  if(split){
   const at=k=>{let best=0;now.forEach((q,i)=>{if(hypot(q[0]-p[k][0],q[1]-p[k][1])<hypot(now[best][0]-p[k][0],now[best][1]-p[k][1]))best=i});return k===p.length-1?now.length-1:k?best:0}
   network.splits[row.road]=split.map(([a,b,dir])=>[at(a),at(b),dir])
  }
  for(const s of streets)if(s[1].length===p.length&&s[1].every((q,i)=>q[0]===p[i][0]&&q[1]===p[i][1]))s[1]=now
  road[2]=now;done.push({road:row.road,old:p,now})
 }
 return done
}

export function fitRoads(D,{network,walkData,housingData,streetBake}={},list=rows.roads){
 const zones=[],done=[]
 // The base mesh was painted on the lines as they are now, before anything moves.
 const first=D.roads.map(r=>[...r]),painted=paintedEdges(first,network?.rules),pieces=new Map()
 for(const row of list){
  const road=D.roads[row.road],path=road?.[2]
  // A new map export renumbers the roads. Leave the line alone instead of bending another one.
  if(!path||path.length!==row.count||hypot(path[0][0]-row.first[0],path[0][1]-row.first[1])>.05){console.warn('[roads] override does not fit the map, road',row.road);continue}
  const moves=new Map(row.vertices.map(([i,x,z])=>[i,[x,z]])),at=path.map((_,i)=>i)
  for(const i of moves.keys())if(!at.includes(i))at.push(i)
  at.sort((a,b)=>a-b)
  const on=i=>{
   const k=max(0,min(path.length-1,floor(i))),q=path[min(k+1,path.length-1)],t=max(0,min(1,i-k)),p=path[k]
   return [p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]
  }
  const old=at.map(on),now=at.map((i,k)=>moves.get(i)||old[k]),width=road[1]
  for(let i=1;i<at.length;i++){
   const d=[old[i-1],old[i]].map((p,k)=>[now[i-1+k][0]-p[0],now[i-1+k][1]-p[1]])
   if(hypot(...d[0])<.005&&hypot(...d[1])<.005||hypot(old[i][0]-old[i-1][0],old[i][1]-old[i-1][1])<.01)continue
   const [a,b]=[old[i-1],old[i]],r=road[1]/2+.3
   zones.push({a,b,d,r,box:[min(a[0],b[0])-r,min(a[1],b[1])-r,max(a[0],b[0])+r,max(a[1],b[1])+r]})
  }
  for(const s of D.streets||[])if(s[1].length===path.length&&s[1].every((p,i)=>p[0]===path[i][0]&&p[1]===path[i][1]))s[1]=now
  const split=network?.splits?.[row.road]
  if(split)network.splits[row.road]=split.map(([a,b,dir])=>[at.indexOf(a),at.indexOf(b),dir])
  road[2]=now;done.push({now,width})
  if(row.narrow&&!split){
   const [from,to,w]=row.narrow,a=at.indexOf(from),b=at.indexOf(to),rule=network?.rules?.[row.road]
   if(a<0||b<=a)throw Error('road-overrides: narrow part of road '+row.road+' has no vertex at its ends')
   const parts=[[0,a,width],[a,b,w],[b,now.length-1,width]].filter(([u,v])=>v>u)
   parts.forEach(([u,v,w],k)=>{
    const id=k?D.roads.length:row.road,line=[...road];line[1]=w;line[2]=now.slice(u,v+1)
    if(k){D.roads.push(line);if(rule)network.rules[id]={...rule};if(!pieces.has(row.road))pieces.set(row.road,[row.road]);pieces.get(row.road).push(id)}else parts.first=line
   })
   road[1]=parts.first[1];road[2]=parts.first[2]
  }
 }
 const bent=roundLines(D.roads,network,rounded.roads,D.streets)
 // Most of the town is far from a moved stretch, a coarse grid answers that at once.
 const cells=new Map(),cell=(x,z)=>floor(x/16)*4096+floor(z/16)
 for(const o of zones)for(let i=floor((o.box[0]-2.2)/16);i<=floor((o.box[2]+2.2)/16);i++)for(let j=floor((o.box[1]-2.2)/16);j<=floor((o.box[3]+2.2)/16);j++){const k=i*4096+j,l=cells.get(k);if(l)l.push(o);else cells.set(k,[o])}
 // Displacement at a point of the old road and the moved centreline beside it, or null. more: how far past the kerb it still counts.
 // All stretches in reach count, the nearest one far more, or the inside of a bend would tear.
 function shift(x,z,more=0){
  const list=cells.get(cell(x,z));if(!list)return null
  let sum=0,u=0,v=0,cx=0,cz=0
  for(const {a,b,d,r:r0,box:q} of list){
   if(x<q[0]-more||x>q[2]+more||z<q[1]-more||z>q[3]+more)continue
   const dx=b[0]-a[0],dz=b[1]-a[1],t=max(0,min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz))),e=(a[0]+dx*t-x)**2+(a[1]+dz*t-z)**2
   if(e>=(r0+more)**2)continue
   const w=(e+.01)**-4
   const X=d[0][0]+(d[1][0]-d[0][0])*t,Z=d[0][1]+(d[1][1]-d[0][1])*t
   sum+=w;u+=w*X;v+=w*Z;cx+=w*(a[0]+dx*t+X);cz+=w*(a[1]+dz*t+Z)
  }
  return sum?[u/sum,v/sum,cx/sum,cz/sum]:null
 }
 // Trees and lamp points that the moved kerb would reach step back, in place, so that the
 // index lists that refer to them stay right.
 for(const list of [D.trees,D.props])for(const p of list||[])if(cells.has(cell(p[0],p[1])))for(const {now,width} of done)for(let i=1;i<now.length;i++){
  const [a,b]=now[i-1],dx=now[i][0]-a,dz=now[i][1]-b,L=dx*dx+dz*dz;if(L<1e-4)continue
  const t=((p[0]-a)*dx+(p[1]-b)*dz)/L;if(t<0||t>1)continue
  const x=a+dx*t,z=b+dz*t,d=hypot(p[0]-x,p[1]-z),want=width/2+.9
  if(d>=width/2+.4||!zones.some(({box:q})=>p[0]>q[0]-3&&p[0]<q[2]+3&&p[1]>q[1]-3&&p[1]<q[3]+3))continue
  const s=1/Math.sqrt(L),side=(p[0]-x)*-dz+(p[1]-z)*dx<0?-1:1
  p[0]=round((x-dz*s*side*want)*100)/100;p[1]=round((z+dx*s*side*want)*100)/100
 }
 const grid=D.grid,level=(x,z)=>{
  const u=max(0,min(419.999,x/20+210)),v=max(0,min(419.999,z/20+210)),i=u|0,j=v|0,a=u-i,b=v-j
  return (grid[j][i]*(1-a)+grid[j][i+1]*a)*(1-b)+(grid[j+1][i]*(1-a)+grid[j+1][i+1]*a)*b
 }
 const walls=new Map(),near=new Set();for(const k of cells.keys())for(const d of [-1,0,1])near.add(k+d-4096).add(k+d).add(k+d+4096)
 for(const [p,id] of D.blocks){
  if(D.openSites.includes(id))continue
  const a=min(...p.map(q=>q[0])),b=min(...p.map(q=>q[1])),c=max(...p.map(q=>q[0])),d=max(...p.map(q=>q[1])),w={p,a,b,c,d}
  for(let i=floor(a/16);i<=floor(c/16);i++)for(let j=floor(b/16);j<=floor(d/16);j++){const k=i*4096+j;if(!near.has(k))continue;if(walls.has(k))walls.get(k).push(w);else walls.set(k,[w])}
 }
 function inWall(x,z){
  for(const {p,a,b,c,d} of walls.get(cell(x,z))||[]){
   if(x<a||x>c||z<b||z>d)continue
   let c1=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const [e,f]=p[i],[u,v]=p[j];if((f>z)!==(v>z)&&x<(u-e)*(z-f)/(v-f)+e)c1=!c1}
   if(c1)return true
  }
  return false
 }
 // A surface stops at the wall between it and the road, so between two walls it gets narrower.
 // The asphalt runs on under the wall a little, or its coarse edge would show grass at corners.
 function slide(x,z,more,under=0){
  const d=shift(x,z,more);if(!d)return null
  const [u,v,cx,cz]=d,X=x+u,Z=z+v;if(!inWall(X,Z)||inWall(cx,cz))return d
  let a=0,b=1;for(let k=0;k<8;k++){const m=(a+b)/2;if(inWall(cx+(X-cx)*m,cz+(Z-cz)*m))b=m;else a=m}
  const t=min(1,a+under/(hypot(X-cx,Z-cz)||1))
  return [cx+(X-cx)*t-x,cz+(Z-cz)*t-z]
 }
 // Footways that were cut along the new asphalt already lie where they belong.
 const points=walkData?.final?[]:walkData?.points||[]
 for(let i=0;i<points.length;i+=3){
  const x=points[i]/100,z=points[i+1]/100,d=slide(x,z,2.2);if(!d)continue
  points[i]=round((x+d[0])*100);points[i+1]=round((z+d[1])*100)
 }
 for(const l of housingData?.links||[]){const d=shift(l[5],l[6],.6);if(d){l[5]=round((l[5]+d[0])*100)/100;l[6]=round((l[6]+d[1])*100)/100}}
 // Instead of roadEdges(T,g,cuts): trims the asphalt at the walls as before, but keeps the
 // full width where the road now clears the building, then moves the stretch.
 // The paved strips along the kerb are part of the path mesh, so that one moves too.
 function move(T,g,key,cuts,gone){
  const more={road:0,stripe:0,path:1.6}[key],under=key==='path'?0:.3
  if(!zones.length||more===undefined){roadEdges(T,g,cuts);return cuts}
  const a=g.attributes.position.array,rows=new Map(cuts||[])
  let touched=false
  for(let i=0;i<a.length;i+=9){
   const p=[0,3,6].map(k=>[a[i+k],a[i+k+2]]),d=p.map(q=>shift(...q,more))
   if(!d.some(Boolean)||gone?.has(i/3))continue
   touched=true
   // Every face of the stretch is split alike, or cracks would open along shared edges.
   // Pieces that end up inside a building or squeezed flat against it are left out.
   const mid=(u,v)=>[(u[0]+v[0])/2,(u[1]+v[1])/2],end=([s,t])=>{
    const x=p[0][0]*s+p[1][0]*t+p[2][0]*(1-s-t),z=p[0][1]*s+p[1][1]*t+p[2][1]*(1-s-t),e=slide(x,z,more,under)
    return e?[x+e[0],z+e[1]]:[x,z]
   }
   const out=[],cut=(u,v,w,n)=>{
    if(n<1){const c=[u,v,w].map(end);if(Math.abs((c[1][0]-c[0][0])*(c[2][1]-c[0][1])-(c[2][0]-c[0][0])*(c[1][1]-c[0][1]))<.004)return;if(!inWall((c[0][0]+c[1][0]+c[2][0])/3,(c[0][1]+c[1][1]+c[2][1])/3)||c.filter(q=>inWall(...q)).length<2)out.push(u,v,w);return}
    const e=mid(u,v),f=mid(v,w),h=mid(w,u);cut(u,e,h,n-1);cut(e,v,f,n-1);cut(h,f,w,n-1);cut(e,f,h,n-1)
   }
   cut([1,0],[0,1],[0,0],2)
   rows.set(i/3,out)
  }
  if(!touched){roadEdges(T,g,cuts);return cuts}
  const used=rows.size?[...rows].sort((u,v)=>u[0]-v[0]):null
  roadEdges(T,g,used)
  const pos=g.attributes.position,uv=g.attributes.uv1
  for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),z=pos.getZ(i),d=slide(x,z,more,under);if(!d)continue
   pos.setXYZ(i,x+d[0],pos.getY(i)+level(x+d[0],z+d[1])-level(x,z),z+d[1])
   // Second channel: building contact shade, 1.45 px per metre in a 2048 image.
   if(uv)uv.setXY(i,uv.getX(i)+1.45*d[0]/2048,uv.getY(i)-1.45*d[1]/2048)
  }
  g.computeVertexNormals();g.computeBoundingSphere()
  return used
 }
 // The painted lines of the base mesh. Narrow housing streets lose their edge lines, all others
 // stop where another carriageway opens. Paint that is no road line (bays, kiosks) stays as it is.
 // metres: length of the lines, [as painted by the base mesh, now].
 let find=null,area=null
 const metres={thin:0,edge:[0,0],centre:[0,0]}
 const rowOf=(road,x,z)=>{
  const ids=pieces.get(road);if(!ids)return area.list[road]
  let best=null,bd=1e9
  for(const i of ids){const p=area.list[i].path;for(let k=1;k<p.length;k++){const [a,b]=p[k-1],dx=p[k][0]-a,dz=p[k][1]-b,t=max(0,min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1))),e=hypot(a+dx*t-x,b+dz*t-z);if(e<bd)bd=e,best=area.list[i]}}
  return best
 }
 rowOf.same=(road,r)=>r.i===road||!!pieces.get(road)?.includes(r.i)
 const laid=walkData?.road&&globalThis.ZV_ROAD_LINES!==false&&walkData.road.count===D.roads.length?roadSurface(D,walkData.road):null
 if(walkData?.road&&!laid&&globalThis.ZV_ROAD_LINES!==false)console.warn('[roads] road-surface.py was made for another list of roads')
 const links=housingData?.links
 const cached=laid&&!streetBake?replayStreet(D,walkData,links):null
 if(streetBake){
  streetBake.layout=layoutKey(D,walkData,links)
  streetBake.cuts=new Uint16Array(links.length)
  streetBake.before=[D.trees,D.props].map(rows=>rows.map(p=>p.slice(0,2)))
 }
 const stepped=cached||(laid?clearLanes(D,laid,walkData):[])
 // A garden walk ends at the kerb. Its last piece lay on the asphalt, at nearly the same height.
 if(laid&&!cached)for(let i=0;i<(links?.length||0);i++){
  const l=links[i]
  if(!(laid.gap(l[5],l[6])<.02))continue
  const x=l[1]+Math.cos(l[3])*l[4],z=l[2]+Math.sin(l[3])*l[4];if(!(laid.gap(x,z)>.1))continue
  let a=0,b=1;for(let k=0;k<12;k++){const m=(a+b)/2;if(laid.gap(x+(l[5]-x)*m,z+(l[6]-z)*m)>.02)a=m;else b=m}
  if(streetBake)streetBake.cuts[i]=1+a*4096
  l[5]=round((x+(l[5]-x)*a)*1000)/1000;l[6]=round((z+(l[6]-z)*a)*1000)/1000
 }
 // Old footpath faces that were left as loose wedges beside the new streets (road-scraps.mjs).
 // They are looked up by squares of 8 m: one after the other they took 1.4 s of the start.
 let boxes=null,squares=null
 function tidy(g){
  const a=g.attributes.position.array
  if(!boxes){
   boxes=scraps.map(([p,q,r,s,t,u])=>[Math.min(p,r,t)-.01,Math.max(p,r,t)+.01,Math.min(q,s,u)-.01,Math.max(q,s,u)+.01]);squares=new Map()
   boxes.forEach((b,n)=>{for(let i=Math.floor(b[0]/8);i<=Math.floor(b[1]/8);i++)for(let j=Math.floor(b[2]/8);j<=Math.floor(b[3]/8);j++){const k=i*65536+j,l=squares.get(k);if(l)l.push(n);else squares.set(k,[n])}})
  }
  for(let i=0;i<a.length;i+=9){
   const x=(a[i]+a[i+3]+a[i+6])/3,z=(a[i+2]+a[i+5]+a[i+8])/3
   if(squares.get(Math.floor(x/8)*65536+Math.floor(z/8))?.some(n=>{const [p,q,r,s,t,u]=scraps[n],b=boxes[n];if(x<b[0]||x>b[1]||z<b[2]||z>b[3])return false;const m=(q-s)*(x-r)-(p-r)*(z-s),k=(s-u)*(x-t)-(r-t)*(z-u),l=(u-q)*(x-p)-(t-p)*(z-q);return m>=0&&k>=0&&l>=0||m<=0&&k<=0&&l<=0}))
    for(let k=3;k<9;k++)a[i+k]=a[i+k%3]
  }
 }
 function mesh(T,g,key,cuts){
  if(laid?.swap(T,g,key,cuts))return
  if(key!=='stripe'){move(T,g,key,cuts);if(key==='path'&&laid&&globalThis.ZV_SCRAPS!==false)tidy(g);return}
  find||=baseLines(first);area||=roadArea(D.roads)
  const a=g.attributes.position.array,rows=new Map(cuts||[]),gone=new Set(),line=[]
  for(let i=0;i<a.length;i+=9){
   const o=find(a[i],a[i+2],a[i+3],a[i+5],a[i+6],a[i+8]);if(!o)continue
   if(o.side&&first[o.road][1]<6.5&&!painted.has(o.road)){
    // Two triangles of the same length make one piece of line.
    metres.thin+=(max(...o.d)-min(...o.d))/2;gone.add(i/3);rows.set(i/3,[]);continue
   }
   line[i/3]=o
  }
  if(!gone.size&&!line.length)return void move(T,g,key,cuts)
  // A tile without any line left keeps one folded triangle, as other modules leave them too.
  const fold=[[1,0],[1,0],[1,0]];if(gone.size===a.length/9)rows.set(0,fold)
  const count=a.length/3,used=move(T,g,key,rows.size?[...rows].sort((u,v)=>u[0]-v[0]):cuts,gone)
  // Which line every triangle belongs to after the pieces were cut and moved.
  const now=[];let src=0
  const keep=end=>{for(;src<end;src+=3)now.push(line[src])}
  for(const [i,out] of used||[]){
   keep(i);const o=line[i]
   for(let k=0;k<out.length;k+=3)now.push(o&&{...o,d:[0,1,2].map(j=>{const [s,t]=out[k+j];return o.d[0]*s+o.d[1]*t+o.d[2]*(1-s-t)})})
   src=i+3
  }
  keep(count)
  const cut=cutLines(g.attributes.position.array,area,i=>now[i],rowOf)
  for(const k of ['edge','centre'])for(const j of [0,1])metres[k][j]+=cut.stats[k][j]
  if(cut.rows.length&&cut.rows.reduce((n,[,out])=>n+out.length-3,g.attributes.position.count)<3)cut.rows[0][1]=fold
  roadEdges(T,g,cut.rows.length?cut.rows:null)
 }
 edged.set(D.roads,{keep:new Set([...painted].flatMap(i=>pieces.get(i)||[i])),moved:(x,z)=>!!shift(x,z,1)})
 return {mesh,laid,stepped,shift,roads:list.map(r=>r.road),zones,first,painted,metres,bent}
}
