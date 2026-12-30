// Walkability is stable between visits, but a lamp or gate can move.
// Keep 0.2 m samples, spreading their nine-second refresh over 64 phases.
export function walkGrid(clear,capacity=360){
 const pages=new Map(),slots=[]
 let next=0,clock=0,last=null
 function corner(i,j,kind,known){
  const key=(i>>7)*65536+(j>>7)*8+kind
  const local=clock+((key*17)&4095),cycle=Math.floor(local/8064)
  let page=last?.key===key?last:pages.get(key)
  if(!page){
   if(slots.length===capacity){
    page=slots[next];next=(next+1)%capacity
    pages.delete(page.key)
    page.data.fill(0)
   }else{
    page={data:new Uint8Array(16384),key,cycle:0}
    slots.push(page)
   }
   page.key=key;page.cycle=cycle
   pages.set(key,page)
  }
  last=page
  const at=(i&127)<<7|(j&127),epoch=Math.floor((local+((i*13+j*37)&63))/64)
  // Invalidate a wrapped seven-bit generation on the page's next visit.
  if(cycle!==page.cycle){page.data.fill(0);page.cycle=cycle}
  const stamp=1+epoch%127,old=page.data[at]
  if(old>>1===stamp)return old&1
  const ok=clear(i*.2,j*.2,known)?1:0
  page.data[at]=stamp<<1|ok
  return ok
 }
 function open(x,z,known){
  const kind=known==='monte'?2:known==='zebra'?3:known==='market'||known==='square'?4:known?1:0,i=Math.floor(x/.2),j=Math.floor(z/.2)
  const n=corner(i,j,kind,known)+corner(i+1,j,kind,known)+corner(i,j+1,kind,known)+corner(i+1,j+1,kind,known)
  return n===4||n>0&&clear(x,z,known)
 }
 return {open,age(time){clock=Math.floor(time*64/9)}}
}

// Published vehicle poses are fixed throughout the pedestrians' pass.
// Insert into every 32 m cell touched by the existing 7 m broad phase.
export function vehicleGrid(){
 const cells=new Map(),pool=[],empty=[]
 const key=(i,j)=>i*65536+j
 function build(cars){
  let used=0
  cells.clear()
  for(const car of cars){
   if(!Number.isFinite(car.x)||!Number.isFinite(car.z))continue
   const x0=Math.floor((car.x-7)/32),x1=Math.floor((car.x+7)/32)
   const z0=Math.floor((car.z-7)/32),z1=Math.floor((car.z+7)/32)
   for(let i=x0;i<=x1;i++)for(let j=z0;j<=z1;j++){
    const k=key(i,j)
    let row=cells.get(k)
    if(!row){
     row=pool[used]??=[];used++
     row.length=0;cells.set(k,row)
    }
    row.push(car)
   }
  }
 }
 const at=(x,z)=>cells.get(key(Math.floor(x/32),Math.floor(z/32)))||empty
 return {build,at}
}

// Only paths whose expanded bounds touch the queried cell can affect grip.
export function pathGrid(roads){
 const cells=new Map()
 const cell=n=>Math.floor(n/32)
 for(const [kind,w,pts] of roads)if(kind==='path')for(let i=1;i<pts.length;i++){
  const [a,b]=pts[i-1],[c,d]=pts[i],r=w/2+.4,u=c-a,v=d-b
  const segment={a,b,u,v,len:u*u+v*v||1,r}
  const x0=cell(Math.min(a,c)-r),x1=cell(Math.max(a,c)+r)
  const z0=cell(Math.min(b,d)-r),z1=cell(Math.max(b,d)+r)
  for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++){
   const k=x*65536+z
   let row=cells.get(k)
   if(!row)cells.set(k,row=[])
   row.push(segment)
  }
 }
 return (x,z)=>{
  const row=cells.get(cell(x)*65536+cell(z))
  if(!row)return false
  for(const {a,b,u,v,len,r} of row){
   const t=Math.min(1,Math.max(0,((x-a)*u+(z-b)*v)/len))
   if(Math.hypot(x-a-u*t,z-b-v*t)<r)return true
  }
  return false
 }
}
