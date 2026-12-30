// The body of Monte, built from the walk film (seconds 312 to 343, frames solved
// against the street, see monte.md) and the drone views of the back.
// Heights are metres above the pavement at the corner. Three frames are used:
//  W  the Alije wing, x from its north end, z to the street
//  E  the Oslobođenja wing, x from the corner to the bank, z to the street
//  sweep()/chord() along the street line of the plan, s from the north end
import {districtKit} from './district-kit.js'
import {makeSigns} from './monte-signs.js'
import {bag,canopy,tube,geometry,weave} from './cloth.js'
const {max,min,hypot,round,ceil,abs,cos,sin,PI}=Math
export const tones={
 mauve:0x9b8fa5,stripe:0x3f3b46,coral:0xa85651,column:0xb05c58,white:0xe9e6df,raw:0xa39c8e,cream:0xcbbfa6,yellow:0xe8dfae,
 awning:0xcfc9bf,black:0x232222,alu:0xc9cbc8,pvc:0xe6e5df,soffit:0xb5aa9b,gravel:0x8f8a80,sheet:0x878e8c,felt:0x6d6c69,floor:0x99948a
}
export function buildMonte(city,plan,root){
 const {T}=city,C=tones,{front,edges,deck,shop,cafe,casino,sill,wing,A,B,stair,tower,back}=plan
 // The kit was made for a level frame of its own, so it gets no terrain here.
 const kit=districtKit({...city,ground:null},'Monte')
 const W=kit.frame(edges[7].pt),world=kit.frame((x,y,z)=>[x,y,z])
 const corner=front.end,E0=front.at(corner),E1=front.at(front.L),eL=front.L-corner
 const line=(a,b)=>{const L=hypot(b[0]-a[0],b[1]-a[1]),tx=(b[0]-a[0])/L,tz=(b[1]-a[1])/L;return Object.assign(kit.frame((x,y,z)=>[a[0]+tx*x-tz*z,y,a[1]+tz*x+tx*z]),{L})}
 const E=line(E0,E1)
 const chord=(s0,s1,v=0)=>line(front.at(s0,v),front.at(s1,v))
 const sweep=(key,hex,section,s0,s1,o)=>world.trim(key,hex,front.path(s0,s1),section,o)
 const signs=makeSigns(T),sign={p:[],n:[],uv:[],i:[]},leaf={p:[],n:[],uv:[],i:[]}
 function print(name,F,x0,x1,y0,y1,z,to=sign){
  const q=[F.pt(x0,y0,z),F.pt(x1,y0,z),F.pt(x1,y1,z),F.pt(x0,y1,z)],n=to.p.length/3
  const o=F.pt(0,0,0),k=F.pt(0,0,1),N=[k[0]-o[0],k[1]-o[1],k[2]-o[2]]
  for(const [i,p] of q.entries()){to.p.push(...p);to.n.push(...N);to.uv.push(...signs.uv(name)[i])}
  to.i.push(n,n+1,n+2,n,n+2,n+3)
 }
 const near={near:true,bevel:0},flat={bevel:0}
 // A sign box: a body with a thickness and the print on its face.
 function board(name,F,x0,x1,y0,y1,z,depth=.1,body=0xd8d5cd){
  F.box('sheet',body,(x0+x1)/2,(y0+y1)/2,z-depth/2,x1-x0,y1-y0,depth,{bevel:.008})
  print(name,F,x0+.015,x1-.015,y0+.015,y1-.015,z+.003)
 }
 // Glazed front of one bay. cols: widths in shares. trans: height of the
 // transom above the lower edge. fill[i] and top[i] name a foil or print, null is
 // clear glass. doors lists the columns that are doors.
 function glaze(F,x0,x1,y0,y1,z,{cols=[1,1,1],trans=2.05,frame=C.pvc,fill=[],top=[],doors=[],t=.07,room={},open=true}={}){
  const all=cols.reduce((a,b)=>a+b,0),w=x1-x0,x=[x0];for(const c of cols)x.push(x.at(-1)+w*c/all)
  const h=y1-y0,q={bevel:.006},k='sheet'
  F.box(k,frame,x0+t/2,(y0+y1)/2,z,t,h,.09,q);F.box(k,frame,x1-t/2,(y0+y1)/2,z,t,h,.09,q)
  F.box(k,frame,(x0+x1)/2,y1-t/2,z,w-2*t,t,.09,flat);F.box(k,frame,(x0+x1)/2,y0+t/2,z,w-2*t,t,.09,flat)
  if(trans)F.box(k,frame,(x0+x1)/2,y0+trans,z,w-2*t,t,.085,flat)
  for(let i=1;i<cols.length;i++)F.box(k,frame,x[i],(y0+y1)/2,z,t*1.05,h-2*t,.088,flat)
  const pane=(name,a,b,c,d,v)=>{
   if(typeof name==='number')F.sheet('plain',name,[a,c,v+.012],[b,c,v+.012],[b,d,v+.012],[a,d,v+.012])
   else if(name)print(name,F,a,b,c,d,v+.012)
   if(typeof name!=='number')F.sheet('pane',0xffffff,[a,c,v+.02],[b,c,v+.02],[b,d,v+.02],[a,d,v+.02])
  }
  for(let i=0;i<cols.length;i++){
   const a=x[i]+t*.5,b=x[i+1]-t*.5
   if(trans){pane(fill[i],a,b,y0+t,y0+trans-t/2,z);pane(top[i],a,b,y0+trans+t/2,y1-t,z)}
   else pane(fill[i],a,b,y0+t,y1-t,z)
   if(!doors.includes(i))continue
   const m=(a+b)/2,hd=(trans||h)-t
   for(const s of [a+.035,b-.035])F.box(k,frame,s,y0+hd/2,z+.03,.07,hd,.05,flat)
   F.box(k,frame,m,y0+.09,z+.03,b-a,.13,.05,flat)
   F.tube('zinc',0xb9bcba,[[b-.14,y0+.9,z+.06],[b-.14,y0+.93,z+.11],[b-.14,y0+1.25,z+.11],[b-.14,y0+1.28,z+.06]],.022,{near:true})
  }
  // A foil that covers everything needs no room behind it.
  if(open)F.room(x0,x1,y0,y1,z-.07,{depth:2.4,...room})
 }
 const mannequins=(F,x,y,z,n,gap,colours)=>{for(let i=0;i<n;i++){
  const u=x+i*gap,c=colours[i%colours.length]
  F.lathe('plain',0xd8c9b8,u,y,z,[[.12,0],[.12,.02],[.02,.03],[.02,.7]],{sides:8,near:true})
  F.lathe('plain',c,u,y,z,[[.17,.55],[.13,1.0],[.2,1.38],[.07,1.5]],{sides:10,near:true})
  F.lathe('plain',0xd8c9b8,u,y,z,[[.04,1.48],[.085,1.6],[.08,1.7],[0,1.76]],{sides:8,near:true})
 }}
 const tubeLight=(F,x,y,z,l=1.2)=>{F.box('plain',0xd9d7d0,x,y,z,l,.05,.12,near);F.box('light',0xffffff,x,y-.032,z,l-.06,.02,.09,near)}

 // ---------------------------------------------------------------- floors
 const bow=[A,B]
 const shelf=(a,b,depth,lower,upper,o)=>sweep('cast',C.floor,[[-depth,lower],[-.18,lower],[-.18,upper],[-depth,upper]],a,b,o)
 shelf(0,wing,shop+.1,3.72,deck);shelf(A-.02,B,cafe+.1,3.68,deck);shelf(B,front.L,shop+.1,3.68,deck)
 // Terrace, laid around the opening of the stair.
 const P=(u,v)=>edges[7].at(u,v),level=(pts,y,h,c=C.floor)=>{
  world.face('cast',c,pts.map(([x,z])=>[x,y,z]),{up:[0,1,0]});world.face('cast',C.soffit,pts.map(([x,z])=>[x,y-h,z]),{up:[0,-1,0]})
 }
 const side=v=>{// where the tower stands at this depth
  let lo=wing,hi=A+1;for(let i=0;i<30;i++){const m=(lo+hi)/2;if(plan.beside(...P(m,v))>0)hi=m;else lo=m}return P(lo,v)
 }
 level([P(wing,-.18),...front.path(wing+.4,A,-.18),side(-.6),side(stair.open),P(wing,stair.open)],deck,.45)
 level([P(stair.u1,stair.open),side(stair.open),side(stair.v1),P(stair.u1,stair.v1)],deck,.45)
 level([P(wing,stair.v1),side(stair.v1),side(back),P(wing,back)],deck,.45)
 // The wedge between the end of the bow and the side of the tower.
 level([side(-.6),front.at(A,-.18),front.at(A,-cafe-.1),side(-cafe-.12)],deck,.45)
 const hole=[P(wing,stair.open),P(stair.u1,stair.open),P(stair.u1,stair.v1),P(wing,stair.v1)]
 for(let i=0;i<3;i++){const F=line(hole[i+1],hole[i]);F.sheet('cast',C.raw,[0,deck-.45,0],[F.L,deck-.45,0],[F.L,deck,0],[0,deck,0])}
 // Edge beams: coral at the shops, smooth white at the corner, raw concrete
 // left and right of it (seconds 318, 331 and 343).
 const beam=(hex,y,a,b,key='render')=>sweep(key,hex,[[-.2,y],[0,y],[0,deck],[.025,deck],[.025,deck+.05],[-.2,deck+.05]],a,b)
 beam(C.coral,3.3,0,wing-2.45)
 beam(C.raw,3.05,wing-1.8,A,'cast');beam(C.white,3.05,A,B);beam(C.raw,3.05,B,front.L,'cast')
 for(const s of [wing+1.8,wing+4.9,wing+8])sweep('plain',0x6f695e,[[0,3.06],[.003,3.06],[.003,4.14],[0,4.14]],s,s+.012,{near:true})
 for(let s=B+4.2;s<front.L-1;s+=5.25)sweep('plain',0x6f695e,[[0,3.06],[.003,3.06],[.003,4.14],[0,4.14]],s,s+.012,{near:true})
 // Railing: five bars and posts, silver paint.
 function rails(a,b,v=-.1){
  for(const [y,d] of [[.17,.03],[.36,.03],[.55,.03],[.74,.03]])sweep('sheet',C.alu,[[v-d/2,deck+y],[v+d/2,deck+y],[v+d/2,deck+y+d],[v-d/2,deck+y+d]],a,b,{near:false})
  sweep('sheet',C.alu,[[v-.03,deck+.95],[v+.03,deck+.95],[v+.03,deck+1.0],[v-.03,deck+1.0]],a,b)
  const n=max(1,round((b-a)/1.65))
  for(let i=0;i<=n;i++){const s=min(b-.03,max(a+.03,a+(b-a)*i/n)),F=chord(s-.03,s+.03,v);F.box('sheet',C.alu,.03,deck+.5,0,.05,1.0,.045,{...flat,open:'b'});F.box('sheet',C.alu,.03,deck+.06,0,.12,.012,.1,near)}
 }
 rails(.05,wing-2.45);rails(wing-1.8,front.L-.05)
 {// return of the railing at both ends and around the stair
  const rail=(F,a,b)=>{const L=F.L??b;for(const y of [.17,.36,.55,.74,.97])F.box('sheet',C.alu,L/2,deck+y,0,L,y>.9?.05:.03,y>.9?.06:.03,flat);const n=max(1,round(L/1.5));for(let i=0;i<=n;i++)F.box('sheet',C.alu,L*i/n,deck+.5,0,.045,1,.045,flat)}
  rail(line(front.at(.08,-shop),front.at(.08,-.1)));rail(line(front.at(front.L-.08,-.1),front.at(front.L-.08,-shop)))
  rail(line(hole[1],hole[2]));rail(line(hole[0],hole[1]))
 }
 // ---------------------------------------------------------------- stair
 {
  const {u0,u1,v0,tread,count,rise}=stair,m=(u0+u1)/2,w=u1-u0
  for(let i=0;i<count;i++){
   const v=v0-i*tread,y=(i+1)*rise
   // Four wide old steps in light concrete at the foot, the flight behind.
   const c=i<4?0xb9ac94:0x9d968a
   W.sheet('cast',c,[u0,y,v],[u1,y,v],[u1,y,v-tread],[u0,y,v-tread])
   W.sheet('cast',i<4?0xa4977f:0x857e73,[u0,y-rise,v],[u1,y-rise,v],[u1,y,v],[u0,y,v])
   W.box('plain',0x6f6a62,m,y-.012,v+.004,w,.022,.012,near)
  }
  const vy=v=>(v0-v)/tread*rise
  // Cheeks and the sloping underside.
  for(const u of [u1])for(const s of [1,-1]){
   const pts=[];for(let i=0;i<count;i++){pts.push([u,i*rise,v0-i*tread],[u,(i+1)*rise,v0-i*tread])}
   pts.push([u,deck,stair.v1],[u,deck-.42,stair.v1],[u,-.06,v0-.55],[u,-.06,v0]);W.face('cast',0x948c80,pts,{up:[s,0,0]})
  }
  W.sheet('cast',0x7d766b,[u0,-.06,v0-.55],[u1,-.06,v0-.55],[u1,deck-.42,stair.v1],[u0,deck-.42,stair.v1])
  W.sheet('cast',0x7d766b,[u0,deck-.42,stair.v1],[u1,deck-.42,stair.v1],[u1,-.06,v0-.55],[u0,-.06,v0-.55])
  for(const [u,to] of [[u1-.04,stair.open],[u0+.06,stair.v1]]){
   const a=v0-.1,b=to
   for(const y of [.5,.95])W.tube('sheet',C.alu,[[u,vy(a)+y+.15,a],[u,vy(b)+y+.15,b]],.045)
   for(let i=0;i<=4;i++){const v=a+(b-a)*i/4;W.tube('sheet',C.alu,[[u,vy(v)+.02,v],[u,vy(v)+1.1,v]],.04)}
  }
 }
 // ---------------------------------------------------------------- Alije wing
 const u=[0,4.6,9.15,13.7,18.1,wing-2.45],zS=-shop
 const pier=(a,y0,y1,w=.34)=>W.box('render',C.mauve,a,(y0+y1)/2,zS+.02,w,y1-y0,.24,{bevel:.01,open:'k'})
 const low=-.06,topG=3.6
 for(const [i,a] of u.entries()){pier(a+(i?0:.17),low,3.72);pier(a+(i?0:.17),deck,8.02)}
 // Shops, from the north: snack bar, barred windows, boutique, the betting shop.
 const bay=(i,y0,y1,o)=>glaze(W,u[i]+(i?.17:.34),u[i+1]-.17,y0,y1,zS,o)
 W.sheet('plain',0x8d8374,[0,-.03,zS],[u[5],-.03,zS],[u[5],.05,zS+.05],[0,.05,zS+.05])
 bay(0,.05,topG,{cols:[1.2,1,1,1.2],trans:2.3,frame:C.pvc,fill:['plus',null,'plus','plus'],top:['plus','plus','plus','plus'],doors:[1],room:{wall:0xa98656}})
 bay(1,.05,topG,{cols:[1,1,1,1],trans:2.35,frame:C.pvc,doors:[2],fill:['lattice','lattice',null,'lattice'],room:{wall:0x8c8078}})
 bay(2,.05,topG,{cols:[1,.9,1,1],trans:2.3,frame:C.pvc,doors:[1],top:[0x5e3a63,0x5e3a63,0x5e3a63,0x5e3a63],room:{wall:0xc7b8b0,back:0x7b6462,floor:0x8f7c6b}})
 bay(3,.05,topG,{cols:[1,.85,1.1],trans:2.25,frame:C.pvc,doors:[1],fill:['lattice',null,'lattice'],top:[0x1d1c22,0x1d1c22,0x1d1c22],room:{wall:0x6d6468}})
 glaze(W,u[4]+.17,u[5]-.05,.05,topG,zS,{cols:[1],trans:2.4,frame:0x5b5558,fill:['poster'],top:[0x24232a],open:false})
 board('formula',W,u[3]+1.35,u[4]-.12,2.62,3.42,zS+.24,.16,0x1a1a1f)
 mannequins(W,u[2]+.6,.08,zS-.6,3,1.25,[0x9c2f45,0x2d3a4e,0xcbb79c]);mannequins(W,u[3]+2.9,.08,zS-.6,2,.7,[0x40352f,0xb3a58c])
 // Upper shops: café, office, the film windows and the hairdresser.
 const film='salon'
 const upper=(i,o)=>bay(i,deck+.04,7.35,{trans:2.12,t:.075,...o})
 for(let i=0;i<5;i++)W.box('render',C.mauve,(u[i]+u[i+1])/2,7.69,zS+.02,u[i+1]-u[i]-.3,.68,.2,{...flat,open:'lrk'})
 upper(0,{cols:[1,.8,1,1],frame:0x4b4a4d,doors:[1],fill:[null,null,0x202124,0x202124],room:{wall:0x5f5a56}})
 upper(1,{cols:[1,.9,1,1],doors:[2],room:{wall:0xa79f92}})
 upper(2,{cols:[1,1,1],doors:[1],fill:[0x2b7d82,0x2f868a,0x2b7d82],top:[0x28646c,0x28646c,0x28646c],open:false})
 upper(3,{cols:[1,.95,1],doors:[1],fill:['muski',null,film],top:[0x182229,0x182229,0x182229],room:{wall:0x8c9698}})
 glaze(W,u[4]+.17,u[5]-.05,deck+.04,7.35,zS,{cols:[1],trans:2.12,fill:[null],room:{wall:0x8c8a88}})
 // Coral end column and the deep cross beams under the eaves.
 W.box('render',C.column,wing-2.12,4.0,-.32,.66,8.1,.62,{bevel:.02,grid:1.2})
 for(const a of [...u.slice(0,5),wing-2.12]){
  const x=a===0?.17:a;W.box('render',C.coral,x,7.9,-.86,.26,.46,1.3,{...flat,open:'k'})
 }
 sweep('render',C.coral,[[-.34,7.98],[0,7.98],[.03,8.68],[-.34,8.68]],0,wing-.05)
 sweep('render',0xa58f8b,[[-shop-.05,8.0],[-.34,8.0],[-.34,8.2],[-shop-.05,8.2]],0,wing-.05)
 // Sloping attic with its painted stripes, white cap.
 for(const [y0,y1,c] of [[8.68,8.8,C.stripe],[8.8,9.16,C.mauve],[9.16,9.27,C.stripe],[9.27,9.36,C.white],[9.36,9.68,C.stripe]]){
  const z=y=>-.02-(y-8.68)*.42;sweep('render',c,[[z(y0)-.12,y0],[z(y0),y0],[z(y1),y1],[z(y1)-.12,y1]],0,wing-.35)
 }
 sweep('sheet',0xdedcd6,[[-.75,9.68],[-.4,9.68],[-.4,9.74],[-.75,9.77]],0,wing-.35)
 {// the coral cheek that closes the attic at the terrace, and at the north end
  for(const [x,s] of [[wing-.05,1],[wing-.35,-1],[.0,-1],[.3,1]])W.face('render',C.coral,[[x,7.98,-shop-.05],[x,7.98,0],[x,8.68,.03],[x,9.74,-.42],[x,9.74,-shop-.05]],{up:[s,0,0]})
  for(const x of [wing-.2,.15]){W.face('render',C.coral,[[x-.15,8.68,.03],[x+.15,8.68,.03],[x+.15,9.74,-.42],[x-.15,9.74,-.42]],{up:[0,.4,1]});W.face('sheet',0xdedcd6,[[x-.15,9.745,-.4],[x+.15,9.745,-.4],[x+.15,9.745,-shop],[x-.15,9.745,-shop]],{up:[0,1,0]})}
 }
 // White band with the names of the shops, faded towards the north.
 {
  const F=chord(4.5,wing-2.6,.09);F.box('sheet',0xe4e2dc,F.L/2,3.78,-.04,F.L,.66,.08,{bevel:.01})
  print('sana',F,F.L-6.5,F.L-.02,3.47,4.09,.003)
  board('plate',W,1.0,2.7,3.55,4.0,.09,.06)
  board('hani',W,u[2]+.55,u[3]-.45,deck+.22,deck+.86,-.03,.02,0xefeeea)
  F.box('plain',0xc9c5bd,F.L-6.52,3.78,.004,.012,.64,.004,near)
 }
 for(const [x,y] of [[.9,7.65],[1.95,7.62],[5.4,7.64]])W.condenser(x,y,zS+.1)
 board('plate',W,2.8,4.1,deck+.2,deck+.72,-.02,.03,0x2a2a2c)
 for(let i=0;i<4;i++){tubeLight(W,(u[i]+u[i+1])/2,3.68,-.8);tubeLight(W,(u[i]+u[i+1])/2,7.95,-.8)}
 // Dark shop beyond the coral column, behind the raw concrete column.
 W.box('cast',C.raw,wing-1.55,1.5,-.2,.34,3.1,.36,{bevel:.015})
 W.wall('render',C.mauve,wing-1.79,wing,low,3.7,zS,{holes:[[wing-1.55,wing-.35,.05,2.75,.12]]})
 glaze(W,wing-1.55,wing-.35,.05,2.75,zS-.1,{cols:[.6,1],trans:2.15,frame:0xb9b8b4,fill:[0x232429,'poster'],top:[0x1d1e22,0x1d1e22],doors:[1],open:false})
 W.wall('render',C.mauve,wing-1.79,wing,deck,8.0,zS,{holes:[[wing-1.5,wing-.3,deck+.05,7.0,.12]]})
 glaze(W,wing-1.5,wing-.3,deck+.05,7.0,zS-.1,{cols:[1,1],trans:2.1,doors:[1],room:{wall:0x7d7a78,depth:1.6}})
 // Bare walls: end to the terrace, north end, and the garden side.
 const ends=[line(P(wing,zS),P(wing,-11.2)),kit.frame(edges[8].pt)]
 ends[0].wall('render',0xaea3b4,0,ends[0].L,low,9.4,0,{})
 ends[1].wall('render',C.mauve,0,edges[8].L-shop,low,9.4,0,{holes:[[2.2,3.6,1.0,2.4],[6.2,7.6,1.0,2.4],[2.2,3.6,5.2,6.6],[6.2,7.6,5.2,6.6]]})
 for(const x of [2.9,6.9])for(const y of [1.7,5.9])ends[1].window(x,y,1.4,1.4,0,{frame:C.pvc,cols:2})
 {
  const F=kit.frame(edges[0].pt),L=edges[0].L,pairs=[1.6,8.0,14.4,20.2],hw=1.45,holes=[]
  for(const x of pairs)for(const k of x>20?[0]:[0,1]){const c=x+k*3.3+.4;holes.push([c-hw,c+hw,5.0,7.3,.2])}
  const doors=[[3.2,1.6],[10.2,2.6],[17,1.6]]
  for(const [c,w] of doors)holes.push([c-w/2,c+w/2,.02,2.5,.16])
  F.wall('render',C.mauve,0,L,low,8.7,0,{holes:holes.map(h=>[max(.1,h[0]),min(L-.1,h[1]),...h.slice(2)])})
  for(const [a,b,c,d] of holes.slice(0,holes.length-3)){
   const x0=max(.1,a),x1=min(L-.1,b)
   F.window((x0+x1)/2,(c+d)/2,x1-x0,d-c,0,{frame:0x55555a,cols:3,rows:[.5],depth:.2,sill:false,room:{wall:0x7c776e}})
   // Projecting coral surround.
   for(const x of [x0-.12,x1+.12])F.box('render',C.coral,x,(c+d)/2,.14,.24,d-c+.5,.3,{...flat,open:'k'})
   F.box('render',C.coral,(x0+x1)/2,c-.13,.14,x1-x0,.25,.3,{...flat,open:'klr'});F.box('render',C.coral,(x0+x1)/2,d+.13,.14,x1-x0,.25,.3,{...flat,open:'klr'})
  }
  for(const [c,w] of doors)F.window(c,1.26,w,2.48,0,{frame:0x55555a,cols:2,depth:.16,sill:false,room:{wall:0x5d5952}})
  F.box('sheet',0x55535a,L/2,8.76,.02,L+.1,.14,.2,flat);F.downpipe(7.0,0,0,8.6,{color:0x5d5a60});F.downpipe(L-.4,0,0,8.6,{color:0x5d5a60})
  for(const x of [6.3,13.2])F.condenser(x,3.7,0)
 }
 // Gravel roof behind the attic, two joints with upstands.
 {
  const roof=[P(.1,-.75),P(wing-.1,-.75),P(wing-.1,-11),P(.1,-11)]
  const p=[P(.1,-.75),P(wing-.1,-.75),[edges[0].at(.1,.0)[0],edges[0].at(.1,0)[1]],edges[0].at(edges[0].L,0)]
  world.face('gravel',C.gravel,[p[0],p[1],p[2],p[3]].map(([x,z])=>[x,8.72,z]),{up:[0,1,0]})
  for(const a of [7.4,14.9])W.box('cast',0x8b877e,a,8.78,-5.6,.3,.22,10,flat)
  W.box('render',C.mauve,wing/2,9.05,-.66,wing-.4,.75,.12,flat)
  for(const a of [3.1,11.2,19])W.lathe('sheet',0x77756f,a,8.7,-6.4,[[.16,0],[.16,.6],[.24,.62],[.24,.7],[0,.76]],{sides:10})
 }
 // Creeper over the railing at the north end (seconds 336 to 343).
 for(let i=0;i<34;i++){
  const a=.05+i*.075+.06*sin(i*2.3),h=.7+.75*abs(sin(i*1.7)),y=[7.95,5.2][i%3?0:1],F=chord(a,a+.3,.03+.05*(i%4))
  print('leaf',F,0,.34,y-h,y,0,leaf)
 }
 // ---------------------------------------------------------------- corner
 const share=(B-A-.6)/14,col=k=>A+.3+(k-.25)*share,cols=[.25,4.9,9.85,14.25].map(col)
 for(const s of cols){
  const [x,z]=front.at(s,-.24)
  world.lathe('render',C.column,x,low,z,[[.2,0],[.2,3.12]],{sides:20});world.lathe('render',0x8f8478,x,low,z,[[.205,0],[.205,.12]],{sides:20,near:true})
  world.lathe('slab',C.black,x,deck,z,[[.2,0],[.2,3.26]],{sides:20})
  world.lathe('render',C.cream,x,7.9,z,[[.19,0],[.19,3.72]],{sides:20})
  plan.posts.push([x,z,.22])
  const F=chord(s-.15,s+.15);F.box('render',C.cream,F.L/2,11.42,-(cafe+.3)/2-.1,.28,.42,cafe-.2,{...flat,open:'t'})
 }
 // Light step in front of the shops.
 sweep('slab',0xbab3a6,[[-casino-.1,-.06],[-.55,-.06],[-.55,sill],[-casino-.1,sill]],A,B)
 const y0=sill,y1=3.55,g=k=>col(k)
 const cell=(a,b,o)=>{const F=chord(g(a),g(b),-casino);glaze(F,0,F.L,y0,y1,0,{open:false,frame:C.pvc,...o});return F}
 const red=0xb3182b,wall=(a,b,c)=>{const F=chord(g(a),g(b),-casino+.02);F.box('render',c,F.L/2,(y0+y1)/2,-.05,F.L,y1-y0,.14,{...flat,open:'k'})}
 wall(.0,.5,C.column);cell(.5,4.75,{cols:[2.1,1],trans:2.55,fill:['football','lucky'],top:['loto','srecka']})
 wall(4.75,5.5,red);cell(5.5,6.5,{cols:[1],trans:2.4,fill:['automati'],top:[0x9a8f8a]})
 cell(6.5,8.75,{cols:[1,1],trans:2.4,fill:['door','ulaz'],top:['automatiTop',red],doors:[0,1]})
 cell(8.75,9.7,{cols:[1],trans:2.4,fill:['automati'],top:[red]})
 wall(9.7,10.15,red);cell(10.15,13.65,{cols:[1,2.6],trans:2.55,fill:['night','women'],top:['srecka','automatiTop']})
 wall(13.65,14.4,red)
 sweep('render',0xa79b8a,[[-casino-.12,3.55],[-casino+.03,3.55],[-casino+.03,3.7],[-casino-.12,3.7]],A,B)
 for(const [a,b] of [[4.95,7.2],[7.35,9.65]]){const F=chord(g(a),g(b),.17);board('lutrija',F,0,F.L,3.14,3.9,0,.16,0x8f1a2c)}
 // Café: full glass behind the terrace strip.
 for(let i=0;i<3;i++){
  const F=chord(cols[i]+.05,cols[i+1]-.05,-cafe);glaze(F,0,F.L,deck+.03,7.32,0,{cols:i===1?[1,1,1]:[.7,1.5,1],trans:2.35,frame:0x5e5d5b,doors:i===1?[1]:[],room:{wall:0x5b4a3c,back:0x2b2421,floor:0x5a4030,depth:3}})
  for(const k of [.3,.7])F.box('light',0xffe2b0,F.L*k,7.15,-1.2,.3,.06,.3,near)
 }
 {// the black lightbox at the height of the railing
  const F=chord(g(7.5),g(12.4),.16);F.box('sheet',0x151515,F.L/2,4.6,-.02,F.L,1.02,.2,{bevel:.012});print('monte',F,.02,F.L-.02,4.11,5.09,.083)
  for(const k of [.12,.88])F.box('sheet',0x232323,F.L*k,4.0,-.12,.07,.3,.1,near)
 }
 // Yellow band, upstand and slab of the top storey.
 sweep('cast',C.soffit,[[-cafe-.1,7.34],[-.25,7.34],[-.25,7.75],[-cafe-.1,7.75]],A,B)
 sweep('render',C.yellow,[[-.26,7.36],[0,7.36],[0,8.0],[-.26,8.0]],A,B)
 sweep('render',C.cream,[[-.26,8.0],[.018,8.0],[.018,8.46],[-.26,8.46]],A,B)
 // Loggia glass, white frames, a pair of doors in the middle.
 for(let i=0;i<3;i++){
  const F=chord(cols[i]+.05,cols[i+1]-.05,-cafe+.1)
  glaze(F,0,F.L,7.8,10.35,0,{cols:i===1?[.75,.8,.8,.7]:[.7,1.9],trans:1.85,doors:i===1?[1,2]:[],room:{wall:0x8d877d,back:0x4c4944,depth:3}})
  F.box('render',C.cream,F.L/2,10.8,-.02,F.L+.1,.9,.16,{...flat,open:'k'})
 }
 sweep('render',0xb8ad99,[[-cafe-.1,11.58],[-.28,11.58],[-.28,11.85],[-cafe-.1,11.85]],A,B)
 // Parapet: plain beam, three dark grooves, the upper part leans out.
 {
  const s=[[-.3,11.58],[0,11.58],[0,12.33]];for(let i=0;i<3;i++){const y=12.33+i*.065;s.push([-.05,y],[-.05,y+.034],[0,y+.034],[0,y+.065])}
  s.push([.19,13.02],[.21,13.02],[.21,13.1],[-.3,13.1]);sweep('render',C.cream,s,A,B)
  for(let i=0;i<3;i++){const y=12.33+i*.065;sweep('plain',0x46413a,[[-.052,y+.002],[-.046,y+.002],[-.046,y+.032],[-.052,y+.032]],A+.01,B-.01)}
  sweep('sheet',0xb9b4a8,[[-.32,13.1],[.23,13.1],[.23,13.13],[-.32,13.13]],A,B)
 }
 // Awnings in plain light grey cloth.
 function awning(F,x0,x1,name=true){
  const w=x1-x0,z0=.04,z1=1.2,a=7.3,b=6.52,c=6.2,n=ceil(w/1.2)
  for(let i=0;i<n;i++){
   const p=x0+w*i/n,q=x0+w*(i+1)/n,sag=t=>-.03*sin(PI*t)
   for(let j=0;j<4;j++){
    const y=t=>a+(b-a)*t+sag(t),z=t=>z0+(z1-z0)*t,s=j/4,t=(j+1)/4
    F.sheet('plain',C.awning,[p,y(t),z(t)],[q,y(t),z(t)],[q,y(s),z(s)],[p,y(s),z(s)]);F.sheet('plain',0x9c978e,[q,y(t)-.01,z(t)],[p,y(t)-.01,z(t)],[p,y(s)-.01,z(s)],[q,y(s)-.01,z(s)])
   }
  }
  F.box('plain',C.awning,(x0+x1)/2,(b+c)/2,z1+.005,w,b-c,.012,flat);F.box('sheet',0xb7b3aa,(x0+x1)/2,b,z1,w,.06,.06,flat);F.box('sheet',0xb7b3aa,(x0+x1)/2,a+.04,.06,w,.13,.13,flat)
  if(name)print('awning',F,(x0+x1)/2-.5,(x0+x1)/2+.5,c+.02,b-.03,z1+.014)
  // Rain runs down the cloth.
  for(let i=0;i<w/.7;i++){const x=x0+.2+(i*.7+.23*sin(i*3.1)),l=.35+.4*abs(sin(i*1.3));if(x<x1-.1){const y=t=>a+(b-a)*t-.03*sin(PI*t)+.004,z=t=>z0+(z1-z0)*t;F.sheet('plain',0xbab4a9,[x,y(1),z(1)],[x+.05,y(1),z(1)],[x+.05,y(1-l),z(1-l)],[x,y(1-l),z(1-l)],{near:true})}}
  for(const x of [x0+.12,x1-.12])F.tube('sheet',0x8b8882,[[x,7.05,.02],[x+(x<x0+1?.35:-.35),6.8,.55],[x,b,z1-.03]],.045,{near:true})
 }
 for(const [a,b] of [[.6,4.7],[5.15,9.65],[10.1,14.35]]){const F=chord(g(a),g(b),.0);awning(F,0,F.L)}
 // ---------------------------------------------------------------- tower
 const roofY=11.6
 const west=line(tower[3],front.at(A,0)),east=line(front.at(B,0),tower[2]),rear=line(tower[2],tower[3])
 const pale=0xcac3c2
 {
  const X=west.L-cafe,x=[X-3.2,X-6.4,X-9.4].filter(v=>v>1),hole=x.map(v=>[v-.75,v+.75,8.6,10.5,.16])
  west.wall('render',pale,0,X,deck-.5,roofY,0,{holes:[...hole,[X-3.4,X-1.2,deck+.03,6.7,.16]]})
  west.wall('render',0x6d6761,0,west.L-casino,low,deck-.4,0,{})
  for(const v of x)west.window(v,9.55,1.5,1.9,0,{frame:C.pvc,cols:2})
  west.window(X-2.3,deck+1.37,2.2,2.6,0,{frame:0x5e5d5b,cols:2,sill:false,room:{wall:0x5b4a3c}})
 }
 {
  const x=[5.2,8.6,12].filter(v=>v<east.L-1);east.wall('render',pale,cafe,east.L,8.2,roofY,0,{holes:x.map(v=>[v-.75,v+.75,9.0,10.5,.16])});for(const v of x)east.window(v,9.75,1.5,1.5,0,{frame:C.pvc,cols:2})
 }
 {// the garden end: glass in coral frames on both upper floors
  const L=rear.L,h=[];for(const y of [4.6,8.4])for(let i=0;i<3;i++)h.push([.5+i*(L-1)/3+.12,.5+(i+1)*(L-1)/3-.12,y,y+2.5,.18])
  rear.wall('render',pale,0,L,low,roofY,0,{holes:[...h,[L*.42,L*.58,.02,2.4,.16]]})
  for(const [a,b,c,d] of h)rear.window((a+b)/2,(c+d)/2,b-a,d-c,0,{frame:C.coral,cols:3,rows:[.7],depth:.18,sill:false,width:.09,room:{wall:0x7c776e}})
  rear.window(L*.5,1.21,L*.16,2.38,0,{frame:0x55555a,cols:2,depth:.16,sill:false,room:{wall:0x5d5952}})
 }
 // Beam and coping around the other three sides, shallow metal roof.
 for(const [F] of [[west],[east],[rear]]){
  F.box('render',C.cream,F.L/2,12.0,-.13,F.L+.02,.86,.26,{...flat,grid:1.6});F.box('sheet',0x8a8c8a,F.L/2,12.45,-.11,F.L+.1,.05,.34,flat)
 }
 {
  const a=front.path(A+.1,B-.1,-.32),pts=[...a,tower[2],tower[3]];world.face('rib',C.sheet,pts.map(([x,z],i)=>[x,i<a.length?12.78:12.44,z]).slice(0,0).concat([a[0],a.at(-1),tower[2],tower[3]].map(([x,z],i)=>[x,i<2?12.85:12.44,z])),{up:[0,1,0]})
  world.face('rib',C.sheet,a.map(([x,z])=>[x,12.85,z]),{up:[0,1,0]})
  for(const [i,F] of [[0,line(tower[3],a[0])],[1,line(a.at(-1),tower[2])]]){const L=F.L;F.face('render',C.cream,i?[[0,12.4,0],[L,12.4,0],[L,12.44,0],[0,12.86,0]]:[[0,12.4,0],[L,12.4,0],[L,12.86,0],[0,12.44,0]],{up:[0,0,1]})}
  // inside of the parapet
  sweep('render',0xa69d8a,[[-.34,12.6],[-.3,12.6],[-.3,13.1],[-.34,13.1]],A,B)
 }
 // ---------------------------------------------------------------- terrace
 W.sheet('plain',0x3b3733,[wing,low,back],[wing+9,low,back],[wing+9,3.7,back],[wing,3.7,back])
 {
  const F=line(plan.outline.find(p=>hypot(p[0]-P(wing,back)[0],p[1]-P(wing,back)[1])<.01),side(back))
  F.wall('cast',0x8f887c,0,F.L,low,deck+1.0,0,{})
  const [x,z]=P(wing+5.4,-.9);world.box('cast',C.raw,x,1.82,z,.36,3.78,.36,{bevel:.015});plan.posts.push([x,z,.24])
  const [a,b]=side(-4.5);world.box('cast',C.raw,a-.3,1.82,b,.3,3.78,.3,{bevel:.015})
 }
 // Two black parasols, their print is not readable in the film. Eight ribs, hung cloth.
 const shade=bag()
 for(const [a,v] of [[wing+5.0,-1.05],[wing+7.9,-.95]]){
  const [x,z]=P(a,v),y=deck
  const q=canopy(shade,{x,y,z,R:1.55,low:2.34,high:2.98,square:false,hex:0x1d1c1b,bows:4})
  for(let k=0;k<8;k++){const at=t=>{const p=q.point(k,t);return [p[0],p[1]-.016,p[2]]},e=at(.5);tube(shade,[.03,.25,.5,.75,.985].map(at),.009,0x4b4742,{sides:8});tube(shade,[[x,y+1.95,z],e],.0068,0x4b4742,{sides:8})}
  world.tube('sheet',0x4b4742,[[x,y,z],[x,y+2.9,z]],.035,{sides:18});world.lathe('cast',0x5a5751,x,y,z,[[.28,0],[.28,.06],[.265,.075],[.07,.1],[.055,.12],[.055,.32],[.04,.33]],{sides:32})
  plan.beds.push([x,z,.34])
 }
 {const o=new T.Mesh(geometry(T,shade),weave(city));o.name='Monte / suncobrani';o.castShadow=o.receiveShadow=true;root.add(o)}
 // ---------------------------------------------------------------- east wing
 const bays=[0,5.9,11.1,16.3,21.5,26.7,eL],zE=-shop
 const eave=8.3
 for(const [i,x] of bays.entries()){
  if(i>0)E.box('cast',C.raw,min(eL-.18,x),1.5,-.2,.34,3.12,.34,{bevel:.015})
  const q=i===0?.16:min(eL-.16,x)
  E.box('render',0xb9b0a2,q,1.8,zE+.02,.32,3.75,.22,{bevel:.01,open:'k'});E.box('render',0xc2b9aa,q,5.85,zE+.02,.32,3.45,.22,{bevel:.01,open:'k'})
  if(i>0)E.box('cast',C.raw,min(eL-.18,x),5.8,-.2,.28,3.35,.28,{bevel:.012})
 }
 {// the passage beside the corner: a dark gateway with a lattice gate
  E.room(.32,5.74,low+.02,3.6,zE-.05,{depth:3.2,wall:0x4c463f,back:0x26231f,floor:0x4a453d})
  for(let i=0;i<=26;i++)E.box('sheet',0x5b1f2a,.36+i*5.34/26,1.35,zE+.01,.03,2.6,.03,{...flat,near:false})
  for(const y of [.1,1.35,2.62])E.box('sheet',0x5b1f2a,3.03,y,zE+.01,5.4,.05,.045,flat)
  E.box('render',0x8f877a,3.03,3.15,zE,5.4,.95,.14,{...flat,open:'k'})
 }
 for(let i=1;i<bays.length-1;i++){
  const a=bays[i]+.16,b=min(eL-.16,bays[i+1])-.16,k=i-1
  const lat=i>1
  glaze(E,a,b,.05,2.95,zE,{cols:[1,.8,1,1],trans:2.2,frame:C.pvc,doors:[1],fill:lat?['lattice',null,'lattice','lattice']:[null,null,null,null],room:{wall:[0x9c8f80,0x8d8a86,0xa09a8c,0x8a7f78,0x949086][k]}})
  E.box('render',C.coral,(a+b)/2,3.28,zE+.05,b-a,.62,.16,{...flat,open:'k'})
 }
 for(let i=0;i<bays.length-1;i++){
  const a=bays[i]+.16,b=min(eL-.16,bays[i+1])-.16
  if(i<2)glaze(E,a,b,deck+.03,7.2,zE,{cols:[1,1,1,1],trans:2.3,frame:0x5e5d5b,doors:[i?1:2],room:{wall:0x5b4a3c,back:0x2b2421,floor:0x5a4030}})
  else{
   E.wall('render',0xc8bfb0,a-.02,b+.02,deck,7.55,zE,{holes:[[a+.35,b-1.6,deck+.85,7.0,.14],[b-1.25,b-.25,deck+.03,7.0,.14]]})
   E.window((a+b-1.25)/2,deck+1.93,b-a-1.95,2.15,zE,{frame:C.pvc,cols:3,rows:[.68]})
   E.window(b-.75,deck+1.44,1,2.82,zE,{frame:C.pvc,cols:1,rows:[.74],sill:false})
  }
  tubeLight(E,(a+b)/2,3.62,-.8);tubeLight(E,(a+b)/2,7.5,-.8)
 }
 // The bow ends 50 cm before the wing, the fascia runs on to the bank.
 sweep('cast',0xada594,[[-.3,7.52],[0,7.52],[0,eave],[-.3,eave]],B,front.L)
 sweep('cast',C.soffit,[[-shop-.1,7.55],[-.3,7.55],[-.3,7.8],[-shop-.1,7.8]],B,front.L)
 sweep('sheet',0x6d6a66,[[-.36,eave],[.05,eave],[.05,eave+.05],[-.36,eave+.05]],B,front.L)
 {const F=chord(B+.4,B+6.4),G=chord(B+6.8,B+12.8);awning(F,0,F.L,false);awning(G,0,G.L,false)}
 board('holiday',E,14.1,17.4,7.0,7.72,.12,.1);board('travel',E,18.0,21.1,deck+.18,deck+.9,-.02,.03,0x1f3f86)
 for(const x of [17.2,22.4,27.5])E.condenser(x,deck+.55,zE+.1)
 // Ribbed roof in seven strips with dark upstands (satellite and drone).
 {
  const depth=11.4;E.face('rib',0x85888a,[[-.2,eave-.05,-.36],[eL,eave-.05,-.36],[eL,eave+.12,-depth],[-.2,eave+.12,-depth]],{up:[0,1,0]})
  for(let i=1;i<7;i++)E.box('sheet',0x3c3b3c,eL*i/7,eave+.13,-depth/2-.2,.16,.22,depth-.5,flat)
  E.box('sheet',0x3c3b3c,eL-.08,eave+.13,-depth/2,.16,.24,depth,flat)
  for(const x of [13,23.4])E.lathe('sheet',0x6f6c66,x,eave,-6.2,[[.22,0],[.22,.7],[.3,.72],[.3,.8],[0,.86]],{sides:10})
 }
 {
  const F=kit.frame(edges[3].pt),L=edges[3].L;F.wall('render',0xb9b0a4,shop,L,low,eave,0,{holes:[[3.4,4.8,5.2,6.6],[7.4,8.8,5.2,6.6]]});for(const x of [4.1,8.1])F.window(x,5.9,1.4,1.4,0,{frame:C.pvc,cols:2})
  F.box('sheet',0x55535a,L/2,eave+.05,.0,L,.12,.18,flat)
  const G=kit.frame(edges[2].pt),M=edges[2].L,h=[],n=5
  for(let i=0;i<n;i++){const c=M*(i+.5)/n;h.push([c-1.1,c+1.1,5.1,6.8,.14]);h.push(i===2?[c-.8,c+.8,.02,2.5,.14]:[c-1.1,c+1.1,1.1,2.6,.14])}
  G.wall('render',0xb4aa9e,0,M,low,eave,0,{holes:h});for(const [a,b,c,d] of h)G.window((a+b)/2,(c+d)/2,b-a,d-c,0,{frame:c<.1?0x5a5957:C.pvc,cols:2,sill:c>.1})
  G.box('sheet',0x55535a,M/2,eave+.05,.02,M,.12,.18,flat);for(const x of [5.2,14.6,M-.4])G.downpipe(x,0,0,eave-.1,{color:0x6d6a66});for(const x of [7.4,17])G.condenser(x,4.1,0)
 }
 // ---------------------------------------------------------------- furniture
 const seats=[]
 function table(F,x,z,angle,y=deck){
  F.lathe('sheet',0x2c2b2a,x,y,z,[[.22,0],[.22,.03],[.03,.05],[.03,.7]],{sides:12});F.lathe('timber',0x6f5038,x,y,z,[[.34,.7],[.34,.735],[0,.736]],{sides:20})
  F.lathe('plain',0xf0ebe0,x+.12,y+.735,z+.05,[[.06,0],[.07,.012],[.035,.02],[.04,.075],[.036,.075],[.03,.03]],{sides:10,near:true});F.box('plain',0x3a2d25,x-.1,y+.8,z,.1,.12,.03,near)
  plan.beds.push([...at(F,x,z),.42])
  for(const k of [-1,1]){
   const u=x+k*.78
   for(const a of [-1,1])for(const b of [-1,1])F.box('sheet',0x292827,u+a*.19,y+.22,z+b*.19,.028,.44,.028,flat)
   F.box('plain',0x3a322c,u,y+.445,z,.44,.05,.44,{bevel:.012})
   for(const b of [-1,1])F.box('sheet',0x292827,u+k*.2,y+.66,z+b*.19,.028,.44,.028,flat);F.box('plain',0x3a322c,u+k*.205,y+.77,z,.035,.26,.42,{bevel:.01})
   plan.beds.push([...at(F,u,z),.4])
  }
 }
 const at=(F,x,z)=>{const p=F.pt(x,0,z);return [p[0],p[2]]}
 for(const [k,taken] of [[2.5,1],[7.3,1],[12.1,0]]){
  const s=g(k),F=chord(s-1,s+1);table(F,F.L/2,-.95)
  if(taken)for(const j of [-1,1]){const p=F.pt(F.L/2+j*.78,0,-.95),o=F.pt(0,0,0),e=F.pt(1,0,0),tx=e[0]-o[0],tz=e[2]-o[2];seats.push([p[0],plan.base+deck,p[2],Math.atan2(-j*tx,j*tz),.47])}
 }
 table(W,wing+3.75,-.95);table(W,wing+6.45,-.95)

 // ---------------------------------------------------------------- meshes
 const body=new T.Group(),detail=new T.Group()
 body.name='Monte / zgrada';detail.name='Monte / sitno'
 const parts=kit.finish(body,detail)
 // Its own copies of the finishes: the baked sky light still knows the old block,
 // with a gallery over the pavement, and would leave the new recesses black.
 // Every point here sees at least the sky a street wall sees; what lies deeper
 // is darkened in the vertex colours below.
 const scans={render:['plaster_white',.5,1],cast:['concrete_weathered',.6,1.4],slab:['paver_grey',.62,1],gravel:['gravel',1.1,.8],timber:['wood_painted',.5,1]}
 const relief={sheet:['metal_painted',.1,.6],rib:['roof_metal_seam',1.1,.72]},own=new Map()
 const mean={plaster_white:[.407,.366,.351],concrete_weathered:[.255,.233,.193],paver_grey:[.243,.202,.163],gravel:[.415,.396,.34],wood_painted:[.459,.384,.34]}
 function finish(key){
  if(own.has(key))return own.get(key)
  let m
  const pbr=city.pbr
  if(scans[key]&&pbr?.has?.(scans[key][0])){
   const [scan,n,scale]=scans[key],k=mean[scan];m=pbr.get(scan,{scale:scale*1.0013,normalScale:n,metalness:0,roughness:1});m.color.setRGB(1/k[0],1/k[1],1/k[2])
  }else if(relief[key]&&pbr?.has?.(relief[key][0])){const [scan,n,r]=relief[key];m=pbr.get(scan,{scale:1.0013,normalScale:n,metalness:0,roughness:r});m.map=null;m.color.set(0xffffff)}
  else if(key==='pane'||key==='light'||key==='wear'||key==='room')return kit.material(key)
  else m=new T.MeshStandardMaterial({roughness:key==='zinc'?.45:.7,metalness:key==='zinc'?1:0,name:'Monte '+key})
  m.vertexColors=true;own.set(key,openBow(m));return m
 }
 let triangles=0
 for(const {key,mesh} of parts){
  const m=finish(key);mesh.material=m;mesh.name='Monte / '+key+(mesh.parent===detail?' sitno':'');mesh.userData.street=true
  triangles+=mesh.geometry.index.count/3
  if(key==='pane'||key==='light')continue
  // Daylight that reaches a point under the galleries and the terrace.
  const p=mesh.geometry.attributes.position,c=mesh.geometry.attributes.color
  for(let i=0;i<p.count;i++){
   const y=p.getY(i),q=plan.front.where(p.getX(i),p.getZ(i)),d=-q[1]
   if(d<.12||d>12||y>11.7||q[0]<0)continue
   const inBow=q[0]>=A&&q[0]<=B,open=!inBow&&q[0]>wing&&plan.beside(p.getX(i),p.getZ(i))<.05
   if(!inBow&&!open&&d>shop+3||inBow&&d>cafe+3.2)continue
   let top
   if(y<deck-.02)top=open||inBow||q[0]>=wing-2.2?3.05:3.3
   else if(open)continue
   else if(inBow)top=y<7.76?6.6:11.58
   else top=q[0]>B?7.52:7.98
   const h=max(.02,top-y),seen=h/hypot(h,d),k=min(1,.3+.75*Math.pow(max(0,seen),.7)+(y>deck&&inBow&&y>7.8?.12:0))
   c.setXYZ(i,c.getX(i)*k,c.getY(i)*k,c.getZ(i)*k)
  }
 }
 function made(data,material,name){
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(data.p,3));geo.setAttribute('normal',new T.Float32BufferAttribute(data.n,3));geo.setAttribute('uv',new T.Float32BufferAttribute(data.uv,2));geo.setIndex(data.i);geo.computeBoundingSphere()
  const m=new T.Mesh(geo,material);m.name=name;m.userData.street=true;m.receiveShadow=true;body.add(m);triangles+=data.i.length/3;return m
 }
 const signMat=openBow(new T.MeshStandardMaterial({map:signs.map,roughness:.5,metalness:0,emissive:0xffffff,emissiveMap:signs.map,emissiveIntensity:.1,name:'Monte natpisi'}))
 made(sign,signMat,'Monte / natpisi')
 made(leaf,new T.MeshStandardMaterial({map:signs.map,alphaTest:.5,side:T.DoubleSide,roughness:.9,name:'Monte puzavica'}),'Monte / puzavica').castShadow=true
 for(const o of [...body.children,...detail.children])if(o.name.includes('pane'))o.renderOrder=2
 root.add(body,detail)
 return {body,detail,signMat,light:kit.material('light'),seats,triangles,frames:{W,E,chord,front:g}}
}
function openBow(m){
 const old=m.onBeforeCompile,key=m.customProgramCacheKey
 m.onBeforeCompile=function(shader,renderer){
  old?.call(this,shader,renderer)
  shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
 #ifdef ZV_SKYVIS
 {
  float bow=max(skyVis,.52+.4*max(wallNormal.y,0.)*step(5.,zvAbove));
  reflectedLight.indirectDiffuse*=(.13+.87*bow)/(.13+.87*skyVis);
  reflectedLight.indirectSpecular*=(.12+.88*max(specVis,bow))/(.12+.88*specVis);
  skyVis=bow;
 }
 #endif`)
 }
 m.customProgramCacheKey=function(){return key.call(this)+'|monteSky1'}
 return m
}
