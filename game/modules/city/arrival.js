// Pedestrian side of Oslobođenja. The legacy viewpoint is in the traffic lane.
export const centreStart=[134,-287.7,-.8]
export const oldCentre=(x,z)=>Math.abs(x-152)<.01&&Math.abs(z+285)<.01
// Street names resolve to centre lines. Prefer a real pavement on either
// side, retaining the original heading and leaving private entrances alone.
export function streetArrival(x,z,yaw,paved,blocked){
 const c=Math.cos(yaw),s=Math.sin(yaw)
 for(let offset=2;offset<=15;offset+=.25)for(const side of [1,-1]){
  const a=x+side*offset*c,b=z+side*offset*s
  if(paved(a,b)&&paved(a+.32*c,b+.32*s)&&paved(a-.32*c,b-.32*s)&&!blocked(a,b))return [a,b]
 }
 return [x,z]
}
export function arrival(x,z,blocked,fallback=centreStart){
 if(!Number.isFinite(x+z))[x,z]=fallback
 x=Math.max(-3998,Math.min(3998,x));z=Math.max(-2998,Math.min(2998,z))
 const clear=(a,b)=>!blocked(a,b)&&!blocked(a-.32,b)&&!blocked(a+.32,b)&&!blocked(a,b-.32)&&!blocked(a,b+.32)
 if(clear(x,z))return [x,z]
 // Try the nearest clear ring first, with denser samples close to an entrance.
 for(let r=.5;r<=200;r+=r<6?.5:1){
  const n=Math.min(160,Math.max(16,Math.ceil(5*r)))
  for(let i=0;i<n;i++){
   const t=2*Math.PI*i/n,a=x+r*Math.cos(t),b=z+r*Math.sin(t)
   if(clear(a,b))return [a,b]
  }
 }
 if(clear(...fallback))return fallback.slice(0,2)
 throw Error('No accessible ground near this location')
}
