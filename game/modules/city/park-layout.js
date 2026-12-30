// Projection and uncertainties in park-layout.md. World units are metres.
import {patchGrid} from './engine/patch-grid.js'
import {inTurns} from './engine/in-turns.js'
import {garden,median} from './civic-fork.js'
import {civicBake} from './civic-bake.js'
import {conifers,rowGround} from './civic-row.js'
import {yardRing} from './park-fittings.js'
import {civicPaths,landscapedBanks} from './park-terraces.js'
import {civicLanes,clipApron} from './park-lanes.js'
import {districtGroundSteps} from './district-ground.js'
import {parkFields,civicSlabs,adenIsland,lobby,hallPoint,stageEdge,stageSeats,stageRim,stageU,stageV,sawPoint,sawU,sawV} from './culture.js'
const {football,tennis,gym,basket}=parkFields
const prepared=new WeakSet()
const crossingSign=[-159.28,-802.61]
const parkingSign=[-56.4,-678.2]
const patches=[]
function area(points,y,tint,stone=false){
 const xs=points.map(p=>p[0]),zs=points.map(p=>p[1])
 patches.push({points,y,tint,stone,x0:Math.min(...xs),x1:Math.max(...xs),z0:Math.min(...zs),z1:Math.max(...zs)})
 return patches.at(-1)
}
function link(width,y,colour,...path){
 for(let i=1;i<path.length;i++){
  const [x,z]=path[i-1],[u,v]=path[i],d=Math.hypot(u-x,v-z)
  const a=(u-x)/d,b=(v-z)/d,r=width/2
  const p=(k,l)=>[x+a*k-b*l,z+b*k+a*l]
  // The ends run under the next surface. A bend is closed with a round piece,
  // two square ends left notches in the lawn on its outer side.
  const s=i>1?0:-.24,e=d+(i<path.length-1?0:.24)
  area([p(s,r),p(s,-r),p(e,-r),p(e,r)],y+.001*i,colour,true)
  if(i<path.length-1)area(Array.from({length:18},(_,k)=>{const t=k*Math.PI/9;return [u+r*Math.cos(t),v+r*Math.sin(t)]}),y+.001*i+.0005,colour,true)
 }
}
// Hall parking between the wall and M-18, looking along way 1080.
// The separate gravel pull-off is outside the marked double row.
const angle=.55,cos=Math.cos(angle),sin=Math.sin(angle)
const space=(u,v)=>[-121+cos*u-sin*v,-775+sin*u+cos*v]
const cars=[],rows=[[-11.65,11,-4.62],[-15.1,13,5.41]]
// The southern row runs between two service lanes. Its ends differ in
// latitude by 1.49 m. Centering it on a horizontal line clips both lanes.
const bay=(u,v)=>space(u,v>2.5?v+.045*u:v)
// II ulica frontage, same frame as culture.js. Keep a 6 m aisle clear
// between the short-stay spaces and leave both ends of the aisle open.
const entranceAngle=.585
const court=(u,v)=>[-167.55+Math.cos(entranceAngle)*u-Math.sin(entranceAngle)*v,-683.49+Math.sin(entranceAngle)*u+Math.cos(entranceAngle)*v]
// The two frontages step back about six metres. Maintain a connected
// sidewalk from II ulica, a two metre clear lane beside each canopy and a
// crossing to the side of the gater. Keep the planted triangular median.
// Footways remain stone even at a dropped kerb.
const pad=(points,level,tint)=>area(points.map(([u,v])=>court(u,v)),level,tint,true)
const drive=(points,level,tint)=>area(points.map(([u,v])=>court(u,v)),level,tint)
for(const [x,z,w,d] of civicSlabs){
 const l=x-w*.5,r=x+w*.5,a=z-d*.5,b=z+d*.5
 pad([[l,a],[r,a],[r,b],[l,b]],.183,0xbebdb8)
}
civicPaths(court,pad,link)
const banks=landscapedBanks(court)
pad([[20.32,-13.75],[23.37,-11.94],[26.14,-3.9],[26.65,.63],[28.66,12],[21.13,12]],.169,0xb3b0a7)
pad([[14.01,-27.15],[16.86,-27.39],[19.98,-23.08],[19.91,-21.01],[23.44,-11.89],[19.74,-13.18],[14.17,-17.94]],.171,0xbdb6a7)
pad([[9.8,-26.9],[13.96,-27.05],[16.86,-27.4],[5.92,-39.11],[-5.34,-44.58]],.165,0xb6b1a9)
drive([[17.17,-53.72],[6.9,-54.29],[-10,-55.59],[-46.97,-54.87],[-47.65,-48.14],[-2.74,-47.55],[17.18,-51.76]],.119,0x6f6f6f)
// Surveyed access road 256 runs almost parallel to the porch. Intersect
// its centreline with the door normal, then work outwards from that point.
const [cx,cz]=lobby(0,0),[ax,az]=lobby(0,1)
const gradient=(19.09-17.66)/(81.92-49.47)
const crossing=(17.66+gradient*(cz+81.92)-cx)/(ax-cx-gradient*(az-cz))
const crossPoint=(across,along)=>lobby(-along,crossing+across)
// A single landing wraps around the step in the facade. Both edges
// run into the road cut so even the bend has no exposed ground.
// Run the return directly under the vestibule, with the inner
// edge hiding 20 cm inside the cut-in wall instead of crossing the doors.
const hallWalk=pad([[4.54,-90.53],[9.36,-90.13],[13.83,-88.91],
 [16.56,-85.77],[17.98,-82],[19.12,-49.54],[13.12,-50.34],[11.16,-50.83],[7.5,-50.37],
 [3.11,-50.37],[2.54,-50.49],[2.1,-50.87],[1.89,-51.42],
 [1.87,-52.85],[1.73,-53.43],[1.34,-53.83],[.68,-54.02],[-46.9,-54.02],
 // Carry the same slab into the long wall and turn under the entrance annex.
 hallPoint(-27.95,12.1),hallPoint(25.45,12.1),lobby(-5.796,-.65),
 lobby(5.93,-.65),lobby(5.93,-7.81)],.184,0xbebdb8)
const eastWalk=pad([[18.05,-82.55],[23.98,-82.55],[25.82,-52.28],
 [25.45,-47.18],[19.37,-47.16]],.167,0xbbbcb5)
// Drone 07:17 and 07:21. The marked row faces the short shopfront,
// not the park. Construct the entire corner from the same two OSM edges.
const frontage=Math.atan2(4.78,39.5)
const tower=(x,z)=>[31.8+x*Math.cos(frontage)-z*Math.sin(frontage),-87.64+x*Math.sin(frontage)+z*Math.cos(frontage)]
const eastAngle=Math.atan2(17.10,-2.12)
const eastBay=(x,z)=>court(33.92+x*Math.cos(eastAngle)-(4.19+z)*Math.sin(eastAngle),-104.74+x*Math.sin(eastAngle)+(4.19+z)*Math.cos(eastAngle))
const bayWidth=2.46
for(const i of [0,1,3,6])cars.push([...eastBay((i+.5)*bayWidth,0),entranceAngle+eastAngle+(i===3?Math.PI:0)])
// Drone 414.6 to 441.3 s. A row of fourteen bays along the M-18 side of the
// tower, a two-way aisle outside it and a rounded island at the far end.
// s runs along the wall from the corner at the hall, d away from the wall.
const northRow={start:1.02,count:14,wall:2.32,head:2.44,mouth:7.36,lane:11.92}
const north=(s,d)=>[33.92+s*Math.cos(frontage)+d*Math.sin(frontage),-104.74+s*Math.sin(frontage)-d*Math.cos(frontage)]
const northEnd=northRow.start+northRow.count*bayWidth
drive([[13.55,-108.56],[17.4,-112.6],[22.5,-115.4],north(-3,northRow.lane),north(northEnd+4.7,northRow.lane),
 north(northEnd+4.7,northRow.wall),north(-.5,northRow.wall),[33.5,-105.55]],.148,0x7d7c78)
