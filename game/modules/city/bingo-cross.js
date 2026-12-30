// R455a / I. ulica / R469, Živinice. East and south, in metres.
// Boundaries derived from the project OSM extract D.roads[64,85,878],
// the three slip roads [931,846,845] and driveway [31]. Road widths,
// taper lengths, island noses and rail terminals are visual estimates.
// Outer walkways tie back to the centimetre grid in sidewalks.json.
import {retire} from './geo-shell.js'
import {strayHouses,toLocal,forecourtEdge,mouth} from './bingo-centre.js'
const {hypot,min,max,abs,ceil,sin,cos}=Math
const cx=-581.84,cz=-1028.9
const road=[[-634.059,-1046.58],[-631.192,-1045.444],[-619.797,-1039.179],[-603.583,-1031.198],[-601.746,-1029.487],[-599.67,-1027.313],[-597.975,-1025.308],[-596.347,-1023.16],[-594.758,-1020.855],[-593.212,-1018.393],[-591.004,-1014.451],[-589.077,-1010.401],[-587.489,-1006.354],[-586.965,-998.492],[-585.451,-989.33],[-581.456,-976.673],[-580.998,-973.601],[-573.652,-974.626],[-574.048,-977.725],[-573.302,-990.681],[-572.985,-1000.509],[-572.834,-1000.876],[-571.865,-1002.388],[-570.47,-1004.219],[-569.739,-1005.053],[-568.218,-1006.569],[-566.468,-1008.021],[-564.616,-1009.291],[-562.673,-1010.384],[-560.711,-1011.266],[-559.673,-1011.652],[-558.785,-1011.931],[-558.285,-1011.942],[-548.099,-1008.349],[-535.641,-1004.743],[-532.809,-1003.52],[-529.638,-1011.274],[-532.514,-1012.386],[-543.958,-1018.56],[-551.95,-1022.414],[-559.982,-1026.441],[-566.011,-1029.089],[-566.427,-1029.378],[-566.746,-1029.924],[-566.775,-1030.556],[-566.506,-1031.128],[-566.003,-1031.51],[-565.634,-1031.609],[-564.658,-1031.644],[-564.193,-1031.733],[-553.859,-1034.799],[-555.32,-1039.724],[-565.369,-1036.766],[-574.634,-1036.58],[-575.138,-1036.724],[-575.625,-1037.16],[-575.843,-1037.776],[-576.962,-1050.568],[-577.989,-1059.551],[-579.88,-1068.358],[-583.179,-1080.963],[-583.532,-1084.037],[-591.859,-1083.123],[-591.537,-1080.045],[-592.023,-1066.994],[-591.914,-1057.98],[-591.83,-1056.604],[-591.979,-1056.214],[-592.611,-1055.225],[-593.227,-1054.358],[-594.541,-1052.747],[-596.016,-1051.24],[-597.668,-1049.843],[-599.357,-1048.663],[-600.277,-1048.108],[-602.164,-1047.138],[-604.175,-1046.332],[-605.398,-1045.95],[-605.939,-1045.918],[-615.574,-1049.357],[-628.004,-1053.063],[-630.826,-1054.308]]
// Clip both M-18 arms back to the ends of the side-road returns.
// Keep the Elvis Trend access, splitter islands and regional approaches.
const footways=[
 [[-596.195,-1019.909],[-594.691,-1017.515],[-592.532,-1013.661],[-590.657,-1009.717],[-589.187,-1005.973],[-588.662,-998.211],[-587.531,-991.369],[-587.335,-991.274],[-587.235,-991.106],[-587.401,-990.583],[-587.148,-989.05],[-583.695,-978.05],[-583.056,-977.775],[-582.006,-978.68],[-585.373,-989.349],[-586.885,-998.501],[-587.412,-1006.375],[-589.005,-1010.436],[-590.934,-1014.49],[-593.142,-1018.432],[-594.691,-1020.898]],
 [[-571.946,-974.844],[-572.322,-977.785],[-571.585,-990.582],[-571.277,-1000.117],[-570.455,-1001.402],[-568.484,-1003.876],[-567.06,-1005.295],[-565.43,-1006.647],[-563.707,-1007.829],[-564.662,-1009.357],[-566.513,-1008.087],[-568.275,-1006.626],[-570.531,-1004.272],[-571.933,-1002.432],[-572.901,-1000.919],[-573.065,-1000.519],[-573.382,-990.685],[-574.021,-979.579],[-572.89,-979.75],[-572.087,-973.984],[-571.991,-974.179]],
 // East access, way 31. Carry both footways to the mapped frontages
 // of 944848417 and 966828208, returning around the full signal nose.
 [[-566.011,-1029.089],[-566.427,-1029.378],[-566.746,-1029.924],
  [-566.775,-1030.556],[-566.506,-1031.128],[-566.003,-1031.51],
  [-565.634,-1031.609],[-564.658,-1031.644],[-564.193,-1031.733],
  [-553.859,-1034.799],[-525.34,-1043.32],[-524.93,-1043.29],
  [-524.68,-1042.97],[-524.98,-1040.24],[-526.72,-1039.81],
  [-526.93,-1040.8],[-553.37,-1033.15],[-563.86,-1030.04],
  [-564.14,-1029.63],[-564.14,-1029.13],[-563.84,-1028.66],[-562.84,-1027.70]],
 [[-536.49,-1045.26],[-537.92,-1052.21],[-539.74,-1051.81],[-538.74,-1046.45],[-555.805,-1041.374],[-565.634,-1038.481],[-574.164,-1038.309],[-575.249,-1050.718],[-576.307,-1059.912],[-578.216,-1068.794],[-581.484,-1081.28],[-581.823,-1084.233],[-582.028,-1084.871],[-582.141,-1085.005],[-581.52,-1079.28],[-582.775,-1079.105],[-579.958,-1068.34],[-578.068,-1059.538],[-577.042,-1050.56],[-575.923,-1037.769],[-575.694,-1037.119],[-575.18,-1036.656],[-574.818,-1036.549],[-565.306,-1036.742],[-555.32,-1039.724],[-537.10,-1045.03]],
 [[-593.57,-1082.944],[-593.26,-1079.987],[-593.742,-1067.058],[-593.572,-1056.915],[-594.596,-1055.401],[-595.824,-1053.895],[-597.188,-1052.501],[-598.718,-1051.207],[-597.622,-1049.777],[-595.964,-1051.179],[-594.479,-1052.697],[-592.546,-1055.179],[-591.908,-1056.178],[-591.751,-1056.592],[-591.834,-1057.983],[-591.943,-1066.993],[-591.519,-1078.391],[-592.79,-1078.12],[-593.421,-1083.778],[-593.509,-1083.61]]
]
const islands=[
 [[-589.85,-1025.197],[-590.039,-1025.239],[-590.231,-1025.212],[-590.399,-1025.117],[-590.523,-1024.968],[-590.585,-1024.785],[-590.577,-1024.592],[-590.5,-1024.414],[-590.155,-1023.902],[-590.153,-1023.899],[-590.123,-1023.853],[-590.121,-1023.85],[-589.314,-1022.594],[-589.312,-1022.591],[-589.294,-1022.562],[-589.159,-1022.417],[-588.979,-1022.331],[-588.781,-1022.318],[-588.591,-1022.379],[-588.438,-1022.506],[-588.342,-1022.68],[-588.317,-1022.877],[-588.403,-1024.257],[-588.45,-1024.445],[-588.561,-1024.603],[-588.722,-1024.711]],
 [[-597.163,-1043.539],[-597.307,-1043.412],[-597.396,-1043.24],[-597.418,-1043.049],[-597.37,-1042.862],[-597.258,-1042.705],[-597.097,-1042.598],[-590.496,-1039.781],[-590.278,-1039.738],[-590.061,-1039.789],[-589.885,-1039.924],[-589.779,-1040.12],[-589.763,-1040.342],[-590.761,-1047.474],[-590.823,-1047.658],[-590.946,-1047.807],[-591.114,-1047.902],[-591.306,-1047.931],[-591.495,-1047.888],[-591.656,-1047.781],[-592.232,-1047.221],[-592.237,-1047.215],[-592.325,-1047.133],[-592.331,-1047.128],[-593.208,-1046.351],[-593.213,-1046.346],[-593.305,-1046.268],[-593.311,-1046.264],[-594.224,-1045.527],[-594.23,-1045.523],[-594.325,-1045.449],[-594.331,-1045.445],[-595.28,-1044.749],[-595.286,-1044.745],[-595.383,-1044.677],[-595.389,-1044.672],[-596.374,-1044.017],[-596.38,-1044.013],[-596.48,-1043.95],[-596.486,-1043.947]],
 [[-573.629,-1010.227],[-573.575,-1010.037],[-573.456,-1009.88],[-573.288,-1009.778],[-573.094,-1009.744],[-572.901,-1009.783],[-572.736,-1009.89],[-571.96,-1010.628],[-571.955,-1010.633],[-571.867,-1010.713],[-571.861,-1010.718],[-570.938,-1011.52],[-570.932,-1011.525],[-570.841,-1011.601],[-570.836,-1011.605],[-569.873,-1012.367],[-569.867,-1012.372],[-569.774,-1012.442],[-569.768,-1012.447],[-568.767,-1013.169],[-568.761,-1013.173],[-568.666,-1013.238],[-568.66,-1013.242],[-567.619,-1013.924],[-567.613,-1013.928],[-567.516,-1013.989],[-567.509,-1013.993],[-566.941,-1014.331],[-566.795,-1014.458],[-566.705,-1014.628],[-566.682,-1014.82],[-566.729,-1015.007],[-566.84,-1015.165],[-567,-1015.273],[-573.469,-1018.078],[-573.538,-1018.109],[-573.749,-1018.153],[-573.959,-1018.11],[-574.136,-1017.986],[-574.248,-1017.803],[-574.279,-1017.59],[-574.264,-1017.357],[-574.263,-1017.343]],
 [[-583.599,-1051.841],[-584.358,-1058.568],[-584.393,-1058.712],[-584.465,-1058.842],[-584.568,-1058.949],[-584.695,-1059.025],[-584.838,-1059.066],[-584.986,-1059.069],[-585.13,-1059.033],[-585.26,-1058.961],[-585.366,-1058.859],[-585.443,-1058.731],[-585.484,-1058.589],[-585.487,-1058.441],[-584.727,-1051.713],[-584.085,-1046.02],[-584.049,-1045.876],[-583.977,-1045.746],[-583.875,-1045.639],[-583.748,-1045.563],[-583.605,-1045.522],[-583.457,-1045.519],[-583.313,-1045.555],[-583.183,-1045.626],[-583.076,-1045.729],[-583,-1045.856],[-582.959,-1045.999],[-582.956,-1046.147]],
 [[-580.974,-1005.909],[-580.555,-999.153],[-580.527,-999.007],[-580.461,-998.874],[-580.364,-998.762],[-580.241,-998.679],[-580.101,-998.631],[-579.953,-998.621],[-579.807,-998.649],[-579.674,-998.714],[-579.562,-998.812],[-579.48,-998.935],[-579.431,-999.075],[-579.421,-999.223],[-579.84,-1005.98],[-580.196,-1011.699],[-580.224,-1011.844],[-580.289,-1011.978],[-580.387,-1012.089],[-580.51,-1012.172],[-580.65,-1012.22],[-580.798,-1012.231],[-580.943,-1012.202],[-581.076,-1012.137],[-581.188,-1012.04],[-581.271,-1011.917],[-581.319,-1011.776],[-581.329,-1011.628]]
]
const rails=[
 [[-591.92,-1056.937],[-593.457,-1054.566],[-594.792,-1052.931],[-596.249,-1051.446],[-597.832,-1050.107],[-599.548,-1048.908],[-601.38,-1047.861],[-603.275,-1046.998],[-604.248,-1046.634],[-606.15,-1046.067]],
 [[-572.93,-1000.091],[-571.595,-1002.235],[-570.252,-1003.998],[-569.531,-1004.822],[-567.988,-1006.36],[-566.305,-1007.756],[-564.477,-1009.013],[-562.56,-1010.094],[-560.569,-1010.99],[-558.111,-1011.808]],
 [[-604.29,-1031.469],[-600.89,-1028.172],[-599.024,-1026.102],[-596.589,-1022.966],[-595.01,-1020.673],[-592.717,-1016.938],[-590.6,-1012.961],[-588.783,-1008.9],[-587.497,-1005.444]]
]
const turns=[
 [[-585.68,-1065.22],[-587.626,-1058.947],[-589.102,-1055.738],[-590.33,-1053.722],[-591.753,-1051.807],[-593.334,-1050.04],[-595.061,-1048.437],[-596.932,-1046.997],[-598.948,-1045.721],[-602.144,-1044.175],[-605.516,-1043.089],[-612,-1041.89]],
 [[-579.47,-990.83],[-577.49,-997.413],[-576.006,-1000.8],[-574.778,-1002.938],[-573.358,-1004.979],[-571.774,-1006.875],[-570.034,-1008.61],[-567.132,-1010.908],[-565.021,-1012.226],[-562.821,-1013.338],[-559.358,-1014.62],[-552.67,-1016.17]],
 [[-612,-1041.89],[-603.661,-1034.977],[-598.691,-1030.271],[-594.971,-1025.89],[-591.661,-1021.085],[-588.572,-1015.693],[-585.966,-1010.045],[-583.887,-1004.263],[-579.47,-990.83]]
]
const arms=[
 [[-581.84,-1028.9],[-592.861,-1033.647],[-601.127,-1037.207],[-609.393,-1040.767],[-617.684,-1044.268],[-629.676,-1049.287],[-632.444,-1050.445]],
 [[-581.84,-1028.9],[-570.842,-1024.1],[-562.593,-1020.5],[-554.344,-1016.901],[-546.031,-1013.454],[-533.999,-1008.532],[-531.222,-1007.396]],
 [[-581.84,-1028.9],[-582.93,-1040.847],[-583.939,-1049.79],[-584.948,-1058.733],[-585.95,-1067.677],[-587.368,-1080.599],[-587.696,-1083.581]],
 [[-581.84,-1028.9],[-581.091,-1016.923],[-580.531,-1007.941],[-579.974,-998.958],[-579.373,-989.979],[-577.739,-977.083],[-577.325,-974.112]]
]

