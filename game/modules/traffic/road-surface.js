// The asphalt of all streets as one shape, with round corners and its own paint, written by
// road-surface.py into the key "road" of ../Assets/Street/sidewalks.json.
//
//   const r=roadSurface(D,walkData.road)
//   r.swap(T,g,key,cuts)   in the mesh loop: takes the old faces out of a part, puts the new ones in
//   r.gap(x,z)             metres from the edge of the asphalt, below 0 on it, 9 = far away
//   r.mouths               [x,z,ux,uz,road,arc]: every end of a street at a junction. ux,uz
//                          points away from it, arc is where the round corners end
//   kerbs.get(D.roads)     the same object for later modules (roadkit.js, signals.js, lighting.js)
//
// M-18 and the bridges keep the faces of mesh.bin, bridges.js and highway.js shape those.
import {roadEdges} from './roadedges.js'
import {oskova} from './mobility.js'
const {min,max,abs,hypot,floor,sin,cos,round,PI}=Math
export const kerbs=new WeakMap()
const CELL=10,ROAD=.135

// VERGE: a post stands 0.4 m behind the kerb, so that a narrow footway of 1.43 m keeps 0.9 m
// beside it. Moves a point there, straight away from the
// asphalt or towards it, or gives null when that takes more than reach metres.
export const VERGE=.4
function verge(gap,x,z,reach=2.5,want=VERGE){
 const X=x,Z=z
 for(let n=0;n<16;n++){
  const g=gap(x,z);if(abs(g-want)<.01)return hypot(x-X,z-Z)<=reach?[x,z]:null
  if(g>=9)return null
  const a=gap(x+.05,z)-gap(x-.05,z),b=gap(x,z+.05)-gap(x,z-.05),l=hypot(a,b);if(l<.02)return null
  x+=a/l*(want-g);z+=b/l*(want-g)
 }
 return null
}
// For a module that runs without fitRoads(), a test for instance: every place is free.
export const kerbOf=roads=>kerbs.get(roads)||{gap:()=>9,corner:()=>9,corners:[],mouths:[],verge:(x,z)=>[x,z],none:true}

