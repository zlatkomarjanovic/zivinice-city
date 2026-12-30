// Encode anchors by centimetres, keeping survey metadata and private addresses out of the game.
import {readFileSync,writeFileSync} from 'node:fs'
import {strict as assert} from 'node:assert'
import {gzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import {yardClear} from './m18-clearance.js'
import {roadSurface} from './road-surface.js'
import {json} from './geo-state.mjs'
import {grid,yardAudit} from './yard-check.mjs'
const {abs,max,min,hypot,round,sin,cos}=Math
const {entries,windows,ornaments,original,plots,access}=JSON.parse(readFileSync('.venv/residential-local.json'))
const out=[],index=grid(),near=(x,z,l)=>{
 const [u,v]=l.a,dx=l.b[0]-u,dz=l.b[1]-v,t=min(1,max(0,((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz||1)))
 return hypot(u+dx*t-x,v+dz*t-z)
}
const place=l=>index.add(l,min(l.a[0],l.b[0])-1,min(l.a[1],l.b[1])-1,max(l.a[0],l.b[0])+1,max(l.a[1],l.b[1])+1)
for(const l of original)place(l)
// Each result is a full span. Reserve openings first and reject any span near an
// existing or already accepted fence. Never close an opening with a fixed leaf.
const along=(l,t)=>[l.a[0]+t*(l.b[0]-l.a[0]),l.a[1]+t*(l.b[1]-l.a[1])]
function clear(l){
 const len=hypot(l.a[0]-l.b[0],l.a[1]-l.b[1])
 if(len<.55)return false
 const n=Math.ceil(len/.15)
 for(let j=0;j<=n;j++){
  const [x,z]=along(l,j/n)
  for(const q of index.at(x,z)){
   const m=near(x,z,q)
   if(m<min(.72,.88*len*min(j,n-j)/n))return false
  }
 }
 return true
}
const gates=[],fences=[]
for(const l of access)if(clear(l)){place(l);gates.push(l)}
for(const l of plots)if(clear(l)){place(l);fences.push(l)}
const records=[],add=(type,x,z,y,yaw,style,length=1)=>{
 const X=round(x*100)+500000,Z=round(z*100)+500000,Y=round(y*100),A=round(yaw*65536/(2*Math.PI)),L=round(length*100)
 assert(Number.isFinite(X+Z+Y+A+style+L)&&X>=0&&X<1<<24&&Z>=0&&Z<1<<24&&Y>=-32768&&Y<32768&&L>0&&L<65536)
 records.push(type,style,X&255,X>>8&255,X>>16,Z&255,Z>>8&255,Z>>16,Y&255,Y>>8&255,A&255,A>>8&255,L&255,L>>8&255)
}
for(const [x,y,z,a,style,garage] of entries)add(garage,x,z,y,a,style)
for(const [i,list] of windows){
 const first=list.find(q=>q[6])||list[i%list.length],last=list.find(q=>q!==first&&!q[6])
 // Secondary openings get a light surround and drainage profile at close range.
 for(const q of list){
  const [x,y,z,a,style,w]=q
  add(q===first||q===last?2:7,x,z,y,a,style,w)
 }
}
for(const [x,z,a,i] of ornaments)add(3,x,z,0,a,abs(i)%20)
let posts=0
for(const l of [...gates,...fences]){
 const dx=l.b[0]-l.a[0],dz=l.b[1]-l.a[1],len=hypot(dx,dz)
 const connected=l.gate||[l.a,l.b].some(([x,z])=>index.at(x,z).some(q=>q!==l&&near(x,z,q)<.25))
 if(!connected||!yardClear(...l.a,...l.b))continue
 add(l.gate?(l.posts?5:6):4,...l.a,0,Math.atan2(-dz,dx),abs(l.house)%20,len)
 posts++
}
console.log(entries.length,'entries',windows.length,'houses with windows',ornaments.length,'yard details',gates.length,'open gates',posts-gates.length,'fence spans')
// Recheck post-quantisation against both the shared street shape and the
// unmodified mapped access routes. A disputed segment is never built.
const D=json('world'),kerb=roadSurface(D,json('sidewalks').road),housing=json('homes-graded')
let dataRows=Buffer.from(records)
for(let pass=0;pass<8;pass++){
 const lines=[],things=[],drop=new Set()
 for(let j=0;j<dataRows.length;j+=14){
  const t=dataRows[j],x=(dataRows.readUIntLE(j+2,3)-500000)*.01,z=(dataRows.readUIntLE(j+5,3)-500000)*.01
  const a=dataRows.readInt16LE(j+10)*Math.PI/32768,w=dataRows.readUInt16LE(j+12)*.01
  if(t===3)things.push({x,z,r:.61,name:'garden',house:j})
  if(t>=4&&t<=6)lines.push({a:[x,z],b:[x+w*cos(a),z-w*sin(a)],gate:t>4,kind:'new',house:j})
 }
 const issues=yardAudit({D,kerb,housing},lines,things)
 if(!issues.length&&!drop.size)break
 assert(pass<7,'conflicts remained')
 for(const issue of issues)drop.add(Number(issue.what.split(' ')[1]))
 console.log('Discarding',drop.size,'ambiguous or redundant placements in pass',pass+1)
 dataRows=dataRows.filter((_,i)=>!drop.has(i-i%14))
}
const data=gzipSync(dataRows,{level:9}),suffix=createHash('sha256').update(data).digest('hex').slice(0,16)
writeFileSync('public-data/residential.dat',data)
writeFileSync('residential-data.js',`// Written by prepare-residential.mjs. No owners, parcel data or photos.
export const residentialFile='residential-${suffix}.dat'
`)
