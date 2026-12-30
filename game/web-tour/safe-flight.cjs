// Motion for the released flight renderer, independently of its camera UI.
// Build once from the same mapped heights, in original footprint order.
// Each query visits one cell. Bands outside obstacles give a continuous
// round-off on both approaches without a per-frame mesh traversal.
const fs=require('node:fs'),path=require('node:path')
async function obstacles(D,ground,heights,yieldWork){
 const blocks=D.blocks,trees=D.trees,props=D.props
 const cells=new Map(),open=new Set(D.openSites)
 function add(x0,z0,x1,z1,shape){
  for(let i=Math.floor(x0/32);i<=Math.floor(x1/32);i++){
   for(let j=Math.floor(z0/32);j<=Math.floor(z1/32);j++){
    const key=i*65536+j
    let list=cells.get(key)
    if(!list)cells.set(key,list=[])
    list.push(shape)
   }
  }
 }
 function disk(x,z,r,h,band){
  const d=r+band
  add(x-d,z-d,x+d,z+d,{x,z,r,h,band,max:d*d})
 }
 function building(row,index){
  const [p,id]=row
  if(p.length<3||open.has(id)||id===-102003)return
  let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity
  for(let k=0;k<p.length;k++){
   const [x,z]=p[k]
   if(x<x0)x0=x;if(z<z0)z0=z;if(x>x1)x1=x;if(z>z1)z1=z
  }
  // Low pitched roofs need eaves and ridge clearance above mapped walls.
  const h=(heights.charCodeAt(index)/4||8)+5
  const band=Math.min(18,h*.72),d=band+1.4
  add(x0-d,z0-d,x1+d,z1+d,{p,id,h,band,r:1.4,x0:x0-d,z0:z0-d,x1:x1+d,z1:z1+d})
 }
 let checkpoint=performance.now()
 async function pause(){await yieldWork();checkpoint=performance.now()}
 for(let i=0;i<blocks.length;i++){
  building(blocks[i],i)
  if(!(i%256)&&performance.now()-checkpoint>3)await pause()
 }
 for(let i=0;i<trees.length;i++){
  const [x,z,h]=trees[i]
  if(!(i%512)&&performance.now()-checkpoint>3)await pause()
  if(h>2)disk(x,z,Math.min(4.5,h*.28)+.5,h+1.4,5.5)
 }
 for(let i=0;i<props.length;i++)disk(props[i][0],props[i][1],.9,8.7,4.4)
 // Bespoke landmarks protrude through the coarse footprint roof heights.
 disk(-411.37,-452.67,5.9,40,13)
 disk(-366.17,-322.22,4,64,22)
 disk(-730.58,-1256.25,3,28,12)
 disk(-722.44,-1272.56,12,18,8)
 disk(115.63,-305.72,12,30,13)
 for(const s of [-15.55,15.55])disk(115.63+s*.4182,-305.72-s*.90845,3.5,53,18)
 function distance(p,x,z){
  let inside=false,min=Infinity
  for(let a=p[p.length-1],i=0;i<p.length;i++){
   const b=p[i],dx=b[0]-a[0],dz=b[1]-a[1],u=x-a[0],v=z-a[1]
   if((a[1]>z)!==(b[1]>z)&&u<v*dx/dz)inside=!inside
   const q=Math.max(0,Math.min(1,(u*dx+v*dz)/(dx*dx+dz*dz||1)))
   const d=(u-q*dx)**2+(v-q*dz)**2
   if(d<min)min=d
   a=b
  }
  return inside?0:Math.sqrt(min)
 }
 function floor(x,z){
  const list=cells.get(Math.floor(x/32)*65536+Math.floor(z/32))
  let h=1.65
  if(list)for(let i=0;i<list.length;i++){
   const o=list[i]
   if(o.h<=h)continue
   let d
   if(o.p){
    if(x<o.x0||x>o.x1||z<o.z0||z>o.z1)continue
    d=distance(o.p,x,z)
   }else{
    const r=(x-o.x)**2+(z-o.z)**2
    if(r>=o.max)continue
    d=Math.sqrt(r)
   }
   const t=Math.min(1,1-(d-o.r)/o.band)
   if(t>0)h=Math.max(h,1.65+(o.h-1.65)*t*t*(3-2*t))
  }
  return ground(x,z)+h
 }
 return floor
}

