// Fronts of the secondary school. The row of shops with the arches beside it is centre-arches.js,
// built from boulevard-finish.js. passage() stays for its caller in campus-finish.js and draws nothing.
export const passage=()=>()=>{}

// Follow the same level used to construct the school, even where the
// pavement slopes. The outermost corners are measured in schools.js.
export function secondary(D,ground,box,turned,schoolAxis){
 const outline=D.blocks.find(([,id])=>id===198669880)?.[0]
 if(!outline)return
 const p=outline.length===20?outline.slice(2,-2):outline
 if(p.length!==16)return
 const y=ground(160,-56)
 const add=(f,u,v,b,w,h,d,c,k)=>box(f,u,v,b,w,h,d,c,k,0,y)
 const zinc=0x6b7678,ivory=0xeee8da
 for(const [i,n] of [[2,10],[7,4],[12,11],[15,6]]){
  const [x,z]=p[i],[X,Z]=p[(i+1)%p.length],w=Math.hypot(X-x,Z-z)-.31
  const f=turned((X+x)/2,(Z+z)/2,Math.atan2(Z-z,x-X))
  // Framed bays with exposed reveals, grouped spandrels and rolled sills.
  for(let floor=0;floor<3;floor++){
   const h=.926+floor*3.31
   for(let j=0;j<n;j++){
    if(i===15&&((!floor&&j>=1&&j<=3)||(floor&&[2,3].includes(j))))continue
    const u=w*((j+.5)/n-.5)
    add(f,u,.293,h+2.138,w/n-.23,.116,.415,zinc,'metal')
    add(f,u,.33,h-.075,w/n-.052,.124,.38,ivory,'stone')
    for(const k of [-1,1])add(f,u+k*(w/n/2-.13),.326,h+1.023,.081,2.12,.204,ivory,'stone')
    if((j*7+floor*3+i)%4===0){
     for(let r=0;r<5;r++)add(f,u,.322,h+1.977-.109*r,w/n-.388,.098,.056,0xbdbdb1,'metal')
    }
   }
   if(floor>0)for(let j=0;j<n;j+=2){
    if(i===15&&j===2)continue
    add(f,w*((j+Math.min(2,n-j)*.5)/n-.5),.278,h-.515,Math.min(2,n-j)*w/n-.306,.585,.092,0xc4bdac,'stone')
   }
  }
  for(const s of [-1,1]){
   const u=s*(w/2-.235)
   add(f,u,.609,5.54,.113,10.82,.114,zinc,'metal')
   for(const h of [1.02,4.23,7.54,10.56])add(f,u,.547,h,.155,.066,.222,0x39444a,'metal')
  }
 }
 const f=schoolAxis
 for(const v of [3.29,8.287,13.29,18.29,23.29]){
  add(f,-1.612,v+.61,3,1.14,.12,.45,0x444842,'metal')
  add(f,-1.612,v+.61,2.928,.98,.036,.324,0xffefd2,'light')
  for(const side of [-1,1]){
   const u=-1.612+2.59*side
   add(f,u,v,.509,.357,.747,.372,0x928f87,'stone')
   add(f,u,v,.89,.385,.072,.38,zinc,'metal')
   add(f,u,v,2.89,.348,.225,.427,ivory,'stone')
  }
 }
 for(const side of [-1,1]){
  const u=-1.612+side*3.01
  add(f,u,12.34,3.495,.128,.26,24.6,zinc,'metal')
  add(f,u,12.34,3.123,.127,.19,24.58,ivory,'stone')
  add(f,u,.551,1.6,1.252,1.381,.177,0x454c53,'metal')
  add(f,u,.657,1.6,1.146,1.29,.052,0x9a8164)
  for(let j=0;j<6;j++){
   const a=u+(j%3-1)*.348,h=1.329+Math.floor(j/3)*.534
   add(f,a,.697,h,.301,.445,.031,j===2?0xf3d683:0xeae8dd)
   for(let t=0;t<4;t++)add(f,a,.72,h+.127-t*.058,.206,.018,.019,0x566774)
  }
 }
}
