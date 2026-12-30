// Rebuild after prepare-residential and yard-spots. Only keep actual garden
// walls close enough to touch a driveway, never the discarded extra panels.
import {readFileSync,writeFileSync} from 'node:fs'
import {yardCars} from './yard-spots-data.js'
import {fenceCrossesBay} from './engine/parking-clearance.mjs'
const {original}=JSON.parse(readFileSync('.venv/residential-local.json'))
const mapped=JSON.parse(readFileSync('../Reference/city.json','utf8'))
for(const [,tags,line] of mapped)if(tags.barrier==='fence')for(let i=1;i<line.length;i++)original.push({a:line[i-1],b:line[i]})
const bays=yardCars.map(([x,z,a])=>[x,z,Math.sin(a),Math.cos(a)])
const segments=[]
for(const {a,b} of original){
 const line=[...a,...b]
 const lo=Math.min(a[0],b[0])-4,hi=Math.max(a[0],b[0])+4
 // Kerb bays are chosen only within 1150 m of the town centre.
 if(Math.hypot(a[0]-20,a[1]+290)>1170+Math.hypot(a[0]-b[0],a[1]-b[1])
   &&!bays.some(([x,z,s,c])=>x>=lo&&x<=hi&&fenceCrossesBay(x,z,s,c,1.6,3.35,line)))continue
 const prev=segments.at(-1)
 if(prev&&prev[2]===a[0]&&prev[3]===a[1]&&Math.abs((b[0]-a[0])*(a[1]-prev[1])-(b[1]-a[1])*(a[0]-prev[0]))<.0001
  &&(b[0]-a[0])*(a[0]-prev[0])+(b[1]-a[1])*(a[1]-prev[1])>0){
  prev[2]=b[0];prev[3]=b[1]
 }else segments.push(line)
}
const bytes=Buffer.alloc(segments.length*8)
segments.forEach((line,i)=>line.forEach((v,j)=>bytes.writeInt16LE(Math.round(v*10),i*8+j*2)))
writeFileSync('yard-clearance-data.js','// Generated with prepare-yard-clearance.mjs\nexport const yardFences="'+bytes.toString('base64')+'"\n')
console.log(segments.length,'segments near',bays.length,'drives and kerb parking')
