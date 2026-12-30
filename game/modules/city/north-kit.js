// Parts for the roadside in the north of the town (limex-underpass.js, limex.js,
// markanova-stop.js), drawn with station-kit.js. A point is [u,v,y] with u east, v north and
// y up, all in metres and measured from the origin of the place.
import {noise} from './station-kit.js'
const {abs,hypot,min,max,floor,ceil,round,sin,cos,PI}=Math
export const mixTone=(c,m)=>{const q=[c>>16,(c>>8)&255,c&255].map(v=>min(255,max(0,round(v*m))));return q[0]*65536+q[1]*256+q[2]}
export const smooth=t=>{t=min(1,max(0,t));return t*t*(3-2*t)}

// Line through points with round corners: radius r at every inner point (or a list of radii).
export function rounded(points,r=4,step=.35){
 const out=[points[0]]
 for(let i=1;i<points.length-1;i++){
  const [a,b,c]=[points[i-1],points[i],points[i+1]],R=Array.isArray(r)?r[i-1]:r
  const u=[a[0]-b[0],a[1]-b[1]],v=[c[0]-b[0],c[1]-b[1]],lu=hypot(...u),lv=hypot(...v)
  const A=[u[0]/lu,u[1]/lu],B=[v[0]/lv,v[1]/lv],dot=max(-1,min(1,A[0]*B[0]+A[1]*B[1])),half=Math.acos(dot)/2
  if(!R||half>PI/2-.02){out.push(b);continue}
  const back=min(R/Math.tan(half),lu*.49,lv*.49),rad=back*Math.tan(half),mid=[A[0]+B[0],A[1]+B[1]],lm=hypot(...mid),d=rad/sin(half)
  const m=[b[0]+mid[0]/lm*d,b[1]+mid[1]/lm*d],p=[b[0]+A[0]*back,b[1]+A[1]*back],q=[b[0]+B[0]*back,b[1]+B[1]*back]
  let w0=Math.atan2(p[1]-m[1],p[0]-m[0]),w1=Math.atan2(q[1]-m[1],q[0]-m[0]),dw=w1-w0
  while(dw>PI)dw-=2*PI;while(dw<-PI)dw+=2*PI
  const n=max(2,ceil(abs(dw)*rad/step))
  for(let k=0;k<=n;k++)out.push([m[0]+cos(w0+dw*k/n)*rad,m[1]+sin(w0+dw*k/n)*rad])
 }
 out.push(points.at(-1))
 return out
}
// The same line cut into pieces of at most step metres, with the direction and the length so far.
export function dense(points,step=1){
 const out=[];let s=0
 for(let i=1;i<points.length;i++){
  const [a,b]=points[i-1],[c,d]=points[i],l=hypot(c-a,d-b);if(l<1e-4)continue
  const n=max(1,ceil(l/step))
  for(let k=out.length?1:0;k<=n;k++)out.push({x:a+(c-a)*k/n,y:b+(d-b)*k/n,s:s+l*k/n,ex:(c-a)/l,ey:(d-b)/l})
  s+=l
 }
 // left normal, turned half way at a bend
 out.forEach((p,i)=>{const a=out[max(0,i-1)],b=out[min(out.length-1,i+1)],l=hypot(b.x-a.x,b.y-a.y)||1;p.nx=-(b.y-a.y)/l;p.ny=(b.x-a.x)/l})
 return out
}

