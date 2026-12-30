// Park finish in source 8fcbeeeff867bd9e. The old aggregate bed and
// precast edging use unique material slots, including the park courts.
// Keep the exclusion tight in all three axes. The road mesh stays in place.
export const civicCuts=[626,627,628,629].map(m=>[m,
 1/115.5,0,0,122.5/115.5,0,1/6,0,-1,0,0,1/129,688/129])

// Intersect the inward offsets of ways 256 and 257. These are the actual
// surveyed axes in the same local frame used by the hall and the crossing.
// Round all three corners using tangent circular arcs, not a scaled inset.
const corners=[[-2.69,-45.64],[19.09,-49.47],[21.53,-21.33],[.1,-42.29]]
const unit=([x,z])=>{const n=Math.hypot(x,z);return [x/n,z/n]}
const dir=(a,b)=>unit([b[0]-a[0],b[1]-a[1]])
const plus=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k]
const across=([x,z])=>[-z,x]
const cross=(a,b)=>a[0]*b[1]-a[1]*b[0]
function inset(dist,radius){
 const out=[]
 for(let i=0;i<3;i++){
  const p=corners[i],q=corners[(i+1)%3]
  const a=dir(corners[i===0?2:i-1],i===0?corners[3]:p)
  const b=dir(i===2?corners[2]:p,i===2?corners[3]:q)
  const r=radius[i],v=plus(i===0?corners[3]:p,across(a),dist+r)
  const u=plus(p,across(b),dist+r)
  const center=plus(v,a,cross([u[0]-v[0],u[1]-v[1]],b)/cross(a,b))
  const t0=Math.atan2(-a[0],a[1]),t1=Math.atan2(-b[0],b[1])
  const arc=(t1-t0+Math.PI*2)%(Math.PI*2)
  for(let k=0;k<=9;k++){
   const t=t0+arc*k/9
   out.push(plus(center,[Math.cos(t),Math.sin(t)],r))
  }
 }
 return out
}
export const median=inset(1.82,[1.45,1.6,1.05])
export const garden=inset(3.29,[1.06,1.1,.82])
