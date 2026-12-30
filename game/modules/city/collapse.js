// What a car does to a building: from the energy of the blow to the hole, the broken walls
// and the rooms behind them. Pure, Node can run it; impacts.js gives it the triangles of the
// house and puts the result into the town.
//
//   severity(energy)      {level 0..3, v}: 0 nothing, 1 cracks and panes, 2 a hole in the
//                         ground floor, 3 part of the house comes down. v is the speed in
//                         m/s of a car of 1790 kg with the same energy
//   site(polys,x,z,nx,nz) the facade that was hit
//   survey(site,tris)     storeys, eaves, roof and the true plane of the wall
//   ruin(site,house,v,level,random,limits)  volumes to cut, broken geometry, pieces that fall
import {block,mesher,normal} from './engine/tile-cut.js'
import {box,frame,room,finish,uses,seeded} from './rooms.js'
export {seeded}
export const MASS=1790,LIGHT=7,MEDIUM=11,HARD=18.3
const {min,max,abs,hypot,floor,ceil,round,PI}=Math,clamp=(v,a,b)=>v<a?a:v>b?b:v
export function severity(energy,limit=3){
 const v=Math.sqrt(2*max(0,energy||0)/MASS)
 return {v,level:min(limit,v<LIGHT?0:v<MEDIUM?1:v<HARD?2:3)}
}
// Share of the kinetic energy that the building takes. Monotone within a level; a wall that
// gives way takes less than one that holds, which stops the car (0).
export const absorbs=(level,v)=>level===3?.8:level===2?clamp(.46+(MEDIUM+5-v)*.008,.4,.5):0

export const areaOf=p=>{let s=0;for(let i=0,j=p.length-1;i<p.length;j=i++)s+=p[j][0]*p[i][1]-p[i][0]*p[j][1];return abs(s)/2}
export const within=(p,x,z)=>{let r=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const [a,b]=p[i],[c,d]=p[j];if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)r=!r}return r}
// Distance to a polygon's outline.
export function outline(p,x,z){let best=1e9;for(let i=0;i<p.length;i++){const [a,b]=p[i],[c,d]=p[(i+1)%p.length],u=c-a,v=d-b,t=clamp(((x-a)*u+(z-b)*v)/(u*u+v*v||1),0,1);best=min(best,hypot(x-a-t*u,z-b-t*v))}return best}

export function site(polys,x,z,nx,nz,reach=1.5){
 let best=null,near=reach
 for(const p of polys||[])for(let i=0;i<p.length;i++){
  const [a,b]=p[i],[c,d]=p[(i+1)%p.length],dx=c-a,dz=d-b,l=hypot(dx,dz);if(l<.05)continue
  const t=clamp(((x-a)*dx+(z-b)*dz)/l,0,l),X=a+dx*t/l,Z=b+dz*t/l
  // Head on edges win over the side of a pillar at the same distance.
  const q=hypot(x-X,z-Z)+(1-abs(dz*nx-dx*nz)/l)*.35
  if(q>=near)continue
  near=q;const s=dz*nx-dx*nz>0?1:-1;best={poly:p,x:X,z:Z,nx:dz/l*s,nz:-dx/l*s,i}
 }
 if(!best)return null
 const s=best,p=s.poly,A=[s.nz,-s.nx]
 // The straight part of the wall, over corners of less than 10 degrees.
 const u=q=>(q[0]-s.x)*A[0]+(q[1]-s.z)*A[1],d=q=>(q[0]-s.x)*s.nx+(q[1]-s.z)*s.nz
 s.left=s.right=0
 for(const way of [1,-1]){
  let k=way>0?s.i:s.i+1;const n=p.length
  for(let c=0;c<=n;c++){const q=p[((k%n)+n)%n];if(abs(d(q))>.35&&c)break;s.left=max(s.left,-u(q));s.right=max(s.right,u(q));k-=way}
 }
 s.area=areaOf(p)
 // How deep the house is, measured at some places behind the wall.
 const deep=a=>{let r=0;for(let t=.3;t<40;t+=.25){if(!within(p,s.x+a*A[0]+t*s.nx,s.z+a*A[1]+t*s.nz))break;r=t}return r}
 s.deep=deep
 s.depth=deep(clamp(0,-s.left+.3,s.right-.3))
 s.small=s.area<16||s.depth<2.2
 return s
}

