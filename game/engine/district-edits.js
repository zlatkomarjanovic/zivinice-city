// Patches only for the production city of 26 December. Future cooks use the
// corrected divider cut on the classic geometry and no longer need this list.
import {trees as planeRows} from '../alije-2-data.js'
import {point} from '../alije-data.js'
import {lampMoves} from '../bingo-lamps.js'
import {civicCuts} from '../civic-fork.js'
import {schoolCuts} from '../school-cuts.js'
import {boulevardCuts} from './boulevard-edits.js'
import {angle,origin,datum,FRONT} from '../bingo-levels.js'
const c=Math.cos(angle),s=Math.sin(angle),[x,z]=origin
// Only the concrete infill between the JYSK and centre wings: 20 mm
// thickness avoids the edge of the ceiling and the transverse beams.
export const divider=[1014,c/.01,0,s/.01,-(x*c+z*s+8.93)/.01,0,1/2.6,0,-(datum+FRONT+1.45)/2.6,-s/38.4,0,c/38.4,(x*s-z*c+38.3)/38.4]
// Only the parking exit behind Prva. Remove the old diagonal asphalt
// and grass wedges, including their vertical sides, in the original tile.
const lotTrim=[694,703,526].map(m=>[m,1/28,0,0,346/28,0,1/1.4,0,-5.2/1.4,0,0,1/24,775/24])
const oldSeat=[488,585,1507].map(m=>[m,1/2,0,0,348.58/2,0,1/.96,0,-5.4/.96,0,0,1/2,786.06/2])
// Rigid translations of the matching cooked meshes. Use the local street
// axes to select every face of each object, including the projecting canopy.
function slide(ids,m,off,w,d,h,y,at,to){
 const a=point(m,off),b=point(at,to),{dx,dz}=a
 return ids.map(id=>[id,dx/w,0,dz/w,-(dx*a.x+dz*a.z)/w,0,1/h,0,-y/h,
  -dz/d,0,dx/d,(dz*a.x-dx*a.z)/d,b.x-a.x,b.z-a.z])
}
// The first two school fence bays straddled Meše Selimovića. Stop
// at the face of the third pier. Old rails also projected past each end.
function fenceEnd(id,start,end,off=-11.2){
 return slide([id],(start+end)/2,off,(end-start)/2,.34,2,9.4,(start+end)/2,off)[0].slice(0,13)
}
const schoolFence=[
 fenceEnd(1056,408,414.6),fenceEnd(1057,408,415.1),
 fenceEnd(1057,465.96,469.1),fenceEnd(1057,473.96,477.1),
 fenceEnd(1059,448.96,452.1,11.6)
]
const corners=[
 ...slide([1038,1042,1043],117,-9.2,1.7,1.45,1.6,8.7,120.6,-6.16),
 ...slide([1518,1519,1520],922,-8.35,.68,.27,1,9.9,920.3,-8.85),
 ...slide([427],1038.5,7,3.65,.1,1,10.2,1038.5,8.1)
]
const openRims=planeRows.filter(t=>t.kind==='plane'&&t.ring).map(t=>{
 const p=point(t.metres,t.offset)
 return [1078,p.x,9,p.z,1.65]
})
// The old five-storey generic block at Oslobođenja 1. Local axes of way 238953629.
const px=-113.685,pz=-192.205,pc=Math.cos(.248),ps=Math.sin(.248)
const oldOffice=[421,441,358,356,272,365,364,183,433].map(m=>[m,
 pc/13.92,0,ps/13.92,-(px*pc+pz*ps)/13.92,0,1/9,0,-14.5/9,
 -ps/8.86,0,pc/8.86,(px*ps-pz*pc)/8.86])
export const districtEdits={cook:'8fcbeeeff867bd9e',...boulevardCuts,balls:[...boulevardCuts.balls,...openRims],move:[...boulevardCuts.move,...corners],mats:[...boulevardCuts.mats,1369],rows:[...boulevardCuts.rows,...lampMoves.map(([x,y,z])=>[154,x,y,z])],tris:[divider,[167,1/10,0,0,8.54,0,1/3,0,-12.4/3,0,0,1/8,189/8],...oldOffice,...schoolFence,...boulevardCuts.tris,...schoolCuts,...civicCuts,...lotTrim,...oldSeat]}