pad([north(-.55,-.2),north(39.7,-.2),north(39.7,northRow.wall+.02),north(-.55,northRow.wall+.02)],.179,0xb9b6ae)
// Drone 441.3 s: asphalt runs round the far end of the tower to the service
// road, with a paved strip along the wall. The hall has a 2 m footway with a
// kerb between its long wall and the drive.
drive([north(northEnd+4.6,northRow.lane),[81.2,-111.3],[79.7,-97],[78.3,-81.6],[72.6,-81.6],[74.4,-100],north(northEnd+4.6,northRow.wall)],.146,0x787772)
pad([[73,-102.4],[75.1,-102.15],[74.85,-100.1],[72.75,-82.2],[70.9,-82.4]],.177,0xb9b6ae)
pad([[-48.6,-90.62],[4.9,-90.62],[4.9,-89.9],[-48.6,-87.7]],.166,0xb4b1a9)
const northIsland=[[0,0],[2.3,0],[3.3,.5],[3.95,1.35],[4.2,2.45],[3.95,3.6],[3.3,4.4],[2.3,4.9],[0,4.9]].map(([s,d])=>north(northEnd+.18+s,northRow.head+d))
for(const i of [1,2,5,8,9,12])cars.push([...court(...north(northRow.start+(i+.5)*bayWidth,(northRow.head+northRow.mouth)/2)),entranceAngle+frontage+(i%3===2?Math.PI:0)])
drive([[7.1,-106.66],[13.6,-108.53],[34.55,-105.32],tower(0,0),tower(-1.84,1.77),
 [23.31,-85.89],[19.58,-83.06],[16.26,-82.13],[12.34,-89.7],[7.16,-91.23]],.146,0x626363)
pad([[-1.91,-17.35],[.23,-17.27],[.26,-.23],[40,-.23],[39.98,1.88],[.11,1.88],[-1.91,1.35]].map(p=>tower(...p)),.178,0xc4b2a0)
// The small turning bay is at the far end of the lawn. Connect the
// pedestrian end of the service street to both occupied shopfronts.
drive([tower(22,1.86),tower(40,1.86),[79,-82.34],[78.33,-75.02],[67.74,-74.23],tower(22,6.42)],.146,0x737474)
pad([[18.02,-81.63],[23.48,-85.99],tower(-1.74,1.31),tower(.32,1.72),
 [24.37,-83.83],[20.32,-79.83]],.173,0xbab9b3)
drive([[68.28,-40.71],[71.79,-38.86],[75.11,-10.43],[78.34,-10.34],[73.83,-3.6],[62.26,-10.47],[60.12,-16.34]],.143,0x777574)
pad([[69.68,-36.58],[72.43,-36.61],[75.12,-10.56],[78.56,-10.82],[78.07,-8.12],[72.57,-8.08]],.177,0xbdbbb3)
pad([[23.97,-71.96],[36.88,-71.97],[36.17,-69.17],[24.08,-69.14]],.158,0xaea79b)
pad([[21.1,-47.59],[25.02,-47.88],[25.33,-32.41],[26.89,-27.7],[22.94,-29.39]],.167,0xb8b8b3)
// Street paving widens at the back of the stage and meets the
// threshold squarely. The aisle follows the line of the two lamps.
const backWalk=pad([[23.36,stageV-1.49],[stageU-5.88,stageV-1.49],
 [stageU-5.88,stageV+1.49],[23.36,stageV+1.49]],.172,0xbcbab6)
pad([[21.08,-47.69],[25.54,-47.71],[27.95,-34.4],[29.41,-24.69],
 [24.51,-23.13],[21.53,-25.7]],.166,0xc0bfba)
pad([[23.19,-22.66],[26.77,-13.04],[29.51,-3.15],[32.43,-5.03],[30.32,-11.8],[26.07,-22.66]],.159,0xbabbb9)
pad([[22.67,-36.37],[23.6,-35],[24.8,-27.8],[36.24,-23.18],[35.73,-21.4],[23.19,-25.59]],.16,0xb9bab6)
// Finished footways around the Gater. The podium is rotated 0.24 radians
// in this frame. An apron follows it 1.6 m outside
// the lowest step, with a clear walk to the flank
// of the amphitheatre. The Drone survey predates the finished surfacing.
const apronPoint=([a,b])=>sawPoint(a,b)
pad([[-5.35,-4.5],[-4.75,-5.1],[4.75,-5.1],[5.35,-4.5],[5.35,4.5],[4.75,5.1],[-4.75,5.1],[-5.35,4.5]].map(apronPoint),.154,0xc3c3bc)
const sawWalk=pad([[sawU-1.43,stageEdge(sawU-1.43)],[sawU+1.43,stageEdge(sawU+1.43)],
 [sawU+1.43,sawV-2.35],[sawU-1.43,sawV-2.35]],.171,0xc4c5c2)
// Hardstanding under the maintenance cabin, with a narrow grass border.
drive(yardRing,.096,0x75766c)
// Rounded planted islands on either side of the Gater walk. Fill the
// former excavations with turf below the interlocking pavers.
const lawn=pad([[22.18,-47.16],[29,-46.74],[42,-41.4],[55,-41.1],[63,-34.5],
 [62.95,-25.65],[56.4,-17.5],[28.7,.04],[21.7,-21.4]],.085,0x72845b)
// Reaches under the edge of both access roads, so that no strip of the bare
// terrain is left between them and the lawn.
drive([[-2.69,-45.64],[19.09,-49.47],[21.53,-21.33],[.1,-42.29]],.127,0x797a78)
const rim=pad(median,.171,0xbebdb8)
const fork=pad(garden,.178,0x789151)
// The pad reaches from behind the bench to the walk in front of it.
for(const [u,v,turn] of stageSeats){
 const c=Math.cos(turn),s=Math.sin(turn),at=(x,z)=>[u+c*x-s*z,v+s*x+c*z]
 pad([at(-1.11,1.24),at(-1.11,-.47),at(1.64,-.47),at(1.64,1.24)],.163,0xbabbb5)
}
// Finished grass from the apartment frontage around the rear of the
// stands. Its inner boundary follows the arc, not a rectangular lot.
// The west border lies under the walk, so the edging follows one clean line.
const eastGreen=pad([[23.9,-69.72],[23.4,-84.6],tower(-1.98,1.27),tower(.16,1.68),
 tower(22.16,1.69),tower(22.1,6.28),[67.74,-74.43],[78.45,-75.12],[76.71,-59.85],
 [73.86,-47.61],[72.04,-41.67],[62.95,-25.66],[54.56,-41.14],
 ...stageRim,[47,-66],[41.2,-63.54],[37,-61.9],[31.12,-58.3],[24.16,-58.3]],.081,0x728953)
const rearGreen=pad([[24.1,-58.31],[31.12,-58.31],[31.12,-52.7],
 [37,-49.1],[41.2,-47.46],[47,-45],[54.55,-41.14],[34.21,-38.86],[24.1,-44.61]],.083,0x738859)