// tris: 9 numbers per triangle in the world. Without any the house is judged by its size.
export function survey(s,tris,y){
 const A=[s.nz,-s.nx],planes=new Map(),w=min(4,max(1.2,min(s.left,s.right)+1))
 let top=y,eaves=y,n=0
 for(let t=0;t<tris.length;t+=9){
  const a=[tris[t],tris[t+1],tris[t+2]],b=[tris[t+3],tris[t+4],tris[t+5]],c=[tris[t+6],tris[t+7],tris[t+8]]
  const mx=(a[0]+b[0]+c[0])/3-s.x,mz=(a[2]+b[2]+c[2])/3-s.z,u=mx*A[0]+mz*A[1],d=mx*s.nx+mz*s.nz
  if(u<-s.left-1||u>s.right+1||d<-1.5||d>s.depth+1)continue
  const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2],N=[uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx],l=hypot(...N);if(l<1e-6)continue
  const high=max(a[1],b[1],c[1]);if(high>y+90)continue
  n++;if(d>-.2)top=max(top,high)
  if(abs(N[1])/l<.2&&(N[0]*s.nx+N[2]*s.nz)/l<-.94&&abs(d)<1.1){
   const k=round(d*12);planes.set(k,(planes.get(k)||0)+l/2*(abs(u)<w?1.6:1)*(1-abs(d)*.3))
   if(abs(d)<.6)eaves=max(eaves,high)
  }
 }
 let plane=0,most=0;for(const [k,v] of planes)if(v>most){most=v;plane=k/12}
 const known=most>.8;if(!known){eaves=y+(s.small?2.4:s.area>260?8.8:5.6);top=eaves+(s.area>260?.4:2.2)}
 top=max(top,eaves);if(top-eaves>9)top=eaves+9
 // A gable carries the wall up to the ridge. The floors end where the roof begins at the sides.
 const height=eaves-y,storeys=max(1,round((height>4.4&&top-eaves<.6&&s.area<260&&height%2.9<1.9?height-.6:height)/2.95)),storey=height/storeys
 return {y,plane,eaves,top,storeys,storey,known,n}
}

// Some houses already have a modelled inside. Level ground well behind the wall shows it.
export function inhabited(tris,s,y){
 let area=0;for(let t=0;t<tris.length;t+=9){
  const h=(tris[t+1]+tris[t+4]+tris[t+7])/3-y;if(h>2.2||h<-.3)continue
  const x=(tris[t]+tris[t+3]+tris[t+6])/3,z=(tris[t+2]+tris[t+5]+tris[t+8])/3,d=(x-s.x)*s.nx+(z-s.z)*s.nz;if(d<1.2||d>s.depth-1||!within(s.poly,x,z))continue
  const ux=tris[t+3]-tris[t],uz=tris[t+5]-tris[t+2],vx=tris[t+6]-tris[t],vz=tris[t+8]-tris[t+2];area+=abs(ux*vz-uz*vx)/2
 }
 return area>12
}

