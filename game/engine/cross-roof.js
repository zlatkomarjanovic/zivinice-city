import {octDecode,octEncode} from './format.js'

// House 238959771. The long axis of the side wing runs along the party wall,
// making its old ridge 1.36 m higher than the main roof. The new shallow
// slopes fit below the neighbouring windows. Return the eaves under the main
// slope and move the matching ornaments, gutters and fascia with them.
const C=.935022475,S=-.354588453,scale=.45,pitch=.095,baseY=14.99
const near=[[21707,21735,1813],[21832,21873,1809],[22422,22426,1811],[22454,22455,1811]]
const far=[[382,388,1813],[4291,4294,1813],[462,477,1809],[591,591,1811],[10324,10324,1811]]
function along(x,z){return (x-157.56)*C+(z+132.27)*S+4.26}
function across(x,z){return (x-157.56)*S-(z+132.27)*C+1.25}
function offset(u){return -(u+7.35)*(1-scale)}
export function seatCrossRoof({head:h,vertex,index,wide}){
 if(h.i!==1||h.j!==-2||!(h.level===0&&h.verts===51378&&h.tris===33309||h.level===1&&h.verts===56632&&h.tris===24733))return
 const p=new Uint16Array(vertex),ix=wide?new Uint32Array(index):new Uint16Array(index)
 const [x,y,z]=h.base,d=h.step,dy=h.stepY||d,vertices=new Set()
 let peak=0
 for(const [start,end,mat] of h.level?far:near){
  for(let i=start*3;i<(end+1)*3;i++){
   const k=ix[i]*12
   if(p[k+3]!==mat)return
   const u=along(x+p[k]*d,z+p[k+2]*d),v=across(x+p[k]*d,z+p[k+2]*d)
   if(u< -7.4||u>2.5||v<3.2||v>16.75)return
   vertices.add(k)
   peak=Math.max(peak,y+p[k+1]*dy)
  }
 }
 if(Math.abs(peak-19.47)>.01)return
 for(const k of vertices){
  const u=along(x+p[k]*d,z+p[k+2]*d),v=across(x+p[k]*d,z+p[k+2]*d)
  const wall=p[k+3]===1811
  if(!wall){
   p[k]+=Math.round(C*offset(u)/d)
   p[k+2]+=Math.round(S*offset(u)/d)
  }
  // Preserve timber thickness. Only the gable above the wall plate changes.
  const rise=wall?y+p[k+1]*dy-14.79:(6.136-Math.abs(v-9.965))*.72654
  p[k+1]-=Math.round((1-pitch)*rise/dy)
  const [a,b,c]=octDecode(p[k+4]<<16>>16,p[k+5]<<16>>16)
  if(Math.abs(b)>.2){
   const normal=octEncode(a,b/pitch,c)
   p[k+4]=normal[0];p[k+5]=normal[1]
  }
 }
 return vertices.size
}
export function seatWingTrim(sets){
 let count=0
 for(const {proto,matrix} of sets){
  if(proto!==143&&proto!==95&&proto!==96)continue
  for(let i=0;i<matrix.length;i+=12){
   const x=matrix[i+9],y=matrix[i+10],z=matrix[i+11],u=along(x,z),v=across(x,z)
   if(u< -7.4||u>2.5)continue
   const ridge=proto===143
   if(ridge?Math.abs(y-19.448)>.01||Math.abs(v-9.965)>.02:Math.abs(y-14.52)>.02||Math.abs(Math.abs(v-9.965)-6.735)>.02)continue
   for(let j=i;j<i+9;j+=3){
    const delta=(matrix[j]*C+matrix[j+2]*S)*(scale-1)
    matrix[j]+=C*delta;matrix[j+2]+=S*delta
   }
   matrix[i+9]+=C*offset(u);matrix[i+11]+=S*offset(u)
   matrix[i+10]+=(pitch-1)*((ridge?19.448:14.55)-baseY)
   count++
  }
 }
 return count
}

// Two further copies of the same half-hip house. Keep the gutter and the
// window openings fixed. Lower the gable peaks beneath the facing slope.
const wings={
 '1/0':{
  x:223.54,z:76.6,peak:18.442,eave:14.79,rise:.52,
  near:[401793,356401,[157994,157994,271235,271252],[157552,157552,271316,271339],[271618,271619,271652,271660,271662,271662,271665,271670]],
  far:[99247,63997,[7181,7193],[7310,7318,17920,17924],[7573,7573,7580,7587,7593,7593]]
 },
 '3/0':{
  x:469.28,z:80.47,peak:19.382,eave:15.05,rise:.40,
  near:[30641,22625,[13165,13185,14578,14578],[13261,13271,14579,14584,14896,14896],[13604,13606,13641,13644,14621,14627,14631,14631,14639,14648]],
  far:[33391,16888,[483,495],[723,734],[1451,1451,1460,1463,1468,1475]]
 }
}
export function fitWingPeaks({head:h,vertex,index,wide}){
 if(h.j!==0||h.level>1)return
 const q=wings[h.i+'/0']
 if(!q)return
 const [verts,tris,...groups]=h.level?q.far:q.near
 if(verts!==h.verts||tris!==h.tris)return
 const p=new Uint16Array(vertex),ix=wide?new Uint32Array(index):new Uint16Array(index)
 const dy=h.stepY||h.step,pts=new Set()
 let peak=0
 for(const [g,r] of groups.entries())for(let i=0;i<r.length;i+=2){
  for(let j=3*r[i];j<3*(r[i+1]+1);j++){
   const k=12*ix[j]
   if(p[k+3]!==[1813,1809,1811][g])return
   if(!g)peak=Math.max(peak,h.base[1]+dy*p[k+1])
   pts.add(k)
  }
 }
 if(Math.abs(peak-q.peak)>.01)return
 for(const k of pts){
  const y=h.base[1]+dy*p[k+1],wall=p[k+3]===1811
  if(wall&&y<q.eave+.22)continue
  const rise=y-q.eave+(wall?.2:0)
  p[k+1]+=Math.round((q.rise-1)*rise/dy)
  const [a,b,c]=octDecode(p[k+4]<<16>>16,p[k+5]<<16>>16)
  if(Math.abs(b)>.2){
   const normal=octEncode(a,b/q.rise,c)
   p[k+4]=normal[0];p[k+5]=normal[1]
  }
 }
 return sets=>{
  for(const {proto,matrix:m} of sets)if(proto===143){
   for(let j=10;j<m.length;j+=12)if(Math.abs(m[j]-q.peak)<.002&&Math.hypot(m[j-1]-q.x,m[j+1]-q.z)<18)m[j]=q.eave+(m[j]-q.eave)*q.rise
  }
 }
}
