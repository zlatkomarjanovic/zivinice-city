// Query once per initial parking bay. A van may be too long even if its centre clears a lamp.
export function fenceCrossesBay(x,z,s,c,hw,hl,[ax,az,bx,bz]){
 const a=(ax-x)*c+(az-z)*s,b=(ax-x)*s-(az-z)*c
 const u=(bx-x)*c+(bz-z)*s,v=(bx-x)*s-(bz-z)*c
 if(Math.min(a,u)>hw||Math.max(a,u)<-hw||Math.min(b,v)>hl||Math.max(b,v)<-hl)return false
 return Math.abs(a*v-b*u)<=hw*Math.abs(v-b)+hl*Math.abs(u-a)
}
export function parkingClearance(poles,blocked,fences=[]){
 const cells=new Map()
 const key=(x,z)=>Math.floor(x/12)*2048+Math.floor(z/12)
 for(const post of poles||[]){
  if(!Number.isFinite(post.x+post.z))continue
  const k=key(post.x,post.z)
  if(!cells.has(k))cells.set(k,[])
  cells.get(k).push(post)
 }
 const walls=new Map()
 const encoded=typeof fences==='string'?atob(fences):null
 const decimetres=i=>((encoded.charCodeAt(i)|encoded.charCodeAt(i+1)<<8)<<16>>16)*.1
 for(let offset=0;offset<(encoded||fences).length;offset+=encoded?8:1){
  const segment=encoded?[decimetres(offset),decimetres(offset+2),decimetres(offset+4),decimetres(offset+6)]:fences[offset]
  const [a,b,u,v]=segment
  for(let i=Math.floor((Math.min(a,u)-4)/12);i<=Math.floor((Math.max(a,u)+4)/12);i++)
   for(let j=Math.floor((Math.min(b,v)-4)/12);j<=Math.floor((Math.max(b,v)+4)/12);j++){
    const k=i*2048+j
    if(!walls.has(k))walls.set(k,[])
    walls.get(k).push(segment)
   }
 }
 return function check(x,z,yaw,size,covered=false,fencesOnly=false){
  const s=Math.sin(yaw),c=Math.cos(yaw)
  if(!fencesOnly)for(let a=x-12;a<=x+12;a+=12)for(let b=z-12;b<=z+12;b+=12){
   const row=cells.get(key(a,b))
   if(!row)continue
   for(const p of row){
    const u=p.x-x,v=p.z-z,r=(p.r||.15)+.09
    if(Math.abs(u*c+v*s)<size.x*.5+r&&Math.abs(u*s-v*c)<size.z*.5+r)return false
   }
  }
  if(covered)return true
  const hw=size.x*.5+.19,hl=size.z*.5+.19
  const lines=walls.get(key(x,z))
  if(lines)for(const line of lines)if(fenceCrossesBay(x,z,s,c,hw,hl,line))return false
  // The walking collision query already pads every wall by 48 cm.
  if(blocked&&!fencesOnly){
   if(blocked(x,z))return false
   const w=hw-.28,h=hl-.28,n=Math.ceil(h/.38),m=Math.ceil(w/.38)
   for(let i=0;i<=n;i++){
    const t=h*(2*i/n-1),a=x+t*s,b=z-t*c
    if(blocked(a-w*c,b-w*s)||blocked(a+w*c,b+w*s))return false
   }
   for(let i=1;i<m;i++){
    const t=w*(2*i/m-1),a=x+t*c,b=z+t*s
    if(blocked(a-h*s,b+h*c)||blocked(a+h*s,b-h*c))return false
   }
  }
  return true
 }
}
