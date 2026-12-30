// One tile of the town for world-audit.mjs: rasters of 0.25 m over a 128 m square plus 8 m around
// it, filled with the finished triangles, and the checks that read them. Runs in worker threads.
//
// Layers: up to six upward faces per cell near the ground, highest first. Painted marks are kept apart.
// vox:   one bit per 10 cm above the ground up to 3.2 m, set where anything is drawn.
// obs:   built geometry between 0.3 and 1.8 m above the ground, thing: furniture, fences, plants there.
// solid: collision footprints, lane: carriageways of the road network with the depth from their edge.
import {C} from './world-audit-load.mjs'
const {floor,ceil,min,max,abs,hypot,sqrt,round,PI,cos,sin,atan2}=Math
export const TILE=128,CELL=.25,PAD=32,N=TILE/CELL,W=N+2*PAD,L=6
export const HARD=new Uint8Array(64);for(const c of [C.ASPH,C.PAVE,C.GRAVEL,C.HARD,C.KERB,C.PITCH,C.OTHER])HARD[c]=1
export const GREEN=new Uint8Array(64);for(const c of [C.GRASS,C.SOIL])GREEN[c]=1
// Slim things leave the outline of their triangles, an arm above the head is no obstacle.
const SLIM=new Uint8Array(64);for(const c of [C.POLE,C.SIGN,C.TREE])SLIM[c]=1
const PROP=new Uint8Array(64);for(const c of [C.FENCE,C.GATE,C.POLE,C.SIGN,C.BENCH,C.BIN,C.TREE,C.PLANT,C.TABLE,C.YARD])PROP[c]=1

