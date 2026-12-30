// Skin of the copper roof of Sv. Ivan Krstitelj. Drone.mp4 4:48 to 5:26 shows standing seam
// pans, not tiles: every pan has its own green, the sheets are hammered and buckled between
// the seams, cross joints are staggered, pale run-off lies below the flashing and the lower
// ends are darker. Until December 2026 one picture of two pans was repeated over the roof.
// Shape, seams and size stay as measured. Only tone and the way light meets the sheet change.
const {floor,sin,cos,abs,max,min,exp,PI}=Math
const hash=(a,b=0,c=0)=>{const q=sin(a*127.1+b*311.7+c*74.7)*43758.5453;return q-floor(q)}
const field=(x,y,s)=>{const i=floor(x),j=floor(y),a=x-i,b=y-j,u=a*a*(3-2*a),v=b*b*(3-2*b),f=(m,n)=>hash(i+m,j+n,s);return (f(0,0)*(1-u)+f(1,0)*u)*(1-v)+(f(0,1)*(1-u)+f(1,1)*u)*v}
const clip=(p,k,x,s)=>{
 const out=[]
 for(let i=0;i<p.length;i++){
  const a=p[i],b=p[(i+1)%p.length],d=(a[k]-x)*s,e=(b[k]-x)*s
  if(d>=-1e-9)out.push(a)
  if(d*e<-1e-14){const t=d/(d-e);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])}
 }
 return out
}
// points: outline of one plane. frame: {d,e,n} down the slope, across the pans, outward.
// Returns flat arrays for one mesh: position, normal, colour factor and texture place.
export function copperPans({points,frame,seam,plane,add}){
 const {d,e,n}=frame,dot=(a,v)=>a[0]*v.x+a[1]*v.y+a[2]*v.z
 const flat=points.map(p=>[dot(p,e),dot(p,d)]),o=dot(points[0],n)
 const at=([s,t])=>[e.x*s+d.x*t+n.x*o,e.y*s+d.y*t+n.y*o,e.z*s+d.z*t+n.z*o]
 const lo=min(...flat.map(q=>q[0])),hi=max(...flat.map(q=>q[0])),top=min(...flat.map(q=>q[1])),bottom=max(...flat.map(q=>q[1]))
 const first=floor(lo/seam-.5),last=floor(hi/seam-.5),ROW=.42
 for(let i=first;i<=last;i++){
  const a=(i+.5)*seam,b=a+seam,pan=clip(clip(flat,0,a,1),0,b,-1)
  if(pan.length<3)continue
  const t0=min(...pan.map(q=>q[1])),t1=max(...pan.map(q=>q[1])),own=hash(i,plane,1),shift=hash(i,plane,2)*4,big=field(i*.31,plane*7.3,3)
  // Height of the buckled sheet in metres, zero on both seams.
  const dent=(s,t)=>{const x=(s-a)/seam,w=sin(PI*max(0,min(1,x)));return w*(.0125*(field(s*2.1+9,t*1.9,plane)-.5)+.0085*(field(s*4.3,t*4.7+3,plane+20)-.5)+.0045*(own-.5)*sin(t*2.3+own*9))}
  const normal=(s,t)=>{const h=.05,x=(dent(s+h,t)-dent(s-h,t))/(2*h),y=(dent(s,t+h)-dent(s,t-h))/(2*h),v=[n.x-e.x*x-d.x*y,n.y-e.y*x-d.y*y,n.z-e.z*x-d.z*y],l=Math.hypot(...v);return v.map(q=>q/l)}
  const tone=(s,t)=>{
   const sheet=floor((t+shift)/2.05),joint=abs((t+shift)/2.05-Math.round((t+shift)/2.05))*2.05
   let k=.9+.2*own+.14*(big-.5)+.13*(hash(i,sheet,plane)-.5)+.16*(field(s*1.3,t*.55,plane+5)-.5)
   // Run-off below the flashing, darker feet of the pans, a dull line at each cross joint.
   k+=.11*exp(-(t-t0)/.9)*hash(i,plane,8)-.12*exp(-(bottom-t)/.55)-.075*exp(-joint*joint/.002)
   const blue=.05*(field(s*.6,t*.4,plane+11)-.5)+.03*(own-.5)
   return [k*(1-blue*1.2),k,k*(1+blue)]
  }
  const nx=3,r0=floor(t0/ROW),r1=floor(t1/ROW)
  for(let c=0;c<nx;c++){
   const strip=clip(clip(pan,0,a+seam*c/nx,1),0,a+seam*(c+1)/nx,-1)
   if(strip.length<3)continue
   for(let r=r0;r<=r1;r++){
    const cell=clip(clip(strip,1,r*ROW,1),1,(r+1)*ROW,-1)
    if(cell.length<3)continue
    const P=cell.map(q=>({p:at(q),n:normal(...q),c:tone(...q),uv:[q[0]/(2*seam),(q[1]+shift)/4]}))
    for(let j=1;j<P.length-1;j++)add(P[0],P[j],P[j+1])
   }
  }
 }
}
