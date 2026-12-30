// The way through the town for the yellow line on the small map: the real street lines of
// D.roads (split and with their directions by mobility.js), the shortest time along them
// and the next turn. Plain numbers, no page, so that a Node test can walk it.
//
//   const net=streetNet(lanes,rules)
//   const way=net.find([x,z],[x,z],{car:true})   {points,length} or null
//   const ride=follow(way)
//   ride.at(x,z)   {left,off,turn,distance,index,done}: metres to the end, metres beside the line,
//                  what comes next ('left','right','sharp-left','sharp-right','straight','end') and in how many metres
const {hypot,min,max,atan2,sin,cos,abs,floor,PI}=Math
const wrap=a=>atan2(sin(a),cos(a))
export function streetNet(lanes,rules={}){
 const nodes=[],index=new Map(),links=[],cells=new Map(),segs=[]
 const node=(x,z)=>{const k=Math.round(x*5)+','+Math.round(z*5);let i=index.get(k);if(i===undefined){i=nodes.length;index.set(k,i);nodes.push([x,z]);links.push([])}return i}
 const cell=(x,z)=>floor(x/60)*4096+floor(z/60)
 for(const [id,row] of lanes.entries()){
  if(!row)continue
  const [kind,w,p]=row;if(kind!=='road'&&kind!=='path')continue
  const dir=rules[id]?.dir||0,foot=kind==='path'
  // Seconds for a metre: wide streets first, yard ways and paths last.
  const slow=foot?1.6:w>=7?1:w>=5?1.25:w>=4?1.6:2.1
  for(let j=1;j<p.length;j++){
   const a=node(...p[j-1]),b=node(...p[j]);if(a===b)continue
   const L=hypot(p[j][0]-p[j-1][0],p[j][1]-p[j-1][1]),s={a,b,L,cost:L*slow,dir,foot,w},k=segs.push(s)-1
   links[a].push([b,k]);links[b].push([a,k])
   const x0=min(nodes[a][0],nodes[b][0]),x1=max(nodes[a][0],nodes[b][0]),z0=min(nodes[a][1],nodes[b][1]),z1=max(nodes[a][1],nodes[b][1])
   for(let u=floor(x0/60);u<=floor(x1/60);u++)for(let v=floor(z0/60);v<=floor(z1/60);v++){const c=u*4096+v;let l=cells.get(c);if(!l)cells.set(c,l=[]);l.push(k)}
  }
 }
 // The pieces of the net that hang together. A yard way without a junction is no start for a way.
 const part=new Int32Array(nodes.length).fill(-1),size=[]
 for(let i=0;i<nodes.length;i++){
  if(part[i]>=0)continue
  const id=size.length,stack=[i];part[i]=id;let n=0
  while(stack.length){const q=stack.pop();n++;for(const [b] of links[q])if(part[b]<0){part[b]=id;stack.push(b)}}
  size.push(n)
 }
 const main=size.indexOf(max(...size))
 function nearest(x,z,car,only=true){
  let best=null,far=1e9
  for(let r=0;r<14;r++){
   for(let u=-r;u<=r;u++)for(let v=-r;v<=r;v++){
    if(max(abs(u),abs(v))!==r)continue
    for(const k of cells.get(cell(x+u*60,z+v*60))||[]){
     const s=segs[k];if(car&&s.foot||only&&part[s.a]!==main)continue
     const [ax,az]=nodes[s.a],[bx,bz]=nodes[s.b],dx=bx-ax,dz=bz-az,t=max(0,min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz)))
     const d=hypot(x-ax-dx*t,z-az-dz*t);if(d<far){far=d;best={k,t,x:ax+dx*t,z:az+dz*t,d}}
    }
   }
   if(best&&far<r*60)break
  }
  return best
 }
 const dist=new Float64Array(nodes.length),from=new Int32Array(nodes.length),done=new Uint8Array(nodes.length)
 function search(A,B,car,strict){
  dist.fill(Infinity);from.fill(-1);done.fill(0)
  const heap=[],push=(f,i)=>{let k=heap.push([f,i])-1;while(k){const p=(k-1)>>1;if(heap[p][0]<=heap[k][0])break;[heap[p],heap[k]]=[heap[k],heap[p]];k=p}}
  const pop=()=>{const top=heap[0],last=heap.pop();if(heap.length){heap[0]=last;let k=0;for(;;){let c=2*k+1;if(c>=heap.length)break;if(c+1<heap.length&&heap[c+1][0]<heap[c][0])c++;if(heap[c][0]>=heap[k][0])break;[heap[c],heap[k]]=[heap[k],heap[c]];k=c}}return top}
  const h=i=>hypot(nodes[i][0]-B.x,nodes[i][1]-B.z),sa=segs[A.k],sb=segs[B.k]
  const open=(s,toB)=>!car||!strict||!s.dir||(s.dir>0)===toB
  if(open(sa,true)){dist[sa.b]=sa.cost*(1-A.t);push(dist[sa.b]+h(sa.b),sa.b)}
  if(open(sa,false)&&dist[sa.a]>sa.cost*A.t){dist[sa.a]=sa.cost*A.t;push(dist[sa.a]+h(sa.a),sa.a)}
  let end=-1,best=Infinity
  while(heap.length){
   const [f,i]=pop();if(f>=best)break;if(done[i])continue;done[i]=1
   if(i===sb.a&&open(sb,true)&&dist[i]+sb.cost*B.t<best){best=dist[i]+sb.cost*B.t;end=i}
   if(i===sb.b&&open(sb,false)&&dist[i]+sb.cost*(1-B.t)<best){best=dist[i]+sb.cost*(1-B.t);end=i}
   for(const [j,k] of links[i]){
    const s=segs[k];if(done[j]||car&&s.foot||!open(s,j===s.b))continue
    const d=dist[i]+s.cost;if(d<dist[j]){dist[j]=d;from[j]=i;push(d+h(j),j)}
   }
  }
  if(end<0)return null
  const list=[];for(let i=end;i>=0;i=from[i])list.push(i)
  return list.reverse()
 }
 function find(a,b,{car=false}={}){
  const A=nearest(a[0],a[1],car),B=nearest(b[0],b[1],car);if(!A||!B)return null
  let list=[]
  if(A.k!==B.k||car&&segs[A.k].dir&&(segs[A.k].dir>0)!==(B.t>A.t)){list=search(A,B,car,true)||search(A,B,car,false);if(!list)return null}
  const points=[{x:A.x,z:A.z,ways:2}]
  for(const i of list){const [x,z]=nodes[i],p=points.at(-1);if(hypot(p.x-x,p.z-z)>.3)points.push({x,z,ways:links[i].length});else p.ways=max(p.ways,links[i].length)}
  const e=points.at(-1);if(hypot(e.x-B.x,e.z-B.z)>.3||points.length<2)points.push({x:B.x,z:B.z,ways:1})
  let length=0;for(let i=0;i<points.length;i++){if(i)length+=hypot(points[i].x-points[i-1].x,points[i].z-points[i-1].z);points[i].s=length}
  return {points,length,to:b,car,turns:turnsOf(points)}
 }
 return {find,nearest,nodes,links,segs,connected:size[main]/nodes.length}
}
// Turns: the heading some metres before and after a junction differs. A bend of the same street is none.
export function turnsOf(points){
 const L=points.at(-1).s,at=s=>{s=max(0,min(L,s));let i=1;while(i<points.length-1&&points[i].s<s)i++;const a=points[i-1],b=points[i],t=(s-a.s)/((b.s-a.s)||1);return [a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t]}
 const out=[]
 for(let i=1;i<points.length-1;i++){
  const q=points[i];if(q.ways<3)continue
  const a=at(q.s-14),m=at(q.s),b=at(q.s+14),h1=atan2(m[0]-a[0],a[1]-m[1]),h2=atan2(b[0]-m[0],m[1]-b[1]),d=wrap(h2-h1)
  if(abs(d)<.62)continue
  const kind=(abs(d)>2.1?'sharp-':'')+(d>0?'right':'left'),last=out.at(-1)
  // Two corners of the same crossing are one turn.
  if(last&&q.s-last.s<16){if(abs(d)>abs(last.angle))Object.assign(last,{kind,angle:d});continue}
  out.push({s:q.s,kind,angle:d,x:q.x,z:q.z})
 }
 return out
}
export function follow(way){
 const p=way.points;let seg=1
 return {way,get index(){return seg},at(x,z){
  let best=1e9,s=0,k=seg,px=0,pz=0
  // First near the last place, then the whole line.
  for(const [from,to] of [[max(1,seg-3),min(p.length-1,seg+12)],[1,p.length-1]]){
   for(let i=from;i<=to;i++){
    const a=p[i-1],b=p[i],dx=b.x-a.x,dz=b.z-a.z,t=max(0,min(1,((x-a.x)*dx+(z-a.z)*dz)/((dx*dx+dz*dz)||1))),d=hypot(x-a.x-dx*t,z-a.z-dz*t)
    if(d<best-.01){best=d;s=a.s+(b.s-a.s)*t;k=i;px=a.x+dx*t;pz=a.z+dz*t}
   }
   if(best<30)break
  }
  seg=k
  const left=way.length-s,next=way.turns.find(t=>t.s>s+3)
  return {left,off:best,index:k,x:px,z:pz,s,turn:next?next.kind:left<25?'end':'straight',distance:next?next.s-s:left,done:left<14&&best<16}
 }}
}
// 40 m, 260 m, 1,2 km as people read it.
export const metres=d=>d>=950?(d/1000).toFixed(1).replace('.',',')+' km':d>=100?Math.round(d/10)*10+' m':Math.max(5,Math.round(d/5)*5)+' m'
