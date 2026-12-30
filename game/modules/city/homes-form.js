// The form of a family house: walls with real openings, roof, balconies, dormers, porch and steps,
// built on the true outline of the map from one row of homes-designs.js. No THREE here, so the same
// code runs in the game, in the cook and in the Node tests.
//
//   pieces(ring, front)             outline -> rectangles (main body and wings) in the frame of the street front
//   buildHouse(h, design, sink)     writes faces and parts into the sink
//
// Frame: u runs along the street front, v into the house, both in metres. Every wall knows its left end
// seen from outside, its tangent t (right hand) and its outward normal n, which is also the frame of the
// Blender parts (x along the wall, z out of it).
const {min,max,abs,hypot,floor,ceil,round,tan,atan2,PI,sqrt}=Math
const lerp=(a,b,t)=>a+(b-a)*t

export const dice=id=>{let s=(abs(id)*2654435761+12345)>>>0;return()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
export const lin=hex=>[0,2,4].map(i=>{const c=parseInt(hex.slice(i,i+2),16)/255;return c<=.04045?c/12.92:((c+.055)/1.055)**2.4})
// The shared scans are divided by their own mean and held at .72 (pbr.js finishOf), so this is the tint
// that gives the surface exactly the asked colour.
const tint=(hex,k=1)=>lin(hex).map(v=>min(1.12,v/.72*k))

// ---- outline ------------------------------------------------------------------------------------
export function ringOf(p){
 let q=p.length>2&&p[0][0]===p.at(-1)[0]&&p[0][1]===p.at(-1)[1]?p.slice(0,-1):p.slice()
 let S=0;q.forEach(([a,b],k)=>{const [c,d]=q[(k+1)%q.length];S+=a*d-c*b})
 return S>0?q.reverse():q
}
const edge=(p,k)=>{const a=p[k],b=p[(k+1)%p.length],dx=b[0]-a[0],dz=b[1]-a[1],L=hypot(dx,dz)||1;return {a,b,L,t:[dx/L,dz/L],n:[-dz/L,dx/L]}}

// Rectangles that cover a rectilinear outline. Null when the outline is no such thing.
export function pieces(p,front){
 const f=edge(p,front),eu=f.t,ev=[-f.n[0],-f.n[1]],O=f.a,n=p.length
 if(n===4){
  const c=[0,1,2,3].map(k=>p[(front+k)%4]),W=(edge(p,front).L+edge(p,(front+2)%4).L)/2,D=(edge(p,(front+1)%4).L+edge(p,(front+3)%4).L)/2
  const P=(u,v)=>{const s=u/W,q=v/D,a=(1-s)*(1-q),b=s*(1-q),e=s*q,g=(1-s)*q;return [c[0][0]*a+c[1][0]*b+c[2][0]*e+c[3][0]*g,c[0][1]*a+c[1][1]*b+c[2][1]*e+c[3][1]*g]}
  return {P,list:[{u0:0,u1:W,v0:0,v1:D}]}
 }
 const loc=p.map(([x,z])=>[(x-O[0])*eu[0]+(z-O[1])*eu[1],(x-O[0])*ev[0]+(z-O[1])*ev[1]])
 for(let k=0;k<n;k++){const [a,b]=loc[k],[c,d]=loc[(k+1)%n],l=hypot(c-a,d-b);if(l>.9&&min(abs(c-a),abs(d-b))/l>.3)return null}
 const lines=i=>{const s=loc.map(q=>q[i]).sort((a,b)=>a-b),o=[];let g=[s[0]];for(const v of s.slice(1)){if(v-g[0]<.45)g.push(v);else{o.push(g);g=[v]}}o.push(g);return o.map(q=>q.reduce((a,b)=>a+b,0)/q.length)}
 const U=lines(0),V=lines(1),inside=(x,z)=>{let c=false;for(let i=0,j=n-1;i<n;j=i++){const [a,b]=loc[i],[u,v]=loc[j];if((b>z)!==(v>z)&&x<(u-a)*(z-b)/(v-b)+a)c=!c}return c}
 const nu=U.length-1,nv=V.length-1,full=[];for(let i=0;i<nu;i++)for(let j=0;j<nv;j++)full[i*nv+j]=inside((U[i]+U[i+1])/2,(V[j]+V[j+1])/2)
 const list=[]
 while(list.length<4){
  let best=null
  for(let i=0;i<nu;i++)for(let j=0;j<nv;j++)for(let a=i;a<nu;a++)for(let b=j;b<nv;b++){
   let ok=true;for(let q=i;q<=a&&ok;q++)for(let r=j;r<=b;r++)if(!full[q*nv+r]){ok=false;break}
   if(!ok)break
   const A=(U[a+1]-U[i])*(V[b+1]-V[j]),s=min(U[a+1]-U[i],V[b+1]-V[j]);if(s>1.2&&(!best||A*min(1,s/5)>best.A))best={A:A*min(1,s/5),i,j,a,b}
  }
  if(!best||best.A<1.2)break
  for(let q=best.i;q<=best.a;q++)for(let r=best.j;r<=best.b;r++)full[q*nv+r]=false
  list.push({u0:U[best.i],u1:U[best.a+1],v0:V[best.j],v1:V[best.b+1]})
 }
 if(!list.length||(list[0].u1-list[0].u0)*(list[0].v1-list[0].v0)<16)return null
 return {P:(u,v)=>[O[0]+eu[0]*u+ev[0]*v,O[1]+eu[1]*u+ev[1]*v],list}
}

// ---- a sink that collects faces per material -----------------------------------------------------
export function makeSink(O=[0,0]){
 const G={},parts=[]
 const S={G,parts,far:false,
  // A flat convex polygon. `hint` is any vector on its outer side. c is one colour or one per corner.
  face(mat,pts,hint,c){
   let e=1,ax,ay,az,bx,by,bz,x=0,y=0,z=0
   for(;e<pts.length-1;e++){
    ax=pts[e][0]-pts[0][0];ay=pts[e][1]-pts[0][1];az=pts[e][2]-pts[0][2];bx=pts[e+1][0]-pts[0][0];by=pts[e+1][1]-pts[0][1];bz=pts[e+1][2]-pts[0][2]
    x=ay*bz-az*by;y=az*bx-ax*bz;z=ax*by-ay*bx;if(x*x+y*y+z*z>1e-9)break
   }
   let l=hypot(x,y,z);if(!(l>3e-5))return
   const flip=x*hint[0]+y*hint[1]+z*hint[2]<0;if(flip)l=-l
   x/=l;y/=l;z/=l
   const g=G[mat]??={p:[],n:[],uv:[],c:[],i:[]},o=g.p.length/3
   // metric picture coordinates: along the level line of the face and up its slope
   let tx=z,tz=-x,q=hypot(tx,tz);if(q<.02){tx=S.dir?.[0]??1;tz=S.dir?.[1]??0;q=1}
   tx/=q;tz/=q;const vx=y*tz,vy=z*tx-x*tz,vz=-y*tx
   const many=Array.isArray(c[0])
   pts.forEach((v,k)=>{const a=v[0]-O[0],b=v[2]-O[1],s=many?c[k]:c;g.p.push(v[0],v[1],v[2]);g.n.push(x,y,z);g.uv.push(a*tx+b*tz,a*vx+v[1]*vy+b*vz);g.c.push(s[0],s[1],s[2])})
   for(let k=1;k<pts.length-1;k++)flip?g.i.push(o,o+k+1,o+k):g.i.push(o,o+k,o+k+1)
  },
  // A part of the kit or of homes-parts.js: place, turn about y, size, two tints.
  part(name,x,y,z,yaw=0,sx=1,sy=1,sz=1,c=0xffffff,r=0xffffff){if(!S.far)parts.push({name,x,y,z,yaw,sx,sy,sz,c,r})},
  // The same with its three axes given.
  basis(name,X,Y,Z,o,c=0xffffff){if(!S.far)parts.push({name,X,Y,Z,o,c})}
 }
 return S
}
const UP=[0,1,0],DOWN=[0,-1,0]

// ---- colours --------------------------------------------------------------------------------------
export const PAINT={W:['f3f1eb','efece4','eeeeea','f6f3ec'],G:['cfd0ce','c2c4c3','d8d8d4'],D:['63676a','74777a','55595c'],K:['efe4c9','ecdfbd','f1e6d2'],Y:['eed592','edcb7c','f1dca6'],O:['e3b083','dd9d6c','e8bf9a'],P:['e4b9ad','dba39b','ecc8bf'],
 N:['c9d5b0','b4c49c','d3dcc2'],B:['bccdd7','a5bccb','cfdbe1'],S:['d1bfa3','c2aa8a','dccdb4'],T:['b26d50','a85f47','bf7c5e'],R:['8f4038','9d4a3e'],C:['bdbab1','b0ada4']}
export const TILE={red:['roof_tile_red',['b3563a','a94f35','bb6040','a54a33']],orange:['roof_tile_red',['c96d45','cf774f','c4653d']],dark:['roof_tile_red',['4c4745','3f3d3d','575250']],brown:['roof_tile_red',['6f4738','7b4c3b','654033']],
 wine:['roof_tile_red',['7a3231','6e2c2d']],aged:['roof_tile_aged',['8f6b55','80634f','9a745a','776252']],grey:['roof_tile_aged',['8b8882','7c7a75']],tinr:['roof_metal_seam',['8c2f2c','7d2a2a']],tind:['roof_metal_seam',['3c4044','4a4e52']],tinb:['roof_metal_seam',['5b3a30','64463a']],
 ting:['roof_metal_seam',['5d7466','6a8073']],salonit:['metal_corrugated',['8d8f8b','9a9b96']]}
export const FRAMES={white:0xf4f4f0,brown:0x74482a,dark:0x35383b,grey:0x8d9194,green:0x3f5a45}

const WIN={'060x060':[.6,.6],'060x090':[.6,.9],'090x120':[.9,1.2],'090x140':[.9,1.4],'120x140':[1.2,1.4],'150x140':[1.5,1.4],'180x140':[1.8,1.4]}
const fitWin=(w,h)=>{let best='060x060',b=-1;for(const [k,[a,c]] of Object.entries(WIN))if(a<=w+.01&&c<=h+.01&&a*c>b){b=a*c;best=k}return best}

/* h: {id, ring, front, entry:{u,garage}|null (metres along the front edge), floors, ground(x,z), blind(x,z) neighbour at a point, seed}
   d: a row of homes-designs.js. Returns the measures a yard or a test may need. */
export function buildHouse(h,d,S){
 const ID=abs(h.id),rng=dice(ID),pick=a=>a[floor(rng()*a.length)%a.length],far=S.far
 const form=pieces(h.ring,h.front);if(!form)return null
 const {P}=form,list=form.list
 const f0=edge(h.ring,h.front);S.dir=f0.t
 // ---- which rectangle carries the street front --------------------------------------------------
 const main=list[0]
 const nf=max(1,min(3,h.floors)),fh=d.fh??(nf===3?2.8:2.85)
 let gmin=1e9,gmax=-1e9;for(const [x,z] of h.ring){const g=h.ground(x,z);gmin=min(gmin,g);gmax=max(gmax,g)}
 const base=h.base??h.ground(...P((main.u0+main.u1)/2,(main.v0+main.v1)/2)),raise=max(d.raise??.35,gmax-base+.12),F0=base+raise,yBot=min(gmin,base)-.4
 const plinthTop=F0-.02
 // ---- finishes ------------------------------------------------------------------------------------
 const wallHex=h.colour||pick(PAINT[pick([...d.pal])]),accHex=d.acc?pick(PAINT[pick([...d.acc])]):wallHex,old=d.age??0,finish=d.fin||'paint'
 const MAT={paint:'plaster_white',weath:'plaster_weathered',insul:'facade_insulation',brick:'brick_hollow',old:'brick_red',block:'concrete_blocks',stone:'river_stones',conc:'concrete',clad:'wood_planks'}
 const NAT={brick:tint('b0674c'),old:tint('8e5644'),block:tint('a9a79f'),stone:tint('97928a'),conc:tint('a5a39c'),clad:tint(d.cladHex||'7a4f33')}
 const wallC=tint(wallHex),accC=tint(accHex),trimC=tint(d.trim||'f4f2ec'),conC=tint('b4b2ab'),slabC=tint('dedcd5')
 const [tileMat,tiles]=TILE[pick(d.tile)],tileHex=pick(tiles),tileC=tint(tileHex),capC=parseInt(tileHex,16)
 const frame=FRAMES[pick(d.frame||['white'])],shutC=pick(d.shutC||[0xf2f0e8,0xd9cfb8,0x9ea2a4,0x4a4d50]),edgeHex=d.edge||pick(['5b3d2a','f0efea','3d3f42','6a4630']),edgeC=tint(edgeHex),soffC=tint(edgeHex==='f0efea'?'e9e7e0':d.soff||'8a6242')
 const gutC=pick(edgeHex==='f0efea'?[0xf2f2ee]:[0x5a3c2b,0x3b3d3f,0xf2f2ee]),railC=d.railC??pick([0xf2f2ee,0x2c2e30,0xf2f2ee,0x5b3d2a]),doorC=pick(d.door||[0xf4f4f0,0x74482a,0x35383b,0x5a3a24]),garC=pick([0xf0f0ec,0xb9bcbe,0x74482a,0x3d4043]),shutter=d.sh??(rng()<.45?1:0),shutAt=rng()
 const curtain=[0x20262b,0x2b2622,0x6b6254,0xc9bfa5,0x8f99a0,0xd8d2c2,0x37312b,0xb9a98a]
 const raw=d.raw||0
 // Colour and material of a wall at a height. lv is the storey.
 const lvOf=y=>y<plinthTop?-1:min(9,floor((y-F0+.12)/fh))
 const finishAt=(y,role,side=role)=>{
  const lv=lvOf(y),bare=raw===2||raw===1&&lv>=1||raw===4&&side!=='f'
  if(lv<0)return d.socle==='stone'?['stone',NAT.stone]:raw===2?['conc',NAT.conc]:['paint',d.socleC?tint(d.socleC):wallC.map((v,i)=>v*.62+accC[i]*.1)]
  if(d.wood||role==='gable'&&d.clad)return ['clad',NAT.clad]
  if(bare)return [d.brick||'brick',NAT[d.brick||'brick']]
  if(raw===3)return ['block',NAT.block]
  if(d.two&&(d.two==='g'?lv===0:d.two==='a'?lv>=nf:lv>=1))return [finish,accC]
  return [finish,wallC]
 }
 const wear=y=>.9+.1*min(1,max(0,(y-base)/1.5))-old*.3*max(0,1-max(0,y-plinthTop)/.6)
 const put=(m,pts,hint,c)=>S.face(MAT[m]||m,pts,hint,c)

 // ---- one wall ------------------------------------------------------------------------------------
 // w: {A,t,n,L,yb,top(u),bps,role}, holes [{u0,u1,y0,y1,kind,..}], cover [{u0,u1,y0,y1}] parts behind other bodies
 const at=(w,u,y,o=0)=>[w.A[0]+w.t[0]*u+w.n[0]*o,y,w.A[1]+w.t[1]*u+w.n[1]*o]
 const wallOf=(a,b,o={})=>{const dx=b[0]-a[0],dz=b[1]-a[1],L=hypot(dx,dz)||1,t=[dx/L,dz/L];return {A:a,t,n:[-t[1],t[0]],L,yb:yBot,top:()=>yBot,...o}}
 function shell(w,holes,cover=[]){
  const N=[w.n[0],0,w.n[1]],all=far?cover:[...holes,...cover],bps=[0,w.L,...(w.bps||[])];for(const o of all)bps.push(max(0,o.u0),min(w.L,o.u1))
  const U=[...new Set(bps.map(v=>round(max(0,min(w.L,v))*1e4)/1e4))].sort((a,b)=>a-b)
  const cuts=[plinthTop];for(let l=1;l<=nf;l++)if(raw===1||d.two||raw===2)cuts.push(F0+l*fh-.12)
  if(old>.25)cuts.push(plinthTop+.6);if(d.clad&&w.gable)cuts.push(w.gable)
  for(let q=0;q<U.length-1;q++){
   const a=U[q],b=U[q+1];if(b-a<.002)continue
   const ta=w.top(a+1e-4),tb=w.top(b-1e-4),lo=min(ta,tb)
   let y=w.yb;const R=[];for(const [c,e] of all.filter(o=>o.u0<=a+.002&&o.u1>=b-.002).map(o=>[o.y0,o.y1]).sort((c,e)=>c[0]-e[0])){if(c>y+.002)R.push([y,min(c,lo)]);y=max(y,e)}
   if(y<max(ta,tb)-.002)R.push([y,null])
   for(const [c,e] of R){
    const end=e??lo,ys=[c,...cuts.filter(v=>v>c+.01&&v<end-.01).sort((x,z)=>x-z)];if(e!==null)ys.push(e)
    else if(lo>c+.002)ys.push(lo)
    for(let s=0;s<ys.length-1;s++){const y0=ys[s],y1=ys[s+1];if(y1-y0<.002)continue;const [m,col]=finishAt((y0+y1)/2,w.gable&&(y0+y1)/2>w.gable?'gable':w.role,w.role),k0=wear(y0),k1=wear(y1)
     put(m,[at(w,a,y0),at(w,b,y0),at(w,b,y1),at(w,a,y1)],N,[col.map(v=>v*k0),col.map(v=>v*k0),col.map(v=>v*k1),col.map(v=>v*k1)])}
    if(e===null&&max(ta,tb)-lo>.002){const y0=max(lo,c),[m,col]=finishAt(y0+.05,w.gable?'gable':w.role,w.role),q=[at(w,a,y0),at(w,b,y0)];if(tb>y0+.002)q.push(at(w,b,tb));if(ta>y0+.002)q.push(at(w,a,ta));if(q.length>2)put(m,q,N,col)}
   }
  }
  for(const o of holes)hole(w,o,N)
 }
 // Reveals, the part in the hole, its surround.
 function hole(w,o,N){
  if(far){if(o.kind!=='open'){const c=o.kind==='win'||o.kind==='bdoor'||o.kind==='shop'?[.05,.065,.075]:lin('4a3a30');put('paint',[at(w,o.u0,o.y0,.02),at(w,o.u1,o.y0,.02),at(w,o.u1,o.y1,.02),at(w,o.u0,o.y1,.02)],N,c)};return}
  const [m,col]=finishAt((o.y0+o.y1)/2,w.role),rc=m==='brick'||m==='block'||m==='old'?NAT.conc:col.map(v=>v*.94),rm=m==='brick'||m==='block'||m==='old'?'conc':'paint',r=o.deep??.2,T=[w.t[0],0,w.t[1]],B=[-w.t[0],0,-w.t[1]]
  put(rm,[at(w,o.u0,o.y0),at(w,o.u0,o.y0,-r),at(w,o.u0,o.y1,-r),at(w,o.u0,o.y1)],T,rc)
  put(rm,[at(w,o.u1,o.y0),at(w,o.u1,o.y0,-r),at(w,o.u1,o.y1,-r),at(w,o.u1,o.y1)],B,rc)
  put(rm,[at(w,o.u0,o.y1),at(w,o.u0,o.y1,-r),at(w,o.u1,o.y1,-r),at(w,o.u1,o.y1)],DOWN,rc.map(v=>v*.85))
  if(o.kind!=='win')put(rm,[at(w,o.u0,o.y0),at(w,o.u0,o.y0,-r),at(w,o.u1,o.y0,-r),at(w,o.u1,o.y0)],UP,conC)
  const u=(o.u0+o.u1)/2,yaw=atan2(w.n[0],w.n[1]),[x,,z]=at(w,u,0)
  if(o.kind==='win'||o.kind==='bdoor'){
   S.part(o.name,x,o.y0,z,yaw,1,1,1,frame,pick(curtain))
   if(shutter===1&&!o.small){S.part('house_shutter_box',x,o.y1,z,yaw,o.u1-o.u0+.1,1,1,shutC);const st=shutAt<.55?0:shutAt<.85?.4:.95;if(st>0&&o.kind==='win'&&rng()<.7)S.part('house_shutter_slats',x,o.y1,z,yaw,o.u1-o.u0+.02,(o.y1-o.y0+.02)*st+.05,1,shutC)}
   if(shutter===2&&o.kind==='win'&&!o.small)for(const s of [-1,1]){const lw=(o.u1-o.u0)/2,c=at(w,s<0?o.u0-lw-.02:o.u1+.02,o.y0,.012);S.part('hs_leaf',c[0],c[1],c[2],yaw,lw,o.y1-o.y0,1,shutC)}
   if(d.sur&&o.kind==='win'){const e=d.sur===2?.16:.11,c=d.sur===2?accC:trimC,q=(a,b,y0,y1)=>put('paint',[at(w,a,y0,.018),at(w,b,y0,.018),at(w,b,y1,.018),at(w,a,y1,.018)],N,c);q(o.u0-e,o.u0,o.y0-e*.6,o.y1+e);q(o.u1,o.u1+e,o.y0-e*.6,o.y1+e);q(o.u0,o.u1,o.y1,o.y1+e);q(o.u0-e,o.u1+e,o.y0-e*1.5,o.y0-e*.55)}
   if(d.bars&&o.kind==='win'&&o.lv===0)S.part('hs_grille',...at(w,o.u0,o.y0,.03),yaw,o.u1-o.u0,o.y1-o.y0,1,railC)
  }else if(o.kind==='door'){S.part(o.name,x,o.y0,z,yaw,(o.u1-o.u0)/1,(o.y1-o.y0)/2.1,1,doorC)}
  else if(o.kind==='garage')S.part(o.name,x,o.y0,z,yaw,(o.u1-o.u0)/2.5,(o.y1-o.y0)/2.1,1,garC)
  else if(o.kind==='shop')shopWindow(w,o)
 }
 function shopWindow(w,o){
  const n=max(1,round((o.u1-o.u0)/1.5)),s=(o.u1-o.u0)/n,yaw=atan2(w.n[0],w.n[1])
  for(let k=0;k<n;k++)S.part('hs_pane',...at(w,o.u0+k*s,o.y0,-.1),yaw,s,o.y1-o.y0,1,frame,pick([0x8a7f6c,0x6f6a62,0x9c917c]))
 }
 // A solid box on a wall: [u0,u1] along it, [o0,o1] out of it.
 function boxOn(w,m,c,u0,u1,y0,y1,o0,o1,skip=''){
  const N=[w.n[0],0,w.n[1]],T=[w.t[0],0,w.t[1]],B=T.map(v=>-v),M=N.map(v=>-v),q=(k,a,b,e,g,H,cc=c)=>{if(!skip.includes(k))put(m,[a,b,e,g],H,cc)}
  const a=(u,y,o)=>at(w,u,y,o)
  q('f',a(u0,y0,o1),a(u1,y0,o1),a(u1,y1,o1),a(u0,y1,o1),N);q('k',a(u0,y0,o0),a(u1,y0,o0),a(u1,y1,o0),a(u0,y1,o0),M)
  q('t',a(u0,y1,o0),a(u1,y1,o0),a(u1,y1,o1),a(u0,y1,o1),UP);q('b',a(u0,y0,o0),a(u1,y0,o0),a(u1,y0,o1),a(u0,y0,o1),DOWN,c.map(v=>v*.8))
  q('r',a(u1,y0,o0),a(u1,y0,o1),a(u1,y1,o1),a(u1,y1,o0),T);q('l',a(u0,y0,o0),a(u0,y0,o1),a(u0,y1,o1),a(u0,y1,o0),B)
 }
 // A railing between two points (x,y,z), upright bars, following a slope.
 function rail(kind,a,b,c=railC,hgt=1){
  const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],L=hypot(dx,dz);if(L<.12||far)return
  const n=max(1,round(L/1.05)),k=L/n,X=[dx/n,dy/n,dz/n],Z=[-dz/L,0,dx/L]
  for(let i=0;i<n;i++)S.basis('hs_rail_'+kind,X,[0,hgt,0],Z,[a[0]+X[0]*i,a[1]+X[1]*i,a[2]+X[2]*i],c)
 }
 const RAIL=d.rail||'bar',railTint=RAIL==='bal'||RAIL==='conc'?parseInt(d.trim||'efede6',16):RAIL==='wood'||RAIL==='cross'?(d.woodC??0x6d4529):railC
 function balcony(w,u0,u1,y,dep,{posts=false,open='',deck=true}={}){
  boxOn(w,'paint',slabC,u0,u1,y-.17,y,0,dep,'k')
  if(far)return
  if(deck)put('tile_porcelain',[at(w,u0+.03,y+.004,0),at(w,u1-.03,y+.004,0),at(w,u1-.03,y+.004,dep-.03),at(w,u0+.03,y+.004,dep-.03)],UP,tint('b9a48c'))
  const e=.07,a=at(w,u0+e,y,0),b=at(w,u0+e,y,dep-e),c=at(w,u1-e,y,dep-e),g=at(w,u1-e,y,0)
  if(!open.includes('l'))rail(RAIL,a,b,railTint);rail(RAIL,b,c,railTint);if(!open.includes('r'))rail(RAIL,c,g,railTint)
  if(posts){const [px,,pz]=at(w,0,0),low=min(h.ground(px,pz),base)-.3,q=posts==='round'?.09:.13,cols=u1-u0>5.5?[u0+q+.04,(u0+u1)/2,u1-q-.04]:[u0+q+.04,u1-q-.04]
   for(const u of cols)posts==='round'?S.part('hs_post',...at(w,u,low,dep-q-.05),0,1,y-.17-low,1,railC):boxOn(w,'paint',d.postC?tint(d.postC):trimC,u-q,u+q,low,y-.17,dep-2*q-.04,dep-.04,'tb')}
 }
 // Platform and as many steps as the ground needs. dir 0 straight down, 1/-1 along the wall.
 function steps(w,u,wd,top,{dep=1.15,dir=0}={}){
  const g=h.ground(...at(w,u,0,dep+.6).filter((_,k)=>k!==1)),low=min(g,top)-.35,n=max(0,ceil((top-g-.06)/.172)-1),c=conC
  boxOn(w,'conc',c,u-wd/2,u+wd/2,low,top,0,dep,'kb');if(far)return dep
  const run=.29,hi=top-g>.62
  for(let s=0;s<n;s++){const y=top-(s+1)*(top-g)/(n+1)
   if(dir)boxOn(w,'conc',c,dir>0?u+wd/2+s*run:u-wd/2-(s+1)*run,dir>0?u+wd/2+(s+1)*run:u-wd/2-s*run,low,y,0,dep,'kb')
   else boxOn(w,'conc',c,u-wd/2,u+wd/2,low,y,dep+s*run,dep+(s+1)*run,'kb')}
  if(hi){
   const e=.05,E=dep-e,l=u-wd/2+e,r=u+wd/2-e,rk=RAIL==='bal'?'bal':RAIL==='glass'?'bar':RAIL==='conc'||RAIL==='wood'||RAIL==='cross'?'bar':RAIL,rc=RAIL==='bal'?railTint:railC
   if(dir){rail(rk,at(w,l,top,E),at(w,r,top,E),rc);const k=dir>0?r:l;rail(rk,at(w,k,top,E),at(w,k+dir*n*run,g+.12,E),rc);const o=dir>0?l:r;rail(rk,at(w,o,top,0),at(w,o,top,E),rc)}
   else for(const k of [l,r]){rail(rk,at(w,k,top,0),at(w,k,top,E),rc);rail(rk,at(w,k,top,E),at(w,k,g+.12,dep+n*run),rc)}
  }
  return dep+(dir?0:n*run)
 }

 // ---- roofs ---------------------------------------------------------------------------------------
 const RT=.2 // thickness of rafters, boards and tiles at the edge
 const roofFace=(pts,hint=UP)=>S.face(tileMat,pts,hint,tileC)
 const soffit=pts=>{if(!far)put('clad',pts,DOWN,soffC)}
 const gutter=(a,b,n)=>{if(far||d.nogut)return;const L=hypot(b[0]-a[0],b[2]-a[2]);if(L<.3)return;const k=max(1,round(L/3)),yaw=atan2(n[0],n[1]);for(let i=0;i<k;i++)S.part('house_gutter',lerp(a[0],b[0],i/k),a[1]-.03,lerp(a[2],b[2],i/k),yaw,L/k,1,1,gutC)}
 const caps=(a,b)=>{if(far||d.nocap)return;const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],L=hypot(dx,dy,dz);if(L<.35)return
  const n=max(1,round(L/1.5)),X=[dx/n,dy/n,dz/n],q=hypot(dx,dz)||1,Z=[-dz/q,0,dx/q],e=[dx/L,dy/L,dz/L],Y=[Z[1]*e[2]-Z[2]*e[1],Z[2]*e[0]-Z[0]*e[2],Z[0]*e[1]-Z[1]*e[0]]
  if(!/tile/.test(tileMat)){const m=k=>[lerp(a[0],b[0],k),lerp(a[1],b[1],k),lerp(a[2],b[2],k)];for(const s of [-1,1])S.face(tileMat,[m(0),m(1),m(1).map((v,i)=>v+Z[i]*s*.16-(i===1?.05:-.0)),m(0).map((v,i)=>v+Z[i]*s*.16-(i===1?.05:0))].map(v=>[v[0],v[1]+.035,v[2]]),UP,tileC.map(v=>v*.92));return}
  for(let i=0;i<n;i++)S.basis('hs_ridge',X,Y,Z,[a[0]+X[0]*i,a[1]+X[1]*i,a[2]+X[2]*i],capC)}
 // Profile roof: prof [[c,y],...] across, a0..a1 along. axis 'u' = ridge parallel to the street.
 // o: {pos(a,c) -> [x,z], hip:[y0|null,y1|null] half hips, notch:[{a0,a1,y}] on the first slope, ends:[bool,bool]}
 function profile(axis,a0,a1,prof,o={}){
  const X=(a,c,y)=>{const [x,z]=axis==='u'?P(a,c):P(c,a);return [x,y,z]},n=prof.length,[c0,y0]=prof[0],[cn,yn]=prof[n-1]
  const dirA=(()=>{const p=X(a0,(c0+cn)/2,0),q=X(a1,(c0+cn)/2,0),l=hypot(q[0]-p[0],q[2]-p[2])||1;return [(q[0]-p[0])/l,0,(q[2]-p[2])/l]})(),back=dirA.map(v=>-v)
  let ri=0;prof.forEach(([,y],i)=>{if(y>prof[ri][1])ri=i})
  const peak=prof[ri][1],hip=o.hip||[null,null],len=[0,1].map(k=>hip[k]===null?0:(peak-hip[k])/(d.hipk??1.1))
  const aAt=(end,y)=>{const hh=hip[end];const e=end?a1:a0;return hh===null||y<=hh?e:e+(end?-1:1)*(y-hh)/(peak-hh)*len[end]}
  for(let i=0;i<n-1;i++){
   const [ca,ya]=prof[i],[cb,yb]=prof[i+1]
   // corner list along a slope with half hips
   const side=end=>{const q=[[aAt(end,ya),ca,ya]],hh=hip[end];if(hh!==null&&(hh-ya)*(hh-yb)<0){const k=(hh-ya)/(yb-ya);q.push([aAt(end,hh),lerp(ca,cb,k),hh])}q.push([aAt(end,yb),cb,yb]);return q}
   const L=side(0),R=side(1),notch=i===0||i===n-2?(o.notch||[]).filter(k=>(k.side||0)===(i===0?0:1)):[]
   if(!notch.length){const poly=[...L,...R.reverse()];roofFace(poly.map(q=>X(q[0],q[1],q[2])));soffit(poly.map(q=>X(q[0],q[1],q[2]-RT)))}
   else{
    // The slope is cut where a cross gable runs into it. eave side = the lower end of this slope
    const [ce,ye,cr,yr]=i===0?[ca,ya,cb,yb]:[cb,yb,ca,ya],on=y=>lerp(ce,cr,(y-ye)/(yr-ye))
    let s=a0;const strip=(p,q)=>{if(q-p<.01)return;const poly=[[p,ce,ye],[q,ce,ye],[q,cr,yr],[p,cr,yr]];roofFace(poly.map(v=>X(...v)));soffit(poly.map(v=>X(v[0],v[1],v[2]-RT)))}
    for(const k of notch.sort((p,q)=>p.a0-q.a0)){strip(s,k.a0);const m=(k.a0+k.a1)/2,yv=k.y0,yp=min(k.y,yr);roofFace([[k.a0,on(yv),yv],[m,on(yp),yp],[m,cr,yr],[k.a0,cr,yr]].map(v=>X(...v)));roofFace([[m,on(yp),yp],[k.a1,on(yv),yv],[k.a1,cr,yr],[m,cr,yr]].map(v=>X(...v)));s=k.a1}
    strip(s,a1)
   }
  }
  // half hip triangles
  for(const end of [0,1])if(hip[end]!==null){const hh=hip[end],q=[];for(let i=0;i<n-1;i++){const [ca,ya]=prof[i],[cb,yb]=prof[i+1];if((hh-ya)*(hh-yb)<0)q.push([lerp(ca,cb,(hh-ya)/(yb-ya)),hh])}
   if(q.length===2){const e=end?a1:a0,t=[X(e,q[0][0],hh),X(e,q[1][0],hh),X(aAt(end,peak),prof[ri][0],peak)];roofFace(t,[(end?dirA:back)[0],1,(end?dirA:back)[2]]);caps(t[0],t[2]);caps(t[1],t[2]);if(!far){const v=end?dirA:back;put('clad',[t[0],t[1],[t[1][0],hh-RT,t[1][2]],[t[0][0],hh-RT,t[0][2]]],v,edgeC)}}}
  if(!far){
   // barge boards at the ends
   for(const end of [0,1])if(o.ends?.[end]!==false)for(let i=0;i<n-1;i++){let [ca,ya]=prof[i],[cb,yb]=prof[i+1];const hh=hip[end],e=end?a1:a0
    if(hh!==null){if(ya>=hh&&yb>=hh)continue;if(yb>hh){cb=lerp(ca,cb,(hh-ya)/(yb-ya));yb=hh}else if(ya>hh){ca=lerp(cb,ca,(hh-yb)/(ya-yb));ya=hh}}
    put('clad',[X(e,ca,ya+.02),X(e,cb,yb+.02),X(e,cb,yb-RT-.03),X(e,ca,ya-RT-.03)],end?dirA:back,edgeC)}
   // eave boards and gutters
   const eave=(c,y,s,cuts)=>{const g=X(a0,c,0),k=X(a0,c+s,0),l=hypot(k[0]-g[0],k[2]-g[2])||1,N=[(k[0]-g[0])/l,(k[2]-g[2])/l];let p=a0;for(const q of [...cuts,{a0:a1,a1}]){if(q.a0-p>.05){put('clad',[X(p,c,y+.01),X(q.a0,c,y+.01),X(q.a0,c,y-RT),X(p,c,y-RT)],[N[0],0,N[1]],edgeC)
     let A=X(p,c,y),B=X(q.a0,c,y);if((B[0]-A[0])*N[1]-(B[2]-A[2])*N[0]<0)[A,B]=[B,A];if(y<peak-.4)gutter(A,B,N)}p=q.a1}}
   const cut=s=>(o.notch||[]).filter(k=>(k.side||0)===s).sort((p,q)=>p.a0-q.a0)
   eave(c0,y0,-1,cut(0));eave(cn,yn,1,cut(1))
   if(ri>0&&ri<n-1)caps(X(aAt(0,peak),prof[ri][0],peak),X(aAt(1,peak),prof[ri][0],peak))
   for(let i=1;i<n-1;i++)if(i!==ri&&d.roof==='gambrel')caps(X(aAt(0,prof[i][1]),...prof[i]),X(aAt(1,prof[i][1]),...prof[i]))
  }
  return {peak,X,at:(a,c)=>{for(let i=0;i<n-1;i++)if((c-prof[i][0])*(c-prof[i+1][0])<=0)return lerp(prof[i][1],prof[i+1][1],(c-prof[i][0])/((prof[i+1][0]-prof[i][0])||1));return y0}}
 }
 function hipRoof(b,ye,k,oh,ohs=[oh,oh,oh,oh]){ // ohs: front,right,back,left
  const u0=b.u0-ohs[3],u1=b.u1+ohs[1],v0=b.v0-ohs[0],v1=b.v1+ohs[2],W=u1-u0,D=v1-v0,s=min(W,D)/2,y0=ye-k*oh,yr=y0+k*s,X=(u,v,y)=>{const [x,z]=P(u,v);return [x,y,z]}
  const long=W>=D,r0=long?[u0+s,(v0+v1)/2]:[(u0+u1)/2,v0+s],r1=long?[u1-s,(v0+v1)/2]:[(u0+u1)/2,v1-s],C=[[u0,v0],[u1,v0],[u1,v1],[u0,v1]].map(q=>X(...q,y0)),A=X(...r0,yr),B=X(...r1,yr)
  const F=long?[[C[0],C[1],B,A],[C[1],C[2],B],[C[2],C[3],A,B],[C[3],C[0],A]]:[[C[0],C[1],A],[C[1],C[2],B,A],[C[2],C[3],B],[C[3],C[0],A,B]]
  for(const q of F)roofFace(q)
  if(!far){
   const I=[[b.u0,b.v0],[b.u1,b.v0],[b.u1,b.v1],[b.u0,b.v1]].map(q=>X(...q,y0-RT*.8)),N=[0,1,2,3].map(i=>{const a=C[i],c=C[(i+1)%4],l=hypot(c[0]-a[0],c[2]-a[2]);return [-(c[2]-a[2])/l,(c[0]-a[0])/l]})
   for(let i=0;i<4;i++){const j=(i+1)%4,lo=q=>[q[0],y0-RT*.8,q[2]];soffit([lo(C[i]),lo(C[j]),I[j],I[i]]);put('clad',[C[i],C[j],lo(C[j]),lo(C[i])],[N[i][0],0,N[i][1]],edgeC);gutter(C[i],C[j],N[i])}
   caps(A,B);if(long){caps(C[0],A);caps(C[3],A);caps(C[1],B);caps(C[2],B)}else{caps(C[0],A);caps(C[1],A);caps(C[2],B);caps(C[3],B)}
  }
  return {peak:yr,at:(u,v)=>y0+k*min(u-u0,u1-u,v-v0,v1-v)}
 }
 function flatRoof(b,ye,{over=0,para=.45,deck='conc',rails=false,skipSide=''}={}){
  const X=(u,v,y)=>{const [x,z]=P(u,v);return [x,y,z]},ws=walls(b)
  if(over){for(const w of ws)if(!skipSide.includes(w.side))boxOn(w,'paint',trimC,-over,w.L+over,ye,ye+.26,-.02,over,'k');put(deck,[X(b.u0,b.v0,ye+.26),X(b.u1,b.v0,ye+.26),X(b.u1,b.v1,ye+.26),X(b.u0,b.v1,ye+.26)],UP,tint('77756f'));if(!far)for(const w of ws)if(!skipSide.includes(w.side))boxOn(w,'metal_painted',tint('3c3f42'),-over-.02,w.L+over+.02,ye+.26,ye+.3,over-.1,over+.03,'k')
  }else{
   put(deck,[X(b.u0,b.v0,ye+.03),X(b.u1,b.v0,ye+.03),X(b.u1,b.v1,ye+.03),X(b.u0,b.v1,ye+.03)],UP,rails?tint('a9917a'):tint('77756f'))
   if(!far)for(const w of ws)if(!skipSide.includes(w.side)){if(rails){boxOn(w,'paint',slabC,-.12,w.L+.12,ye-.14,ye+.05,0,.12,'k');rail(RAIL,at(w,.07,ye+.05,-.05),at(w,w.L-.07,ye+.05,-.05),railTint)}
    else{const N=[-w.n[0],0,-w.n[1]];put('paint',[at(w,.2,ye,-.2),at(w,w.L-.2,ye,-.2),at(w,w.L-.2,ye+para,-.2),at(w,.2,ye+para,-.2)],N,wallC.map(v=>v*.9));boxOn(w,'metal_painted',tint('8d8f90'),-.05,w.L+.05,ye+para,ye+para+.05,-.25,.05,'')}}
  }
  return {peak:ye+(over?.3:para),at:()=>ye+(over?.26:0)}
 }
 // The four walls of a rectangle.
 const walls=b=>[['f',[b.u0,b.v0],[b.u1,b.v0]],['r',[b.u1,b.v0],[b.u1,b.v1]],['b',[b.u1,b.v1],[b.u0,b.v1]],['l',[b.u0,b.v1],[b.u0,b.v0]]].map(([side,a,c])=>wallOf(P(...a),P(...c),{side,a,c}))
 // How far a roof may reach over a side: nothing where the neighbour's wall touches.
 const room=(w,want)=>{if(!h.blind)return want;for(const f of [.15,.5,.85])for(const r of [.3,.6,1])if(want>r*.6&&h.blind(...at(w,w.L*f,0,want*r+.08).filter((_,k)=>k!==1)))return want*r>.55?.12:.02;return want}
 const touching=w=>{if(!h.blind)return false;let c=0;for(const f of [.2,.5,.8])if(h.blind(...at(w,w.L*f,0,1.05).filter((_,k)=>k!==1)))c++;return c>=2}

 // ---- the bodies ----------------------------------------------------------------------------------
 const bodies=[]
 const whole=main.u1-main.u0,deepD=main.v1-main.v0
 let body={...main,fl:nf,role:'main'},wings=list.slice(1)
 // A lower part taken from the outline: garage, kitchen, porch room.
 const cut=d.split
 if(cut&&list.length===1&&(cut.at==='back'?deepD:whole)-cut.w>5.6&&(!cut.need||h.entry)){
  const s=cut.at,b=body,lowSide=s==='side'?(h.entry?.garage?(h.entry.u<whole/2?'l':'r'):ID%2?'l':'r'):s
  if(lowSide==='l'){wings.push({u0:b.u0,u1:b.u0+cut.w,v0:b.v0+(cut.back||0),v1:cut.len?min(b.v1,b.v0+(cut.back||0)+cut.len):b.v1,low:true});b.u0+=cut.w}
  else if(lowSide==='r'){wings.push({u0:b.u1-cut.w,u1:b.u1,v0:b.v0+(cut.back||0),v1:cut.len?min(b.v1,b.v0+(cut.back||0)+cut.len):b.v1,low:true});b.u1-=cut.w}
  else if(lowSide==='back'){wings.push({u0:b.u0+(b.u1-b.u0)*(cut.in||0),u1:b.u1,v0:b.v1-cut.w,v1:b.v1,low:true});b.v1-=cut.w}
  else if(lowSide==='front'){const m=(b.u0+b.u1)/2,q=(b.u1-b.u0)*(cut.in||.5)/2,c=h.entry?max(b.u0+q,min(b.u1-q,h.entry.u)):m;wings.push({u0:c-q,u1:c+q,v0:b.v0,v1:b.v0+cut.w,low:true,porch:true});b.v0+=cut.w}
 }
 const knee=d.knee||0,yTop=F0+nf*fh+knee
 body.y1=yTop;bodies.push(body)
 wings.forEach((w,i)=>{const small=(w.u1-w.u0)*(w.v1-w.v0)<14;w.role='wing';w.fl=w.low?(cut.fl||1):small&&nf>1&&ID%3?1:d.wing==='low'?max(1,nf-1):nf;w.y1=F0+w.fl*fh-(w.low?(cut.drop??.25):0)+(w.fl===nf&&!w.low?knee:0);w.low||=w.fl<nf;bodies.push(w)})
 const pitch=tan((d.pitch||32)*PI/180)
 let info={pitch:d.pitch,ridge:yTop,eave:yTop,floors:nf,openings:[],door:null,garage:null,bodies,P}
 const covers=(b,w)=>{const out=[];for(const q of bodies){if(q===b)continue
  const line=w.side==='f'?b.v0:w.side==='b'?b.v1:w.side==='r'?b.u1:b.u0,al=w.side==='f'||w.side==='b',[lo,hi,a0,a1]=al?[q.v0,q.v1,q.u0,q.u1]:[q.u0,q.u1,q.v0,q.v1]
  const touch=w.side==='f'||w.side==='l'?abs(hi-line)<.06:abs(lo-line)<.06;if(!touch)continue
  const [s,e]=al?[b.u0,b.u1]:[b.v0,b.v1],x0=max(s,a0),x1=min(e,a1);if(x1-x0<.1)continue
  const [u0,u1]=w.side==='f'?[x0-b.u0,x1-b.u0]:w.side==='b'?[b.u1-x1,b.u1-x0]:w.side==='r'?[x0-b.v0,x1-b.v0]:[b.v1-x1,b.v1-x0]
  out.push({u0,u1,y0:-1e4,y1:q.y1,low:q.y1<b.y1-.5,q})}return out}

 for(const b of bodies){
  const ws=walls(b),isMain=b===body,W=b.u1-b.u0,D=b.v1-b.v0
  let kind=isMain?d.roof:b.low?(b.porch?cut.roof:cut?.roof||(nf>1?'terrace':'shed')):d.wingRoof||(d.roof==='flat'||d.roof==='slab'?d.roof:d.roof==='hip'?'hip':'gable')
  if(!isMain&&!b.low&&kind==='gable'&&d.roof==='shed')kind='shed'
  // Ridge: 'f' the gable looks at the street, 's' it runs along the street.
  let axis=isMain?(d.ridge==='f'?'v':d.ridge==='s'?'u':W>D*1.12?'u':'v'):null
  if(isMain&&list.length===1&&!d.keep){if(axis==='v'&&W>D*1.75)axis='u';if(axis==='u'&&D>W*1.75)axis='v'}
  const con=isMain?null:ws.map(w=>[w,covers(b,w).reduce((s,q)=>s+q.u1-q.u0,0)]).sort((p,q)=>q[1]-p[1])[0][0]
  if(!isMain)axis=con.side==='f'||con.side==='b'?'v':'u'
  b.axis=axis
  const gable=['gable','half','asym','gambrel','cross'].includes(kind),span=axis==='u'?D:W,off=d.asym&&kind==='asym'?d.asym:.5
  const rooms=Object.fromEntries(ws.map(w=>[w.side,w]))
  const ov=(side,want)=>{const w=rooms[side];if(covers(b,w).some(q=>!q.low&&q.u1-q.u0>w.L*.5))return .02;return room(w,want)}
  const oh=d.oh??.55,gv=d.gv??.45,gb=d.gb??.4
  // Cross gables end under the main slope, even on a very long narrow wing.
  // The side facing 238959773 also has to clear the first uncovered windows.
  const joins=!isMain&&!b.low&&kind==='gable'&&['gable','half','cross'].includes(info.kind)&&axis!==info.axis
  const available=joins?max(.15,info.ridge-b.y1-RT-.28):Infinity
  const k=isMain?pitch:min(pitch,b.low?tan(24*PI/180):pitch,available/(span/2),ID===238959771?.069:pitch)
  // The heights along each wall.
  let topOf={},gab={}
  const yE=b.y1
  const ridgeH=(c)=>{ // roof height over the wall plane across the span (c from 0 to span)
   if(kind==='gambrel'){const q=span*.24,k1=tan(62*PI/180),k2=tan(24*PI/180),m=min(c,span-c);return yE+(m<q?m*k1:q*k1+(m-q)*k2)}
   const m=span*off;return yE+(c<=m?c*k:m*k*(span-c)/(span-m))}
  const pk=ridgeH(span*off),hipY=kind==='half'?yE+(pk-yE)*(d.hipAt??.55):null
  const across=(w,u)=>{ // position across the span of a point on a gable wall
   return w.side==='f'?u:w.side==='b'?W-u:w.side==='r'?u:D-u}
  for(const w of ws){
   w.role=w.side;const end=axis==='u'?w.side==='l'||w.side==='r':w.side==='f'||w.side==='b'
   if(kind==='shed'){const hi=d.shed||'b',kk=tan((isMain?d.pitch||12:10)*PI/180),ax=con?con.side:hi,up=(uu,vv)=>ax==='b'?vv-b.v0:ax==='f'?b.v1-vv:ax==='r'?uu-b.u0:b.u1-uu
    const g=u=>{const uu=w.side==='f'?b.u0+u:w.side==='b'?b.u1-u:w.side==='r'?b.u1:b.u0,vv=w.side==='r'?b.v0+u:w.side==='l'?b.v1-u:w.side==='f'?b.v0:b.v1;return yE+kk*up(uu,vv)};w.top=g;b.shed={kk,ax,up}
   }else if(gable&&end){w.top=u=>{const y=ridgeH(max(0,min(span,across(w,u))));return hipY===null?y:min(y,hipY)};w.gable=yE;w.bps=[w.side==='f'||w.side==='r'?span*off:span*(1-off)]
    if(kind==='gambrel')w.bps.push(span*.24,span*.76)
    if(hipY!==null){const c=(hipY-yE)/k;w.bps.push(c,span-c)}
   }else{const y=yE+(kind==='flat'&&!b.low?(d.para??.45):0);w.top=()=>y}
  }
  // ---- roof bodies ----
  const doorSide=null
  let roof=null,notch=[]
  if(gable){
   let cross=null
   if(isMain&&d.zabat&&!list[1]&&axis==='u'){ // cross gable in the street front
    const wz=min(W*.62,d.zabat.w),c=h.entry&&d.zabat.at!=='mid'?max(b.u0+wz/2+.5,min(b.u1-wz/2-.5,b.u0+W*(d.zabat.at??.5))):(b.u0+b.u1)/2,kz=max(k,min(tan(48*PI/180),d.zabat.k??k)),yp=min(pk-.12,yE+kz*wz/2),kk=(yp-yE)/(wz/2)
    cross={u0:c-wz/2,u1:c+wz/2,yp,kk};const w=rooms.f,a=cross.u0-b.u0,e=cross.u1-b.u0,o=w.top;w.top=u=>max(yE,u>a&&u<e?yE+kk*min(u-a,e-u):yE);w.bps=[a,(a+e)/2,e];w.gable=yE;w.peak=(a+e)/2
    notch.push({a0:cross.u0,a1:cross.u1,y0:yE,y:yp,side:0})
   }
   const [s0,s1]=axis==='u'?['f','b']:['l','r'],[e0,e1]=axis==='u'?['l','r']:['f','b'],o0=ov(s0,oh),o1=ov(s1,oh),lo=axis==='u'?b.v0:b.u0
   let a0=axis==='u'?b.u0:b.v0,a1=axis==='u'?b.u1:b.v1
   const inside=con&&(con.side===e0?0:1)
   const depth=axis==='u'?body.u1-body.u0:body.v1-body.v0
   const reach=joins?min(depth/2,span/2+oh,ID===238959771?1.36:Infinity):span/2+oh
   const g0=!isMain&&inside===0?-reach:ov(e0,axis==='v'?gv:d.gs??gv),g1=!isMain&&inside===1?-reach:ov(e1,axis==='v'?gb:d.gs??gv)
   // A wing runs with its roof into the roof of the main body.
   const A0=!isMain&&inside===0?a0-(b.low?.05:min(reach,axis==='u'?b.u0-body.u0-.4:b.v0-body.v0-.4)):a0-g0,A1=!isMain&&inside===1?a1+(b.low?.05:min(reach,axis==='u'?body.u1-b.u1-.4:body.v1-b.v1-.4)):a1+g1
   let prof
   if(kind==='gambrel'){const q=span*.24,k1=tan(62*PI/180);prof=[[lo-o0*.5,yE-o0*.5*.5],[lo,yE],[lo+q,yE+q*k1],[lo+span/2,pk],[lo+span-q,yE+q*k1],[lo+span,yE],[lo+span+o1*.5,yE-o1*.5*.5]]}
   else{const kb=(pk-yE)/(span*(1-off));prof=[[lo-o0,yE-o0*k],[lo+span*off,pk],[lo+span+o1,yE-o1*kb]]}
   prof=prof.map(([c,y])=>[c,y+RT]) // the rafters lie on the walls
   roof=profile(axis,A0,A1,prof,{hip:hipY===null?undefined:[hipY+RT,hipY+RT],notch:notch.map(n=>({...n,y0:n.y0+RT,y:n.y+RT})),ends:[!(con&&inside===0),!(con&&inside===1)]})
   b.roofAt=(u,v)=>axis==='u'?roof.at(u,v):roof.at(v,u)
   if(cross){const z=.38,r2=profile('v',b.v0-ov('f',gv),b.v0+(cross.yp-yE)/k+.3,[[cross.u0-z,yE-z*cross.kk+RT],[(cross.u0+cross.u1)/2,cross.yp+RT],[cross.u1+z,yE-z*cross.kk+RT]],{ends:[true,false]})}
   // Purlins under a deep overhang.
   if(!far&&isMain&&(axis==='v'?g0:0)>.8){const w=rooms.f;for(const c of hipY===null?[.1,span*off,span-.1]:[.1,(hipY-yE)/k*.9,span-(hipY-yE)/k*.9,span-.1]){const y=ridgeH(c)-.02;boxOn(w,'clad',edgeC,c-.07,c+.07,y-.2,y+.02,0,g0-.06,'k')}}
   b.over={f:axis==='v'?g0:o0,r:axis==='u'?g1:o1,b:axis==='v'?g1:o1,l:axis==='u'?g0:o0};b.eaves=axis==='u'?['f','b']:['l','r'];b.eaveY=yE+RT-oh*k
  }else if(kind==='hip'){const o=['f','r','b','l'].map(s=>ov(s,oh));roof=hipRoof(b,yE+.06,k,min(...o.filter(v=>v>.2),oh),o);b.roofAt=roof.at;b.over={f:o[0],r:o[1],b:o[2],l:o[3]};b.eaves=['f','r','b','l'];b.eaveY=yE-oh*k}
  else if(kind==='shed'){const {kk,ax}=b.shed,o=isMain?oh:.25,A=ax==='b'||ax==='f'?'u':'v',[c0,c1]=A==='u'?[b.v0,b.v1]:[b.u0,b.u1],up=ax==='b'||ax==='r',s0=A==='u'?'f':'l',s1=A==='u'?'b':'r',lo=ov(s0,o),hi=ov(s1,o),L=c1-c0,ex=con?-.02:0
   const prof=up?[[c0-lo,yE-lo*kk+RT],[con?c1:c1+hi,yE+(L+(con?0:hi))*kk+RT]]:[[con?c0:c0-lo,yE+(L+(con?0:lo))*kk+RT],[c1+hi,yE-hi*kk+RT]]
   const [E0,E1]=A==='u'?['l','r']:['f','b'];roof=profile(A,(A==='u'?b.u0:b.v0)-ov(E0,isMain?gv:.2),(A==='u'?b.u1:b.v1)+ov(E1,isMain?gv:.2),prof);b.roofAt=(u,v)=>A==='u'?roof.at(u,v):roof.at(v,u);b.over={f:o,r:o,b:o,l:o};b.eaves=[up?s0:s1];b.eaveY=yE-o*kk
  }else{const cs=con&&covers(b,con).length?con.side:'';roof=flatRoof(b,yE,{over:kind==='slab'?(d.oh??.5):0,rails:kind==='terrace',para:d.para??.45,skipSide:cs+(isMain?'':'')});b.roofAt=()=>roof.at();b.over={f:0,r:0,b:0,l:0};b.eaves=[];b.eaveY=yE}
  if(isMain){info.ridge=roof.peak;info.eave=b.eaveY;info.axis=axis;info.kind=kind}

  // ---- walls and what is in them ----
  for(const w of ws){
   const cov=covers(b,w),blind=touching(w),holes=[],front=w.side==='f'&&(isMain||b.v0<=body.v0+.05)
   const free=(u0,u1,y0,y1)=>!cov.some(c=>c.u0<u1+.12&&c.u1>u0-.12&&c.y1>y0-.25)&&u0>.32&&u1<w.L-.32&&!holes.some(o=>o.u0<u1+.3&&o.u1>u0-.3&&o.y0<y1+.12&&o.y1>y0-.12)
   const under=(u0,u1,y1)=>min(w.top(u0),w.top(u1),w.top((u0+u1)/2))-.24>=y1
   const add=(u,ww,y0,hh,o)=>{const q={u0:u-ww/2,u1:u+ww/2,y0,y1:y0+hh,...o};if(!free(q.u0,q.u1,q.y0,q.y1)||!under(q.u0,q.u1,q.y1))return null;holes.push(q);return q}
   const win=(u,ww,hh,sill,lv,o={})=>{const name=fitWin(ww,hh),[a,c]=WIN[name];return add(u,a,sill,c,{kind:'win',name:'house_win_'+name,lv,...o})}
   const bdoor=(u,wide,y,lv)=>{const q=add(u,wide?1.4:.9,y,2.2,{kind:'bdoor',name:wide?'house_bdoor_140':'house_bdoor_090',lv});return q}
   if(front)streetFront(w,b,holes,add,win,bdoor,cov)
   else if(!blind)sideWall(w,b,holes,add,win,bdoor,cov)
   shell(w,holes,cov)
   if(!far){corners(w,b,cov);if(w.side!=='f'&&!blind)fittings(w,b,holes,cov)}
   for(const o of holes){const [x,y,z]=at(w,(o.u0+o.u1)/2,o.y0);info.openings.push({kind:o.kind,x,y,z,n:w.n,w:o.u1-o.u0,h:o.y1-o.y0,side:w.side})}
  }
  // ---- on the roof ----
  if(!far&&isMain)onRoof(b,roof)
  if(!far)pipes(b,ws)
 }
 return info

 // ---- street front --------------------------------------------------------------------------------
 function streetFront(w,b,holes,add,win,bdoor,cov){
  const L=w.L,isMain=b===body,off=b.u0,eu=h.entry?h.entry.u-off:null,has=eu!==null&&eu>-.6&&eu<L+.6
  const flo=b.fl,attic=isMain&&w.gable!==undefined&&(d.att||knee>.5)
  const bays=max(1,round((L-.9)/(d.bay||2.75))),bw=(L-.9)/bays,X=b=>.45+bw*(b+.5)
  let door=null,gar=null
  const y0=F0
  // garage first, then the entrance, both at ground level of the street side
  const drive=has&&h.entry.garage||d.gar
  if(d.gar===2&&L>6.6)for(const u of [L*.28,L*.72])gar=add(u,2.5,max(base+.06,F0-.9),2.1,{kind:'garage',name:'house_door_garage_a'})
  else if(drive&&L>3.2){const gw=L>4.4?2.5:2.2,u=max(gw/2+.36,min(L-gw/2-.36,has?eu:L/2));gar=add(u,gw,max(base+.06,F0-.9),2.1,{kind:'garage',name:ID%2?'house_door_garage_a':'house_door_garage_b'})}
  const wantDoor=d.gar&&L<6.6?false:isMain?!info.door:has&&!info.door&&!h.entry.garage||b.porch
  if(wantDoor&&(has||isMain||b.porch)){
   let u=has&&!gar?max(.95,min(L-.95,eu)):gar?((gar.u0+gar.u1)/2<L/2?min(L-.95,max(gar.u1+1.1,X(bays-1))):max(.95,min(gar.u0-1.1,X(0)))):X(d.ent==='mid'?floor(bays/2):ID%2?0:bays-1)
   if(!has&&h.entry&&!isMain)u=null
   if(u!==null){door=add(u,1,y0,2.1,{kind:'door',name:'house_door_entry_'+(d.leaf||'abc'[ID%3])})
    if(!door&&gar)for(const q of [gar.u1+.95,gar.u0-.95])if(!door)door=add(q,1,y0,2.1,{kind:'door',name:'house_door_entry_a'})}
  }
  if(door){info.door={u:(door.u0+door.u1)/2,w};}
  if(gar)info.garage={u:(gar.u0+gar.u1)/2,w}
  // shop windows between door and corners
  if(d.shop&&isMain){let s=.45;for(const o of [...holes].sort((p,q)=>p.u0-q.u0).concat({u0:L-.1})){const e=o.u0-.35;if(e-s>1.1)holes.push({u0:s,u1:e,y0:F0+.12,y1:F0+2.45,kind:'shop',deep:.16});s=(o.u1??L)+.35}
   if(!far){const y=F0+2.62;if(d.shop==='awn')S.part('hs_awning',...at(w,.4,y,.02),atan2(w.n[0],w.n[1]),L-.8,1,1.25,pick([0x8d2f2c,0x2f5d43,0x2f4a70,0xc9a13a]));boxOn(w,'metal_painted',tint(pick(['2f3336','8d2f2c','2f4a70','ece9e1'])),.45,L-.45,y,y+.5,0,.09,'k')}}
  // balconies: which bays, which floors
  const slabs=[]
  for(const q of d.bal||[]){
   if(q.at&&q.at!=='f'||!isMain)continue
   const lv=q.f==='a'?flo:q.f,y=F0+lv*fh;if(lv>flo||lv===flo&&!attic&&d.roof!=='x')continue
   if(lv>=1&&L>3.6){let [a,e]=q.u||[0,1];if(ID%2&&!(a===0&&e===1))[a,e]=[1-e,1-a];let u0=a<=.01?(q.in??.0):L*a,u1=e>=.99?L-(q.in??.0):L*e
    if(lv===flo){const hw=(w.top(L/2)-F0-lv*fh);if(hw<2.5)continue;while(u1-u0>1.6&&w.top(u0+.06)<y+1.2)u0+=.1;while(u1-u0>1.6&&w.top(u1-.06)<y+1.2)u1-=.1}
    slabs.push({lv,u0,u1,y,...q})}
  }
  // recessed loggia: a deep hole with a wall of its own behind it
  const lg=d.log
  if(lg&&isMain&&lg.f<=flo-1&&L>5){let [a,e]=lg.u;if(ID%2)[a,e]=[1-e,1-a];const u0=max(.35,L*a),u1=min(L-.35,L*e),ly=F0+lg.f*fh,q={u0,u1,y0:ly,y1:ly+2.5,kind:'open',deep:lg.d||1.4}
   if(!(door&&lg.f===0)&&!holes.some(o=>o.u0<u1&&o.u1>u0&&o.y1>q.y0-.1&&o.y0<q.y1)){holes.push(q);if(!far){const i=wallOf([at(w,u0,0,-q.deep)[0],at(w,u0,0,-q.deep)[2]],[at(w,u1,0,-q.deep)[0],at(w,u1,0,-q.deep)[2]],{yb:ly,top:()=>ly+2.5,role:'f'});const hs=[{u0:i.L/2-.7,u1:i.L/2+.7,y0:ly+.02,y1:ly+2.22,kind:'bdoor',name:'house_bdoor_140',lv:lg.f}];if(i.L>4.4)hs.push({u0:.35,u1:1.25,y0:ly+.95,y1:ly+2.35,kind:'win',name:'house_win_090x140',lv:lg.f});shell({...i,top:()=>ly+2.5},hs);rail(RAIL,at(w,u0,ly,-.08),at(w,u1,ly,-.08),railTint)}}}
  // windows and balcony doors, floor by floor on the same axes
  for(let lv=0;lv<flo;lv++){
   const y=F0+lv*fh,sl=slabs.find(q=>q.lv===lv);let put_=0
   for(let i=0;i<bays;i++){const u=X(i)
    if(sl&&u>sl.u0+.2&&u<sl.u1-.2){const mid=round((sl.u0+sl.u1)/2/bw-.6),dr=i===max(0,min(bays-1,mid))||bays===1;if(dr&&!sl.done){if(bdoor(u,bw>1.9&&!sl.slim,y+.02,lv)){sl.done=true;put_++;continue}}}
    const [ww,hh]=lv===0?(d.w0||[1.5,1.4]):(d.w1||[1.2,1.4]);if(win(u,min(ww,bw-.55),hh,y+(d.sill??.92),lv))put_++
   }
   if(sl&&!sl.done){const u=(sl.u0+sl.u1)/2;for(const q of [u,u-.8,u+.8,u-1.6,u+1.6])if(!sl.done&&bdoor(q,false,y+.02,lv))sl.done=true}
  }
  // attic: windows under the gable
  if(isMain&&w.gable!==undefined&&w.top(L/2)-w.gable>1.4||attic){
   const y=F0+flo*fh,sl=slabs.find(q=>q.lv===flo),m=w.peak??(d.roof==='asym'?w.bps[0]:L/2)
   if(sl&&bdoor(m,w.top(m-.75)-.3>y+2.25,y+.02,flo)){sl.done=true;for(const s of [-1,1])win(m+s*1.75,.9,1.2,y+.95,flo)||win(m+s*1.6,.6,.9,y+1,flo,{small:true})}
   else{const n=d.gw??(L>7.5?2:1),sill=y+(knee>.3?.75:.55)
    if(n===1)win(m,1.2,1.4,sill,flo)||win(m,.9,1.2,sill,flo)||win(m,.6,.9,sill,flo,{small:true})||win(m,.6,.6,w.gable+.35,flo,{small:true})
    else for(const s of [-1,1])win(m+s*1.05,1.2,1.4,sill,flo)||win(m+s*.85,.9,1.2,sill,flo)||win(m+s*.75,.6,.9,sill,flo,{small:true})}
  }
  // cellar windows in a high plinth
  if(raise>.85)for(let i=0;i<bays;i++)if(!holes.some(o=>o.y0<F0&&o.u0<X(i)+.7&&o.u1>X(i)-.7))holes.push({u0:X(i)-.3,u1:X(i)+.3,y0:F0-.72,y1:F0-.12,kind:'win',name:'house_win_060x060',lv:0,small:true})
  // slabs themselves
  for(const q of slabs)if(q.done||far)balcony(w,q.u0,q.u1,q.y,(b.over?.f||0)>1?b.over.f-.1:q.d||1.2,{posts:q.lv===1&&q.posts})
  if(door)entrance(w,door,slabs,holes)
  if(gar&&!far)boxOn(w,'conc',conC,gar.u0-.15,gar.u1+.15,yBot,gar.y0-.01,0,.6,'kb')
  if(!far&&!d.aux){const nr=door||holes[0];if(nr)number(w,min(L-.3,nr.u1+.35),F0+1.75)}
 }
 function entrance(w,o,slabs,holes){
  const u=(o.u0+o.u1)/2,yaw=atan2(w.n[0],w.n[1]),over=slabs.some(q=>q.lv===1&&q.u0<o.u0&&q.u1>o.u1),porch=over?'none':d.porch||pick(['flat','gable','none','flat','posts'])
  const wd=porch==='posts'||porch==='room'?2.3:1.6,g=h.ground(...at(w,u,0,1.6).filter((_,k)=>k!==1)),tall=F0-g>.95,dir=tall&&d.stair!=='out'?(u<w.L/2?1:-1):0
  const depth=steps(w,u,wd,F0-.02,{dep:porch==='posts'?1.5:1.2,dir});info.door.reach=depth
  if(far)return
  if(porch==='flat')S.part('house_canopy_flat',...at(w,u,o.y0+2.45),yaw)
  else if(porch==='gable'||porch==='posts'){
   const on=porch==='posts',y=o.y0+(on?2.42:2.38),dp=on?1.62:1.05,k=.46,q=on?wd/2+.22:1,X=(a,b_,y_)=>at(w,a,y_,b_),flat=d.roof==='flat'||d.roof==='slab'
   for(const s of [-1,1])if(on)boxOn(w,'paint',trimC,u+s*(wd/2-.12)-.1,u+s*(wd/2-.12)+.1,F0-.02,y,1.22,1.42,'tb')
    else{const c=u+s*(q-.12);boxOn(w,'clad',edgeC,c-.05,c+.05,y-.75,y,0,.1,'k');boxOn(w,'clad',edgeC,c-.05,c+.05,y-.1,y,.1,dp-.12,'k');put('clad',[X(c+.04,.1,y-.7),X(c+.04,dp-.25,y-.1),X(c+.04,dp-.4,y-.1),X(c+.04,.1,y-.55)],[w.t[0],0,w.t[1]],edgeC);put('clad',[X(c-.04,.1,y-.7),X(c-.04,dp-.25,y-.1),X(c-.04,dp-.4,y-.1),X(c-.04,.1,y-.55)],[-w.t[0],0,-w.t[1]],edgeC)}
   if(flat)boxOn(w,'paint',trimC,u-q,u+q,y,y+.2,0,dp,'k')
   else{if(on)boxOn(w,'clad',edgeC,u-wd/2,u+wd/2,y,y+.14,1.24,1.4,'');const e=dp+.13,yy=y+.16
    for(const s of [-1,1]){roofFace([X(u,0,yy+q*k),X(u,e,yy+q*k),X(u+s*q,e,yy),X(u+s*q,0,yy)],[w.t[0]*s,2,w.t[1]*s]);soffit([X(u,0,yy-.08+q*k),X(u,e,yy-.08+q*k),X(u+s*q,e,yy-.08),X(u+s*q,0,yy-.08)]);put('clad',[X(u,e,yy+.02+q*k),X(u+s*q,e,yy+.02),X(u+s*q,e,yy-.12),X(u,e,yy-.12+q*k)],[w.n[0],0,w.n[1]],edgeC);put('clad',[X(u+s*q,0,yy+.01),X(u+s*q,e,yy+.01),X(u+s*q,e,yy-.1),X(u+s*q,0,yy-.1)],[w.t[0]*s,0,w.t[1]*s],edgeC)}
    caps(X(u,0,yy+q*k),X(u,e,yy+q*k));put(on?'paint':'clad',[X(u-q+.2,e-.2,yy-.06),X(u+q-.2,e-.2,yy-.06),X(u,e-.2,yy-.1+q*k)],[w.n[0],0,w.n[1]],on?trimC:edgeC)}}
  S.part('house_lamp',...at(w,o.u1+.3,o.y0+1.95),yaw);if(ID%5&&!d.aux&&!d.shop){const m=o.u0-.62;if(m>.3&&!holes.some(q=>q!==o&&q.u0<m+.25&&q.u1>m-.25&&q.y0<o.y0+1))S.part('house_meterbox',...at(w,m,o.y0+.35),yaw)}
 }
 // Number plate: digits as strokes, blue enamel. The numbers are estimates, the map has none here.
 function number(w,u,y){
  const N=[w.n[0],0,w.n[1]],n=String(h.number??1+ID%89),W=.11*n.length+.08,q=(a,b,c,e,o,col)=>put('paint',[at(w,a,c,o),at(w,b,c,o),at(w,b,e,o),at(w,a,e,o)],N,col)
  q(u-W/2,u+W/2,y-.11,y+.11,.014,tint('24476f'))
  const SEG={0:'abcdef',1:'bc',2:'abged',3:'abgcd',4:'fgbc',5:'afgcd',6:'afgedc',7:'abc',8:'abcdefg',9:'abcdfg'},s=.065,t=.014,H=.13
  ;[...n].forEach((c,i)=>{const x=u-W/2+.055+i*.11,L=x,R=x+s,m=y,lo=y-H/2,hi=y+H/2,B={a:[L,R,hi-t,hi],b:[R-t,R,m,hi],c:[R-t,R,lo,m],d:[L,R,lo,lo+t],e:[L,L+t,lo,m],f:[L,L+t,m,hi],g:[L,R,m-t/2,m+t/2]};for(const k of SEG[c])q(...B[k],.017,[1,1,1])})
 }
 // ---- other walls ---------------------------------------------------------------------------------
 function sideWall(w,b,holes,add,win,bdoor,cov){
  const L=w.L,flo=b.fl,back=w.side==='b',n=max(1,round((L-1)/(back?3:3.6))),bw=(L-1)/n
  if(L<1.6)return
  // garage at the side when the drive ends there
  for(const q of d.bal||[])if((q.at==='s'&&(w.side==='r')===!!(ID%2)&&w.side!=='b'||q.at==='b'&&back)&&b===body&&q.f<flo&&L>5){const y=F0+q.f*fh,[a,e]=q.u||[.2,.8],u0=L*a,u1=L*e;if(far||bdoor((u0+u1)/2,true,y+.02,q.f)||bdoor((u0+u1)/2,false,y+.02,q.f))balcony(w,u0,u1,y,q.d||1.2,{posts:q.posts})}
  // outside stair to the upper floor
  if(d.stairs&&b===body&&flo>1&&!back&&(w.side==='l')===!!(ID%2)&&L>7.4){const y=F0+fh,u=6.3;if(add(u,1,y,2.1,{kind:'door',name:'house_door_entry_c'})&&!far){const yaw=atan2(w.n[0],w.n[1]),g=h.ground(...at(w,.6,0,.6).filter((_,k)=>k!==1));S.part('house_stairs_ext_r',...at(w,.65,g),yaw,1,(y-g)/3.2,1);S.part('house_canopy_flat',...at(w,u,y+2.45),yaw)}}
  if(back&&b===body&&rng()<.55){const u=L*(rng()<.5?.3:.7);if(add(u,1,F0,2.1,{kind:'door',name:'house_door_entry_c'}))steps(w,u,1.5,F0-.02)}
  for(let lv=0;lv<flo;lv++)for(let i=0;i<n;i++){
   const u=.5+bw*(i+.5);if(rng()<(back?.12:.24))continue
   const bath=!back&&lv>0&&i===n-1&&n>1;bath?win(u,.6,.9,F0+lv*fh+1.25,lv,{small:true}):win(u,min(bw-.5,back?1.2:pick([.9,1.2,.9])),1.4,F0+lv*fh+(d.sill??.92),lv)}
  if(b===body&&w.gable!==undefined&&w.top(L/2)-w.gable>1.5){const y=F0+flo*fh+(knee>.3?.75:.55),m=L/2;(d.gw2??(L>8?2:1))===2?[-1,1].forEach(s=>win(m+s*.95,.9,1.2,y,flo)||win(m+s*.75,.6,.9,y,flo,{small:true})):win(m,.9,1.2,y,flo)||win(m,.6,.6,w.gable+.4,flo,{small:true})}
 }
 // Corner stones, tie beams of a raw house, string course.
 function corners(w,b,cov){
  const N=[w.n[0],0,w.n[1]],strip=(u0,u1,y0,y1,o,m,c)=>{if(!cov.some(q=>q.u0<u1&&q.u1>u0&&q.y1>y0+.1))put(m,[at(w,u0,y0,o),at(w,u1,y0,o),at(w,u1,y1,o),at(w,u0,y1,o)],N,c)}
  const lo=raw===1?1:0
  if((raw===1||raw===2)&&b.fl>lo){for(let lv=lo;lv<b.fl;lv++){const y=F0+lv*fh;for(const u of [0,w.L-.26])strip(u,u+.26,y+.14,y+fh-.12,.008,'conc',NAT.conc);if(w.L>7)strip(w.L/2-.13,w.L/2+.13,y+2.45,y+fh-.12,.008,'conc',NAT.conc);strip(0,w.L,y-.12,y+.14,.012,'conc',NAT.conc)}strip(0,w.L,b.y1-.24-knee,b.y1-knee,.012,'conc',NAT.conc)}
  if(d.quoin&&w.L>3)for(let y=F0+.1,i=0;y<b.y1-.5;y+=.42,i++){const s=i%2?.42:.3;strip(0,s,y,y+.38,.02,'paint',trimC);strip(w.L-s,w.L,y,y+.38,.02,'paint',trimC)}
  if(d.course&&b.fl>1)strip(0,w.L,F0+fh-.1,F0+fh+.08,.022,'paint',trimC)
 }
 function fittings(w,b,holes,cov){
  if(b!==body||w.L<4)return
  const yaw=atan2(w.n[0],w.n[1]),free=(u,y,r)=>!holes.some(o=>o.u0<u+r&&o.u1>u-r&&o.y0<y+.7&&o.y1>y-.2)&&!cov.some(c=>c.u0<u+r&&c.u1>u-r&&c.y1>y)
  if(rng()<(d.new?.55:.3))for(let t=0;t<4;t++){const u=w.L*(.15+rng()*.7),y=F0+(b.fl>1&&rng()<.5?fh:0)+1.9;if(free(u,y,.6)){S.part('house_ac_unit',...at(w,u,y),yaw);break}}
  if(rng()<(old>.3?.4:.25))for(let t=0;t<4;t++){const u=w.L*(.1+rng()*.8),y=F0+b.fl*fh-1.0;if(free(u,y,.5)){S.part('house_dish',...at(w,u,y),yaw);break}}
 }
 // ---- roof things ---------------------------------------------------------------------------------
 function onRoof(b,roof){
  const W=b.u1-b.u0,D=b.v1-b.v0,axis=b.axis,X=(u,v,y)=>{const [x,z]=P(u,v);return [x,y,z]},pitched=['gable','half','asym','gambrel','cross','hip','shed'].includes(info.kind),yaw=atan2(f0.t[0],f0.t[1])
  const ch=d.ch??1,spots=[[.3,.42],[.72,.6],[.5,.5]]
  for(let i=0;i<ch;i++){const [s,q]=spots[(i+ID%2)%3],u=b.u0+W*(axis==='u'?s:q),v=b.v0+D*(axis==='u'?q:s),y=b.roofAt(u,v);S.part('house_chimney_'+(d.chk||pick(['a','b','c','a'])),...X(u,v,y-.08),yaw,.95,pitched?max(.75,min(1.75,(info.ridge+.7-y)/1.79)):.75,.95)}
  if(d.sky&&info.kind!=='flat'&&info.kind!=='slab'&&info.kind!=='hip')for(let i=0;i<d.sky;i++){const s=(i+.7)/(d.sky+.4),q=.3;slopePart('hs_skylight',b,axis==='u'?b.u0+W*s:b.u0+W*(1-q),axis==='u'?b.v0+D*q:b.v0+D*s,.02)}
  if(d.solar&&pitched)for(let i=0;i<d.solar;i++)for(let j=0;j<2;j++){const s=.5+(i-(d.solar-1)/2)*1.16/(axis==='u'?W:D),q=.62+.18*j;slopePart('hs_solar',b,axis==='u'?b.u0+W*s:b.u0+W*q,axis==='u'?b.v0+D*q:b.v0+D*s,.03)}
  for(const q of d.dor||[])dormer(b,q)
  if(d.ant??rng()<.4)S.part('hs_antenna',...X(b.u0+W*.44,b.v0+D*.47,info.ridge-.25),rng()*6.28)
  if(d.snow&&pitched&&axis==='u')for(let u=b.u0+.8;u<b.u1-.6;u+=1.25)for(const e of [.75]){const v=b.v0+e;slopePart('hs_snow',b,u,v,.02)}
  if(d.rebar&&info.kind==='slab'||d.rebar&&info.kind==='flat')for(const [u,v] of [[b.u0+.25,b.v0+.25],[b.u1-.25,b.v0+.25],[b.u1-.25,b.v1-.25],[b.u0+.25,b.v1-.25],[(b.u0+b.u1)/2,b.v0+.25],[(b.u0+b.u1)/2,b.v1-.25]])S.part('hs_rebar',...X(u,v,info.ridge-.1),0)
 }
 // A thing that lies on the slope: its z points down the slope, its y out of the roof.
 function slopePart(name,b,u,v,lift){
  const e=.05,X=(a,c)=>{const [x,z]=P(a,c);return [x,b.roofAt(a,c),z]},p=X(u,v),q=X(u+e,v),r=X(u,v+e),a=[q[0]-p[0],q[1]-p[1],q[2]-p[2]],c=[r[0]-p[0],r[1]-p[1],r[2]-p[2]]
  let N=[a[2]*c[1]-a[1]*c[2],a[0]*c[2]-a[2]*c[0],a[1]*c[0]-a[0]*c[1]].map(k=>-k),l=hypot(...N)||1;N=N.map(k=>k/l);if(N[1]<0)N=N.map(k=>-k)
  if(N[1]>.996)return
  const s=hypot(N[0],N[2]),Xa=[N[2]/s,0,-N[0]/s],Z=[Xa[1]*N[2]-Xa[2]*N[1],Xa[2]*N[0]-Xa[0]*N[2],Xa[0]*N[1]-Xa[1]*N[0]]
  S.basis(name,Xa,N,Z,[p[0]+N[0]*lift,p[1]+N[1]*lift,p[2]+N[2]*lift])
 }
 function dormer(b,q){
  if(!['gable','cross','half'].includes(info.kind))return
  const axis=b.axis,span=axis==='u'?b.v1-b.v0:b.u1-b.u0,len=axis==='u'?b.u1-b.u0:b.v1-b.v0,k=pitch;if(span*k/2<2.3)return
  const wd=q.w||1.7,hd=1.35,sides=q.both?[0,1]:[axis==='u'?0:ID%2]
  for(const s of sides)for(const c of q.u||[.5]){
   const a=(axis==='u'?b.u0:b.v0)+len*c,inn=.55,lo=axis==='u'?(s?b.v1:b.v0):(s?b.u1:b.u0),dirn=s?-1:1,G=(al,cr,y)=>{const [x,z]=axis==='u'?P(al,lo+dirn*cr):P(lo+dirn*cr,al);return [x,y,z]}
   const y0=b.y1+RT+k*inn,y1=y0+hd,rise=q.k==='shed'?.0:wd/2*.62,back=inn+(hd+rise)/k+.1
   let A=G(a-wd/2,inn,0),B=G(a+wd/2,inn,0);const o=G(a,inn-1,0),m=G(a,inn,0),w=wallOf([A[0],A[2]],[B[0],B[2]]),nn=[o[0]-m[0],o[2]-m[2]];let ww=w;if(w.n[0]*nn[0]+w.n[1]*nn[1]<0)ww=wallOf([B[0],B[2]],[A[0],A[2]])
   const top=u=>q.k==='shed'?y1:y1+rise*(1-abs(u-wd/2)/(wd/2)),wall={...ww,yb:y0-.25,top,bps:[wd/2],role:'f'},hs=far?[]:[{u0:wd/2-.45,u1:wd/2+.45,y0:y0+.12,y1:y0+1.02+.3,kind:'win',name:'house_win_090x120',lv:9,small:true}]
   shell(wall,hs)
   const N=[ww.t[0],0,ww.t[1]],col=finishAt(y0+1,'f')
   for(const e of [0,1]){const al=a+(e?wd/2:-wd/2),pt=[G(al,inn,y0-.2),G(al,inn,y1),G(al,inn+hd/k,y1)],mid=G(a,inn,0),dq=[pt[0][0]-mid[0],0,pt[0][2]-mid[2]];put(col[0],pt,dq,col[1])}
   if(q.k==='shed'){const f=G(a,inn-.3,0);const pts=[G(a-wd/2-.2,inn-.3,y1+.02),G(a+wd/2+.2,inn-.3,y1+.02),G(a+wd/2+.2,back+1.2,y1+.02+(back+1.5-inn)*.14),G(a-wd/2-.2,back+1.2,y1+.02+(back+1.5-inn)*.14)];roofFace(pts);if(!far){const dn=[nn[0],0,nn[1]];put('clad',[pts[0],pts[1],[pts[1][0],pts[1][1]-.16,pts[1][2]],[pts[0][0],pts[0][1]-.16,pts[0][2]]],dn,edgeC)}}
   else for(const e of [-1,1]){const x=wd/2+.22,yy=y1+rise+.06,lowY=yy-x*rise/(wd/2),pts=[G(a,inn-.32,yy),G(a,back,yy),G(a+e*x,back,lowY),G(a+e*x,inn-.32,lowY)];roofFace(pts);if(!far){soffit(pts.map(v=>[v[0],v[1]-.1,v[2]]));put('clad',[pts[0],pts[3],[pts[3][0],lowY-.14,pts[3][2]],[pts[0][0],yy-.14,pts[0][2]]],[nn[0],0,nn[1]],edgeC)}}
  }
 }
 function pipes(b,ws){
  if(!b.eaves?.length||d.nogut||b.low&&!b.shed)return
  const sides=b.eaves.length===4?['f','b']:b.eaves
  for(const s of sides){const w=ws.find(q=>q.side===s),o=b.over[s];if(!w||o<.2)continue
   for(const u of w.L>8.5?[.3,w.L-.3]:[ID%2?.3:w.L-.3]){const [x,,z]=at(w,u,0),g=h.ground(x,z),y=b.eaveY-.08;if(y-g>1.5)S.part('house_downpipe',x,g,z,atan2(w.n[0],w.n[1]),1,(y-g)/3.21,max(.5,o/.42),gutC)}}
 }
}
