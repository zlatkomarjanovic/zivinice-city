// Proof of the tile manager in the lab, on the real graphics card.
//   node engine/test-city-stream.mjs [paper flight holes fades faults cap jump gate shade plain lost real]
//        [--laps=3] [--base=/city/] [--with=workers=2&bytes=500000] [--json=file]
// paper needs no browser and no graphics card: it runs city.js on the cooked town
// against engine/lab/paper.mjs and draws a plan of the ground from its draw calls.
// Needs the synthetic town once: node engine/lab/fixture.mjs .venv/lab/city --size=40 --detail=0.7
// The lab server on 8781 is used when it runs, otherwise started for the test.
import {existsSync,writeFileSync,mkdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import where from './cook/where.cjs'
process.chdir(fileURLToPath(new URL('..',import.meta.url)))
const {open}=await import('../chrome.mjs'),{build}=await import('./lab/build.mjs'),{serve}=await import('./lab/serve.mjs')
const args=process.argv.slice(2),opt=(k,d)=>args.find(a=>a.startsWith('--'+k+'='))?.slice(k.length+3)??d
const parts=args.filter(a=>!a.startsWith('--')),want=k=>!parts.length||parts.includes(k),base=opt('base','/city/'),laps=+opt('laps',3)
const real=where.city.slice(0,-1),onScreen=!parts.length||parts.some(k=>k!=='paper')
if(onScreen&&base==='/city/'&&!existsSync('.venv/lab/city/city.json')){console.error('Write the town first: node engine/lab/fixture.mjs .venv/lab/city --size=40 --detail=0.7');process.exit(2)}
let server=null
if(onScreen){build();try{await fetch('http://127.0.0.1:8781/')}catch{server=await serve()}}
const results={},failures=[]
const check=(ok,text)=>{console.log((ok?'  ok    ':'  FAIL  ')+text);if(!ok)failures.push(text)}
// A loop through the dense centre and out again, 2.2 km.
const loop=[[0,300],[0,-380],[260,-380],[260,-60],[-380,-60],[-380,300],[0,300]]
const rank=(list,p)=>{const s=[...list].sort((a,b)=>a-b);return s.length?s[Math.min(s.length-1,Math.floor(s.length*p))]:0}
const r2=v=>+v.toFixed(2)
// One browser for several parts, because a free place on the graphics card can take
// minutes to get. It is given back after some minutes so that others get a turn.
let shared=null,since=0
const finish=async()=>{await shared?.close();shared=null}
async function page(query,f,where=base){
 if(shared&&Date.now()-since>400e3)await finish()
 if(!shared){shared=await open({name:'runtime',width:1280,height:720,timeout:3000});since=Date.now()}
 const c=shared;c.messages.length=0
 try{
  await c.send('Page.navigate',{url:'http://127.0.0.1:8781/?base='+where+'&'+query});await c.sleep(300)
  for(let i=0;i<150&&!await c.run('!!window.ready');i++)await c.sleep(100)
  await f(c)
  const bad=c.messages.filter(m=>!/^warning.*(GPU stall|GL Driver)/.test(m));check(!bad.length,'no console errors'+(bad.length?': '+bad[0].slice(0,300):''))
 }catch(error){check(false,'stopped: '+error.message.slice(0,400));for(const m of c.messages.slice(0,5))console.log('   ',m);await finish()}
}
const fly=(c,o)=>c.run(`lab.fly(${JSON.stringify(loop)},${JSON.stringify(o)})`)
const collect=c=>c.send('HeapProfiler.collectGarbage')
function digest(log){
 const col=k=>log.map(r=>r[k]),line=k=>({median:r2(rank(col(k),.5)),p95:r2(rank(col(k),.95)),p99:r2(rank(col(k),.99)),worst:r2(Math.max(...col(k)))})
 const o={frames:log.length};for(const k of ['gap','update','receive','upload','scan','fill','cull','draw','render','calls','town','props','townShadow','shown','gpuMB'])o[k]=line(k)
 o.gpu=(()=>{const g=log.map(r=>r.gpu).filter(v=>v!=null);return {median:r2(rank(g,.5)),p95:r2(rank(g,.95))}})()
 o.trisM=r2(rank(col('tris'),.5)/1e6);o.over25=log.filter(r=>r.gap>25).length;o.over12=log.filter(r=>r.gap>12.5).length;o.streamed=r2(log.reduce((s,r)=>s+r.bytes,0)/1e6)
 // A frame counts against streaming when the manager itself took over 3 ms.
 o.streamingOver=log.filter(r=>r.update+r.receive>3).length
 // The slow frames one by one, with where their time went.
 o.slow=log.filter(r=>r.gap>25).sort((a,b)=>b.gap-a.gap).slice(0,16).map(r=>{const k=log.indexOf(r),back=log.slice(Math.max(0,k-4),k+1);return {gap:r2(r.gap),js:r2(log[k-1]?.update+log[k-1]?.render),KB:back.map(q=>Math.round(q.bytes/1e3)).join('/'),settledKB:back.map(q=>Math.round(q.settled/1e3)).join('/'),decoding:back.map(q=>q.decoding).join('/'),shadow:back.map(q=>q.townShadow).join('/')}})
 return o
}

if(want('paper'))await paper()
async function paper(){
 const town=existsSync(real+'/city.json')?real:'.venv/lab/city';console.log('paper: '+town+' without a graphics card')
 const T=await import('three'),{createCity}=await import('./city.js'),{paperRenderer,reader,plan,sight}=await import('./lab/paper.mjs')
 const card=paperRenderer(T),scene=new T.Scene(),eye=new T.PerspectiveCamera(60,16/9,.1,4000),above=new T.OrthographicCamera(-850,850,850,-850,1,4000),surface={}
 for(const k of ['opaque','cutout','glass','decal'])surface[k]=Object.assign(new T.MeshStandardMaterial(),{name:k,transparent:k==='glass'})
 eye.rotation.order='YXZ';above.rotation.set(-Math.PI/2,0,0)
 // The map of what houses hide: of the town itself, or a fresh one beside the lab.
 const map=[town+'/solid.gz','.venv/lab/solid.gz'].find(existsSync)
 // The far tiles travel in two files, as a cook may deliver them.
 const read=reader(town),packs={},asked={},fetchBytes=async path=>{
  asked[path]=(asked[path]||0)+1
  if(path==='solid.gz')return reader('.',false)(map)
  if(path!=='city.json')return packs[path]||read(path)
  const index=JSON.parse(new TextDecoder().decode(await read(path)))
  for(const t of index.tiles)if(t.level===2&&t.from===undefined){const near=Math.hypot(t.box[0]+t.box[3],t.box[2]+t.box[5])<8000,file=near?'2/near.pack':'2/rest.pack',b=new Uint8Array(await reader(town,false)(t.file)),old=packs[file]||new Uint8Array(0);t.file=file;t.from=old.length;t.bytes=b.length;packs[file]=new Uint8Array(old.length+b.length);packs[file].set(old);packs[file].set(b,old.length)}
  if(map)index.solid={file:'solid.gz'}
  return new TextEncoder().encode(JSON.stringify(index)).buffer
 }
 const city=createCity({T,renderer:card.renderer,scene,base:'/',fetchBytes,surface,profile:'high',target:null}),v=new T.Vector3(),turn=()=>new Promise(r=>setImmediate(r))
 const step=async()=>{city.update(eye,v,1/60);card.renderer.render(scene,eye);await turn()}
 const settle=async()=>{for(let k=0;k<4000;k++){await step();const s=city.stats;if(k>30&&!s.inflight&&!s.queued&&!s.finished&&!s.fading)return k}return -1}
 // Every square of 2 m that the far town alone covers has to be covered by what is
 // drawn now, for every value of the dissolve noise.
 function ground(){
  above.position.set(eye.position.x,2000,eye.position.z);above.updateMatrixWorld()
  const now=plan(eye.position.x,eye.position.z,840,2),far=plan(eye.position.x,eye.position.z,840,2),anchor=[Math.round(above.position.x/128)*128,Math.round(above.position.z/128)*128]
  now.add(card.record(()=>card.renderer.render(scene,above)),anchor)
  for(const t of city.tiles)if(t.level===2&&t.vb){const e=t.matrix.elements;far.add([{position:t.vb,index:t.ib,type:t.type,start:0,count:t.ib.bytes.length/t.wide,tile:[e[12],0,e[14],e[0]]}],[0,0])}
  let holes=0,all=0,where=null;for(let k=0;k<now.n*now.n;k++)if(far.cell[k]){all++;if(now.cell[k]!==15){holes++;where??=[Math.round(eye.position.x-840+(k%now.n+.5)*2),Math.round(eye.position.z-840+(Math.floor(k/now.n)+.5)*2)]}}
  return {holes,all,where,fading:city.stats.fading}
 }
 const go=(x,z,alt=1.7,yaw=0,pitch=0)=>{eye.position.set(x,alt,z);eye.rotation.set(pitch,-yaw,0);eye.updateMatrixWorld()}
 const seen=[],look=()=>{const r=ground();seen.push(r);return r}
 go(-128,-708);await city.booted;const frames=await settle();check(frames>=0&&city.stats.shown>50,'settled after '+frames+' frames, '+city.stats.shown+' tiles, '+(city.stats.gpuBytes/1e6).toFixed(0)+' MB, '+city.stats.instances+' placements');look()
 const far=city.tiles.filter(t=>t.level===2);check(far.every(t=>t.share===1)&&asked['2/near.pack']===1&&asked['2/rest.pack']===1,'the far town of '+far.length+' tiles came with two requests')
 // Down the main street and out of town, then as a drone, looked at in mid fade.
 const books=[]
 for(let lap=0;lap<3;lap++){
  for(const [way,speed,alt] of [[[[-128,-708],[48,-324],[620,180]],30,1.7],[[[620,180],[-900,700],[-128,-708]],75,150]])for(let k=1;k<way.length;k++){
   const [a,b]=way[k-1],[c,d]=way[k],l=Math.hypot(c-a,d-b);let at=0,next=l*.3
   while(at<l){at+=speed/60;v.set((c-a)/l*speed,0,(d-b)/l*speed);go(a+(c-a)*at/l,b+(d-b)*at/l,alt,Math.atan2(c-a,b-d),alt>9?-.5:0);await step();if(at>next&&city.stats.fading&&!lap){next=at+l*.3;look()}}
  }
  v.set(0,0,0);await settle();books.push([card.buffers,card.bytes])
 }
 // Jumps, also away before anything has arrived.
 for(const [x,z] of [[48,-324],[-1500,900],[1400,-900]]){go(x,z);for(let k=0;k<9;k++)await step();look()}
 await settle();look()
 const bad=seen.filter(r=>r.holes);results.paper={ground:seen,books};check(!bad.length,'ground complete in '+seen.length+' plans of 1.7 km, '+seen.filter(r=>r.fading).length+' of them during fades'+(bad.length?': '+JSON.stringify(bad.slice(0,4)):''))
 // The search must be able to fail: without the lining under the rim of level 1.
 for(const t of city.tiles)if(t.level===2&&t.known)t.open&=~t.line
 const control=ground();for(const t of city.tiles)t.known=false
 check(control.holes>100,'control: without the lining '+control.holes*4+' m2 of ground are missing')
 // Which tiles are kept beyond the edge depends on the order of arrival, so one or
 // two may differ. A leak would grow with every lap.
 check(books.every(b=>Math.abs(b[0]-books[0][0])<=8&&Math.abs(b[1]-books[0][1])<1e6),'buffers after each lap '+books.map(b=>b[0]+' with '+(b[1]/1e6).toFixed(1)+' MB').join(', '));check(Math.abs(card.bytes-city.stats.gpuBytes)<200,'books agree with the buffers: '+card.bytes+' and '+city.stats.gpuBytes+' bytes')
 // Placements: divided lists draw everything that the whole lists draw inside the picture.
 // The place itself has to lie in the picture. With a ball of 5 cm a box of 3 cm just beside it counted as missing.
 go(48,-324);await settle();await settle()
 const frustum=new T.Frustum(),m=new T.Matrix4(),ball=new T.Sphere(new T.Vector3(),0),of=(camera,f)=>{
  const list=card.record(f),o={calls:0,tris:0,inside:0,sum:0};frustum.setFromProjectionMatrix(m.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  for(const d of list)if(d.many!==undefined){o.calls++;o.tris+=d.count/3*d.many;const a=new Float32Array(d.matrices.buffer.bytes.buffer,d.matrices.offset,d.many*16);for(let k=0;k<d.many;k++){ball.center.fromArray(a,k*16+12);if(frustum.intersectsSphere(ball)){o.inside++;o.sum+=d.count}}}
  return o
 }
 city.profile.hide=0
 const lamp=new T.OrthographicCamera(-40,40,40,-40,0,900);lamp.position.set(200,420,-100);lamp.lookAt(48,0,-324)
 const part=[],whole=[],shade=[[],[]];for(let k=0;k<8;k++){go(48,-324,1.7,k*Math.PI/4);for(const split of [4000,0]){city.profile.split=split;(split?part:whole).push(of(eye,()=>card.renderer.render(scene,eye)));if(k<2)shade[split?0:1].push(of(lamp,()=>card.renderer.shadow(scene,eye,lamp)))}}
 city.profile.split=4000
 const add=(l,k)=>l.reduce((a,r)=>a+r[k],0)/l.length,text=l=>Math.round(add(l,'calls'))+' draws with '+(add(l,'tris')/1e6).toFixed(2)+' M triangles'
 results.paper.placements={part:part.map(({calls,tris})=>({calls,tris})),whole:whole.map(({calls,tris})=>({calls,tris}))}
 check(part.every((r,k)=>r.inside===whole[k].inside&&r.sum===whole[k].sum&&r.inside>50),'placements in the picture are all drawn: '+text(part)+', undivided '+text(whole));check(shade[0].every((r,k)=>r.inside===shade[1][k].inside&&r.inside>20),'their shadows as well: '+text(shade[0])+', undivided '+text(shade[1]))
 // Paving, lawns and asphalt throw no shadow in the classic town. With them every edge had
 // a black strip below it. The camera has to draw them all the same.
 const flat=f=>{let n=0,all=0;const own=new Map(city.tiles.filter(t=>t.ib).map(t=>[t.ib,t]));for(const d of card.record(f)){const t=d.many===undefined&&own.get(d.index);if(!t)continue;all++;const a=d.start/t.wide;for(let k=0;k<t.flag.length/4;k++)if(!t.flag[k*4+3]&&t.part[k*2]<a+d.count&&t.part[k*2]+t.part[k*2+1]>a){n++;break}}return [n,all]}
 const cast=flat(()=>card.renderer.shadow(scene,eye,lamp)),drawn=flat(()=>card.renderer.render(scene,eye))
 check(!cast[0]&&cast[1]>5&&drawn[0]>5,cast[0]+' of '+cast[1]+' shadow draws of tiles hold flat ground, '+drawn[0]+' of '+drawn[1]+' for the camera')
 // Behind houses: nothing may be left out that a pixel would show.
 if(map){
  const closed=(await import('./cook/solid.mjs')).opaque(town),far=city.horizon,picture=()=>{const n=card.record(()=>card.renderer.render(scene,eye));return [n.length,n.reduce((a,d)=>a+d.count/3*(d.many??1),0)]},cost=[[0,0],[0,0]]
  if(!far)check(false,'solid.gz belongs to another town, run engine/cook/solid.mjs')
  else{
   let given=0,kept=0,seenAll=0,lost=0,most=0,lines=0;const places=[[-127.77,-707.86,7.1],[48,-324,9.4],[114,-367,9.3],[-200,-400,8],[-420,-650,9],[60,-560,9]]
   for(const [x,z,y] of places){
    go(x,z,y);await settle()
    for(let k=0;k<4;k++){
     go(x,z,y,k*Math.PI/2+.3);await step();far.look(eye);const r=sight(city,eye,T,closed);seenAll+=r.seen.size;lines++
     for(const key of r.given.keys()){given++;const t=city.tiles[key>>4];if(!far.hidden(t.cells,(key&15)*6))kept++;else if(r.seen.has(key)){lost++;most=Math.max(most,r.seen.get(key))}}
     for(const on of [0,1]){city.profile.hide=on;const p=picture();cost[on][0]+=p[0];cost[on][1]+=p[1]}city.profile.hide=0
    }
   }
   results.paper.hidden={given,kept,seen:seenAll,lost,most,cost};check(cost[1][0]<cost[0][0]*.7,'draws of the town per view '+Math.round(cost[0][0]/lines)+' and '+Math.round(cost[1][0]/lines)+' with it, triangles '+(cost[0][1]/lines/1e6).toFixed(2)+' and '+(cost[1][1]/lines/1e6).toFixed(2)+' M');check(most<4&&kept<given*.6,'behind houses: of '+given+' cells in '+lines+' views '+kept+' are drawn and '+seenAll+' have a pixel, left out by mistake '+lost+' with at most '+most+' of 518400 pixels')
  }
 }
 city.dispose();check(card.bytes<200&&!card.faults.size,'nothing is left after dispose: '+card.bytes+' bytes'+(card.faults.size?', faults '+JSON.stringify([...card.faults]):''))
}

if(want('flight'))await page('gate=1&'+opt('with',''),async c=>{
 console.log('flight: '+laps+' laps of 2.2 km at 60 m/s, 46 m up, 1280 x 720, each followed by a control lap')
 const start=await c.run('lab.start(0,300,46,0,-.34)');console.log('  start',JSON.stringify(start))
 await c.run('lab.rest(2500)')
 // The machine without any streaming: turning on the spot.
 await c.run('(async()=>{lab.recording=true;let a=0;lab.running=dt=>{a+=dt*.5;lab.pose(0,46,300,a,-.34)};await lab.rest(8000);lab.running=null;lab.recording=false})()')
 const still=digest(await c.run('lab.log.splice(0)'));results.still=still
 await collect(c);const memory=[await c.run('lab.memory()')];results.laps=[];results.control=[]
 const lap=async list=>{await c.run('lab.recording=true');await fly(c,{speed:60});await c.run('lab.recording=false');list.push(digest(await c.run('lab.log.splice(0)')))}
 await c.run('window.normal={...lab.city.profile}')
 // A lap with streaming and a control lap take turns, so that whatever else the
 // computer is doing meets both. In the control every tile of the way is kept in
 // memory: nothing is loaded, decoded or uploaded.
 for(let k=0;k<laps;k++){
  await lap(results.laps)
  await c.run('lab.rest(1500)');await collect(c);memory.push(await c.run('lab.memory()'))
  await c.run('lab.city.setProfile({...normal,keep:[1e5,1e5],memory:6e9})');await fly(c,{speed:110});await lap(results.control)
  await c.run('lab.city.setProfile(normal)');await c.run('lab.rest(4000)')
 }
 results.memory=memory;const all=results.laps
 console.log('  still ',JSON.stringify(still));for(const l of all)console.log('  lap   ',JSON.stringify(l));for(const l of results.control)console.log('  control',JSON.stringify(l));for(const m of memory)console.log('  memory',JSON.stringify(m))
 const per=(l,k)=>l.map(v=>v[k]+'/'+v.frames).join(', ')
 console.log('  over 25 ms: streaming '+per(all,'over25')+'; control '+per(results.control,'over25')+' ('+results.control.map(l=>l.streamed).join('/')+' MB loaded)')
 console.log('  over 12.5 ms: streaming '+per(all,'over12')+'; control '+per(results.control,'over12'))
 const last=memory.at(-1),first=memory[1]
 check(all.every(l=>l.streamingOver<=l.frames*.002),'manager over 3 ms in '+all.map(l=>l.streamingOver).join('/')+' of '+all.map(l=>l.frames).join('/')+' frames')
 check(all.every(l=>l.update.p99<=2),'update p99 '+all.map(l=>l.update.p99).join('/')+' ms')
 check(Math.abs(last.gpuMB-first.gpuMB)<first.gpuMB*.05+4,'graphics memory after each lap '+memory.map(m=>m.gpuMB).join('/')+' MB')
 check(last.heapMB-first.heapMB<6,'heap after each lap '+memory.map(m=>m.heapMB).join('/')+' MB')
 check(last.programs===first.programs&&last.textures===first.textures&&last.geometries===first.geometries,'programs, textures and geometries stay the same')
 check(last.errors===0,'no failed tiles')
 const still0=await c.run(`(()=>{let n=0,moved=0;lab.city.root.traverse(o=>{if(o.isMesh){n++;const e=o.matrixWorld.elements;if(e[12]||e[13]||e[14]||e[0]!==1)moved++}});return {n,moved}})()`)
 check(still0.n>5&&!still0.moved,'the '+still0.n+' town meshes have not moved, so a shadow cache takes them for still')
 // Counted from the driver's side: every buffer that was made for a tile is gone with it.
 const books=await c.run(`(()=>{const c=lab.city,s=c.census();let n=0,gpu=0;for(const t of c.tiles)if(t.gpu){n++;gpu+=t.gpu}return {n,gpu,booked:s.gpuBytes}})()`)
 check(Math.abs(books.gpu-books.booked)<3e6,'books agree with the tiles: '+r2(books.gpu/1e6)+' and '+r2(books.booked/1e6)+' MB')
})

if(want('holes')){
 await page('gate=0&shadows=0&proof=1',async c=>{
  console.log('holes: every frame read back at 320 x 180')
  await c.run('lab.start(0,300,46,0,-.34)')
  for(const o of [{speed:40},{speed:90,alt:90,pitch:-.6},{speed:12,alt:1.7,pitch:-.03,seconds:15}]){await fly(c,o);const r=await c.run('({holes:lab.holes,worst:lab.worstHole,checked:lab.checked,pixels:lab.pixels,holePixels:lab.holePixels,list:lab.list.splice(0).slice(0,6)})');await c.run('(()=>{lab.holes=lab.worstHole=lab.checked=lab.pixels=lab.holePixels=0;return 1})()');console.log('  '+JSON.stringify(o),JSON.stringify(r));check(!r.holes,'no hole in '+r.checked+' frames up to '+o.speed+' m/s')}
  // The search itself must be able to fail.
  await c.run('(()=>{lab.pose(64,40,64,0,-1.2);return 1})()');await c.run('lab.rest(2500)')
  await c.run('(()=>{window.cut=lab.city.tileAt(0,0,0);window.was=cut.all;cut.all=0;lab.holes=0;return 1})()')
  await c.run('lab.rest(600)');const n=await c.run('lab.holes');await c.run('(()=>{cut.all=was;return 1})()');check(n>0,'control: a tile taken away on purpose is found ('+n+' frames)')
 })
}

if(want('fades')){
 await page('gate=0&shadows=0&count=1',async c=>{
  console.log('one surface per pixel, also during fades')
  await c.run('lab.start(0,300,46,0,-.34)');await fly(c,{speed:80});const o=await c.run('lab.overlap');results.overlap=o
  // The ground has folds, so a ray may cross it twice. The same way with all
  // tiles in memory and no fades at all tells how often.
  await c.run('(()=>{lab.city.setProfile({...lab.city.profile,enter:[0,0]});return 1})()');await c.run('lab.rest(2500)');await c.run('(()=>{lab.overlap=null;return 1})()')
  await fly(c,{speed:80});const f=await c.run('lab.overlap');results.folds=f;console.log('  far town alone '+JSON.stringify(f));console.log('  '+JSON.stringify(o))
  check(o.none===0,'pixels without ground: '+o.none+' of '+o.pixels);check(o.twice/o.pixels<f.twice/f.pixels*1.05+1e-6,'pixels with two grounds: '+(o.twice/o.pixels*1e6).toFixed(1)+' in a million, '+(f.twice/f.pixels*1e6).toFixed(1)+' with one level and no fades')
 })
}

if(want('faults'))await page('gate=0&shadows=0&proof=1&faults=.25&lag=120',async c=>{
 console.log('faults: a quarter of all downloads fails, 120 ms delay')
 const s=await c.run('lab.start(0,300,46,0,-.34)');await fly(c,{speed:60});await c.run('lab.rest(9000)')
 const r=await c.run('({...lab.net,holes:lab.holes,checked:lab.checked,memory:lab.memory(),near:lab.city.tiles.filter(t=>t.level<2&&t.here<[120,600][t.level]).length,missing:lab.city.tiles.filter(t=>t.level<2&&t.here<[120,600][t.level]&&t.share<1).length})');results.faults=r;console.log('  ',JSON.stringify(s),JSON.stringify(r))
 check(!r.holes,'no hole in '+r.checked+' frames');check(r.failed>5,r.failed+' downloads failed and were asked again');check(r.near>50&&r.missing===0,'near the end point '+(r.near-r.missing)+' of '+r.near+' tiles arrived in the end')
})

if(want('cap'))await page('gate=0&shadows=0&proof=1&memory=45',async c=>{
 console.log('cap: 45 MB where 140 m of level 0 would take far more')
 await c.run('lab.start(0,300,46,0,-.34)');await c.run('window.peak=0;setInterval(()=>{peak=Math.max(peak,lab.city.stats.gpuBytes/1e6)},4)')
 const seen=[];for(let k=0;k<2;k++){await fly(c,{speed:80});seen.push(await c.run('lab.memory()'))}
 const r=await c.run('({holes:lab.holes,checked:lab.checked,peak:Math.round(peak*10)/10})');results.cap={...r,seen};console.log('  ',JSON.stringify(r),JSON.stringify(seen))
 check(!r.holes,'no hole in '+r.checked+' frames');check(r.peak<45*1.12,'peak '+r.peak+' MB')
})

if(want('jump'))await page('gate=0&shadows=0&proof=1&lag=60',async c=>{
 console.log('jump: teleports, also in the middle of loading')
 await c.run('lab.start(0,300)');const out=[]
 for(const [x,z] of [[-700,500],[600,-600],[0,0],[-1500,1500],[40,40]])out.push(await c.run(`lab.teleport(${x},${z})`))
 // Away again before the first place has loaded.
 await c.run('(async()=>{for(const [x,z] of [[900,900],[-900,-900],[900,-900],[-300,900]]){lab.teleport(x,z);await lab.rest(150)}await lab.teleport(0,300);await lab.rest(6000)})()')
 const r=await c.run('({holes:lab.holes,checked:lab.checked,net:lab.net,memory:lab.memory()})');results.jump={out,...r};console.log('  ',JSON.stringify(out),JSON.stringify(r))
 check(!r.holes,'no hole in '+r.checked+' frames');check(r.net.aborted>0,r.net.aborted+' downloads stopped because nobody needed them any more');check(r.memory.evictions>50&&r.memory.gpuMB<130,'the other places were given back: '+r.memory.evictions+' tiles, '+r.memory.gpuMB+' MB left');check(out.every(v=>v.there&&v.ms<4000),'ready after '+out.map(v=>v.ms).join('/')+' ms')
})

if(want('plain'))await page('gate=0&proof=1&cpu=1&multi=0&profile=phone',async c=>{
 console.log('plain: no workers, no multi draw, phone profile, started 400 m up')
 await c.run('lab.start(0,0,400,0,-1.2)');const s=await c.run('({ms:lab.city.stats.ms.update,holes:lab.holes})')
 await fly(c,{speed:80});const r=await c.run('({holes:lab.holes,checked:lab.checked,memory:lab.memory()})');results.plain=r;console.log('  ',JSON.stringify(s),JSON.stringify(r))
 check(!r.holes,'no hole in '+r.checked+' frames');check(r.memory.states.visible>100,'tiles arrive: '+r.memory.states.visible+' visible')
})

if(want('lost'))await page('gate=1&proof=1',async c=>{
 console.log('lost: the graphics context disappears for a moment')
 await c.run('lab.start(0,300,46,0,-.34)');const a=await c.run('lab.memory()')
 await c.run('(async()=>{const x=lab.renderer.getContext().getExtension("WEBGL_lose_context");x.loseContext();await lab.rest(300);x.restoreContext();await lab.rest(300);await lab.city.ready(0,300,200);await lab.rest(3000);lab.holes=lab.checked=0;await lab.rest(1000)})()')
 const b=await c.run('lab.memory()'),r=await c.run('({holes:lab.holes,checked:lab.checked,seen:lab.seen,instances:lab.city.stats.instances,error:lab.city.stats.error})');console.log('  ',JSON.stringify(a),JSON.stringify(b),JSON.stringify(r))
 check(b.shown>=a.shown*.9&&r.holes===0&&r.checked>10,'the town is back: '+a.shown+' and '+b.shown+' tiles, '+r.holes+' holes');check(b.instances>=a.instances*.9,'prototypes are back: '+a.instances+' and '+b.instances)
 c.messages.length=0
})

if(want('shade'))await page('gate=0',async c=>{
 console.log('shade: casters behind the camera')
 await c.run('lab.start(0,120)');await c.run('lab.rest(2500)')
 const r=await c.run(`(()=>{const T=lab.T,l=lab.scene.children.find(o=>o.isDirectionalLight&&o.userData.half===300),s=l.shadow.camera;s.updateMatrixWorld();const f=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(s.projectionMatrix,s.matrixWorldInverse)),e=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(lab.camera.projectionMatrix,lab.camera.matrixWorldInverse));const list=lab.city.castList(f),b=new T.Box3();let hidden=0;for(const c of list){b.min.fromArray(c.box);b.max.fromArray(c.box,3);if(!e.intersectsBox(b))hidden++}return {list:list.length,hidden,draws:lab.city.stats.shadowDraws}})()`)
 results.shade=r;console.log('  ',JSON.stringify(r));check(r.hidden>0,r.hidden+' of '+r.list+' casting ranges lie in tiles outside the picture')
})

if(want('gate'))for(const on of [0,1])await page('shadows=1&gate='+on,async c=>{
 console.log('gate '+(on?'on':'off')+': 24 objects with new programs appear in one frame')
 await c.run('lab.start(0,120)');await c.run('lab.rest(2000)')
 const r=await c.run(`(async()=>{const S=lab;S.recording=true;S.log.length=0;await S.rest(300);const n=S.log.length,a=S.strangers(18,{x:0,z:96}),b=S.strangers(6,{x:0,z:90,y:4,kind:'instanced'}),t0=performance.now()
  let ready=0;for(let k=0;k<2400;k++){await S.rest(25);if(S.gate?(S.gate.stats.skipped===0&&k>4):k>30){ready=performance.now()-t0;break}}
  const appear=S.log.slice(n);S.log.length=0
  // A material that changes while it is on screen must keep drawing.
  a[0].material.userData.edition=1;a[0].material.needsUpdate=true;let drawn=0,frames=0;const old=a[0].onBeforeRender;a[0].onBeforeRender=()=>{drawn++};const f0=S.city.stats.frame;await S.rest(4000);frames=S.city.stats.frame-f0;a[0].onBeforeRender=old
  const change=S.log.slice();S.recording=false
  return {ready:Math.round(ready),worstRender:Math.max(...appear.map(r=>r.render)),worstGap:Math.max(...appear.map(r=>r.gap)),maxSkipped:Math.max(...appear.map(r=>r.skipped)),changeRender:Math.max(...change.map(r=>r.render)),changeGap:Math.max(...change.map(r=>r.gap)),drawn,frames,gate:S.gate?.stats}})()`)
 results['gate'+on]=r;console.log('  ',JSON.stringify(r))
 if(on){check(r.maxSkipped>=20,r.maxSkipped+' objects waited outside the frame');check(r.worstRender<results.gate0?.worstRender*.5||!results.gate0,'worst render call '+r2(results.gate0?.worstRender||0)+' ms without, '+r2(r.worstRender)+' ms with the gate');check(r.drawn>=r.frames*.95,'the changed material was drawn in '+r.drawn+' of '+r.frames+' frames')}
})

// The cooked town with its own materials: what a visitor gets, and what it costs.
if(want('real')&&existsSync(real+'/city.json')){
 mkdirSync('.venv/shots/runtime',{recursive:true});results.real={views:[]}
 const views=[['hall',-127.77,7.1,-707.86,-.2,0],['stage',48,9.4,-324,2.4,0],['main',114,9.3,-367,2.65,0],['street',-200,8,-400,.9,0],['drone',48,70,-180,0,-.45],['far',0,240,300,0,-.42]]
 await page('gate=1&surface=town',async c=>{
  console.log('real: the cooked town, 1280 x 720')
  const [,x,y,z,yaw,pitch]=views[0],start=await c.run(`lab.start(${x},${z},${y},${yaw},${pitch})`);console.log('  start',JSON.stringify(start),JSON.stringify(await c.run('lab.memory()')));results.real.start=start
  for(const [name,x,y,z,yaw,pitch] of views){
   const go=await c.run(`lab.teleport(${x},${z},${y},${yaw},${pitch})`);await c.run('lab.rest(3500)');const row={name,ms:go.ms}
   for(const hide of [1,0,1,0]){
    await c.run(`(async()=>{lab.city.profile.hide=${hide};await lab.rest(150);lab.log.length=0;lab.recording=true;await lab.rest(1300);lab.recording=false})()`)
    const d=digest(await c.run('lab.log.splice(0)')),k=hide?'hide':'all',o={gpu:d.gpu.median,cull:d.cull.median,draw:d.draw.median,render:d.render.median,calls:d.calls.median,trisM:d.trisM,propsM:r2(d.props.median/1e6)};row[k]=row[k]?.gpu<o.gpu?row[k]:o
   }
   await c.run('lab.city.profile.hide=1');row.gpuMB=(await c.run('lab.memory()')).gpuMB
   results.real.views.push(row);console.log('  ',JSON.stringify(row))
   const r=await c.send('Page.captureScreenshot',{format:'jpeg',quality:86});writeFileSync('.venv/shots/runtime/town-'+name+'.jpg',Buffer.from(r.data,'base64'))
  }
  // Along the streets and back in the air.
  await collect(c);const before=await c.run('lab.memory()')
  for(const [what,points,o] of [['drive',[[-127,-707],[-60,-500],[0,-400],[90,-250],[143,-293],[300,0]],{speed:16,alt:10,pitch:-.03}],['fly',[[300,0],[-900,600],[-700,-900],[200,-700],[-127,-707]],{speed:45,alt:70,pitch:-.35}]]){
   await c.run('lab.recording=true');await c.run(`lab.fly(${JSON.stringify(points)},${JSON.stringify(o)})`);await c.run('lab.recording=false')
   const d=digest(await c.run('lab.log.splice(0)'));results.real[what]=d;console.log('  '+what,JSON.stringify(d))
   check(d.update.p99<=3,what+': update p99 '+d.update.p99+' ms, worst '+d.update.worst+' ms, manager over 3 ms in '+d.streamingOver+' of '+d.frames+' frames, over 25 ms '+d.over25)
  }
  await c.run('lab.rest(2500)');await collect(c);const after=await c.run('lab.memory()');results.real.memory=[before,after];console.log('  memory',JSON.stringify(before),JSON.stringify(after));check(!after.errors&&after.gpuMB<700,'graphics memory '+before.gpuMB+' and '+after.gpuMB+' MB, no failed tile')
 },'/packed/')
 await page('gate=0&shadows=0&proof=1',async c=>{
  console.log('real: holes, every frame read back at 320 x 180')
  await c.run('lab.start(-127,-707,46,0,-.34)')
  for(const [points,o] of [[[[-127,-707],[0,-400],[143,-293],[300,0]],{speed:20,alt:11,pitch:-.12}],[[[300,0],[-900,600],[-700,-900],[-127,-707]],{speed:60,alt:90,pitch:-.45}]])await c.run(`lab.fly(${JSON.stringify(points)},${JSON.stringify(o)})`)
  const r=await c.run('({checked:lab.checked,holes:lab.holes,worst:lab.worstHole,holePixels:lab.holePixels,pixels:lab.pixels})'),again=await c.run('lab.again()'),own=again.filter(a=>a.then>a.settled+2);results.real.holes={...r,again}
  console.log('  ',JSON.stringify(r),JSON.stringify(again.slice(0,12)));check(!own.length,r.holes?r.holes+' of '+r.checked+' frames show gaps, of '+again.length+' looked at again '+own.length+' had more of them than the finished town':'no hole in '+r.checked+' frames')
 },'/packed/')
}

await finish();server?.close()
if(opt('json'))writeFileSync(opt('json'),JSON.stringify(results,null,1))
console.log(failures.length?failures.length+' checks failed':'all checks passed');process.exit(failures.length?1:0)
