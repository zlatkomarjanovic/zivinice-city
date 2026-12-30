// Shell of Hotel Konjuh: plan against the map and the film cameras, closed faces, budget.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from 'three'
import {hotelShell,SHAPE,TOWER,WING,inWing,fenceCircles} from './konjuh-hotel.js'
const D=JSON.parse(readFileSync('../Assets/Street/world.json')),r=Math.atan2(-21.37,48.32),c=Math.cos(r),s=Math.sin(r)
const F={x:20.5,z:-552,r,point:(u,v)=>[20.5+c*u-s*v,-552+s*u+c*v],local:(x,z)=>[c*(x-20.5)+s*(z+552),c*(z+552)-s*(x-20.5)]}
// The old hotel lies inside the mapped footprint, the east end agrees with its east side.
const map=D.blocks.find(b=>b[1]===238952186)[0].map(p=>F.local(...p))
assert(Math.min(...map.map(p=>p[0]))-TOWER.u0<.3&&Math.abs(Math.min(...map.map(p=>p[1]))-TOWER.back)<3.2)
assert(Math.abs(Math.max(...map.map(p=>p[0]))-Math.max(...SHAPE.map(p=>p[0])))<.6)
// Nothing solid within 4 m of the axis of the mapped street or of the park path.
const solid=[...SHAPE,...fenceCircles((u,v)=>[u,v]).map(p=>p.slice(0,2))]
for(const id of [106,169,1074]){const w=D.roads[id][2].map(p=>F.local(...p))
 for(let i=1;i<w.length;i++)for(const [x,y] of solid){const [a,b]=w[i-1],[e,f]=w[i],l=(e-a)**2+(f-b)**2,t=Math.min(1,Math.max(0,((x-a)*(e-a)+(y-b)*(f-b))/l));assert(Math.hypot(a+t*(e-a)-x,b+t*(f-b)-y)>4,'road '+id)}}
const parent=new T.Group(),made=hotelShell({T,ground:()=>0},F,parent)
parent.updateMatrixWorld(true)
assert(made.triangles<60000&&parent.children.length<=14,JSON.stringify(made))
for(const m of parent.children)if(!m.isInstancedMesh){const g=m.geometry;assert(g.attributes.position.array.every(Number.isFinite));assert.equal(Math.max(...g.index.array)<g.attributes.position.count,true)}
// Film cameras of seconds 777, 780, 783: column in the frame (1920 wide, focal length 1090)
// of edges read there. The model has to fall on them within 25 pixels.
const w=(a,d=0)=>[WING.u+a*Math.cos(WING.turn),WING.v-a*Math.sin(WING.turn)]
const edges={roofEast:[TOWER.u1,TOWER.front],roofRear:[TOWER.u1,TOWER.back],wall:w(-9.14),pier:w(-4.61),bay:w(-3.71),panel:w(.98),brick:w(3.67)}
const seen=[[4.77,37.56,-.42,{roofEast:1140,roofRear:1188.7,wall:1010,pier:1208,bay:1248,panel:1458.7,brick:1581}],
 [3.75,34.88,-.48,{roofEast:1213,roofRear:1263,wall:1074.7,pier:1298,bay:1345,panel:1596.7,brick:1750}],[2.43,32.01,-.76,{roofEast:1574.7,roofRear:1646.7,wall:1406.7,pier:1732,bay:1806.7}]]
let worst=0
for(const [u,v,yaw,marks] of seen)for(const [k,px] of Object.entries(marks)){const [a,b]=edges[k],e=Math.abs(960+1090*Math.tan(Math.atan2(a-u,v-b)-yaw)-px);worst=Math.max(worst,e);assert(e<25,k+' '+e.toFixed(1))}
// Rays from the street meet outer faces: the front of the wing and the white fields.
for(const [target,y] of [[w(-7),2],[w(2.2),3],[w(2.2),6],[[-22.5,TOWER.front],9]]){
 const [x,z]=F.point(target[0]+1,target[1]+9),[X,Z]=F.point(...target),dir=new T.Vector3(X-x,0,Z-z).normalize()
 const hit=new T.Raycaster(new T.Vector3(x,y+2,z),dir.clone().setY(-.2).normalize(),0,30).intersectObject(parent,true).find(h=>!/net|armatura/.test(h.object.name))
 assert(hit&&hit.face.normal.dot(dir)<0,'face towards the street')
}
assert(inWing(4,8)&&!inWing(4,24))
console.log('PASS Hotel Konjuh',{...made,worst:+worst.toFixed(1)})
