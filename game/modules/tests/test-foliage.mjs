import * as T from 'three'
import assert from 'node:assert/strict'
import {nature} from './nature.js'
import {readParish} from './parish-assets.mjs'
import {garden} from './garden.js'
import {forest} from './forest.js'
import {readTree} from './tree-raster.mjs'
import {readFileSync,readdirSync} from 'node:fs'

const assets=await readParish(T)
const compile=(m,lib)=>{
 const shader={...T.ShaderLib[lib],uniforms:{}}
 m.onBeforeCompile(shader)
 for(const k of ['vertexShader','fragmentShader']){
  assert(shader[k].includes('void main() {'))
  assert(!shader[k].includes('\\n'))
  assert(!shader[k].includes('undefined'))
  // A preprocessor line after code on the same line breaks the shader.
  assert(!/[^\s][^\n]*#(include|define|if|endif|else)/.test(shader[k].replace(/\/\/[^\n]*/g,'')),k)
 }
 return shader
}
const elevation=(x,z)=>x*.025+z*.02
const eye=(x,y,z,yaw)=>{const c=new T.PerspectiveCamera(62,16/9,.1,3000);c.position.set(x,y,z);c.rotation.y=-yaw;c.updateMatrixWorld();return c}

// ---- lawn -----------------------------------------------------------------
{
 const lay=()=>{
  const scene=new T.Scene();scene.userData.surfaceTime={value:0}
  const update=nature(scene,{},elevation,(x,z)=>x< -5,(x,z)=>z>=0),cam=eye(0,1.7,0,Math.PI)
  for(let i=0;i<=900;i++){update(i/30,0,0,false);scene.userData.lawnView(cam)}
  return {scene,update,cam,root:scene.getObjectByName('nature')}
 }
 const {root,update,cam,scene}=lay(),twin=lay().root
 assert.equal(root.children.length,4)
 let triangles=0
 for(const [k,m] of root.children.entries()){
  const g=m.geometry,at=g.attributes.aAt
  compile(m.material,'lambert')
  assert(g.index.array.every(i=>i<g.attributes.position.count))
  assert(m.visible&&g.instanceCount>0&&g.instanceCount<at.count,m.name)
  triangles+=g.instanceCount*g.index.count/3
  for(let j=0;j<g.instanceCount;j++){
   const x=at.getX(j),z=at.getZ(j)
   assert(x>=-5.001&&z>=-.001,m.name)
   assert(Math.abs(at.getY(j)-elevation(x,z))<.03)
  }
  // The same lawn for every visitor.
  assert.deepEqual(at.array.slice(0,400),twin.children[k].geometry.attributes.aAt.array.slice(0,400))
 }
 assert(triangles<250e3,'lawn '+triangles)
 const before=root.children[0].geometry.instanceCount
 // Turned away from the lawn: next to nothing is drawn.
 scene.userData.lawnView(eye(0,1.7,-14,0));assert(root.children[0].geometry.instanceCount<before*.35)
 update(8,0,0,true,34);assert(root.children.every(m=>!m.visible))
 for(let i=0;i<60;i++){update(9+i/30,0,0,false);scene.userData.lawnView(cam)}
 assert(root.children[0].visible)
 if(process.argv.includes('--time'))console.log(root.children.map(m=>m.name+' '+m.geometry.instanceCount+' '+Math.round(m.geometry.instanceCount*m.geometry.index.count/3e3)+'k').join(', '))
 console.log('PASS lawn, '+Math.round(triangles/1e3)+' k triangles, mask, ground, view culling, flight, deterministic')
}

// ---- trees ----------------------------------------------------------------
{
 // The real kit without its pictures.
 const pixels=()=>({width:4,height:4,close(){}})
 globalThis.document={createElement:()=>({getContext:()=>({clearRect(){},drawImage(){},getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)})})})}
 const folder=process.env.TREE_KIT||'../Assets/Kit/',models=new Map()
 const file=readFileSync(folder+'tree_atlas.glb'),doc=JSON.parse(file.toString('utf8',20,20+file.readUInt32LE(12)))
 const sheet=new T.Group();Object.assign(sheet.userData,doc.scenes[0].extras)
 for(const m of doc.materials){const o=new T.Mesh(new T.BufferGeometry(),new T.MeshBasicMaterial({map:new T.Texture(pixels())}));o.material.name=m.name;sheet.add(o)}
 models.set('tree_atlas',{scene:sheet,levels:[]})
 for(const n of readdirSync(folder).filter(f=>/^tree_.*\.glb$/.test(f)&&!/atlas/.test(f))){
  const scene=new T.Group(),levels=[0,1].map(l=>{
   const t=readTree(folder+n,l),g=new T.BufferGeometry(),level=new T.Group()
   for(const [k,a,s,norm] of [['position',t.pos,3],['normal',t.nor,3],['uv',t.uv,2],['_crown',t.crown,4,true],['_wind',t.wind,4,true]])g.setAttribute(k,new T.BufferAttribute(a,s,!!norm))
   g.setIndex(new T.BufferAttribute(t.idx,1));g.computeBoundingSphere()
   const m=new T.Mesh(g,new T.MeshStandardMaterial());m.material.name='leaf_tree';level.add(m);scene.add(level);return level
  })
  models.set(n.slice(0,-4),{scene,levels})
 }
 const kit={models,fields:[],has:n=>models.has(n),names:()=>[...models.keys()],lods:()=>2,meshes:(n,l)=>[{geometry:models.get(n).levels[l].children[0].geometry}]}
 assert(Object.keys(sheet.userData.cards.trees).every(n=>models.has(n)),'every card has a model')
 const scene=new T.Scene(),city={T,kit,scene,ground:elevation};scene.userData.surfaceTime={value:0}
 const trees=[];for(let i=0;i<1200;i++)trees.push([(i%40-20)*9+3000,(Math.floor(i/40)-15)*9,4+i%11])
 const woods=[];for(let i=0;i<900;i++)woods.push([3400+(i%30)*8,(Math.floor(i/30)-15)*8,12])
 // An avenue that another module placed with kit.field.
 const group=new T.Group();group.position.set(3000,0,6);group.add(new T.Object3D())
 const cell={matrices:[new T.Matrix4().makeRotationY(1).setPosition(4.5,3,-1.5),new T.Matrix4().makeScale(0,0,0)]}
 // The survey also has a generic tree one metre beside the avenue: only one may stand.
 trees.push([3005.4,4.6,9])
 kit.fields.push({name:'tree_linden_a',group,cells:new Map([[0,cell]]),update(){throw Error('retired')}})
 const wood=forest(city,{trees,woods})
 assert(wood.species.length>=16)
 wood.update(3000,0);wood.submit(eye(3000,76.7,0,0))
 for(let i=0;i<50;i++)wood.update(3000,0)
 kit.fields[0].update();assert.equal(group.children.length,0)
 const root=scene.getObjectByName('Drveće'),cards=root.children.filter(m=>m.name==='Tree cards')
 const planted=cards.reduce((n,m)=>n+m.geometry.instanceCount,0)
 assert.equal(planted,1200+1800+1)
 for(const m of cards){
  assert(m.userData.farCaster&&!m.castShadow&&m.customDepthMaterial)
  for(const a of ['aPos','aForm','aTint'])assert.equal(m.geometry.attributes[a].count,m.geometry.instanceCount)
  assert(m.geometry.attributes.aPos.array.every(Number.isFinite))
 }
 const near=root.children.filter(m=>/^Trees /.test(m.name)),shade=root.children.filter(m=>/^Tree shadows /.test(m.name))
 assert(near.length>5&&wood.stats.seen>10&&wood.stats.seen<wood.stats.near)
 assert(near.every(m=>!m.castShadow&&m.count<=m.instanceMatrix.count))
 const cam=eye(0,0,0,0)
 assert(shade.length&&shade.every(m=>m.castShadow&&m.userData.farCaster&&!cam.layers.test(m.layers)))
 const drawn=near.reduce((n,m)=>n+m.count*m.geometry.index.count/3,0)
 // Turning around shows other trees, the pools do not grow without need.
 wood.submit(eye(3000,76.7,0,2));assert(wood.stats.seen>0)
 // In the air the cards throw all the shadows.
 wood.update(3000,0,80,true);assert(cards.every(m=>m.castShadow))
 compile(near[0].material,'lambert');compile(cards[0].material,'lambert');compile(cards[0].customDepthMaterial,'depth');compile(shade[0].customDepthMaterial,'depth')
 // A garden tree arrives once, however often its street is furnished again.
 const garden=scene.userData.plantTree
 assert.equal(garden('tree_apple_a',3012,0,14,1,.9),true);assert.equal(garden('tree_apple_a',3012,0,14,1,.9),true);assert.equal(garden('tree_unknown',9,0,9,0,1),false)
 const t0=performance.now();wood.update(3000,0);const spent=performance.now()-t0
 assert.equal(root.children.filter(m=>m.name==='Tree cards').reduce((n,m)=>n+m.geometry.instanceCount,0),planted+1)
 assert.equal(wood.gardens().length,1);assert.equal(wood.gardens()[0].rows.length,9)
 assert.ok(spent<60,'planting one garden took '+spent.toFixed(1)+' ms')
 if(process.argv.includes('--time'))console.log('one garden tree joined its tile in '+spent.toFixed(1)+' ms')
 const list=wood.placements(),total=list.reduce((n,g)=>n+g.n,0)
 assert.equal(total,3000)
 for(const g of list){assert.equal(g.m.length,g.n*16);assert.equal(g.col.length,g.n*3);assert(models.has(g.model))}
 console.log('PASS trees, '+planted+' planted, '+near.length+' near pools, '+Math.round(drawn/1e3)+' k triangles, cards, shadows, adoption, cook')
 delete globalThis.document
}

