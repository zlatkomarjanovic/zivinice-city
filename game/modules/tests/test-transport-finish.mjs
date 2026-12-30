// Run on the real parking, grade and decoded tiles. No browser needed.
import {readFileSync,existsSync} from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
import {bridges} from './bridges.js'
import {streetCut} from './highway.js'
import {parking} from './parking.js'
import {toWorld,toLocal} from './bingo-levels.js'
import {transportFinish,northBays,aisles} from './transport-finish.js'
import {unpack} from './engine/tile-worker.js'
import {districtEdits,divider} from './engine/district-edits.js'
import {forTile} from './engine/edit-tile.js'
const D=JSON.parse(readFileSync('../Assets/Street/world.json'))
const ground=(x,z)=>{
 const u=x/20+210,v=z/20+210,i=u|0,j=v|0,a=u-i,b=v-j,G=D.grid
 return streetCut(x,z)+(G[j][i]*(1-a)+G[j][i+1]*a)*(1-b)+(G[j+1][i]*(1-a)+G[j+1][i+1]*a)*b
}
const scene=new T.Scene(),span=bridges({T,scene,D,ground,tex:{}})
const mall=parking({T,scene,D,ground,tex:{},chunks:[]})
const start=scene.children.length
const transport=transportFinish({T,scene,D,ground:span.land,span,mall,tex:{}})
const walls=D.blocks.filter(([p,n])=>(n===835820898||!n)&&p[0][0]<-500).map(([p])=>p.map(q=>toLocal(...q)))
function check(u,v,r){
 const [x,z]=toWorld(u,v)
 assert(mall.paved(x,z)&&mall.headroom(x,z)>3&&mall.level(x,z)===.152,'missing floor '+[u,v])
 for(const p of walls){
  let inside=false
  for(let i=0,j=p.length-1;i<p.length;j=i++){
   const [a,b]=p[j],[c,d]=p[i]
   if(b>v!==d>v&&u<(c-a)*(v-b)/(d-b)+a)inside=!inside
   const t=Math.min(1,Math.max(0,((u-a)*(c-a)+(v-b)*(d-b))/((c-a)**2+(d-b)**2)))
   assert(Math.hypot(u-a-t*(c-a),v-b-t*(d-b))>=r,'clipped wall '+[u,v])
  }
  assert(!inside,'solid room '+[u,v])
 }
}
for(const [u,v] of northBays())check(u,v,.98)
const parked=mall.cars.map(([x,z])=>toLocal(x,z))
for(const v of aisles)for(let u=5.2;u<=58.4;u+=.3){
 check(u,v,1.09)
 for(const [a,b] of parked)assert(Math.hypot(u-a,v-b)>3.25,'car in aisle '+[u,v])
}
for(let v=aisles[0];v>=aisles.at(-1);v-=.3)check(58.45,v,1.09)
scene.updateMatrixWorld()
const ray=new T.Raycaster()
for(const v of aisles){
 const [x,z]=toWorld(6,v),[X,Z]=toWorld(58,v)
 ray.set(new T.Vector3(x,ground(x,z)+1.5,z),new T.Vector3(X-x,0,Z-z).normalize())
 ray.far=51
 const hit=ray.intersectObjects([mall.centre.root,...scene.children.slice(start)],true)
 assert(!hit.length,'physical obstruction at '+v+' by '+hit[0]?.object.name)
}
for(const o of scene.children.slice(start))o.traverse(m=>{
 if(!m.isMesh)return
 if(m.isInstancedMesh)assert(m.instanceMatrix.array.every(Number.isFinite))
 else if(m.name.includes(' / foot')||m.name.includes(' / road')){
  const n=m.geometry.attributes.normal
  for(let i=0;i<n.count;i++)assert(n.getY(i)>0,'fold in '+m.name)
 }
})
let previous=0,max=0
for(let d=0;d<27;d+=.25){
 const x=-141.57+1.96*Math.min(1,d/12),z=-834.65-d,h=span.land(x,z)
 if(d>0)max=Math.max(max,Math.abs(h-previous)*4)
 previous=h
 assert(Math.abs(span.land(x-2,z)-span.land(x+2,z))<.15,'lateral cliff at '+z)
}
assert(max<.085,'Bosanska grade '+max)
const pass=span.land(-144.9,-829.72),junction=span.land(-139.62,-858.68),limit=span.land(-160.62,-852.01)
assert(junction-pass>1&&junction-pass<1.65)
assert(limit-junction>1.3&&limit-junction<1.8)
scene.updateMatrixWorld(true)
const roof=new T.Raycaster(new T.Vector3(-144.9,pass+.20,-829.72),new T.Vector3(0,1,0)).intersectObjects(scene.children,true)[0]
assert(roof.distance>2.2&&roof.distance<2.8,'posted clearance '+roof.distance)
// Sample below the lower cross beams as well as the middle of the slab.
const ceiling=new T.Raycaster(new T.Vector3(),new T.Vector3(0,1,0),0,4)
let lowest=Infinity,hits=0
for(let d=-6;d<=6;d+=.5)for(let e=-1.5;e<=1.5;e+=.75){
 const x=-144.9-.567*d+.824*e,z=-829.72+.824*d+.567*e
 assert(!span.blocked(x,z,0),'lower lane blocked')
 ceiling.ray.origin.set(x,span.land(x,z)+.2,z)
 const hit=ceiling.intersectObjects(scene.children,true)[0]
 if(hit){hits++;lowest=Math.min(lowest,hit.distance)}
}
assert(hits>=90&&lowest>=2.2&&lowest<2.4,'beam height '+lowest)
assert(transport.paved(-144.9,-829.72)&&!transport.walkable(-144.9,-829.72))
assert(transport.walkable(-136.5,-849))
console.log('PASS new garage',northBays().length,'bays, 4 clear cross aisles, maximum Bosanska grade',max.toFixed(3))
const root='../Deliverables/Files/t/7631866ba58bb9ff/'
if(existsSync(root+'city.json')&&JSON.parse(readFileSync(root+'city.json')).source.hash===districtEdits.cook){
 for(let level=0;level<2;level++){
  let count=0
  for(const i of [-6,-5]){
   const bytes=readFileSync(root+level+'/'+i+'_-8.zt')
   // Isolate the divider so additional street fixes cannot mask a missed face.
   const plain=await unpack(bytes),cut=await unpack(bytes,{tris:[divider]})
   const tile=await unpack(bytes,forTile(districtEdits,{i,j:-8}))
   const indices=t=>t.wide?new Uint32Array(t.index):new Uint16Array(t.index)
   const a=indices(plain),b=indices(cut),c=indices(tile)
   for(let k=0;k<a.length;k+=3)if(a[k+1]!==b[k+1]||a[k+2]!==b[k+2]){
    assert(c[k]===c[k+1]&&c[k]===c[k+2],'divider face survived other cuts')
    count++
   }
  }
  assert.equal(count,level?4:36,'divider triangles removed')
  const t=await unpack(readFileSync(root+level+'/-2_-7.zt'),{limex:true})
  const p=new Uint16Array(t.vertex)
  let samples=0,grass=0,arm=0
  for(let k=0;k<p.length;k+=12){
   const x=t.base[0]+p[k]*t.step,z=t.base[2]+p[k+2]*t.step,y=t.base[1]+p[k+1]*t.stepY
   if((p[k+3]===259||p[k+3]===260||p[k+3]===395)&&z>=-835&&z<=-825&&Math.abs(x+141.57+.6761*(z+834.65))<4.5){
    grass++;assert(y<span.land(x,z)-.10,'grass in underpass '+[x,z])
   }
   if(p[k+3]!==121)continue
   const west=-139.62-x
   if(x> -172&&x< -142&&Math.abs(z+858.68-(west>16.94?6.3+.0911*(west-16.94):.3719*west))<2.2){
    arm++;assert(Math.abs(y-span.land(x,z)-.135)<.04,'Limex grade mismatch '+[x,z,y,span.land(x,z)])
   }
   if(z<-861||z>-836||Math.abs(x+141.57-1.96*Math.min(1,(-834.65-z)/12))>2.3)continue
   samples++;assert(Math.abs(y-span.land(x,z)-.136)<.027,'height mismatch at '+[x,z])
  }
  assert(arm>50&&grass>=(level?4:100));console.log({grass,arm,clearance:roof.distance,lowest});assert(samples>75);console.log('PASS tile level',level,'removed',count,'divider triangles, checked',samples,'Bosanska heights')
 }
}else console.warn('The 26 December production tiles were not available for geometry checks.')


