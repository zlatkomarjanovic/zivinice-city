const fs=require('fs'),path=require('path'),assert=require('node:assert/strict')
const src=path.resolve('../../Zivinice 3D/Source')
const tune=require('./tuning.cjs')
async function run(){
 const code=tune('driving.mjs',fs.readFileSync(path.join(src,'driving.mjs'),'utf8'))
 const {createCar}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'))
 const tick=(c,n,gas,turn=0,hand=false,hz=60)=>{
  for(let i=0;i<Math.round(n*hz);i++)c.step(1/hz,gas,turn,hand)
  return c
 }
 function lap(hz){
  const c=tick(createCar(),3,1,0,false,hz)
  tick(c,.5,1,1,false,hz)
  tick(c,1,1,1,true,hz)
  assert(c.drifting&&c.slip<-.32&&c.slip>-.9&&c.cameraYaw<c.yaw)
  tick(c,1,1,0,false,hz)
  assert(!c.drifting&&Math.abs(c.slip)<.025)
  return [c.x,c.z,c.speed,c.yaw,c.cameraYaw]
 }
 for(const hz of [20,30,60,90,144])assert.deepEqual(lap(hz),lap(120))
 const c=createCar()
 let t=0
 while(c.speed<100/3.6&&t<8){c.step(1/120,1);t+=1/120}
 assert(t<5)
 const start=c.z
 while(c.speed>0&&t<14){c.step(1/120,-1);t+=1/120}
 assert.equal(c.speed,0);assert.equal(c.yaw,0);assert.equal(c.x,0)
 console.log('100-0 km/h', (start-c.z).toFixed(1),'m')
 tick(c,2,-1)
 assert(c.speed< -5&&c.gear===-1)
 const fast=tick(createCar(),5,1)
 tick(fast,.1,1,1);tick(fast,.45,1)
 assert(Math.abs(fast.yaw)<.09)
 const wall=tick(createCar({collision:(x,z)=>z< -20}),3,1)
 assert(wall.z>=-20&&wall.damage>0)
 console.log('PASS: braking, reverse, drift recovery, steering, contact and 20-144 Hz replay')
 const vm=require('node:vm')
 let goal=0,now=100,arrival
 const ctx=vm.createContext({
  performance:{now:()=>now},clamp:(a,b,c)=>Math.max(b,Math.min(c,a)),
  cam:{aspect:1,position:{},rotation:{}},ground:()=>7,strip:{places:[['test',120,-358,2]]},
  x:0,z:0,air:false,alt:0,yaw:0,pitch:0,
  parent:{get routePosition(){return goal},arrival:v=>arrival=v,orbitAngle:()=>.93,syncOrbit(){},pullBack:()=>1}
 })
 vm.runInContext(fs.readFileSync('camera.js','utf8'),ctx)
 const dressing=tune('homes-dress.js',fs.readFileSync(path.join(src,'homes-dress.js'),'utf8'))
 assert(dressing.includes('byId.delete(-64407)'))
 const stops=vm.runInNewContext(fs.readFileSync('tour.js','utf8').split('const stops=')[1].split('// Both')[0])
 const pins=vm.runInContext('route.filter(k=>Number.isInteger(k[0]))',ctx)
 assert.equal(pins.length,19);assert.equal(stops.length,pins.length)
 stops.forEach(([label,title,caption],i)=>{
  assert.equal(pins[i][0],i);assert(caption.length>48&&title&&label)
  assert(!/pijaca|pjaca/i.test(label))
 })
 for(const [t,X,Z,,yaw] of vm.runInContext('route',ctx)){
  if(t<2.74||t>4.25)continue
  assert(Math.abs((X+722.44)*Math.cos(yaw)+(Z+1272.56)*Math.sin(yaw))<.001,'Church centreline at '+t)
 }
 assert(pins[12][3]>=37&&pins[12][5]<-.5)
 // Verify the sightline in the same local frame used for the park survey.
 for(const [j,u,v] of [[14,39.25,-33.25],[15,37,-55.5],[16,54.188,-44.676],[17,13.33,-65.54]]){
  const [,x,z,,yaw]=pins[j]
  const dx=-167.55+u*Math.cos(.585)-v*Math.sin(.585)-x
  const dz=-683.49+u*Math.sin(.585)+v*Math.cos(.585)-z
  assert(dx*Math.sin(yaw)-dz*Math.cos(yaw)>5)
  assert(Math.abs(dx*Math.cos(yaw)+dz*Math.sin(yaw))<.025,'park target '+j)
 }
 assert(Math.abs(pins[5][4]-Math.atan2(48.89,17.2)-Math.PI/4)<.01)
 assert.equal(stops[2][0],'Kapelica sv. Ante')
 assert.equal(stops[18][1],stops[0][0])
 assert(Math.hypot(pins[18][1]+411.37,pins[18][2]+452.67)<40)
 for(const aspect of [.48,1,1.9]){
  ctx.cam.aspect=aspect
  for(goal of [0,18,8,9,5,3,4,0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18]){
   for(let j=0;j<275;j++){
    now+=1000/60
    ctx.tourMotion(1/60)
    assert([ctx.x,ctx.z,ctx.alt,ctx.yaw,ctx.pitch,ctx.cam.fov].every(Number.isFinite))
    Object.assign(ctx.cam.position,{x:ctx.x,y:ctx.alt+7,z:ctx.z})
    ctx.cam.rotation.x=ctx.pitch
   }
   assert(Math.abs(arrival-goal)<.001)
  }
 }
 assert(fs.readFileSync('public/index.html').equals(fs.readFileSync('public/igra/index.html')))
 console.log('PASS: tour stops, shortcuts, three aspect ratios and game entry')
 const html=fs.readFileSync('public/city.html','utf8')
 const files=JSON.parse(html.split('window.WORLD=')[1].split('</script>')[0]).files
 // The shader strings come from the sibling game's compiled WASM payload.
 // Guard the exact injection points so changed packs cannot silently lose rays.
 const core=JSON.parse(require('zlib').gunzipSync(fs.readFileSync('public/'+files.core.url)))
 require('./test-tower.cjs')(src,core)
 const page=fs.readFileSync('public/tour.js','utf8')
 for(const token of ['window.syncWave=','window.tourGlass=','Synchronized'])assert(page.includes(token),token)
 const landing=fs.readFileSync('public/index.html','utf8')
 assert(!/id="(?:map|sound)"/.test(landing))
 assert(landing.includes('<button id="walk"><span>Prošetaj Živinicama</span></button>'))
 assert(!/AudioContext|new Audio\(|tour-sound|#map/.test(page))
 const gpu=new WebAssembly.Instance(new WebAssembly.Module(Buffer.from(core.gpu,'base64')),{gpu:{draw(){}}}).exports
 const shader=i=>Buffer.from(gpu.memory.buffer,gpu.code(i),gpu.size(i)).toString()
 const lens=tune('lens.js',fs.readFileSync(path.join(src,'lens.js'),'utf8'))
 const hook=lens.indexOf('fragmentShader:gpu.source(i)')+'fragmentShader:'.length
 const patch=lens.slice(hook,lens.indexOf('}))',hook))
 const programs=[1,4,5,6].map(i=>vm.runInNewContext(patch,{i,gpu:{source:shader}}))
 for(const [i,needle] of ['sky*smoothstep(.16,.52,l)','.14*gold*opening','visibleSun=sunVisibility','beamLit+=vis*mass'].entries())assert(programs[i].includes(needle),needle)
 for(const needle of ['float skyWeight=', 'mix(rgb,skyLight', 'broad.a*.17'])assert(programs[2].includes(needle),needle)
 require('./test-flight.cjs')(src,files,core)
 require('./test-throughput.cjs')(src)
 assert(files.player)
 for(const f of Object.values(files))assert.equal(fs.statSync('public/'+f.url).size,f.bytes)
 console.log('PASS: city payload including character')
}
run().catch(e=>{console.error(e.message);process.exitCode=1})
