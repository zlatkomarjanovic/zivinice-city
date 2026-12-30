// Ulica Alije Izetbegovića: the centreline from the OpenStreetMap road in
// world.json, walked from its northern end (25. novembar) to its southern end.
// Every segment module places things by distance along the street and offset
// from the centreline, so neighbouring segments line up.
//   metres 0 is the northern end, 1042 the southern end
//   offset > 0 is to the right when walking south (the west side),
//   offset < 0 to the left (the east side)
export const line=[[-59.3,-472.5],[-47.4,-435.1],[-40.5,-416.6],[-23.2,-368.3],[-21.7,-363.9],[-4,-313.5],[-2.9,-310.2],[2.2,-293.7],[20.2,-239],[62.3,-126.4],[71,-101.2],[75.9,-88.2],[111.2,-11.6],[124.8,15.1],[138.2,35.8],[144.4,45.3],[182.8,105.7],[236,181.3],[254.9,209.2],[287,250.2],[313.2,294.7],[326.8,326.2],[338,355.2],[365.8,468.9]]
export const width=7
// Stretch owned by each segment module, in metres along the street.
export const stretches=[[0,247],[247,408],[408,630],[630,840],[840,1042]]
const spans=[];let total=0
for(let i=1;i<line.length;i++){const d=Math.hypot(line[i][0]-line[i-1][0],line[i][1]-line[i-1][1]);spans.push([total,d]);total+=d}
export const length=total
// Point on the centreline: position, unit direction of travel, and the yaw a
// Three.js object needs to face along the street (rotation.y).
export function along(metres){
 const s=Math.min(total,Math.max(0,metres))
 let i=spans.findIndex(([a,d])=>s<=a+d);if(i<0)i=spans.length-1
 const [a,d]=spans[i],t=(s-a)/d,dx=(line[i+1][0]-line[i][0])/d,dz=(line[i+1][1]-line[i][1])/d
 return {x:line[i][0]+(line[i+1][0]-line[i][0])*t,z:line[i][1]+(line[i+1][1]-line[i][1])*t,dx,dz,yaw:Math.atan2(dx,dz)}
}
// World position of a point given by distance along the street and side offset.
export function point(metres,offset=0){
 const p=along(metres)
 return {x:p.x-p.dz*offset,z:p.z+p.dx*offset,yaw:p.yaw,dx:p.dx,dz:p.dz}
}
// The reverse: where a world position lies relative to the street.
// Asked several million times while the town is built: no objects per piece, one root at the end.
const LEGS=new Float64Array(spans.flatMap(([a,d],i)=>[a,d,line[i][0],line[i][1],(line[i+1][0]-line[i][0])/d,(line[i+1][1]-line[i][1])/d]))
export function locate(x,z){
 let metres=0,offset=0,distance=Infinity,near=Infinity
 for(let k=0;k<LEGS.length;k+=6){
  const d=LEGS[k+1],ax=LEGS[k+2],az=LEGS[k+3],dx=LEGS[k+4],dz=LEGS[k+5]
  const t=Math.min(d,Math.max(0,(x-ax)*dx+(z-az)*dz)),px=ax+dx*t,pz=az+dz*t,u=x-px,v=z-pz,q=u*u+v*v
  if(q>near)continue
  const r=Math.hypot(u,v)
  if(r<distance){distance=r;near=q*(1+1e-12);metres=LEGS[k]+t;offset=-u*dz+v*dx}
 }
 return {metres,offset,distance}
}
