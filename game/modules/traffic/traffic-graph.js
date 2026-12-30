// Lane graph of the town: directed lanes per road, turn arcs at junctions, one-way
// rings, conflicts and ranks. Pure geometry, no three, so Node tests use the same code.
//
// rows: [kind,width,points,name,bridge] as in D.roads after fitRoads (team roads smooths
// those lines, lanes follow whatever stands there). rules: network.rules, dir 1/0/-1, limit.
// Metres, x east, z south. Right hand traffic: a lane lies to the right of its direction.
// A strip is a lane or a turn: {x,z,s,len,cap} sampled every metre, s the way from the
// start, cap the speed that its bends allow.
const {sin,cos,abs,min,max,hypot,floor,ceil,round,PI,sqrt,atan2,tan}=Math
export const wrap=a=>atan2(sin(a),cos(a))
export const heading=(a,b)=>atan2(b[0]-a[0],a[1]-b[1])
const gap=(a,b)=>{const x=a[0]-b[0],z=a[1]-b[1];return sqrt(x*x+z*z)}
const measure=p=>{let L=0;for(let i=1;i<p.length;i++)L+=gap(p[i],p[i-1]);return L}
// Distance of a lane from the middle of its road.
export const laneOffset=(w,oneWay)=>oneWay?(w<6.2?0:w*.218):w>=7.9?2:w*.25

export function strip(points,limit=14,step=1,sampleOnly=false){
 const p=points.filter((q,i)=>!i||gap(q,points[i-1])>.02)
 if(p.length<2)p.push([p[0][0]+.01,p[0][1]+.01])
 const L=measure(p),n=max(1,round(L/step)),h=L/n
 const x=new Float32Array(n+1),z=new Float32Array(n+1),cap=sampleOnly?null:new Float32Array(n+1),half=sampleOnly?null:new Float32Array(n+1)
 let j=1,done=0,d=gap(p[0],p[1])
 for(let i=0;i<=n;i++){
  const want=i*h
  while(j<p.length-1&&done+d<want){done+=d;j++;d=gap(p[j],p[j-1])}
  const t=d?min(1,(want-done)/d):0,[a,b]=p[j-1],[c,e]=p[j]
  x[i]=a+(c-a)*t;z[i]=b+(e-b)*t
 }
 if(sampleOnly)return {x,z,n,h}
 for(let i=0;i<=n;i++){
  const a=max(0,i-2),b=min(n,i+2),m=(a+b)>>1
  const t1=atan2(x[m]-x[a],z[a]-z[m]),t2=atan2(x[b]-x[m],z[m]-z[b]),k=b-a>1?abs(wrap(t2-t1))/((b-a)*h/2):0
  // Half the breadth a car sweeps: in a bend its corners reach further out.
  half[i]=1.07+min(.62,2.7*k)
  cap[i]=min(limit,max(2.4,sqrt(2.1/max(k,1e-4))))
 }
 // Brake in good time before every bend.
 for(let i=n-1;i>=0;i--)cap[i]=min(cap[i],sqrt(cap[i+1]**2+2*1.7*h))
 return {x,z,cap,half,n,h,len:L}
}
export function at(s,u,out=[0,0]){
 const f=max(0,min(s.n,u/s.h)),i=min(s.n-1,floor(f)),t=f-i
 out[0]=s.x[i]+(s.x[i+1]-s.x[i])*t;out[1]=s.z[i]+(s.z[i+1]-s.z[i])*t
 return out
}
export function dir(s,u){
 const a=at(s,u-.6),b=at(s,u+.6)
 return atan2(b[0]-a[0],a[1]-b[1])
}
// Even spacing and rounded bends, both ends stay.
function smooth(p,reach=3){
 const L=measure(p),n=max(2,ceil(L)),q=[]
 const s=strip(p,14,L/n,true);for(let i=0;i<=s.n;i++)q.push([s.x[i],s.z[i]])
 for(let pass=0;pass<2;pass++){
  const o=q.map(v=>[...v])
  for(let i=1;i<q.length-1;i++){
   const r=min(reach,i,q.length-1-i);let a=0,b=0
   for(let k=-r;k<=r;k++){a+=o[i+k][0];b+=o[i+k][1]}
   q[i]=[a/(2*r+1),b/(2*r+1)]
  }
 }
 return q
}
function shifted(q,off){
 return q.map((p,i)=>{
  const a=q[max(0,i-1)],b=q[min(q.length-1,i+1)],l=gap(a,b)||1,d=typeof off==='function'?off(i):off
  return [p[0]-(b[1]-a[1])/l*d,p[1]+(b[0]-a[0])/l*d]
 })
}
function part(p,from,to){
 const L=measure(p);from=max(0,from);to=min(L,to)
 const s=strip(p,14,min(1,L/4),true),n=max(1,ceil(to-from)),out=[]
 for(let i=0;i<=n;i++)out.push(at(s,from+(to-from)*i/n,[0,0]))
 return out
}
// Arc from one lane end to the next lane start, tangent at both ends.
export function arc(p0,h0,p1,h1){
 const d=gap(p0,p1),t=wrap(h1-h0),a=[sin(h0),-cos(h0)],b=[sin(h1),-cos(h1)],den=a[0]*b[1]-a[1]*b[0]
 let u=d*.36,v=d*.36
 if(abs(den)>.12){
  const dx=p1[0]-p0[0],dz=p1[1]-p0[1],m=(dx*b[1]-dz*b[0])/den,n=(a[0]*dz-a[1]*dx)/den
  if(m>.3&&n>.3){const f=4/3*tan(abs(t)/4)/tan(abs(t)/2);u=m*f;v=n*f}
 }
 u=min(u,d*.9);v=min(v,d*.9)
 const c0=[p0[0]+a[0]*u,p0[1]+a[1]*u],c1=[p1[0]-b[0]*v,p1[1]-b[1]*v],N=max(4,ceil(d*1.6)),out=[]
 for(let i=0;i<=N;i++){
  const f=i/N,g=1-f,k0=g*g*g,k1=3*g*g*f,k2=3*g*f*f,k3=f*f*f
  out.push([p0[0]*k0+c0[0]*k1+c1[0]*k2+p1[0]*k3,p0[1]*k0+c0[1]*k1+c1[1]*k2+p1[1]*k3])
 }
 return out
}

