// The Spomen-park: stone of the lily, paving, collision ground and directions.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
import {lily,azimuth,prepareWalkCentre} from './walk-centre.js'
import {lilyPark,parkHeight,PAVING,KERBS,STEPS,BUST,FLAGS,WILLOW,EMBLEM,HALVES,HALF,BODY,LIFT,loc,onPaving,onBustPath,stone} from './lily-park.js'
import {plants} from './monument-plants.js'
const {sin,cos,atan2,hypot,PI,abs}=Math,D=JSON.parse(readFileSync('../Assets/Street/world.json'))
const ground=(x,z)=>{const u=x/20+210,v=z/20+210,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,at=r=>(1-a)*D.grid[r][i]+a*D.grid[r][i+1];return (1-b)*at(j)+b*at(j+1)}
const garden=(u,v)=>[lily[0]+u*cos(azimuth)+v*sin(azimuth),lily[1]-u*sin(azimuth)+v*cos(azimuth)]
const root=new T.Group(),seats=[];lilyPark({T,ground,scene:root,kit:null},root,garden,azimuth,lily,(...s)=>seats.push(s),plants);root.updateMatrixWorld(true)
// The emblem faces Alije Izetbegovica: perpendicular of the street within 6 degrees.
const wrap=a=>atan2(sin(a),cos(a)),street=atan2(-48.89,17.2)
assert(abs(wrap(azimuth+EMBLEM-street))<6*PI/180)
const emblem=root.getObjectByName('Ljiljan · grb'),n=new T.Vector3(0,0,1).transformDirection(emblem.matrixWorld),p=emblem.getWorldPosition(new T.Vector3())
assert(abs(wrap(atan2(n.x,n.z)-street))<6*PI/180&&(p.x-lily[0])*n.x+(p.z-lily[1])*n.z>1.7)
// The bust looks back at the lily, its path leads there.
const front=garden(BUST.at[0]+sin(BUST.turn),BUST.at[1]+cos(BUST.turn)),bust=garden(...BUST.at),bearing=(atan2(front[0]-bust[0],-(front[1]-bust[1]))*180/PI+360)%360
assert(abs(bearing-331)<6,'bust '+bearing)
// Faces, normals and size.
let triangles=0,calls=0
root.traverse(o=>{if(!o.isMesh)return;calls++;const g=o.geometry,a=g.attributes.position,N=g.attributes.normal,q=g.index?.count??a.count;assert([...a.array,...N.array].every(Number.isFinite),o.name);triangles+=q/3*(o.count||1)})
const up=(name,k)=>{const o=root.getObjectByName(name),g=o.geometry,a=g.attributes.position;let bad=0;for(let i=0;i<g.index.count;i+=3){const [A,B,C]=[0,1,2].map(j=>new T.Vector3().fromBufferAttribute(a,g.index.getX(i+j)));if(B.sub(A).cross(C.sub(A)).y<0)bad++}assert.equal(bad,0,name+' looks down');return o}
const pave=up('Spomen-park · behaton');up('Bista · opločenje')
const area=r=>abs(r.reduce((s,[a,b],i)=>{const [c,d]=r[(i+1)%r.length];return s+a*d-c*b},0)/2)
assert(abs(pave.userData.area-PAVING.reduce((s,r)=>s+area(r),0))<.05,'paving has holes '+pave.userData.area)
// Outward sides of the closed stones: rays from the axis hit back faces only.
const body=new T.Group();for(const o of [...root.getObjectByName('Ljiljan · postament').children])body.add(o.clone())
body.updateMatrixWorld(true);const ray=new T.Raycaster()
for(let i=0;i<48;i++){const a=i*PI/24+.03;for(const [y,most] of [[.08,8],[.22,8],[.6,3],[1.2,3]]){ray.set(new T.Vector3(sin(a)*9,y,cos(a)*9),new T.Vector3(-sin(a),0,-cos(a)));const hit=ray.intersectObject(body,true)[0];assert(hit&&hit.distance<9&&hit.face.normal.dot(ray.ray.direction)<0,'open side '+a.toFixed(2)+' '+y)}}
ray.set(new T.Vector3(.2,5,.2),new T.Vector3(0,-1,0));assert(abs(5-ray.intersectObject(body,true)[0].distance-BODY[2])<.01)
// Heights of the drawn steps are the heights under the feet.
for(let i=0;i<900;i++){
 const u=-5+i%30/3,v=-6+Math.floor(i/30)/2.9;ray.set(new T.Vector3(u,.6,v),new T.Vector3(0,-1,0));ray.far=.9
 const hit=ray.intersectObject(body,true).find(h=>h.point.y<.5),h=parkHeight(u,v)-LIFT;ray.far=Infinity
 if(h>.05&&abs(u)>2.6)assert(hit&&abs(hit.point.y-h)<.02,'step '+u+' '+v+' '+h+' '+hit?.point.y)
}
assert.deepEqual(STEPS.map(s=>s[0]),[.16,.3,.43])
// Kerbs run along the paving, not over it; poles, bench and willow stand off the ways.
for(const [u,v] of [...FLAGS,WILLOW])assert(parkHeight(u,v)===0||hypot(u,v)>7)
assert(onBustPath(...loc(-5.2,4.6))&&!onPaving(...loc(-8,7.5)))
assert(KERBS.length===6&&seats.length===1)
// The halves of the lily: the right one half a metre higher, inside their rack.
assert(abs(HALVES[1].low-HALVES[0].low-.48)<.03&&HALVES.every(h=>h.low+HALF[0][1]<h.top))
assert(stone(0,20)&&triangles<60000&&calls<60,calls+' '+triangles)
prepareWalkCentre(D);assert(D.circles.some(c=>hypot(c[0]-bust[0],c[1]-bust[1])<.01))
console.log('PASS lily',{triangles:Math.round(triangles),calls,paving:+pave.userData.area.toFixed(1),bust:+bearing.toFixed(0)})
// Both source layers used to cross the red paths after trimming the map.
import {trimParkPaths,oldMemorialPath} from './park-paths.js'
import {openMouths} from './sidewalks.js'
trimParkPaths(D)
const old=JSON.parse(readFileSync('../Assets/Street/sidewalks.json'))
const interior=({points,tri})=>{
 let n=0
 for(let i=0;i<tri.length;i+=3){
  const x=3*tri[i],y=3*tri[i+1],z=3*tri[i+2]
  const coord=j=>(points[x+j]+points[y+j]+points[z+j])/300
  if(oldMemorialPath(coord(0),coord(1)))n++
 }
 return n
}
const count=interior(old)
assert(count>100&&interior(openMouths(old,D.walkMouths))===0,'concrete across park')
for(const [u,v] of [[-10,3.6],[6,-7.8],[12,.1]]){
 assert(oldMemorialPath(...garden(u,v)))
 assert(!parkHeight(u,v),'lawn replaced by obsolete walkway')
}
for(const [u,v] of [[-2.6,-18],[-3.5,-4.6],[-11,0],[24,1.7],[37,0],[0,34]]){
 assert.equal(parkHeight(u,v),LIFT)
 const [x,z]=garden(u,v)
 ray.set(new T.Vector3(x,ground(x,z)+1,z),new T.Vector3(0,-1,0))
 assert(Math.abs(ray.intersectObject(pave)[0].point.y-ground(x,z)-LIFT)<.015)
}
console.log('PASS replaced memorial walks',count)
import {groundHoles} from './ground-holes.js'
import {townSign} from './alije-1-data.js'
import {point as signAt} from './alije-data.js'
{
 const scene=new T.Scene()
 groundHoles({T,scene,D,mats:{path:new T.MeshBasicMaterial()}})
 const p=scene.getObjectByName('Popločanje · dopune').geometry.attributes.position
 for(let i=0;i<p.count;i+=3){
  const x=(p.getX(i)+p.getX(i+1)+p.getX(i+2))/3,z=(p.getZ(i)+p.getZ(i+1)+p.getZ(i+2))/3
  assert(!oldMemorialPath(x,z),'legacy raster overlaps memorial '+[x,z])
 }
 for(const side of [-1,1]){
  const {x,z}=signAt(townSign.m+side*townSign.len/2,townSign.off)
  const clearance=((z+434.18)*25.2-(x+36.72)*12.61)/Math.hypot(25.2,12.61)
  assert(clearance>.9+.175+1,'sign obstructs footpath '+[x,z])
 }
 console.log('PASS old concrete infills excluded and both ends of sign clear of path')
}