module.exports=function safeFlight(html){
 function sub(a,b){
  if(html.split(a).length!==2)throw Error('Flight source changed at '+a)
  html=html.replace(a,()=>b)
 }
 const table=fs.readFileSync(path.join(__dirname,'../hud-heights.js'),'utf8').match(/HEIGHTS='([A-Za-z0-9+/=]+)'/)[1]
 // Keep the authored per-footprint height when upgraded house models are substituted.
 sub('e.data=null;let $=H.grid;',`e.data=null;let $=H.grid;
 const flightHeights=atob("${table}"),flightRows=new WeakMap();
 for(let k=0;k<H.blocks.length;k++)flightRows.set(H.blocks[k],k);`)
 sub('function W_(Ie){',`
 window.flightFloor=await (${obstacles.toString()})(H,ue,{charCodeAt:i=>flightHeights.charCodeAt(flightRows.get(H.blocks[i])??-1)},yieldCity)
 function W_(Ie){`)
 // Keep the street-level stops. Carry the camera above the treeline in the park,
 // approach the mosque from outside the apartment block and arc over the gym.
 sub('[5.19,...Xc(-9,7.8,4.06,0,0,.121,65)]','[5.11,...Xc(-12,3.3,12.4,0,0,-.51,62)],[5.19,...Xc(-9,7.8,13,0,0,-.57,65)]')
 sub('[5.32,...Xc(3.54,9.89,4.87,0,0,.018,67)]','[5.32,...Xc(3.54,9.89,14.2,0,0,-.72,67)],[5.44,...Xc(7,6.5,12.6,4,3,-.8,64)]')
 sub('Na(-52,33,-.45)','Na(-38.4,35,-.55)')
 sub('Na(-36.4,3.4,.281)','Na(-33.2,3.4,.281)')
 sub('Na(-34,8,.11)','Na(-31,10,.04)')
 sub('[17.18,...Hs(-10,-51,19,-10,-73,-.25)]','[17.105,...Rs(-121,-725,31,-134,-746,-.53,61)],[17.18,...Hs(-10,-51,33,-10,-73,-.55)]')
 // A long direct jump must exit through the doorway first. Land outside
 // the next interior, then follow the authored camera through its door.
 sub('let vt=nt-as;(Math.abs(vt)>1.65',`
 if(Math.abs(nt-as)>1.65){
  if(as>3.10&&as<4.33)nt=3.04
  if(as>8.98&&as<10.48)nt=8.95
 }
 let vt=nt-as;(Math.abs(vt)>1.65`)
 sub('as=nt===4?3.34:nt===10?9.26:nt,j1=0),ja&&Ke-ja.at>2150',
  'as=nt===4?3:nt===10?9:nt,j1=0),ja&&Ke-ja.at>ja.duration')
 sub('if(ja){let At=ja,Bt=(Ke-At.at)/2150,qt=Bt*Bt*(3-2*Bt)',`if(ja){
  ja.duration??=Math.min(3250,1430+.63*Math.hypot(wt-ja.x,Mt-ja.z))
  let At=ja,Bt=(Ke-At.at)/At.duration,qt=Bt*Bt*Bt*(10+Bt*(-15+Bt*6))`)
 // The same scroll distance covers a few steps in a doorway, but nearly a
 // kilometre on the return from church. Ease into a speed cap on the long legs.
 sub('function W_(Ie){',`function limitFlight(p,from,up,down,to,pace){
  const t=Math.max(0,Math.min(1,(p-from)/(up-from),(to-p)/(to-down)))
  return 2.2+(pace-2.2)*t*t*(3-2*t)
 }
 function W_(Ie){`)
 sub('for(let At=Ie;At>0;At-=1/120){let Bt=Math.min(At,.008333333333333333),qt=nt-as',`
 const pace=Math.min(limitFlight(as,2.04,2.29,2.77,3,1.11),limitFlight(as,4.14,4.39,4.81,5,.65))
 for(let At=Ie;At>0;At-=1/120){let Bt=Math.min(At,.008333333333333333),qt=nt-as`)
 sub(';j1=qo(j1+Bt*',';en=Math.min(en,pace);j1=qo(j1+Bt*')
 // Close to a doorway or a tree, the authored endpoint has priority.
 // At cruise, the mapped roof and crown heights form the lower bound.
 sub(',Zt=Qt>13}nt===0&&as===0&&vt<0&&!ja',`;
  const edge=Math.min(1,Math.min(Bt,1-Bt)*20),weight=edge*edge*(3-2*edge)
  if(Qt<70)Qt+=weight*Math.max(0,window.flightFloor(wt,Mt)-ue(wt,Mt)-Qt)
  Zt=Qt>13}nt===0&&as===0&&vt<0&&!ja`)
 return html
}
module.exports.obstacles=obstacles