// The whole town at once, for tools and tests.
export function laneGraph(...a){const run=laneGraphSteps(...a);for(;;){const r=run.next();if(r.done)return r.value}}
// Signal junctions of signals.js with a pocket for the left turn, in the form laneGraph wants.
export const pockets=junctions=>junctions.filter(j=>j.wide).map(j=>({centre:j.centre,stop:13,through:4.62,left:1.63,
 arms:j.arms.map(a=>heading(a[0],j.centre)),right:[heading(j.arms[1][0],j.centre)]}))
// The same in small portions: the game builds it between the frames after the start.
export function* laneGraphSteps(rows,rules={},{edge=null,wide=[],replay=null}={}){
 let work=0
 // ---- nodes and links ----
 const nodes=[],grid=new Map(),ways=[],lanes=[],moves=[],junctions=[],rings=[]
 const nodeAt=p=>{
  const I=floor(p[0]),J=floor(p[1])
  for(let i=I-1;i<=I+1;i++)for(let j=J-1;j<=J+1;j++)for(const n of grid.get(i*16384+j)||[])if(gap(n.p,p)<.3)return n
  const n={id:nodes.length,p:[p[0],p[1]],uses:0,links:[]},k=I*16384+J
  nodes.push(n);if(!grid.has(k))grid.set(k,[]);grid.get(k).push(n);return n
 }
 for(let i=0;i<rows.length;i++){
  const [kind,w,p,name,bridge]=rows[i]
  if(!(++work&63))yield
  const rule=rules[i],one=rule?.dir||0
  if(kind!=='road'||p.length<2||w<(one?3.45:4.8))continue
  const pts=(one<0?[...p].reverse():p).filter((q,j,a)=>!j||gap(q,a[j-1])>.05)
  if(pts.length<2)continue
  ways.push({i,w,name:name||'',bridge:!!bridge,one:!!one,p:pts,n:pts.map(nodeAt),limit:rule?.limit>0?rule.limit/3.6:14})
 }
 yield
 for(const y of ways)y.n.forEach((n,j)=>{n.uses+=j&&j<y.n.length-1?2:1})
 // Limits of the map: a street that ends there goes on, it is no dead end.
 let [X0,Z0,X1,Z1]=[1e9,1e9,-1e9,-1e9];for(const y of ways)for(const [a,b] of y.p){X0=min(X0,a);X1=max(X1,a);Z0=min(Z0,b);Z1=max(Z1,b)}
 const box=edge||[X0+25,Z0+25,X1-25,Z1-25],outside=p=>p[0]<=box[0]||p[1]<=box[1]||p[0]>=box[2]||p[1]>=box[3]
 // Rings first: closed one-way ways that turn about one centre.
 for(const y of ways)if(y.one&&y.n[0]===y.n.at(-1)){
  const L=measure(y.p),m=y.p.length-1,c=[0,0];let A=0
  for(let i=0;i<m;i++){const l=gap(y.p[i],y.p[i+1]);c[0]+=(y.p[i][0]+y.p[i+1][0])/2*l/L;c[1]+=(y.p[i][1]+y.p[i+1][1])/2*l/L;A+=y.p[i][0]*y.p[i+1][1]-y.p[i+1][0]*y.p[i][1]}
  const r=y.p.map(p=>gap(p,c)),R=r.reduce((a,b)=>a+b,0)/r.length
  if(L<260&&max(...r)-min(...r)<R*.34){y.ring={c,r:R,w:y.w,way:y.i,name:y.name,nodes:new Set(y.n),turn:A<0?-1:1};rings.push(y.ring);for(const n of y.n)n.ring=y.ring}
 }
 yield
 const links=[]
 for(const y of ways){
  if(y.ring)continue
  let from=0
  for(let j=1;j<y.p.length;j++)if(j===y.p.length-1||y.n[j].uses>2||y.n[j].ring){
   const l={w:y.w,one:y.one,name:y.name,limit:y.limit,bridge:y.bridge,ways:[y.i],p:y.p.slice(from,j+1),a:y.n[from],b:y.n[j]}
   if(measure(l.p)>.3){links.push(l);l.a.links.push(l);l.b.links.push(l)}
   from=j
  }
 }
 // Two ways that merely continue each other become one link.
 for(const n of nodes){
  if(n.ring||n.links.length!==2)continue
  const [u,v]=n.links;if(u===v||u.one!==v.one||u.one&&(u.b===n)===(v.b===n)||abs(u.w-v.w)>1.1||u.a===v.a&&u.b===v.b)continue
  let [f,g]=u.b===n?[u,v]:[v,u];if(f.b!==n)continue
  const q=g.a===n?g.p:[...g.p].reverse(),end=g.a===n?g.b:g.a
  if(end===f.a)continue
  const t=wrap(heading(q[0],q[1])-heading(f.p.at(-2),f.p.at(-1)));if(abs(t)>1.9)continue
  f.p=[...f.p,...q.slice(1)];f.b=end;f.ways.push(...g.ways);f.w=min(f.w,g.w);f.limit=min(f.limit,g.limit);f.bridge||=g.bridge
  end.links[end.links.indexOf(g)]=f;n.links=[];g.gone=true
 }
 const live=links.filter(l=>!l.gone)
 yield
 for(const l of live){l.q=smooth(l.p);l.len=measure(l.q);if(!(++work&31))yield}
 // ---- junctions: nodes closer together than a car is long act as one ----
 const root=n=>{while(n.up)n=n.up;return n}
 for(const l of live){
  l.a.deg=l.a.links.length;l.b.deg=l.b.links.length
  if(l.len<12.5&&l.a!==l.b&&!l.a.ring&&!l.b.ring&&l.a.links.length>2&&l.b.links.length>2){const a=root(l.a),b=root(l.b);if(a!==b)b.up=a;l.inner=true}
 }
 yield
 const byRoot=new Map(),jOf=n=>{
  const r=n.ring||root(n);let j=byRoot.get(r)
  if(!j){j={id:junctions.length,nodes:[],legs:[],ins:[],outs:[],moves:[],ring:n.ring||null,p:n.ring?n.ring.c:n.p,cars:new Set()};junctions.push(j);byRoot.set(r,j)}
  if(!j.nodes.includes(n))j.nodes.push(n);return j
 }
 for(const l of live)if(!l.inner){
  l.ja=jOf(l.a);l.jb=jOf(l.b);l.ja.legs.push({l,at:0,n:l.a});l.jb.legs.push({l,at:1,n:l.b})
 }
 // Direction of a leg, away from the junction, and the straight part of its beginning.
 const away=(g,d=7)=>{const q=g.at?[...g.l.q].reverse():g.l.q;return heading(q[0],q[min(q.length-1,max(1,round(d)))])}
 // wide: signalled junctions with a pocket for the left turn, {centre,stop,through,left,arms,right}
 const wideAt=p=>wide.find(o=>gap(o.centre,p)<9),armOf=(w,h)=>w.arms.some(a=>cos(a-h)>.93)
 for(const j of junctions){
  if(!(++work&31))yield
  for(const g of j.legs)g.out=away(g)
  for(const g of j.legs){
   const {l}=g
   if(j.legs.length===1){g.trim=0;continue}
   if(j.ring){
    // Give way line outside the ring, on the leg.
    const q=g.at?[...l.q].reverse():l.q,R=j.ring.r+j.ring.w/2+1.1;let t=0
    while(t<q.length-1&&gap(q[t],j.ring.c)<R)t++
    g.trim=min(t,l.len*.55);continue
   }
   const w=wideAt(j.p)||j.nodes.map(n=>wideAt(n.p)).find(Boolean);if(w)j.wide=w
   if(w&&armOf(w,g.out+PI)&&g.l.w>=7){g.trim=min(w.stop,l.len*.6);g.wide=w;continue}
   let t=2.4
   for(const o of j.legs)if(o!==g){
    const a=abs(wrap(o.out-g.out));if(a>2.75){t=max(t,j.legs.length>2?3.4:1.4);continue}
    // Room for a kerb return of about five metres, more where the legs run close.
    t=max(t,(o.l.w/2+g.l.w/2*max(0,cos(a)))/max(.42,sin(min(a,PI/2)))+(a<1.1?5.5:3.6))
   }
   for(const n of j.nodes)t=max(t,gap(n.p,g.n.p)*.4)
   g.trim=min(t,15)
  }
 }
 for(const l of live)if(!l.inner){
  const g=l.ja.legs.find(o=>o.l===l&&!o.at),k=l.jb.legs.find(o=>o.l===l&&o.at),room=l.len-1.2,sum=g.trim+k.trim
  l.g=g;l.k=k;if(sum>room){const f=max(.05,room/sum);g.trim*=f;k.trim*=f}
 }
 // ---- lanes ----
 function addLane(l,back,pts,extra={}){
  const s=strip(pts,min(l.limit,l.w>=7?13.4:l.w>=6?10.5:8.4))
  const o=Object.assign(s,{id:lanes.length,kind:'lane',link:l,back,w:l.w,name:l.name,ways:l.ways,one:l.one,bridge:l.bridge,from:back?l.jb:l.ja,to:back?l.ja:l.jb,
   legIn:back?l.g:l.k,legOut:back?l.k:l.g,out:[],into:[],cars:[],stop:0,light:null},extra)
  lanes.push(o);return o
 }
 for(const l of live){
  if(l.inner)continue
  if(!(++work&15))yield
  for(const back of l.one?[false]:[false,true]){
   const q=back?[...l.q].reverse():l.q,[first,last]=back?[l.k,l.g]:[l.g,l.k],L=measure(q)
   let off=laneOffset(l.w,l.one)
   if(l.one&&(l.ja.ring||l.jb.ring))off=0
   // Near a wide junction the lanes move out and leave the middle to the pocket.
   const o=!l.one&&l.w>=7&&wide.find(o=>q.some(p=>gap(p,o.centre)<49)&&armOf(o,heading(o.centre,gap(q[0],o.centre)>gap(q.at(-1),o.centre)?q[0]:q.at(-1))+PI))
   const base=off,W1=last.wide,profile=side=>i=>{
    if(!o)return base
    const t=max(0,min(1,(49-gap(q[i],o.centre))/19))
    return base+((side||o.through)-base)*t*t*(3-2*t)
   }
   if(o&&W1&&L>62){
    // Approach of a wide signalled junction: one lane splits into the pocket for the
    // left turn and the lane straight on.
    const cut=L-50,main=addLane(l,back,part(shifted(q,profile()),first.trim,cut),{jto:null})
    const j={id:junctions.length,nodes:[],legs:[],ins:[main],outs:[],moves:[],ring:null,p:[q[round(cut)][0],q[round(cut)][1]],cars:new Set(),free:true}
    junctions.push(j);main.to=j
    for(const side of [W1.left,W1.through]){
     const line=shifted(q,profile(side)),m=L-30
     const lane=addLane(l,back,part(line,m,L-last.trim),{from:j,pocket:side===W1.left?'left':'through'})
     j.outs.push(lane);lane.lead=part(line,cut,m)
     ;(back?l.ja:l.jb).ins.push(lane)
    }
    ;(back?l.jb:l.ja).outs.push(main)
    continue
   }
   const lane=addLane(l,back,part(shifted(q,profile()),first.trim,L-last.trim),W1?{pocket:'through'}:{})
   // Direction and number of lanes are separate. Keep single-file feeders,
   // roundabouts, signalled pockets and short connectors out of this estimate.
   // The one-way sections of Alije and Maršala Tita have 7 m of carriageway.
   if(l.one&&l.name&&l.w>=6.2&&L-first.trim-last.trim>=18&&!l.ja.ring&&!l.jb.ring&&!l.ja.wide&&!l.jb.wide){
    const left=addLane(l,false,part(shifted(q,-off),first.trim,L-last.trim),{side:-1})
    lane.side=1
    left.to.ins.push(left);left.from.outs.push(left)
   }
   if(W1){const left=addLane(l,back,part(shifted(q,profile(W1.left)),first.trim,L-last.trim),{pocket:'left'});left.to.ins.push(left);left.from.outs.push(left)}
   lane.to.ins.push(lane);lane.from.outs.push(lane)
  }
 }
 const byLink=new Map();for(const a of lanes){if(!byLink.has(a.link))byLink.set(a.link,[]);byLink.get(a.link).push(a)}
 for(const [l,pair] of byLink)if(!l.one)for(const a of pair)a.across=pair.filter(b=>b.back!==a.back)
 // ---- turns ----
 const inner=live.filter(l=>l.inner)
 function reach(from,to){
  if(from===to)return true
  const seen=new Set([from]),list=[from]
  while(list.length){const n=list.pop();for(const l of inner){const next=l.a===n?l.b:l.b===n&&!l.one?l.a:null;if(next&&!seen.has(next)){if(next===to)return true;seen.add(next);list.push(next)}}}
  return false
 }
 function addMove(j,from,to,pts,extra){
  const s=strip(pts,min(from.link.limit,to.link.limit,13.4),.75)
  const m=Object.assign(s,{id:moves.length,kind:'move',junction:j,from,to,conflicts:new Map(),bridge:from.bridge&&to.bridge},extra)
  moves.push(m);j.moves.push(m);from.out.push(m);to.into.push(m);return m
 }
 for(const j of junctions){
  if(!(++work&15))yield
  if(j.free){for(const to of j.outs)addMove(j,j.ins[0],to,to.lead,{turn:0,free:true});continue}
  for(const from of j.ins)for(const to of j.outs){
   if(from.link===to.link&&(!j.ring||from.link.a===from.link.b))continue
   const p0=at(from,from.len,[0,0]),h0=dir(from,from.len-.4),p1=at(to,0,[0,0]),h1=dir(to,.4),turn=wrap(h1-h0)
   if(j.ring){
    // The way back over the ring into the same street counts as turning round.
    const far=(l,n)=>l.a===n?l.b:l.a,a=from.legIn,b=to.legOut
    const back=from.link===to.link||far(from.link,a.n)===far(to.link,b.n)
    const {c,r}=j.ring,R=r+.35,sgn=j.ring.turn,ang=p=>atan2(p[1]-c[1],p[0]-c[0])
    const a0=ang(p0),a1=ang(p1);let sweep=((a1-a0)*sgn%(2*PI)+2*PI)%(2*PI)
    if(back)continue
    const lead=min(.82,sweep*.44),point=a=>[c[0]+R*cos(a),c[1]+R*sin(a)],tangent=a=>atan2(-sin(a)*sgn,-cos(a)*sgn)
    let pts
    if(sweep<.95)pts=arc(p0,h0,p1,h1)
    else{
     const s0=a0+sgn*lead,s1=a1-sgn*lead,N=max(1,ceil((sweep-2*lead)*R))
     pts=arc(p0,h0,point(s0),tangent(s0))
     for(let i=1;i<=N;i++)pts.push(point(s0+sgn*(sweep-2*lead)*i/N))
     pts.push(...arc(point(s1),tangent(s1),p1,h1).slice(1))
    }
    const m=addMove(j,from,to,pts,{turn:sweep<1.3?PI/3:sweep<3.6?0:-PI/2,ring:j.ring,sweep})
    // Where it joins the ring and where it leaves it.
    m.join=sweep<.95?m.len*.6:lead*R+3.2;m.leave=sweep<.95?m.len*.4:m.len-lead*R-4.4
    continue
   }
   if(abs(turn)>2.62||abs(turn)>2.05&&(from.one||to.one))continue
   // Two one-way halves of one street: no way from one into the other.
   if(from.one&&to.one&&abs(turn)>1.7&&j.legs.some(g=>!g.l.one))continue
   if(!reach(from.legIn.n,to.legOut.n))continue
   // Do not weave across the adjacent lane in a junction. Each turn
   // uses its near lane, independently of the order of source way nodes.
   if(abs(turn)<.62){
    if(from.side&&to.side&&from.side!==to.side)continue
   }else{
    const side=turn<0?-1:1
    if(from.side&&from.side!==side)continue
    // A receiving street fed solely by a turn (Alije into Maršala
    // Tita) can distribute that turn into both lanes without crossing
    // any incoming stream. Otherwise stay on the receiving near side.
    if(to.side&&to.side!==side&&j.ins.some(l=>l.link!==from.link))continue
   }
   if(j.wide){
    // Right turns have their own slip roads, except on one arm. The drive beside the
    // north arm only lets out to the right and is reached straight on or from the left.
    const side=!from.pocket,into=!to.legOut.wide
    if(side?into||turn<.3:from.pocket==='left'?turn>-.6:turn<-.6||turn>.6&&!into&&!j.wide.right.some(h=>cos(h-h0)>.93))continue
   }
   addMove(j,from,to,arc(p0,h0,p1,h1),{turn})
  }
 }
 // ---- conflicts: where the bodies of two turns would touch ----
 if(!replay?.(lanes,moves)){
  function clash(a,b,to=a.n){
   let a0=-1,a1=-1,b0=1e9,b1=-1
   for(let i=0;i<=to;i++)for(let k=0;k<=b.n;k++)if((a.x[i]-b.x[k])**2+(a.z[i]-b.z[k])**2<(a.half[i]+b.half[k])**2){if(a0<0)a0=i;a1=i;b0=min(b0,k);b1=max(b1,k)}
   return a0<0?null:{a0:a0*a.h,a1:a1*a.h,b0:b0*b.h,b1:b1*b.h}
  }
  for(const j of junctions){if(!(++work&15))yield;for(const a of j.moves)for(const b of j.moves){
   if(a===b||a.from===b.from||a.free)continue
   const c=clash(a,b,a.ring?min(a.n,ceil((a.join+3)/a.h)):a.n);if(c)a.conflicts.set(b,c)
  }}
  // Lanes that run into each other before the junction or part only behind it. The one of
  // lower rank stops where the bodies still have room beside each other.
  for(const l of lanes)l.beside=new Set()
  yield
  for(const j of junctions){if(!(++work&31))yield;for(const [list,end] of [[j.ins,1],[j.outs,0]])for(const a of list)for(const b of list){
   if(a.id>=b.id||a.link===b.link&&a.back!==b.back)continue
   const A=min(a.n,18),B=min(b.n,18);let hit=false
   for(let i=0;i<=A&&!hit;i++)for(let k=0;k<=B&&!hit;k++){
    const p=end?a.n-i:i,q=end?b.n-k:k
    hit=(a.x[p]-b.x[q])**2+(a.z[p]-b.z[q])**2<(a.half[p]+b.half[q])**2
   }
   if(hit){a.beside.add(b);b.beside.add(a)}
  }}
  // Nobody waits where another turn needs the room.
  for(const l of lanes){
   l.stop=l.len
   if(!(++work&31))yield
   const j=l.to;if(!j||j.free)continue
   const wins=o=>o.w>l.w+.1||abs(o.w-l.w)<=.1&&(o.len>l.len||o.len===l.len&&o.id<l.id)
   const rival=[...j.moves.filter(m=>m.from!==l&&!m.free),...j.ins.filter(o=>l.beside.has(o)&&wins(o))],clear=u=>{
    const [x,z]=at(l,u),h=dir(l,u),c=cos(h),s=sin(h)
    for(const m of rival)for(let k=0;k<=m.n;k++){const dx=m.x[k]-x,dz=m.z[k]-z,side=dx*c+dz*s,f=dx*s-dz*c;if(f<1.3&&f>-5&&abs(side)<1.08+m.half[k])return false}
    return true
   }
   let u=l.len;while(u>l.len-17&&u>1&&!clear(u))u-=.5
   if(clear(max(1,u)))l.stop=u
   l.stop=max(l.stop,min(l.len,1))
  }
 }
 yield
 // ---- rank ----
 for(const j of junctions){
  if(j.ring||j.legs.length<3)continue
  // The street that runs through is the main one if it is not narrower than the others.
  let best=null
  for(const g of j.legs)for(const o of j.legs)if(g!==o){
   const straight=abs(wrap(g.out-o.out-PI));if(straight>.5)continue
   const score=(g.l.w+o.l.w)/2+(g.l.name&&g.l.name===o.l.name?.6:0)+(g.l.ways.some(i=>o.l.ways.includes(i))?.4:0)-straight*.3
   if(!best||score>best.score)best={score,legs:[g,o]}
  }
  const side=best?max(...j.legs.filter(g=>!best.legs.includes(g)).map(g=>g.l.w)):0
  const main=best&&min(...best.legs.map(g=>g.l.w))>side-.1&&(j.legs.length===3||best.score>side+.9)
  for(const g of j.legs)g.rank=main?best.legs.includes(g)?1:0:g.l.w>=7?.5:0
  j.main=main?best.legs:null
 }
 for(const l of lanes)l.rank=l.legIn?.rank||0
 // ---- where the way goes on ----
 for(const l of lanes){const p=at(l,l.len,[0,0]);l.exit=!l.out.length&&outside(p);const q=at(l,0,[0,0]);l.entry=!l.into.length&&outside(q)}
 const open=new Set(lanes);let again=true
 while(again){yield;again=false;for(const l of open)if(!l.exit&&!l.out.some(m=>open.has(m.to))){open.delete(l);again=true}}
 for(const l of lanes)l.dead=!open.has(l)
 for(const j of junctions)j.busy=j.moves.some(m=>m.conflicts.size)
 return {nodes,links:live,lanes,moves,junctions,rings,box}
}
