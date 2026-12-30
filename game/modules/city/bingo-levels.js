// Levels of the block of TC Bingo, HIFA Petrol and the two car parks. This is the one place that
// knows where these sites lie and how high they are: the mall (bingo-centre.js), the forecourt
// (parking.js), the fuel station (bingo-hifa.js), the meet (meet.js) and the ground of the town
// (highway.js) all read it. No three here, Node runs it too.
//
// Local frame: u north along the front of the mall, v out to I ulica, one unit is one metre.
//
//  place                      film, over the foot of the front   here, over the mapped terrain datum
//  foot of the front, lane     0                                  -0.60
//  south car park             -0.25 to -0.55                      -0.62 to -0.95
//  lawn behind the dark wall  +0.8 to +1.2                        +0.25 to +0.60
//  yard of the fuel station   +1.25 to +1.65                      +0.70 to +0.80
//  I ulica                    +1.5 to +2.0                        +0.75 to +0.95 (unchanged)
//  terrain behind the mall    not in the film                     -0.60 (unchanged)
//
// Measured in Drone.mp4 (May 2026, frames 374 to 397, calibrated cameras, about 0.3 to 0.5 m).
// The walk film (22:54) shows the same order: car park below the street behind a rail, station on
// a raised plateau behind a concrete wall. The street is kept, everything lower is dug out.
const {min,max,floor,cos,sin,hypot}=Math
export const origin=[-610.315,-920.855],angle=-1.915
const C=cos(angle),S=sin(angle)
export const toWorld=(u,v)=>[origin[0]+C*u-S*v,origin[1]+S*u+C*v]
export const toLocal=(x,z)=>[C*(x-origin[0])+S*(z-origin[1]),C*(z-origin[1])-S*(x-origin[0])]

// ---- the fuel station ----
// Roof corners, column feet and walls seen from several camera positions, against the mall (h 0 at
// its front). The map outline 885025216 agrees in v to 1.5 m and lies 4 to 8 m further north in u.
// The film is preferred. The station stood 5 to 8 m too far north before.
export const HIFA={
 roof:[-41.2,-18.8,34.65,45.9],stem:[-31.45,-21.4,24,34.7],
 wash:[-46.5,-39.9,24.6,34.5],service:[-51.1,-42.5,34.5,44.4],
 west:-54.35,wall:11.8,wallEnd:-13,step:33.8
}
// Drifting car of the meet: middle and radii of its ellipse, on the level south car park. The
// place used before is lawn behind a wall in the film.
export const DRIFT={u:-76,v:43.6,a:7.6,b:3}
export const MEET={u:-73.2,v:23.6,step:3.04}

