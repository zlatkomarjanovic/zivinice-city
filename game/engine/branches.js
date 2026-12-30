// Leaves whole branches of the scene out of a render call.
//
// three.js walks through every object of the scene for each picture, also through 6,000
// hidden pieces of the terrain and the 2,500 visible objects that stand behind the viewer
// or beside the picture. Half of the processor time of a frame that was not drawing went
// there. A direct child of the scene whose whole branch has stood still for a while gets
// one sphere around everything in it. When that lies outside of the picture three.js never
// hears of the branch. What it would have drawn stays the same: every object in the sphere
// would have been thrown out one by one.
//
//   const list=branches(scene,T,{visit})      used by world-transforms.js
//      visit(object)      brings the matrices of a branch up to date, true when something moved
//   list.walk()           at the start of a render call: matrices
//   list.arm(camera)      after scene.onBeforeRender: the next reading of scene.children, which
//                         is that of three's walk, gets the short list. Once.
//   list.near(objects)    hidden pieces that only one place shows (chunks of app.js): they are
//                         looked at after list.shown() and otherwise a few at a time
//   list.stats
//
// Never left out: lights, skinned figures, sprites, objects that turn off culling, objects
// with their own updateMatrixWorld. Instanced sets that are written again are found by their
// version numbers and stay in for good. A branch out of the picture is still visited every
// eighth frame, so whatever starts to move there is found. A root that moves or is shown
// again is seen at once.
//
// A branch in the picture that stands still is a flat list of its parts with their spheres
// (flatten): only the parts in the picture are sent, one by one, and three.js does not walk
// through the rest. It is visited every fourth frame. What is shown, hidden, added or taken
// out in it is seen at once, because the list looks at every part it passes.
//
// In the streamed town most of the classic objects are in the tiles. identity.js takes them
// off every layer but leaves them visible, so three.js went on visiting thousands of things
// that it can never draw. A child of the scene in which every mesh is cooked therefore rests:
// it is not touched at all. AGAIN pictures later at most it is looked at once more, in case
// something was added to it or the classic town was given back.
const CALM=45,SLICE=8,NEAR=4,ROOM=.6,AGAIN=48
export function branches(scene,T,{visit,native=T.Object3D.prototype.updateMatrixWorld}){
 // kept, shown, hidden and resting hold the states (s.o is the object), which lie closer together in memory.
 let real=scene.children,armed=null,begun=false,walks=0,stale=true,kept=[],pieces=new Set(),nearby=[],reshow=false,shown=[],hidden=[],turn=0,left=0,resting=[],at=0,probe=0,fresh=0,rests=true
 const stats={roots:0,resting:0,sent:0,calm:0,wild:0,skipped:0,bounds:0,visits:0,parts:0,flat:0}
 const frustum=new T.Frustum(),clip=new T.Matrix4(),ball=new T.Sphere(),box=new T.Box3(),bit=new T.Box3(),P=new Float64Array(24)
 Object.defineProperty(scene,'children',{configurable:true,enumerable:true,set(v){real=v;stale=true},get(){if(armed){const l=armed;armed=null;return l}return real}})
 for(const k of ['add','remove','clear']){const f=scene[k];scene[k]=function(...a){stale=true;return f.apply(this,a)}}
 const state=o=>o.zvBranch||(o.zvBranch={o,seen:-1,on:-1,x:0,y:0,z:0,calm:0,bound:null,flat:null,kids:0,sum:0,turns:0,idle:0,wild:0,out:false,never:false,rest:false})
 // Every mesh of it is in the tiles, and nothing else in it needs its place every picture.
 function part(n){
  if(n.isMesh||n.isLine||n.isPoints||n.isSprite){if(n.layers.mask!==0||n.userData.cooked===undefined)return 0;some=true}
  if(n.isLight||n.isBone||n.isCamera||n.updateMatrixWorld!==native)return 0
  const c=n.children;for(let i=0;i<c.length;i++)if(!part(c[i]))return 0
  return 1
 }
 let some=false
 function cooked(o){some=false;return part(o)===1&&some}
 // Nothing to draw in the picture itself: the parked casters of fleet.js show their
 // triangles to the shadow maps only, and an instanced set may have no rows here.
 const empty=o=>(o.isInstancedMesh&&o.count===0||o.isMesh&&o.geometry.drawRange.count===0)&&!o.children.length&&!Object.hasOwn(o,'onBeforeRender')&&!Object.hasOwn(o,'onAfterRender')
 function rest(s){if(s.rest)return;s.rest=true;s.bound=s.flat=null;s.calm=0;resting.push(s);fresh++}
 // A number that changes when somebody writes new instances or corners.
 function sum(o){
  let n=0
  if(o.geometry){const g=o.geometry;n=g.id*31+(g.attributes.position?.version||0);if(o.isInstancedMesh)n+=o.instanceMatrix.version*7+o.count*3}
  for(const c of o.children)n=n*1.0000001+sum(c)+1
  return n
 }
 function fits(o){
  if(o.isLight||o.isSkinnedMesh||o.isSprite||o.isBatchedMesh||o.isBone||o.isCamera||o.updateMatrixWorld!==native)return false
  if((o.isMesh||o.isLine||o.isPoints)&&(o.frustumCulled===false||o.isInstancedMesh&&o.instanceMatrix.usage!==T.StaticDrawUsage))return false
  for(const c of o.children)if(!fits(c))return false
  return true
 }
 const drawable=o=>o.isMesh||o.isLine||o.isPoints
 function sphere(o){
  if(o.isInstancedMesh){if(o.boundingSphere===null)o.computeBoundingSphere();ball.copy(o.boundingSphere)}
  else{const g=o.geometry;if(g.boundingSphere===null)g.computeBoundingSphere();ball.copy(g.boundingSphere)}
  return ball.radius>=0?ball.applyMatrix4(o.matrixWorld):null
 }
 function gather(o){
  if(drawable(o)&&sphere(o)){ball.getBoundingBox(bit);box.union(bit)}
  for(const c of o.children)gather(c)
 }
 // The parts of a branch in the order of three's walk. kind 0: a group, skip leads behind it.
 // 1: something to draw without children. 2: sent as a whole (levels, meshes with children).
 // Null when it is not worth it, or when a group has an order of its own.
 function flatten(o){
  const nodes=[],kind=[],skip=[],kids=[],up=[],balls=[],made=[];let ordered=false
  const go=n=>{
   const i=nodes.length;nodes.push(n);up.push(n.parent);kids.push(n.children.length);made.push(null)
   if(n.isGroup&&n.renderOrder!==0)ordered=true
   if(drawable(n)&&!n.children.length&&!n.isLOD){
    kind.push(1);skip.push(i+1);made[i]=n.geometry
    if(sphere(n))balls.push(ball.center.x,ball.center.y,ball.center.z,-ball.radius-.01);else balls.push(0,0,0,1e9)
    return
   }
   balls.push(0,0,0,0)
   if(drawable(n)||n.isLOD){kind.push(2);skip.push(i+1);return}
   kind.push(0);skip.push(0);for(const c of n.children)go(c);skip[i]=nodes.length
  }
  go(o)
  return ordered||nodes.length<3?null:{nodes,up,made,kids:Int32Array.from(kids),kind:Uint8Array.from(kind),skip:Int32Array.from(skip),balls:Float64Array.from(balls)}
 }
 // Sends what the picture shows of a branch, false when it is not what it was.
 function spread(f,out){
  const {nodes,up,made,kids,kind,skip,balls}=f,from=out.length
  for(let i=0;i<nodes.length;){
   const n=nodes[i]
   if(i&&n.parent!==up[i]){out.length=from;return false}
   if(!n.visible){i=skip[i];continue}
   const k=kind[i]
   if(k===0){if(n.children.length!==kids[i]){out.length=from;return false}i++;continue}
   if(k===1){
    if(n.geometry!==made[i]){out.length=from;return false}
    const o=i*4,x=balls[o],y=balls[o+1],z=balls[o+2],r=balls[o+3];let inside=true
    for(let p=0;p<24;p+=4)if(P[p]*x+P[p+1]*y+P[p+2]*z+P[p+3]<r){inside=false;break}
    if(!inside||n.layers.mask===0){i++;continue}
   }
   out.push(n);i++
  }
  return true
 }
 function enclose(o,s){
  if(!fits(o)){s.never=true;return}
  // Hidden parts too: when they are shown they may not be missing.
  if(o.children.length)o.updateMatrixWorld(true)
  s.kids=o.children.length;box.makeEmpty();gather(o);stats.bounds++
  if(box.isEmpty()||!Number.isFinite(box.min.x+box.max.x+box.min.z+box.max.z)){s.never=true;return}
  if(o.children.length)s.bound=box.getBoundingSphere(new T.Sphere());else{sphere(o);s.bound=ball.clone()}
  s.bound.radius+=ROOM;s.sum=sum(o);s.flat=o.children.length?flatten(o):null
 }
 function wake(s){s.bound=s.flat=null;s.calm=0}
 function look(o,s){
  s.seen=walks;stats.visits++
  if(visit(o)){wake(s);return}
  if(s.never){if(rests&&++s.calm>=CALM){s.calm=0;if(cooked(o))rest(s)}return}
  if(s.bound){
   if(o.children.length!==s.kids)wake(s)
   else if((s.out||(++s.turns&3)===0)&&sum(o)!==s.sum){wake(s);if(++s.wild>2)s.never=true}
   else if(rests&&(++s.idle&7)===0&&cooked(o))rest(s)
  }else if(++s.calm>=CALM&&left>0){left--;if(rests&&cooked(o))rest(s);else enclose(o,s)}
 }
 // The tile pass has already tagged all replaced meshes. Classify them
 // once before the camera sweep. The live budget is six roots per frame.
 function prime(){
  if(!rests)return
  for(const o of real){
   const s=state(o)
   if(!s.rest&&cooked(o))rest(s)
  }
  stale=true
 }
 // Repartition pieces only after a change in membership or visibility.
 function sort(){
  stale=false;fresh=0;kept.length=nearby.length=resting.length=0
  for(const o of real){
   const s=state(o)
   if(s.rest)resting.push(s)
   else if(pieces.has(o))nearby.push(s)
   else kept.push(s)
  }
  partition()
  stats.roots=real.length
 }
 // Crossing a district changes visibility, not membership or the order of the scene.
 function partition(){
  reshow=false
  shown.length=hidden.length=0
  for(let i=0;i<nearby.length;i++){
   const s=nearby[i]
   if(!s.rest)(s.o.visible?shown:hidden).push(s)
  }
 }
 function walk(){
  armed=null;begun=true;walks++;left=6;stats.visits=0
  if(stale)sort()
  else if(reshow)partition()
  else for(let k=Math.ceil(hidden.length/64);k-->0;){const s=hidden[turn=(turn+1)%hidden.length];if(s.o.visible){hidden.splice(turn,1);shown.push(s);if(!hidden.length)break}}
  if(rests)settle()
  each(kept);each(shown)
 }
 // Some of the resting ones are asked again, some of the hidden ones may rest as well.
 function settle(){
  for(let k=Math.ceil(resting.length/AGAIN);k-->0;){
   const s=resting[at=(at+1)%resting.length],o=s.o
   if(!cooked(o)){s.rest=false;stale=true}else if(o.visible)visit(o)
  }
  for(let k=Math.min(24,kept.length);k-->0;){const s=kept[probe=(probe+1)%kept.length];if(!s.o.visible&&cooked(s.o))rest(s)}
  if(fresh>40||fresh&&walks%60===0||stale)sort()
  stats.resting=resting.length
 }
 function each(list){
  for(let i=0;i<list.length;i++){
   const s=list[i],o=s.o;if(!o.visible||s.rest)continue
   // Shown again, moved, or with other children: looked at now. Deeper changes wait their turn.
   const p=o.position,same=s.on===walks-1&&p.x===s.x&&p.y===s.y&&p.z===s.z
   s.on=walks
   if(same){if(s.bound&&(walks+i)%(s.out?SLICE:NEAR)&&o.children.length===s.kids)continue}
   else{s.x=p.x;s.y=p.y;s.z=p.z}
   look(o,s)
  }
 }
 function pick(list,out){
  for(let i=0;i<list.length;i++){
   const s=list[i];if(s.rest)continue
   const b=s.bound,o=s.o
   if(!o.visible)continue
   if(b){
    const c=b.center,x=c.x,y=c.y,z=c.z,r=-b.radius,was=s.out;let off=false
    for(let p=0;p<24;p+=4)if(P[p]*x+P[p+1]*y+P[p+2]*z+P[p+3]<r){off=true;break}
    stats.calm++;s.out=off
    if(off||rests&&empty(o))continue
    // It was not visited on this walk, or it was shown a moment ago.
    if(s.seen!==walks&&(was||s.on!==walks))look(o,s)
    if(s.flat){if(spread(s.flat,out)){stats.flat++;continue}wake(s)}
   }else{
    // Its program is there (gate.js has let it through), so nothing needs it without rows.
    if(rests&&o.zvPassed&&empty(o)){if(s.seen!==walks)look(o,s);continue}
    if(s.seen!==walks)look(o,s)
   }
   out.push(o)
  }
 }
 function arm(camera){
  if(!begun)return
  begun=false
  if(!camera||camera.isArrayCamera){return}
  frustum.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),camera.coordinateSystem,camera.reversedDepth)
  for(let k=0;k<6;k++){const p=frustum.planes[k],n=p.normal;P[k*4]=n.x;P[k*4+1]=n.y;P[k*4+2]=n.z;P[k*4+3]=p.constant}
  const out=[];stats.calm=stats.flat=0
  pick(kept,out);pick(shown,out)
  stats.sent=out.length;armed=out
 }
 return {walk,arm,prime,stats,near(list){pieces=new Set(list);stale=true},shown(){reshow=true},off(){armed=null},
  // For comparisons: false wakes everything up.
  rest(on){rests=on;if(!on)for(const s of resting)s.rest=false;stale=true}}
}
