// Sun shadow windows and the shader edits, without a graphics card.
import assert from 'node:assert/strict'
import * as T from 'three'
import {shadowBuckets,jumpScan,depthLayer,patchChunks,sunWindow,sunMatrix,drift,onWindow,cellRects,fewRects,airScale,sunUniforms,bothSides,thinIndex} from './cascade.js'
import {actorShadow} from './actor-shadow.js'

let n=0
const test=(name,f)=>{f();n++;console.log('ok '+name)}
const dir=new T.Vector3(.52,.61,-.48).normalize(),mapped=(w,p)=>new T.Vector3().copy(p).applyMatrix4(sunMatrix(w,new T.Matrix4()))

test('flying beyond a map scans once per jump and again at a new destination',()=>{
 const scan=jumpScan(),aim=new T.Vector3(2,1,5)
 assert.ok(scan(true,aim,40))
 for(let k=0;k<60;k++){aim.x+=.2;assert.equal(scan(true,aim,40),false)}
 aim.z+=80;assert.ok(scan(true,aim,40))
 assert.equal(scan(false,aim,40),false)
 assert.ok(scan(true,aim,40))
})
test('static broad phase matches a full census across flight, streaming and moving assemblies',()=>{
 const all=new Set(),index=shadowBuckets(all)
 function add(r){all.add(r);index.add(r)}
 function remove(r){all.delete(r);index.remove(r)}
 const rows=[]
 for(let k=0;k<900;k++){
  const r={o:{castShadow:k%3!==0},far:k%13===0,wide:k%47===0,mover:k%31===0,
   key:k%17,size:k%4?.05:12,proxy:k,
   box:[k*71%1637-820,k*5%170-25,k*43%2141-990,k%7+1,k%22,k%29===0?150:4]}
  rows.push(r);add(r)
 }
 function verify(){
  for(const light of [dir,new T.Vector3(.02,.021,.99),new T.Vector3(0,1,0)])for(const scale of [1,8,64])for(let i=0;i<4;i++){
   const w=sunWindow(i,light,63.95,3,-63.95,{scale})
   const expected=[...all].filter(r=>!r.mover&&(r.far?w.i>1||r.o.castShadow:w.i===0||r.size>w.texel*1.2)&&(r.wide||onWindow(w,r.box)))
   assert.deepEqual(index.gather(w),expected.sort((a,b)=>a.key-b.key).map(r=>r.proxy))
  }
 }
 verify()
 for(let k=0;k<rows.length;k+=3){
  const r=rows[k];remove(r)
  if(k%2)continue
  r.mover=!r.mover;r.wide=!r.wide;r.box=[64,5,-64,80,11,75];add(r)
 }
 verify()
 for(const r of all)remove(r)
 verify()
})
test('all eight physical layers keep distinct static and sampled slots',()=>{
 assert.deepEqual(depthLayer,[-1,-1,0,1,-1,2,3,4])
 for(const k of [2,3,5,6,7]){
  const m=sunMatrix(sunWindow(0,dir,0,0,0),new T.Matrix4(),null,depthLayer[k]+.5)
  assert.equal(Math.floor(m.elements[3]),depthLayer[k])
 }
})