export class Tile{
 constructor(S){
  this.S=S;const n=W*W
  this.LY=new Float32Array(n*L);this.LP=new Int32Array(n*L);this.LN=new Uint8Array(n)
  this.terr=new Float32Array(n);this.mark=new Int32Array(n)
  this.tc=new Uint8Array(n);this.ty=new Float32Array(n);this.tp=new Int32Array(n)
  this.obs=new Int32Array(n);this.thing=new Int32Array(n);this.tcls=new Uint8Array(n)
  this.solid=new Int32Array(n);this.lane=new Int32Array(n);this.depth=new Float32Array(n)
  this.down=new Int32Array(n);this.lab=new Int32Array(n);this.stack=new Int32Array(n);this.tmp=new Uint8Array(n);this.stairs=new Uint8Array(n);this.vox=new Uint32Array(n);this.close=new Uint8Array(n)
 }
 cell(x,z){const i=floor((x-this.x0)/CELL),j=floor((z-this.z0)/CELL);return i<0||j<0||i>=W||j>=W?-1:j*W+i}
 at(i){return [this.x0+(i%W+.5)*CELL,this.z0+(floor(i/W)+.5)*CELL]}
 core(x,z){return x>=this.cx&&x<this.cx+TILE&&z>=this.cz&&z<this.cz+TILE}
 // ---- filling ------------------------------------------------------------------------------------
 build(tx,tz){
  const {S}=this,{P,R,ix}=S
  this.cx=ix.x0+tx*TILE;this.cz=ix.z0+tz*TILE;this.x0=this.cx-PAD*CELL;this.z0=this.cz-PAD*CELL
  this.LN.fill(0);this.terr.fill(-1e9);this.mark.fill(-1);this.obs.fill(-1);this.thing.fill(-1);this.tcls.fill(0);this.solid.fill(-1);this.lane.fill(-1);this.depth.fill(0);this.down.fill(-1);this.stairs.fill(0);this.vox.fill(0)
  this.faults=[];this.kinds=new Map()
  const t=tz*ix.nx+tx,from=ix.at[t],to=ix.at[t+1];this.rows=ix.list.subarray(from,to)
  // 1. The land: base mesh, embankments, river banks.
  for(const r of this.rows){const p=R.part[r];if(S.base[p])this.ground(r,true)}
  this.fillLand()
  // 2. Everything else that lies on it.
  for(const r of this.rows){const p=R.part[r],c=P.cls[p];if(!S.base[p]&&(c===C.BUILD||c===C.STAIRS||c===C.KIOSK||c===C.HOUSE))this.ground(r,false)}
  this.tops()
  // 3. What stands on it.
  for(const r of this.rows){
   const p=R.part[r],c=P.cls[p]
   if(S.base[p]||c===C.FLAT||c===C.DOOR||c===C.RAIL)continue
   if(PROP[c]&&S.small[p]&&!SLIM[c])this.boxed(r,c);else this.stand(r,c)
  }
  this.polygons();this.roads();this.reach()
 }
 put(i,y,p){
  const {LY,LP,LN}=this,b=i*L;let n=LN[i],k=0
  while(k<n&&LY[b+k]>y)k++
  if(k<n&&LP[b+k]===p&&LY[b+k]>y-.004||k>0&&LP[b+k-1]===p&&LY[b+k-1]<y+.004)return
  if(k>=L)return
  for(let q=min(n,L-1);q>k;q--){LY[b+q]=LY[b+q-1];LP[b+q]=LP[b+q-1]}
  LY[b+k]=y;LP[b+k]=p;if(n<L)LN[i]=n+1
 }
 // Cells within 1.5 m of anything that is not bare land: the fine checks look only there.
 reach(){
  const {close,tc,solid,tmp}=this
  for(let i=0;i<W*W;i++)tmp[i]=HARD[tc[i]]||solid[i]>=0?1:0
  for(let z=0,i=0;z<W;z++){let n=0;for(let x=0;x<W;x++,i++){n=tmp[i]?7:n-1;close[i]=n>0?1:0}n=0;for(let x=W-1,k=i-1;x>=0;x--,k--){n=tmp[k]?7:n-1;if(n>0)close[k]=1}}
  for(let x=0;x<W;x++){let n=0;for(let i=x;i<W*W;i+=W){const v=close[i]&1;n=v?7:n-1;if(n>0)close[i]|=2}n=0;for(let i=W*W-W+x;i>=0;i-=W){const v=close[i]&1;n=v?7:n-1;if(n>0)close[i]|=2}}
 }
 // Upward faces of a row. The land takes all of them, the rest only what lies near the land.
 ground(r,land){
  const {S,x0,z0,terr}=this,{P,R,pos,idx,gp,gi}=S,p=R.part[r],g=P.geo[p],m=R.m,o=r*16,v0=gp[g]*3,cls=P.ground[p],mark=cls===C.MARK
  const b=r*6
  if(!land&&R.box[b+1]>this.high+.7)return
  const step=P.cls[p]===C.STAIRS,front=P.front[p]
  const a0=m[o],a4=m[o+4],a8=m[o+8],a12=m[o+12]-x0,b0=m[o+1],b4=m[o+5],b8=m[o+9],b12=m[o+13],c0=m[o+2],c4=m[o+6],c8=m[o+10],c12=m[o+14]-z0
  const flip=(a0*(b4*c8-c4*b8)-a4*(b0*c8-c0*b8)+a8*(b0*c4-c0*b4))<0?-1:1,side=W*CELL
  for(let i=gi[g]+P.from[p],e=i+P.count[p];i<e;i+=3){
   const A=v0+idx[i]*3,B=v0+idx[i+1]*3,D=v0+idx[i+2]*3
   const ax=a0*pos[A]+a4*pos[A+1]+a8*pos[A+2]+a12,bx=a0*pos[B]+a4*pos[B+1]+a8*pos[B+2]+a12,dx=a0*pos[D]+a4*pos[D+1]+a8*pos[D+2]+a12
   if(ax<0&&bx<0&&dx<0||ax>side&&bx>side&&dx>side)continue
   const az=c0*pos[A]+c4*pos[A+1]+c8*pos[A+2]+c12,bz=c0*pos[B]+c4*pos[B+1]+c8*pos[B+2]+c12,dz=c0*pos[D]+c4*pos[D+1]+c8*pos[D+2]+c12
   if(az<0&&bz<0&&dz<0||az>side&&bz>side&&dz>side)continue
   const ny=(bz-az)*(dx-ax)-(bx-ax)*(dz-az);if(abs(ny)<1e-9)continue
   const ay=b0*pos[A]+b4*pos[A+1]+b8*pos[A+2]+b12,by=b0*pos[B]+b4*pos[B+1]+b8*pos[B+2]+b12,dy=b0*pos[D]+b4*pos[D+1]+b8*pos[D+2]+b12
   if(!land&&min(ay,by,dy)>this.high+.7)continue
   const nx=(by-ay)*(dz-az)-(bz-az)*(dy-ay),nz=(bx-ax)*(dy-ay)-(by-ay)*(dx-ax)
   if(abs(ny)<.6*sqrt(nx*nx+ny*ny+nz*nz))continue
   // Back face of a one-sided material: a surface that nobody sees from above.
   const up=ny*flip>0?1:-1,hidden=front===1&&up<0||front===2&&up>0
   if(hidden&&land)continue
   const kx=-nx/ny,kz=-nz/ny,y0=ay-kx*ax-kz*az
   const j0=max(0,ceil(min(az,bz,dz)/CELL-.5)),j1=min(W-1,floor(max(az,bz,dz)/CELL-.5))
   for(let j=j0;j<=j1;j++){
    const z=(j+.5)*CELL;let lo=1e9,hi=-1e9
    if(az<=z!==bz<=z){const x=ax+(z-az)*(bx-ax)/(bz-az);if(x<lo)lo=x;if(x>hi)hi=x}
    if(bz<=z!==dz<=z){const x=bx+(z-bz)*(dx-bx)/(dz-bz);if(x<lo)lo=x;if(x>hi)hi=x}
    if(dz<=z!==az<=z){const x=dx+(z-dz)*(ax-dx)/(az-dz);if(x<lo)lo=x;if(x>hi)hi=x}
    const i0=max(0,ceil(lo/CELL-.5)),i1=min(W-1,ceil(hi/CELL-.5)-1)
    for(let q=i0;q<=i1;q++){
     const k=j*W+q,y=y0+kx*(q+.5)*CELL+kz*z
     if(land){this.put(k,y,p);continue}
     const h=y-terr[k];if(h>.7||h<-.7)continue
     if(hidden){if(this.down[k]<0)this.down[k]=p;continue}
     if(mark){this.mark[k]=p;continue}
     if(step)this.stairs[k]=1
     this.put(k,y,p)
    }
   }
  }
 }
 // Height of the land everywhere: highest base surface, holes take the nearest value.
 fillLand(){
  const {terr,LY,LN,LP,stack}=this,{P}=this.S;let n=0,hi=-1e9
  for(let i=0;i<W*W;i++)if(LN[i]){
   let k=0;while(k<LN[i]-1&&P.ground[LP[i*L+k]]===C.MARK)k++
   terr[i]=LY[i*L+k];stack[n++]=i;if(terr[i]>hi)hi=terr[i]
   // Marks of the base mesh go to their own raster.
   if(P.ground[LP[i*L]]===C.MARK){this.mark[i]=LP[i*L];for(let q=0;q<LN[i]-1;q++){LY[i*L+q]=LY[i*L+q+1];LP[i*L+q]=LP[i*L+q+1]}LN[i]--}
  }
  this.high=n?hi:-1e9
  for(let q=0;q<n;q++){const i=stack[q],x=i%W,y=terr[i];for(const k of [x?i-1:-1,x<W-1?i+1:-1,i-W,i+W])if(k>=0&&k<W*W&&terr[k]<-1e8){terr[k]=y;stack[n++]=k}}
 }
 tops(){
  const {tc,ty,tp,LN,LY,LP,terr}=this,{P}=this.S
  for(let i=0;i<W*W;i++){
   if(!LN[i]){tc[i]=0;ty[i]=terr[i];tp[i]=-1;continue}
   // Within a centimetre the polygon offset of the material decides what is seen.
   let k=0;for(let q=1;q<LN[i];q++)if(LY[i*L]-LY[i*L+q]<.01&&P.poly[LP[i*L+q]]<P.poly[LP[i*L+k]]-.9)k=q
   tp[i]=LP[i*L+k];ty[i]=LY[i*L+k];tc[i]=P.ground[tp[i]]
  }
 }
 // Footprint of a small thing from the box of its model.
 boxed(r,c){
  const {S,thing,tcls,ty}=this,{P,R,geoBox}=S,g=P.geo[R.part[r]]*6,o=r*16,m=R.m,b=r*6
  const mx=(R.box[b]+R.box[b+3])/2,mz=(R.box[b+2]+R.box[b+5])/2,k=this.cell(mx,mz)
  const y=k<0?this.high:ty[k];if(R.box[b+4]<y+.3||R.box[b+1]>y+1.8)return
  const q=[[0,2],[3,2],[3,5],[0,5]].map(([u,v])=>{const X=geoBox[g+u],Z=geoBox[g+v],Y=geoBox[g+1];return [m[o]*X+m[o+4]*Y+m[o+8]*Z+m[o+12],m[o+2]*X+m[o+6]*Y+m[o+10]*Z+m[o+14]]})
  const {vox}=this,lo=R.box[b+1],hi=R.box[b+4]
  this.fill(q,i=>{vox[i]|=bits(lo-ty[i],hi-ty[i]);if(tcls[i]!==C.FENCE&&tcls[i]!==C.GATE||c===C.GATE){thing[i]=r;tcls[i]=c}},true)
 }
 // Cells of a convex outline, with its border when thin.
 fill(q,f,border){
  const p=q.map(([x,z])=>[(x-this.x0)/CELL,(z-this.z0)/CELL])
  const j0=max(0,ceil(min(...p.map(a=>a[1]))-.5)),j1=min(W-1,floor(max(...p.map(a=>a[1]))-.5))
  for(let j=j0;j<=j1;j++){
   const z=j+.5,xs=[]
   for(let i=0,k=p.length-1;i<p.length;k=i++){const [ax,az]=p[k],[bx,bz]=p[i];if(az<=z!==bz<=z)xs.push(ax+(z-az)*(bx-ax)/(bz-az))}
   xs.sort((a,b)=>a-b)
   for(let s=0;s+1<xs.length;s+=2)for(let i=max(0,ceil(xs[s]-.5)),e=min(W-1,floor(xs[s+1]-.5));i<=e;i++)f(j*W+i)
  }
  if(border)for(let i=0,k=p.length-1;i<p.length;k=i++)this.line(p[k][0],p[k][1],p[i][0],p[i][1],f)
 }
 line(ax,az,bx,bz,f){
  const n=max(1,ceil(max(abs(bx-ax),abs(bz-az))*1.5))
  for(let s=0;s<=n;s++){const x=floor(ax+(bx-ax)*s/n),z=floor(az+(bz-az)*s/n);if(x>=0&&z>=0&&x<W&&z<W)f(z*W+x)}
 }
 // Built triangles between 0.3 and 1.8 m above the ground leave their outline.
 stand(r,c){
  const {S,x0,z0,ty,obs,thing,tcls,vox}=this,{P,R,pos,idx,gp,gi}=S,p=R.part[r],g=P.geo[p],m=R.m,o=r*16,v0=gp[g]*3,b=r*6,side=W*CELL
  if(R.box[b+1]>this.high+3.2)return
  const prop=PROP[c]||c===C.STAIRS
  for(let i=gi[g]+P.from[p],e=i+P.count[p];i<e;i+=3){
   const t=T3
   for(let k=0;k<3;k++){const v=v0+idx[i+k]*3,X=pos[v],Y=pos[v+1],Z=pos[v+2];t[k*3]=m[o]*X+m[o+4]*Y+m[o+8]*Z+m[o+12]-x0;t[k*3+1]=m[o+1]*X+m[o+5]*Y+m[o+9]*Z+m[o+13];t[k*3+2]=m[o+2]*X+m[o+6]*Y+m[o+10]*Z+m[o+14]-z0}
   const loX=min(t[0],t[3],t[6]),hiX=max(t[0],t[3],t[6]),loZ=min(t[2],t[5],t[8]),hiZ=max(t[2],t[5],t[8])
   if(hiX<0||loX>side||hiZ<0||loZ>side)continue
   const kx=min(W-1,max(0,floor((loX+hiX)/2/CELL))),kz=min(W-1,max(0,floor((loZ+hiZ)/2/CELL))),y=ty[kz*W+kx],lo=y+.3,hi=y+1.8,loY=min(t[1],t[4],t[7]),hiY=max(t[1],t[4],t[7])
   if(hiY<y+.03||loY>y+3.2)continue
   // Level faces are filled, steep ones leave the line of each metre of their height.
   const ux=t[3]-t[0],uy=t[4]-t[1],uz=t[5]-t[2],wx=t[6]-t[0],wy=t[7]-t[1],wz=t[8]-t[2],ny=uz*wx-ux*wz
   if(abs(ny)>1e-7&&abs(ny)>.5*hypot(uy*wz-uz*wy,ny,ux*wy-uy*wx)){const h=(loY+hiY)/2-y;if(hiY-loY<.25)this.fill([[t[0]+x0,t[2]+z0],[t[3]+x0,t[5]+z0],[t[6]+x0,t[8]+z0]],k=>{vox[k]|=bits(h-.05,h+.01)},true)}
   else for(let a=0;a<3.2;a+=.8){if(hiY<y+a||loY>y+a+.8)continue;const q=band(t,y+a,y+a+.8);if(q.length<2)continue;let u0=9,u1=-9;for(const v of q){const h=v[2]-y;if(h<u0)u0=h;if(h>u1)u1=h}const w=bits(u0,u1);for(let e=0,u=q.length-1;e<q.length;u=e++)this.line(q[u][0]/CELL,q[u][1]/CELL,q[e][0]/CELL,q[e][1]/CELL,k=>{vox[k]|=w})}
   if(hiY<lo||loY>hi)continue
   const q=band(t,lo,hi);if(q.length<2)continue
   const f=prop?k=>{if(thing[k]<0||tcls[k]===C.PLANT){thing[k]=r;tcls[k]=c}}:k=>{if(obs[k]<0)obs[k]=r}
   for(let a=0,u=q.length-1;a<q.length;u=a++)this.line(q[u][0]/CELL,q[u][1]/CELL,q[a][0]/CELL,q[a][1]/CELL,f)
  }
 }
 // A footprint with walls of more than 2 m around it is a house, the rest are planters, walls, bodies.
 house(s){return s>=0&&!this.S.solids[s].open&&this.walled(s)}
 walled(s){
  let v=this.kinds.get(s);if(v!==undefined)return v
  const h=this.S.solids[s];if(h.area<7){this.kinds.set(s,false);return false}
  let n=0,w=0
  for(let i=0,j=h.p.length-1;i<h.p.length;j=i++){const [ax,az]=h.p[j],[bx,bz]=h.p[i],l=hypot(bx-ax,bz-az);for(let d=.25;d<l;d+=.5){const k=this.cell(ax+(bx-ax)*d/l,az+(bz-az)*d/l);if(k<0||k%W<2||k%W>W-3||k<2*W||k>=W*W-2*W)continue;n++;let hit=false;for(let q=-2;q<3&&!hit;q++)for(let u=-2;u<3;u++)if(this.vox[k+q*W+u]&TALL){hit=true;break}if(hit)w++}}
  v=n>2&&w/n>.3;this.kinds.set(s,v);return v
 }
 polygons(){
  const {S,solid}=this
  for(const s of S.solidGrid.near([this.x0,this.z0,this.x0+W*CELL,this.z0+W*CELL])){
   const h=S.solids[s];if(h.box[2]<this.x0||h.box[0]>this.x0+W*CELL||h.box[3]<this.z0||h.box[1]>this.z0+W*CELL)continue
   this.fill(h.p,i=>{if(solid[i]<0||S.solids[solid[i]].open)solid[i]=s},false)
  }
 }
 roads(){
  const {S,lane,depth}=this,x1=this.x0+W*CELL,z1=this.z0+W*CELL
  for(const [k,a,b,h] of S.roadGrid.near([this.x0,this.z0,x1,z1])){
   const i0=max(0,floor((min(a[0],b[0])-h-this.x0)/CELL)),i1=min(W-1,floor((max(a[0],b[0])+h-this.x0)/CELL)),j0=max(0,floor((min(a[1],b[1])-h-this.z0)/CELL)),j1=min(W-1,floor((max(a[1],b[1])+h-this.z0)/CELL))
   const dx=b[0]-a[0],dz=b[1]-a[1],q=dx*dx+dz*dz||1
   for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
    const x=this.x0+(i+.5)*CELL,z=this.z0+(j+.5)*CELL,t=max(0,min(1,((x-a[0])*dx+(z-a[1])*dz)/q)),d=h-hypot(a[0]+dx*t-x,a[1]+dz*t-z)
    const c=j*W+i;if(d>0&&d>depth[c]){depth[c]=d;lane[c]=k}
   }
  }
 }
 // ---- helpers of the checks -----------------------------------------------------------------------
 // Connected cells of a mask (8 neighbours). Gives {n,cells} through a callback, cells is a view.
 regions(mask,f){
  const {lab,stack}=this,first=mask.indexOf(1);if(first<0)return;lab.fill(0);let id=0
  for(let s=first;s<W*W;s++)if(mask[s]&&!lab[s]){
   id++;let n=0,h=0;stack[n++]=s;lab[s]=id
   while(h<n){
    const i=stack[h++],x=i%W
    for(let dz=-W;dz<=W;dz+=W)for(let dx=-1;dx<2;dx++){
     const k=i+dz+dx;if(k<0||k>=W*W||x+dx<0||x+dx>=W||!mask[k]||lab[k])continue
     lab[k]=id;stack[n++]=k
    }
   }
   f(stack.subarray(0,n),id)
  }
 }
 has(i,test,below=.25){const {LN,LY,LP}=this;for(let k=0;k<LN[i];k++)if(LY[i*L]-LY[i*L+k]<below&&test(this.S.P.ground[LP[i*L+k]],LP[i*L+k]))return LP[i*L+k];return -1}
 owner(p){return p<0?'':this.S.owners[this.S.P.obj[p]]}
 say(cat,x,z,size,extra={}){if(extra.mods)extra.mods=[...new Set(extra.mods)];if(this.core(x,z))this.faults.push({cat,x:round(x*100)/100,z:round(z*100)/100,size:round(size*100)/100,...extra})}
}
const T3=new Float64Array(9)
// Slices of 10 cm between two heights.
export const TALL=0x01f00000
export function bits(lo,hi){const a=max(0,floor(lo*10)),b=min(31,floor(hi*10));if(b<a||b<0||a>31)return 0;return (b===31?0xffffffff:(1<<b+1)-1)&~((1<<a)-1)}
function band(t,lo,hi){
 let q=[[t[0],t[2],t[1]],[t[3],t[5],t[4]],[t[6],t[8],t[7]]]
 for(const [y,s] of [[lo,1],[hi,-1]]){
  const n=[]
  for(let i=0,k=q.length-1;i<q.length;k=i++){
   const a=q[k],b=q[i],u=(a[2]-y)*s,v=(b[2]-y)*s
   if(u>=0!==v>=0){const f=u/(u-v);n.push([a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,y])}
   if(v>=0)n.push(b)
  }
  q=n
 }
 return q
}
