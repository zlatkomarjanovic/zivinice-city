// Lower street of the Oslobođenja underpass: wing walls, footways and the garden wall of
// the first house. Reference: Drone.mp4 8:23 to 8:27. The film shows concrete walls with a
// level top and dark water stains along the street, paving from wall to wall, and a mown
// slope on the south-east side only. Bridge, clearances and lanes stay as they were
// (bridges.js). bridges.js asks wings() for the height of the bank behind the walls.
// Estimates: height of the walls, width of the footway, depth behind the abutments.
import {stationKit,noise} from './station-kit.js'
const {min,max,abs,hypot,ceil,floor,round,sin}=Math
const smooth=t=>{t=min(1,max(0,t));return t*t*(3-2*t)}
// The two ends of the deck (way 30755439) and the way of the lower street.
const SOUTH=[331.87,-343.21],NORTH=[320.36,-360.23],MIDDLE=[326.71,-350.86]
export const LEDGE=1.3 // was .49: the film shows 1.2 to 1.5 m between edge line and rail
const FROM=3431.26,TO=3451.82
export const LANE=2.5,KERB=.12,WALK=1.5

export function wings(D,ground,level){
 const on=(q,x,z)=>q.findIndex(p=>hypot(p[0]-x,p[1]-z)<.1)
 const way=D.roads.find(([k,,q])=>k==='road'&&on(q,293.64,-339.24)>=0&&on(q,349.27,-359.03)>=0)
 const street=way?.[2].slice(on(way[2],293.64,-339.24),on(way[2],349.27,-359.03)+1)
 if(!street||!spanned(D))return null
 const l=hypot(NORTH[0]-SOUTH[0],NORTH[1]-SOUTH[1]),d=[(NORTH[0]-SOUTH[0])/l,(NORTH[1]-SOUTH[1])/l],n=[-d[1],d[0]],out=4+LEDGE
 const corner=(p,k)=>[p[0]+n[0]*k*out,p[1]+n[1]*k*out]
 const line=(name,far,side,B,flat,fall,drop)=>{
  const A=corner(far?NORTH:SOUTH,side),L=hypot(B[0]-A[0],B[1]-A[1]),e=[(B[0]-A[0])/L,(B[1]-A[1])/L]
  // b counts metres behind the wall, away from the street
  let b=[-e[1],e[0]];if((b[0]*d[0]+b[1]*d[1])*(far?1:-1)<0)b=b.map(q=>-q)
  const s=far?TO:FROM,top=level(s)-drop,end=flat+fall
  const crest=al=>{
   const g=ground(A[0]+e[0]*max(0,al),A[1]+e[1]*max(0,al))
   return al<flat?top:top+(g+.45-top)*min(1,(al-flat)/fall)
  }
  return {name,far,side,A,e,b,flat,fall,end,top,crest}
 }
 const along=(p,k)=>[p[0]-.95*k,p[1]+.311*k]
 const list=[
  line('NW',true,-1,along(corner(NORTH,-1),10),9,4,2.3),
  line('NE',true,1,[336.15,-360.16],7.6,4.2,2.3),
  line('SW',false,-1,along(corner(SOUTH,-1),10),8,6,.8)
 ]
 const fence=[] // garden wall of the first house, filled in below
 const find=(x,z,s,side)=>s>FROM-42&&s<TO+42&&z> -590?list.find(w=>w.far===s>(FROM+TO)/2&&w.side===side):null
 const local=(w,x,z)=>{const a=x-w.A[0],c=z-w.A[1];return [a*w.e[0]+c*w.e[1],a*w.b[0]+c*w.b[1]]}
 // Height of the bank above the ground. full is the bank without the opening.
 function bank(w,x,z,full){
  const [al,b]=local(w,x,z)
  if(b<=0)return 0
  const foot=al>w.end?0:max(0,w.crest(al)-ground(x,z))
  return foot+(full-foot)*smooth(b/(w.far?6.5:3))
 }
 // Vertices of the embankment mesh: the row before the wall moves onto its back.
 function fit(w,x,z){
  const b=local(w,x,z)[1]
  if(b>.02)return [x,z,false]
  return [x+w.b[0]*(.02-b),z+w.b[1]*(.02-b),b< -3.6]
 }
 function blocked(x,z){
  if(abs(x-MIDDLE[0])>30||abs(z-MIDDLE[1])>30)return false
  for(const [a,c,ex,ez,l] of fence){const t=(x-a)*ex+(z-c)*ez;if(t>-.2&&t<l+.2&&abs((x-a)*ez-(z-c)*ex)<.42)return true}
  return list.some(w=>{const [al,b]=local(w,x,z);return al>.2&&al<w.end&&abs(b+.12)<.42})
 }
 // Beside the abutments the mesh would reach into the opening, under the ledge of the deck.
 const inner=(a,s)=>a<4.6&&s>FROM-2.4&&s<TO+2.4
 const near=(x,z)=>{let m=9;for(const w of list){const [al,b]=local(w,x,z);if(al> -4&&al<w.end+3&&b> -.5)m=min(m,b)}return m}
 return {list,street,find,local,bank,fit,blocked,near,inner,fence,d,n,corner}
}
const spanned=D=>D.roads.some(([k,w,q,,b])=>b&&w===8&&hypot(q[0][0]-SOUTH[0],q[0][1]-SOUTH[1])<.1)