// Corners between walks are rounded, as finished paving is laid. u, v of the
// corner, the two directions into the lawn, the radius.
const fillet=(u,v,p,q,r,y=.1575,tint=0xbab9b3)=>{
 const l=Math.hypot(...p),m=Math.hypot(...q),a=p.map(t=>t/l),b=q.map(t=>t/m),n=7
 const at=(s,t)=>[u+a[0]*s+b[0]*t,v+a[1]*s+b[1]*t],arc=[]
 for(let i=0;i<=n;i++){const k=i/n*Math.PI/2;arc.push(at(r*(1-Math.sin(k)),r*(1-Math.cos(k))))}
 pad([at(-.35,-.35),at(r,-.35),...arc,at(-.35,r)],y,tint)
}
fillet(23.93,-83.71,[7.54,-2.07],[.06,1],2.1,.1665)
pad([[22.3,-83.9],[23.9,-84.5],[24.4,-83.6],[24.02,-82.1],[22.5,-82.1]],.1662,0xbab9b3)
fillet(24.62,-71.96,[1,0],[-.06,-1],1.3)
fillet(24.79,-69.15,[1,0],[.06,1],1.3)
for(const [u,d] of [[25.53,-1],[25.72,1]])fillet(u,stageV+d*1.49,[1,0],[d*.06,d],1.1,.1665)
// The return pavement runs from the planted median to the street
// behind the seating bank. Keep the centre of the park open.
pad([[55.24,-18.44],[61.91,-26.95],[71.1,-42.07],[73.23,-47.98],
 [76.12,-60.24],[77.94,-75.44],[75.02,-75.36],[73.25,-60.77],[70.2,-48.87],
 [68.12,-43.24],[59.36,-28.42],[53.14,-20.18]],.165,0xb9bab4)
// Drone 07:19 shows a narrow planted divider bending between the
// hall drive and the parking apron. Break it at the pedestrian cut.
const divider=[
 [[-21.2,-94.242],[-20.95,-94.365],[5.18,-93.984],[6.98,-93.914],[7.3,-93.786],
  [7.28,-93.48],[7.03,-93.426],[5.1,-93.767],[-20.89,-94.054]],
 [[10.37,-93.22],[10.25,-93.6],[10.52,-94.1],[11.02,-94.12],[13.56,-93.42],
  [15.93,-92.08],[17.74,-90.43],[18.74,-88.81],[19.11,-87.61],[19.59,-85.76],
  [19.45,-85.52],[19.24,-85.56],[18.28,-86.89],[16.48,-89.99],[13.55,-92.03]]
]
// The planting stands above surrounding asphalt and below the kerb cap.
const plantedCuts=[adenIsland,northIsland,...divider].map(ring=>pad(ring,.192,0x788f53))
plantedCuts.push(...rowGround(pad))
plantedCuts.push(fork)
const greens=[lawn,eastGreen,rearGreen,...plantedCuts]
for(const p of greens)p.turf=true
// Library parking (OSM 238961499). The mapped drive leaves no depth
// for perpendicular cars in the central pinch beside the flower pots.
// Return the bays around the two corners so that the door stays clear.
drive([[-52.31,-44.43],[-42.57,-44.43],[-42.57,-35.64],[-52.31,-35.64]],.157,0x686965)
drive([[-52.31,-35.64],[-49.57,-35.64],[-49.57,-20.2],[-52.31,-20.2]],.157,0x747571)
drive([[-53.4,-20.2],[-40.4,-20.2],[-40.4,-13.6],[-42,-.83],[-42.3,1.98],[-53.4,1.98]],.157,0x686965)
pad([[-44.39,-20.22],[-40.41,-20.22],[-40.41,-13.55],[-42.15,1.98],[-44.39,1.98]],.176,0xbdbab4)
pad([[-50.57,-20.24],[-43.67,-20.24],[-43.67,-19.25],[-50.57,-19.25]],.176,0xbcb9b4)
// The yard corner behind the glazed end of the cinema porch.
drive([[-42.7,-44.6],[-32.2,-44.6],[-32.2,-39.9],[-42.7,-39.9]],.155,0x777874)
drive([[-42.44,-44.36],[-5.05,-44.36],[-5.05,-43.99],[-42.44,-43.99]],.116,0x777874)
drive([[-42.53,-45.36],[-4.85,-45.36],[-4.85,-44.36],[-42.53,-44.36]],.12,0x777874)
const libraryBays=[[-46.993,-19.13,6],[-46.12,-42.14,2]]
for(const [u,v,n] of libraryBays)for(let i=0;i<n;i++){
 if(n===6&&(i===2||i===4))continue
 cars.push([...court(u,v+2.61*(i+.5)),entranceAngle+(i%2?1:-1)*Math.PI/2])
}
// b17 shows cars facing II ulica, with the aisle on the shop side.
const forecourtRows=[[-20.1,7,10.66],[10.75,4,16.91]]
for(const [start,n,v] of forecourtRows){
 const end=start+2.6*n
 area([[start,v-2.44],[end,v-2.44],[end,v+2.45],[start,v+2.45]].map(([x,z])=>court(x,z)),.161,0x686969)
 for(let i=0;i<n;i++)if((n===7?[0,1,2,4,5,6]:[0,1,3]).includes(i))
  cars.push([...court(start+2.6*i+1.3+.055*Math.sin(8*i+n),v+.075*Math.cos(i+n)),entranceAngle+(n===4||i%2?Math.PI:0)])
}
const pavement=(points,y=.167,c=0x595a5a)=>area(points.map(([u,v])=>space(u,v)),y,c)
pavement([[-20,-5.42],[-15,-7.18],[20.8,-7.18],[22.1,9.15],[-17.26,7.38],[-17.26,2.56],[-22,-3.7]])
pavement([[18.51,-7.2],[26.7,-7.2],[31.2,-.9],[31.1,10.1],[24.3,13.7],[19.2,8.18]],.166,0x6e6d6a)
pavement([[-42,-2.36],[-29,-4.27],[-13.1,-12.94],[-23.57,-21.21],[-38.9,-23.46],[-44.3,-15.49]],.107,0xb5ac98)
pavement([[-44.21,6.71],[-41.2,9.09],[-30.55,10.31],[-22.05,9.16],[-26.58,6.91]],.16,0x989590)
for(const [start,n,v] of rows)for(let i=0;i<n;i++){
 if((v<0?[0,3,7,8,10]:[1,6,9,12]).includes(i))
  cars.push([...bay(start+2.55*i+1.275,v),angle+(v>0?Math.atan(.045):0)+((i%2)?Math.PI:0)])
}
// Pavement continues around the head of the row to the sports hall.
link(2.18,.114,0x848580,space(20.2,9.26),space(20.2,13.88))
link(2.14,.175,0xadaaa1,space(20.2,3.6),space(20.2,9.52))
link(2.14,.174,0xbab5ae,space(20.2,13.63),space(20.2,16.5),space(25.1,20.35),space(26.2,24.8))
// Gravel fan in front of the curved apartments. Keep the access road open.
area([[-68,-673],[-56,-681],[-51,-674],[-50,-664],[-48,-656],
 [-50,-649],[-57,-645],[-65,-644],[-72,-648],[-69,-666]],.142,0xc3b7a5)
