// node web-tour/test-safe-flight.cjs <built tour folder> [tour pack directory]
// This checks authored positions and footprints, not rendered pixel or mesh intersections.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),zlib=require('node:zlib')
const assert=require('node:assert/strict')
const base=process.argv[2]||path.join(__dirname,'public')
const packs=process.argv[3]||path.resolve(__dirname,'../../Deliverables/Files/tour')
const city=fs.readFileSync(path.join(base,'city.html'),'utf8')
const {files}=JSON.parse(city.match(/window\.WORLD=(.*?)<\/script>/)[1])
const parse=bytes=>JSON.parse(zlib.gunzipSync(bytes))
const core=parse(fs.readFileSync(path.join(packs,files.core.url)))
const D=parse(Buffer.from(core.data,'base64'))
const flight=city.match(/src="\/(flight-\w+\.js)"/)[1]
const src=fs.readFileSync(path.join(base,flight),'utf8')
const patched=src.includes('window.flightFloor=await')?src:require('./safe-flight.cjs')(src)
new vm.Script(patched)
const from=patched.indexOf('ja=null,j1=0,pd=0'),to=patched.indexOf('function V_()',from)
assert.ok(from>0&&to>from)
const raw=patched.slice(from,to)
const table=patched.slice(patched.indexOf('const flightHeights='),patched.indexOf(';e.orbit?'))+';'
assert.equal(Buffer.from(table.match(/atob\("([^"]+)/)[1],'base64').length,D.blocks.length)
let clock=0
const theta=Math.atan2(6.78,2.61),c=Math.cos(theta),s=Math.sin(theta)
const context={
 performance:{now:()=>clock},
 parent:{routePosition:0,orbitAngle:()=>.3,pullBack:()=>1,syncOrbit:()=>{}},window:{},
 at:{get:()=>''},J:{aspect:1.8},atob,H:D,yieldCity:async()=>{},
 ao:{places:[['',94.635+72*c-7.01*s,-437.2+72*s+7.01*c,0]]},
 qo:(x,l,h)=>Math.max(l,Math.min(h,x)),
 ue:(x,z)=>{
  const u=x/20+210,v=z/20+210,i=Math.floor(u),j=Math.floor(v),f=u-i,t=v-j
  const row=j=>D.grid[j][i]*(1-f)+D.grid[j][i+1]*f
  return row(j)*(1-t)+row(j+1)*t
 }
}
async function test(){
 const run=(body,sandbox=context,code=raw)=>vm.runInNewContext('(async()=>{'+table+'let '+code+';'+body+'})()',sandbox)
 const get=await run(`return (p,seek=true)=>{
  if(seek){as=p;ja=null;j1=0}
  parent.routePosition=p;parent.showCiljuge=p===19
  W_(0)
  J.position={x:wt,z:Mt,y:Qt+ue(wt,Mt)};J.rotation={x:Rn}
  return [wt,Mt,Qt,as,!!ja]
 }`)
 // Test against actual clearance, independently of the longer deceleration bands.
 const envelope=raw.replace('band=Math.min(18,h*.72)','band=.2').replace('1.4,5.5','1.4,.2')
 const floor=await run('return window.flightFloor',{...context,window:{},ue:()=>0},envelope)
 assert.ok(floor(-366.17,-322.22)>=64)
 assert.ok(floor(115.63+15.55*.4182,-305.72-15.55*.90845)>=53)
 let samples=0,flights=0,worst=0
 for(let i=0;i<=18000;i++){
  const p=i/1000,[x,z,h]=get(p)
  // Authored church and mosque passages deliberately go below the roofline.
  if((p>=3.26&&p<=4.28)||(p>=9.26&&p<=10.34))continue
  assert.ok(h+.02>=floor(x,z),'Corridor '+p)
  samples++
 }
 for(let a=0;a<=19;a++)for(let b=0;b<=19;b++)if(a!==b){
  let prev=get(a),step=0
  for(;step<500;step++){
   clock+=16
   const pose=get(b,false),[x,z,h,position,shortcut]=pose
   assert.ok(pose.slice(0,4).every(Number.isFinite))
   if(shortcut)assert.ok(h+.02>=floor(x,z),'Shortcut '+a+' to '+b+' frame '+step)
   worst=Math.max(worst,Math.hypot(x-prev[0],z-prev[1],h-prev[2]))
   prev=pose
   if(position===b&&!shortcut)break
  }
  assert.ok(step<500,'Landing '+a+' to '+b)
  flights++
 }
 assert.ok(worst<36,'Maximum movement per 16 ms '+worst)
 console.log({samples,flights,worstMetresPer16ms:+worst.toFixed(2)})
}
test().catch(error=>{console.error(error);process.exitCode=1})
