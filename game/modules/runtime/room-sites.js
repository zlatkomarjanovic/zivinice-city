// Where one can walk in: seven filling stations, cafés, a shop, a market, the health centre, a
// school and some homes. The doors lie in the walls of the outlines that the town is built from.
//   enterSites({blocks,ground,stations,health}) -> sites for plan() in room-enter.js
// stations: rows of fuel.js, health: the street front of health-centre.js {x,z,c,s,l}. Pure.
import {frame as mall,hall,BASE} from './omega-mall-data.js'
import {place} from './school-kit.js'
const {min,max,abs,hypot,cos,sin,PI}=Math,MALL_FLOOR=BASE+.05
const within=(p,x,z)=>{let r=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const [a,b]=p[i],[c,d]=p[j];if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)r=!r}return r}
export const PINK=8230214371,HIFA=3718769978
const COLOUR={4786179738:[44,104,70],842390972:[150,84,40],842390977:[132,44,78],2317021142:[60,96,102],optimax:[150,96,44],[PINK]:[132,44,78],[HIFA]:[132,44,62]}
// Homes of nobody in particular, by outline.
const HOMES=[238964235,944846947,238953631,238647713,239022507,238959802,944715043,944846922]
export function enterSites({blocks,ground:land,stationGround=null,stations=[],health=null,councilFloor=null}){
 let ground=land
 const out=[],byId=new Map();for(const b of blocks)if(!byId.has(b[1]))byId.set(b[1],b[0])
 // The highest ground under the room carries the floor.
 const level=(s,add)=>{let top=-1e9,low=1e9;for(let i=0;i<=4;i++)for(let j=0;j<=4;j++){const a=s.a0+(s.a1-s.a0)*i/4,d=s.depth*j/4,y=ground(s.x+a*s.nz+d*s.nx,s.z-a*s.nx+d*s.nz);top=max(top,y);low=min(low,y)}s.rise=top-low;s.top=top;const at=ground(s.x-.6*s.nx,s.z-.6*s.nz);return {top,at,y:max(top+.06,at+add)}}
 const push=(s,y=null,add=.12)=>{s.door.h??=2.1;const l=level(s,add);s.y=y??l.y;s.step=s.y-l.at;s.buried=l.top>s.y;out.push(s);return s}
 // ---- filling stations
 for(const [id,,X,Z,a,name,,shop,,rows,lanes] of stations){
  ground=stationGround?.(id)||land
  const ca=cos(a),sa=sin(a),at=(u,v)=>[X+ca*u-sa*v,Z+sa*u+ca*v],heads=rows.flatMap(u=>lanes.map(v=>at(u,v)))
  const base={id:'pumpa-'+id,station:id,kind:'station',name:name.split(' · ')[0],nx:sa,nz:-ca,h:2.86,pumps:heads,colour:COLOUR[id]}
  if(id===PINK){
   const u=4.92,[x,z]=at(u,7.8);push({...base,x,z,a0:-(14.2-u)+.15,a1:u+8.8,depth:7.8,h:3,door:{a:0,w:2.1,h:2.5},pumps:[-6.6,6.4].flatMap(q=>[13.6,20].map(v=>at(q-1.65,v)))},ground(x,z)+.155+.12);continue
  }
  if(id===HIFA){const u=-27.45,[x,z]=at(u,33.6);push({...base,x,z,a0:-(-24.4-u)+.25,a1:u+30.9-.25,depth:8.2,h:2.68,door:{a:0,w:1.36,h:2.45}},ground(...at(-27.65,33.6))+.172);continue}
  const [x0,w,face,depth]=shop;if(w<1)continue
  const n=max(5,Math.round(w/2.04)),span=(w-.53)/n,u=x0-(w-.53)/2+(Math.floor(n/2)+.5)*span,[x,z]=at(u,face)
  push({...base,x,z,a0:-(x0+w/2-u)+.24,a1:u-(x0-w/2)-.24,depth:min(depth-.3,7.7),door:{a:0,w:span-.1,h:2.36}},ground(...at(x0,face))+.123+.164)
 }
 // Where the ground inside stands higher than the floor of the station, the floor of the shop goes up.
 for(const s of out)if(s.buried&&s.top-s.y<.6){s.step+=s.top+.03-s.y;s.y=s.top+.03;s.buried=false}
 ground=land
 // A door in the wall of an outline nearest to a point, t metres along or in the middle.
 const wall=(p,x,z,far=6)=>{
  let r=null,best=far;for(let i=0;i<p.length;i++){const [a,b]=p[i],[c,d]=p[(i+1)%p.length],u=c-a,v=d-b,l=hypot(u,v)||1,t=max(0,min(l,((x-a)*u+(z-b)*v)/l)),q=hypot(x-a-u/l*t,z-b-v/l*t);if(q<best){best=q;let nx=-v/l,nz=u/l;const m=[a+u/2,b+v/2];if(!within(p,m[0]+nx*.4,m[1]+nz*.4)){nx=-nx;nz=-nz}r={a:[a,b],b:[c,d],l,t,nx,nz,u:u/l,v:v/l}}}
  return r
 }
 // Free depth behind a stretch of wall.
 const depth=(p,e,t0,t1,most)=>{let d=most;for(let k=0;k<=6;k++){const t=t0+(t1-t0)*k/6;let q=.4;while(q<most&&within(p,e.a[0]+e.u*t+e.nx*q,e.a[1]+e.v*t+e.nz*q))q+=.1;d=min(d,q)}return d-.25}
 const from=(id,kind,{x,z,at=null,most=9,wide=16,door={},...more},poly=byId.get(id))=>{
  if(!poly)return null
  const e=wall(poly,x,z);if(!e)return null
  const t=at??e.l/2,s={id:kind+'-'+id,poly:id,kind,x:e.a[0]+e.u*t,z:e.a[1]+e.v*t,nx:e.nx,nz:e.nz}
  // a runs along (nz,-nx): the same way as the edge or against it.
  const same=e.u*e.nz-e.v*e.nx>0,lo=same?-t:-(e.l-t),hi=same?e.l-t:t,m=.24
  s.a0=max(lo+m,-wide/2);s.a1=min(hi-m,wide/2);s.depth=depth(poly,e,max(.3,t-wide/2),min(e.l-.3,t+wide/2),most+.25);s.door={a:0,w:1.05,h:2.1,...door};s.h=2.6
  return push({...s,...more,x:s.x,z:s.z})
 }
 // Café with the red awnings beside the health centre, a glazed front.
 from(944704844,'cafe',{x:71.4,z:-142.7,glaze:true,h:2.72,door:{w:1.5,h:2.3},name:'Caffe Roma',most:7.3})
 from(-122272,'cafe',{x:582.1,z:1141.7,glaze:true,h:2.72,door:{w:1.4,h:2.3},name:'Kafić',most:8.6})
 from(-34311,'shop',{x:544.5,z:1233.8,glaze:true,h:2.7,door:{w:1.4,h:2.3},name:'Prodavnica voća',most:7})
 from(1004684502,'market',{x:567.6,z:910,glaze:true,h:2.9,door:{w:1.9,h:2.35},name:'AS Amir',most:10})
 if(health){
  const f=health,t=f.l/2,s={id:'dom-zdravlja',poly:-201231,kind:'health',name:'Dom zdravlja',x:f.x+t*f.c,z:f.z-t*f.s,nx:-f.s,nz:-f.c,a0:-7.4,a1:7.4,depth:9.4,h:2.85,door:{a:0,w:1.7,h:2.25}}
  push(s,null,.42)
 }
 {// main entrance of Mješovita: the glass doors under the canopy
  const p=byId.get(198669880);if(p){const e=wall(p,159.48,-56.55);if(e){const s={id:'skola-mjesovita',poly:198669880,kind:'school',name:'Mješovita srednja škola',x:159.48,z:-56.55,nx:e.nx,nz:e.nz,a0:-11,a1:7.9,depth:10,h:3,split:.9,door:{a:0,w:2.1,h:2.5}};push(s,null,.2)}}
 }
 {// Gradska uprava: the double door between the blue panes (council.js, u .99 of its front)
  const C=cos(1.24),S=sin(1.24),u=.99,v=.42,at=(u,v)=>[-2.18+7*C+C*u-S*v,-335.3+7*S+S*u+C*v],[x,z]=at(u,v),y=councilFloor?.(...at(u,v+.6))
  if(y!=null){const s=push({id:'gradska-uprava',poly:-9001187,kind:'council',name:'Gradska uprava',x,z,nx:S,nz:-C,a0:-3.86,a1:5.84,depth:8.6,h:2.37,door:{a:0,w:1.9,h:2.04}},y);s.step=0}
 }
 {// TC Omega: behind the glass porch of the front (omega-mall-data.js), s and t of its plan
  const s0=22.9,t0=hall.glass,[x,z]=place(mall,s0,t0),nx=mall.s,nz=mall.c
  const s=push({id:'tc-omega',kind:'clothes',name:'TC Omega',x,z,nx,nz,a0:13.4-s0,a1:35-s0,depth:9.6,h:3.28,porch:3.2,door:{a:0,w:2.5,h:2.35},cuts:[[-1.24,1.24,.05,2.19,-2.95,-2.65]]},MALL_FLOOR);s.step=0;s.buried=false;s.rise=0
 }
 for(const id of HOMES){const p=byId.get(id),n=out.length;if(!p)continue;let best=null;for(let i=0;i<p.length;i++){const q=p[(i+1)%p.length],l=hypot(q[0]-p[i][0],q[1]-p[i][1]);const m=[(p[i][0]+q[0])/2,(p[i][1]+q[1])/2];if(!best||l>best.l)best={l,m}}
  const d=homeDoor.get(id)||best.m;from(id,'home',{x:d[0],z:d[1],name:'Kuća',most:9.2,wide:10.6,door:{w:1,h:2.08},h:2.58});if(out.length>n&&(out.at(-1).depth<7||out.at(-1).a1-out.at(-1).a0<8))out.pop()}
 return out
}
// Where the front door of these houses stands in the housing data.
export const homeDoor=new Map([[238964235,[187.455,-192.42]],[944846947,[212.13,202.395]],[238953631,[-120.55,-160.085]],[238647713,[9.32,-254.655]],[239022507,[270.42,-518.155]],[238959802,[264.845,-199.015]],[944715043,[95.995,120.64]],[944846922,[249.775,140.17]]])
