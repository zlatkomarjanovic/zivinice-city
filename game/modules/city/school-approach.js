// MSŠ, Meše Selimovića. Local zero is the midpoint between the two
// surviving green fences. The lane split and stall paint are estimates.
import {kit,finishOf,turned,place,plan,inside} from './school-kit.js'
const angle=Math.atan2(38.86,100.01)
export const approach=turned(138.8,-106.2,angle)
// A one-car opening and a distinct raised footpath. The drive fans
// west into the car park, the walk goes around the classroom corner.
const drive=[[-3.72,-4.1],[1,-4.1],[.55,-3.22],[.55,2.3],[-1.4,7.7],[-4.6,11.5],[-6.5,11.5],[-6.5,6.25],[-3.8,4.45],[-3,2.05],[-3,-3.22]]
const walk=[[.55,-1.65],[3.1,-1.65],[3.1,2.42],[-.45,10.43],[-1.95,26.8],[-3.1,34],[-5.25,37.1],[-5.48,50.4],[-8.1,50.4],[-7.8,36.8],[-5.86,33.75],[-3.4,12.35],[-2.25,2.25],[.55,2.25]]
const porch=[[-9.68,37.68],[-7.75,37.68],[-7.94,50.38],[-9.67,50.38]]
const links=[
 [[-6.45,11.6],[-3.2,11.6],[-3.5,14.12],[-6.45,14.12]],
 [[-25,35.5],[-21.2,35.5],[-21.2,38.24],[-25,38.24]],
 [[-8.85,27.42],[-4.74,27.42],[-5.08,30.08],[-8.85,30.08]]
]
// Continue the short walk behind the parked row to the paved plaza.
// Use points that clear the spruce trunks, planter, benches and pool.
const cross=[[-8.85,27.42],[-8.85,30.08],[-20.18,30.08],[-22.08,31.52],[-22.08,36.1],[-24.73,36.1],[-24.73,30.2],[-21.14,27.42]]
const grade=t=>t<-3.22?.119+.188*Math.max(0,(t+4.1)/.88):.307-.134*Math.min(1,Math.max(0,(t-.2)/4))
const rise=t=>.296-.089*Math.min(1,Math.max(0,(t-.05)/4))
export function approachHeight(x,z){
 if(x<107||x>158||z< -113||z> -50)return 0
 const [s,t]=plan(approach,x,z)
 if(inside(walk,s,t))return rise(t)
 if(inside(porch,s,t))return .198
 if(inside(cross,s,t))return .194
 if(links.some(p=>inside(p,s,t)))return .201
 if(inside(drive,s,t))return grade(t)
 return 0
}
// The original scattered vehicles partly blocked the western turn.
// 5 m deep stalls with an open east end at the drive.
export const approachCars=[]
for(const i of [0,1,3,4,5])approachCars.push([...place(approach,-23.1+i*2.65,3.6),angle+(i%2?Math.PI:0)])
export function schoolApproach(city){
 const {T,scene}=city
 const root=new T.Group()
 root.name='Mješovita · prilaz i parking';root.userData.live=true;scene.add(root)
 const K=kit(city,approach),{pave,g,bar,box,tube}=K
 const paved=(p,h)=>pave('paving',p,h,{step:1.5,skirt:'kerb'})
 pave('asphalt',drive,(s,t)=>g(s,t)+grade(t),{step:.55,skirt:'slabOld'})
 paved(walk,(s,t)=>g(s,t)+rise(t))
 paved(porch,.198)
 paved(cross,.194)
 for(const p of links)paved(p,.201)
 const paint=(a,b,c,d)=>pave('line',[[a,b],[c,b],[c,d],[a,d]],.167,{step:1.5})
 for(let i=0;i<=6;i++){
  const s=-24.43+i*2.65
  paint(s,1.2,s+.085,6.04)
  if(i<6)paint(s,1.2,s+2.65,1.29)
 }
 // One short channel grate across the drive, with a narrow dark frame.
 pave('iron',[[-3.14,2.21],[.44,2.21],[.44,2.42],[-3.14,2.42]],(s,t)=>g(s,t)+grade(t)+.008,{step:.52})
 for(let j=0;j<33;j++){
  const s=-3.09+j*.108,p=t=>[s,g(s,t)+grade(t)+.013,t]
  bar('steel',p(2.22),p(2.41),.024,.013)
 }
 // End piers at the existing rail ends. No post in the vehicle opening.
 for(const [s,t] of [[-3.16,-.15],[3.16,.15]]){
  const y=g(s,t)
  box('slabOld',s-.13,y-.21,t-.13,s+.13,y+1.62,t+.13)
  box('greenRail',s-.15,y+1.62,t-.15,s+.15,y+1.68,t+.15)
 }
 for(const t of [0,1.5]){
  const y=g(.79,t)+rise(t)
  tube('iron',[[.79,y,t],[.79,y+.71,t]],.059,10)
  tube('white',[[.79,y+.55,t],[.79,y+.63,t]],.062,10)
 }
 K.finish(root,root,finishOf(city),'MSŠ prilaz')
 return root
}