export function underpass(city,W){
 const {T,ground,mats={},chunks=[]}=city,root=new T.Group();root.name='Podvožnjak Oslobođenja'
 root.position.set(MIDDLE[0],0,MIDDLE[1])
 const K=stationKit(city,root,'Podvožnjak'),{face,box,bar,detail}=K,ox=MIDDLE[0],oz=MIDDLE[1]
 const g=(x,z)=>ground(x,z),P=(x,z,y)=>[x-ox,oz-z,y]
 // ---- frame of the lower street ----------------------------------------------------------
 const pts=W.street,len=[0]
 for(let j=1;j<pts.length;j++)len.push(len.at(-1)+hypot(pts[j][0]-pts[j-1][0],pts[j][1]-pts[j-1][1]))
 const dirs=pts.slice(1).map((p,j)=>[(p[0]-pts[j][0])/(len[j+1]-len[j]),(p[1]-pts[j][1])/(len[j+1]-len[j])])
 // q metres to the side of the axis, positive to the north
 function at(t,q){
  let j=0;while(j<dirs.length-1&&t>len[j+1])j++
  const [a,b]=dirs[j],s=t-len[j],p=[pts[j][0]+a*s,pts[j][1]+b*s]
  // round the mitre at the two bends
  let nx=b,nz=-a
  for(const k of [j,j+1])if(k>0&&k<dirs.length){
   const r=t-len[k]
   if(abs(r)<4){const m=.5+r/8,A=dirs[k-1],B=dirs[k],x=A[0]+(B[0]-A[0])*m,z=A[1]+(B[1]-A[1])*m,h=hypot(x,z);nx=z/h;nz=-x/h}
  }
  return [p[0]+nx*q,p[1]+nz*q]
 }
 const T0=5,T1=len.at(-1)-5.5,steps=ceil((T1-T0)/1)
 // Ends of the paving behind the footway: the walls and the abutments between them.
 const wall=name=>{const w=W.list.find(q=>q.name===name);return [w.A[0]+w.e[0]*w.end,w.A[1]+w.e[1]*w.end]}
 const [nw,ne,sw]=['NW','NE','SW'].map(wall),c=W.corner
 const NB=[nw,c(NORTH,-1),c(NORTH,1),ne],SB=[sw,c(SOUTH,-1),c(SOUTH,1),[c(SOUTH,1)[0]+2.4,c(SOUTH,1)[1]-2.6]]
 function reach(t,k,chain){
  const a=at(t,0),b=at(t,k),dx=b[0]-a[0],dz=b[1]-a[1]
  let best=0
  for(let j=1;j<chain.length;j++){
   const [p,q]=[chain[j-1],chain[j]],ex=q[0]-p[0],ez=q[1]-p[1],D=dx*ez-dz*ex
   if(abs(D)<1e-6)continue
   const r=((p[0]-a[0])*ez-(p[1]-a[1])*ex)/D,s=((p[0]-a[0])*dz-(p[1]-a[1])*dx)/D
   if(r>0&&s>=0&&s<=1)best=max(best,r)
  }
  return best
 }
 const proxy=[]
 // One strip of paving between two offsets; it is also handed to the walking surface.
 function strip(key,tone,t0,t1,k,q0,q1,y0,y1,far0=q0,far1=q1){
  const a=at(t0,k*q0),b=at(t1,k*far0),e=at(t1,k*far1),f=at(t0,k*q1)
  const v=[[a,y0],[b,y0],[e,y1],[f,y1]].map(([p,y])=>P(...p,g(...p)+y))
  face(key,tone,v,[0,0,1],{uv:p=>[p[0],p[1]]})
  proxy.push(v)
 }
 for(const k of [-1,1])for(let j=0;j<steps;j++){
  const t0=T0+(T1-T0)*j/steps,t1=T0+(T1-T0)*(j+1)/steps,o=.92+.1*noise(j,k)
  const drop=t=>1-.8*smooth(1-min(t-T0,T1-t)/1.6)
  const h0=.135+KERB*drop(t0),h1=.135+KERB*drop(t1),in0=LANE+.75
  const grey=(c,m=o)=>{const q=[c>>16,(c>>8)&255,c&255].map(v=>min(255,round(v*m)));return q[0]*65536+q[1]*256+q[2]}
  strip('asph',grey(0x77736d),t0,t1,k,LANE-.12,in0,.15,.142)
  // kerb: face, rounded edge, top
  const kerb=(q0,y0,q1,y1,c)=>{
   const v=[[t0,q0,y0?h0-y0:.05],[t1,q0,y0?h1-y0:.05],[t1,q1,h1-y1],[t0,q1,h0-y1]].map(([t,q,y])=>{const p=at(t,k*q);return P(...p,g(...p)+y)})
   const m=at(t0,k),n=at(t0,0),s=[-(m[0]-n[0]),m[1]-n[1]]
   face('conc',c,v,q0===q1?[s[0],s[1],0]:[s[0]*.3,s[1]*.3,1])
  }
  const kc=grey(0xa9a69d,.9+.16*noise(j,7,k))
  kerb(in0,0,in0,.03,kc);kerb(in0,.03,in0+.03,0,kc);strip('conc',kc,t0,t1,k,in0+.03,in0+.15,h0,h1===h0?h0:h0)
  detail(()=>{const p=at(t0,k*(in0-.004)),q=at(t0,k*(in0+.15));bar('conc',0x55534e,P(...p,g(...p)+h0-.02),P(...q,g(...q)+h0-.001),.004,4,.004,false)})
  // slabs of the footway, three to a metre and a half
  for(let i=0;i<2;i++){
   const a=in0+.15+WALK*i/2,b=in0+.15+WALK*(i+1)/2
   strip('conc',grey(0x9b978e,.88+.2*noise(j*2+i,k,5)),t0,t1,k,a+.006,b-.006,h0-.004,h0-.004)
  }
  strip('conc',0x55524c,t0,t1,k,in0+.15,in0+.15+WALK,h0-.012,h0-.012)
  const back=in0+.15+WALK,r0=reach(t0,k,k>0?NB:SB),r1=reach(t1,k,k>0?NB:SB)
  if(max(r0,r1)>back+.1){
   const m=max(1,ceil((max(r0,r1)-back)/1.4)),y=.247
   for(let i=0;i<m;i++){
    const q=(r,i)=>back+max(0,r+.05-back)*i/m,dark=.8+.14*noise(floor(j/3),i,k)-(i===m-1?.12:0)
    strip('asph',grey(0x7f7a72,dark),t0,t1,k,q(r0,i),q(r0,i+1),y,y,q(r1,i),q(r1,i+1))
   }
  }
  if(min(r0,r1)<back+.1){
   // back edge towards the grass
   const a=at(t0,k*back),b=at(t1,k*back),i=at(t0,0),o=at(t0,k)
   face('conc',0x7d7a73,[P(...a,g(...a)-.15),P(...b,g(...b)-.15),P(...b,g(...b)+h1),P(...a,g(...a)+h0)],[o[0]-i[0],-(o[1]-i[1]),0])
  }
 }
 // ---- wing walls -----------------------------------------------------------------------------
 const TH=.32
 for(const w of W.list){
  const Q=(al,b,y)=>P(w.A[0]+w.e[0]*al+w.b[0]*b,w.A[1]+w.e[1]*al+w.b[1]*b,y),front=[-w.b[0],w.b[1],0],back=front.map(q=>-q),run=[w.e[0],-w.e[1],0]
  const low=al=>{const x=w.A[0]+w.e[0]*al,z=w.A[1]+w.e[1]*al;return g(x,z)},cells=ceil(w.end/.5),F=-TH
  // Rain runs from the crest and dries in tongues, the foot stays wet.
  const stain=(al,y)=>{
   const top=w.crest(al)+.1,h=max(.3,top-low(al)),d=(top-y)/h
   const n=floor(al/1.1),f=al/1.1-n,v=noise(n,w.end,2)+(noise(n+1,w.end,2)-noise(n,w.end,2))*smooth(f)
   const tongue=smooth((.25+.75*v-d)/.3)*.42*v,foot=smooth((d-.62)/.35)*.38
   return max(.3,1-tongue-foot-.06*sin(al*7.3))
  }
  for(let j=0;j<cells;j++){
   const a=w.end*j/cells,b=w.end*(j+1)/cells,rows=6
   for(let i=0;i<rows;i++){
    const y=(al,i)=>{const lo=low(al)-.4,hi=w.crest(al)+.1;return lo+(hi-lo)*i/rows}
    const v=[[a,y(a,i)],[b,y(b,i)],[b,y(b,i+1)],[a,y(a,i+1)]]
    face('cast',0x9a978f,v.map(([al,Y])=>Q(al,F,Y)),front,{shade:v.map(([al,Y])=>stain(al,Y))})
   }
   const A=w.crest(a)+.1,B=w.crest(b)+.1
   // coping with a drip edge
   const o=F-.055,i=.1
   face('conc',0xa7a49b,[Q(a,o,A+.11),Q(b,o,B+.11),Q(b,i,B+.11),Q(a,i,A+.11)],[0,0,1])
   face('conc',0x9c998f,[Q(a,o,A),Q(b,o,B),Q(b,o,B+.11),Q(a,o,A+.11)],front)
   face('conc',0x55534e,[Q(a,o,A),Q(b,o,B),Q(b,F,B),Q(a,F,A)],[0,0,-1])
   face('conc',0x9c998f,[Q(a,i,A-.5),Q(b,i,B-.5),Q(b,i,B+.11),Q(a,i,A+.11)],back)
  }
  for(let al=3;al<w.end-1;al+=3)bar('conc',0x4b4a46,Q(al,F,low(al)),Q(al,F,w.crest(al)+.08),.011,4,.011,false)
  detail(()=>{
   for(let al=1.4;al<w.end-1.5;al+=2.2){
    const y=low(al)+.75;bar('flat',0x23211f,Q(al,F+.02,y),Q(al,F-.035,y),.045,8)
    face('cast',0x6d6a63,[Q(al-.03,F-.004,y-.05),Q(al+.03,F-.004,y-.05),Q(al+.05,F-.004,y-.42),Q(al-.03,F-.004,y-.5)],front)
   }
  })
  const e=w.end,y=low(e),top=w.crest(e)+.21
  // The wall stops at a block of concrete, as beside the parked cars in the film.
  const r=[Q(e+.55,-.1,0),run]
  box('conc',0xa3a097,r[0][0],r[0][1],y-.5,1.1,.72,top-y+.5,{r:Math.atan2(run[1],run[0])})
 }
 // ---- garden wall with white pickets at the first house -------------------------------------------
 {
  const q=5.62,last=dirs.length-1,t0=len[last]+(336.9-pts[last][0]-dirs[last][1]*q)/dirs[last][0],t1=len.at(-1)+1.6,bays=round((t1-t0)/2.9)
  const e=dirs.at(-1),R=Math.atan2(-e[1],e[0]),o=at(t1-3,0),i=at(t1-3,1),N=[i[0]-o[0],-(i[1]-o[1]),0],S=N.map(v=>-v)
  {const a=at(t0,q),b=at(t1,q),l=hypot(b[0]-a[0],b[1]-a[1]);W.fence.push([...a,(b[0]-a[0])/l,(b[1]-a[1])/l,l])}
  for(let j=0;j<=bays;j++){
   const t=t0+(t1-t0)*j/bays,p=at(t,q),y=g(...p),c=P(...p,0)
   box('conc',0xaaa294,c[0],c[1],y-.3,.36,.36,1.75,{r:R});box('conc',0xc1bbad,c[0],c[1],y+1.45,.46,.46,.07,{r:R,open:''})
   if(j===bays)break
   const gate=j===2,u=t+(t1-t0)/bays,m=at((t+u)/2,q),M=P(...m,0),L=(u-t)-.34
   const low=g(...m),pt=(al,d,Y)=>[M[0]+e[0]*al+N[0]*d,M[1]-e[1]*al+N[1]*d,low+Y]
   if(gate){
    // two white leaves in front of the porch of the house
    for(const k of [-1,1]){
     for(const Y of [.12,.52,.98])bar('timber',0xdedbd3,pt(k*.03,0,Y),pt(k*(L/2-.03),0,Y),.022,4,.022,false)
     for(let i=0;i<10;i++){const a=k*(.07+i*(L/2-.13)/9),h=1.05+.2*(1-abs(a)*2/L);for(const s of [-1,1])face('timber',0xeceae4,[pt(a-.034,s*.03,.07),pt(a+.034,s*.03,.07),pt(a+.034,s*.03,h),pt(a,s*.03,h+.04),pt(a-.034,s*.03,h)],N.map(v=>v*s))}
    }
    continue
   }
   box('conc',0x99917f,M[0],M[1],low-.35,L,.26,1.05,{r:R});box('conc',0xc1bbad,M[0],M[1],low+.7,L,.36,.06,{r:R,open:''})
   detail(()=>{
    // stones of the facing, each stands a little proud of the bed
    for(let r=0;r<4;r++){
     let a=-L/2+.01,n=0
     while(a<L/2-.05){
      const l=min(L/2-.01-a,.2+.26*noise(j*7+r,n,1)),k=.016+.03*noise(n,r,j),y0=.02+r*.168,y1=y0+.15,z=[0x9f9686,0x8a8274,0xada390,0x7c766b,0x988d7a][floor(noise(n,j,r)*5)]
      const f=(x,Y,d)=>pt(x,-(.13+d),Y)
      const O=[f(a,y0,0),f(a+l-.018,y0,0),f(a+l-.018,y1,0),f(a,y1,0)],I=[f(a+.02,y0+.018,k),f(a+l-.038,y0+.018,k),f(a+l-.038,y1-.018,k),f(a+.02,y1-.018,k)]
      if(l>.09){face('conc',z,I,S);for(let c=0;c<4;c++){const d=(c+1)%4,mid=[(a+l/2),(y0+y1)/2],w=[[0,-1],[1,0],[0,1],[-1,0]][c];face('conc',z,[O[c],O[d],I[d],I[c]],[S[0]*.6+e[0]*w[0],S[1]*.6-e[1]*w[0],w[1]],{shade:[.7,.7,1,1]})}}
      a+=l;n++
     }
    }
   })
   // pickets under an arch, on two rails
   const arch=al=>.98+.34*(1-(2*al/L)**2)
   for(const Y of [.86,1.08])bar('timber',0xe6e4de,pt(-L/2,0,Y),pt(L/2,0,Y),.018,4,.018,false)
   const n=round(L/.13)
   for(let i=0;i<n;i++){
    const al=-L/2+(i+.5)*L/n,h=arch(al),a=al-.032,b=al+.032
    for(const s of [-1,1])face('timber',0xf0eee8,[pt(a,s*.03,.79),pt(b,s*.03,.79),pt(b,s*.03,h),pt(al,s*.03,h+.04),pt(a,s*.03,h)],N.map(v=>v*s))
   }
  }
 }
 K.commit()
 // Shoes and grass read the paved triangles from the list of chunks (nature.js grassMask).
 // The copy is never drawn, userData.replaced keeps it out of the cooked tiles.
 const pos=[]
 for(const v of proxy)for(const k of [0,1,2,0,2,3])pos.push(v[k][0]+ox,v[k][2],oz-v[k][1])
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(pos.length/3*2),2))
 geo.computeVertexNormals();geo.computeBoundingSphere()
 const copy=new T.Mesh(geo,mats.path);copy.name='Podvožnjak, hodna ploha';copy.visible=false;copy.userData.replaced=true
 chunks.push([copy,geo.boundingSphere,false])
 return {root,close:K.close}
}
