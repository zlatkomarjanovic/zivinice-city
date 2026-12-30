// TC Omega, formerly Robna kuća Živinice, on the boulevard. Sources and errors in omega.md.
// Plan frame: origin at the south-west corner, s east along the south wall, t outward to the
// south, metres. Heights h stand above BASE. The outline, the heights and the lean of the front
// come from one joint camera solution over five photographs (film 2024, drone, front, night).
import {turned,plan,place,inside} from './school-kit.js'
import {retire} from './geo-shell.js'
const {hypot,atan2,cos,sin,PI,min,max}=Math
export const MALL=198669889
export const frame=turned(98.18,-474.1,atan2(13.49,32.77))
export const BASE=6.92
export const TOP=14.2
// Hall: west wall, east wall, front of the cladding at its foot and at the roof, foot height.
export const hall={w:7.5,e:35.4,foot:-40.8,head:-38.5,low:3.4,glass:-39.8,yellow:-22.3}
// Lower volume on the east side of the map outline, with the same lean.
export const east={e:41.5,foot:-34.9,head:-32.6,s:-14.25,top:13.9}
// South-west block with the round stair tower north of it and the glazed one west of it.
export const block={n:-14.4,e:7.5}
export const drum={w:2,e:4.95,tip:-20.8}
export const lift={w:-2.4,n:-12.5,s:-8.2,top:14.5}
export const lean=(hall.head-hall.foot)/(TOP-hall.low)
export const frontAt=h=>hall.foot+(h-hall.low)*lean
// Terrace in the leaning front and the black sign panel below it.
export const terrace={w:12.9,e:31.7,floor:9.65,head:13.35,back:-33.6}
export const panel={w:18.55,e:26.4,low:3.4,top:9.65}
const arc=(n=14)=>{const r=(drum.e-drum.w)/2,s=(drum.e+drum.w)/2,t=drum.tip+r;return Array.from({length:n+1},(_,i)=>{const a=PI+PI*i/n;return [s+r*cos(a),t+r*sin(a)]})}
export const drumLine=arc()
const rect=(a,b,c,d)=>[[a,b],[c,b],[c,d],[a,d]]
export const pillars=[[7.5,8.4],[16,16.9],[32.6,33.5]].map(([a,b])=>rect(a,-40.75,b,-39.9))
export const vestibule=rect(20.2,-42.6,25.6,-39.8)
// Solid parts at walking height.
export const solids=[
 rect(8.4,hall.glass,hall.e,-22.3),rect(hall.w,-22.35,hall.e,0),rect(0,block.n,7.55,0),rect(drum.w,drum.tip+1.4,drum.e,block.n+.05),drumLine,
 rect(lift.w,lift.n,.05,lift.s),rect(hall.e-.05,east.foot+1,east.e,east.s),...pillars,vestibule,
 // Mast of the parasols.
 rect(4.15,-35.32,5,-34.48)
]
export const local=(x,z)=>plan(frame,x,z)
// Ground cover around the building. West of x 84 and south of z -458 the boulevard begins.
export const paving=[
 [[-1.1,-33.8],[-4.3,-26],[-4.3,-21],[0,-21],[0,-14.4],[7.5,-14.4],[7.5,-22.3],[8.4,-22.3],[8.4,-39.8],[35.4,-39.8],[35.4,-33.9],[44,-33.9],[44,-36],[55.3,-39],[55.3,-42.6],[46,-45],[26.5,-45],[25.2,-53.8],[21.2,-53.8],[20.2,-45],[3.2,-45]],
 [[41.5,-33.9],[44,-33.9],[44,-14.2],[41.5,-14.2]]
]
export const asphalt=[[-4.3,-21],[0,-21],[0,0],[35.4,0],[35.4,-14.25],[44,-14.25],[44,1.2],[50,7.6],[50,13],[36,13.4],[30,14.6],[-12.4,13.6],[-13.4,11.4],[-5.4,11.4],[-4.3,10.3]]
// Lawns that end on the paving and get a kerb.
export const lawns=[
 [[-7.2,-21],[-4.5,-21],[-4.5,10],[-5.4,11.2],[-13.6,11.2],[-11.2,-9.6]],
 [[-1.5,-33.6],[-3.2,-33.6],[-7,-21.2],[-4.5,-21.2],[-4.5,-26]]
]
export const LEVEL={paving:.17,asphalt:.1,lawn:.13}
export function surface(s,t){
 if(paving.some(p=>inside(p,s,t)))return LEVEL.paving
 if(inside(asphalt,s,t))return LEVEL.asphalt
 if(lawns.some(p=>inside(p,s,t)))return LEVEL.lawn
 return null
}
const near=(x,z)=>{const [s,t]=local(x,z);return s> -20&&s<60&&t> -60&&t<20?[s,t]:null}
export const height=(x,z)=>{const p=near(x,z);return p?surface(...p):null}
export const paved=(x,z)=>{const p=near(x,z);return !!p&&(paving.some(q=>inside(q,...p))||inside(asphalt,...p))}
// Bays: three at the west end along the wall (white lines in the film), the rest nose to the
// south wall between the ribs and the east corner (estimate).
export const bays=[
 ...[2.75,5.55,8.35].map((t,i)=>({s:2.6,t:t+1.4,turn:1,free:i===1})),
 ...[16.4,18.95,21.5,24.05,26.6,29.15,31.7].map((s,i)=>({s:s+1.27,t:3.1,turn:0,free:i===2||i===5}))
]
export const cars=bays.filter(b=>!b.free).map((b,i)=>[...place(frame,b.s,b.t),(b.turn?PI/2:i%2?PI:0)+atan2(frame.s,frame.c)])
// Trees of the film and of the front photograph: kind, s, t, height.
export const trees=[
 ['spruce_a',38.5,-61,8.6],['spruce_b',46.5,-52,8.2],['redplum_a',30,-76,6.4],['willow_a',-12,-68,10.6],['spruce_b',-15.5,-60,9.4],['birch_b',50,-68,8.6],
 ['cypress_a',-6.6,-17.4,7.2],['redplum_a',-9.4,-13.8,6],['spruce_b',-9.6,-2.6,6.8],['spruce_a',-12.6,6.4,8.4],
 ['birch_a',11.6,16.4,11.2]
]
export const conifers=[[-1.75,2.6],[-1.8,4.5],[-2.1,6.1],[-2.05,7.8],[-2.0,9.4],[-2.2,11.1],[-1.5,12.6]]
export const bushes=[
 ['ball',28.6,-51.2,1.15],['ball',31.2,-50.4,1.2],['ball',29.8,-54,1.1],['ball',17.6,-49.6,.7],['ball',14.2,-50.2,.65],
 ['red',2.2,-50.2,.62],['red',3.5,-50.9,.66],['red',4.9,-51.3,.62],['ball',0,-52.6,.75],['ball',-1.7,-53.2,.7]
]
const done=new WeakSet()
// Before anything reads the map: the old shell, its links, and the generated trees in the way.
export function prepareOmegaMall(D,...links){
 if(done.has(D))return
 done.add(D)
 const j=D.blocks.findIndex(b=>b[1]===MALL)
 if(j>=0)for(const data of links)for(const key of ['doors','links','facades'])if(data?.[key])data[key]=data[key].filter(q=>q[0]!==j)
 retire(D,MALL)
 if(D.trees)D.trees=D.trees.filter(([x,z])=>{
  const [s,t]=local(x,z)
  // The lawn in front of the entrance is open in the front and in the evening photograph.
  if(s> -5&&s<46&&t> -84&&t< -44)return false
  if(s< -22||s>58||t< -72||t>20)return true
  return surface(s,t)===null&&!(s> -5&&s<45&&t> -46&&t<14)&&!trees.some(q=>hypot(q[1]-s,q[2]-t)<3.4)&&!bushes.some(q=>hypot(q[1]-s,q[2]-t)<2)
 })
}
