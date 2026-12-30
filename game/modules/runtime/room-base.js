// Shapes for rooms: a frame at a wall, boxes, soft boxes, tubes and drawn letters. Everything
// goes into a mesher of engine/tile-cut.js. rooms.js (houses), room-sets.js (schools, shops and
// the rest) and room-enter.js (rooms to walk into) use it. Pure, Node can run it.
const {min,max}=Math
export const seeded=text=>{
 let h=2166136261;for(const c of String(text))h=Math.imul(h^c.charCodeAt(0),16777619)
 return ()=>{h=h+0x6d2b79f5|0;let t=Math.imul(h^h>>>15,1|h);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}
}
export const ONE=[128,128,128],tone=k=>[128*k|0,128*k|0,128*k|0]
export function frame(c,y=c.y){return axes([c.x,y,c.z],[c.nz,0,-c.nx],[c.nx,0,c.nz])}
export function axes(o,A,D){return {o,A,D,P:(a,y,d)=>[o[0]+a*A[0]+d*D[0],o[1]+y,o[2]+a*A[2]+d*D[2]],N:(a,y,d)=>[a*A[0]+d*D[0],y,a*A[2]+d*D[2]]}}
// A frame at another place, turned by quarters: 0 back to the far wall, 1 back to the left
// one, -1 back to the right one, 2 back to the street.
export function sub(F,a,y,d,quarter=0,by=0){
 const w=quarter*Math.PI/2+by,s=Math.sin(w),c=Math.cos(w)
 const G=axes(F.P(a,y,d),[0,1,2].map(k=>c*F.A[k]+s*F.D[k]),[0,1,2].map(k=>c*F.D[k]-s*F.A[k]));G.lift=(F.lift||0)+y;return G
}
export function box(m,F,a0,a1,y0,y1,d0,d1,mid,tint=ONE,open=130,skip=''){
 // Behind a window nobody sees the underside of a shelf, the top of a cupboard or the back at the wall.
 if(m.lite&&F.lift!==undefined)skip+=(F.lift+y0<1.2?'U':'')+(F.lift+y1>1.9&&!mid.top?'T':'')+(F.wall&&d1>-.06?'B':'')
 const P=F.P,side=mid.side||mid,q=(k,a,b,c,d,n)=>{if(!skip.includes(k))m.quad(a,b,c,d,n,tint,open)}
 q('R',P(a1,y0,d1),P(a1,y0,d0),P(a1,y1,d0),P(a1,y1,d1),side)
 q('L',P(a0,y0,d0),P(a0,y0,d1),P(a0,y1,d1),P(a0,y1,d0),side)
 q('B',P(a0,y0,d1),P(a1,y0,d1),P(a1,y1,d1),P(a0,y1,d1),side)
 q('F',P(a1,y0,d0),P(a0,y0,d0),P(a0,y1,d0),P(a1,y1,d0),mid.front||side)
 q('T',P(a0,y1,d1),P(a1,y1,d1),P(a1,y1,d0),P(a0,y1,d0),mid.top||side)
 q('U',P(a0,y0,d0),P(a1,y0,d0),P(a1,y0,d1),P(a0,y0,d1),mid.under||side)
}
// A box with rounded edges: two rings of chamfer with normals that run over the edge.
// A mesher with lite set makes the same piece cheaper: plain boxes, tubes of few sides. The rooms
// behind shop windows are made so (room-window.js), a room to walk into keeps the round edges.
export function soft(m,F,a0,a1,y0,y1,d0,d1,r,mid,tint=ONE,open=130){
 if(m.lite)return box(m,F,a0,a1,y0,y1,d0,d1,mid,tint,open,'')
 const c=[(a0+a1)/2,(y0+y1)/2,(d0+d1)/2],h=[(a1-a0)/2,(y1-y0)/2,(d1-d0)/2];r=Math.min(r,h[0]*.98,h[1]*.98,h[2]*.98)
 const point=(s,n)=>{const l=Math.hypot(...n);const v=[0,1,2].map(k=>c[k]+s[k]*(h[k]-r)+n[k]/l*r);return {p:F.P(...v),n:F.N(...n.map(q=>q/l))}}
 const put=(...v)=>{for(let k=2;k<v.length;k++){const t=[v[0],v[k-1],v[k]];m.face(t[0].p,t[1].p,t[2].p,mid,tint,open,[t[0].n,t[1].n,t[2].n])}}
 // Every side is a grid: flat middle, then a bent strip to the neighbour on each side.
 const S=[-1,1]
 for(let k=0;k<3;k++)for(const s of S){
  const u=(k+1)%3,v=(k+2)%3,at=(i,j)=>{
   // i, j run over -2..2: beyond 1 lies the half of the round edge that belongs to this side
   const sg=[0,0,0],n=[0,0,0];sg[k]=s;n[k]=s
   sg[u]=i<0?-1:1;sg[v]=j<0?-1:1;if(Math.abs(i)>1)n[u]=sg[u]*.9999;if(Math.abs(j)>1)n[v]=sg[v]*.9999
   return point(sg,n)
  }
  const L=[-2,-1,1,2]
  for(let i=0;i<3;i++)for(let j=0;j<3;j++){
   const q=[at(L[i],L[j]),at(L[i+1],L[j]),at(L[i+1],L[j+1]),at(L[i],L[j+1])]
   s>0?put(...q):put(q[0],q[3],q[2],q[1])
  }
 }
}
export function tube(m,F,a,y0,y1,d,r,mid,tint=ONE,open=130,r1=r,n=14){
 if(m.lite)n=min(n,max(r,r1)<.02?3:max(r,r1)<.07?5:max(r,r1)<.16?7:max(r,r1)<.24?9:12)
 for(let k=0;k<n;k++){
  const p=k/n*2*Math.PI,q=(k+1)/n*2*Math.PI,x=Math.sin(p),z=Math.cos(p),u=Math.sin(q),w=Math.cos(q)
  const A=F.P(a+x*r,y0,d+z*r),B=F.P(a+u*r,y0,d+w*r),C=F.P(a+u*r1,y1,d+w*r1),D=F.P(a+x*r1,y1,d+z*r1),N=F.N(x,0,z),M=F.N(u,0,w)
  m.face(A,B,C,mid,tint,open,[N,M,M]);m.face(A,C,D,mid,tint,open,[N,M,N])
  if(!m.lite||max(r,r1)>.02&&!(F.lift+y1>1.9))m.face(F.P(a,y1,d),D,C,mid,tint,open)
  if(!m.lite||(F.lift||0)+y0>1.2&&r>.02)m.face(F.P(a,y0,d),B,A,mid,tint,open)
 }
}

