// Church frame in metres. Keep the measured parking lane and two open gates.
// The north service apron and paving joints are inferred from the entrances.
import {inTurns} from './engine/in-turns.js'
import {parishPaving,smoothPath} from './parish-paving.js'
import {mound} from './church-shell.js'
import {batch,finishOf} from './church-parts.js'
const walks=[[0,19.9,10.6,6.7],[24,17.05,15.45,3.88],[13,47,4.2,4.2],
 [29.62,-12.33,11.12,4.39]]
const paths=[
 ['drive',[0,22.8,1.95],[-.2,32,1.6],[1.2,42,1.6],[2.4,50,1.6],[4.6,56,1.6],[9,60.5,1.6],[15,63.5,1.6],[24,67.4,2.2],[26.922,70.218,2.55],[28.2,70.24,2.52]],
 ['drive',[4.6,20.3,2.9],[12,20.5,2.7],[30,20.9,2.5],[34,23.9,2.4],[34.9,30,2.4],[33.6,38,3.6],[32.3,44,5.4],[32,58,5.6],[29,65,4.4],[26.922,70.218,2.55]],
 ['paved',[1.95,47,.63],[27.6,47,.63]],
 ['paved',[25.5,3.9,.62],[26.1,-2,.62],[27.4,-11.4,.62]],
 ['drive',[34.1,24.4,2.26],[34.5,17,1.85],[34.52,4,1.85],[34.5,-6,1.86],[33.7,-9.43,1.97],[31.9,-11.33,2.03]],
 ['paved',[-15.4,-21.45,.73],[-15.47,-17.1,.71],[-15.15,-15.03,.71],[-10.8,-10.83,.71]]
]
export const parishWalks=parishPaving(walks,paths.map(smoothPath))
export function yardFinish(...args){return inTurns(null,yardFinishSteps(...args))}
export function* yardFinishSteps(city,court,ground){
 const material=finishOf(city),surface=batch(city.T,material)
 const detail=batch(city.T,material),{box,bar,poly}=detail
 // Bring the northwest gate over the rounded lawn and up to the terrace.
 function rise(u,v){
  if(u>=-9||v>=-9)return 0
  const t=Math.max(0,Math.min(1,(u+13.7)/2.1))
  return Math.max(0,mound(u,v)*(1-t)+(.979-ground(u,v))*t)
 }
 yield* parishWalks.buildSteps(ground,surface.poly,rise)
 yield
 for(const mesh of surface.finish(court))mesh.userData.live='Prilazi · nagib dvorišta'
 function floor(u,v){
  const value=parishWalks.height(u,v)
  return value?value+rise(u,v):0
 }
 const stone=(u,v,w,d,b,h,key='curb')=>box(key,[u-w/2,b,v-d/2],[u+w/2,b+h,v+d/2],{skip:'b'})
 // Flared south entrance. Bollards sit outside both swept paths.
 for(const [u,v] of [[14.8,62.2],[34,64],[-16.4,-17.5],[-14.6,-17.7]]){
  const y=ground(u,v)+mound(u,v),r=v<0?.24:.4
  stone(u,v,r,r,y-.13,1.48,'stoneRough')
  stone(u,v,r+.065,r+.065,y+1.35,.09,'coping')
  stone(u,v,r*.73,r*.73,y+1.44,.045,'iron')
 }
 // A stone apron at all three garage doors meets the service lane.
 for(let i=0;i<3;i++){
  const u=26.12+i*3.52,v=-14.95-(u-29.51)*.0578
  const a=ground(u,v)
  const pt=(x,z)=>[u+x,a+z,v-.0578*x]
  const p=pt(-1.55,.214),q=pt(1.55,.214)
  const r=[q[0],a+.187,q[2]+.92],s=[p[0],a+.187,p[2]+.92]
  poly('slab',p,s,r,q)
  for(let j=0;j<=12;j++)bar('iron',[p[0]+.23*j,a+.21,p[2]+.46-.0133*j],[p[0]+.23*j,a+.21,p[2]+.57-.0133*j],.028)
 }
 // Two tread nosings and a handrail leading into the rectory porch.
 for(const k of [-1,1]){
  const x=27.84+k*.698
  bar('iron',[x,.57,15.25],[x,1.438,15.25],.046)
  bar('iron',[x,.387,16.61],[x,1.244,16.61],.046)
  bar('iron',[x,1.438,15.25],[x,1.244,16.61],.054)
 }
 for(const [v,h] of [[16.23,.562],[16.59,.412]])stone(27.84,v,1.32,.051,h,.018,'iron')
 // Bronze relief on the existing limestone pedestal.
 const y=ground(13,47)
 stone(13,47.499,.504,.041,y+.83,.49,'bronze')
 stone(13,47.529,.032,.024,y+.914,.33,'coping')
 stone(13,47.529,.21,.024,y+1.12,.032,'coping')
 for(const k of [-1,1])for(const j of [-1,1])stone(13+.216*k,47.532,.025,.019,y+1.06+j*.21,.025,'coping')
 for(const mesh of detail.finish(court,'Prilazi · '))mesh.userData.live='Pješački i kolski prilazi'
 return floor
}
