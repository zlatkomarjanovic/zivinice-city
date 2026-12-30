import {meshes,noise,rnd,smooth} from './mosque-mesh.js'
import {finishes,ribbedCap,opening,soil,datum} from './mosque-body.js'
// Roofs and walls beside the mosque, all in the axes of Oslobodjenja: the red
// roofed wing with its two corner towers, the bank with the round glass corner,
// the court house with the green roof and the pavilion in the middle of the court.
// Read in the owner's drone film, seconds 172 to 182, and the aerial photograph.
const yaw=.354,c=Math.cos(yaw),s=Math.sin(yaw),{sin,cos,PI,hypot,max,min,atan2}=Math
const world=(u,v)=>[115.63+c*u+s*v,-305.72-s*u+c*v]
export const eave=6.91
// The first model ran the red roof to u -12.31 with its apex at u -21.89.
export const wing={west:-34.43,step:-31.47,east:-15.3,end:-12.3,apex:[-23.4,7.16,9.63]}
export const turrets=[[-32.95,14.1],[-13.8,14.1]]
export const drum={u:-47.8,v:9.05,r:5.05}
// The first position of the two cars was at the place of the pavilion.
export const pavilion={u:-24.3,v:-22.1,r:2.78}
// Court house axes: s along its front from the west corner, d into the depth.
const H=[-35.95,-23.16],t=[.7135,-.7006],n=[.7006,.7135],turn=atan2(.7006,.7135)
export const house=(q,d)=>[H[0]+t[0]*q-n[0]*d,H[1]+t[1]*q-n[1]*d]
const G=[-52.3,-23.29],F=[-52.18,-27.12],E=[-49.52,-27.73],Dd=[-35.35,-42.24]
export const main={a:5.4,b:16.7,depth:10.7,eave:5.38,top:6.55}
const porch=[[-38.45,-23.18],[-38.45,-25.2],[-36.73,-25.2],house(12.4,2),house(12.4,0)]
export const porchPosts=[house(.2,.2),house(2.8,.16),house(5.5,.16),house(8.9,.16)]
// Plane sheet [u, v, height] with an even sheet pattern that runs up the slope
// from its first edge.
function pitch(M,T,key,pts,{tint}={}){
 const [a,b,p]=pts,e=[b[0]-a[0],b[2]-a[2],b[1]-a[1]],l=hypot(...e);e.forEach((_,i)=>e[i]/=l)
 let w=[p[0]-a[0],p[2]-a[2],p[1]-a[1]];const k=w[0]*e[0]+w[1]*e[1]+w[2]*e[2];w=w.map((v,i)=>v-k*e[i]);const m=hypot(...w);w=w.map(v=>v/m)
 const up=e[2]*w[0]-e[0]*w[2]
 const ring=pts.map(q=>{const r=[q[0]-a[0],q[2]-a[2],q[1]-a[1]];return [r[0]*e[0]+r[1]*e[1]+r[2]*e[2],r[0]*w[0]+r[1]*w[1]+r[2]*w[2]]})
 M.flat(T,key,ring,[],(x,y)=>[a[0]+e[0]*x+w[0]*y,a[2]+e[1]*x+w[1]*y,a[1]+e[2]*x+w[2]*y],{flip:up<0,tint})
}
const at=([u,v,h],lift=0)=>[u,h+lift,v]
// Wall between two plan points, seen from the side where a is on the left.
const wall=(M,key,a,b,y0,y1,o={})=>M.grid(key,(i,j)=>[a[0]+(b[0]-a[0])*i,y0+(y1-y0)*j,a[1]+(b[1]-a[1])*i],max(1,Math.round(hypot(b[0]-a[0],b[1]-a[1])/1.5)),3,{smooth:false,...o})
function redWing(M,T){
 const {west,step,east,end,apex}=wing,h=eave,a=-.63,b=14.95
 const m=[step,a,h],p=[east,a,h],d=[east,b,h],q=[step,b,h]
 for(const f of [[m,p,apex],[p,d,apex],[d,q,apex],[q,m,apex]])pitch(M,T,'red',f)
 for(const f of [m,p,d,q])M.bar('redseam',at(f,.03),at(apex,.05),.2,.07)
 M.box('redseam',apex[0],apex[2]-.02,apex[1],.9,.1,.34)
 // Snow stops in two staggered rows above the street, vents near the ridge.
 for(let r=0;r<2;r++)for(let i=0;i<44;i++){
  const k=.07+.05*r,u=step+.9+(east-step-1.8)*(i+r*.5)/44,v=b+(apex[1]-b)*k
  if(u>step+(apex[0]-step)*k+.15&&u<east-(east-apex[0])*k-.15)M.box('redseam',u,h+(apex[2]-h)*k-.02,v,.12,.07,.02)
 }
 for(const [u,v] of [[-27.6,4.2],[-19.6,4],[-18.7,8.6]]){const y=h+(apex[2]-h)*min(1,(v+.63)/7.79,(east-u)/(east-apex[0]),(u-step)/(apex[0]-step));M.box('tar',u,y-.25,v,.34,.75,.34);M.box('tar',u,y+.5,v,.46,.06,.46)}
 // One copper strip on each side of the red roof, folded across the middle.
 for(const [l,r] of [[west,step],[east,end]]){
  const mid=h+.34
  pitch(M,T,'copper',[[l,a,h],[r,a,h],[r,7.16,mid],[l,7.16,mid]],{tint:x=>.8+.3*noise(x[0]*2,x[2]*.6)})
  pitch(M,T,'copper',[[r,b,h],[l,b,h],[l,7.16,mid],[r,7.16,mid]],{tint:x=>.8+.3*noise(x[0]*2,x[2]*.6)})
  for(let i=0;i<=4;i++){const u=l+(r-l)*i/4;M.bar('seam',[u,h+.02,a],[u,mid+.02,7.16],.035,.05);M.bar('seam',[u,mid+.02,7.16],[u,h+.02,b],.035,.05)}
  M.bar('seam',[l,mid+.03,7.16],[r,mid+.03,7.16],.05,.05)
 }
 // Fascia, gutter and soffit round the whole wing.
 for(const [z,k] of [[a,-1],[b,1]]){M.box('tar',(west+end)/2,h-.17,z-k*.02,end-west,.17,.13);M.box('salmon',(west+end)/2,h-.5,z-k*.16,end-west,.34,.2,0,{tint:()=>.93})}
 M.box('tar',end-.02,h-.17,(a+b)/2,.12,.17,b-a);M.box('salmon',end-.17,h-.5,(a+b)/2,.2,.34,b-a-.2)
 M.box('salmon',(west+end)/2,h-.52,(a+b)/2,end-west-.3,.03,b-a-.4,0,{tint:()=>.8})
 // Body. The street side is glass between the towers.
 const L=-31.55,R=-15.2,front=14,back=0,foot=-.7,top=h-.5,grime=soil(.35,.3)
 wall(M,'salmon',[R,front],[end-.45,front],foot,top,{tint:grime});wall(M,'salmon',[west,front],[L,front],foot,top,{tint:grime})
 wall(M,'salmon',[end-.45,front],[end-.45,back],foot,top,{tint:grime});wall(M,'salmon',[end-.45,back],[west,back],foot,top,{tint:grime})
 for(let i=0;i<7;i++){const u=west+2+i*2.9;opening(M,u,-.02,PI,1.7,1.1,1.35,2);opening(M,u,-.02,PI,1.7,4.1,1.4,2)}
 const w=R-L,N=16,rows=[3.62,4.3,4.98,5.66,6.34]
 M.box('dark',(L+R)/2,3.5,13.3,w,top-3.5,.1);M.grid('cw',(i,j)=>[L+w*i,3.6+(6.36-3.6)*j,13.9],N,1,{smooth:false})
 for(const x of [L,R])M.box('salmon',x,foot,13.6,.24,top-foot,.8,0,{tint:grime})
 for(let i=0;i<=N;i++)M.box('alu',L+w*i/N,3.6,13.94,i%4?.05:.075,2.78,.1)
 for(const y of rows)M.box('alu',(L+R)/2,y-.03,13.94,w,.055,.09)
 // Two panes in every group open outward on a second frame.
 for(let i=1;i<N;i+=4){const u=L+w*(i+.5)/N;for(const k of [-1,1])M.box('alu',u+k*.46,4.33,13.99,.05,.62,.06);for(const y of [4.33,4.9])M.box('alu',u,y,13.99,.96,.05,.06)}
 M.box('cream',(L+R)/2,3.06,13.86,w,.52,.42,0,{tint:p=>.86+.14*noise(p[0]*2,p[1]*3)});M.box('tar',(L+R)/2,3.03,13.98,w,.04,.2)
 // Shops in the shade below, set back 80 cm behind round piers.
 M.box('room',(L+R)/2,.5,11.2,w,2.5,.1);M.box('soffit',(L+R)/2,3.02,12.7,w,.04,2.9)
 M.box('stone',(L+R)/2,-.6,12.6,w,1.04,3,0,{tint:grime})
 for(let i=0;i<5;i++){
  const u=L+w*(i+.5)/5,W=w/5-.3
  M.box('pane',u,.5,13.12,W,2.42,.02,0,{skip:'tblr'})
  for(const k of [-.5,-.17,.17,.5])M.box('alu',u+W*k,.44,13.13,.055,2.55,.08)
  for(const y of [.44,2.2,2.94])M.box('alu',u,y,13.13,W,.06,.08)
  M.box('alu',u+W*.1,1.15,13.2,.03,.5,.03)
  for(let k=0;k<4;k++)M.box('goods',u+W*(k-1.5)/4,.45,12.3-.5*rnd(i,k),.4,.6+1*rnd(k,i+3),.3,0,{tint:()=>[[.8,.74,.66],[.35,.4,.46],[.62,.3,.24],[.72,.7,.68]][(i+k)%4]})
 }
 for(let i=1;i<5;i++)M.box('cream',L+w*i/5,-.4,13.75,.34,3.5,.34,0,{tint:soil(.4,.45)})
 // Salmon towers with a ribbed half dome end both copper strips.
 for(const [u,v] of turrets){
  M.lathe('salmon',u,v,[[1.17,-.6],[1.17,7.3]],36,{tint:p=>{const d=1-.12*noise(atan2(p[0]-u,p[2]-v)*4+9,p[1]*.4)-.16*smooth(1.1,.2,p[1])-.2*smooth(6.7,7.3,p[1]);return [d,d*.99,d*.97]}})
  M.lathe('patina',u,v,[[1.17,7.2],[1.32,7.26],[1.34,7.36],[1.2,7.42],[1.1,7.44]],36,{tint:()=>.6})
  ribbedCap(M,u,v,7.4,1.08,{ribs:18,tone:.86})
 }
}
function bank(M,T){
 const {u:cu,v:cv,r}=drum,x0=-34.43,x1=cu-r,z0=-.1,z1=cv+r+.2,h=eave,cap=h+.45
 const arc=(R,k=12)=>Array.from({length:k+1},(_,i)=>{const a=-PI/2+PI/2*i/k;return [cu+R*sin(a),cv+R*cos(a)]})
 // Outline: rear, west side, round corner, street side.
 const out=(o=0)=>[[x0,z0-o],[x1-o,z0-o],...arc(r+o),[x0,z1-.2+o]]
 const run=(key,o0,y0,o1,y1,opt={})=>{const A=out(o0),B=out(o1);for(let i=1;i<A.length;i++)M.grid(key,(p,q)=>{const P=q?B:A;return [P[i-1][0]+(P[i][0]-P[i-1][0])*p,q?y1:y0,P[i-1][1]+(P[i][1]-P[i-1][1])*p]},1,1,{smooth:false,...opt})}
 // Parapet above the walls. The shop fronts below it stay in shops().
 run('cream',.24,h-.25,.24,cap,{tint:soil(h-.6,.2)});run('alu',.27,cap,-.06,cap+.04);run('alu',.27,cap-.09,.27,cap);run('cream',-.03,cap+.02,-.03,h,{tint:()=>.7})
 M.flat(T,'soffit',out(.24).map(([u,v])=>[u,-v]),[],(x,y)=>[x,h-.26,-y],{flip:true})
 wall(M,'cream',[x0,z0],[x1,z0],-.6,h-.2,{tint:soil(.3,.35)});wall(M,'cream',[x1,z0],[x1,z0+.4],-.6,h-.2)
 for(let i=0;i<5;i++)for(const y of [1.1,4.2])opening(M,x0-2.2-i*3.45,z0-.02,PI,1.7,y,1.5,2)
 // Shallow hipped roof behind it with standing seams towards the ridge.
 const ridge=[[-46.4,7.16,8.42],[-38.6,7.16,8.42]],near=p=>[min(ridge[1][0],max(ridge[0][0],p[0])),7.16,8.42]
 const e=out(-.05).map(p=>[...p,h+.02]);e.push(e[0])
 for(let i=1;i<e.length;i++){const a=e[i],b=e[i-1],p=near(a),q=near(b);pitch(M,T,'grey',hypot(p[0]-q[0])<.02?[a,b,q]:[a,b,q,p])}
 for(const [a,b] of [[e[0],ridge[1]],[e.at(-2),ridge[1]],[e[1],ridge[0]],[ridge[0],ridge[1]]])M.bar('greyseam',at(a,.03),at(b,.04),.17,.07)
 for(const [u,v] of [[-47.6,4.4],[-43,4],[-39.7,9.8]]){M.box('tar',u,h+.3,v,.38,.85,.38);M.box('tar',u,h+1.15,v,.52,.06,.52)}
 // Glass drum over the full height: white bars about 1.1 m apart.
 const a0=-PI/2-.02,a1=.02,k=7,y0=.72,y1=h-.3
 M.lathe('drumglass',cu,cv,[[r,y0],[r,y1]],28,{a0,a1});M.lathe('dark',cu,cv,[[r-.35,y0],[r-.35,y1]],14,{a0,a1})
 for(let i=0;i<=k;i++){const a=a0+(a1-a0)*i/k;M.box('whitebar',cu+(r+.02)*sin(a),y0,cv+(r+.02)*cos(a),i%k?.06:.2,y1-y0,.1,a)}
 for(let i=0;i<=5;i++){const y=y0+(y1-y0)*i/5;M.lathe('whitebar',cu,cv,[[r-.01,y-.03],[r+.07,y-.03],[r+.07,y+.03],[r-.01,y+.03]],28,{a0,a1,hard:true})}
 M.lathe('cream',cu,cv,[[r+.05,y1-.02],[r+.12,y1],[r+.12,h-.2]],28,{a0,a1,hard:true})
 // Three light stone steps follow the curve.
 for(let i=0;i<3;i++){const R=r+1.05-.34*i,y=.72-.16*(2-i);M.lathe('step',cu,cv,[[R,-.5],[R,y-.035],[R+.02,y-.03],[R+.02,y],[r-.1,y]],28,{a0:-PI/2+.02,a1:-.02,hard:true,tint:p=>.86+.14*noise(p[0]*4,p[2]*4)})}
}
function redHouse(M,T,low,top){
 // Closed red roof over the southern half of way 198669896, gable to the row
 // beside the boulevard. Its levels are shared with court-roof.js.
 const A=[-25.36,-57.12,low],B=[-32.5,-57.0,low],C=[-35.9,-54.3,low],D=[-35.6,-42.3,low],J=[-25.2,-42.5,low],S=[-30.76,-49.68,top],R=[-25.2,-49.7,top]
 for(const f of [[J,D,S,R],[D,C,S],[C,B,S],[B,A,R,S]])pitch(M,T,'red',f)
 for(const [p,q] of [[S,R],[D,S],[C,S],[B,S]])M.bar('redseam',at(p,.03),at(q,.04),.18,.07)
 for(const u of [-32.2,-29.4,-27])M.box('tar',u,low+(top-low)*.42-.06,-45.4,.7,.16,.9)
 M.flat(T,'plinthwall',[[-57.12,low-.6],[-42.5,low-.6],[-42.5,low],[-49.7,top],[-57.12,low]],[],(x,y)=>[-25.21,y,x],{flip:true,tint:()=>.9})
 M.flat(T,'soffit',[A,B,C,D,J].map(p=>[p[0],-p[1]]),[],(x,y)=>[x,low-.05,-y],{flip:true})
 const ring=[J,D,C,B,A];for(let i=1;i<ring.length;i++)M.bar('tar',at(ring[i-1],-.06),at(ring[i],-.06),.14,.15)
 // Wall that now shows above the lower green roof, in the plaster of its sides.
 wall(M,'plinthwall',D,J,2.6,low-.1,{tint:soil(5,.25)})
}
const ogee=[[-.5,0],[-.5,.42],[-.47,.56],[-.4,.68],[-.29,.77],[-.17,.83],[-.07,.9],[0,1]]
const arched=(q,y,w,h)=>[...ogee,...ogee.slice(0,-1).reverse().map(([x,k])=>[-x,k])].map(([x,k])=>[q+x*w,y+k*h])
function courtHouse(M,T,g){
 const {a,b,depth,eave:top,top:peak}=main,flatTop=3.7,roof=3.34,W=(key,p,q,y0,y1,o)=>wall(M,key,p,q,y0,y1,{tint:soil(g+.1,.32),...o})
 const P=(q,d,h)=>[...house(q,d),h],low=g-.5
 // Low wing to the gate: closed white wall with one small window.
 W('white',G,porch[0],low,flatTop);W('white',F,G,low,flatTop);W('white',E,F,low,flatTop);W('white',Dd,E,low,flatTop)
 opening(M,-43.6,G[1]+.03,0,.62,g+1.5,.72,1)
 // Porch: its rear wall, the return by the door, lintel and ceiling.
 for(let i=1;i<porch.length;i++)W('white',porch[i-1],porch[i],low,i>3?flatTop-.9:2.8,{tint:soil(g+.1,.42)})
 M.flat(T,'soffit',[H,porch[0],porch[1],porch[2],porch[3],porch[4]].map(([u,v])=>[u,-v]),[],(x,y)=>[x,2.76,-y],{flip:true})
 M.flat(T,'step',[H,porch[0],porch[1],porch[2],porch[3],porch[4]].map(([u,v])=>[u,-v]),[],(x,y)=>[x,g+.06,-y],{tint:()=>.75})
 W('white',porch[0],H,2.76,flatTop,{tint:soil(2.7,.2)});W('white',H,house(a,0),2.76,flatTop,{tint:soil(2.7,.2)})
 for(const [u,v] of porchPosts){M.box('white',u,g-.4,v,.27,3.2-g,.27,turn,{tint:soil(g,.5)});M.box('step',u,g-.36,v,.36,.46,.36,turn)}
 const set=(q,d,w,y,h,k)=>{const [u,v]=house(q,d-.03);opening(M,u,v,turn,w,y,h,k)}
 set(4.1,2,1.05,g+.1,2.1,1);set(6.6,2,1.3,g+1,1.1,2);set(9.2,2,1.05,g+.1,2.1,1);set(11.2,2,1.1,g+1,1.1,2)
 // Recessed timber door behind the corner post, facing the gate path.
 M.box('timber',-37.6,g+.06,-25.16,.95,2.05,.05,0);for(const k of [-1,1])M.box('white',-37.6+k*.53,g+.06,-25.15,.1,2.15,.08)
 // Flat roof behind a parapet with a reddish coping.
 const flat=[H,G,F,E,Dd,house(13.8,depth),house(a,depth),house(a,0)]
 M.flat(T,'tar',flat.map(([u,v])=>[u,-v]),[],(x,y)=>[x,roof,-y],{tint:p=>1.5+.9*noise(p[0]*.6,p[2]*.6)})
 const edge=[house(a,0),H,G,F,E,Dd]
 for(let i=1;i<edge.length;i++){
  const p=edge[i-1],q=edge[i],l=hypot(q[0]-p[0],q[1]-p[1]),e=[(q[0]-p[0])/l,(q[1]-p[1])/l],k=[e[1]*.2,-e[0]*.2]
  // The inner face looks to the roof, the coping covers both.
  M.grid('white',(i,j)=>[p[0]+(q[0]-p[0])*i-k[0],roof+(flatTop-roof)*j,p[1]+(q[1]-p[1])*i-k[1]],1,1,{smooth:false,flip:false,tint:()=>.75})
  M.bar('coping',[p[0]-k[0]*.45,flatTop+.02,p[1]-k[1]*.45],[q[0]-k[0]*.45,flatTop+.02,q[1]-k[1]*.45],.3,.055)
 }
 // Main house: three openings with pointed arches over the porch.
 const sill=3.42,span=[6.75,8.95,11.15],holes=span.map(q=>arched(q,sill,1.72,1.5))
 const face=(x,y)=>{const [u,v]=house(x,0);return [u,y,v]}
 M.flat(T,'white',[[a,2.76],[12.4,2.76],[12.4,low],[b,low],[b,top],[a,top]],holes,face,{tint:(p,_,q)=>1-.2*noise(q[0]*2,q[1]*.8)-.1*smooth(.5,0,q[1]-2.76)})
 for(const ring of holes){
  const L=ring.length
  for(let i=0;i<L;i++){const p=ring[i],q=ring[(i+1)%L];M.grid('white',(x,y)=>{const m=[p[0]+(q[0]-p[0])*x,p[1]+(q[1]-p[1])*x],[u,v]=house(m[0],.24*y);return [u,m[1],v]},1,1,{smooth:false,flip:true,tint:()=>.8})}
  const back=(x,y)=>{const [u,v]=house(x,.2);return [u,y,v]}
  M.flat(T,'timber',ring,[],back,{tint:(p,_,q)=>.55+.3*noise(q[0]*9,q[1]*.7)})
  const q=(ring[0][0]+ring[L-1][0])/2,f=(x,y,d=.15)=>{const [u,v]=house(x,d);return [u,y,v]}
  for(let i=1;i<L;i++)M.bar('timber',f(...ring[i-1],.1),f(...ring[i],.1),.1,.09)
  for(const x of [-.43,0,.43])M.bar('timber',f(q+x,sill),f(q+x,sill+(x?1.0:1.35)),.07,.06)
  for(const y of [.1,.62,.98])M.bar('timber',f(q-.84,sill+y),f(q+.84,sill+y),.06,.05)
  const [u,v]=house(q,-.05);M.box('coping',u,sill-.09,v,1.92,.07,.24,turn)
 }
 W('white',house(a,depth),house(a,0),roof-.1,top,{tint:soil(3.4,.25)});W('white',house(b,0),house(b,depth),low,top);W('white',house(b,depth),house(a,depth),roof-.1,top,{tint:soil(3.4,.25)})
 set(14.5,0,.95,g+1.05,1.25,1);set(14.5,0,.95,3.75,1.15,1)
 {const [u,v]=house(a-.3,6.6);M.box('coping',u,roof-.1,v,.55,2.75,.55,turn);M.box('tar',u,roof+2.65,v,.66,.08,.66,turn)}
 const o=.38,h=top+.05,m=(a+b)/2,dm=depth/2,e=[P(a-o,-o,h),P(b+o,-o,h),P(b+o,depth+o,h),P(a-o,depth+o,h)],apex=P(m,dm,peak)
 for(let i=0;i<4;i++){const p=e[i],q=e[(i+1)%4];pitch(M,T,'green',[p,q,apex]);M.bar('greenseam',at(p,.03),at(apex,.04),.16,.07);M.bar('alu',at(p,-.07),at(q,-.07),.13,.13)}
 M.flat(T,'soffit',e.map(p=>[p[0],-p[1]]),[],(x,y)=>[x,h-.12,-y],{flip:true})
 const [cu,cv]=house(m,dm)
 M.lathe('green',cu,cv,[[1.75,peak-.42],[1.75,peak-.12],[1.62,peak-.05],[1.5,peak-.03]],32,{tint:()=>.8})
 ribbedCap(M,cu,cv,peak-.08,1.45,{ribs:24,tone:.8})
 // Lower part with its own green roof, joined to the red house.
 const x1=20.24,y1=3.95,r=5.05
 W('white',house(b,.5),house(x1,.5),low,y1);W('white',house(x1,.5),house(21.5,6.6),low,y1)
 set(17.75,.5,.85,1.45,1.3,1);set(19.2,.5,.85,1.45,1.3,1)
 const q0=P(b,.15,y1),q1=P(x1+.35,.15,y1),q2=P(21.9,6.7,y1),q3=P(b,10.9,y1),k0=P(b,5.2,r),k1=P(19.2,5,r)
 for(const f of [[q0,q1,k1],[q0,k1,k0],[q1,q2,k1],[q2,q3,k0],[q2,k0,k1]])pitch(M,T,'green',f)
 for(const [p,q] of [[k0,k1],[q1,k1],[q2,k1]])M.bar('greenseam',at(p,.03),at(q,.03),.15,.07)
 for(const [p,q] of [[q0,q1],[q1,q2]])M.bar('alu',at(p,-.06),at(q,-.06),.12,.13)
}
// Open pavilion on eight white posts over a low stone basin.
function kiosk(M,g){
 const {u,v,r}=pavilion,oct=(R,h,k)=>{const a=(k+.5)*PI/4;return [u+R*sin(a),h,v+R*cos(a)]},y=g+2.62
 for(let k=0;k<8;k++){
  const [x,,z]=oct(r,0,k)
  M.lathe('white',x,z,[[.17,g-.25],[.17,g+.12],[.1,g+.16],[.095,y-.16],[.16,y-.1],[.16,y]],14,{tint:soil(g+.1,.4)})
  const A=oct(r,y+.1,k),B=oct(r,y+.1,k+1);M.bar('white',A,B,.2,.22)
  // Eight fields of the skirt roof with a rolled seam on every corner.
  M.grid('darkcopper',(i,j)=>{const p=oct(3.42-j*1.92,y+.2+j*.62,k),q=oct(3.42-j*1.92,y+.2+j*.62,k+1);return p.map((a,m)=>a+(q[m]-a)*i)},1,1,{smooth:false,tint:()=>.8+.4*rnd(k,2)})
  M.grid('timber',(i,j)=>{const p=oct(1.4+j*2,y+.21-j*.03,k),q=oct(1.4+j*2,y+.21-j*.03,k+1);return p.map((a,m)=>a+(q[m]-a)*i)},1,1,{smooth:false,flip:false,tint:()=>.9})
  M.grid('darkcopper',(i,j)=>{const p=oct(3.42,y+.09+j*.12,k),q=oct(3.42,y+.09+j*.12,k+1);return p.map((a,m)=>a+(q[m]-a)*i)},1,1,{smooth:false,tint:()=>.6})
  M.bar('seam',oct(3.44,y+.22,k),oct(1.5,y+.84,k),.06,.06)
 }
 M.lathe('darkcopper',u,v,[[1.52,y+.78],[1.52,y+1.02]],32,{tint:()=>.7})
 ribbedCap(M,u,v,y+1,1.34,{ribs:20,sheet:'darkcopper',tone:1})
 M.lathe('step',u,v,[[1.1,g-.25],[1.1,g+.62],[1.16,g+.64],[1.16,g+.72],[.9,g+.72],[.86,g+.5],[0,g+.48]],8,{hard:true,tint:p=>.8+.2*noise(p[0]*5,p[2]*5)-.2*smooth(g+.25,g,p[1])})
 M.lathe('step',u,v,[[.24,g+.4],[.2,g+1.25],[.27,g+1.3],[.2,g+1.4],[0,g+1.5]],8,{hard:true})
 for(let k=0;k<8;k++){const a=(k+.5)*PI/4;M.box('brass',u+1.13*sin(a),g+.5,v+1.13*cos(a),.05,.05,.13,a);M.box('step',u+1.72*sin(a),g-.2,v+1.72*cos(a),.42,.57,.36,a)}
}
export function rowMeshes(T,{court=.12,low=6.65,top=8.93}={}){
 const street=meshes(),yard=meshes()
 redWing(street,T);bank(street,T);redHouse(yard,T,low,top);courtHouse(yard,T,court);kiosk(yard,court)
 return {street,yard}
}
function rowFinishes(city,shared){
 const {T,pbr}=city,own=new Map(),plain=(color,roughness,o={})=>new T.MeshStandardMaterial({color,roughness,metalness:0,vertexColors:true,...o})
 const scan=(key,color,rough,o={})=>{if(!pbr?.has(key))return plain(color,rough);const m=pbr.get(key,{color,roughness:rough,envMapIntensity:.775,...o});m.vertexColors=true;return m}
 const glass=(color,opacity,rough)=>pbr?.has('glass_dark')?pbr.get('glass_dark',{color,opacity,roughness:rough,metalness:0}):new T.MeshStandardMaterial({color,roughness:rough,transparent:true,opacity})
 const make={
  red:()=>scan('roof_metal_seam',0x742c22,.8,{metalness:0,normalScale:.7}),redseam:()=>scan('metal_painted',0x662820,.55,{normalScale:.3}),
  grey:()=>scan('roof_metal_seam',0x6f666a,.8,{metalness:0,normalScale:.7}),greyseam:()=>scan('metal_painted',0x595255,.6,{normalScale:.3}),
  green:()=>scan('roof_metal_seam',0x46694a,.8,{metalness:0,normalScale:.7}),greenseam:()=>scan('metal_painted',0x3c5a42,.55,{normalScale:.3}),
  copper:()=>scan('metal_painted',0x7f9f8c,.65,{normalScale:.35}),darkcopper:()=>scan('metal_painted',0x55695d,.62,{normalScale:.35}),
  salmon:()=>scan('plaster_painted',0xcaa08a,.85,{normalScale:.4}),cream:()=>scan('plaster_painted',0xd8c6ab,.85,{normalScale:.4}),plinthwall:()=>scan('plaster_painted',0xc9a797,.88,{normalScale:.5}),
  cw:()=>glass(0x35575e,.96,.08),drumglass:()=>glass(0x26383f,.94,.06),shopPane:()=>glass(0x35505b,.93,.08),
  whitebar:()=>scan('metal_painted',0xe4e4df,.5,{normalScale:.2}),timber:()=>scan('wood_painted',0x5a3426,.7,{normalScale:.5}),
  tar:()=>scan('concrete_weathered',0x46464a,.95),coping:()=>scan('metal_painted',0x8c4a3c,.65,{normalScale:.3}),step:()=>scan('concrete',0xd5d1c6,.85),brass:()=>plain(0xb08d4c,.4)
 }
 return key=>{if(!make[key])return shared(key);if(!own.has(key)){const m=make[key]();m.name='Red kod džamije · '+key;own.set(key,m)}return own.get(key)}
}
// The baked blocks of the bank and of the court house go where new walls stand.
const inside=(u,v,R)=>{let q=false;for(let i=0,j=R.length-1;i<R.length;j=i++)if((R[i][1]>v)!==(R[j][1]>v)&&u<(R[j][0]-R[i][0])*(v-R[i][1])/(R[j][1]-R[i][1])+R[i][0])q=!q;return q}
const courtArea=[[-35.6,-43.1],[-50.6,-28.9],[-53.9,-28],[-53.9,-21.6],[-35,-21.4],[-19.7,-37],[-24.2,-43.1]],whole=[[-24.2,-58],[-33,-58.3],[-37.3,-55],...courtArea.slice(0,-1),[-24.2,-43.1]],bankArea=[[-55.2,-2],[-34.36,-2],[-34.36,17],[-55.2,17]]
export function stripRows({chunks,mats},low=6.65){
 let count=0
 const keys=['pink','metal','vitrine','sand','wood','glass','tile','hall','trim','stone','flat'].filter(k=>mats?.[k])
 const local=(x,z)=>[(x-115.63)*c-(z+305.72)*s,(x-115.63)*s+(z+305.72)*c]
 for(const [mesh,sphere] of chunks||[]){
  const key=keys.find(k=>mesh.material===mats[k]);if(!key)continue
  if(sphere&&hypot(sphere.center.x-75,sphere.center.z+302)>sphere.radius+45)continue
  const geo=mesh.geometry,p=geo.attributes.position,ix=geo.index?.array,N=ix?.length??p.count,list=[]
  // Close the metre of air below the court roof without moving the window bays.
  if(key==='pink'){
   for(let i=0;i<p.count;i++){
    if(Math.abs(p.getY(i)-datum-6.112)>.025)continue
    const [u,v]=local(p.getX(i),p.getZ(i))
    if(u>=-36&&u<=-24.65&&v>=-57.2&&v<=-42.1)p.setY(i,datum+low-.045)
   }
   p.needsUpdate=true
  }
  for(let i=0;i<N;i+=3){
   const q=[0,1,2].map(k=>ix?ix[i+k]:i+k),mean=f=>(f(q[0])+f(q[1])+f(q[2]))/3,y=mean(k=>p.getY(k))-datum
   const [u,v]=local(mean(k=>p.getX(k)),mean(k=>p.getZ(k)))
   if(y>.3&&y<9&&(inside(u,v,bankArea)||inside(u,v,key==='tile'?whole:courtArea))){count++;continue}
   list.push(...q)
  }
  if(list.length<N)geo.setIndex(list)
 }
 return count+stripBeds({chunks,mats},local)
}
// Soil and clipped shrubs of the four stone boxes and the five stone balls of the
// first model. They lie outside its own group and stayed when it was hidden.
export const oldBalls=[[2.70,19.68],[5.02,19.17],[7.18,18.5],[15.47,12.66],[16.64,11]]
function stripBeds({chunks,mats},local){
 let count=0
 for(const key of ['earth','canopy','foliage','stone'])for(const [mesh,sphere] of chunks||[]){
  if(!mats?.[key]||mesh.material!==mats[key])continue
  if(sphere&&hypot(sphere.center.x-120,sphere.center.z+295)>sphere.radius+30)continue
  const geo=mesh.geometry,p=geo.attributes.position,ix=geo.index?.array,N=ix?.length??p.count,list=[]
  for(let i=0;i<N;i+=3){
   const q=[0,1,2].map(k=>ix?ix[i+k]:i+k),mean=f=>(f(q[0])+f(q[1])+f(q[2]))/3,y=mean(k=>p.getY(k))-datum
   const [u,v]=local(mean(k=>p.getX(k)),mean(k=>p.getZ(k)))
   if(y>.34&&y<2.4&&(key==='stone'?oldBalls.some(([a,b])=>hypot(u-a,v-b)<.42):boxArea.some(([a,b],i)=>hypot(u-a,v-b)<(i===3?1.75:2.4)))){count++;continue}
   list.push(...q)
  }
  if(list.length<N)geo.setIndex(list)
 }
 return count
}
// windows.js has already set frames on the former walls of the same houses.
const mosqueArea=[[-34.36,-2],[-14,-2],[-14,-14],[14,-14],[14.6,14.6],[-34.36,16]]
// promenade.js has hung the shop fittings of the first model there as well, and
// shoots on its four stone boxes. Everything in front of these walls is new.
const frontArea=[[-56.2,-3],[-52.6,-3],[-52.6,13.7],[-13.4,13.7],[14.1,-14.6],[17.2,-14.6],[17.2,16.9],[-56.2,16.9]]
const boxArea=[[-2.8,16.9],[3.2,16.9],[6.1,17],[16.3,1.1]]
export function stripFrames({T,scene}){
 const m=new T.Matrix4();let count=0
 scene.traverse(o=>{
  if(!o.isInstancedMesh)return
  const frames=o.name==='Window surrounds',loose=!o.name&&!o.parent?.name&&o.parent!==scene
  if(!frames&&!loose)return
  let changed=false
  for(let i=0;i<o.count;i++){
   o.getMatrixAt(i,m);const e=m.elements,x=e[12]-115.63,z=e[14]+305.72;if(hypot(x+20,z)>70)continue
   const u=x*c-z*s,v=x*s+z*c,h=e[13]-datum
   const hit=frames?[courtArea,bankArea,mosqueArea].some(R=>[[0,0],[.5,0],[-.5,0],[0,.5],[0,-.5]].some(([a,b])=>inside(u+a,v+b,R))):h>.42&&h<7&&(inside(u,v,frontArea)||boxArea.some(([a,b])=>hypot(u-a,v-b)<2.4))
   // The place stays in the matrix, so the bounds of the set do not grow.
   if(hit){for(let k=0;k<11;k++)e[k]=0;o.setMatrixAt(i,m);changed=true;count++}
  }
  if(changed)o.instanceMatrix.needsUpdate=true
 })
 return count
}
export function mosqueRows(city,levels,shared=finishes(city)){
 const {T,scene,D}=city,material=rowFinishes(city,shared)
 const group=new T.Group();group.name='Krovovi harema';group.position.set(115.63,datum,-305.72);group.rotation.y=yaw;scene.add(group)
 const {street,yard}=rowMeshes(T,levels)
 street.build(T,group,material,'Krilo Oslobođenja');yard.build(T,group,material,'Harem')
 const fine=group.children.filter(o=>/ · (seam|goods|brass|room)$/.test(o.name))
 // The porch can be entered between its posts, the round corner is walkable.
 const map=ring=>ring.map(p=>world(...p)),court=D?.blocks?.find(([,id])=>id===198669896),corner=D?.blocks?.find(([,id])=>id===944704831)
 if(court){
  const i=court[0].findIndex(([x,z])=>{const [a,b]=world(...H);return hypot(x-a,z-b)<.3})
  if(i>0)court[0].splice(i,1,...map([porch[4],porch[3],porch[2],porch[1],porch[0]]))
 }
 if(corner)corner[0]=map([[-34.43,14.34],...Array.from({length:9},(_,i)=>{const a=-PI/2*i/8;return [drum.u+(drum.r+.35)*sin(a),drum.v+(drum.r+.35)*cos(a)]}),[-52.85,-.1],[-34.39,-.1]])
 if(D?.circles){
  for(const p of porchPosts)D.circles.push([...world(...p),.19])
  for(const p of turrets)D.circles.push([...world(...p),1.17])
  for(let k=0;k<8;k++){const a=(k+.5)*PI/4;D.circles.push([...world(pavilion.u+pavilion.r*sin(a),pavilion.v+pavilion.r*cos(a)),.17])}
  D.circles.push([...world(pavilion.u,pavilion.v),1.9])
 }
 return {group,pane:material('shopPane'),tick(d){for(const o of fine)o.visible=d<170**2}}
}