export const pick=(l,r)=>l[Math.floor(r()*l.length)]

// ---- letters: strokes on a field of 4 by 6, so a sign needs no picture ----
const GLYPH={A:'0,0 2,6 4,0|.8,2.2 3.2,2.2',B:'0,0 0,6 2.6,6 3.5,5.3 3.5,3.9 2.6,3.2 0,3.2|2.6,3.2 3.9,2.5 3.9,.8 2.8,0 0,0',C:'3.9,4.9 2.9,6 1.1,6 0,4.6 0,1.4 1.1,0 2.9,0 3.9,1.1',D:'0,0 0,6 2.2,6 3.9,4.6 3.9,1.4 2.2,0 0,0',E:'3.6,6 0,6 0,0 3.6,0|0,3.1 3,3.1',F:'3.6,6 0,6 0,0|0,3.1 3,3.1',G:'3.9,4.9 2.9,6 1.1,6 0,4.6 0,1.4 1.1,0 2.9,0 3.9,1.1 3.9,2.8 2.3,2.8',H:'0,0 0,6|4,0 4,6|0,3.1 4,3.1',I:'2,0 2,6',J:'3,6 3,1.3 2.2,0 1,0 .2,1.2',K:'0,0 0,6|3.8,6 0,2.6|1.4,3.8 3.9,0',L:'0,6 0,0 3.4,0',M:'0,0 0,6 2,2.2 4,6 4,0',N:'0,0 0,6 4,0 4,6',O:'1.1,0 0,1.4 0,4.6 1.1,6 2.9,6 4,4.6 4,1.4 2.9,0 1.1,0',P:'0,0 0,6 2.8,6 3.8,5.2 3.8,3.6 2.8,2.8 0,2.8',R:'0,0 0,6 2.8,6 3.8,5.2 3.8,3.7 2.8,3 0,3|2.2,3 3.9,0',S:'3.7,5.1 2.8,6 1,6 .1,5 .4,3.7 3.4,2.5 3.9,1.2 2.9,0 1,0 0,1',T:'2,0 2,6|0,6 4,6',U:'0,6 0,1.4 1.1,0 2.9,0 4,1.4 4,6',V:'0,6 2,0 4,6',Z:'.1,6 3.9,6 0,0 4,0',W:'0,6 1,0 2,4 3,0 4,6',Y:'0,6 2,3 4,6|2,3 2,0',X:'0,0 4,6|0,6 4,0',Q:'1.1,0 0,1.4 0,4.6 1.1,6 2.9,6 4,4.6 4,1.4 2.9,0 1.1,0|2.6,1.4 4,-.3',
 0:'1.1,0 0,1.4 0,4.6 1.1,6 2.9,6 4,4.6 4,1.4 2.9,0 1.1,0',1:'.8,4.8 2.2,6 2.2,0',2:'.1,4.8 1.1,6 2.9,6 3.9,4.8 3.7,3.6 0,0 4,0',3:'.2,5.2 1.2,6 2.9,6 3.7,5.1 3.4,3.6 2,3.2|3.4,3 3.9,1.4 2.9,0 1.1,0 0,.9',4:'3,0 3,6 0,1.8 4,1.8',5:'3.6,6 .5,6 .2,3.3 2.6,3.7 3.9,2.6 3.8,1 2.7,0 1,0 0,.8',6:'3.4,5.6 2.4,6 1,5.4 0,3.4 0,1.4 1.1,0 2.9,0 4,1.3 3.6,3 2.4,3.6 .3,2.8',7:'0,6 4,6 1.5,0',8:'2,3.2 .5,4 .5,5.2 1.4,6 2.6,6 3.5,5.2 3.5,4 2,3.2 0,2 0,.9 1.2,0 2.8,0 4,.9 4,2 2,3.2',9:'.6,.4 1.6,0 3,.6 4,2.6 4,4.6 2.9,6 1.1,6 0,4.7 .4,3 1.6,2.4 3.7,3.2',
 '.':'1.8,0 2.2,0','\u00b7':'1.8,3 2.2,3',',':'2.1,.3 1.6,-.9','-':'.8,2.8 3.2,2.8','+':'.4,3 3.6,3|2,1.4 2,4.6',':':'1.8,1 2.2,1|1.8,4 2.2,4','/':'.4,0 3.6,6'}