export function northKit(K,g){
 const {face,box,bar,detail}=K
 // Strip along a line between two distances to its left (negative: to its right).
 // y0, y1 are heights above the ground, numbers or functions of the length s.
 function strip(key,color,line,q0,q1,y0,y1=y0,{shade=null,tone=null}={}){
  const F=v=>typeof v==='function'?v:()=>v,Y0=F(y0),Y1=F(y1),Q0=F(q0),Q1=F(q1),list=[]
  for(let i=1;i<line.length;i++){
   const a=line[i-1],b=line[i],P=(p,q,h)=>{const x=p.x+p.nx*q,y=p.y+p.ny*q;return [x,y,g(x,y)+h]}
   const v=[P(a,Q0(a.s),Y0(a.s)),P(b,Q0(b.s),Y0(b.s)),P(b,Q1(b.s),Y1(b.s)),P(a,Q1(a.s),Y1(a.s))]
   face(key,tone?tone(a.s,i):color,v,[0,0,1],{uv:p=>[p[0],p[1]],shade:shade?shade(a.s,b.s):null});list.push(v)
  }
  return list
 }
 // Row of kerbstones: the face stands on the line, the stone lies to its left. h(s) is the height
 // over the ground, low places are drops for cars and wheelchairs.
 function kerb(line,h=.13,{w=.13,base=.13,color=0xa9a69d,stone=1,seed=1}={}){
  const H=typeof h==='function'?h:()=>h
  for(let i=1;i<line.length;i++){
   const a=line[i-1],b=line[i],c=mixTone(color,.9+.16*noise(floor(a.s/stone),seed,4)),r=.022
   const P=(p,q,y)=>{const x=p.x+p.nx*q,z=p.y+p.ny*q;return [x,z,g(x,z)+base+y]},ha=H(a.s),hb=H(b.s),out=[-a.nx,-a.ny,0]
   face('conc',c,[P(a,0,-.16),P(b,0,-.16),P(b,0,hb-r),P(a,0,ha-r)],out)
   face('conc',mixTone(c,1.06),[P(a,0,ha-r),P(b,0,hb-r),P(b,r,hb),P(a,r,ha)],[out[0],out[1],1])
   face('conc',c,[P(a,r,ha),P(b,r,hb),P(b,w,hb),P(a,w,ha)],[0,0,1])
   face('conc',mixTone(c,.8),[P(a,w,ha),P(b,w,hb),P(b,w,-.16),P(a,w,-.16)],[a.nx,a.ny,0])
   if(floor(a.s/stone)!==floor(b.s/stone))detail(()=>{bar('conc',0x55534e,P(b,-.001,-.02),P(b,-.001,hb-r),.004,4,.004,false);bar('conc',0x55534e,P(b,r,hb),P(b,w,hb),.004,4,.004,false)})
  }
 }
 // Steel barrier with the W profile on short posts. y(s) lifts the rail, the ends dip into the ground.
 function guard(line,{side=1,y=()=>0,every=2,sink0=4,sink1=4,color=0xa3a8a8,floor:base=null}={}){
  const L=line.at(-1).s,G=base||g,drop=s=>-.78*(1-smooth(s/(sink0||.001)))-.78*(1-smooth((L-s)/(sink1||.001)))
  const shape=[[.0,.44],[.075,.49],[.075,.555],[.018,.595],[.075,.635],[.075,.70],[0,.75]]
  const at=(p,[d,h])=>{const x=p.x+p.nx*side*d,z=p.y+p.ny*side*d;return [x,z,G(p.x,p.y)+y(p.s)+h+drop(p.s)]}
  for(let i=1;i<line.length;i++){
   const a=line[i-1],b=line[i]
   for(let k=1;k<shape.length;k++){
    const [d0,h0]=shape[k-1],[d1,h1]=shape[k],n=[a.nx*side*(h1-h0),a.ny*side*(h1-h0),d0-d1],v=[at(a,shape[k-1]),at(b,shape[k-1]),at(b,shape[k]),at(a,shape[k])]
    face('zinc',color,v,n);face('zinc',mixTone(color,.72),v,n.map(q=>-q))
   }
  }
  let next=.3
  for(const p of line)if(p.s>=next){
   next=p.s+every;const top=.7+drop(p.s);if(top<.12)continue
   const y0=G(p.x,p.y)+y(p.s),x=p.x-p.nx*side*.05,z=p.y-p.ny*side*.05,r=Math.atan2(p.ey,p.ex)
   box('zinc',0x8d9393,x,z,y0-.3,.055,.1,top+.3,{r})
   detail(()=>{bar('zinc',0x6f7575,[p.x+p.nx*side*.03,p.y+p.ny*side*.03,y0+.595+drop(p.s)],[p.x+p.nx*side*.045,p.y+p.ny*side*.045,y0+.595+drop(p.s)],.022,6)})
  }
 }
 // Galvanised railing of a bridge: posts, two tubes, thin upright bars, the ends bent round.
 function railing(line,{h=1.1,y=()=>0,post=1.5,gap=.125,color=0x9ba1a2,base=null}={}){
  const G=base||g,L=line.at(-1).s,at=(p,k)=>[p.x,p.y,G(p.x,p.y)+y(p.s)+k],spot=s=>{let i=1;while(i<line.length-1&&line[i].s<s)i++;const a=line[i-1],b=line[i],t=min(1,max(0,(s-a.s)/(b.s-a.s)));return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,s,ex:a.ex,ey:a.ey}}
  for(let i=1;i<line.length;i++){bar('zinc',color,at(line[i-1],h),at(line[i],h),.028,8);bar('zinc',color,at(line[i-1],.13),at(line[i],.13),.02,6)}
  const n=max(1,round(L/post))
  for(let i=0;i<=n;i++){const p=spot(L*i/n);bar('zinc',mixTone(color,.92),at(p,-.12),at(p,h),.027,8);detail(()=>box('zinc',0x7f8586,p.x,p.y,at(p,0)[2]-.004,.14,.14,.014,{r:Math.atan2(p.ey,p.ex)}))}
  for(const [p,k] of [[spot(0),-1],[spot(L),1]]){
   const q=j=>{const w=j/6*PI,r=(h-.13)/2;return [p.x+p.ex*k*sin(w)*.32,p.y+p.ey*k*sin(w)*.32,at(p,0)[2]+.13+r+cos(w)*r]}
   for(let j=1;j<=6;j++)bar('zinc',color,q(j-1),q(j),.026,8,.026,false)
  }
  detail(()=>{const m=round(L/gap);for(let i=1;i<m;i++){const p=spot(L*i/m);bar('zinc',color,at(p,.13),at(p,h),.008,4,.008,false)}})
 }
 // Broken stone: a ball of 80 faces, pushed in and out, soft enough not to look like a crystal.
 const ico=(()=>{
  const t=(1+Math.sqrt(5))/2,V=[[-1,t,0],[1,t,0],[-1,-t,0],[1,-t,0],[0,-1,t],[0,1,t],[0,-1,-t],[0,1,-t],[t,0,-1],[t,0,1],[-t,0,-1],[-t,0,1]].map(v=>{const l=hypot(...v);return v.map(q=>q/l)})
  const F=[[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]],out=[],mid=new Map()
  const half=(a,b)=>{const k=min(a,b)*99+max(a,b);if(!mid.has(k)){const v=V[a].map((q,i)=>q+V[b][i]),l=hypot(...v);mid.set(k,V.push(v.map(q=>q/l))-1)}return mid.get(k)}
  for(const [a,b,c] of F){const x=half(a,b),y=half(b,c),z=half(c,a);out.push([a,x,z],[b,y,x],[c,z,y],[x,y,z])}
  return {V,F:out}
 })()
 function boulder(x,y,z,r,seed,color=0xb4b1a8){
  const a=noise(seed,1)*6.3,sx=.8+.45*noise(seed,2),sy=.75+.4*noise(seed,3),sz=.6+.3*noise(seed,4),c=cos(a),s=sin(a)
  const P=ico.V.map(([p,q,w],i)=>{const m=r*(.82+.34*noise(i,seed,7)),X=p*m*sx,Y=q*m*sy,Z=max(-.7*r,w*m*sz);return [x+c*X-s*Y,y+s*X+c*Y,z+Z]})
  const tone=mixTone(color,.8+.34*noise(seed,5))
  ico.F.forEach(f=>{const v=f.map(i=>P[i]),m=[0,1,2].map(k=>(v[0][k]+v[1][k]+v[2][k])/3-[x,y,z][k]);face('conc',tone,v,m,{shade:f.map(i=>.72+.28*smooth((ico.V[i][2]+1)/1.4))})})
 }
 // Rows of stones over a cone. place(i) gives [x,y] or null.
 function pile(list,seed,color){list.forEach(([x,y,r],i)=>boulder(x,y,g(x,y)+r*.28,r,seed+i*3.7,color))}
 // Round cast iron lid, level with the asphalt.
 function manhole(x,y,lift=.152,r=.31){
  const z=g(x,y)+lift,ring=(q,h=0)=>Array.from({length:20},(_,i)=>[x+cos(i/10*PI)*q,y+sin(i/10*PI)*q,z+h])
  face('conc',0x5f5d58,ring(r+.07),[0,0,1]);face('rust',0x4a4744,ring(r,.004),[0,0,1])
  detail(()=>{for(let i=-3;i<=3;i++)for(let k=-3;k<=3;k++)if(hypot(i,k)<3.4)box('rust',0x5a5652,x+i*.075,y+k*.075,z+.004,.045,.045,.005)})
 }
 // Gully with a grate against the kerb, long side along the angle a.
 function gully(x,y,a,lift=.146){
  const z=g(x,y)+lift
  box('rust',0x3b3a38,x,y,z-.03,.5,.34,.034,{r:a});detail(()=>{for(let i=-3;i<=3;i++)box('rust',0x55524e,x+cos(a)*i*.066,y+sin(a)*i*.066,z+.003,.022,.29,.009,{r:a})})
 }
 return {strip,kerb,guard,railing,boulder,pile,manhole,gully}
}