const pale=0xc4bca9
link(3.1,.12,0xb7a789,[-51,-652],[-44,-644],[-42,-638],[-37,-619],[-33.43,-626.38])
link(2.1,.128,pale,[-37,-619],[-35,-611],[-27.3,-601.74],[-25,-595])
link(2.1,.135,pale,[-35,-611],[-38.5,-604],[-29,-579],[-25.03,-565.21])
link(1.7,.145,pale,[-38.5,-604],tennis.at(9.66,-9))
link(1.6,.139,pale,[-37,-619],football.at(8,8.8))
link(2,.131,pale,[-27.3,-601.74],[-33,-606],[-33.43,-626.38])
link(1.8,.172,pale,[-27.3,-601.74],[-8.9,-605.15])
link(1.75,.13,pale,[-29,-579],[-15.86,-570.96])
link(1.7,.173,pale,[-25.03,-565.21],[-27,-560.78])
// Carry the asphalt across the parking aisle to II ulica without
// interrupting the strip along the front edge of the short-stay bays.
drive([[-20.1,13.05],[20.96,13.05],[21,21.96],[-20.1,19.97]],.151,0x777876)
drive([[9.94,10.72],[26.11,10.72],[30.97,10.14],[32.07,15.4],[24.4,15.4],[21.18,14.51],[9.94,14.51]],.16,0x757674)
pad([[9.89,19.36],[24.56,19.36],[25.05,22.45],[9.89,21.44]],.17,0xbebdb8)
pad([[20.98,8.17],[28.82,8.17],[29.52,10.72],[20.95,10.72]],.17,0xbebdb8)
pad([[24.47,15.39],[29.73,15.39],[31.22,22.87],[24.47,22.67]],.167,0xbebdb8)
// Service access between the hall and the cinema. Join both ends of the
// turning apron to the street, leaving the triangular planted island intact.
drive([[-52.16,-54.48],[-46.84,-54.48],[-46.81,-47.87],[-52.16,-45.99]],.15,0x858581)
drive([[12.93,-54.94],[18.35,-54.08],[17.78,-50.82],[8.97,-49.13],[8.73,-53.92]],.152,0x949590)
drive([[-52.64,-44.84],[-40.31,-44.84],[-40.31,-40.26],[-52.64,-40.26]],.153,0x727471)
// The apron used to leave a walled pocket of old asphalt in the paving in
// front of the hall, and a bare spot where it runs into the access road.
pad([[7.5,-55.6],[13.4,-55.6],[13.4,-52.3],[7.5,-52.3]],.163,0xb6b1a9)
drive([[6.2,-50.4],[9.6,-50.4],[9.6,-48.7],[6.2,-48.7]],.118,0x777876)
function inside(p,x,z){
 if(x<p.x0||x>p.x1||z<p.z0||z>p.z1)return false
 let yes=false
 const pts=p.points
 for(let i=0,j=pts.length-1;i<pts.length;j=i++){
  const [a,b]=pts[i],[c,d]=pts[j]
  if((b>z)!==(d>z)&&x<a+(z-b)*(c-a)/(d-b))yes=!yes
 }
 return yes
}
let lanes,lanesAt
const indexPaving=()=>patchGrid(patches.filter(p=>!p.lane&&!p.turf))
let pavingAt=indexPaving()
const plantedAt=patchGrid(plantedCuts),greenAt=patchGrid(greens)
const inLane=(x,z)=>lanesAt?.(x,z).some(l=>inside(l,x,z))
const bounds=['x0','x1','z0','z1'].map((k,i)=>(i%2?Math.max:Math.min)(...patches.map(p=>p[k])))
// The paved patch that is on top at a point, or nothing.
function topAt(x,z){
 if(x<bounds[0]||x>bounds[1]||z<bounds[2]||z>bounds[3])return null
 for(const island of plantedAt(x,z))if(inside(island,x,z))return null
 let best=null
 for(const p of pavingAt(x,z))if((!best||p.y>best.y)&&inside(p,x,z))best=p
 return best
}
// The patches were drawn one by one, so neighbours can miss each other by a
// few centimetres and the lawn of the terrain shines through as a green
// thread. Walk every border, measure the gap to whatever lies opposite and
// close anything narrower than 45 cm with the finish of the lower side.
function sealSeams(){
 const solid=(x,z)=>inLane(x,z)||topAt(x,z)||greenAt(x,z).some(p=>inside(p,x,z))
 const strips=[]
 for(const p of patches){
  if(p.lane||p.turf)continue
  const ring=p.points,turn=Math.sign(ring.reduce((s,[a,b],i)=>{const [c,d]=ring[(i+1)%ring.length];return s+a*d-c*b},0))
  ring.forEach((a,i)=>{
   const b=ring[(i+1)%ring.length],l=Math.hypot(b[0]-a[0],b[1]-a[1])
   if(l<.1)return
   const dx=(b[0]-a[0])/l,dz=(b[1]-a[1])/l,nx=turn*dz,nz=-turn*dx
   const n=Math.ceil((l+.6)/.4),at=(j,d)=>{const t=-.3+j*(l+.6)/n;return [a[0]+dx*t+nx*d,a[1]+dz*t+nz*d]}
   let run=[]
   const flush=()=>{
    if(run.some(([,g])=>g>0)&&run.length>1)strips.push([[...run.map(([j])=>at(j,-.03)),...run.slice().reverse().map(([j,g])=>at(j,g+.03))],p])
    run=[]
   }
   for(let j=0;j<=n;j++){
    let gap=null
    for(let d=.012;d<.45;d+=.024)if(solid(...at(j,d))){
     const far=topAt(...at(j,d+.03))
     // Asphalt runs up to the kerb: leave the gap to the lower side.
     gap=d<.02?0:p.stone&&far&&!far.stone?null:d
     break
    }
    if(gap===null)flush()
    else{
     run.push([j,gap])
     // one closed sample ends a strip
     if(gap===0&&run.length>1){const last=run.at(-1);flush();run=[last]}
     else if(gap===0)run=[run.at(-1)]
    }
   }
   flush()
  })
 }
 for(const [points,p] of strips)area(points,p.y-.0015,p.tint,p.stone).seam=true
}
function paving(x,z){
 if(x<bounds[0]||x>bounds[1]||z<bounds[2]||z>bounds[3])return 0
 for(const island of plantedAt(x,z))if(inside(island,x,z))return 0
 let h=0
 for(const p of pavingAt(x,z))if(p.y>h&&inside(p,x,z))h=p.y
 // A crossing can be walked at the surface of the original road. Bare
 // lanes should not be selected as pedestrian destinations.
 return h&&inLane(x,z) ? .135 : h
}
const paved=(x,z)=>paving(x,z)>0
function turf(x,z){
 if(x<bounds[0]||x>bounds[1]||z<bounds[2]||z>bounds[3])return 0
 const p=greenAt(x,z).find(p=>inside(p,x,z))
 return p&&!inLane(x,z)&&!paved(x,z)?banks.height(x,z,p.y):0
}
function height(x,z){
 return paving(x,z)||turf(x,z)
}
// All gates open on the path side. Each entry corresponds to one solid span.
const fences=[]
for(const f of [football,tennis]){
 const gate=f===football?8.8:-9
 const w=f.w-.05,d=f.d-.05
 for(const side of [-1,1]){
  if(f===football){
   fences.push([f,-w,side*d,-1.59,side*d],[f,1.59,side*d,w,side*d])
  }else fences.push([f,-w,side*d,w,side*d])
 }
 fences.push([f,-w,-d,-w,d],[f,w,-d,w,gate-1.08],[f,w,gate+1.08,w,d])
}
export function preparePark(D){
 if(prepared.has(D))return
 prepared.add(D)
 if(!lanes&&D.roads?.length){
  lanes=civicLanes(D,court,area)
  lanesAt=patchGrid(lanes)
  pavingAt=indexPaving()
  sealSeams()
  pavingAt=indexPaving()
 }
 D.trees=D.trees.filter(([x,z])=>!paved(x,z)&&!football.inside(x,z,1)&&!tennis.inside(x,z,1)&&!gym.inside(x,z,.8))
 if(D.blocks.some(([,id])=>id===944701800)){
  for(const [u,v,h] of conifers){
   const [x,z]=court(u,v)
   D.trees.push([x,z,h,'spruce'])
  }
 }
 // One baked light anchor coincides with the west tennis fence.
 if(D.props)D.props=D.props.filter(([x,z])=>!tennis.inside(x,z,.36))
 // Drone 07:12 shows a planted island in the fork between the stage
 // and the cultural centre. Keep the approaches to both foyers open.
 for(const [u,v,h,kind] of [[11.2,-39.43,4.5,'redplum'],[14.61,-38.92,4.1,'redplum'],[16.4,-34.45,7.13,'linden'],
  [17.62,-29.3,4.4,'cypress'],[9.1,-42.3,1.2,'juniper'],
  [27.2,-17.6,8.6,'willow'],[25.35,-18.9,8.2,'birch'],[29.35,-11.5,8.4,'pine'],[28.1,-8.9,4.9,'redplum'],[23.9,1.6,6.4,'birch'],
  // Crown about 18 m across beside the dark roofs, Drone 425 to 431 s.
  [44.6,-2.2,17.5,'oak'],
  [17.89,-89.12,4.04],[23.95,-78.4,4.37],[23.61,-70.61,3.6],[25.44,-64.18,2.54],
  [30.6,-4.9,4.71],[30.33,-22.26,4.21],[30.07,-42.63,3.12],
  [67.47,-70.75,2.87],[66.38,-64.86,2.12],[65.51,-57.04,2.43],
  [61.8,-39.67,2.67],[58.65,-34.95,2.21],[33.69,-17.91,3.08]]){
  const [x,z]=court(u,v)
  if(!paved(x,z)&&!inLane(x,z)&&!D.trees.some(t=>Math.abs(t[0]-x)<3&&Math.abs(t[1]-z)<3&&Math.hypot(t[0]-x,t[1]-z)<2.9))D.trees.push(kind?[x,z,h,kind]:[x,z,h])
 }
 D.circles.push([...parkingSign,.08],[...crossingSign,.08])
 let id=-9082400
 for(const [f,x,z,u,v] of fences){
  const a=x===u?.07:0,b=z===v?.07:0
  D.blocks.push([[f.at(x-a,z-b),f.at(u-a,v-b),f.at(u+a,v+b),f.at(x+a,z+b)],id--])
 }
}
// Scalar indirect occlusion in park coordinates. Do not multiply the sun
// or the nighttime lamps by the visibility term.
function groundOcclusion(T,g,site){
 if(!site)return null
 const {nx,nz,u,v,density,data}=site,bytes=new Uint8Array(nx*nz)
 const packed=atob(data)
 let n=0
 for(let i=0;i<packed.length;i++){
  const b=packed.charCodeAt(i)
  if(b!==255){bytes[n++]=b;continue}
  const len=packed.charCodeAt(++i),value=packed.charCodeAt(++i)
  bytes.fill(value,n,n+len);n+=len
 }
 if(n!==bytes.length)return null
 const ao=new T.DataTexture(bytes,nx,nz,T.RedFormat,T.UnsignedByteType)
 ao.name='Park | Diffuse sky visibility'
 ao.channel=1
 ao.wrapS=ao.wrapT=T.ClampToEdgeWrapping
 ao.generateMipmaps=true
 ao.minFilter=T.LinearMipmapLinearFilter;ao.magFilter=T.LinearFilter
 ao.needsUpdate=true
 const pos=g.getAttribute('position'),coord=new Float32Array(2*pos.count)
 const C=Math.cos(entranceAngle),S=Math.sin(entranceAngle)
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i)+167.55,z=pos.getZ(i)+683.49
  coord[2*i]=(C*x+S*z-u)*density/nx
  coord[2*i+1]=(C*z-S*x-v)*density/nz
 }
 g.setAttribute('uv1',new T.BufferAttribute(coord,2))
 return ao
}
export function parkLayout(city){return inTurns(city,parkLayoutSteps(city))}
export function* parkLayoutSteps(city){
 const {D,T,scene,ground,pbr}=city
 preparePark(D)
 const main=new T.Group(),near=new T.Group()
 main.name='Park · popločanje, travnjak i igrališta'
 near.name='Park · zaštitne mreže'
 scene.add(main,near)
 const [crossX,crossZ]=court(...crossPoint(0,0))
 const stageY=ground(...court(stageU,stageV))+.183
 const c=Math.cos(entranceAngle),s=Math.sin(entranceAngle)
 const pavingUV=(x,z,size)=>[(c*(x+167.55)+s*(z+683.49))/size,(c*(z+683.49)-s*(x+167.55))/size]
 function surface(p,x,z){
  if(p.turf)return ground(x,z)+banks.height(x,z,p.y)
  const y=ground(x,z)+p.y
  if(p===rim){
   const u=c*(x+167.55)+s*(z+683.49),v=c*(z+683.49)-s*(x+167.55)
   const f=Math.max(0,Math.min(1,(u-17.65)/1.18,(1.87-Math.abs(v+29.4))/.77))
   return y-.036*f*f*(3-2*f)
  }
  if(p!==sawWalk&&p!==backWalk&&p!==hallWalk&&p!==eastWalk)return y
  const u=c*(x+167.55)+s*(z+683.49),v=c*(z+683.49)-s*(x+167.55)
  if(p===backWalk)return stageY+(y-stageY)*Math.min(1,Math.max(0,(stageU-5.88-u)/2.8))
  if(p===sawWalk){
   const t=Math.max(0,Math.min(1,(v-stageEdge(u))/2.8))
   return stageY+(y-stageY)*t
  }
  // Flush kerb across the zebra only, with flared ends and a 90 cm return.
  const across=Math.abs((u-cx)*(ax-cx)+(v-cz)*(az-cz)-crossing)
  const along=Math.abs((u-cx)*(az-cz)-(v-cz)*(ax-cx))
  const t=Math.max(0,Math.min(1,(2.66-across)/.9,(1.93-along)/.68))
  return y-(p.y-.135)*t
 }
 function walkHeight(x,z){
  for(const p of [rim,hallWalk,eastWalk,sawWalk,backWalk]){
   if(x<p.x0||x>p.x1||z<p.z0||z>p.z1||!inside(p,x,z))continue
   if(p===rim&&inside(fork,x,z))return turf(x,z)
   if(inLane(x,z))return .135
   if(paving(x,z)<=p.y)return surface(p,x,z)-ground(x,z)
  }
  return height(x,z)
 }
 // The surface and both fence batches are in the same cooked module.
 // Still compute the walking data and pass every bay to districtGroundSteps.
 const baked=city.facts?.rest?.['park-layout']?.length===3&&city.drawn?.('park-layout')
 const tint=new T.Color()
 if(!baked){
 const xyz=[],uv=[],colour=[],kinds=[]
 // Keep the paver bond continuous at the library and stage thresholds.
 const scans=['grass_lawn','asphalt_worn','paver_grey'].map(name=>pbr?.maps(name))
 // A single top surface per point. Cut lower paving to the actual
 // top outline at crossings and corners, including concave lots.
 const layers=patches.map(p=>{
  const tris=T.ShapeUtils.triangulateShape(p.points.map(([x,z])=>new T.Vector2(x,z)),[])
  const pieces=tris.map(indices=>{
   const points=indices.map(i=>p.points[i])
   const xs=points.map(a=>a[0]),zs=points.map(a=>a[1])
   return {points,x0:Math.min(...xs),x1:Math.max(...xs),z0:Math.min(...zs),z1:Math.max(...zs)}
  })
  return {p,tris,pieces}
 }).sort((a,b)=>Number(!!b.p.lane)-Number(!!a.p.lane)||b.p.y-a.p.y)
 const laid=[]
 for(const {p,tris,pieces} of layers){
  yield
  tint.setHex(p.tint)
  const concrete=p.stone&&!p.turf
  // Brighter washed stone at the two entries. Keep the lane in asphalt.
  tint.multiplyScalar(concrete?1.26:1.11)
  function triangle(a,b,c){
   const dist=(i,j)=>Math.hypot(i[0]-j[0],i[1]-j[1])
   const ab=dist(a,b),bc=dist(b,c),ca=dist(c,a),size=Math.max(ab,bc,ca)
   // Local tessellation at grade changes, leaving the rest of the lot coarse.
   const ramp=(p===hallWalk||p===eastWalk)&&Math.hypot(a[0]-crossX,a[1]-crossZ)<3.65+size
   const lip=p===rim&&Math.hypot(a[0]-rim.points[20][0],a[1]-rim.points[20][1])<3.5+size
   if(size>(lip||ramp?.34:(p===sawWalk||p===backWalk)?.68:p.turf?banks.resolution(a[0],a[1],size):4)){
    const mid=([x,z],[u,v])=>[(x+u)/2,(z+v)/2]
    // Bisect only the long axis of narrow road cuts. Splitting all three
    // sides repeatedly was generating thousands of sub-pixel slivers.
    const [l,r,q]=size===ab?[a,b,c]:size===bc?[b,c,a]:[c,a,b]
    const m=mid(l,r)
    triangle(l,m,q);triangle(m,r,q)
    return
   }
   for(const [x,z] of [a,c,b]){
    xyz.push(x,surface(p,x,z),z)
    // Continuous planar coordinates in metres across adjoining triangles.
    // The pavement joints run parallel to the BKC walls.
    const size=scans[p.turf?0:concrete?2:1]?.size||2.85
    uv.push(...pavingUV(x,z,size))
    kinds.push(p.turf?-1:concrete?1:0)
    const broad=Math.sin(x*.473+z*.277)*Math.cos(z*.531-x*.144)
    const fine=Math.sin(1.8*x+z)*Math.cos(z*1.7)
    const tone=.966+(p.turf?.155:concrete?.038:.087)*broad+.041*fine
    colour.push(tint.r*tone,tint.g*tone,tint.b*tone)
   }
  }
  const cutters=laid.filter(q=>q.x0<p.x1&&q.x1>p.x0&&q.z0<p.z1&&q.z1>p.z0)
  laid.push(...(p.lane?[p]:pieces))
  for(const [a,b,c] of tris)clipApron([p.points[a],p.points[b],p.points[c]],cutters,triangle)
  if(p.lane||p.turf)continue
  // Close the exposed edge of each terrain-following apron down to grade.
  for(let i=0;i<p.points.length;i++){
   if((p===sawWalk&&i===0)||(p===backWalk&&i===1))continue
   const a=p.points[i],b=p.points[(i+1)%p.points.length]
   const count=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/1.7)
   for(let j=0;j<count;j++){
    const point=t=>[a[0]+(b[0]-a[0])*t/count,a[1]+(b[1]-a[1])*t/count]
    const [x,z]=point(j+.5)
    const dx=b[0]-a[0],dz=b[1]-a[1],scale=.035/Math.hypot(dx,dz)
    if(inLane(x,z))continue
    if(Math.min(paving(x+dz*scale,z-dx*scale),paving(x-dz*scale,z+dx*scale))>p.y-.03)continue
    const P=point(j),Q=point(j+1)
    for(const [pair,h] of [[P,p.y],[Q,p.y],[Q,-.04],[P,p.y],[Q,-.04],[P,-.04]]){
     xyz.push(pair[0],h===p.y?surface(p,...pair):ground(...pair)+h,pair[1]);uv.push(j*.7,h)
     colour.push(tint.r*.7,tint.g*.7,tint.b*.7);kinds.push(1)
    }
   }
  }
 }
 // The access lanes lie about six centimetres below the finished ground and
 // cut it open along their borders. Dress the cut: a trowelled asphalt
 // fillet beside asphalt, a steep stone face beside paving.
 for(const p of lanes||[]){
  const ring=p.points,turn=Math.sign(ring.reduce((s,[a,b],i)=>{const [c,d]=ring[(i+1)%ring.length];return s+a*d-c*b},0))
  ring.forEach((a,i)=>{
   const b=ring[(i+1)%ring.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(l/.6)
   const nx=turn*(b[1]-a[1])/l,nz=-turn*(b[0]-a[0])/l
   const at=(j,d)=>[a[0]+(b[0]-a[0])*j/n+nx*d,a[1]+(b[1]-a[1])*j/n+nz*d]
   for(let j=0;j<n;j++){
    const out=at(j+.5,.02),q=topAt(...out)
    if(!q||inLane(...out)||surface(q,...out)-ground(...out)<p.y+.012)continue
    const reach=q.stone?.02:.07,corners=[at(j,.003),at(j+1,.003),at(j+1,-reach),at(j,-reach)]
    const ys=[surface(q,...corners[0]),surface(q,...corners[1]),ground(...corners[2])+p.y+.002,ground(...corners[3])+p.y+.002]
    tint.setHex(q.tint).multiplyScalar(q.stone?1.1:.98)
    for(const k of turn>0?[0,2,1,0,3,2]:[0,1,2,0,2,3]){
     xyz.push(corners[k][0],ys[k],corners[k][1]);uv.push(...pavingUV(...corners[k],scans[q.stone?2:1]?.size||2.85))
     colour.push(tint.r,tint.g,tint.b);kinds.push(q.stone?1:0)
    }
   }
  })
 }
 yield
 const g=new T.BufferGeometry()
 for(const [key,values,size] of [['position',xyz,3],['uv',uv,2],['color',colour,3]])g.setAttribute(key,new T.Float32BufferAttribute(values,size))
 g.setAttribute('laidStone',new T.Float32BufferAttribute(kinds,1))
 g.computeVertexNormals()
 // Derive lawn normals from the same continuous grade as the walker.
 // The halves of clipped triangles then agree even at different LODs.
 const normal=g.attributes.normal,step=.058
 for(let i=0;i<kinds.length;i++){
  if(!(i&1023))yield
  if(kinds[i]!==-1)continue
  const x=xyz[i*3],z=xyz[i*3+2]
  const y=(a,b)=>ground(a,b)+banks.height(a,b,.083)
  const dx=y(x-step,z)-y(x+step,z),dz=y(x,z-step)-y(x,z+step)
  const inv=1/Math.hypot(dx,2*step,dz)
  normal.setXYZ(i,dx*inv,2*step*inv,dz*inv)
 }
 // Keep a single geometry for walking, three contiguous material ranges
 // for rendering. Packed ARM and tangent-space normals are linear.
 yield
 const aoMap=groundOcclusion(T,g,civicBake.site)
 const ordered=[[],[],[]]
 for(let i=0;i<kinds.length;i+=3)ordered[1+kinds[i]].push(i,i+1,i+2)
 const materials=ordered.map((indices,i)=>{
  const scan=scans[i],base=i===0?0x799152:i===1?0x777777:0xcac9c6
  const m=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,
   aoMap,aoMapIntensity:.87,roughness:i===0?.98:.93,normalMap:scan?.nor??null,roughnessMap:scan?.arm??null,map:scan?.col??null})
  m.userData.cityFinish=['grass','road','paved'][i]
  m.normalScale.setScalar([.68,.34,.55][i])
  // Sunlit car park in Drone 414 to 428 s: sRGB 176 to 188, faintly warm,
  // beside a 199 concrete deck. Old, dusty asphalt, lighter than the scan.
  if(i===1&&m.map)m.color.setRGB(1.17,1.15,1.09)
  // The pavers came out at 204 187 168 in the noon sun, too light and pink.
  // The film gives 185 182 176 for the concrete in front of ADEN.
  if(i===2&&m.map)m.color.setRGB(.82,.94,1.09)
  // The scan is dry turf, mean (.320 .235 .105). The mown lawn of the park
  // measures (.158 .206 .042) in the sun of Drone 414 s beside that asphalt.
  if(i===0&&m.map)m.color.setRGB(.42,.76,.40)
  if(m.map){
   const attr=g.attributes.color,reference=new T.Color(base)
   for(const j of indices){
    // Preserve local tint variations without tinting albedo twice.
    const light=Math.min(1.26,Math.max(.65,attr.getY(j)/reference.g))
    if(i===0){
     const local=.065*Math.sin(xyz[j*3]*.47+xyz[j*3+2]*.52)
     attr.setXYZ(j,light*(.95+local),light,light*(.89-local))
    }
    else attr.setXYZ(j,light,light*.99,light*.96)
   }
  }
  return m
 })
 yield
 g.setIndex(ordered[0].concat(ordered[1],ordered[2]))
 let cursor=0
 ordered.forEach((indices,i)=>{g.addGroup(cursor,indices.length,i);cursor+=indices.length})
 const gravel=new T.Mesh(g,materials)
 gravel.userData.live=true
 gravel.receiveShadow=true
 main.add(gravel)
 }
 const bars=[],wire=[],tmp=new T.Object3D()
 function levels(f){
  return Math.max(...[-1,0,1].flatMap(i=>[-1,0,1].map(j=>ground(...f.at(i*f.w,j*f.d)))))+.16
 }
 const tops=new Map([football,tennis].map(f=>[f,levels(f)]))
 for(const [f,x,z,u,v] of fences){
  const length=Math.hypot(u-x,v-z),count=Math.ceil(length/2.34)
  const angle=f.a+Math.atan2(v-z,u-x),pitch=f===football
  const h=pitch?(z===v?2.7:1.14):3.43
  function box(t,y,width,height,depth,hex,detail=false){
   const [X,Z]=f.at(x+(u-x)*t,z+(v-z)*t)
   tmp.position.set(X,tops.get(f)+y,Z)
   tmp.rotation.set(0,-angle,0);tmp.scale.set(width,height,depth);tmp.updateMatrix()
   ;(detail?wire:bars).push([tmp.matrix.clone(),hex])
  }
  for(let i=0;i<=count;i++){
   if(x===u&&(i===0&&z< -f.d+.1||i===count&&v>f.d-.1))continue
   box(i/count,h/2-.025,.084,h+.098,.084,pitch?0x758784:0x505d5a)
   box(i/count,h+.038,.096,.041,.096,0x283537,true)
  }
  for(let i=0;i<3;i++)box(.5,.15+i*(h-.2)/2,length,.047,.04,pitch?0x6b7c77:0x485450)
  if(pitch)for(let i=0;i<4;i++)box(.5,.16+i*.268,length,.18,.052,z===v?0x344740:0x3a9863)
  const segments=Math.ceil(length/.132),bottom=pitch?.99:.05
  for(let i=1;i<segments;i++)box(i/segments,(h+bottom)/2,.009,h-bottom,.009,0x364844,true)
  for(let y=bottom;y<h;y+=.158)box(.5,y,length,.009,.009,0x4a5951,true)
 }
 // Follow the camber on every painted divider and curb unit.
 function bar(u,v,U,V,w,h,col,lift,toWorld=space){
  const [x,z]=toWorld(u,v),[X,Z]=toWorld(U,V),y=ground(x,z)+lift,Y=ground(X,Z)+lift
  tmp.position.set((x+X)/2,(y+Y)/2,(z+Z)/2)
  tmp.scale.set(1,1,1)
  tmp.quaternion.setFromUnitVectors(new T.Vector3(1,0,0),new T.Vector3(X-x,Y-y,Z-z).normalize())
  tmp.scale.set(Math.hypot(X-x,Y-y,Z-z),h,w);tmp.updateMatrix()
  bars.push([tmp.matrix.clone(),col])
 }
 // Paint lies on the surface: worn prints, laid by district-ground.js.
 const paint=[],rowsOfBays=[]
 const flat=p=>{const x=p[0]+167.55,z=p[1]+683.49;return [c*x+s*z,c*z-s*x]}
 const line=(u,v,U,V,w,toWorld=space,name='line')=>paint.push([flat(toWorld(u,v)),flat(toWorld(U,V)),w,name])
 const numbers=(n,mouth,head,first)=>rowsOfBays.push({n,first,at:i=>flat(mouth(i)),head:i=>flat(head(i))})
 for(let i=0;i<=7;i++){
  const u=i*bayWidth
  line(u,-2.28,u,2.28,.1,eastBay)
  if(i!==7)bar(u+.39,-2.06,u+2.07,-2.06,.155,.133,0xaea99d,.206,eastBay)
 }
 numbers(7,i=>eastBay((i+.5)*bayWidth,2.28),i=>eastBay((i+.5)*bayWidth,-2.28))
 // The long row on the side of the M-18, its hatched end and its kerbs.
 {
  const at=(s,d)=>court(...north(s,d)),{start,count,head,mouth,lane}=northRow
  for(let i=0;i<=count;i++)line(start+i*bayWidth,head+.12,start+i*bayWidth,mouth,.1,at)
  for(let i=0;i<count;i++){
   const s=start+i*bayWidth
   bar(s+.42,head+.5,s+2.04,head+.5,.16,.119,i%5===2?0x8f8e87:0x9f9e97,.206,at)
  }
  numbers(count,i=>at(start+(i+.5)*bayWidth,mouth),i=>at(start+(i+.5)*bayWidth,head))
  for(let i=0;i<4;i++)line(northEnd+1.2+i*.95,mouth+.5,northEnd+.25+i*.95,mouth+2.1,.13,at)
  line(northEnd+.1,mouth+.42,northEnd+4.5,mouth+.42,.1,at);line(northEnd+.1,mouth+2.2,northEnd+4.5,mouth+2.2,.1,at)
 }
 // Short lengths track the grade at the transition from paving to grass.
 for(let i=0;i<22;i++){
  const a=tower(i+.007,1.89),b=tower(i+.993,1.89)
  bar(...a,...b,.122,.116,i%3?0xbdbbb2:0xb2afa8,.124,court)
 }
 // Cross the same measured axis as road 258 in b17.
 for(let i=-2;i<=2;i++){
  const x=28.3+(20.96-.4)*4.81/24.85+i*.67,z=20.96-i*.13
  line(x-.185,z-.957,x+.185,z+.957,.34,court,'zebra')
 }
 for(const ring of [adenIsland,northIsland,...divider])for(let i=0;i<ring.length;i++){
  const [x,z]=ring[i],[u,v]=ring[(i+1)%ring.length]
  const n=Math.ceil(Math.hypot(x-u,z-v))
  const at=t=>[x+(u-x)*t/n,z+(v-z)*t/n]
  for(let j=0;j<n;j++)bar(...at(j+.008),...at(j+.992),.129,.164,0xbdbcb5,.135,court)
 }
 // Pale edging units along the stage access and pedestal. Keep open
 // ends at walk connections. Match the taper to the door landing.
 for(const d of [-1,1]){
  for(let j=0;j<5;j++){
   const u=25.87+j,v=stageV+d*1.438
   const level=surface(backWalk,...court(u+.5,v))-ground(...court(u+.5,v))
   bar(u+.007,v,u+.993,v,.102,.064,0xc7c6be,level-.027,court)
  }
  const u=sawU+d*1.377
  for(let j=0;j<9;j++){
   const v=stageEdge(u)+.125+j*.998
   const level=surface(sawWalk,...court(u,v+.49))-ground(...court(u,v+.49))
   bar(u,v,u,v+.983,.105,.058,0xc4c2bb,level-.025,court)
  }
 }
 for(const [v,u] of [[-22.74,19.58],[-29.4,18.37],[-51.59,17.22],[-6.83,24.86]]){
  for(let j=0;j<6;j++){
   const x=u+j*.63
   line(x,v-.93,x,v+.93,.33,court,'zebra')
  }
 }
 // Kerb units follow the drive on either side, dropping to road level
 // through the pedestrian opening. Leave the parking mouth clear.
 for(const side of [-1,1]){
  for(let i=-15;i<15;i++){
   if(i>=-2&&i<2||side>0&&i< -6)continue
   const k=side*1.85
   const a=crossPoint(k,i+.007),b=crossPoint(k,i+.993)
   const p=side<0?hallWalk:eastWalk
   const A=court(...a),B=court(...b)
   if(!inside(p,...A)||!inside(p,...B)||inLane(...A)||inLane(...B))continue
   bar(...a,...b,.155,.074,i%4===0?0xb8b6b0:0xc4c2bb,p.y-.032,court)
  }
 }
 // Paired drains follow both kerbs without blocking the ramps.
 for(const side of [-1,1])for(const along of [-4.65,6.75]){
  const cross=side*1.616
  bar(...crossPoint(cross,along-.346),...crossPoint(cross,along+.346),.281,.018,0x40474a,.144,court)
  for(let i=-5;i<=5;i++){
   const v=along+i*.058
   bar(...crossPoint(cross-.128,v),...crossPoint(cross+.128,v),.021,.012,0x858785,.157,court)
  }
 }
 for(let j=0;j<5;j++){
  const offset=(j-2)*.667
  line(...crossPoint(offset,-1.14),...crossPoint(offset,1.14),.37,court,'zebra')
 }
 for(const [u,v,n] of libraryBays){
  for(let i=0;i<=n;i++){
   const z=v+2.61*i
   line(u-2.36,z,u+2.36,z,.1,court)
   if(i<n)bar(u+2.07,z+.55,u+2.07,z+2.06,.159,.111,0xbbb7ad,.211,court)
  }
  numbers(n,i=>court(u-2.36,v+2.61*(i+.5)),i=>court(u+2.36,v+2.61*(i+.5)))
 }
 for(const [start,count,v] of forecourtRows){
  for(let j=0;j<=count;j++){
   const u=start+2.6*j
   line(u,v-2.33,u,v+2.33,.1,court)
   if(j<count){
    const stop=v+(count===4?2.09:-2.09)
    bar(u+.52,stop,u+2.08,stop,.161,.111,0xbcbab1,.213,court)
   }
  }
  const way=count===4?1:-1
  numbers(count,j=>court(start+2.6*(j+.5),v-way*2.33),j=>court(start+2.6*(j+.5),v+way*2.33))
 }
 for(let j=0;j<6;j++){
  const v=9.87+j*.659
  line(19.2,v,21.2,v,.33,space,'zebra')
 }
 for(const [start,count,v] of rows){
  for(let j=0;j<=count;j++){
   const u=start+j*2.55
   line(u,v-2.37,u,v+2.37,.1,bay)
  }
  // Wheel stops are inset at the head of the bay, outside the aisle.
  for(let j=0;j<count;j++){
   const u=start+j*2.55+1.275,z=v+Math.sign(v)*2.03
   bar(u-.76,z,u+.76,z,.163,.119,0x999992,.219,bay)
   for(const s of [-1,1])bar(u+.49*s-.09,z,u+.49*s+.09,z,.158,.012,0xe2c98c,.281,bay)
  }
  numbers(count,j=>bay(start+(j+.5)*2.55,v-Math.sign(v)*2.37),j=>bay(start+(j+.5)*2.55,v+Math.sign(v)*2.37))
  const edge=v<0?-7.04:7.86
  for(let u=start;u<start+count*2.55-.75;u+=.86)
   bar(u,edge,u+.85,edge,.145,.136,0xb5b1a7,.223,bay)
 }
 // Blue P on the house side of the gravel entrance, visible at 07:17.
 let [sx,sz]=parkingSign,sy=ground(sx,sz)+height(sx,sz),a=-.50
 function plate(x,y,z,w,h,d,colour){
  tmp.position.set(sx+x*Math.cos(a)-z*Math.sin(a),sy+y,sz+x*Math.sin(a)+z*Math.cos(a))
  tmp.rotation.set(0,-a,0);tmp.scale.set(w,h,d);tmp.updateMatrix()
  bars.push([tmp.matrix.clone(),colour])
 }
 plate(0,1.12,.055,.065,2.24,.065,0x8b9291)
 plate(0,2.36,0,.762,.835,.048,0xe3e7de)
 plate(0,2.36,-.026,.71,.784,.012,0x145eae)
 for(const [x,y,w,h] of [[.123,0,.096,.53],[-.012,.22,.27,.09],[-.137,.102,.085,.21],[-.01,-.026,.255,.09]])
  plate(x,2.36+y,-.04,w,h,.012,0xf3f5ee)
 // Crossing sign on the approach to the underpass. Positive local Z faces approaching traffic.
 sx=crossingSign[0];sz=crossingSign[1];sy=ground(sx,sz);a=.594
 plate(0,1.18,-.06,.062,2.36,.062,0x888e90)
 plate(0,2.4,0,.69,.69,.043,0xe6e9ec)
 plate(0,2.4,.025,.654,.654,.012,0x175cac)
 for(let i=0;i<30;i++)plate(0,2.16+i*.017,.033,.583-i*.019,.018,.006,0xf6f6ee)
 const ink=0x18202a
 for(const x of [-.18,-.09,0,.09,.18])plate(x,2.206,.04,.052,.029,.006,ink)
 plate(-.04,2.5,.04,.059,.057,.007,ink)
 function stroke(x,y,u,v){
  tmp.position.set(sx+(x+u)*.5*Math.cos(a)-.04*Math.sin(a),(y+v)*.5+sy,sz+(x+u)*.5*Math.sin(a)+.04*Math.cos(a))
  tmp.rotation.set(0,-a,Math.atan2(v-y,u-x),'YXZ')
  tmp.scale.set(Math.hypot(x-u,y-v)+.015,.031,.008);tmp.updateMatrix()
  bars.push([tmp.matrix.clone(),ink])
 }
 stroke(-.032,2.451,.004,2.352);stroke(-.032,2.451,-.113,2.379);stroke(-.032,2.451,.068,2.41)
 stroke(.068,2.41,.08,2.352);stroke(.004,2.352,.105,2.258);stroke(.004,2.352,-.095,2.251)
 const shape=new T.BoxGeometry(),steel=new T.MeshStandardMaterial({metalness:.41,roughness:.52})
 steel.userData.cityFinish='metal'
 if(!baked)for(const [group,list] of [[main,bars],[near,wire]]){
  const mesh=new T.InstancedMesh(shape,steel,list.length)
  for(let i=0;i<list.length;i++){
   mesh.setMatrixAt(i,list[i][0]);mesh.setColorAt(i,tint.setHex(list[i][1]))
  }
  mesh.castShadow=group===main;mesh.receiveShadow=true;mesh.computeBoundingSphere()
  group.add(mesh)
 }
 const site=D.blocks.filter(([,id])=>[198669879,238953628,942777932,238952188].includes(id)).map(([p])=>p.map(flat))
 yield
 const works=yield* districtGroundSteps({city,court,rim,fork,surface:walkHeight,topAt,inLane,patches,buildings:[...site,stageRim],rows:rowsOfBays,paint,
  towerAt:(x,z)=>tower(x,z),
  // u, v, length along u and half width of every dropped kerb
  crossings:[[19.58,-22.74,3.2,1.25],[18.37,-29.4,3.2,1.25],[17.22,-51.59,3.2,1.25],[24.86,-6.83,3.2,1.25]]})
 const places=[['Parking · Sportska dvorana',...space(-13,.1),angle+Math.PI/2,-.071],['Plastično · ulaz iz parka',-46,-646,Math.atan2(-5,-20),-.04],
  ['Basket · Gradski park',...basket.at(.3,5.8),basket.a,-.082],
  ['Teniski teren',...tennis.at(9,-9),tennis.a+Math.PI*1.29,.019]]
 function tick(x,z,alt=0){
  const d=Math.min(Math.hypot(x+45,z+616),Math.hypot(x+121,z+775))
  main.visible=d<825+Math.min(alt,1400)
  near.visible=d<122&&alt<88
  works.tick(x,z,alt)
 }
 return {places,height:walkHeight,paved,tick,cars,turf}
}