import {lampMoves,moveBingoLights} from './bingo-lamps.js'
import {bingoCross} from './bingo-cross.js'
import {editTile} from './engine/edit-tile.js'
if(existsSync(root+'city.json')&&JSON.parse(readFileSync(root+'city.json')).source.hash===districtEdits.cook){
 const cross=bingoCross({T,scene,D,ground:span.land,tex:{},mats:{},chunks:[]})
 const rows=[],lamps=[],poles=[],solids=[]
 let total=0
 for(const j of [-9,-8]){
  const tile=await unpack(readFileSync(root+'0/-5_'+j+'.zt'))
  const changes=forTile(districtEdits,{i:-5,j})
  changes.rows=districtEdits.rows.filter(([,x,,z])=>x>=-674&&x<=-478&&z>=j*128-34&&z<=(j+1)*128+34)
  const originals=tile.sets.filter(s=>s.proto===154).map(s=>[s,s.matrix.slice()])
  const hits=editTile(tile,changes)
  total+=hits.rows
  for(const [set,old] of originals)for(let m=0;m<old.length;m+=12){
   const [x,y,z]=old.slice(m+9,m+12)
   const hit=lampMoves.some(([u,,v])=>Math.hypot(x-u,z-v)<.05)
   if(!hit){assert.deepEqual(old.slice(m,m+12),set.matrix.slice(m,m+12),'neighbour changed');continue}
   assert.equal(cross.height(x,z),.17,'old anchor in road')
   assert(set.matrix.slice(m,m+9).every(v=>v===0),'old pole still visible')
   rows.push([x,y,z,0,old[m+4]])
   lamps.push({M:new T.Matrix4().setPosition(x,y,z)})
   poles.push({x,z});solids.push([x,z])
  }
 }
 // Five street anchors in the current tiles. The separate splitter position
 // is only a classic candidate and not present as a cooked cobra post.
 assert.equal(total,5);assert.equal(rows.length,5)
 moveBingoLights({rows,lamps,poles,solids,ground:span.land})
 for(const list of [lamps,poles,solids,rows])assert.equal(list.length,4)
 for(const [x,y,z] of rows){
  assert(cross.isFootway(x,z))
  assert(Math.abs(y-span.land(x,z)-.28)<.02)
  assert(poles.some(p=>p.x===x&&p.z===z)&&solids.some(([a,b])=>x===a&&z===b))
  assert(lamps.some(l=>l.M.elements[12]===x&&l.M.elements[14]===z))
 }
 console.log('PASS Bingo lamps: five old road meshes gone, four relocated lights and matching colliders on footways')
}
