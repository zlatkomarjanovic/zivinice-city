// Rounds the mapped centrelines and writes ../Assets/Street/road-lines.json, which
// road-overrides.js puts into D.roads at the start of the game.
//   node road-lines.mjs            write the file
//   node road-lines.mjs --print    numbers only
//   node road-lines.mjs --town     only write .venv/scratch/road-town.json from the lines on disk,
//                                  the input of road-surface.py (roads, footprints, forecourt)
//
// The map has a point every ten to thirty metres, so a bend is drawn as a few straight pieces.
// Every street is sampled each half metre and bent as evenly as possible inside a tube of 0.4 m
// around the mapped line. Fixed points: junctions, ends, points other modules look up, bridges,
// the M-18 (its map line is already fine) and the surveyed Bingo junction. Where the rounded
// line would come closer to a building than the mapped one, the tube gets narrower.
import {readFileSync,writeFileSync} from 'node:fs'
import {join,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
import {full,json,ASSETS} from './geo-state.mjs'
import {solidsOf} from './geo-check.mjs'
import {Grid,box,edge,inside} from './geo-math.mjs'
import {m18Ways} from './sidewalks.js'
const {hypot,min,max,abs,ceil,round,atan2,PI,acos}=Math
const STEP=.5,TUBE=.4,ROUNDS=2600
const key=p=>round(p[0]*20)*400000+round(p[1]*20),turn=a=>abs((a+3*PI)%(2*PI)-PI)
// [x,z,radius,tube]: places whose surfaces are drawn from their own survey
const FIXED=[[-581.84,-1028.9,62,0]]

export function smoothLines(D,solids,centre=()=>false){
 const roads=D.roads,m18=new Set(m18Ways(D)),free=r=>r[0]==='road'&&!r[4]&&!m18.has(r)
 const nodes=new Map();roads.forEach((r,i)=>r[2].forEach((p,k)=>{const n=key(p);if(!nodes.has(n))nodes.set(n,[]);nodes.get(n).push([i,k])}))
 // Join the pieces of one street, so that the bend runs on through the point between them.
 const next=new Map(),dir=(p,k)=>{const q=p[k?k-1:1],l=hypot(q[0]-p[k][0],q[1]-p[k][1])||1;return [(q[0]-p[k][0])/l,(q[1]-p[k][1])/l]}
 for(const arms of nodes.values()){
  const ends=arms.filter(([i,k])=>free(roads[i])&&(k===0||k===roads[i][2].length-1)),pairs=[]
  for(let a=0;a<ends.length;a++)for(let b=a+1;b<ends.length;b++){
   const [i,k]=ends[a],[j,l]=ends[b];if(i===j)continue
   const u=dir(roads[i][2],k),v=dir(roads[j][2],l),bend=acos(max(-1,min(1,-(u[0]*v[0]+u[1]*v[1]))))*57.3
   if(bend<(arms.length===2?70:40))pairs.push([bend+8*abs(roads[i][1]-roads[j][1]),i,k,j,l])
  }
  const used=new Set()
  for(const [,i,k,j,l] of pairs.sort((a,b)=>a[0]-b[0])){
   if(used.has(i+','+k)||used.has(j+','+l))continue
   used.add(i+','+k).add(j+','+l);next.set(i+(k?'e':'s'),[j,l?'e':'s']);next.set(j+(l?'e':'s'),[i,k?'e':'s'])
  }
 }
 const chains=[],seen=new Set()
 roads.forEach((r,i)=>{
  if(!free(r)||seen.has(i))return
  // Walk to one end, then collect.
  let at=i,side='s';const ring=new Set([i])
  for(;;){const n=next.get(at+side);if(!n||ring.has(n[0]))break;at=n[0];ring.add(at);side=n[1]==='s'?'e':'s'}
  const list=[];let from=side
  for(;;){list.push([at,from==='s']);seen.add(at);const n=next.get(at+(from==='s'?'e':'s'));if(!n||seen.has(n[0]))break;at=n[0];from=n[1]}
  chains.push(list)
 })
 const grid=new Grid(24);for(const s of solids)if(!s.open)grid.add([s.box[0]-9,s.box[1]-9,s.box[2]+9,s.box[3]+9],s)
 const wall=(x,z)=>{let d=9;for(const s of grid.at(x,z))d=min(d,inside(s.p,x,z)?-edge(s.p,x,z):edge(s.p,x,z));return d}
 const out=new Map(),stats={bends:0,left:0,most:0,length:0}
 for(const list of chains){
  const P=[],B=[],T=[],own=[]                   // position, mapped position, tube, [road, vertex] of exact points
  for(const [i,forward] of list){
   const r=roads[i],p=forward?r[2]:[...r[2]].reverse(),n=p.length
   p.forEach((q,k)=>{
    const id=forward?k:n-1-k,hold=nodes.get(key(q)).some(([j])=>j!==i)||k===0||k===n-1||r[2].indexOf(q)!==r[2].lastIndexOf(q)
    if(k===0&&P.length){own[P.length-1].push([i,id]);return}
    if(k){const a=p[k-1],L=hypot(q[0]-a[0],q[1]-a[1]),m=ceil(L/STEP);for(let s=1;s<m;s++){const t=s/m;P.push([a[0]+(q[0]-a[0])*t,a[1]+(q[1]-a[1])*t]);T.push(TUBE);own.push(null)}}
    P.push([...q]);T.push(hold?0:TUBE);own.push([[i,id]])
   })
  }
  const N=P.length;if(N<5){continue}
  for(let i=0;i<N;i++){B.push([...P[i]]);for(const [x,z,r,t] of FIXED)if(hypot(P[i][0]-x,P[i][1]-z)<r)T[i]=min(T[i],t)}
  // Next to a bridge the deck and the street share their direction.
  for(const [e,s] of [[0,1],[N-1,-1]])if(nodes.get(key(B[e])).some(([j])=>roads[j][4]||m18.has(roads[j])))for(let k=0;k<8;k++)if(T[e+s*k]!==undefined)T[e+s*k]=0
  const w=max(...list.map(([i])=>roads[i][1])),clear=B.map(([x,z])=>wall(x,z))
  // The paving of the pedestrian centre (walk.json) was cut along the mapped line.
  for(let i=0;i<N;i++)if(centre(...B[i],w/2+1.4))T[i]=0
  const relax=rounds=>{
   for(let n=0;n<rounds;n++)for(let q=1;q<N-1;q++){
    const i=n%2?q:N-1-q;if(!T[i])continue
    for(const c of [0,1]){
     let v
     if(i>1&&i<N-2)v=(4*(P[i-1][c]+P[i+1][c])-P[i-2][c]-P[i+2][c])/6;else v=(P[i-1][c]+P[i+1][c])/2
     P[i][c]+=1.35*(v-P[i][c])+.0006*(B[i][c]-P[i][c])
    }
    // Back into the tube around the mapped line, not around the sample: along the line it may slide.
    let best=1e9,X=0,Z=0
    for(let k=max(0,i-3);k<min(N-1,i+3);k++){const [a,b]=B[k],dx=B[k+1][0]-a,dz=B[k+1][1]-b,t=max(0,min(1,((P[i][0]-a)*dx+(P[i][1]-b)*dz)/(dx*dx+dz*dz||1))),e=(a+dx*t-P[i][0])**2+(b+dz*t-P[i][1])**2;if(e<best)best=e,X=a+dx*t,Z=b+dz*t}
    const d=Math.sqrt(best);if(d>T[i]){P[i][0]=X+(P[i][0]-X)*T[i]/d;P[i][1]=Z+(P[i][1]-Z)*T[i]/d}
   }
  }
  relax(ROUNDS)
  for(let pass=0;pass<6;pass++){
   let bad=0
   for(let i=0;i<N;i++){const d=wall(...P[i]);if(T[i]&&d<w/2+.35&&d<clear[i]-.01){bad++;for(let k=max(0,i-4);k<=min(N-1,i+4);k++)T[k]=pass<4?T[k]*.55:0}}
   if(!bad)break
   relax(500)
  }
  // Only the points that carry the shape: at most 6 degrees or 3 cm between two of them.
  const fine=[],keep=[]
  for(let i=0;i<N;i++){fine.push(P[i]);keep.push(own[i]?.length&&(T[i]===0&&nodes.get(key(B[i]))?.length>1||i===0||i===N-1||own[i].length>1||T[i]===0&&own[i])?own[i]:null)
   // A tight bend gets points in between on the same curve.
   if(i&&i<N-2){const a=atan2(P[i][1]-P[i-1][1],P[i][0]-P[i-1][0]),b=atan2(P[i+1][1]-P[i][1],P[i+1][0]-P[i][0]),c=atan2(P[i+2][1]-P[i+1][1],P[i+2][0]-P[i+1][0]);if(max(turn(b-a),turn(c-b))>.12)for(const t of [.25,.5,.75])if(max(turn(b-a),turn(c-b))>.24||t===.5){
     const [p,q,r,s]=[P[i-1],P[i],P[i+1],P[i+2]];fine.push([0,1].map(k=>.5*(2*q[k]+(r[k]-p[k])*t+(2*p[k]-5*q[k]+4*r[k]-s[k])*t*t+(3*q[k]-p[k]-3*r[k]+s[k])*t**3)));keep.push(null)}}
  }
  const F=fine.length,use=[0];let last=0
  for(let i=1;i<F;i++){
   let must=!!keep[i]||i===F-1
   if(!must){
    const [a,b]=fine[last],[c,d]=fine[i+1],L=hypot(c-a,d-b)||1
    let off=0;for(let k=last+1;k<=i;k++)off=max(off,abs((fine[k][0]-a)*(d-b)-(fine[k][1]-b)*(c-a))/L)
    const h0=atan2(fine[last+1][1]-b,fine[last+1][0]-a),h1=atan2(d-fine[i][1],c-fine[i][0])
    must=off>.03||turn(h1-h0)>.105
   }
   if(must){use.push(i);last=i}
  }
  // Cut the chain into its roads again.
  let pos=0
  for(const [i,forward] of list){
   const pts=[];let end=pos
   for(let u=pos;u<use.length;u++){pts.push(fine[use[u]]);end=u;if(u>pos&&keep[use[u]]?.some(([j,k])=>j===i&&k===(forward?roads[i][2].length-1:0)))break}
   pos=end
   const line=pts.map(q=>[round(q[0]*100)/100,round(q[1]*100)/100]);if(!forward)line.reverse()
   out.set(i,line)
  }
  for(let i=1;i<N-1;i++)stats.most=max(stats.most,hypot(P[i][0]-B[i][0],P[i][1]-B[i][1]))
 }
 // A street that did not change keeps its mapped points.
 const rows=[]
 for(const [i,line] of out){
  const p=roads[i][2],L=hypot(p[0][0]-line[0][0],p[0][1]-line[0][1])+hypot(p.at(-1)[0]-line.at(-1)[0],p.at(-1)[1]-line.at(-1)[1])
  if(L>.02)throw Error('road-lines: road '+i+' lost its ends')
  // Points at junctions stay exactly as mapped, also in the last digit.
  const exact=new Map(p.filter(q=>nodes.get(key(q)).length>1).map(q=>[key(q),q]));exact.set(key(p[0]),p[0]);exact.set(key(p.at(-1)),p.at(-1))
  const lost=[...exact.keys()].filter(k=>!line.some(q=>key(q)===k||hypot(q[0]-exact.get(k)[0],q[1]-exact.get(k)[1])<.03));if(lost.length)throw Error('road-lines: road '+i+' lost a junction at '+exact.get(lost[0]))
  const pts=line.map(q=>{for(const e of exact.values())if(hypot(e[0]-q[0],e[1]-q[1])<.03)return e;return q}).filter((q,k,l)=>!k||hypot(q[0]-l[k-1][0],q[1]-l[k-1][1])>.015)
  if(pts.length===p.length&&pts.every((q,k)=>hypot(q[0]-p[k][0],q[1]-p[k][1])<.02))continue
  rows.push({road:i,count:p.length,first:p[0].map(v=>round(v*100)/100),last:p.at(-1).map(v=>round(v*100)/100),line:pts.flatMap(q=>q.map(v=>round(v*100)))})
 }
 return {rows,stats,chains}
}
export function bends(roads,limit=12,short=30){
 const list=[]
 roads.forEach((r,i)=>{if(r[0]!=='road'||r[4])return;const p=r[2]
  for(let k=1;k<p.length-1;k++){const a=hypot(p[k][0]-p[k-1][0],p[k][1]-p[k-1][1]),b=hypot(p[k+1][0]-p[k][0],p[k+1][1]-p[k][1]),d=turn(atan2(p[k+1][1]-p[k][1],p[k+1][0]-p[k][0])-atan2(p[k][1]-p[k-1][1],p[k][0]-p[k-1][0]))*57.3;if(d>limit&&min(a,b)<short)list.push([i,p[k][0],p[k][1],d])}})
 return list
}
// What road-surface.py needs: the final roads and every footprint that stands.
async function town(state,solids){
 const {toWorld,forecourtEdge,mouth,northWall}=await import('./bingo-centre.js'),m18=new Set(m18Ways(state.D)),over=JSON.parse(readFileSync(join(ASSETS,'Street','road-overrides.json'),'utf8')).roads
 // The pieces of a narrowed street come after the mapped rows, in the order of the overrides.
 const parent=[],count=json('world').roads.length
 for(const o of over)if(o.narrow){const [a,b]=o.narrow,n=(a>0)+1+(b<o.count-1);for(let k=1;k<n;k++)parent.push(o.road)}
 const yard=[];for(let u=-12;u<=53;u+=2)yard.push(toWorld(u,forecourtEdge(u)-.4))
 yard.push(toWorld(53,-60),toWorld(-12,-60))
 // Where no street lamp may stand: the forecourt and the strip of asphalt between the wall of its
 // north lane and I ulica.
 const apron=[];for(let u=-12;u<=41.8;u+=.2)apron.push(toWorld(u,forecourtEdge(u)));northWall.forEach(([u,v],i)=>apron.push(toWorld(u,v+[9.2,6.5,4.6,4.6][i])));apron.push(toWorld(76.2,-60),toWorld(-12,-60))
 const {painted}=state.scope.roadFit
 writeFileSync(join(dirname(fileURLToPath(import.meta.url)),'.venv','scratch','road-town.json'),JSON.stringify({
  roads:state.D.roads.map((r,i)=>({i,from:i<count?i:parent[i-count],kind:r[0],w:r[1],p:r[2],name:r[3]||'',bridge:!!r[4],m18:m18.has(r),painted:painted.has(i<count?i:parent[i-count])})),
  solids:solids.filter(s=>!s.open).map(s=>[s.id,s.p]),yard,apron,mouth:[toWorld(mouth[0],38),toWorld(mouth[1],38),toWorld(mouth[1],62),toWorld(mouth[0],62)]}))
}
globalThis.breathe??=async()=>{}
if(process.argv[1]&&fileURLToPath(import.meta.url)===process.argv[1]&&process.argv.includes('--town')){
 const s=await full();await town(s,solidsOf(s))
}else if(process.argv[1]&&fileURLToPath(import.meta.url)===process.argv[1]){
 const t=performance.now(),s=(globalThis.ZV_ROAD_LINES=false,await full()),solids=solidsOf(s),before=bends(s.D.roads)
 const plan=json('walk'),near=new Set();for(const p of [...plan.tile,...plan.edge])near.add(round(p[0])*8192+round(p[1]))
 const centre=(x,z,r)=>{for(let a=-ceil(r);a<=r;a++)for(let b=-ceil(r);b<=r;b++)if(hypot(a,b)<=r&&near.has(round(x+a)*8192+round(z+b)))return true;return false}
 const {rows,stats}=smoothLines(s.D,solids,centre),after=s.D.roads.map(r=>[...r]);for(const r of rows){const l=[];for(let i=0;i<r.line.length;i+=2)l.push([r.line[i]/100,r.line[i+1]/100]);after[r.road][2]=l}
 const now=bends(after)
 console.log(rows.length,'streets rounded,',before.length,'bends over 12 degrees before,',now.length,'now, points',s.D.roads.reduce((n,r)=>n+r[2].length,0),'to',after.reduce((n,r)=>n+r[2].length,0),'most',stats.most.toFixed(2),'m,',round((performance.now()-t)/1000),'s')
 for(const [i,x,z,d] of now.sort((a,b)=>b[3]-a[3]).slice(0,14))console.log('  road',i,x,z,d.toFixed(0))
 if(!process.argv.includes('--print'))writeFileSync(join(ASSETS,'Street','road-lines.json'),'{"note":"Rounded centrelines, centimetres x,z. Written by road-lines.mjs from the map line (world.json with road-overrides.json), stays within 0.4 m of it. Applied by fitRoads() in road-overrides.js.",\n"roads":[\n'+rows.map(r=>JSON.stringify(r)).join(',\n')+'\n]}\n')
}