function inside(r,x,z){
 // Most points are outside the box of a ring.
 const q=r.box??=[Math.min(...r.map(p=>p[0])),Math.min(...r.map(p=>p[1])),Math.max(...r.map(p=>p[0])),Math.max(...r.map(p=>p[1]))]
 if(x<q[0]||z<q[1]||x>q[2]||z>q[3])return false
 let yes=false
 for(let j=0,k=r.length-1;j<r.length;k=j++){
  const [a,b]=r[j],[u,v]=r[k]
  if((b>z)!==(v>z)&&x<a+(u-a)*(z-b)/(v-b))yes=!yes
 }
 return yes
}
function elevated(x,z){
 for(const r of islands)if(inside(r,x,z))return .323
 for(const r of footways)if(inside(r,x,z))return .28
 return 0
}
export {height as bingoSurface}
function height(x,z){
 if(abs(x-cx)>58||abs(z-cz)>58)return 0
 return elevated(x,z)||(inside(road,x,z)?.17:0)
}
export function prepareBingo(data,D,housing=null,corridor=null){
 // Four houses of the footprint data stand on asphalt in the film (bingo-centre.js). They lose
 // collision and outline here and, when the rows are handed over, their doors and drives.
 const stray=new Set()
 for(const [i,b] of (D?.blocks||[]).entries())if(strayHouses.includes(b[1]))stray.add(i)
 for(const id of stray.size?strayHouses:[])retire(D,id)
 for(const [o,k] of [[housing,'links'],[housing,'doors'],[corridor,'facades']])if(o?.[k])o[k]=o[k].filter(r=>!stray.has(r[0]))
 // Remove only superseded triangles and their kerbs before sidewalk
 // geometry and the pedestrian elevation grid are generated.
 const p=data.points
 for(const [array,n] of [[data.tri,3],[data.edge,2]]){
  let out=0
  for(let i=0;i<array.length;i+=n){
   let x=0,z=0
   for(let j=0;j<n;j++){
    const a=array[i+j],k=(a<0?-a-1:a)*3
    x+=p[k];z+=p[k+1]
   }
   if((x*.01/n-cx)**2+(z*.01/n-cz)**2<50.45**2)continue
   // The film shows no kerb and no pavement across the way in to TC Bingo.
   const [u,v]=toLocal(x*.01/n,z*.01/n)
   if(u>mouth[0]&&u<mouth[1]&&v>40&&v<forecourtEdge(u)+3)continue
   // Nor across the yard of the fuel station between the billboard and its planted island.
   if(u>-48&&u<-35.2&&v>40&&v<58.5)continue
   for(let j=0;j<n;j++)array[out++]=array[i+j]
  }
  array.length=out
  // A kerb stays only where the pavement beside it stays.
  if(n===3)continue
  const kept=new Set();for(const a of data.tri)kept.add(a<0?-a-1:a)
  out=0;for(let i=0;i<array.length;i+=2)if([array[i],array[i+1]].every(a=>kept.has(a<0?-a-1:a))){array[out++]=array[i];array[out++]=array[i+1]}
  array.length=out
 }
 for(const k of ['trees','props'])if(D?.[k])D[k]=D[k].filter(([x,z])=>!height(x,z))
}

