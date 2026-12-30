// Fine detail follows the authored Blender surfaces at LOD0. Append to
// existing geometry groups so instancing and crash deformation still apply.
const {cos,sin,abs,PI}=Math,black=[.007,.009,.012],graphite=[.088,.099,.11],
 chrome=[.78,.81,.84],silver=[.44,.49,.52],lens=[.68,.8,.94]
const digits=['abcdef','bc','abdeg','abcdg','bcfg','acdfg','acdefg','abc','abcdefg','abcdfg']
const strokes={a:[0,2,1,2],b:[1,1,1,2],c:[1,0,1,1],d:[0,0,1,0],e:[0,0,0,1],f:[0,1,0,2],g:[0,1,1,1],h:[.5,0,.5,2]}
const glyph={A:'abcefg',E:'adefg',O:'abcdef',T:'ah','-':'g'}
const tags={golf2:'E24-T-304',golf4:'O83-A-248',golf6:'A16-E-701',golf7:'T37-O-248',passat:'E58-A-076',tiguan:'A68-E-384',
 x1:'O28-E-492',x6:'T84-A-035',q5:'A74-O-139',q8:'O52-A-185',octavia:'E36-T-740',astra:'A86-T-320',clio:'T12-A-882',merc:'E35-T-640'}
// The street fleet draws its own plates per instance (plates:false).
export function carFinishes(model,buckets,{plates:lettered=true}={}){
 const tag=tags[model]
 if(!tag)return
 const trim=buckets[2],rows=[],plates=[[],[]]
 for(let i=0;i<trim.p.length;i+=3){
  const x=trim.p[i],y=trim.p[i+1],z=trim.p[i+2]
  if(trim.c[i]>.7&&abs(x)<.261&&abs(z)>1.8)plates[+(z>0)].push([x,y,z])
  if(x>.01&&x<.058&&y>.39&&y<1&&z<-1.75&&trim.c[i]<.01)rows.push([x,y,z])
 }
 // Front and rear are wound in opposite directions. Keep small lift
 // distances along each panel to clear the paint and original chrome.
 let sign=-1,depth
 function patch(group,tint,lift,pts){
  const b=buckets[group],base=b.p.length/3
  for(const [x,y] of pts){
   b.p.push(x,y,depth(x,y)+sign*lift)
   b.n.push(.26*x,.045,sign)
   b.c.push(...tint)
  }
  const order=sign>0?[0,1,2,0,2,3]:[0,2,1,0,3,2]
  for(const i of order)b.i.push(base+i)
 }
 function stroke(group,color,lift,x,y,u,v,w){
  const h=.5*w/(Math.hypot(u-x,v-y)||1),a=(v-y)*h,b=(x-u)*h
  patch(group,color,lift,[[x+a,y+b],[u+a,v+b],[u-a,v-b],[x-a,y-b]])
 }
 function loop(group,color,lift,points,w){
  for(let i=0;i<points.length;i++)stroke(group,color,lift,...points[i],...points[(i+1)%points.length],w)
 }
 function ring(group,color,lift,x,y,r,w,n=16){
  const pts=Array.from({length:n},(_,i)=>[x+r*cos(i*PI*2/n),y+r*sin(i*PI*2/n)])
  if(w<r)loop(group,color,lift,pts,w)
  else for(let i=0;i<n;i+=2)patch(group,color,lift,[[x,y],pts[i],pts[i+1],pts[(i+2)%n]])
 }
 // Fictitious plates. Follow the plate holder's actual curvature on each
 // car, mirrored across the vehicle for the rear reading direction.
 if(lettered)for(const [i,p] of plates.entries()){
  if(p.length!==12)continue
  sign=i?1:-1
  const low=Math.min(...p.map(q=>q[1]))
  const profile=p.filter(q=>q[1]<low+.02).sort((a,b)=>a[0]-b[0])
  if(profile.length!==6)continue
  depth=x=>{
   const i=Math.min(4,Math.max(0,Math.floor((x+.26)/.104)))
   const a=profile[i],b=profile[i+1]
   return a[2]+(b[2]-a[2])*(x-a[0])/(b[0]-a[0])
  }
  for(const [j,char] of [...tag].entries()){
   const pos=(x,y)=>[.03+sign*((j-4)*.048+(x-.5)*.029),low+.022+.032*y]
   for(const key of glyph[char]||digits[char]){
    const [a,b,c,d]=strokes[key]
    stroke(2,black,.0025,...pos(a,b),...pos(c,d),.008)
   }
  }
 }
 // The grille's four centre samples give its true vertical bounds and
 // width. Skip an incompatible export instead of floating trim in space.
 if(rows.length!==4)return
 sign=-1
 const top=Math.max(...rows.map(q=>q[1])),bot=Math.min(...rows.map(q=>q[1]))
 const w=rows[0][0]*9,mid=(top+bot)*.5,nose=rows[0][2]
 depth=x=>nose+.089*x*x
 if(model==='x1'||model==='x6'){
  for(const side of [-1,1]){
   const points=[[.012,top],[.89*w,top],[w,top-.028],[.9*w,bot+.019],[.72*w,bot],[.041,bot],[.012,bot+.038]].map(([x,y])=>[side*x,y])
   stroke(2,black,.005,-.001*side,mid,.97*w*side,mid,top-bot)
   for(let i=1;i<=7;i++){
    const x=side*w*i*.111
    stroke(3,silver,.008,x,bot+.009,x+side*.012,top-.009,.009)
   }
   loop(3,chrome,.012,points,.017)
  }
  ring(2,black,.009,0,top+.039,.033,.033)
  ring(3,chrome,.011,0,top+.039,.03,.005)
 }else if(model==='q5'||model==='q8'){
  const points=[[-w*.86,top],[w*.86,top],[w,top-.042],[w*.88,bot+.018],[w*.74,bot],[-w*.74,bot],[-w*.88,bot+.018],[-w,top-.042]]
  loop(3,chrome,.009,points,.016)
  for(let i=0;i<4;i++)ring(3,chrome,.012,(i-1.5)*.062,mid+.013,.039,.009)
 }else if(model==='golf2'){
  // Mk II has round reflectors. Replace the generic rectangular lenses.
  buckets[4]={p:[],n:[],i:[],c:[]}
  const cy=top+.048
  depth=x=>nose+.51*Math.max(0,abs(x)-.305)**2
  for(let j=-2;j<=2;j++)for(let k=-6;k<6;k++)
   stroke(2,graphite,.009,k*.10,cy+j*.034,(k+1)*.1,cy+j*.034,.012)
  for(const side of [-1,1]){
   const x=side*.526
   ring(2,black,.014,x,cy,.099,.099)
   ring(3,silver,.018,x,cy,.083,.012)
   ring(4,lens,.021,x,cy,.076,.076)
   ring(3,chrome,.026,x,cy,.052,.006)
   ring(3,graphite,.029,x,cy,.021,.021)
  }
  ring(2,black,.014,0,cy,.064,.064)
  ring(3,chrome,.016,0,cy,.055,.009)
 }else if(model==='merc'){
  ring(2,black,.008,0,mid,.066,.066)
  ring(3,chrome,.011,0,mid,.059,.008)
  for(let j=0;j<3;j++)stroke(3,chrome,.012,0,mid,.06*sin(j*2*PI/3),mid+.06*cos(j*2*PI/3),.011)
 }else{
  const slats=model==='octavia'?16:0
  if(slats)for(let i=1;i<slats;i++)stroke(3,silver,.008,w*(2*i/slats-1),bot,w*(2*i/slats-1),top,.008)
  else for(const side of [-1,1])for(const h of [mid,top])stroke(3,silver,.008,0,h,side*w,h,.009)
  if(model==='clio')loop(3,chrome,.012,[[-.042,mid],[0,mid-.056],[.042,mid],[0,mid+.056]],.014)
  else{
   ring(2,black,.011,0,mid,.055,.055)
   ring(3,chrome,.014,0,mid,.049,.008)
   if(model.startsWith('golf')||model==='passat'||model==='tiguan'){
    for(const side of [-1,1]){
     stroke(3,chrome,.016,0,mid,side*.019,mid+.039,.008)
     stroke(3,chrome,.016,0,mid,side*.017,mid-.038,.008)
     stroke(3,chrome,.016,side*.017,mid-.038,side*.039,mid+.018,.008)
    }
   }
  }
 }
}