const within=(p,x,z)=>{let hit=false;for(let i=0,j=p.length-1;i<p.length;j=i++)if((p[i][1]>z)!==(p[j][1]>z)&&x<(p[j][0]-p[i][0])*(z-p[i][1])/(p[j][1]-p[i][1])+p[i][0])hit=!hit;return hit}
// Mapped trees and lamps that stand on the asphalt step back behind the kerb, in place, so that
// index lists that name them stay right. Returns [x,z,X,Z,kind] per moved point.
export function clearLanes(D,made=kerbOf(D.roads),walks=null){
 const moved=[],open=new Set(D.openSites),walls=[]
 for(const [p,id] of D.blocks)if(p.length>2&&!open.has(id))walls.push([min(...p.map(q=>q[0])),max(...p.map(q=>q[0])),min(...p.map(q=>q[1])),max(...p.map(q=>q[1])),p])
 // Buildings by squares of 32 m, the order does not matter for the answer.
 const blocks=new Map()
 for(const w of walls)for(let i=floor((w[0]-.3)/32);i<=floor((w[1]+.3)/32);i++)for(let j=floor((w[2]-.3)/32);j<=floor((w[3]+.3)/32);j++){const k=i*65536+j,l=blocks.get(k);if(l)l.push(w);else blocks.set(k,[w])}
 const housed=(x,z)=>!!blocks.get(floor(x/32)*65536+floor(z/32))?.some(([a,b,c,d,p])=>{
  if(x<a-.3||x>b+.3||z<c-.3||z>d+.3)return false
  return within(p,x,z)
 })
 // The forecourt of Bingo is asphalt too: a mapped lamp stood in the middle of its way in.
 const forecourt=(x,z)=>made.yard?.length>2&&within(made.yard,x,z)
 for(const [list,want,least,kind] of [[D.trees,.8,.45,'tree'],[D.props,VERGE,.37,'lamp']])for(const p of list||[]){
  if(made.gap(p[0],p[1])>=least&&!(kind==='lamp'&&made.gap(p[0],p[1])<4&&forecourt(p[0],p[1])))continue
  let q=forecourt(p[0],p[1])?null:made.verge(p[0],p[1],6,want)
  // Between two streets or against a house: the nearest free spot around.
  if(!q||housed(...q)||forecourt(...q)){q=null;for(let r=.5;r<14&&!q;r+=.5)for(let k=0;k<24&&!q;k++){const x=p[0]+r*cos(k*PI/12),z=p[1]+r*sin(k*PI/12);if(made.gap(x,z)>=want&&!housed(x,z)&&!forecourt(x,z))q=[x,z]}}
  if(!q)continue
  moved.push([p[0],p[1],...q,kind]);p[0]=round(q[0]*100)/100;p[1]=round(q[1]*100)/100
 }
 // On a footway that keeps less than 0.8 m on both sides of it, a tree or a lamp goes to the back
 // of the footway, or right behind the kerb where a house stands there.
 const paved=footway(walks)
 if(paved)for(const [list,r,kind] of [[D.trees,.15,'tree'],[D.props,.12,'lamp']])for(const p of list||[]){
  const [x,z]=p,g=made.gap(x,z);if(g>3||g<.2||!paved(x,z))continue
  const a=made.gap(x+.05,z)-made.gap(x-.05,z),b=made.gap(x,z+.05)-made.gap(x,z-.05),l=hypot(a,b)||1,ux=a/l,uz=b/l
  let u=0,w=0;while(u<3&&paved(x+ux*(u+.04),z+uz*(u+.04))&&!housed(x+ux*(u+.04),z+uz*(u+.04)))u+=.04
  while(w<g&&paved(x-ux*(w+.04),z-uz*(w+.04)))w+=.04
  if(max(u,w)-r>=.82||u+w<1)continue
  const X=x+ux*(u+r+.12),Z=z+uz*(u+r+.12),back=!housed(X,Z)&&made.gap(X,Z)>=.4&&!paved(X,Z)
  const q=back?[X,Z]:u+w-.35-r>.8?[x-ux*(g-.35),z-uz*(g-.35)]:null
  if(!q||made.gap(...q)<.3)continue
  moved.push([x,z,...q,kind]);p[0]=round(q[0]*100)/100;p[1]=round(q[1]*100)/100
 }
 return moved
}
// (x,z) => is there a footway, from the triangles of sidewalks.json.
function footway(data){
 if(!data?.tri)return null
 const P=data.points,tri=data.tri,cells=new Map(),C=8
 for(let i=0;i<tri.length;i+=3){
  const t=[0,1,2].map(k=>[P[3*tri[i+k]]/100,P[3*tri[i+k]+1]/100]),xs=t.map(q=>q[0]),zs=t.map(q=>q[1])
  for(let a=floor(min(...xs)/C);a<=floor(max(...xs)/C);a++)for(let b=floor(min(...zs)/C);b<=floor(max(...zs)/C);b++){const k=a*8192+b,l=cells.get(k);if(l)l.push(t);else cells.set(k,[t])}
 }
 return (x,z)=>(cells.get(floor(x/C)*8192+floor(z/C))||[]).some(t=>within(t,x,z))
}

