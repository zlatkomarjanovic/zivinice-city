import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
import {schools,prepareSchools} from './schools.js'
import {prepareWalkSchool} from './walk-school.js'
import {place,inside} from './school-kit.js'
import {approach,approachHeight} from './school-approach.js'
import {oskova} from './mobility.js'
import {streetCut} from './highway.js'
const D=JSON.parse(readFileSync('../Assets/Street/world.json'))
const ground=(x,z)=>{
 const u=x/20+210,v=z/20+210,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j
 const row=k=>(1-a)*D.grid[k][i]+a*D.grid[k][i+1]
 return (1-b)*row(j)+b*row(j+1)+oskova(x,z)+streetCut(x,z)
}
globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},fillText(){},strokeRect(){},clearRect(){}})})}
prepareSchools(D);prepareWalkSchool(D)
const scene=new T.Scene(),campus=schools({D,T,scene,ground,chunks:[],tex:{},mats:{}})
scene.updateMatrixWorld(true)
const live=scene.getObjectByName('Mješovita · prilaz i parking')
assert(live.userData.live&&live.children.every(m=>m.geometry.attributes.position.array.every(Number.isFinite)))
const obstacles=D.blocks.filter(([p,id])=>!D.openSites.includes(id)&&p.some(([x,z])=>x>98&&x<180&&z>-122&&z<-40))
const paving=[]
scene.traverse(o=>{
 if(o.isMesh&&!o.isInstancedMesh&&[live.name,'Mješovita srednja škola','Balon sala i parkinzi srednjih škola'].includes(o.parent.name))paving.push(o)
})
let samples=0
function check(path,width){
 for(const side of [-1,0,1]){
  let prev
  for(let i=1;i<path.length;i++){
   const [a,b]=path[i-1],[c,d]=path[i],length=Math.hypot(c-a,d-b),n=Math.ceil(length/.14)
   for(let j=0;j<=n;j++){
    const s=a+(c-a)*j/n-(d-b)/length*side*width,t=b+(d-b)*j/n+(c-a)/length*side*width
    const [x,z]=place(approach,s,t),h=campus.height(x,z),y=ground(x,z)
    assert(campus.paved(x,z)&&h>0,'not walkable at '+[s,t])
    const ray=new T.Raycaster(new T.Vector3(x,y+.42,z),new T.Vector3(0,-1,0),0,.31)
    const p=ray.intersectObjects(paving,false).find(hit=>Math.abs(hit.point.y-y-h)<.051)
    assert(p,'unmeshed '+[s,t])
    if(prev!==undefined)assert(Math.abs(p.point.y-prev)<.11,'step '+[s,t])
    prev=p.point.y
    if(approachHeight(x,z)>0)assert(ray.intersectObject(live,true).length,'missing live surface at '+[s,t])
    for(const [geom,id] of obstacles)assert(!inside(geom,x,z),'blocked by '+id+' at '+[s,t])
    for(const [cx,cz,r] of campus.cars){
     const dx=cx-x,dz=cz-z
     if(Math.abs(dx)>4||Math.abs(dz)>4)continue
     assert(Math.abs(dx*Math.cos(r)-dz*Math.sin(r))>1.02||Math.abs(dx*Math.sin(r)+dz*Math.cos(r))>2.52,'parked on access '+[s,t])
    }
    samples++
   }
  }
 }
}
check([[1.93,-1.43],[1.9,2.25],[-2,12.3],[-3.46,25],[-4.45,33.6],[-6.6,37.5],[-6.7,52.5]],.65)
check([[-1.2,-3.8],[-1.2,2],[-2.5,6.1],[-6.8,8.85],[-24.2,8.85]],1.06)
check([[-22.67,39.36],[-23.22,31.24],[-20.56,28.8],[-4.86,28.8]],.5)
console.log('PASS MSŠ gate, footpath, parking and plaza',samples,'samples')