// limits {shop,seed,ground(x,z),free(x,z)}: free tells that no other house stands at a place
export function ruin(s,house,v,level,random,{shop=false,use=null,ground=()=>house.y,free=()=>true,rooms=true}={}){
 const y=house.y,c={x:s.x+s.nx*house.plane,y,z:s.z+s.nz*house.plane,nx:s.nx,nz:s.nz},G=frame(c)
 const r=random,vols=[],pieces=[],m=mesher(),depth=max(.4,s.depth-house.plane),left=s.left,right=s.right,length=left+right

 if(level<=1){
  // Cracks and a bite out of the plaster. The wall still stands.
  scrape(m,G,r,v,house);loot(pieces,G,r,{n:10+v*2|0,w:1,h:1.5,brick:.25});return {c,vols,mesh:m,pieces,level:1,region:null,house}
 }
 const thick=.3,rise=house.eaves-y
 let W,D,H,x0,x1,openLeft=false,openRight=false
 if(level===2){
  // Wider than the car, and at speed deep enough for all of it to go in.
  W=clamp(1.2+(v-MEDIUM)*.12,1.2,2.5);D=min(clamp(1.5+(v-MEDIUM-2)*.32,1.5,4.4),depth*.55);H=min(clamp(2.05+(v-MEDIUM)*.09,2.05,3),rise-.25,house.storey>3.6?3.2:house.storey-.2)
  x0=-W;x1=W;if(s.small){D=depth+.6;H=min(H,rise+.4)}
  // Keep a post of wall at the corner.
  if(x0<-left+.35)x0=min(-.5,-left+.35);if(x1>right-.35)x1=max(.5,right-.35)
 }else{
  W=clamp(2.4+(v-HARD)*.2,2.4,5.2);D=clamp(2.1+(v-HARD)*.19,2.1,5.2);x0=-W;x1=W
  if(left<W+1.3){x0=-left;openLeft=free(...at(c,-left-1.1,1));if(!openLeft)x0=-left+.25}
  if(right<W+1.3){x1=right;openRight=free(...at(c,right+1.1,1));if(!openRight)x1=right-.25}
  // Up to about half of a small house, never more of it.
  D=min(D,depth*.52);D=min(D,max(1.4,s.area*.5/max(1,x1-x0)))
  const floors=min(house.storeys,2+floor((v-HARD)/4.5))
  H=floors>=house.storeys?house.top-y+1.5:floors*house.storey+.35
 }
 const roofed=level===3&&H>rise+.4,out=level===3?-1.7:-.75,shift=x0+x1,columns=[]
 // Columns of different width and depth make the broken edge.
 for(let a=x0;a<x1-.01;){
  let w=.36+r()*.3;if(x1-a-w<.3)w=x1-a
  const u=(a+w/2-shift/2)/((x1-x0)/2),soften=1-.38*(openLeft&&u<0||openRight&&u>0?0:u*u)
  const d=max(.5,D*soften+(r()-.5)*(level===3?.7:.3)),h=roofed?H:max(level===2?1.2:house.storey*.8,H-(level===2?.75:1.1)*max(0,abs(u)-.35)-r()*.45)
  columns.push({a0:a,a1:a+w,d,h});a+=w
 }
 const floorAt=max(.03,...[0,.35,.7,1].flatMap(k=>[x0,0,x1].map(a=>ground(...at(c,a,min(depth-.4,D+2)*k))-y+.03)));const fy=min(floorAt,.6)
 for(const q of columns)vols.push(block(c,q.a0,q.a1,.1,q.h,out,q.d))
 // Teeth: bricks do not break along a plumb line.
 const top=min(H,roofed?H:H-.3),jambs=[[],[]]
 for(const [k,e,open] of [[0,x0,openLeft],[1,x1,openRight]]){
  const way=k?1:-1,q=k?columns.at(-1):columns[0]
  if(open){vols.push(block(c,k?e:e-1.7,k?e+1.7:e,.1,q.h,out,q.d));continue}
  const lean=level===3?.16*min(1,rise/6):0
  for(let h=.1;h<min(top,q.h);){
   const b=min(.2+floor(r()*3)*.2,q.h-h),t=.05+r()*(level===3?.55:.24)+lean*max(0,h/rise)*1.6,dd=max(.45,q.d-.15-r()*.5)
   if(b>.02)vols.push(block(c,k?e:e-t,k?e+t:e,h,h+b,out,dd));jambs[k].push([h,h+b,t]);h+=b
  }
 }
 const region={x0:openLeft?x0-1.2:x0,x1:openRight?x1+1.2:x1,d:min(...columns.map(q=>q.d)),D:max(...columns.map(q=>q.d)),H,out,roofed,openLeft,openRight,left:openLeft,columns}
 if(rooms||s.small)walls()
 let inner=null
 if(rooms&&!s.small&&depth>2.4)inner=interior()
 fall()
 const line=s.small?null:{box:shell(),poly:s.poly,y,test:(x,Y,z)=>Y>y+.4&&(within(s.poly,x,z)||outline(s.poly,x,z)<.75),wall:'render_white',roof:'wood_planks_brown'}
 return {c,vols,mesh:m,pieces,level,region,house,line,inner,floor:y+fy}

 function shell(){const b=[1e9,y+.4,1e9,-1e9,house.top+1,-1e9];for(const a of [x0-9,x1+9])for(const d of [-1,min(depth+1,D+11)]){const [X,Z]=at(c,a,d);b[0]=min(b[0],X);b[3]=max(b[3],X);b[2]=min(b[2],Z);b[5]=max(b[5],Z)}return b}
 // The thickness of the walls where they broke: bricks behind the plaster.
 function walls(){
  const t=s.small?min(.25,depth):thick,mid=()=>r()<.12?'brick_new':'block_clay',tint=()=>{const k=104+r()*36|0;return [k,k,k]}
  for(const k of [0,1]){
   if(k?openRight:openLeft){
    // a side wall that lost its front end
    const q=k?columns.at(-1):columns[0],e=k?right:-left,i=k?-1:1
    for(let h=.1;h<min(q.h,rise);){const b=min(.2+floor(r()*2)*.2,min(q.h,rise)-h);if(b<.03)break;const d=q.d-.02,l=.16+r()*.34;box(m,G,min(e+i*.02,e+i*t),max(e+i*.02,e+i*t),h,h+b-.008,d-r()*.22,d+l,mid(),tint());h+=b}
    continue
   }
   for(const [h0,h1,w] of jambs[k]){if(h0>rise)break;const e=k?x1+w:x0-w,i=k?1:-1,l=.14+r()*.2,b=min(h1,rise)-.008;if(b-h0<.02)continue;box(m,G,min(e-i*r()*.08,e+i*l),max(e-i*r()*.08,e+i*l),h0,b,.02,t,mid(),tint())}
  }
  if(!roofed)for(const q of columns)if(q.h<rise)box(m,G,q.a0,q.a1,q.h-r()*.06,min(rise,q.h+.24),.02,t,r()<.3?'concrete_cast':mid(),tint())
 }
 function interior(){
  const lip=level===3?.55:.0,far=min(depth-.25,D+(level===3?2.9:2.6)),d1=depth-.25-far<1.6?depth-.25:far
  const a0=openLeft?-left+thick:max(-left+thick,x0-(level===3?1.7:1.2)),a1=openRight?right-thick:min(right-thick,x1+(level===3?1.7:1.2))
  if(d1-region.d<1.2||a1-a0<1.4)return null
  const cut=a=>{for(const q of columns)if(a>=q.a0-.01&&a<=q.a1+.01)return q;return null}
  const slab=.2,plan=uses[use||(shop?'shop':house.storeys>3?'block':'house')],floors=[]
  const open=level===3?min(house.storeys,ceil((H-.3)/house.storey)):1
  for(let f=0;f<open;f++){
   const y0=f?f*house.storey:fy,ceiling=(f+1)*house.storey-slab,last=f===open-1
   // The floor reaches less far than the wall that fell. The one on the ground carries the car.
   const strips=[],step=.42
   for(let a=a0;a<a1-.01;a+=step){const b=min(a1,a+step),q=cut((a+b)/2),edge=f===0?.02:q&&q.h>y0?max(.32,q.d-lip-r()*.45):.32;strips.push({a0:a,a1:b,edge,q})}
   const front=a=>{let e=.32;for(const t of strips)if(a>=t.a0-.01&&a<=t.a1+.01)e=t.edge;return e}
   const n=max(1,round((a1-a0)/3.9)),walls=[a0];for(let k=1;k<n;k++)walls.push(a0+(a1-a0)*(k/n+(r()-.5)*.12));walls.push(a1)
   const list=[...plan[f?1:0]].sort(()=>r()-.5),kind=k=>f===0&&shop?'shop':list[k%list.length]
   const jag=[]
   for(let k=0;k<=n;k++){
    const w=walls[k],e=cut(w),rows=[];let h=y0
    while(h<ceiling-.02){const b=min(ceiling-h,.2+floor(r()*3)*.2),d=e&&h<e.h-.05?max(.32,(f?front(w):e.d-lip)+.12+(h-y0)*.12*(r()*.8+.3)+r()*.35):.32;rows.push([h,h+b,min(d,d1-.1)]);h+=b}
    jag.push(rows)
    if(k===0||k===n){const side=k?1:-1;for(const [u0,u1,d] of rows)box(m,G,min(w,w+side*.1),max(w,w+side*.1),u0,u1,d,d1,r()<.2?'brick_new':'block_clay',ONE,120,k?'L':'R');continue}
    for(const [u0,u1,d] of rows)box(m,G,w-.06,w+.06,u0,u1,d,d1,r()<.2?'brick_new':'block_clay',ONE,130,'B')
   }
   for(let k=0;k<n;k++){
    const u=kind(k),look=finish(u,r),A0=walls[k]+(k?.06:0),A1=walls[k+1]-(k<n-1?.06:0),R={a0:A0,a1:A1,y0:y0+.02,y1:ceiling,d1,use:u,finish:look,front:a=>f?front(a):max(front(a),(cut(a)?.d||0)*.92),leftFrom:jag[k],rightFrom:jag[k+1]}
    room(m,G,R,r);floors.push({f,use:u})
    for(const t of strips){
     const p=max(A0,t.a0),q=min(A1,t.a1);if(q-p<.01)continue
     m.quad(G.P(p,y0+.02,d1),G.P(q,y0+.02,d1),G.P(q,y0+.02,t.edge+(f?.05:0)),G.P(p,y0+.02,t.edge+(f?.05:0)),look.floor,ONE,Math.max(70,170-t.edge*18|0))
    }
   }
   box(m,G,a0,a1,y0,ceiling,d1,d1+.08,'block_clay',ONE,90)
   if(f===0)for(const t of strips)box(m,G,t.a0,t.a1,y0-.35,y0+.012,t.edge,d1,{side:'concrete_cast',top:'concrete_floor'},ONE,150,'BU')
   // concrete above this floor, with steel where it broke
   if(ceiling+slab<=rise+.02){
    const roomy=last&&!roofed
    for(const t of strips){
     const e=t.q&&t.q.h>ceiling+.05&&!roomy?max(.32,t.q.d-lip-r()*.45):.32
     if(!last)t.next=e
     box(m,G,t.a0,t.a1,ceiling,ceiling+slab-.004,e,d1,{side:'concrete_pitted',under:'render_white',top:'concrete_floor'},ONE,140,'B')
     if(e>.4)for(let k=0;k<2;k++)if(r()<.72)steel(t.a0+r()*(t.a1-t.a0),ceiling+.05+r()*.08,e)
    }
   }
  }
  // Under the roof: the boards of the attic floor reach through the whole house.
  if(roofed&&house.top-house.eaves>1){
   const e0=max(.35,region.d-.3);box(m,G,a0,a1,rise-.01,rise+.03,max(e0,D),min(depth-.2,D+9),'wood_planks_brown',ONE,120,'U')
   for(let a=a0+.3;a<a1;a+=.8){const q=cut(a);if(q)beam(a,rise+.12,q.d-.2-r()*.5,min(depth-.2,q.d+2.4))}
  }
  return {a0,a1,d1,floors:open,rooms:floors.length}
 }
 function beam(a,h,d0,d1){box(m,G,a-.05,a+.05,h-.08,h+.08,d0,d1,'wood_planks_dark',ONE,140)}
 function steel(a,h,d){
  let p=[a,h,d+.05],q=[a+(r()-.5)*.1,h-(r()-.3)*.12,d-.14-r()*.2];const e=[q[0]+(r()-.5)*.3,q[1]-r()*.35,q[2]-.05-r()*.2]
  for(const [u,w] of [[p,q],[q,e]])rod(u,w,.009)
 }
 function rod(p,q,w){
  const A=G.P(...p),B=G.P(...q),t=[B[0]-A[0],B[1]-A[1],B[2]-A[2]],l=hypot(...t)||1,k=t.map(e=>e/l),u=normal([0,0,0],k,abs(k[1])>.8?[1,0,0]:[0,1,0]),o=normal([0,0,0],k,u),n=5
  for(let i=0;i<n;i++){const a=i/n*2*PI,b=(i+1)/n*2*PI,N=g=>[0,1,2].map(e=>u[e]*Math.cos(g)+o[e]*Math.sin(g)),n0=N(a),n1=N(b),X=(P,g)=>P.map((e,j)=>e+g[j]*w);m.face(X(A,n0),X(A,n1),X(B,n1),'metal_rust',ONE,150,[n0,n1,n1]);m.face(X(A,n0),X(B,n1),X(B,n0),'metal_rust',ONE,150,[n0,n1,n0])}
 }
 // Everything that was in the hole has to come down.
 function fall(){
  const span=x1-x0,high=min(H,rise),push=clamp(v*.16,1,4.4)
  const part=(kind,a,h,d,size,more={})=>{const [X,Y,Z]=G.P(a,h,d),i=min(1,h/3);pieces.push({kind,x:X,y:Y,z:Z,size,yaw:Math.atan2(c.nx,c.nz),
   vx:c.nx*push*(1-i)*(.3+r())+c.nz*(r()-.5)*1.6-c.nx*r()*1.6*i,vz:c.nz*push*(1-i)*(.3+r())-c.nx*(r()-.5)*1.6-c.nz*r()*1.6*i,vy:r()*1.6*(1-i),spin:.6+r()*2.4,wait:h<2.4?r()*.05:.07*(h-2.2)+r()*.22,...more})}
  if(level===2){
   for(let a=x0+.35;a<x1;a+=.62)for(let h=.45;h<H-.2;h+=.6)if(r()<.7)part('wall',a+(r()-.5)*.2,h,.1,[.42+r()*.4,.36+r()*.34,.26])
   for(let k=0;k<54;k++)part('brick',x0+r()*span,.2+r()*H,.1+r()*.3,[.25,.13,.12])
   for(let k=0;k<30;k++)part('stone',x0+r()*span,.2+r()*H,r()*.4,[.07+r()*.16,.06+r()*.1,.07+r()*.14])
   for(let k=0;k<14;k++)part('glass',x0+r()*span,.9+r()*1.2,-.05,[.08+r()*.22,.006,.08+r()*.2])
   return
  }
  for(let h=.55;h<high-.2;h+=.95)for(let a=x0+.45;a<x1-.1;a+=.95)if(r()<.8)part('wall',a+(r()-.5)*.3,h,.12,[.6+r()*.75,.55+r()*.6,thick*.92])
  for(const [e,o] of [[-left+.15,openLeft],[right-.15,openRight]])if(o)for(let h=.6;h<high-.2;h+=1)for(let d=.7;d<D;d+=1)if(r()<.8)part('wall',e,h,d,[.6+r()*.6,.6+r()*.5,thick*.92],{yaw:Math.atan2(c.nx,c.nz)+PI/2})
  const storeys=floor((high+.3)/house.storey)
  for(let f=1;f<=storeys;f++)for(let a=x0+.6;a<x1-.2;a+=1.25)for(let d=.6;d<D-.6;d+=1.3)if(r()<.75)part('slab',a,f*house.storey,d,[.9+r()*.6,.18,.9+r()*.6],{flat:true,wait:.12*f+r()*.3})
  // A second fall: what hung over the edge gives way after a moment.
  for(let f=1;f<=storeys;f++)for(let a=x0+.5;a<x1;a+=1.2)if(r()<.5)part('slab',a,f*house.storey-.06,D-.25,[.8+r()*.4,.17,.6+r()*.4],{flat:true,wait:1.5+r()*1.6,vx:0,vz:0,vy:0,late:true})
  if(roofed){
   const pitch=(house.top-house.eaves)
   for(let k=0,n=min(130,span*D*5+span*8);k<n;k++){const d=-.5+r()*(D+.4);part('tile',x0-.3+r()*(span+.6),rise+.2+min(1,(d+.5)/max(2,depth/2))*pitch,d,[.26,.018,.4],{flat:true,wait:.1+r()*.9})}
   for(let a=x0+.3;a<x1;a+=.75)part('beam',a,rise+.35,D*.4,[.1,.14,1.4+r()*1.3],{flat:true,wait:.2+r()*.6})
  }
  for(let k=0,n=min(330,80+span*high*7);k<n;k++){const h=.2+r()*high;part('brick',x0+r()*span,h,.05+r()*.35,[.25,.13,.12])}
  for(let k=0;k<130;k++)part('stone',x0+r()*span,.2+r()*high,r()*D,[.08+r()*.26,.07+r()*.16,.08+r()*.22])
  for(let k=0;k<46;k++)part('glass',x0+r()*span,.9+r()*(high-1),-.05,[.08+r()*.26,.006,.08+r()*.22])
 }
}
const ONE=[128,128,128]
const at=(c,a,d)=>[c.x+a*c.nz+d*c.nx,c.z-a*c.nx+d*c.nz]
export {at}
// Dark lines that run away from the blow, and patches where the plaster is gone.
function scrape(m,G,r,v,house){
 const z=-.012,n=5+floor(v*.5),up=.65
 for(let k=0;k<n;k++){
  let a=(r()-.5)*.3,h=up+(r()-.5)*.3,w=.011+r()*.008,dir=k/n*2*PI+r()*.6
  for(let i=0;i<5+r()*4;i++){
   const l=.1+r()*.16,A=a+Math.cos(dir)*l,B=max(.05,h+Math.sin(dir)*l),nx=-Math.sin(dir)*w,ny=Math.cos(dir)*w,q=w*.75
   if(B>house.eaves-house.y)break
   m.quad(G.P(a-nx,h-ny,z),G.P(a+nx,h+ny,z),G.P(A+nx*q/w,B+ny*q/w,z),G.P(A-nx*q/w,B-ny*q/w,z),'plain_dark',[52,48,46],120)
   a=A;h=B;w=q;dir+=(r()-.5)*1.3
  }
 }
 for(let k=0;k<3;k++){
  const a=(r()-.5)*.9,h=up+(r()-.4)*.6,R=.16+r()*.2,c=9,p=[];for(let i=0;i<c;i++){const t=-i/c*2*PI,q=R*(.65+r()*.5);p.push(G.P(a+Math.cos(t)*q,max(.05,h+Math.sin(t)*q),-.008))}
  for(let i=2;i<c;i++)m.face(p[0],p[i-1],p[i],'block_clay',[118,112,108],150)
 }
}
function loot(pieces,G,r,{n,w,h,brick}){for(let k=0;k<n;k++){const [X,Y,Z]=G.P((r()-.5)*2*w,.3+r()*h,-.08);pieces.push({kind:r()<brick?'brick':r()<.4?'glass':'stone',x:X,y:Y,z:Z,size:[.05+r()*.1,.04+r()*.05,.05+r()*.09],yaw:0,vx:-G.D[0]*r()*1.8+(r()-.5),vz:-G.D[2]*r()*1.8+(r()-.5),vy:r()*1.5,spin:3,wait:0})}}