const court=new T.Group()
garden({T,court,assets,groundAt:elevation,orchard:[[0,0,9],[5,5,8]]})
assert(compile(court.getObjectByName('Lipa · krošnja').material,'standard').fragmentShader.includes('vec3 transmitted('))
console.log('PASS courtyard trees')
import {bankLeaves,meadowColour} from './riparian.js'
const riverScene=new T.Scene(),bough=bankLeaves(T,riverScene,assets.garden,{value:0})
for(let i=0;i<301;i++)bough.origins.push({x:i*.12,y:.8,z:.2,h:1.258})
bough.update(0,0,0)
assert(bough.mesh.visible&&bough.mesh.count===256)
assert(bough.mesh.instanceMatrix.array.every(Number.isFinite))
assert(compile(bough.mesh.material,'lambert').vertexShader.includes('riverClock'))
const meadow=new T.MeshLambertMaterial({map:assets.garden})
meadowColour(meadow)
assert(compile(meadow,'lambert').fragmentShader.includes('diagonal=mat2'))
bough.update(0,0,230)
assert.equal(bough.mesh.visible,false)
bough.update(580,140,0)
assert.equal(bough.mesh.visible,false)
bough.update(0,0,0)
assert.equal(bough.mesh.visible,true)
console.log('PASS streambank leaves, capacity, wind, near and aerial LOD')
