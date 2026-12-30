// The app and both exports sample the same two sections of a manually aligned walk.
import {keys,chapters,pose,cutTime,duration,distance,lastTime} from './walk-route.js'
import {writeFileSync,readFileSync,existsSync} from 'node:fs'
import assert from 'node:assert/strict'
const dir='../Deliverables/Zivinice-setnja',ref='../Reference/Walk01/'
const degrees=rad=>rad*180/Math.PI
function sample(t){
 const [x,z,y,p]=pose(t)
 return [t<cutTime?1:2,+x.toFixed(3),+z.toFixed(3),+(18.65+x/79598).toFixed(7),+(44.448-z/111121).toFixed(7),+((360+degrees(y))%360).toFixed(2),+degrees(p).toFixed(2)]
}
const links=t=>['http://127.0.0.1:8765/?walk='+t+'&pause=1','https://www.youtube.com/watch?v=eOtKJPRiXvM&t='+Math.floor(t)+'s']
const fields='section,x_east_m,z_south_m,lon_est,lat_est,yaw_deg,pitch_deg'
const chapter=t=>chapters[Math.max(0,chapters.findLastIndex(([v])=>t>=v))][1]
const csv=['seconds,time,chapter,'+fields+',game,source']
const lines=[[],[]]
for(const [t] of keys){
 const s=sample(t)
 lines[s[0]-1].push(s.slice(3,5))
 csv.push([t,duration(t),JSON.stringify(chapter(t)),...s,...links(t)].join(','))
}
const features=lines.map((coordinates,i)=>({type:'Feature',properties:{section:i+1,method:'Estimated from video, no GPS',source:links(i?cutTime:0)[1]},geometry:{type:'LineString',coordinates}}))
for(const [t,name] of chapters){
 const [game,source]=links(t)
 features.push({type:'Feature',properties:{name,seconds:t,game,source},geometry:{type:'Point',coordinates:sample(t).slice(3,5)}})
}
assert(lines.every(line=>line.length>1))
assert(lines.flat().length===keys.length && keys.some(row=>row[0]===cutTime))
writeFileSync(dir+'.csv','\uFEFF'+csv.join('\r\n')+'\r\n')
writeFileSync(dir+'.geojson',JSON.stringify({type:'FeatureCollection',features})+'\n')
console.log(keys.length,'key views,',chapters.length,'chapters,',Math.round(distance()),'estimated m')
if(existsSync(ref+'metrics4k.csv')){
 const [header,...raw]=readFileSync(ref+'metrics4k.csv','utf8').trim().split(/\r?\n/)
 const joined=[header+','+fields]
 let prev=-1
 for(const [i,line] of raw.entries()){
  const [frame,t]=line.split(',',2).map(Number)
  assert(i===frame&&t>=prev&&t<=lastTime+.05)
  joined.push(line+','+sample(t).join(','))
  prev=t
 }
 assert(raw.length===146303 && prev>=lastTime)
 writeFileSync(ref+'walk-poses.csv',joined.join('\n')+'\n')
 console.log(raw.length,'frame metrics linked to interpolated camera positions')
}
