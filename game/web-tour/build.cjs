const fs=require('fs'),path=require('path')
const src=process.env.ZIVINICE_CITY_ROOT||path.resolve('../../Zivinice 3D/Source'),site=process.env.ZIVINICE_SITE||path.join(src,'dist/site-3b94fe771b1b')
const read=f=>fs.readFileSync(f,'utf8')
const esbuild=require(src+'/node_modules/esbuild')
async function build(){
let app=read(src+'/app.js')
function patch(a,b){
 if(!app.includes(a))throw Error(a)
 app=app.replace(a,()=>b)
}
patch("await stage('Preparing the first frame", "life.preparePaths();await stage('Preparing the first frame")
patch('function camera(){',read('camera.js')+'\n'+read('tour-atlas.js')+'\n'+read('street.js')+'\nfunction camera(){ if(inTour())return tourCamera()\n')
patch('else move(dt)','else if(inTour()){tourMotion(dt);dirty=true}else if(visit==="play")move(dt)')
app=app.replaceAll('\r\n','\n')
patch('perspective(third)\n','perspective(false)\n')
patch("timing('Frame');","timing('Frame');parent.dispatchEvent(new Event('cityloaded'));")
patch("timing(text);loading.textContent=text","timing(text);loading.textContent=text;parent.phase?.(text)")
patch("if(!complete)loading.textContent","parent.phase?.('',loaded/total);if(!complete)loading.textContent")

patch('labels()\n  if(now-lastMap','if(false)labels()\n  if(false && now-lastMap')
patch('if(refresh||Math.hypot(x-lastX','if(refresh||Math.abs(alt-tourLastHeight)>10||Math.hypot(x-lastX')
patch('function updateWorld(){','function updateWorld(){tourLastHeight=alt;')
patch('!reduced)scene.userData.captureCouncil','false)scene.userData.captureCouncil')

patch('if(refresh||Math.abs(alt-tourLastHeight)>10||Math.hypot(x-lastX,z-lastZ)>(air?clamp(alt*.2,6,43):5))updateWorld()','if(refresh||Math.abs(alt-tourLastHeight)>(air?21:9)||Math.hypot(x-lastX,z-lastZ)>(air?32:6))updateWorld()')
patch('air?Math.max(1600,alt*3.5)','air?Math.max(640,alt*4.2)')
// Extend only the southern skyline behind the tower. Retain original house
// meshes and street textures in their surveyed cells, with standard frustum culling.
patch('scene.add(mesh);chunks.push([mesh,g.boundingSphere',`const centreS=g.boundingSphere.center
 mesh.userData.south=Math.hypot(centreS.x+167.5,centreS.z-618.8)<425
 scene.add(mesh);chunks.push([mesh,g.boundingSphere`)
patch('for(const [mesh,s,far] of chunks)mesh.visible=',`const towerView=air&&(x+411)**2+(z+452)**2<410**2
 for(const [mesh,s,far] of chunks)mesh.visible=`)
patch('((far&&air&&alt>480)||Math.hypot(x-s.center.x,z-s.center.z)<range+s.radius)',
 '((far&&air)||(towerView&&mesh.userData.south)||(x-s.center.x)**2+(z-s.center.z)**2<(range+s.radius)**2)')
// The legacy forest material is the outer 120 m DEM in city.py. It
// overlaps the high-resolution skyline. Keep indices and byte offsets.
patch('part++\n const g=new T.BufferGeometry(),pos=',`part++
 if(key==='forest'&&!type&&(Math.abs(ints[start*4])>=4200000||Math.abs(ints[start*4+2])>=3240000)){
  start+=count;continue
 }
 const g=new T.BufferGeometry(),pos=`)
patch('rangeTrees=air?920','rangeTrees=air?580')
// Refresh parking visibility even during the orbit, otherwise all full models are visible.
patch('life.tick(now*.001,dt,x,z,yaw,driving,air)',`scene.userData.locals=scene.userData.konjuhLocals?.(x,z,alt,now*.001)||[]
 if(alt<22)life.tick(now*.001,dt,x,z,yaw,driving,air)
 else {
  life.aerialParking()
  neighbours.update([],x,z,now*.001,dt,true,alt)
  const extras=neighbours.far
  if(extras){extras.begin();for(const local of scene.userData.locals)extras.add(local,now*.001);extras.end()}
 }`)
patch('enforcement.tick(dt','if(alt<22)enforcement.tick(dt')
patch('reduced?525:Math.hypot','reduced?315:Math.hypot')
patch('reduced?490:690','reduced?322:690')
patch('let n=0,r=air?Math.min(1150,520+alt):190','let n=0,r=air?Math.min(500,310+alt):129')
patch('2073600:3100000','1570000:3100000')
patch("console.error('City frame failed',error)","parent.failed?.();console.error('City frame failed',error)")
patch('start().catch(e=>{','start().catch(e=>{parent.failed?.();')

patch('const follow=()=>third','const follow=()=>!inTour()&&third')

patch("sample('actor')","if(!inTour())streetCamera(dt,prepare);sample('actor')")
patch("addEventListener('keydown',e=>{\n if(e.target===slider", "addEventListener('keydown',e=>{\n if(visit!=='play')return; if(e.code==='KeyM'){parent.openTourMap();return} if(e.code==='Escape'&&!atlas.open){parent.leaveWalk();return};if(!/^(Key[WASDCVQRMO]|Space|Arrow|Shift|Escape)/.test(e.code))return; if(e.target===slider")
patch("const v=clamp(Math.round(minutes),0,1439)","const v=1182")
patch("if(type){models.push", "if(/^iron[0-5]$/.test(key))continue; if(key==='tankRib')trimRibs(g); if(key==='shaft')trimRibs(g,true); if(type){models.push")
const orb=read('birds.js')+'\n'+read('kugla.js')
patch('const city={batchStreets',orb.replace('export function','function')+"\nconst tank=kugla(T,scene,new T.Vector3(-411.37,6.524+oskova(-411.37,-452.67),-452.67),true);\nconst city={batchStreets")
patch('let part=-1',`function trimRibs(g,shaft=false){
 const p=g.attributes.position,indices=[]
 for(let i=0;i<p.count;i+=3){
  const y=p.getY(i)
  if(shaft?Math.max(y,p.getY(i+1),p.getY(i+2))-Math.min(y,p.getY(i+1),p.getY(i+2))<20:y<34.1||y>42.82)indices.push(i,i+1,i+2)
 }
 g.setIndex(indices)
}
let part=-1`)
patch('tourLastHeight=alt;', 'tourLastHeight=alt;tank.visible=Math.hypot(x+411.37,z+452.67)<850;')
patch('lightingCycle.tick(dt,x,z,yaw,driving,lift)','lightingCycle.tick(dt,x,z,yaw,driving,lift);scene.fog.density=air||visit==="drop"?.00039:.00088;scene.userData.fogScale=.26')

// Drive both canvases from the top document's clock, with the correct time origin.
app=app.replaceAll('requestAnimationFrame(frame)','parent.requestAnimationFrame(t=>frame(t+parent.performance.timeOrigin-performance.timeOrigin))')
patch('kit.tick(cam.position.x,cam.position.z)','if(refresh||Math.abs(alt-kitAlt)>13||Math.hypot(x-kitX,z-kitZ)>(air?22:3)){kit.tick(cam.position.x,cam.position.z,alt);kitX=x;kitZ=z;kitAlt=alt}')
patch('let gameSeconds=0','let tourShadows=18,kitAlt=1e6,kitX=1e6,kitZ=1e6;let gameSeconds=0')
patch('yards.tick(x,z,alt);','')
patch("sample('plants')","yards.tick(x,z,alt,!!shortcut||visit==='drop'||(air&&Math.abs(velocity)>=.25));sample('plants')")
patch('cascade.tick(now)', 'if(tourShadows>0&&--tourShadows===0){renderer.shadowMap.needsUpdate=true;for(const light of cascade.lights)light.shadow.needsUpdate=true}cascade.tick(now)')
patch('tourLastHeight=alt;', 'if(Math.hypot(x-lastX,z-lastZ)>70)tourShadows=18;tourLastHeight=alt;')
patch('woodland?.submit?.(cam)','if(tank.visible)tank.userData.motion(parent.sceneTime()*.001,cam,parent.orbitAngle());woodland?.submit?.(cam)')
patch('const exposed=grassMask(chunks,mats)',read('grove.js')+"\nconst exposed=grassMask(chunks,mats);const tankBrush=towerGrove(T,scene,D.trees,exposed,blocked,ground,konjuh)")
patch('function updateWorld(){','function updateWorld(){tankBrush.visible=alt<23&&Math.hypot(x+411.37,z+452.67)<90;')
patch("if(roadCuts[start-count])",`if(/^(dust|cement|kiln|kilnSoot|kilnLight|soot)$/.test(key)){
 const n=g.attributes.normal
 for(let i=0;i<count;i++){
  const j=i*3,roof=Math.abs(n.getY(i))>.7,side=Math.abs(n.getX(i))>.7
  uv[2*i]=(side?pos[j+2]:pos[j])*.28
  uv[2*i+1]=(roof?pos[j+2]:pos[j+1])*.28
 }
 g.attributes.uv.needsUpdate=true
}
if(roadCuts[start-count])`)
patch('Math.hypot(x-centreStart[0],z-centreStart[1])<3?life.road', 'Math.hypot(x-bxTour,z-bzTour)<50||Math.hypot(x-centreStart[0],z-centreStart[1])<3?life.road')
patch('const cascade=makeCascades({scene,renderer,sun,reduced})','const cascade=makeCascades({scene,renderer,sun,reduced,preset:{map:innerWidth<760?[1536,2048]:[2048,2560]}})')
patch('const size=air?clamp(alt*extent,60,510):60','const size=air?clamp(alt*extent,82,420):60')
patch('cascade.fit(X,ground(x,z),Z,air,size)','if(inTour()&&tourPosition<.09)cascade.fit(-411.37,6.524,-452.67,true,119);else cascade.fit(X,ground(x,z),Z,air,size)')
patch('if(perf){frames++;','parent.frameTime?.(now,Math.round(performance.now()-now),perf?.dataset.spikes);if(perf){frames++;')
patch('fields({...terrainCity,treeMap','fields({...terrainCity,skyUniforms:sky.material.uniforms,treeMap')
patch('sky.material.uniforms.clock.value=now*.001','sky.material.uniforms.clock.value=parent.sceneTime()*.001')
patch('woodland?.update(x,z,alt,air,now*.001)','woodland?.update(x,z,alt,air,parent.sceneTime()*.001)')
require('./flight.cjs').app(patch,read)
const fast=require('./fast-load.cjs')
fs.mkdirSync('public',{recursive:true})
for(const texture of ['dzeno-kud.webp','nesib-cast.webp','civic-surface.dat'])fs.copyFileSync(path.join(src,texture),path.join('public',texture))
const atlas='flight-programs.dat'
let cache=null
if(fs.existsSync(atlas)){
 const blob=fs.readFileSync(atlas)
 cache='links-'+require('crypto').createHash('sha256').update(blob).digest('hex').slice(0,14)+'.dat'
 fs.writeFileSync('public/'+cache,blob)
}
fast.launch(patch,cache)
patch("e.preventDefault(); lost=true","e.preventDefault(); lost=true;parent.lostGraphics?.()")
patch("lost=false\n if(!ready)return","lost=false;parent.recoveredGraphics?.()\n if(!ready)return")
patch('!new URLSearchParams(location.search).has(\'cold\')', "!/[?&](cold|recover)\\b/.test(location.search)")
patch('preset:{map:innerWidth<760?', "preset:{map:new URLSearchParams(location.search).has('recover')?[1280,1536]:innerWidth<760?")
patch('Math.min(devicePixelRatio,reduced?1.25:1.45', "Math.min(devicePixelRatio,query.has('recover')?1:reduced?1.25:1.45")
app=require('./terrain-worker.cjs')(app,src,esbuild)
app=require('./stream.cjs')(app)
// Keep the worst cost per stage, including the first appearance of a district.
patch("function sample(label){","const worst=Object.create(null);function sample(label){")
patch('if(lastStep&&time-lastStep>24)', 'if(lastStep&&time-lastStep>(worst[label]?.[0]||5))worst[label]=[+(time-lastStep).toFixed(2),+tourPosition.toFixed(2)];if(lastStep&&time-lastStep>24)')
patch('perf.dataset.spikes=samples','perf.dataset.peaks=JSON.stringify(worst);perf.dataset.spikes=samples')
patch('try{woodland?.update',"sample('grass');try{woodland?.update")
patch("yards.tick(x,z,alt,","sample('forest');yards.tick(x,z,alt,")
patch("if(alt<22)life.tick(","sample('street');if(alt<22)life.tick(")
patch('if(stillStreet)emptyStreet(now)',"sample('mobility');if(stillStreet)emptyStreet(now)")
patch('const range=air?Math.max(640',"sample('sites');const range=air?Math.max(640")
patch('perf.dataset.gl=renderer.info.programs.length', "perf.dataset.gl=JSON.stringify(renderer.getContext().flightLinks)+' '+renderer.info.programs.length")
const tune=require('./tuning.cjs')
const loadCity=p=>{
 const name=path.basename(p),source=tune(name,read(p))
 return name==='kit.js'?require('./stream.cjs').kit(source):source
}
const plugins=[{name:'tour',setup(b){
 require('./throughput.cjs')(b)
 fast.shaders(b,cache)
 b.onLoad({filter:/(?:schools|walk-school|church|rivers|fields|crowd|urban|roadkit|canopy|night|kit|render-scale|boundaries|forest|cascade|walk-bulevar|walk-centre|homes-dress|atmosphere|konjuh|lens|life|driving|parked-lod|station|daylight|surfaces|centre-hero|mosque-wing|mosque-shell|player)\.m?js$/},({path:p})=>({contents:loadCity(p),loader:'js'}))
}}]
const code=(await esbuild.build({plugins,stdin:{contents:app,resolveDir:src},bundle:true,minify:true,write:false,legalComments:'inline',define:{__PRIVATE_HOME__:'false',__CITY_VERSION__:'"tour"',__POLE_ART__:'""'}})).outputFiles[0].text
let html=read(site+'/index.html')
const start=html.indexOf('</script><script>',html.indexOf('window.WORLD='))+17
if(start<18)throw Error('payload')
html=html.slice(0,start)+code.replaceAll('</script','<\\/script')+'</script><style>body>*:not(#world,#stick,#atlas){display:none!important}#stick{box-shadow:none!important}#world{display:block!important}</style></body></html>'
fs.mkdirSync('public',{recursive:true})
const z=require('node:zlib')
const payload=JSON.parse(html.split('window.WORLD=')[1].split('</script>')[0])
const old=JSON.stringify(payload)

const rigs=JSON.parse(z.gunzipSync(fs.readFileSync(site+'/'+payload.files.rigs.url)))
const cast=JSON.parse(z.gunzipSync(Buffer.from(rigs,'base64'))).filter(r=>r.kind==='cast'&&r.id!==4).slice(0,6)
const lightRigs=z.gzipSync(JSON.stringify(z.gzipSync(JSON.stringify(cast)).toString('base64')))
fs.writeFileSync('public/cast.dat',lightRigs)
payload.files.rigs={url:'cast.dat',bytes:lightRigs.length}
require('./pack.cjs')(site,payload)
const core=JSON.parse(z.gunzipSync(fs.readFileSync(site+'/'+payload.files.core.url)))
const parish=Buffer.from(core.parish,'base64')
delete core.parish
for(const [key,blob] of [['core',z.gzipSync(JSON.stringify(core))],['parish',parish]]){
 const url='flight-'+key+'-'+require('crypto').createHash('sha256').update(blob).digest('hex').slice(0,16)+'.dat'
 fs.writeFileSync('public/'+url,blob)
 payload.files[key]={url,bytes:blob.length,binary:key==='parish'}
}
html=html.replace(old,()=>JSON.stringify(payload))
for(let f of fs.readdirSync(site))if(!/^rigs-/.test(f)&&Object.values(payload.files).some(file=>file.url===f)&&!fs.existsSync('public/'+f))fs.copyFileSync(site+'/'+f,'public/'+f)
if(cache)html=html.replace('<title>', '<link rel="preload" as="fetch" crossorigin href="'+cache+'"><title>')
fs.writeFileSync('public/city.html',html)
for(let f of ['index.html','tour.css','tour.js','Playfair.ttf','OFL.txt','DM-Sans-Light.ttf','DM-Sans-OFL.txt'])if(fs.existsSync(f))fs.copyFileSync(f,'public/'+f)

const unpack=value=>z.gunzipSync(Buffer.from(value,'base64'))
const d=JSON.parse(unpack(core.data)),bin=unpack(JSON.parse(z.gunzipSync(fs.readFileSync(site+'/'+JSON.parse(old).files.geo.url))))
let startVertex=0,parts=[]
for(let [key,count] of d.parts){
 if(/^(shaft|tankRib|tankCap|verdigris)$/.test(key)){
  let v=Buffer.alloc(count*6)
  for(let i=0;i<count;i++)for(let j=0;j<3;j++)v.writeInt16LE(bin.readInt32LE((startVertex+i)*16+j*4)-[-411370,26527,-452670][j],i*6+j*2)
  if(key==='tankRib'||key==='shaft'){
   const rows=[]
   for(let i=0;i<v.length;i+=18){
    const y=v.readInt16LE(i+2)+26527
    const a=v.readInt16LE(i+8)+26527,b=v.readInt16LE(i+14)+26527
    if(key==='shaft'?Math.max(y,a,b)-Math.min(y,a,b)<20000:y<34100||y>42820)rows.push(v.subarray(i,i+18))
   }
   v=Buffer.concat(rows)
  }
  parts.push([key,d.materials[key][0],v.toString('base64')])
 }
 startVertex+=count
}

const dem=JSON.parse(z.gunzipSync(Buffer.from(core.landscape,'base64'))).far
const horizon=Buffer.from(require('./ridge.js')(dem,-411.37,38.314,-452.67)).toString('base64')
esbuild.buildSync({stdin:{contents:tune('atmosphere.js',read(src+'/atmosphere.js'))+'\n'+orb+'\n'+read('intro.js').replace('let w,h',read('intro-display.js')+'\nlet w,h'),resolveDir:src},define:{LIQUID:JSON.stringify(read('liquid.glsl')),HORIZON:JSON.stringify(horizon),TOWER:JSON.stringify(parts)},bundle:true,minify:true,outfile:'public/intro.js'})
const rev=require('crypto').createHash('sha256').update(html).update(read('tour.js')).update(read('tour.css')).update(read('public/intro.js')).update(read('glass.js')).update(read('benchmark.js')).update(read('sunset.glsl')).digest('hex').slice(0,12)
fs.writeFileSync('public/index.html',read('index.html').replace(/(tour.css|tour.js|intro.js)"/g,'$1?v='+rev+'"'))
fs.mkdirSync('public/igra',{recursive:true})
fs.copyFileSync('public/index.html','public/igra/index.html')
fs.writeFileSync('public/tour.js',read('tour.js').replace('city.html?','city.html?v='+rev+'&')+'\n'+read('glass.js')+'\n'+read('benchmark.js'))

}
build().catch(e=>{console.error(e);process.exitCode=1})
