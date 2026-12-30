// Omega Home, II krajiške 23, at the roundabout Cvijet Srebrenice. Sources in omega.md.
// Plan frame: s east along the building, t outward to the south, both in metres.
// Heights h are above the finished ground floor (0.00 of the developer's plans).
import {turned,plan,place} from './school-kit.js'
import {retire} from './geo-shell.js'
export const frame=turned(-459.8488,-666.2180,.1954769)
export const BASE=6.55
// The outline the old map has here: a hall that stood on the plot before 2022.
export const OLD=238965760
export const floors=[4.5,7.4,10.3,13.2,16.1],sixth=19
// Outer wall of the ground floor, clockwise from the north-west corner.
export const ground=[[-7.65,-9.87],[-4.1,-9.87],[-4.1,-10.85],[-1.2,-10.85],[-1.2,-12.33],[2.35,-12.33],[2.35,-13.35],[20.85,-13.35],[20.85,-12.4],[27.85,-12.4],[27.85,-13.35],[50.2,-13.35],[50.2,8.35],[28.35,8.35],[28.35,14.8],[5.53,14.8],[5.53,.1],[-7.65,.1]]
// Heated body of floors 1 to 5 without the balconies.
export const body=[[-7.7,-11.44],[-3.63,-11.44],[-3.63,-10.86],[-1.23,-10.86],[-1.23,-12.33],[2.37,-12.33],[2.37,-13.33],[20.6,-13.33],[20.6,-12.43],[28.1,-12.43],[28.1,-13.33],[45.92,-13.33],[45.92,-15.48],[50.23,-15.48],[50.23,1.17],[51.98,1.17],[51.98,8.33],[28.22,8.33],[28.22,9.75],[30,9.75],[30,14.83],[-1.53,14.83],[-1.53,7.83],[.82,7.83],[.82,1.65],[-1.24,1.65],[-1.24,.05],[-3.63,.05],[-3.63,1.9],[-7.7,1.9]]
export const roof=[[-7.65,-9.85],[2.4,-9.85],[2.4,-13.35],[50.3,-13.35],[50.3,8.32],[28.3,8.32],[28.3,14.85],[.15,14.85],[.15,.1],[-7.65,.1]]
// Piers of the open passage under the south-west corner: s, t, half length, half width.
export const piers=[[1.15,1.35],[1.15,8.17],[1.15,14.48]].map(p=>[...p,.95,.32])
// Garage ramp: open from the street to CUT, then below the building to the door.
export const ramp={west:-15.6,cut:4,foot:8.2,door:9.7,n:1.55,s:7.9,floor:-3.43,wall:.25,top:1}
export const rampLevel=s=>s>=ramp.foot?ramp.floor:s<=ramp.west?-.1:-.1+(ramp.floor+.1)*(s-ramp.west)/(ramp.foot-ramp.west)
export const inRamp=(s,t)=>s>ramp.west&&s<ramp.door&&t>ramp.n&&t<ramp.s
const box=(s,t,a,b)=>[[s-a,t-b],[s+a,t-b],[s+a,t+b],[s-a,t+b]]
// Solid parts at walking height, plan outlines.
export const solids=[
 // The ground floor in convex pieces, so that a visitor slides along every wall.
 [[-7.65,-9.87],[2.35,-9.87],[2.35,.1],[-7.65,.1]],[[-4.1,-10.85],[2.35,-10.85],[2.35,-9.8],[-4.1,-9.8]],[[-1.2,-12.33],[2.35,-12.33],[2.35,-10.8],[-1.2,-10.8]],
 [[2.3,-13.35],[20.85,-13.35],[20.85,1.3],[2.3,1.3]].map(([s,t])=>[s,t>0?.1:t]),
 [[20.8,-12.4],[27.9,-12.4],[27.9,.1],[20.8,.1]],[[27.85,-13.35],[50.2,-13.35],[50.2,8.35],[27.85,8.35]],
 [[5.53,.05],[27.9,.05],[27.9,1.3],[5.53,1.3]],[[ramp.door,1.25],[27.9,1.25],[27.9,8.25],[ramp.door,8.25]],[[5.53,8.2],[28.35,8.2],[28.35,14.8],[5.53,14.8]],
 ...piers.map(([s,t,a,b])=>box(s,t,a,b)),
 // Both ramp walls and the parapet at the end of the opening.
 [[ramp.west,ramp.n-ramp.wall],[5.6,ramp.n-ramp.wall],[5.6,ramp.n],[ramp.west,ramp.n]],
 [[ramp.west,ramp.s],[5.6,ramp.s],[5.6,ramp.s+ramp.wall],[ramp.west,ramp.s+ramp.wall]]
]
export const local=(x,z)=>plan(frame,x,z)
// Young street trees on the plot: s, t, height (estimate).
export const young=[[-17.6,-8.2,4.6],[-14.2,-6.6,4.1],[-6,23.8,3.4],[6,23.8,3.6],[14,23.8,3.2],[23,23.8,3.6],[44,23.8,3.5],[52,23.8,3.3],[57.6,-14.6,4.4]]
const trees=[[-20.8,2.8],[35.9,-16.3]]
// Where the ramp, the south drive and the way to Školska cross the pavement of the town: the
// raised pavement is left out between road and plot (s, t; width as the asphalt of omega-home-site.js).
export const mouths=[[[-24.6,1.75],[-15.7,1.75],[-15.7,7.75],[-22.2,7.75]],[[-20,17.7],[-13.2,17.7],[-12,22.7],[-18.4,22.7]],[[46.9,-29.3],[53,-25],[53.1,-21.2],[45.9,-26.2]]]
const done=new WeakSet()
// Before anything reads the map: the old hall, its links and the two trees in the way.
export function prepareOmegaHome(D,...links){
 if(done.has(D))return
 done.add(D)
 const j=D.blocks.findIndex(b=>b[1]===OLD)
 if(j>=0)for(const data of links)for(const key of ['doors','links','facades'])if(data?.[key])data[key]=data[key].filter(q=>q[0]!==j)
 retire(D,OLD)
 ;(D.walkMouths??=[]).push(...mouths.map(q=>q.map(p=>place(frame,...p))))
 if(D.trees)D.trees=D.trees.filter(([x,z])=>{const [s,t]=local(x,z);return !trees.some(([a,b])=>Math.hypot(s-a,t-b)<1.2)&&!(s> -9.9&&s<52.5&&t> -15.6&&t<17.1)})
 if(D.trees)D.trees.push(...young.map(([s,t,h])=>[...place(frame,s,t),h]))
}