// ---- terrain ----
// Nodes of the mapped height field (20 m) around the site, so that a level can be set exactly.
const I=172,J=156,NODES=[
 [2.37,2.5,2.63,2.77,2.89,3.01,3.1,3.17,3.23,3.28,3.34,3.39,3.44,3.5,3.58,3.66],
 [2.23,2.39,2.55,2.7,2.85,2.97,3.07,3.15,3.22,3.3,3.38,3.46,3.52,3.59,3.65,3.73],
 [2.05,2.24,2.44,2.62,2.78,2.91,3.01,3.09,3.17,3.28,3.39,3.5,3.59,3.67,3.73,3.8],
 [1.85,2.08,2.31,2.51,2.69,2.82,2.92,3.01,3.11,3.23,3.38,3.53,3.65,3.74,3.82,3.87],
 [1.63,1.88,2.14,2.38,2.56,2.7,2.8,2.88,3,3.15,3.34,3.53,3.69,3.81,3.9,3.95],
 [1.41,1.68,1.96,2.22,2.41,2.55,2.64,2.73,2.85,3.04,3.27,3.51,3.72,3.87,3.97,4.03],
 [1.19,1.48,1.78,2.04,2.25,2.38,2.47,2.56,2.7,2.91,3.19,3.47,3.73,3.92,4.05,4.1],
 [1.02,1.3,1.6,1.87,2.07,2.21,2.29,2.38,2.53,2.77,3.08,3.41,3.72,3.95,4.1,4.17],
 [0.9,1.17,1.45,1.71,1.92,2.06,2.15,2.24,2.4,2.65,2.98,3.34,3.69,3.96,4.14,4.23],
 [0.83,1.06,1.32,1.57,1.78,1.93,2.03,2.13,2.29,2.54,2.88,3.27,3.65,3.96,4.17,4.28],
 [0.85,1.03,1.26,1.49,1.7,1.88,2.02,2.13,2.29,2.52,2.84,3.22,3.61,3.94,4.18,4.32],
 [0.91,1.05,1.23,1.43,1.65,1.87,2.05,2.188,2.307,2.497,2.823,3.21,3.59,3.93,4.19,4.36],
 [1.02,1.11,1.23,1.4,1.63,1.877,2.078,2.212,2.304,2.435,2.78,3.214,3.59,3.93,4.2,4.39],
 [1.19,1.22,1.28,1.42,1.65,1.92,2.121,2.259,2.364,2.515,2.876,3.281,3.64,3.96,4.23,4.44],
 [1.37,1.34,1.34,1.43,1.66,1.982,2.21,2.347,2.484,2.711,3.022,3.389,3.7,4,4.27,4.48],
 [1.55,1.48,1.42,1.46,1.67,2.049,2.371,2.54,2.701,2.905,3.168,3.483,3.79,4.07,4.32,4.53],
 [1.73,1.61,1.49,1.47,1.64,2.03,2.461,2.688,2.83,3.003,3.226,3.523,3.847,4.12,4.37,4.56],
 [1.88,1.74,1.56,1.48,1.61,1.99,2.489,2.794,2.937,3.084,3.269,3.543,3.877,4.18,4.41,4.6],
 [2.02,1.85,1.62,1.49,1.56,1.91,2.446,2.831,2.985,3.12,3.276,3.531,3.868,4.209,4.45,4.62]
]
export const nodes={I,J,rows:NODES}
export function mapped(x,z){
 const a=x/20+210-I,b=z/20+210-J,i=max(0,min(NODES[0].length-2,floor(a))),j=max(0,min(NODES.length-2,floor(b))),p=a-i,q=b-j
 return (NODES[j][i]*(1-p)+NODES[j][i+1]*p)*(1-q)+(NODES[j+1][i]*(1-p)+NODES[j+1][i+1]*p)*q
}
export const datum=mapped(...origin)
export const FRONT=-.6
const ease=t=>{t=max(0,min(1,t));return t*t*(3-2*t)},line=(l,x)=>{for(let i=1;i<l.length;i++)if(x<=l[i][0]||i===l.length-1){const [a,b]=l[i-1],[c,d]=l[i];return b+(d-b)*max(0,min(1,(x-a)/(c-a)))}}
// Foot of the rail between the south car park and the pavement: the ground steps here.
export const rail=[[-112,49.6],[-92.5,49.9],[-82,50.75],[-64.5,53.2],[-57.5,54.1],[-54.35,54.4]]
export const railAt=u=>line(rail,u)
const plateau=[[11.8,.25],[18,.42],[24,.68],[30,.75],[44,.82]]
const lot=v=>FRONT-.35*ease((v-14)/17)
const within=(u,v)=>u>-112&&u<80&&v>-89&&v<56
// Which side of the walls a point is on: 'low' for the lane and the south car park, 'high' for the
// plateau of the station and the street, '' where there is no wall beside it.
export const onPlateau=(u,v)=>u>HIFA.west&&u<HIFA.wallEnd&&v>HIFA.wall
export function siteCut(x,z){
 if(x<-722||x>-519||z<-1016||z>-785)return 0
 const [u,v]=toLocal(x,z)
 if(!within(u,v))return 0
 const raw=mapped(x,z)-datum
 if(onPlateau(u,v)){
  const up=(line(plateau,v)-raw)*(1-ease((v-43)/8)),down=forecourt(v)*(FRONT-raw),k=ease((u-HIFA.wallEnd+10.5)/10.5)
  return up*(1-k)+down*k
 }
 if(u<=HIFA.west){
  if(v>=railAt(u))return 0
  return (lot(v)-raw)*ease((u+112)/8)*ease((v+89)/9)
 }
 // The lane along the front and the open forecourt, which falls evenly from the street.
 const w=forecourt(v)
 return (FRONT-raw)*w*ease((80-u)/17)*ease((v+89)/9)
}
const forecourt=v=>max(0,min(1,(44-v)/32.2))
// The mesh of the ground is a loose set of triangles up to 2.7 m long. One that hangs over a wall
// would show as a ramp in front of it, so it lies down on the low side altogether. The strip that
// opens behind the wall is covered by the lawn, the yard and the coping built there.
const side=(u,v)=>{
 if(u<=HIFA.west)return v>=railAt(u)?1:v>8?-1:0
 return u<HIFA.wallEnd?(v>HIFA.wall?1:-1):0
}
export function layStep(p,i){
 const near=(k)=>{const [u,v]=toLocal(p.getX(i+k),p.getZ(i+k));return u>-104&&u<-8&&v>4&&v<62?side(u,v):0}
 const s=[near(0),near(1),near(2)];if(!s.includes(1)||!s.includes(-1))return
 let y=1e9;for(let k=0;k<3;k++)y=min(y,p.getY(i+k))
 for(let k=0;k<3;k++)p.setY(i+k,y-.02)
}
// Triangles are cut finer here before the ground is graded.
export const onSite=(x,z)=>{const [u,v]=toLocal(x,z);return u>-118&&u<86&&v>-94&&v<66}
