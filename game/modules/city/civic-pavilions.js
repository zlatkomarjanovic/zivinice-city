// The row of low huts between the park and II ulica (OSM way 185944). Drone
// 419 to 428 s: six joined one-storey pavilions, each with a dark pyramid or
// hipped roof on a many-sided plan, pale render, one hut in grey, small dark
// windows, a white chimney, the ridges patched with pale mortar. Footprint
// from the map; one tone of roof and render on all six (owner, 27 Dec 2026); heights fitted from the cars parked beside them.
const {hypot,max,min,ceil,round}=Math
const huts=[
 {ring:[[66.05,2.17],[66.8,-1.32],[69.66,-1.89],[74.34,-.91],[73.7,2.05],[74.4,5.6],[70.6,7.1],[66.05,5.7]],wall:0xd3cbb9,roof:0x55504d,h:2.72,rise:2.35,tiles:.34},
 {ring:[[70.6,6.2],[74.55,6.3],[74.67,6.94],[73.2,13.78],[71.74,14.07],[70.68,19],[67.15,18.26],[66.14,13.19],[67.1,8.1]],wall:0xd3cbb9,roof:0x55504d,h:2.86,rise:1.9,tiles:.34,long:[[70.9,9.6],[69.6,14.9]]},
 {ring:[[57.97,.45],[66.05,2.17],[66.1,6.4],[64.6,8.6],[61.35,9.56],[57.09,8.67]],wall:0xd3cbb9,roof:0x55504d,h:2.66,rise:2.2,tiles:.34},
 {ring:[[49.24,2.21],[57.97,.45],[57.6,8.69],[47.94,8.24]],wall:0xd3cbb9,roof:0x55504d,h:2.7,rise:2.05,tiles:.34},
 {ring:[[47.94,8.24],[57.09,8.67],[57.96,13.03],[57.06,17.23],[55.2,17.6],[49.31,16.35]],wall:0xd3cbb9,roof:0x55504d,h:2.62,rise:2.3,tiles:.34},
 {ring:[[61.35,9.0],[66.6,7.6],[66.14,13.19],[63.42,13.73],[60.58,13.13]],wall:0xd3cbb9,roof:0x55504d,h:2.58,rise:1.7,tiles:.34}
]
const centre=r=>{
 let A=0,x=0,y=0
 r.forEach(([a,b],i)=>{const [c,d]=r[(i+1)%r.length],k=a*d-c*b;A+=k;x+=(a+c)*k;y+=(b+d)*k})
 return [x/(3*A),y/(3*A),A/2]
}
const inside=(r,u,v)=>{let k=false;r.forEach(([a,b],i)=>{const [c,d]=r[(i+1)%r.length];if((b>v)!==(d>v)&&u<a+(c-a)*(v-b)/(d-b))k=!k});return k}
export const pavilionId=-185944
export function pavilions({kit,pt}){
 huts.forEach((hut,n)=>{
  const [cu,cv,area]=centre(hut.ring),r=area>0?hut.ring:[...hut.ring].reverse(),R=kit.frame(pt)
  const eave=.52,H=hut.h,y0=H-.1
  // eaves line: every edge pushed out, then mitred
  const E=r.map((p,i)=>{
   const a=r[(i+r.length-1)%r.length],b=r[(i+1)%r.length]
   const d=(s,t)=>{const l=hypot(t[0]-s[0],t[1]-s[1]);return [(t[1]-s[1])/l,-(t[0]-s[0])/l]}
   const m=d(a,p),q=d(p,b),k=eave/max(.45,1+m[0]*q[0]+m[1]*q[1])
   return [p[0]+(m[0]+q[0])*k,p[1]+(m[1]+q[1])*k]
  })
  const peak=p=>{
   if(!hut.long)return [cu,cv]
   const [[a,b],[c,d]]=hut.long,l=(c-a)**2+(d-b)**2,t=max(0,min(1,((p[0]-a)*(c-a)+(p[1]-b)*(d-b))/l))
   return [a+(c-a)*(t<.5?0:1),b+(d-b)*(t<.5?0:1)]
  }
  for(let i=0;i<r.length;i++){
   const p=r[i],q=r[(i+1)%r.length],l=hypot(q[0]-p[0],q[1]-p[1]),nu=(q[1]-p[1])/l,nv=-(q[0]-p[0])/l
   const mu=(p[0]+q[0])/2,mv=(p[1]+q[1])/2
   // wall, seen from outside: x to the right, z outwards
   const F=kit.frame((x,y,z)=>pt(mu+nv*x+nu*z,y,mv-nu*x+nv*z))
   const hidden=huts.some((o,k)=>k!==n&&inside(o.ring,mu+nu*.25,mv+nv*.25))
   if(!hidden){
    const door=(i+n)%4===1&&l>2.3,win=!door&&l>1.9,w=min(1.3,l*.4),hole=door?[[-.48,.48,.06,2.12,.14]]:win?[[-w/2,w/2,1.02,2.12,.15]]:[]
    F.wall('render',hut.wall,-l/2-.002,l/2+.002,-.2,H+.12,0,{holes:hole,grid:1.4})
    if(door){
     F.window(0,1.09,.96,2.06,0,{cols:1,rows:[.5],width:.07,depth:.14,frame:[0x5b4031,0xe7e4da,0x494e50][n%3],sill:false,room:{depth:2.2,wall:0x9c927f,back:0x5b5146,floor:0x6d6154}})
     F.box('cast',0xa09b90,0,-.02,.36,1.5,.2,.72,{bevel:.015})
     F.box('zinc',0xb9bbb6,.33,1.06,-.02,.03,.13,.06,{near:true,bevel:.006})
     F.box('plain',0xe8e2cf,0,2.36,.07,.13,.18,.12,{near:true,bevel:.03})
    }else if(win){
     F.window(0,1.57,w,1.1,0,{cols:w>1?2:1,rows:[],width:.06,depth:.15,frame:n%2?0xe9e6dd:0x3a3d3f,sillColor:0xc9c6bd,room:{depth:2.1,wall:0x8f8778,back:0x4e473e,floor:0x635a4e}})
     if((i+n)%3===2)for(let k=0;k<5;k++)F.box('zinc',0x4a4d4c,-w/2+(k+.5)*w/5,1.57,.03,.016,1.16,.016,{near:true,bevel:0})
     F.mark('runs2',-w/2-.1,w/2+.1,.45,1.0,.002,{tint:0xc9c2b2})
    }
    F.run('cast',0x8b867b,[[0,-.2],[.035,-.2],[.035,.24],[.02,.27],[0,.27]],-l/2-.02,l/2+.02)
    F.mark(i%2?'foot1':'foot2',-l/2,l/2,.2,1.0,.002);if(l>2.6)F.mark(['crack1','runs1','runs3','crack2'][(i*3+n)%4],-l/2+.15,min(l/2,-l/2+1.9),1.0,H-.25,.002,{tint:0xd8d4c8})
    if((i+n)%5===2&&l>3)F.condenser(l/2-.7,2.2,.03)
   }
   // roof side
   const a=E[i],b=E[(i+1)%E.length],A=peak(a),B=peak(b),top=y0+hut.rise+.12
   const at=(s,t,dy=0)=>{const x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t,X=A[0]+(B[0]-A[0])*t,Z=A[1]+(B[1]-A[1])*t;return [x+(X-x)*s,y0+.12+(top-y0-.12)*s+dy,z+(Z-z)*s]}
   const run=hypot(mu-cu,mv-cv)+eave,N=hut.tiles?ceil(hypot(run,hut.rise)/hut.tiles):1,key=hut.tiles?'cast':'sheet'
   const shades=[1,.93,1.06,.97,1.03]
   for(let k=0;k<N;k++){
    const s0=k/N,s1=(k+1)/N,f=shades[(k*3+i)%5],c=[16,8,0].reduce((m,s)=>m|min(255,round((hut.roof>>s&255)*(hut.tiles?f:1)))<<s,0)
    const lift=hut.tiles?.034:0,q=[at(s0,0,lift),at(s0,1,lift),at(s1,1,0),at(s1,0,0)]
    if(s1>.999&&!hut.long)q.splice(3,1)
    R.face(key,c,q,{up:[0,1,0]})
    if(hut.tiles)R.face(key,c,[at(s0,0,lift),at(s0,1,lift),at(s0,1,-.004),at(s0,0,-.004)],{up:[nu,0,nv],near:true})
   }
   // sheet roofs: standing joints down the slope
   if(!hut.tiles)for(let k=1,m=ceil(l/.62);k<m;k++){const t=k/m;R.tube('sheet',hut.roof,[at(0,t,.012),at(hut.long?.98:.86,t,.012)],.022,{near:true,sides:4})}
   // hip, mortar bedded, some of it fallen off and patched
   if(!hidden||i%2)R.tube('cast',hut.tiles?0x5d5a58:hut.roof,[at(0,0,.05),at(.985,0,.05)],.13,{sides:7})
   if(hut.tiles)for(const s of [.18,.42,.7])if((i*7+s*50|0)%3)R.tube('cast',0xbab4a6,[at(s,0,.062),at(s+.07,0,.062)],.137,{near:true,sides:6})
   if(hut.long&&A!==B&&hypot(A[0]-B[0],A[1]-B[1])>.1)R.tube('sheet',hut.roof,[at(1,0,.02),at(1,1,.02)],.14,{sides:7})
   // eaves: board, soffit, half-round gutter
   const G=(s,y)=>[s[0],y,s[1]]
   R.face('timber',0x4a3f37,[G(a,y0-.05),G(b,y0-.05),G(b,y0+.13),G(a,y0+.13)],{up:[nu,0,nv]})
   R.face('timber',0x6b5d50,[G(a,y0-.05),G(b,y0-.05),G(q,y0-.05),G(p,y0-.05)],{up:[0,-1,0]})
   if(!hidden&&(i+n)%3!==0){
    const g=s=>[s[0]+nu*.07,y0+.09,s[1]+nv*.07];R.tube('zinc',0x6e706c,[g(a),g(b)],.1,{sides:7})
    if(i%3===1)F.downpipe(l/2-.12,-.05,.04,y0-.02,{color:0x74736d,d:.075,step:1.6})
   }
   R.stain('leaves',at(.02,.1,.05),at(.02,.8,.05),at(.3,.7,.05),at(.3,.2,.05),{near:true})
  }
  // finial and chimneys
  if(!hut.long)R.lathe('zinc',0x55524e,cu,y0+hut.rise+.12,cv,[[.19,-.1],[.17,0],[.09,.12],[.045,.3],[.03,.4],[.004,.42]],{sides:10})
  if(n===3||n===0){
   const x=cu+(n?-1.3:1.2),z=cv+(n?-1.4:1.1)
   R.box('render',0xe0ddd3,x,y0+hut.rise*.72+.2,z,.46,1.5,.46,{bevel:.015});R.box('cast',0x9d988d,x,y0+hut.rise*.72+.99,z,.62,.09,.62,{bevel:.015});R.box('plain',0x2b2927,x,y0+hut.rise*.72+1.04,z,.26,.02,.26,{near:true,bevel:0})
   R.box('sheet',0x5b5d5c,x,y0+hut.rise*.72-.38,z,.6,.2,.6,{bevel:.01})
  }
 })
}