export function roadSurface(D,data){
 // The river bank lifts the ground by up to 1.89 m (mobility.js), geo-seat.js has already moved the
 // old faces by it. The cuts of the underpasses follow in cutSurface().
 const grid=D.grid,ground=(x,z)=>{
  const u=max(0,min(419.999,x/20+210)),v=max(0,min(419.999,z/20+210)),i=u|0,j=v|0,a=u-i,b=v-j
  return oskova(x,z)+(grid[j][i]*(1-a)+grid[j][i+1]*a)*(1-b)+(grid[j+1][i]*(1-a)+grid[j+1][i+1]*a)*b
 }
 // Each road patch has its own vertex indices. Clear only the corners that it used.
 const used=new Uint32Array(data.points.length/2)
 const order={road:[],stripe:[]},turn={road:0,stripe:0}
 D.parts.forEach(([k,n,type],i)=>{if(!type&&order[k])order[k].push([i,n])})
 const P=data.points

 function swap(T,g,key,cuts){
  if(!order[key])return false
  const [no,count]=order[key][turn[key]++]||[],old=g.attributes.position.count
  if(count!==old)throw Error('road-surface: part '+no+' of '+key+' has '+old+' corners, not '+count)
  const rows=new Map(cuts||[]),gone=data.drop[no]||[]
  for(let k=0;k<gone.length;k+=2)for(let j=0;j<gone[k+1];j++)rows.set((gone[k]+j)*3,[])
  roadEdges(T,g,rows.size?[...rows].sort((a,b)=>a[0]-b[0]):null)
  const kept=g.attributes.position.count,road=key==='road'
  const f=(road?data.faces:data.paint)[no]||[],added=road?f.length:f.length/9*6
  if(!added&&kept)return true
  // Write each attribute directly into its final typed array. Shared road corners
  // need only one grade, normal and colour sample for all their adjacent faces.
  for(const [name,attr] of Object.entries(g.attributes)){
   const k=attr.itemSize,out=new attr.array.constructor((kept+(added||3))*k)
   out.set(attr.array)
   g.setAttribute(name,new T.BufferAttribute(out,k,attr.normalized))
  }
  const attrs=g.attributes,positions=attrs.position.array,uv=attrs.uv?.array,shade=attrs.uv1?.array
  const normals=attrs.normal?.array,col=attrs.color?.array
  let vertex=kept
  function write(x,z,h){
   const i=3*vertex,j=2*vertex
   positions[i]=x;positions[i+1]=ground(x,z)+h;positions[i+2]=z
   if(uv){uv[j]=x/4;uv[j+1]=-z/4}
   if(shade){shade[j]=(1344+1.45*x)/2048;shade[j+1]=1-(1640+1.45*z)/2048}
   if(normals){
    const a=ground(x-1,z)-ground(x+1,z),b=ground(x,z-1)-ground(x,z+1),l=hypot(a,2,b)
    normals[i]=a/l;normals[i+1]=2/l;normals[i+2]=b/l
   }
   if(col){
    const v=255*(.79+.21*(.5+.25*sin(.14*x+.23*z)+.25*cos(.301*x-.07*z)))
    col[i]=col[i+1]=round(v);col[i+2]=round(255*.07+.93*v)
   }
   vertex++
  }
  function copy(from){
   const i=3*vertex,j=2*vertex,u=3*from,v=2*from
   positions[i]=positions[u];positions[i+1]=positions[u+1];positions[i+2]=positions[u+2]
   if(uv){uv[j]=uv[v];uv[j+1]=uv[v+1]}
   if(shade){shade[j]=shade[v];shade[j+1]=shade[v+1]}
   if(normals){normals[i]=normals[u];normals[i+1]=normals[u+1];normals[i+2]=normals[u+2]}
   if(col){col[i]=col[u];col[i+1]=col[u+1];col[i+2]=col[u+2]}
   vertex++
  }
  // A part that is empty now keeps one folded triangle, other modules read its first corner.
  if(!added){write(0,0,-1);copy(0);copy(0)}
  else if(road){
   const corner=(n,x,z)=>{
    const previous=used[n]
    if(previous){copy(previous-1);return}
    used[n]=vertex+1
    write(x,z,ROAD)
   }
   for(let k=0;k<f.length;k+=3){
    const a=f[k],b=f[k+1],c=f[k+2]
    const x=P[2*a]/100,z=P[2*a+1]/100,u=P[2*b]/100,v=P[2*b+1]/100,w=P[2*c]/100,t=P[2*c+1]/100
    if((v-z)*(w-x)-(u-x)*(t-z)<0){corner(c,w,t);corner(b,u,v);corner(a,x,z)}
    else{corner(a,x,z);corner(b,u,v);corner(c,w,t)}
   }
   for(let k=0;k<f.length;k++)used[f[k]]=0
  }else{
   for(let k=0;k<f.length;k+=9){
    const h=ROAD+f[k]/1000,x=f[k+1]/100,z=f[k+2]/100,u=f[k+3]/100,v=f[k+4]/100
    const w=f[k+5]/100,t=f[k+6]/100,X=f[k+7]/100,Z=f[k+8]/100
    const start=vertex,reverse=(v-z)*(w-x)-(u-x)*(t-z)<0
    if(reverse){write(w,t,h);write(u,v,h);write(x,z,h)}
    else{write(x,z,h);write(u,v,h);write(w,t,h)}
    const a=start+(reverse?2:0),c=start+(reverse?0:2)
    if((t-z)*(X-x)-(w-x)*(Z-z)<0){write(X,Z,h);copy(c);copy(a)}
    else{copy(a);copy(c);write(X,Z,h)}
   }
  }
  g.computeBoundingSphere()
  return true
 }

 // ---- where the asphalt ends -----------------------------------------------------------------
 const cells=new Map(),at=(x,z)=>floor(x/CELL)*8192+floor(z/CELL)
 const file=(x0,z0,x1,z1,v)=>{for(let i=floor(x0/CELL);i<=floor(x1/CELL);i++)for(let j=floor(z0/CELL);j<=floor(z1/CELL);j++){const k=i*8192+j,l=cells.get(k);if(l)l.push(v);else cells.set(k,[v])}}
 const FAR=9
 D.roads.forEach((r,i)=>{
  if(r[0]!=='road')return
  const h=r[1]/2,p=r[2],m=h+FAR
  for(let k=1;k<p.length;k++){const [a,b]=p[k-1],[c,d]=p[k];if(hypot(c-a,d-b)<.001)continue
   file(min(a,c)-m,min(b,d)-m,max(a,c)+m,max(b,d)+m,{a,b,c,d,h,i,first:k===1,last:k===p.length-1,bridge:!!r[4]})}
 })
 const corners=(data.fills||[]).map(f=>{
  const ring=[];for(let k=1;k<f.length;k+=2)ring.push([f[k]/100,f[k+1]/100])
  const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]),c={r:f[0],ring},box=[min(...xs),min(...zs),max(...xs),max(...zs)]
  file(min(...xs)-FAR,min(...zs)-FAR,max(...xs)+FAR,max(...zs)+FAR,{fill:c,box});return c
 })
 const toRing=(p,x,z)=>{
  let c=false,e=1e9
  for(let i=0,j=p.length-1;i<p.length;j=i++){
   const [a,b]=p[j],[u,v]=p[i],dx=u-a,dz=v-b,t=max(0,min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)));e=min(e,hypot(a+dx*t-x,b+dz*t-z))
   if((v>z)!==(b>z)&&x<(a-u)*(z-v)/(b-v)+u)c=!c
  }
  return c?-e:e
 }
 // Beside some houses the street draws in: [road, side, ring in cm].
 for(const n of data.nips||[]){
  const ring=[];for(let k=2;k<n.length;k+=2)ring.push([n[k]/100,n[k+1]/100])
  const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]);file(min(...xs),min(...zs),max(...xs),max(...zs),{nip:ring,box:[min(...xs),min(...zs),max(...xs),max(...zs)]})
 }
 // No point of a ring is nearer than its box. The corners have many edges and most are
 // too far away to count, the same answer comes without looking at them.
 const away=(b,x,z)=>{const u=x<b[0]?b[0]-x:x>b[2]?x-b[2]:0,v=z<b[1]?b[1]-z:z>b[3]?z-b[3]:0;return Math.sqrt(u*u+v*v)-1e-6}
 // skip: index of a street that does not count. Streets on a bridge never count, the ground below is free.
 function gap(x,z,skip=-1,post=false){
  let best=FAR,free=-FAR
  for(const s of cells.get(at(x,z))||[]){
   if(s.nip){if(!post&&away(s.box,x,z)<.04)free=max(free,-toRing(s.nip,x,z));continue}
   if(s.fill){const d=away(s.box,x,z);if(d<=0||d<best)best=min(best,toRing(s.fill.ring,x,z));continue}
   if((s.bridge&&!post)||s.i===skip)continue
   const dx=s.c-s.a,dz=s.d-s.b,l=dx*dx+dz*dz,t=((x-s.a)*dx+(z-s.b)*dz)/l
   if(t<0&&s.first||t>1&&s.last){
    // Beyond the flat end of a street.
    const L=Math.sqrt(l),over=(t<0?-t:t-1)*L,side=max(0,abs(-(x-s.a)*dz+(z-s.b)*dx)/L-s.h);best=min(best,hypot(over,side));continue
   }
   const u=max(0,min(1,t)),X=s.a+dx*u-x,Z=s.b+dz*u-z
   const limit=best+s.h
   if(limit>0&&X*X+Z*Z<=limit*limit+1e-9)best=min(best,hypot(X,Z)-s.h)
  }
  return best<.03&&free>-.03?max(best,free):best
 }
 // How near a round corner is, below 0 inside it.
 const corner=(x,z)=>{let best=FAR;for(const s of cells.get(at(x,z))||[])if(s.fill){const d=away(s.box,x,z);if(d<=0||d<best)best=min(best,toRing(s.fill.ring,x,z))}return best}
 const yard=[];for(let k=0;k<(data.yard?.length||0);k+=2)yard.push([data.yard[k]/100,data.yard[k+1]/100])
 // An inset in one kerb must never free the crossing street for a post.
 const made={swap,gap,postGap:(x,z)=>gap(x,z,-1,true),corner,corners,yard,mouths:data.mouths||[]}
 made.verge=(x,z,reach,want)=>verge(gap,x,z,reach,want)
 kerbs.set(D.roads,made)
 return made
}