test('the map matrix agrees with the camera that draws the map',()=>{
 for(let i=0;i<4;i++){
  const w=sunWindow(i,dir,-127.77,.4,-707.86),c=new T.OrthographicCamera(-w.half,w.half,w.half,-w.half,0,w.R)
  c.updateProjectionMatrix()
  c.matrixWorld.makeBasis(w.right,w.up,w.dir).setPosition(new T.Vector3().addScaledVector(w.right,w.a).addScaledVector(w.up,w.b).addScaledVector(w.dir,w.c+w.R/2))
  c.matrixWorldInverse.copy(c.matrixWorld).invert()
  for(const p of [[-127.77,0,-707.86],[-125,3,-701],[-130,9,-712]]){
   const v=new T.Vector3(...p),ndc=v.clone().applyMatrix4(c.matrixWorldInverse).applyMatrix4(c.projectionMatrix).multiplyScalar(.5).addScalar(.5),m=mapped(w,v)
   assert.ok(ndc.distanceTo(m)<1e-9,i+' '+ndc.toArray()+' '+m.toArray())
  }
 }
})
test('nearer to the sun is a smaller depth, in metres of the range',()=>{
 const w=sunWindow(1,dir,0,0,0),a=mapped(w,new T.Vector3()),b=mapped(w,new T.Vector3().addScaledVector(dir,10))
 assert.ok(Math.abs((a.z-b.z)*w.R-10)<1e-9)
})
test('four windows, 9 mm to 90 cm per texel, each inside the next',()=>{
 const w=[0,1,2,3].map(i=>sunWindow(i,dir,0,0,0))
 assert.ok(w[0].texel<.01&&w[1].texel<.04&&w[2].texel<.19&&w[3].texel<.91)
 for(let i=1;i<4;i++)assert.ok(w[i].half>w[i-1].half*4)
 for(const v of w)assert.ok(v.R>=1542&&v.R>=v.W)
})
test('windows stay on the grid of their texels while the viewer walks',()=>{
 const p=new T.Vector3(3.3,1.1,-7.7)
 for(let i=0;i<4;i++){
  const first=mapped(sunWindow(i,dir,0,0,0),p)
  for(let k=1;k<60;k++){
   const w=sunWindow(i,dir,k*.137,k*.01,-k*.211),q=mapped(w,p),shift=[(q.x-first.x)*w.texels,(q.y-first.y)*w.texels]
   for(const s of shift)assert.ok(Math.abs(s-Math.round(s))<1e-4,'cascade '+i+' moved by '+s+' texels')
  }
 }
})
test('camera relative matrix gives the same place',()=>{
 const w=sunWindow(0,dir,1210,9,-2280),eye=new T.Vector3(1207.4,10.9,-2283),p=new T.Vector3(1211,9.2,-2279)
 const m=sunMatrix(w,new T.Matrix4(),eye,6,1.5),e=m.elements,r=p.clone().sub(eye)
 const got=[0,1,2].map(k=>e[k]*r.x+e[4+k]*r.y+e[8+k]*r.z+e[12+k]),want=mapped(w,p).toArray()
 got.forEach((v,k)=>assert.ok(Math.abs(v-want[k])<1e-9))
 assert.deepEqual([e[3],e[7],e[11],e[15]],[6,w.W,w.R,1.5])
})
test('a low, a high and a vertical sun',()=>{
 for(const d of [[.99,.05,.1],[.1,.99,0],[0,1,0]]){
  const w=sunWindow(2,new T.Vector3(...d),5,1,5)
  for(const v of [w.right,w.up,w.dir])assert.ok(Math.abs(v.length()-1)<1e-9)
  assert.ok(new T.Vector3().crossVectors(w.right,w.up).distanceTo(w.dir)<1e-9)
 }
})
test('drift and boxes',()=>{
 const w=sunWindow(0,dir,10,0,10)
 assert.ok(drift(w,10,0,10)<.01)
 const p=new T.Vector3(10,0,10).addScaledVector(w.right,4.75)
 assert.ok(Math.abs(drift(w,p.x,p.y,p.z)-.5)<.01)
 assert.ok(onWindow(w,[10,0,10,.1,.1,.1]))
 // A tower far away towards the sun still falls on the map.
 const far=new T.Vector3(10,0,10).addScaledVector(dir,300)
 assert.ok(onWindow(w,[far.x,far.y,far.z,1,1,1]))
 assert.ok(!onWindow(w,[60,0,60,1,1,1])&&onWindow(w,[60,0,60,60,1,60]))
})
test('touched cells become few rectangles that cover them exactly',()=>{
 const cells=new Uint8Array(1024);let seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647
 for(let k=0;k<9;k++){const x=Math.floor(rnd()*28),y=Math.floor(rnd()*28);for(let j=0;j<4;j++)for(let i=0;i<4;i++)cells[(y+j)*32+x+i]=1}
 const again=new Uint8Array(1024),rects=cellRects(cells)
 for(const [x0,y0,x1,y1] of rects)for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){assert.equal(again[y*32+x],0);again[y*32+x]=1}
 assert.deepEqual(again,cells);assert.ok(rects.length<40)
 const few=fewRects(cellRects(cells))
 assert.ok(few.length<=3);for(let k=0;k<1024;k++)if(cells[k])assert.ok(few.some(([a,b,c,d])=>k%32>=a&&k%32<c&&k>>5>=b&&k>>5<d))
 assert.deepEqual(cellRects(new Uint8Array(1024).fill(1)),[[0,0,32,32]]);assert.deepEqual(cellRects(new Uint8Array(1024)),[])
})
test('cached shadow unions keep the greedy selection and stable ties',()=>{
 const area=r=>(r[2]-r[0])*(r[3]-r[1])
 function reference(rows,limit){
  while(rows.length>limit){
   let best=Infinity,at,to,merged
   for(let i=0;i<rows.length;i++)for(let j=i+1;j<rows.length;j++){
    const a=rows[i],b=rows[j],r=[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[2],b[2]),Math.max(a[3],b[3])]
    const waste=area(r)-area(a)-area(b)
    if(waste<best){best=waste;at=i;to=j;merged=r}
   }
   rows[at]=merged;rows.splice(to,1)
  }
  return rows
 }
 let seed=14
 for(let n=0;n<45;n++){
  const cells=new Uint8Array(1024)
  for(let i=0;i<4*n;i++)cells[(seed=seed*16807%2147483647)%1024]=1
  const rows=cellRects(cells),limit=1+n%4
  assert.deepEqual(fewRects(rows.slice(),limit),reference(rows,limit))
 }
})
test('a thinned caster keeps its outline and loses the small triangles',()=>{
 const g=new T.SphereGeometry(.3,96,64),p=g.attributes.position,all=[...g.index.array],few=thinIndex(p,all,.03)
 assert.ok(few.length<all.length*.4&&few.length>300,few.length/3+' of '+all.length/3)
 for(let k=0;k<few.length;k+=3)assert.ok(few[k]!==few[k+1]&&few[k+1]!==few[k+2]&&few[k]!==few[k+2])
 // No corner is invented, and the widest points stay within one cell.
 const reach=few.reduce((m,k)=>Math.max(m,p.getX(k)),0);assert.ok(reach>.27&&reach<=.3+1e-6)
})
test('the scale in the air follows height in steps and does not flicker',()=>{
 let s=1,steps=0
 for(let a=4;a<520;a*=1.01){const t=airScale(a,s);if(t!==s){steps++;assert.ok(t>s)}s=t}
 assert.ok(steps>5&&steps<13,'steps '+steps);assert.ok(s>30&&s<66)
 const at=airScale(40,1);for(const a of [38,42,37,43,40])assert.equal(airScale(a,at),at)
})

