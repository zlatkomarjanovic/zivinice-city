// Usage: node web-tour/test-chapel-flight.cjs <built-tour-folder>
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const T=require('three'),assert=require('node:assert/strict')
const read=name=>fs.readFileSync(path.join(process.argv[2]||__dirname+'/public',name),'utf8')
let s=read(read('city.html').match(/src="\/(flight-[a-f0-9]+\.js)"/)[1])
if(process.argv.includes('--before'))s=require('./chapel-flight.cjs')(s)
new vm.Script(s)
assert.ok(!s.includes('let R=ce(-487.3,-752.6,1.543)'))
assert.ok(!s.includes('N(-505.16,-490.038,-754.185,-750.548,.207)'))
assert.ok(s.includes('R(-508.34,-776.97,-506.11,-755.3,0)'))
const start=s.indexOf('var ChapelSurvey='),end=s.indexOf('N("Kapelica sv. Ante Padovanskoga",',start)
assert.ok(start>0&&end>start)
const document={createElement:()=>({getContext:()=>({fillText(){}})})}
for(const gradient of [0,.045,-.032]){
 const y=new T.Group(),C=new T.Group(),ground=(x,z)=>104+gradient*(x+487.3)-gradient*.5*(z+752.6)
 vm.runInNewContext(s.slice(start,end),{o:{T,ground,tex:{}},y,C,document})
 const all=y.children.concat(C.children)
 assert.ok(all.length<=10)
 const row=y.getObjectByName('Kapelica · tuje')
 assert.equal(row.count,18)
 const matrix=new T.Matrix4()
 for(let i=0;i<row.count;i++){
  row.getMatrixAt(i,matrix)
  const [x,h,z]=new T.Vector3().setFromMatrixPosition(matrix).toArray()
  assert.ok(Math.abs(h-ground(x,z)-.09)<.001)
  assert.ok(Math.abs(z+752.57)>3.1)
 }
 assert.ok(C.getObjectByName('Kapelica · ploča'))
 for(const m of all){
  const p=m.geometry.attributes.position
  assert.ok(p.array.every(Number.isFinite))
  if(m.isInstancedMesh||m.material.map)continue
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),z=p.getZ(i),h=p.getY(i)-ground(x,z)
   if(x< -491&&Math.abs(z+752.57)<2.22)assert.ok(h<.35,'clear aisle')
  }
 }
}
const m=s.match(/\(function summerStage[\s\S]*?\)\(P,T,w1,Za,Vo,Ee\)/)
assert.ok(m)
let boxes=0,rails=0
vm.runInNewContext(m[0],{P:(...a)=>{assert.ok(a.slice(0,7).every(Number.isFinite));boxes++},
 T:(c,a,b)=>{assert.ok([...a,...b].every(Number.isFinite));rails++},w1:11.75,Za:20.01,Vo:.684,Ee:2.941})
assert.ok(boxes>=20&&rails>=60)
console.log('Flight chapel, 18 thujas, clear 4.44 m aisle, 3 grades, stage drains and rails OK')