const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]
const len=(a,b)=>hypot(a[0]-b[0],a[1]-b[1])
const chain=[0,12,21,30,39,52,55]
const widths=[[6.51,6.51,6.48,6.01,5.51,4.12,4.19],[6.51,6.51,6.49,6.01,5.51,4.12,4.19],
 [6.78,6.78,7.02,7.01,6.11,4.19,4.19],[6.78,6.78,7.02,7.01,6.11,3.72,3.71]]
export function bingoCross({T,scene,ground,tex={},mats={},chunks=[]}){
 const root=new T.Group()
 root.name='Bingo · Elvis Trend'
 scene.add(root)
 // The original strips span the grade changes with coarse triangles.
 // Suppress fully covered faces and old dashes, retaining non-indexed
 // coordinates for terrain and car sampling, plus the apron overlap.
 for(const [mesh,s] of chunks){
  const stripe=mesh.material===mats.stripe
  if(!stripe&&mesh.material!==mats.road&&mesh.material!==mats.path)continue
  if(s&&hypot(s.center.x-cx,s.center.z-cz)>s.radius+60)continue
  const g=mesh.geometry,p=g.attributes.position,id=g.index
  const n=id?id.count:p.count,keep=[]
  for(let i=0;i<n;i+=3){
   const a=id?id.getX(i):i,b=id?id.getX(i+1):i+1,c=id?id.getX(i+2):i+2
   const x=(p.getX(a)+p.getX(b)+p.getX(c))/3,z=(p.getZ(a)+p.getZ(b)+p.getZ(c))/3
   if(abs(x-cx)<58&&abs(z-cz)<58&&(inside(road,x,z)||stripe&&hypot(x-cx,z-cz)<53)){
    if(stripe||[a,b,c].every(j=>inside(road,p.getX(j),p.getZ(j))))continue
   }
   keep.push(a,b,c)
  }
  if(keep.length!==n)g.setIndex(keep)
 }
 const batch=()=>({p:[],uv:[]})
 const tar=batch(),paint=batch(),stone=batch()
 function vertex(out,[x,z],h){
  out.p.push(x,ground(x,z)+h,z)
  if(out===stone)out.uv.push((.944*x-.33*z)/3.52,-(.33*x+.944*z)/3.52)
  else out.uv.push(.247*x,-.247*z)
 }
 // Split long fan triangles at the longest side. This keeps edge
 // midpoints shared and follows the existing digital terrain closely.
 function triangle(out,a,b,c,h){
  const ab=len(a,b),bc=len(b,c),ca=len(c,a)
  if(max(ab,bc,ca)>2.25){
   if(bc>=ab&&bc>=ca)[a,b,c]=[b,c,a]
   else if(ca>=ab)[a,b,c]=[c,a,b]
   const q=mix(a,b,.5)
   triangle(out,a,q,c,h);triangle(out,q,b,c,h);return
  }
  if((b[0]-a[0])*(c[1]-a[1])>(b[1]-a[1])*(c[0]-a[0]))[b,c]=[c,b]
  vertex(out,a,h);vertex(out,b,h);vertex(out,c,h)
 }
 function slab(out,poly,h){
  const pts=poly.map(([x,z])=>new T.Vector2(x,z))
  for(const [i,j,k] of T.ShapeUtils.triangulateShape(pts,[]))triangle(out,poly[i],poly[j],poly[k],h)
 }
 function stripe(a,b,w=.122,h=.19){
  const d=len(a,b)
  if(d<.002)return
  const x=(b[1]-a[1])*.5*w/d,z=(a[0]-b[0])*.5*w/d
  const f=([u,v],k)=>[u+x*k,v+z*k]
  triangle(paint,f(a,-1),f(a,1),f(b,1),h)
  triangle(paint,f(a,-1),f(b,1),f(b,-1),h)
 }
 const boxes=[],tmp=new T.Object3D()
 function beam(a,b,h,t,w,tone,roll=0){
  const y=ground(...a)+h,v=ground(...b)+h
  tmp.position.set((a[0]+b[0])/2,(y+v)/2,(a[1]+b[1])/2)
  tmp.rotation.set(roll,-Math.atan2(b[1]-a[1],b[0]-a[0]),Math.atan2(v-y,len(a,b)),'YZX')
  tmp.scale.set(hypot(len(a,b),v-y),t,w);tmp.updateMatrix()
  boxes.push([tmp.matrix.clone(),tone])
 }
 slab(tar,road,.17)
 for(const [list,h] of [[footways,.28],[islands,.323]])for(const poly of list){
  slab(stone,poly,h)
  for(let i=0;i<poly.length;i++){
   const a=poly[i],b=poly[(i+1)%poly.length],count=ceil(len(a,b)/1.019)
   for(let j=0;j<count;j++){
    const p=mix(a,b,j/count),q=mix(a,b,(j+.991)/count)
    // Seat the kerb below the lawn without raising its top.
    beam(p,q,h*.5-.019,h+.055,.149,[0xb5b4ab,0xbebdb6,0xc6c5bf,0xbab7b0][(i+j)%4])
   }
  }
 }

 // Arrows follow the inbound tangent. Near left turns have their own
 // pockets, while the three slip roads carry right-turn traffic.
 function arrow(point,left=false){
  const shape=left?
   [[-.134,-2.05],[.134,-2.05],[.134,.281],[-.58,1.016],[-.37,1.37],[-1.32,1.35],[-1.198,.322],[-.878,.722],[-.134,.007]]:
   [[-.134,-2.12],[.134,-2.12],[.134,.396],[.579,.207],[0,2.076],[-.579,.207],[-.134,.396]]
  slab(paint,shape.map(([a,b])=>point(a,b)),.191)
 }
 for(let i=0;i<4;i++){
  const points=arms[i],ww=widths[i],split=i>=2
  function frame(d){
   let j=0
   while(j+2<chain.length&&chain[j+1]<d)j++
   const a=points[j],b=points[j+1],t=(d-chain[j])/(chain[j+1]-chain[j])
   const [x,z]=mix(a,b,t),u=(b[1]-a[1])/len(a,b),v=(a[0]-b[0])/len(a,b)
   const edge=ww[j]+(ww[j+1]-ww[j])*t-.279
   const median=split?max(0,min(.784,(d-13)*.176,(36-d)*.153)):0
   return {at:s=>[x+u*s,z+v*s],edge,median}
  }
  function longitudinal(fn,from,to,w=.126,on=99,cycle=100){
   for(let d=from;d<to;d+=cycle){
    let next=min(d+on,to)
    for(let s=d;s<next;s+=1.32){
     const a=frame(s),b=frame(min(next,s+1.32))
     stripe(a.at(fn(a)),b.at(fn(b)),w)
    }
   }
  }
  longitudinal(()=>0,split?36:13.55,43,.136)
  longitudinal(()=>0,44,54,.131,3,6)
  for(const side of [-1,1]){
   if(split)longitudinal(a=>side*a.median,14.75,34.48,.125)
   // Break edge paint at the slip-road mouths and the oblique east access.
   const gap=i<2?16:15.4
   longitudinal(a=>side*a.edge,gap,18.9,.122)
   longitudinal(a=>side*a.edge,33.6,41.4,.123,1.23,2.53)
   longitudinal(a=>side*a.edge,41.9,54.7,.127)
   const marker=a=>side*(a.edge+a.median)*.5
   longitudinal(marker,13.57,17.96)
   longitudinal(marker,18.7,31.33,.125,1.88,3.67)
   for(let d=32.62;d<39.5;d+=3.25){
    const point=s=>{
     const a=frame(s),fraction=max(0,min(1,(43-s)/11))
     return a.at(side*a.median+(marker(a)-side*a.median)*fraction)
    }
    stripe(point(d),point(d+1.26),.121)
   }
  }
  for(const turn of [false,true]){
   const at=(right,forward)=>{
    const f=frame(21.45-forward)
    return f.at(f.median+(f.edge-f.median)*(turn?.25:.75)+right)
   }
   arrow(at,turn)
  }
 }
 for(const points of turns){
  const lens=[0]
  for(let j=1;j<points.length;j++)lens.push(lens[j-1]+len(points[j],points[j-1]))
  const length=lens.at(-1)
  function at(s,u){
   let j=0
   while(j+2<lens.length&&lens[j+1]<s)j++
   const a=points[j],b=points[j+1],d=len(a,b),[x,z]=mix(a,b,(s-lens[j])/d)
   return [x+(a[1]-b[1])*u/d,z+(b[0]-a[0])*u/d]
  }
  // Circulation arrows and the solid edge on the outside of each bend.
  arrow((u,v)=>at(length*.5+v,u))
  for(let s=length*.448;s<length*.552;s++){
   stripe(at(s,-2.461),at(min(s+1,length*.552),-2.461),.117)
  }
 }
 // W-section galvanised rails, return lips, bolts, concrete feet and
 // separate reflector faces on posts every two metres.
 for(const chain of rails){
  for(let i=1;i<chain.length;i++){
   const a=chain[i-1],b=chain[i],d=len(a,b),count=ceil(d/2.53)
   const shift=(pt,s)=>[pt[0]+(b[1]-a[1])*s/d,pt[1]+(a[0]-b[0])*s/d]
   for(const [height,offset,roll,color] of [[.608,.016,.59,0x8b9496],[.677,.016,-.59,0xaeb6b5],
    [.755,.016,.59,0x9aa4a6],[.823,.016,-.59,0xc1c7c8]]){
    beam(shift(a,offset),shift(b,offset),height,.096,.021,color,roll)
   }
   for(const h of [.567,.862])beam(a,b,h,.026,.078,0x909797)
   for(let j=0;j<count+Number(i===chain.length-1);j++){
    const r=j/count,p=shift(mix(a,b,r-.051/d),-.081),q=shift(mix(a,b,r+.051/d),-.081)
    beam(p,q,.504,.842,.113,0x727b7e)
    beam(p,q,.304,.101,.211,0x787a78)
    beam(p,q,.76,.097,.221,0x586368)
    if((i+j)%2){
     beam(p,q,.95,.157,.073,0x303335)
     beam(p,q,.962,.086,.079,0xffd693)
    }
   }
  }
 }
 function mesh(data,material,name,finish){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(data.p,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(data.uv,2))
  g.computeVertexNormals();g.computeBoundingSphere()
  const m=new T.Mesh(g,material)
  material.userData.cityFinish=finish
  m.name=name;m.receiveShadow=true
  root.add(m)
 }
 const surface=(key,color)=>new T.MeshStandardMaterial({color,
  map:tex[key]||null,roughnessMap:tex[key+'_rough']||null,roughness:.89,
  normalMap:tex[key+'_nor']||null,normalScale:new T.Vector2(.49,.49),
  polygonOffset:true,polygonOffsetUnits:-7,polygonOffsetFactor:-.7})
 mesh(tar,surface('asphalt_02',0xd7d3ce),'Kolovoz','road')
 const pavement=mats.bulevarStone?
  new T.MeshStandardMaterial({...mats.bulevarStone,color:0xc7c9ca}):surface('concrete_pavers_02',0xbabdbd)
 mesh(stone,pavement,'Otoci i pješačke staze','paved')
 mesh(paint,new T.MeshStandardMaterial({color:0xe5e2ce,roughness:.733,
  polygonOffset:true,polygonOffsetUnits:-12,polygonOffsetFactor:-1.3}),'Smjerovi','stripe')
 const details=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({
  roughness:.619,metalness:.117}),boxes.length)
 const tint=new T.Color()
 for(let i=0;i<boxes.length;i++){
  details.setMatrixAt(i,boxes[i][0]);details.setColorAt(i,tint.setHex(boxes[i][1]))
 }
 details.name='Odbojne ograde i ivičnjaci'
 details.receiveShadow=details.castShadow=true;details.computeBoundingSphere()
 root.add(details)
 function tick(x,z,alt=0){
  root.visible=(x-cx)**2+(z-cz)**2<min(1610,480+1.74*alt)**2
 }
 tick(0,0)
 // A pedestrian may use an outer footway, never a splitter or the widened road.
 const footpaths=[
  [[-594,-1018],[-590,-1010],[-588.3,-1006],[-587.8,-998],[-586.2,-989],[-583,-979]],
  [[-573,-980],[-572.4,-990],[-572.14,-1000.33],[-569,-1004.55]],
  [[-579,-1068],[-577.1,-1060],[-575,-1037.49],[-565.4,-1037.54],[-556,-1040.5],[-537.8,-1045.75],[-538.81,-1051.7]],
  [[-565.73,-1030.12],[-564.3,-1030.83],[-553.78,-1033.95],[-526.07,-1042.04],[-525.95,-1040.3]],
  [[-592.4,-1078],[-592.9,-1067],[-592.74,-1056.75],[-596.2,-1052.35]]
 ]
 const isFootway=(x,z)=>height(x,z)===.28
 return {tick,paved:(x,z)=>height(x,z)>0,height,isFootway,footpaths}
}
