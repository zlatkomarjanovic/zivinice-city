// World-metres flight guard. Share the existing movement and vegetation
// buckets. No render-mesh raycasts or scene-wide searches during flight.
const cell=(x,z)=>Math.floor(x/40)*10000+Math.floor(z/40)
function insideOrClose(p,x,z,r){
 let inside=false
 for(let a=p[p.length-1],i=0;i<p.length;i++){
  const b=p[i],dx=b[0]-a[0],dz=b[1]-a[1],u=x-a[0],v=z-a[1]
  if((a[1]>z)!==(b[1]>z)&&u<v*dx/dz)inside=!inside
  const t=Math.max(0,Math.min(1,(dx*u+dz*v)/(dx*dx+dz*dz||1)))
  if((u-t*dx)**2+(v-t*dz)**2<=r*r)return true
  a=b
 }
 return inside
}
export async function droneClearance({D,houseHeight,ground,lamps,breathe,solids,groveCells,network,shells=[],houses}){
 const roofs=new WeakMap(),trees=groveCells||new Map(),buildings=solids||new Map()
 const hardware=new Map(),open=new Set(D.openSites)
 const push=(map,key,value)=>{
  let a=map.get(key)
  if(!a)map.set(key,a=[])
  a.push(value)
 }
 function bucket(map,x,z,X,Z,r,entry){
  for(let i=Math.floor((Math.min(x,X)-r)/40);i<=Math.floor((Math.max(x,X)+r)/40);i++)
   for(let j=Math.floor((Math.min(z,Z)-r)/40);j<=Math.floor((Math.max(z,Z)+r)/40);j++)
    push(map,i*10000+j,entry)
 }
 let count=0
 for(const row of D.blocks){
  const [p,id]=row
  if(p.length<3||id===-102003||open.has(id)||D.retired?.has(id))continue
  roofs.set(p,(houseHeight(row)||7)+5)
  if(!solids){
   const xs=p.map(q=>q[0]),zs=p.map(q=>q[1])
   bucket(buildings,Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs),1,p)
  }
  if(!(++count%512))await breathe?.()
 }
 if(!groveCells)for(const t of D.trees||[])push(trees,Math.floor(t[0]/64)*2048+Math.floor(t[1]/64),t)
 // Ground colliders deliberately omit open halls, garages and entrances.
 // Keep a separate aerial envelope including balconies and roof overhangs.
 function guard(p,h,margin=1.9){
  if(p.length<3||!Number.isFinite(h))return
  const xs=p.map(q=>q[0]),zs=p.map(q=>q[1])
  bucket(hardware,Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs),margin,{p,r:margin,h})
 }
 for(const [p,h] of shells)guard(p,h)
 for(const [p,id] of D.blocks){
  if(!roofs.has(p)||!id||typeof id!=='number')continue
  guard(p,roofs.get(p))
 }
 for(const tile of Object.values(houses?.addresses||{}))for(const q of tile.sites){
  const p=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[
   q.x+(q.c*q.d*a-q.s*q.w*b)*.5,q.z+(q.s*q.d*a+q.c*q.w*b)*.5])
  guard(p,q.y-ground(q.x,q.z)+q.model.top+5,2)
 }
 function marker(x,z,r,h){
  if(Number.isFinite(x+z+r+h))bucket(hardware,x,z,x,z,r,{x,z,r,h})
 }
 for(const p of lamps?.poles||[])marker(p.x,p.z,2.35,p.modern?10:9.5)
 for(const p of D.poles||[])marker(p.x,p.z,(p.r||.25)+1,(p.h||8)+1.4)
 for(const [x,z,,,scale=1] of network?.towers||[])marker(x,z,6*scale+1,32*scale+1)
 for(const [x,z,X,Z,scale=1] of network?.wires||[]){
  const r=6*scale+1,h=32*scale+1
  bucket(hardware,x,z,X,Z,r,{p:[[x,z],[X,Z]],r,h})
 }
 marker(-411.37,-452.67,5.9,40)
 marker(-366.17,-322.22,4,64)
 marker(-730.58,-1256.25,3,28)
 marker(-722.44,-1272.56,12,18)
 marker(115.63,-305.72,12,30)
 for(const s of [-15.55,15.55])marker(115.63+s*.4182,-305.72-s*.90845,3.5,53)
 function floor(x,z){
  const k=cell(x,z),walls=buildings.get(k),items=hardware.get(k)
  let h=2.5
  if(walls)for(let i=0;i<walls.length;i++){
   const p=walls[i],height=roofs.get(p)
   if(height>h&&insideOrClose(p,x,z,1))h=height
  }
  if(items)for(let i=0;i<items.length;i++){
   const o=items[i]
   if(o.h>h&&(o.p?insideOrClose(o.p,x,z,o.r):(x-o.x)**2+(z-o.z)**2<=o.r*o.r))h=o.h
  }
  for(let a=Math.floor((x-6)/64);a<=Math.floor((x+6)/64);a++){
   for(let b=Math.floor((z-6)/64);b<=Math.floor((z+6)/64);b++){
    const list=trees.get(a*2048+b)
    if(!list)continue
    for(let i=0;i<list.length;i++){
     const t=list[i]
     if(t[2]+1.6>h&&(t[0]-x)**2+(t[1]-z)**2<=Math.min(6,t[2]*.31+.7)**2)h=t[2]+1.6
    }
   }
  }
  return h
 }
 function clear(s,a,b,dt){
  if(s.alt>100&&s.alt>=floor(s.x,s.z))return false
  const dx=s.x-a,dz=s.z-b,d=Math.sqrt(dx*dx+dz*dz)
  if(d<.0001){
   const min=floor(s.x,s.z)
   if(s.alt>=min)return false
   s.alt=min
   return true
  }
  const base=ground(s.x,s.z)
  let min=floor(s.x,s.z)
  // Sweep the travelled segment, including slow frames at boost speed.
  const n=Math.min(120,Math.ceil(d/.7))
  for(let i=1;i<n;i++){
   const x=a+dx*i/n,z=b+dz*i/n
   min=Math.max(min,floor(x,z)+ground(x,z)-base)
  }
  // Lift ahead of the roof, then retain the gained height until commanded down.
  const reach=Math.min(34,d/Math.max(.004,dt)*.68)
  let target=min
  for(let i=1.5;i<=reach;i+=1.5){
   const x=s.x+dx*i/d,z=s.z+dz*i/d,h=floor(x,z)
   if(h<=2.5)continue
   target=Math.max(target,h+ground(x,z)-base)
  }
  const y=Math.max(min,s.alt+(target-s.alt)*(1-Math.exp(-Math.max(0,dt)*6)))
  if(y<=s.alt+.0001&&min<=s.alt)return false
  s.alt=y
  return true
 }
 clear.floor=floor
 return clear
}