const HOOK={'\u010c':['C','v'],'\u0106':['C',"'"],'\u0160':['S','v'],'\u017d':['Z','v'],'\u0110':['D','-']}
export const widthOf=(text,h)=>[...text].reduce((w,c)=>w+(c===' '?2.6:c==='I'||c==='1'?3.4:/[.,:\u00b7]/.test(c)?2.4:5.4),0)*h/6
// Seen from inside the frame, a grows to the left, so the letters run towards smaller a.
// Letters of height h, centred on a, foot at y, standing just in front of d. heavy is the width of a stroke.
export function text(m,F,string,a,y,d,h,mid='plain_dark',tint=ONE,open=160,heavy=.15){
 const k=h/6,w=heavy*h/2;let x=a-widthOf(string,h)/2+.7*k
 const stroke=(p,q)=>{const u=q[0]-p[0],v=q[1]-p[1],l=Math.hypot(u,v)||1,s=u/l*w*.55,t=v/l*w*.55,n=-v/l*w,o=u/l*w,A=[p[0]-s,p[1]-t],B=[q[0]+s,q[1]+t]
  m.quad(F.P(2*a-A[0]+n,A[1]-o,d),F.P(2*a-B[0]+n,B[1]-o,d),F.P(2*a-B[0]-n,B[1]+o,d),F.P(2*a-A[0]-n,A[1]+o,d),mid,tint,open)}
 for(let c of string.toUpperCase()){
  let hat='';if(HOOK[c])[c,hat]=HOOK[c]
  const g=GLYPH[c],step=(c===' '?2.6:c==='I'||c==='1'?3.4:/[.,:\u00b7]/.test(c)?2.4:5.4)*k,shift=c==='I'?-1.0:/[.,:\u00b7]/.test(c)?-1.2:0
  if(g)for(const part of g.split('|')){const p=part.split(' ').map(q=>q.split(',').map(Number)).map(([u,v])=>[x+(u+shift)*k,y+v*k]);for(let i=1;i<p.length;i++)stroke(p[i-1],p[i])}
  const at=(u,v)=>[x+u*k,y+v*k]
  if(hat==='v'){stroke(at(.9,8.1),at(2,6.9));stroke(at(2,6.9),at(3.1,8.1))}else if(hat==="'")stroke(at(1.6,6.9),at(2.9,8.2));else if(hat==='-')stroke(at(-.8,3.1),at(1.7,3.1))
  x+=step
 }
}