const stock={...T.ShaderChunk}
test('every edit of the shader chunks finds its place',()=>assert.equal(patchChunks(T.ShaderChunk),true))
// The preprocessor of a driver, as far as these chunks need it.
function expand(text,defines,strip=true){
 for(const [k,v] of Object.entries(defines))if(typeof v==='number')text=text.replaceAll(k,v)
 text=text.replace(/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g,(_,a,b,body)=>{let s='';for(let i=+a;i<+b;i++)s+=body.replace(/\[\s*i\s*\]/g,'[ '+i+' ]').replace(/UNROLLED_LOOP_INDEX/g,i);return s})
 const out=[],open=[]
 const value=e=>Function('return '+e.replace(/defined\(\s*(\w+)\s*\)/g,(_,k)=>k in defines).replace(/\b[A-Z_][A-Z_0-9]{2,}\b/g,k=>typeof defines[k]==='number'?defines[k]:0))()
 for(const line of text.split('\n')){
  const m=line.trim().match(/^#\s*(ifdef|ifndef|if|elif|else|endif)\b(.*)/)
  if(!m){if(open.every(o=>o.on))out.push(line);continue}
  const [,k,e]=m,top=open.at(-1)
  if(k==='endif')open.pop()
  else if(k==='else')top.on=!top.done
  else if(k==='elif'){top.on=!top.done&&!!value(e);top.done||=top.on}
  else{const on=k==='ifdef'?e.trim() in defines:k==='ifndef'?!(e.trim() in defines):!!value(e);open.push({on,done:on})}
 }
 assert.equal(open.length,0)
 return out.filter(l=>l.trim()).join('\n')
}
const lights=k=>({NUM_DIR_LIGHTS:k.dir,NUM_DIR_LIGHT_SHADOWS:k.shadows,NUM_SPOT_LIGHTS:0,NUM_POINT_LIGHTS:0,NUM_HEMI_LIGHTS:0,NUM_RECT_AREA_LIGHTS:0,NUM_SPOT_LIGHT_SHADOWS:0,NUM_POINT_LIGHT_SHADOWS:0,NUM_SPOT_LIGHT_COORDS:0,NUM_SPOT_LIGHT_MAPS:0,USE_SHADOWMAP:'',RE_Direct:'',...k.more})
const names=['shadowmap_pars_vertex','shadowmap_vertex','shadowmap_pars_fragment','shadowmask_pars_fragment','lights_fragment_begin']
test('the street uses the windows and none of the stock maps',()=>{
 const text=names.map(k=>expand(T.ShaderChunk[k],lights({dir:2,shadows:2}))).join('\n')
 assert.ok(!/directionalShadowMap|vDirectionalShadowCoord|DirectionalLightShadow/.test(text))
 assert.equal(text.match(/zvSunShadow\(zvFace\)/g).length,1)
 // One RE_Direct for the sun, none for the marker light.
 assert.equal(expand(T.ShaderChunk.lights_fragment_begin,lights({dir:2,shadows:2})).match(/RE_Direct\(/g).length,1)
 assert.equal(expand(T.ShaderChunk.lights_fragment_begin,lights({dir:3,shadows:2})).match(/RE_Direct\(/g).length,2)
 // Two texture units, as many as the two maps before.
 assert.equal(text.match(/uniform highp u?sampler\w+/g).length,2)
})
test('scenes with another set of lights keep the stock shadow',()=>{
 for(const [d,s] of [[3,1],[1,1],[3,3]])for(const k of names){
  const def=lights({dir:d,shadows:s}),clean=t=>t.replace(/\s+/g,' ')
  assert.equal(clean(expand(T.ShaderChunk[k],def)),clean(expand(stock[k],def)),k+' with '+s+' shadows')
 }
})
test('leaves of foliage.js still find their text',()=>{
 const text=T.ShaderChunk.lights_fragment_begin
 assert.equal(text.split('RE_Direct( directLight, geometryPosition,').length,stock.lights_fragment_begin.split('RE_Direct( directLight, geometryPosition,').length)
 // tree-cards.js shifts the tested point by this text.
 // Once only: a mention in a comment would take the replacement for itself.
 assert.equal(T.ShaderChunk.shadowmap_pars_fragment.split('vec4(vZvSun,1.)').length,2)
 assert.ok(T.ShaderChunk.shadowmap_pars_fragment.includes('(m*vec4(vZvSun,1.)).xyz'))
 // Thin leaves are lit from behind: their back must not be skipped.
 assert.ok(!expand(text,lights({dir:2,shadows:2,more:{DOUBLE_SIDED:''}})).includes('dot(geometryNormal,directLight.direction)<=0.'))
 assert.ok(expand(text,lights({dir:2,shadows:2})).includes('dot(geometryNormal,directLight.direction)<=0.'))
})
test('all materials share the same maps and matrices',()=>{
 for(const k of ['standard','physical','lambert','phong','toon','shadow']){
  const u=T.UniformsUtils.clone(T.ShaderLib[k].uniforms)
  for(const [name,v] of Object.entries(sunUniforms))assert.equal(u[name].value,v.value,k+' '+name)
 }
 assert.ok(!('zvSunMap' in T.ShaderLib.basic.uniforms))
})
test('a second patch changes nothing',()=>{const t=T.ShaderChunk.lights_fragment_begin;assert.equal(patchChunks(T.ShaderChunk),true);assert.equal(T.ShaderChunk.lights_fragment_begin,t)})
test('unknown wording is refused, not half applied',()=>{
 const odd={...stock,shadowmap_vertex:'void'},warn=console.warn;let said='';console.warn=t=>said=t
 try{assert.equal(patchChunks(odd),false)}finally{console.warn=warn}
 assert.match(said,/shadowmap_vertex/);assert.ok(!odd.zvCascades)
})
test('open sheets cast from both faces, and only where three would leave one out',()=>{
 const leaf=new T.MeshLambertMaterial({alphaTest:.5}),wall=new T.MeshLambertMaterial({side:T.DoubleSide}),told=new T.MeshLambertMaterial({shadowSide:T.FrontSide})
 const d=bothSides(leaf)
 assert.equal(d.shadowSide,T.DoubleSide);assert.equal(leaf.shadowSide,null);assert.equal(d.uuid,leaf.uuid);assert.equal(bothSides(leaf),d)
 leaf.alphaTest=.3;leaf.visible=false;assert.equal(d.alphaTest,.3);assert.equal(d.visible,false)
 assert.equal(bothSides(wall),wall);assert.equal(bothSides(told),told)
 assert.deepEqual(bothSides([leaf,wall]),[d,wall])
})
test('the player keeps the contact under the soles and hands its rig over',()=>{
 const a=actorShadow(),model=new T.Group(),world=new T.Scene()
 for(const name of ['LeftFoot','RightFoot','LeftToeBase','RightToeBase']){const b=new T.Bone();b.name=name;b.position.set(name.startsWith('Left')?-.1:.1,.05,name.endsWith('Base')?.12:0);model.add(b)}
 a.caster.add(model);model.position.set(4,1,2);a.caster.updateMatrixWorld(true)
 a.draw(null,{shadow:{map:null}},world)
 assert.equal(world.userData.playerCaster,a.caster);assert.equal(a.uniforms.actorActive.value,1)
 assert.ok(Math.abs(a.uniforms.leftSole.value.x-3.9)<1e-6)
 a.caster.visible=false;a.draw(null,{shadow:{map:null}},world);assert.equal(a.uniforms.actorActive.value,0)
})
console.log(n+' shadow checks passed')
