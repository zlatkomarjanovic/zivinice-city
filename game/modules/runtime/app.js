import {clock} from './world-clock.js'
import {settings,gate as lensGate} from './hud-settings.js'
import {createMenu} from './hud-menu.js'
import {titaHousing,titaHeight} from './tita-housing.js'
import {numbered} from './hud-map.js'
import './engine/keep-canvas.js'
import {lanterns} from './park-details.js'
import {environmentProbe,substrateFor} from './radiance.js'
import {createPBR} from './pbr.js'
import {visibleTransforms} from './world-transforms.js'
import entryPrograms from './engine/entry-programs.json' with {type:'json'}
import {baseNormals,baseColour,baseSphere} from './engine/base-visuals.js'
import {loadKit} from './kit.js'
import {loadParishAssets} from './congregation.js'
import {mouseLook,gaze,cameraControls,preferences} from './look.js'
import {createUI} from './ui.js'
import {elvisa,prepareElvisa} from './elvisa.js'
import {streetPlates} from './streets.js'
import {raiseSigns} from './sign-plan.js'
import {yardSpots,yardCars} from './yard-spots-data.js'
import {publicOffices,officeSites} from './public-offices.js'
import {seasonYards} from './yard-season.js'
import {trimWalkTrees} from './walk-route.js'
import {prepareWalkCentre,walkCentre,bankCars} from './walk-centre.js'
import {prepareWalkStart,walkStart} from './walk-start.js'
import {site} from './mosque-shell.js'
import {fitBays,bayHeight,streetCars} from './civic-bays.js'
import {roundMonte} from './monte-plan.js'
import {centreWalk} from './monte-walk.js'
import {haremCars} from './mosque-wing.js'
import {haremHeight,retireHouse,clearHouse,clearAwnings,retired} from './sebilj-site.js'
import {centreSquare} from './centre-square.js'
import {civicWalk,prepareCivicWalk,pavingHeight} from './civic-walk.js'
import {parkCafe,removeCafeAwning} from './park-cafe.js'
import {courtyardWater} from './history-sebilj.js'
import {firstDome as buildDome} from './mosque-body.js'
import {prayerHall} from './prayer-hall.js'
import {walkBulevar} from './walk-bulevar.js'
import {pijaca,preparePijaca} from './pijaca.js'
import {nearOnly} from './engine/near-only.js'
import {markanova,prepareMarkanova} from './markanova.js'
import {walkSchool,prepareWalkSchool} from './walk-school.js'
import {prepareWalkEnd,walkEnd,adenCars} from './walk-end.js'
import {streetWalk} from './walk-player.js'
import {review} from './review.js'
import {prepareBingo,bingoCross} from './bingo-cross.js'
import {prepareEast,east} from './east.js'
import {sites,prepareSites} from './sites.js'
import {preparePark,parkLayout} from './park-layout.js'
import {prepareLimex} from './limex.js'
import {prepareCulture,culture} from './culture.js'
import {prepareKonjuh,konjuhSite} from './konjuh.js'
import {rivers} from './rivers.js'
import {dressPaving,stoneUV} from './paving.js'
import {library} from './library.js'
import {church,prepareChurch} from './church.js'
import {station,prepareStation} from './station.js'
import {urban} from './urban.js'
import {connections,oskova} from './mobility.js'
import {transportFinish} from './transport-finish.js'
import {doorstep} from './engine/house-parts.js'
import {neighborhoodLife} from './neighborhood-life.js'
import {bingoForecourt} from './bingo-forecourt.js'
import {residentialFinish} from './residential-finish.js'
import {boulevardFinish} from './boulevard-finish.js'
import {shopStreet} from './shop-street.js'
import {campusFinish} from './campus-finish.js'
import {motorPool} from './meet.js'
import {useKit as useCarKit} from './car-kit.js'
import {omegaMall,prepareOmegaMall} from './omega-mall.js'
import {prepareOmegaHome} from './omega-home-data.js'
import {omegaHome} from './omega-home.js'
import {alije} from './alije.js'
import {consolidate,sweep} from './street-building.js'
import {arrival,centreStart,oldCentre,streetArrival} from './arrival.js'
import {roadInfill} from './road-infill.js'
import {fitRoads} from './road-overrides.js'
import {preparePassage,passage,passageHeadroom} from './passage.js'
import {signals} from './signals.js'
import {fields} from './fields.js'
import {schools,prepareSchools} from './schools.js'
import {openLot,meadow} from './school-lot.js'
import {healthCentre,healthOffset,front as healthFront} from './health-centre.js'
import {schoolStreet} from './school-street.js'
import {boulevard} from './boulevard.js'
import {navWanted} from './nav.js'
import {navJoin} from './nav-join.js'
import {streetPrimer} from './engine/street-primer.js'
import {frameWindow} from './engine/frame-window.js'
import {cockpit} from './cockpit.js'
import {carPlay,seat as autoSeat} from './car-play.js'
import {carCamera} from './car-camera.js'
import {nightDrive} from './night.js'
import {travelDock} from './travel-dock.js'
import {residentialScenes as aerialHomes} from './engine/house-parts.js'
import {toWorld as bingoPoint} from './bingo-levels.js'
import {droneClearance} from './engine/drone-clearance.js'
import {createFPV} from './fpv.mjs'
import {railDetail} from './rail.js'
import {parking} from './parking.js'
import {corridor} from './corridor.js'
import {homes} from './homes.js'
import {sidewalks} from './sidewalks.js'
import {fuel,prepareFuel,clearRoadside,sites as fuelSites} from './fuel.js'
import {YARDS} from './station-yards.js'
import {roomsLive} from './room-live.js'
import {boundaries} from './boundaries.js'
import {trimParkPaths} from './park-paths.js'
import {clearFronts} from './old-fronts.js'
import {openLawns} from './open-lawns.js'
import {groundHoles} from './ground-holes.js'
import {secondSchool} from './second-school.js'
import {courtyard,prepCourt} from './courtyard.js'
import {windows} from './windows.js'
import {lightAside,daylight} from './daylight.js'
import {promenade} from './promenade.js'
import {cutSurface,streetCut} from './highway.js'
import {seats} from './geo-seat.js'
import {setRelief} from './relief.js'
import {hardware,frameClock,districtWork,streamedPhone} from './device-budget.js'
import {bridges} from './bridges.js'
import {withGarage} from './bingo-deep.js'
import {lighting} from './lighting.js'
import {south} from './south.js'
import {nature,grassMask} from './nature.js'
import {forest} from './forest.js'
import {pond} from './nature-pond.js'
import {stationTrees} from './station-trees.js'
import {boundsOf,patchGrid} from './engine/patch-grid.js'
import {locate as alijeLocate,line as alijeLine} from './alije-data.js'
import {player,preparePlayer} from './player.js'
import {createMotion} from './motion.mjs'
import {createGround} from './parkour-ground.js'
import {createParkour} from './parkour-walk.js'
import {createDress} from './body-dress.js'
import {streetPeople} from './street-people.js'
import {renderAudit} from './render-audit.js'
import {surfaces} from './surfaces.js'
import {bodyCamera,createGPU} from './lens.js'
import {worldEvents} from './world-events.js'
import {socialHud} from './social-hud.js'
import {createNet} from './net-client.js'
import {netPlay} from './net-play.js'
import {joinScreen,recallCharacter,newcomer} from './join-screen.js'
import {makeSky} from './atmosphere.js'
import {createWeather} from './weather.js'
import {gameSound} from './sound-game.js'
import {makeCascades} from './cascade.js'
import {openTown,wanted,fetchAhead} from './engine/town.js'
import {firstView} from './engine/first-view.js'
import {homeHooks} from './homes-hooks.js'
import {releaseBase,releaseCooked} from './engine/release.js'
import {chapelQuarter} from './chapel-quarter.js'
import {placeLayers} from './place-layers.js'
import {streetRepairs} from './street-repairs.js'
import {landmarkShells} from './engine/landmark-shells.js'
import {sightlines,prepareSightlines} from './engine/sightlines.js'
import {historyView,findStory,storyArrival} from './history-view.js'
import {lazyPicture,settled,inPlay,restful,paintAll} from './engine/lazy-picture.js'
import {streetLife} from './people-ui.js'
import {streetHud} from './street-hud.js'
import {populate} from './life.js'
import {streetPlan} from './traffic.js'
import {centrePictures} from './engine/centre-pictures.js'
import {solidIndex} from './engine/street-bake.js'
import * as T from './engine/street-geometry.js'
import {programBank,recall,remember} from './engine/program-bank.js'
import {openGraphics,weakGraphics,noteLoss} from './graphics-start.js'
import {fileDesk,describe} from './engine/file-desk.js'
import {startupPulse} from './engine/startup-pulse.js'
import {entryPacing} from './engine/entry-pacing.js'
import {arrivalCut} from './engine/arrival-cut.js'
import {installGate} from './engine/gate.js'
import {pictureStore,origin} from './engine/picture-store.js'
import {gunzip,meshPack} from './mesh-pack.js'
import {treeAtlas} from './tree-cards.js'
const $=s=>document.getElementById(s),canvas=$('world'),clamp=T.MathUtils.clamp,Pi=Math.PI
import {decode64 as b64} from './engine/base64.js'
// A packed asset is base64 text inside the page or {url} of a file beside it.
// What does not arrive is named on the screen with a button to try again (engine/file-desk.js).
// packs: smaller files without loss, ?pack=1 (mesh-pack.js). s.plain is the usual file then.
const desk=fileDesk(),grab=s=>desk.get(s.url,{needed:true}),packs=meshPack(desk)
const inflate=async s=>{if(s?.url)return gunzip(await (await grab(s)).arrayBuffer());const u=b64(s);return gunzip(u.byteLength===u.buffer.byteLength?u.buffer:u.slice().buffer)}
const decompress=async (s,more)=>await packs.open(s,more)??inflate(s?.plain||s)
let primeTimer=0
async function start(){
document.documentElement.dataset.version=__CITY_VERSION__
const bundle=window.WORLD
if(!bundle)throw Error('Podaci grada nisu stigli. Provjeri vezu i pokušaj ponovo.')
packs.use(bundle)
const loading=$('boot').querySelector('span')
const debugStats=new URLSearchParams(location.search).has('stats'),startup=performance.now(),timings=[]
let parkedMs=0
const timing=label=>{if(debugStats)timings.push(label+' '+Math.round(performance.now()-startup)+'/'+Math.round(parkedMs))}
// A long chain of boosted continuations can starve ordinary input and
// worker messages during construction. Give those queues a regular turn.
let lastNormalTurn=0
const yieldMain=()=>{
 const now=performance.now()
 if(now-lastNormalTurn<100&&globalThis.scheduler?.yield)return scheduler.yield()
 lastNormalTurn=now
 if(globalThis.scheduler?.postTask)return scheduler.postTask(()=>{})
 return new Promise(resolve=>setTimeout(resolve,0))
}
async function stage(text){
 timing(text);loading.textContent=text
 await (early?.turn()??yieldMain())
 turn=performance.now()
}
// The town is built in one go of some 20 s. Between two parts of it the page gets a turn,
// so that the browser never takes it for dead and the shader programs keep coming.
let timeline=null,storyShown=false
let turn=performance.now(),early=null
const breathe=()=>{
 // While the arrival screen covers construction, allow one 60 Hz frame
 // per work slice. Keep the short interactive slices when play is visible.
 if(performance.now()-turn>(early?.active?3:early?.shown?7:straight&&!ready?16:10)){
  const t=performance.now()
  return (early?.turn()??yieldMain()).then(()=>{turn=performance.now();if(debugStats)parkedMs+=turn-t})
 }
}

const urls=list=>list.map(s=>s?.url).filter(u=>typeof u==='string')
const waitingFiles=[...new Set(Object.values(bundle.kit||{}).map(s=>s?.batch?.url||s?.url).filter(Boolean))]
if(bundle.files){
 const lightKey=new URLSearchParams(location.search).get('gpu')==='full'?'light':'fine'
 const files=Object.entries(bundle.files).filter(([k])=>!['light','fine'].includes(k)||k===lightKey)
 let loaded=0,complete=0
 const total=files.reduce((sum,[,f])=>sum+f.bytes,0)
 const read=async ([key,file])=>{
  const bytes=await (await desk.get('/'+file.url,{needed:true,bytes:file.bytes,what:describe(key)})).arrayBuffer()
  loaded+=bytes.byteLength
  if(!complete)loading.textContent='Živinice · '+Math.round(100*loaded/total)+'%  /  '+Math.ceil(total/1e6)+' MB'
  return JSON.parse(new TextDecoder().decode(await gunzip(bytes)))
 }
 const pending=files.slice().sort((a,b)=>b[1].bytes-a[1].bytes)
 await Promise.all(Array.from({length:4},async()=>{
  while(pending.length){
   const entry=pending.shift(),obj=await read(entry)
   if(entry[0]==='core')Object.assign(bundle,obj)
   else if(entry[0].startsWith('models'))Object.assign(bundle.kit??={},obj)
   else if(entry[0]==='textures'||entry[0]==='normals')Object.assign(bundle.images||(bundle.images={}),obj)
   else bundle[entry[0]==='fine'?'light':entry[0]]=obj
  }
 }))
 complete=1
 delete bundle.files
 await stage('Učitavam modele i materijale…')
}
// Decode the parish alongside other assets under the loading screen.
let firstStands;const parishFile=bundle.parish,parishAssets=new Promise(r=>firstStands=r).then(()=>decompress(parishFile)).then(raw=>loadParishAssets(T,JSON.parse(new TextDecoder().decode(raw)),async bytes=>{
 const img=await createImageBitmap(new Blob([b64(bytes)],{type:'image/webp'}))
 const canvas=document.createElement('canvas');canvas.width=img.width;canvas.height=img.height
 canvas.getContext('2d').drawImage(img,0,0);img.close()
 return canvas
}))
bundle.parish=null
const asset=async k=>{const r=await fetch('./'+k+'.dat');if(!r.ok)throw Error('Missing '+k);return k==='surfaces'||k==='normals'?r.json():r.text()}
let avatarBytes=Promise.resolve(bundle.player||asset('player')).then(decompress)
bundle.player=null
// Who are you: the first screen, while the town loads behind it (join-screen.js). Pictures,
// links to a view and test programs go straight into the town.
const memory=(()=>{try{return localStorage}catch{return null}})()
const asked=new URLSearchParams(location.search)
const requestedStory=findStory(asked.get('historija'))
if(requestedStory)asked.set('at',storyArrival(requestedStory).join(','))
const requestedSpot=asked.get('at')?.split(',').map(Number)
const fromTour=!!asked.get('tour')&&requestedSpot?.length>=2&&requestedSpot.length<=4&&requestedSpot.every(Number.isFinite)&&requestedSpot.slice(0,2).every(v=>Math.abs(v)<4200)
const spotGiven=requestedSpot?.length>=2&&requestedSpot.every(Number.isFinite)
const dock=travelDock()
const visitDirect=/^\/(?:index\.html|igra\/?|world(?:\.html)?)?$/.test(location.pathname)&&!location.hash.startsWith('#room=')
const straight=!asked.has('join')&&(visitDirect||requestedStory||fromTour||navigator.webdriver||asked.get('entry')==='0'||['photo','view','note','library','audit','frame','walk'].some(k=>asked.has(k))||/^\/lib\/?$/.test(location.pathname))
let allowRest;const afterTerrain=new Promise(r=>allowRest=r)
let rigs=bundle.rigs
let pedestrianData=(straight?afterTerrain:Promise.resolve()).then(()=>rigs||(bundle.rigParts?Promise.all(Array.from({length:bundle.rigParts},(_,i)=>asset('rigs.'+i))).then(parts=>parts.join('')):asset('rigs'))).then(v=>{rigs=null;return decompress(v)}).then(bytes=>JSON.parse(new TextDecoder().decode(bytes)))
bundle.rigs=null
pedestrianData.catch(()=>{})
let chosen=null,whenChosen=()=>{}
const join=joinScreen({people:pedestrianData,storage:memory,enter(c,how){chosen={...c,how};whenChosen(chosen)}})
if(!straight){window.cancelArrival?.();join.open()}else window.arrive?.(33)
if(!bundle.images){
 const [surfaces,normals,light,geo]=await Promise.all(['surfaces','normals','light','geo'].map(asset))
 Object.assign(bundle,{images:{...surfaces,...normals},light,geo})
 for(const k of ['pbr','kit']){
  const parts=await Promise.all(Array.from({length:bundle[k+'Parts']||0},(_,i)=>fetch('./'+k+'.'+i+'.dat').then(r=>r.text())))
  if(parts.length)bundle[k]=JSON.parse(parts.join(''))
 }
}
const dataReady=decompress(bundle.data)
const parts=['light','walk','details','homes','walks','corridor','directory','landscape','roadedges','network','relief'].map(async k=>{if(k!=='light'&&k!=='relief')await afterTerrain
 const raw=await decompress(bundle[k],k==='light'?lightAside:null);bundle[k]=null;return k==='light'?raw:JSON.parse(new TextDecoder().decode(raw))}),extra=Promise.all(parts)
extra.catch(()=>{})
const gpuMode=new URLSearchParams(location.search).get('gpu')
// Default to the lower memory HDR pipeline online. Keep the full local profile
// and allow high-memory devices to opt into supersampled output with ?gpu=full.
// Online too a computer gets the full town, a phone or tablet the lighter one.
const handheld=!!globalThis.matchMedia&&matchMedia('(pointer:coarse)').matches&&!matchMedia('(any-pointer:fine)').matches
const context=await openGraphics(canvas),weak=weakGraphics(context)
const phoneTiles=handheld&&!weak&&streamedPhone(navigator,gpuMode,bundle.city,settings.values)&&wanted(bundle.city,new URLSearchParams(location.search),false)
const reduced=gpuMode==='compact'||(!__PRIVATE_HOME__&&gpuMode!=='full'&&gpuMode!=='light'&&handheld&&!phoneTiles)
// The light town for weak cards: the same streamed town with smaller pictures, shadows and output.
// The compact mode above builds the classic town, which needs even more of the card's memory.
const budget=hardware(context,navigator,gpuMode,weak,reduced,handheld,settings.values),light=budget.light
const renderer=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'})
// Shader programs are linked from here on, while the town is built (engine/program-bank.js):
// first those that this browser needed on its last visit, then the list of the build.
// The streamed town draws with materials of its own and hides most of the classic ones, so it
// has a list of its own (engine/program-list.mjs).
if(budget.limitedTextures)renderer.capabilities.maxTextureSize=1024
const tiled=wanted(bundle.city,new URLSearchParams(location.search),reduced)&&!globalThis.bakeStart
// Reserve the first requests for the map index and material catalogue, then share lanes.
desk.budget(budget.lanes,(budget.limitedTextures||reduced?36:budget.strong?128:80)*1048576)
let restAhead=()=>{}
if(new URLSearchParams(location.search).get('ahead')!=='0'){
 if(tiled)fetchAhead(desk,bundle.city,spotGiven?requestedSpot:centreStart,budget.lanes).catch(error=>console.warn('[startup] files ahead',error))
 desk.ahead(urls([bundle.player,!straight&&bundle.rigs,bundle.sky,bundle.programs]),{priority:'high',lanes:budget.lanes})
 // Car, shop and furniture files use spare lanes behind critical requests.
 restAhead=()=>{restAhead=()=>{};desk.ahead(urls([bundle.geo,bundle.tree,straight&&rigs]),{priority:'high',lanes:1});desk.ahead(waitingFiles,{priority:'low',lanes:Math.max(2,budget.lanes-2)})}
 if(!tiled||new URLSearchParams(location.search).get('early')==='0')restAhead()
}
// The early view of the town. The card links its programs first and nothing beside them: all 200
// at once kept every core busy, and the light of the town came 10 s later.
// The partial street preview is for local engine diagnostics only.
const firstPicture=__PRIVATE_HOME__&&asked.get('early')==='1'&&tiled&&!['view','site','building','drive','walk','fpv','district','photo','audit','note','library','frame'].some(k=>asked.has(k))&&!/^\/lib\/?$/.test(location.pathname)
if(!firstPicture){allowRest();restAhead();firstStands()}
const bankKey=(tiled?'tiles-':'')+(reduced?'compact':light?'light':'full'),bank=new URLSearchParams(location.search).get('bank')==='0'?null:programBank(renderer.getContext(),{fullTown:tiled&&!firstPicture})
if(bank){
 const daylightPreview=firstPicture&&!requestedStory&&!['time','season','night','sunset','photo','view','note','clock','weather'].some(k=>asked.has(k))
 if(firstPicture)bank.pace('first')
 // Link the actual first view during asset transfer. Each context still has
 // to compile its own shaders. Other modes retain the general catalogue.
 const entry=!firstPicture&&entryPrograms[bankKey]
 const fallback=bundle.programs
 const unpack=bytes=>decompress(bytes).then(raw=>JSON.parse(new TextDecoder().decode(raw)))
 const packed=entry?unpack(entry).catch(()=>null):null
 const general=!entry&&fallback?unpack(fallback).catch(()=>null):null
 recall(bankKey).then(async own=>{
  const exact=await packed
  if(exact)bank.open(exact,{exact:true})
  bank.open(own,{own:true})
  if(exact)return
  const list=await (general||(fallback&&unpack(fallback))),mine=tiled?reduced||light?8:4:0
  bank.open(list,{daylight:daylightPreview,mode:list?.programs.some(p=>p.m&mine)?mine:reduced?2:1})
 }).catch(error=>console.warn('[startup] program list',error))
}
bundle.programs=null
// A lost WebGL context invalidates every framebuffer. Never keep submitting
// frames against it. Three recreates its internal state on restoration.
let nextFrame=cb=>requestAnimationFrame(cb)
let travelling=null,gate=null,lost=false,ready=false,frameFailure=null,prepareTravel=false,warmed=false
const resume=$('boot'),message=resume.querySelector('span')
const retry=document.createElement('button')
retry.textContent='Ponovo učitaj u štedljivom režimu'
retry.hidden=true
retry.onclick=()=>{
 const url=new URL(location.href);url.searchParams.set('gpu','light')
 if(url.href===location.href)location.reload();else location.replace(url)
}
resume.append(retry)
canvas.addEventListener('webglcontextlost',e=>{
 e.preventDefault(); lost=true;noteLoss()
 window.cancelArrival?.()
 endTravel()
 resume.hidden=false;retry.hidden=false
 message.textContent='Grafički uređaj se ponovo povezuje…'
})
canvas.addEventListener('webglcontextrestored',()=>{
 lost=false
 if(!ready)return
 renderer.shadowMap.enabled=true;renderer.shadowMap.autoUpdate=false
 renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.needsUpdate=true
 scene.environment.needsUpdate=true
 dirty=refresh=true;retry.hidden=true;resume.hidden=true
})
const scene=new T.Scene(),cam=new T.PerspectiveCamera(65,1,.12,22500)
// Light, sky and the streamed town depend on nothing that is built below. They begin here, so that
// the town can be seen and walked in while the rest is made (engine/first-view.js).
const query=asked
scene.userData.webBudget=reduced
scene.userData.smallPictures=reduced||budget.limitedTextures
avatarBytes=avatarBytes.then(bytes=>preparePlayer(bytes,scene.userData.smallPictures))
avatarBytes.catch(()=>{})
const lights=new T.HemisphereLight(0xc4d9fa,0xecd6b6,1.015);scene.add(lights)
const sun=new T.DirectionalLight(0xffe5bf,3.58);sun.castShadow=true;sun.shadow.mapSize.setScalar(reduced?1536:3072)
sun.shadow.normalBias=.024;sun.shadow.bias=-.000052;sun.shadow.camera.near=8;sun.shadow.camera.far=1550
scene.add(sun,sun.target)
const cascade=makeCascades({scene,renderer,sun,reduced:reduced||light})
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
renderer.shadowMap.autoUpdate=false
scene.fog=new T.FogExp2(0xc8dce6,1e-6)
scene.userData.airOff=()=>!settings.values.fog
const loader=new T.TextureLoader()
const pixel=(r,g,b)=>{const c=document.createElement('canvas');c.width=c.height=1;const p=c.getContext('2d');p.fillStyle=`rgb(${r},${g},${b})`;p.fillRect(0,0,1,1);return c}
const environmentReady=environmentProbe(decompress,renderer,()=>decode(bundle.sky,'image/jpeg',true)).then(map=>{
 map.mapping=T.EquirectangularReflectionMapping
 scene.environment=map;scene.environmentIntensity=.53
 return map
})
const sky=makeSky()
scene.userData.sunDirection=sky.material.uniforms.light.value
scene.userData.surfaceTime=sky.material.uniforms.clock
scene.add(sky)
const sharedLight={night:{value:0},wet:{value:0},pool:{value:null}}
const opening=tiled?openTown({T,renderer,scene,source:bundle.city,desk,reduced:reduced||light,profile:budget.profile,night:sharedLight.night,wet:sharedLight.wet,lamp:sharedLight.pool}).catch(error=>{console.warn('[town] classic fallback',error);return null}):null
const treeReady=decode(bundle.tree,'image/png')
treeReady.catch(()=>{})
let geometryReady=tiled&&!handheld&&!budget.limitedTextures?decompress(bundle.geo):null
geometryReady?.catch(()=>{})
restful(tiled)
const centreFiles=tiled&&!handheld&&straight&&!spotGiven&&!requestedStory&&!asked.has('view')&&!asked.has('drive')&&
 (navigator.deviceMemory||4)>=6&&!navigator.connection?.saveData
const streetPicture=centreFiles?centrePictures(desk,bundle.images,bundle.pbr?.images,decode):decode
const pbr=createPBR(T,bundle.pbr,streetPicture,reduced,{lazy:tiled})
let modelStatus='',waitingKit=false
const kitReady=loadKit(T,bundle.kit,pbr,decompress,scene.userData,(n,total)=>{
 if(waitingKit)window.arrive?.(68+Math.floor(7*n/Math.max(1,total)))
 modelStatus='3D modeli · '+n+' / '+total
 if(waitingKit)loading.textContent=modelStatus
})
bundle.kit=null
kitReady.catch(()=>{})
const gpu=await createGPU(b64(bundle.gpu));bundle.gpu=null
const renderView=bodyCamera(renderer,gpu,reduced,budget)
// 24 hours in 20 minutes and a season in two hours, the same for everybody. A fixed hour in the
// address stops it at an August day, ?season=spring|summer|autumn|winter holds a season.
const visitorStart=!['time','season','night','sunset','photo','view','note','clock'].some(q=>query.has(q))
if(visitorStart&&!query.has('weather'))query.set('weather','suncano')
let clockRuns=!visitorStart&&!['time','night','sunset','photo','view','note'].some(q=>query.has(q))&&query.get('clock')!=='0'
if(query.has('season')||!clockRuns)clock.set({season:query.get('season')||'summer'})
const D=JSON.parse(new TextDecoder().decode(await dataReady))
window.arrive?.(54)
const mappedHeight=numbered(D.blocks)
D.landmarkShells=landmarkShells
const aerialShells=D.blocks.filter(([,id])=>D.openSites.includes(id)).map(row=>[row[0].slice(),mappedHeight(row)+5])
aerialShells.push([[[-90,-78],[82,-78],[82,-27],[62,-27],[62,0],[-61,0],[-61,16.5],[-90,16.5]].map(p=>bingoPoint(...p)),20])
const houseHeight=D.houseHeight=row=>titaHeight(row[1])??mappedHeight(row)
let firstDome,sights,historyMinutes=null,priorHour,lightCycle
const clearView=(x,y,z)=>(sights??=sightlines(D,houseHeight,ground))(cam.position,x,y,z)
function dayCycle(minutes){
 if(minutes===historyMinutes)return
 if(historyMinutes==null)priorHour=clockRuns?null:clock.now().hours
 historyMinutes=minutes
 clock.set({hours:minutes==null?priorHour:minutes/60})
 const c=clock.now()
 lightCycle?.setTime(c.minutes,true,c.sky,clockRuns||minutes!=null)
 renderer.shadowMap.needsUpdate=true
}
bundle.data=null
const grid=D.grid
const fountain=courtyardWater(T,scene,ground)
$('frame3').hidden=true
// The baked light of the town needs the height field and the relief only.
// The light of the first picture needs two of these files, not all eleven.
const energyReady=Promise.all([parts[0],parts[10]]).then(async([light0,relief0])=>{
 setRelief(relief0);await yieldMain()
 return daylight({T,scene,D,skipDistrict:gpuMode==='compact'},light0,sharedLight)
})
energyReady.catch(()=>{})
// Build the final tile materials once. Let the loader cover all compilation
// and stream into the actual scene while the CPU builds streets and traffic.
const priming=!firstPicture&&tiled?Promise.all([opening,energyReady]).then(async([world,sunlight])=>{
 if(!world||!sunlight?.light)return false
 const [px,pz,angle=0,tilt=.085]=spotGiven?requestedSpot:centreStart
 const lens=cam.clone()
 lens.position.set(px,ground(px,pz)+1.78,pz);lens.rotation.set(tilt,-angle,0,'YXZ')
 lens.aspect=innerWidth/innerHeight;lens.updateProjectionMatrix();lens.updateMatrixWorld()
 const boot=world.start({light:sunlight.light,target:new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false})})
 // GPU-only tile attributes cannot be read or cut by the street geometry pass.
 scene.remove(world.city.root)
 await boot
 primeTimer=setInterval(()=>{
  if(lost||document.hidden)return
  const t=world.stats
  if(world.city?.programs.full&&!world.materials.busy()&&t&&!t.queued&&!t.inflight&&!t.finished&&!t.fading)return
  try{world.update(lens,.032,null,true)}catch(e){clearInterval(primeTimer);console.warn('[town] preload',e)}
 },32)
 return true
}):null
priming?.catch(()=>{})
const outputRatio=()=>settings.values.scale/100*Math.min(devicePixelRatio,budget.strong?2:light?1:reduced?1.25:1.45,Math.sqrt(budget.pixels/(innerWidth*innerHeight)))
if(firstPicture){
 const lampsSoFar={poles:[]}
 const handLook=(()=>{try{return preferences(JSON.parse(localStorage.getItem('zv-camera-v1'))).walk}catch{return preferences().walk}})()
 // The hour of the address, as further down.
 const hour=/^([01]?\d|2[0-3]):([0-5]\d)$/.exec(query.get('time')||''),earlyMinutes=clockRuns?null:hour?hour[1]*60+ +hour[2]:query.get('night')==='1'?1320:query.get('sunset')==='1'?1170:visitorStart?840:938
 if(earlyMinutes!==null)clock.set({hours:earlyMinutes/60})
 // A tour deep link is useful as soon as the first street is ready.
 let resumeWalk
 const watching=requestedStory&&straight?new Promise(resolve=>{resumeWalk=resolve}):null
 const openEarly=(street=false)=>{
  if(!street&&!early.shown)return
  if(!firstDome&&Math.hypot(early.spot.x-115.63,early.spot.z+305.72)<650){
   firstDome=buildDome(T);scene.add(firstDome);early.show(firstDome)
   renderer.shadowMap.needsUpdate=true
  }
  if(requestedStory&&straight&&!timeline){
  timeline=historyView({T,renderer,scene,cam,sky,dayCycle,clearView,town:early.town,D,ground,
   enter:()=>early.mouse.release(),leave:()=>{resumeWalk?.();canvas.focus({preventScroll:true})},allowed:()=>street||early.shown})
  early.story=timeline
  timeline.open(requestedStory,true);storyShown=true
  if(asked.has('godina'))timeline.seek(Number(asked.get('godina')))
  if(asked.get('kadar')==='sebilj')timeline.courtyard(true)
 }}
 early=firstView({T,scene,cam,renderer,renderView,cascade,sun,sky,ground,size:outputRatio,start:spotGiven?requestedSpot:centreStart,
  look:()=>handLook,optics:query.get('lens')!=='0',third:query.get('camera')!=='first',
  fountain,opening,energy:energyReady,environment:environmentReady,preview:straight?requestedStory:null,
  onStoryFailure:()=>{storyShown=false},
  onStreet:watching&&!['grad','konjuh'].includes(requestedStory.id)?()=>openEarly(true):null,
  // Once the first ground is in memory, the remaining map data can
  // download and inflate while the first picture's shaders are linking.
  onGround:budget.strong&&!handheld&&!requestedStory?allowRest:null,
  person:async light=>{const a=await player({add(){},userData:scene.userData},await avatarBytes,light);light.finish(a.group);return a},
  clock:()=>{const c=clock.now();return {minutes:historyMinutes??earlyMinutes??c.minutes,sky:c.sky,season:c.season,runs:clockRuns||historyMinutes!=null}},
  makeWeather:light=>createWeather({T,scene,D,ground},{energy:light,sky,renderer,query,clock,still:!clockRuns}),
  makeNight(light){
   const night=nightDrive({T,scene,ground},lampsSoFar,light,sun,lights,sky,{color:new T.Color()},gpu,renderer)
   night.lamps=list=>{lampsSoFar.poles.push(...list.poles);if(light.night.value>.001)night.rebuild()}
   return night
  }})
 bank?.pace('first')
 // Nothing else is built until the first picture is there, but not for long on a slow line.
 const direct=requestedStory&&straight
 await Promise.race([early.open,new Promise(r=>setTimeout(r,direct?40e3:25e3))])
 if(early.shown)openEarly()
 else early.open.then(()=>openEarly()).catch(error=>console.warn('[history]',error))
 // A direct story has its own fully streaming world. Keep traffic, interiors,
 // conversations and the second copy of the baked scene off its frame loop.
 if(watching&&early.shown&&timeline?.active){
  await Promise.race([watching,early.closed])
 }
 bank?.pace('build')
}
timing('Početni pogled')
allowRest();restAhead();firstStands()
const [details,housingData,walkData,corridorData,landscape,network,reliefData]=await Promise.all([2,3,4,5,7,9,10].map(i=>parts[i]))
window.arrive?.(61)
timing('Podaci karte')
setRelief(reliefData)
// Measured corrections to the mapped roads, before anything reads them.
await breathe()
const roadFit=fitRoads(D,{network,walkData,housingData})
trimParkPaths(D)
// Small open drains that the first map left out (relief.py).
if(reliefData?.ditches)D.roads.push(...reliefData.ditches)
// The map leads a street through the parking of Prva osnovna (school-lot.js).
await breathe()
try{openLot(D,walkData);meadow(landscape)}catch(e){console.error('[schools]',e)}
const omit=new Set([...housingData.omit,...corridorData.omit])
const bespoke=new Set([101,7643,8217,9301,119,54,209,387])
const notHomes=new Set([...corridorData.bg,...bespoke])
corridorData.facades=corridorData.facades.filter(([id])=>!bespoke.has(id))
for(const k of ['links','doors'])housingData[k]=housingData[k].filter(row=>!notHomes.has(row[0]))
D.trees=D.trees.filter((_,i)=>!omit.has(i))
await breathe()
prepareBingo(walkData,D,housingData,corridorData)
prepareElvisa(D,housingData,corridorData)
prepCourt(D,housingData)
await breathe()
prepareSchools(D)
prepareCulture(D)
await breathe()
preparePark(D)
await breathe()
prepareLimex(D,housingData,corridorData)
await breathe()
prepareFuel(D)
await breathe()
clearRoadside(D,housingData,walkData,landscape)
const pumpShell=D.blocks.findIndex(([,id])=>id===238964241)
housingData.links=housingData.links.filter(([i])=>i!==pumpShell)
D.trees=D.trees.filter(([x,z])=>{
 const u=-.511*(x-337)-.86*(z+305),v=.86*(x-337)-.511*(z+305)
 return u< -13||u>25||v< -8||v>12
})
retireHouse(D,housingData,corridorData)
await breathe()
prepareSites(D,housingData,corridorData)
prepareEast(D,housingData,corridorData)
await breathe()
prepareKonjuh(D,housingData,corridorData,details)
// The town is dressed for Christmas from 1 December to 7 January, ?christmas=0 or 1 overrides it.
const season=new URLSearchParams(location.search).get('christmas'),today=new Date()
const christmas=season?season==='1':today.getMonth()===11||today.getMonth()===0&&today.getDate()<=7
prepareChurch(D,housingData,corridorData,christmas)
await breathe()
prepareStation(D,housingData,corridorData)
preparePassage(D,housingData,corridorData)
prepareWalkStart(D,housingData,corridorData)
prepareWalkEnd(D,housingData,corridorData)
await breathe()
prepareWalkCentre(D)
preparePijaca(D,housingData,corridorData)
prepareMarkanova(D,housingData,corridorData)
prepareWalkSchool(D,housingData,corridorData)
prepareOmegaHome(D,housingData,corridorData)
await breathe()
prepareOmegaMall(D,housingData,corridorData)
D.trees=trimWalkTrees(D.trees)
prepareCivicWalk(D)
// Remove generated crowns clipping the M-18 decks and eastern walkway.
const intrusions=[[586.5,518.2],[596.7,1265.5],[-1877.7,-2586.6],[9.104,-252],[-153.08,-827.22],[-154,-825.59],[315.82,-342.6],[-144.64,-822.25],[586.3,1105.45]]
D.trees=D.trees.filter(([x,z])=>!intrusions.some(([a,b])=>Math.abs(a-x)<.08&&Math.abs(b-z)<.08))
D.trees=D.trees.filter(([x,z,h])=>!(Math.abs(x+388.33)<.1&&Math.abs(z+424.62)<.12))
D.places.push(['Podvožnjak Oslobođenja',295.7,-340,1.225],['Nadvožnjak M-18',355,-304,-.535],['Podvožnjak kod dvorane',-161.7,-804.88,.594],['Željeznički nadvožnjak M-18',605.87,1158.94,-.024],['Podvožnjak Armije BiH',494.03,1036.87,.01],['Oslobođenja 23',11,-236,-.604],['Fasade Oslobođenja',127,-281,-2.26],['Prema Konjuhu',130.3,-282.8,-1.876],['Ulica Alije Izetbegovića',29,-232,-.353])
const fpv=createFPV()
let motion=createMotion(),parkour,shoulderBump=null
let mouse,zoomRemaining=0,takeoff=null
const viewInput=gaze()
const tuning=cameraControls(document,()=>{viewInput.clear();dirty=true})
let journey
let roll=0,dolly=0,phase=0,flight=null,lastMap=0
let optics=new URLSearchParams(location.search).get('lens')!=='0'
$('optics').checked=optics
const businesses=D.shops=bundle.shops.filter(row=>row[1]!=='fuel')
for(const b of businesses){
 if(b[7]===1334645140)b[0]='Apoteka Adonis'
 if(b[7]===12481801443)b.splice(4,3,5.45,-239.30,-.353)
}
$('optics').onchange=()=>{optics=$('optics').checked}
$('counts').textContent=businesses.length+' mapped businesses and services, '+businesses.filter(q=>q[0]).length+' with names. Locations and tenants can change.'
D.places[0].splice(1,3,...centreStart)
// Under the station canopy, clear of its row of pillars.
D.places[4].splice(1,3,-54.2,178.25,-2.092)
function ground(x,z){
 const u=clamp(x/20+210,0,419.999),v=clamp(z/20+210,0,419.999),i=u|0,j=v|0,a=u-i,b=v-j
 return oskova(x,z)+streetCut(x,z)+(grid[j][i]*(1-a)+grid[j][i+1]*a)*(1-b)+(grid[j+1][i]*(1-a)+grid[j+1][i+1]*a)*b
}
const tex={},mats={}
async function decode(s,mime='image/jpeg',reflection=false){
 if(typeof createImageBitmap==='function'){
  try{
   const options={imageOrientation:'flipY',premultiplyAlpha:'none'}
   if(reflection)Object.assign(options,{resizeWidth:1024,resizeHeight:512,resizeQuality:'high'})
   const picture=async res=>{const image=await createImageBitmap(await res.blob(),options);origin.set(image,()=>grab(s).then(picture));return image}
   if(s?.url){
    // The game runs without a picture: a grey one stands in until the file arrives.
    let tex=null,late=null
    const res=await desk.get(s.url,{needed:reflection,late:async res=>{late=await picture(res);tex.dispose();tex.image=late;tex.needsUpdate=true;delete tex.userData.pendingPicture;tex.userData.arrived?.(late)}})
    tex=new T.Texture(res?await picture(res):pixel(136,134,128));if(!res)tex.userData.pendingPicture=true;tex.flipY=false;tex.needsUpdate=true;return tex
   }
   const blob=new Blob([b64(s)],{type:mime}),again=()=>createImageBitmap(blob,options),bitmap=await again()
   origin.set(bitmap,again)
   const tex=new T.Texture(bitmap);tex.flipY=false;tex.needsUpdate=true;return tex
  }catch(error){if(s?.url)console.warn('[startup] picture',s.url,error)}
 }
 return loader.loadAsync(s?.url||'data:'+mime+';base64,'+s)
}
// With tiles most objects built below are only kept for their logic and never drawn.
// Their pictures stay on the server until something visible asks for one.
const later=(key,s)=>{const t=new T.Texture(key.endsWith('_nor')?pixel(128,128,255):key.endsWith('_rough')?pixel(190,190,190):pixel(128,128,124));t.flipY=false;t.needsUpdate=true;return lazyPicture(t,()=>streetPicture(s))}
const queue=Object.keys(bundle.images)
await Promise.all(Array.from({length:4},async()=>{
 while(queue.length){
 const key=queue.pop()
 const t=tiled?later(key,bundle.images[key]):await decode(bundle.images[key]);delete bundle.images[key]; t.anisotropy=reduced?4:8;t.colorSpace=(key.endsWith("_nor")||key.endsWith("_rough"))?T.NoColorSpace:T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;tex[key]=t
 }
}))
// Project the building footprint contacts into a second UV channel.
const contact=document.createElement('canvas')
contact.width=contact.height=2048
const pen=contact.getContext('2d')
pen.fillStyle='white';pen.fillRect(0,0,2048,2048)
pen.translate(1344,1640);pen.scale(1.45,1.45)
pen.beginPath()
for(const [polygon,id] of D.blocks){
 if(id===retired||D.retired?.has(id))continue
 const [X,Z]=polygon[0]
 if(X< -1000||X>550||Z< -1200||Z>350)continue
 pen.moveTo(X,Z)
 for(const [x,z] of polygon)pen.lineTo(x,z)
 pen.closePath()
}
pen.fillStyle='#151c26';pen.shadowColor='rgba(20,26,34,.6)';pen.shadowBlur=12;pen.fill()
pen.shadowColor='rgba(18,26,36,.83)';pen.shadowBlur=4;pen.fill()
pen.shadowColor='transparent'
const shade=document.createElement('canvas')
shade.width=shade.height=64
const brush=shade.getContext('2d'),falloff=brush.createRadialGradient(32,32,0,32,32,31)
falloff.addColorStop(0,'rgba(10,15,12,.73)');falloff.addColorStop(.48,'rgba(28,37,34,.42)');falloff.addColorStop(1,'rgba(37,43,41,0)')
brush.fillStyle=falloff;brush.fillRect(0,0,64,64)
const lanes=connections(D,network)
// Clear only the short roadside bays, on both billboard and mesh tree tiers.
const roadside=patchGrid(network.checks.map(([x,z,q,w],j)=>{
 const c=Math.cos(q),s=Math.sin(q),offset=(j%2?-1:1)*(w/2+2.27)
 // Circumscribe the 4.2 by 15.8 metre test before the exact projection.
 const cx=x+c*offset,cz=z+s*offset
 return {x,z,c,s,offset,x0:cx-8.2,x1:cx+8.2,z0:cz-8.2,z1:cz+8.2}
}))
D.trees=D.trees.filter(([X,Z])=>!roadside(X,Z).some(({x,z,c,s,offset})=>
 Math.abs((X-x)*c+(Z-z)*s-offset)<2.1&&Math.abs((X-x)*s-(Z-z)*c)<7.9))
const nearAlije=boundsOf(alijeLine,18.01)
openLawns(D)
const groveCells=new Map()
for(const tree of D.trees){
 const [a,b,h]=tree
 if(nearAlije(a,b)&&alijeLocate(a,b).distance<18)continue
 const key=Math.floor(a/64)*2048+Math.floor(b/64)
 if(!groveCells.has(key))groveCells.set(key,[])
 groveCells.get(key).push(tree)
 if(a>=-915&&a<475&&b>=-1118&&b<265)pen.drawImage(shade,a-.48*h,b-.58*h,1.12*h,1.07*h)
}
pen.resetTransform();pen.shadowColor='transparent';pen.lineWidth=12;pen.strokeStyle='white';pen.strokeRect(0,0,2048,2048)
const occlusion=new T.CanvasTexture(contact);occlusion.channel=1
const flat=['park','yard','pitch','square','plaza','road','path','rail','water','stripe','grass','forest','field']
for(const [k,[c,im]] of Object.entries(D.materials)){
 const glazed=k.startsWith('iron')||['glass','blueglass','skyglass','patina','copper','archGlass','crownMetal','oxidised'].includes(k)
 const weathered=['pink','apricot','white','ivory','blue','cream','hall','workshop','tile','rust','flat','grass','road','yard','plaza','square'].includes(k)
 const opt={vertexColors:weathered,color:'#'+c,map:tex[im]||null,side:T.DoubleSide,flatShading:true}
 if(tex[im+'_rough'])opt.roughnessMap=tex[im+'_rough']
 if(tex[im+'_nor']){
  opt.normalMap=tex[im+'_nor']
  opt.normalScale=new T.Vector2(.52,.52)
 }
 // Preserve authored colour and normals. Share linear packed channels by substrate.
 const substrate=substrateFor(k)
 // Roof and ground scan layers already project these channels in world
 // space. Avoid duplicate samplers on 16-unit mobile implementations.
 const projected=/^(tile|rust|rowRed|rowWarm|rowBrown|orangeTile|olderTile|slateTile|tileRed|grass|park|pitch|field)$/.test(k)
 if(substrate && !projected && gpuMode!=='compact'){
  const scan=pbr.maps(substrate)
  if(scan){
   // Palette-only geometry carries measured colour. Preserve that albedo
   // rather than tinting it a second time with a dark scan.
   if(/^(stucco|cream|pink|apricot|white|ivory|blue$|hall|workshop|mint|peach|civic|cement|dust|kiln)/.test(k))opt.map??=scan.col
   if(!opt.normalMap&&scan.nor){opt.normalMap=scan.nor;opt.normalScale=new T.Vector2(.24,.24)}
   if(scan.arm){
    opt.roughnessMap??=scan.arm
    if(/^(iron|metal|silver|shaft|tankRib)/.test(k))opt.metalnessMap=scan.arm
   }
  }
 }
 const windowGlass=/^(glass|blueglass|skyglass|archGlass|plantGlass|vitrine)$/.test(k)
 const metallic=glazed||/^(metal|copper|silver|shaft|tankRib|trim|bronze|gold|seam)$/.test(k)
 // Standard dielectric Fresnel (IOR 1.5) for architectural glass. The
 // tint and simulated rooms stay opaque so facade depth is still valid.
 const diffuseOnly=reduced&&!metallic&&!windowGlass&&!opt.normalMap&&!opt.roughnessMap&&!projected&&k!=='forest'
 const m=diffuseOnly?new T.MeshLambertMaterial(opt):new T.MeshStandardMaterial({...opt,
  roughness:windowGlass?.105:metallic?(k==='oxidised'?.64:.43):opt.roughnessMap?1:.86,
  metalness:windowGlass?0:metallic?.77:0,
  envMapIntensity:windowGlass?1.24:metallic?1.03:.56})
 if(flat.includes(k)){m.aoMap=occlusion;m.aoMapIntensity=.77;m.polygonOffset=true;m.polygonOffsetFactor=-.4;m.polygonOffsetUnits=-flat.indexOf(k)-1}
 mats[k]=m
}
dressPaving(T,mats)
await environmentReady;bundle.sky=null
await breathe()
const treeMap=await treeReady;bundle.tree=null
treeMap.colorSpace=T.SRGBColorSpace
$('clouds').oninput=()=>city.weather.hold('cloud',Number($('clouds').value)/100)
await stage('Teren i ceste…')
const roadCuts=await parts[8]
let binary=await (geometryReady||decompress(bundle.geo))
geometryReady=null
window.arrive?.(68)
timing('Geometrija')
let ints=new Int32Array(binary),shorts=new Int16Array(binary)
let start=0
// Buildings in the underpass and river cuts move as one body (geo-seat.js).
const seat=seats(D,ground)
seat.rows(housingData,corridorData)
const exportParts=[],chunks=[],models=[],centre=[]
// Skip only terrain that is already in the validated tile set. Roads,
// walking surfaces and buildings still feed the collision queries.
const streamed=!!(tiled&&!firstPicture&&!asked.has('library')&&!location.pathname.startsWith('/lib')&&!asked.has('classicFacades')&&!asked.has('classicStart'))
const planned=streamed?(await opening)?.prepare(D,exportParts,true):null
const firstCentre=D.parts.findIndex(([k],i)=>k==='oxidised'&&D.parts[i+1]?.[0]==='seam'&&D.parts[i+2]?.[0]==='trim')
if(planned?.facts)seat.prepare(ints,reliefData,planned.facts.source)
let part=-1
for(const [key,count,type] of D.parts){
 part++
 if(planned?.omitBaseTerrain(part,key)){start+=count;continue}
 const pause=breathe();if(pause)await pause
 const g=new T.BufferGeometry(),pos=new Float32Array(count*3),uv=new Float32Array(count*2)
 for(let i=0;i<count;i++){
  let j=(i+start)*4;pos[3*i]=ints[j]*.001;pos[3*i+1]=ints[j+1]*.001;pos[3*i+2]=ints[j+2]*.001
  // Keep the old basin as a submerged backing and distant fallback.
  if(key==='water'&&!type&&(pos[3*i]-44)**2+(pos[3*i+2]+289)**2<4.15**2)pos[3*i+1]-=.135
  uv[i*2]=shorts[2*j+6]/256;uv[i*2+1]=shorts[2*j+7]/256
 }
 if(!type&&(key==='path'||key==='square'||key==='plaza')){
  for(let i=0;i<count;i++)uv.set(stoneUV(pos[i*3],pos[i*3+2]),i*2)
 }
 if(!type)seat.place(pos,key,part)
 start+=count
 g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('uv',new T.BufferAttribute(uv,2))
 const defer=tiled&&!type&&!seat.terrain(key)&&!roadCuts[start-count]
 baseNormals(T,g,defer);baseSphere(T,g)
 if(type){models.push([g,mats[key],type.endsWith('Tree')]);continue}
 clearHouse(g,key)
 clearAwnings(g,key)
 removeCafeAwning(g,key)
 clearFronts(g,key)
 baseColour(T,g,mats[key],ground,defer)
 roadFit.mesh(T,g,key,roadCuts[start-count])
 if(!type&&seat.terrain(key))cutSurface(g,T,['grass','park','yard','plaza','square','forest','pitch','path','road','stripe'].includes(key))
 const mesh=new T.Mesh(g,mats[key]);mesh.receiveShadow=true;mesh.castShadow=!flat.includes(key)
 if(firstCentre>=0&&part>=firstCentre&&part<firstCentre+50)centre.push(mesh)
 exportParts[part]=mesh
 scene.add(mesh);chunks.push([mesh,g.boundingSphere,key==='forest'||key==='grass'])
}
if(start*16!==binary.byteLength)throw Error('Incomplete geometry')
window.WORLD=null;binary=ints=shorts=null;bundle.geo=null;bundle.images=null
const dummy=new T.Object3D()
const pick=Number(query.get('view'))
// Shared production materials and Blender-authored assets (PRODUCTION.md).
waitingKit=true
await stage(modelStatus||'3D modeli…')
let kit=streamed&&planned?null:await kitReady
waitingKit=false
if(tiled)loading.textContent='Učitavam gradske blokove…'
let town=await opening
if(tiled&&!town){paintAll();restful(false)}
const city={tileFacades:!!town&&!asked.has('library')&&!location.pathname.startsWith('/lib')&&!asked.has('classicFacades'),batchStreets:true,reduced,exportParts,T,scene,D,ground,tex,mats,pbr,kit,chunks,centre,parishAssets:await parishAssets,christmas,adenConcept:query.get('aden')!=='2024',historicHotel:query.get('hotel')==='historic'}
if(city.tileFacades&&!query.has('classicStart'))Object.assign(city,planned||town.prepare?.(D,exportParts))
scene.userData.tileFields=city.tileFacades
if(early)Object.assign(city,{turns:breathe,firstLamps:early.lamps})
else if(tiled)city.turns=breathe
city.oldTiles=city.tileFacades&&town.old // first cook only (engine/old-cook.js): never build by tileFacades, the next cook would show it twice
if(kit)useCarKit(kit)
window.arrive?.(75)
await stage('Ulice i poznata mjesta…')
const span=withGarage(await bridges(city),ground)
await breathe()
const waterways=await rivers(city,span)
await breathe()
if(!kit){kit=city.kit=await kitReady;useCarKit(kit)}
const railway=await station(city,span)
await breathe()
const terrainCity={...city,ground:span.land||ground}
titaHousing(terrainCity,housingData)
let riding=null,rideYaw=0,rideSpeed=0,rideCourse=0,rideWidth=.94,rideFirst=true
let lift=0,stepHeight=0,driving=false
// A single exact sample per player position during a frame. Never share a
// height between floors, between frames, or with a neighbouring footstep.
const floorSample={enabled:false,x:NaN,z:NaN,lift:0,step:0,driving:false,sole:null,value:0}
const travel=(a,b)=>span.surface(a,b,lift)
const barrier=(a,b)=>blocked(a,b)||span.blocked(a,b,lift)||life.nearCar(a,b,lift)
passage(city)
await breathe()
const plan=await parts[1]
roundMonte(plan,D,ground)
fitBays(plan)
await breathe()
try{centreWalk(city,plan)}catch(e){console.error('[monte]',e)}
await breathe()
const west=promenade(city,plan,details)
await breathe()
const apartments=south(city)
await breathe()
const walks=await sidewalks(terrainCity,span,plan,walkData)
roadInfill({...terrainCity,land:ground})
await breathe()
const crossing=bingoCross(terrainCity)
await breathe()
const trgovina=elvisa(terrainCity)
await breathe()
await stage('Crkva i centar grada…')
const parish=await church(city)
await breathe()
const eastSide=east(city)
await breathe()
const works=sites(city)
await breathe()
const art=await culture({...city,highwayGround:span.land})
await breathe()
const parkArea=await parkLayout(terrainCity)
await breathe()
const konjuh=await konjuhSite(city)
await breathe()
secondSchool(city)
const campus=await schools(city,works);terrainCity.excludeHouse=city.excludeHouse
await breathe()
const strip=boulevard(city)
await breathe()
const walkFilm=walkBulevar(city)
await breathe()
const firstBlock=walkStart(city)
await breathe()
const parkWalk=walkCentre(city)
await breathe()
const market=pijaca(city)
await breathe()
const markana=markanova(city)
await breathe()
const skolaWalk=walkSchool(city)
await breathe()
const trafficLights=signals(terrainCity,network,lanes)
await breathe()
const meadows=fields({...terrainCity,treeMap,dusk:sky.material.uniforms.dusk},landscape)
landscape.far=landscape.woods=landscape.fields=null
await breathe()
window.arrive?.(79)
await stage('Kuće i dvorišta…')
const court=courtyard(city)
await breathe()
const yards=homes(terrainCity,housingData)
await breathe()
await boundaries(terrainCity,bundle.fences||[],new URLSearchParams(location.search).get('parcels')==='1'?bundle.lines:[],yards.paved)
await breathe()
groundHoles(city)
await breathe()
const district=await corridor(city,corridorData)
await breathe()
const trim=windows(city,corridorData)
await breathe()
const stations=fuel({...city,forecourtGround:span.land})
await breathe()
const lastBlock=walkEnd(city)
await breathe()
const mall=parking(city)
await breathe()
const lamps=lighting(terrainCity)
city.firstLamps?.(lamps)
await breathe()
// After every area that builds along it, so a segment can hide and replace.
await stage('Fasade u ulici Alije Izetbegovića…')
const mainStreet=await alije(terrainCity,stage)
await breathe()
let tcOmega={tick(){},height:()=>null,paved:()=>false,cars:[],view:[84.8,-554.5,2.2985,.2]}
try{tcOmega=omegaMall(city);city.omega=[tcOmega.group,tcOmega.detail,tcOmega.props]}catch(error){console.error('[omega-mall]',error)}
let omegaBlock={tick(){},height:()=>null,paved:()=>false,cars:[]}
await breathe()
try{omegaBlock=omegaHome(city)}catch(error){console.error('[omega-home]',error)}
await breathe()
try{schoolStreet(city)}catch(error){console.error('[schools]',error)}
await breathe()
try{healthCentre(city)}catch(error){console.error('[schools] dom zdravlja',error)}
await stage('Izlozi…')
officeSites(city);sweep(city)
await stage('Sastavljam ulice…')
if(query.get('merge')!=='0'){
 consolidate(city)
 // Group the surviving placements after the footprint sweep. Keep their
 // original matrices, including individual hedge heights and tree rotations.
 for(const group of scene.children){
  if(!/^alije-[1-5]$/.test(group.name))continue
  const rows=new Map()
  for(const o of group.children.slice()){
   if(!o.visible||!kit.has(o.name)||o.children.some(p=>!p.visible))continue
   if(!rows.has(o.name))rows.set(o.name,[])
   o.updateMatrix()
   rows.get(o.name).push([...o.position.toArray(),0,1,o.matrix.clone()])
   group.remove(o)
  }
  for(const [name,list] of rows){
   const far=name.startsWith('tree_')?530:name.startsWith('shop_')?420:240
   group.add(kit.field(name,list,{cell:44,near:[48,120],far,placed:true}).group)
  }
 }
}
window.arrive?.(84)
await stage('Svjetlo i prolaznici…')
if(firstDome)city.firstDome=firstDome
const hall=prayerHall(city)
await breathe()
const squareDetail=centreSquare(city)
await breathe()
const plaza=civicWalk(city),parkBar=parkCafe(city)
await breathe()
const garage=motorPool(terrainCity,lanes,network,mall)
const transport=transportFinish({...terrainCity,mall,span})
const residential=residentialFinish(terrainCity)
if(city.tileFacades)city.drawn?.('block-frontage')
const promenadeDetails=boulevardFinish(city)
const fuelDetails=bingoForecourt(city,span.land)
const forecourts=campusFinish(city)
const shopWalk=shopStreet(city,lanes,network.rules)
publicOffices(city)
await breathe()
const laneMap=streetPlan(garage.lanes,network.rules)
await breathe()
D.places.push(...stations.places.slice(0,7))
D.places.push(['Dubravska',-579.47,-1099.86,1.388])
const levels=new Map(corridorData.major.map(q=>[q.name,({'map destination only':'Map pin','base footprint':'Footprint','existing landmark':'Landmark','existing Konjuh models':'Landmark','fuel scene':'Station','estimated street facade':'Facade'})[q.model]]))
D.places.push(...district.places)
const highwayTour=[['Limex · prilaz iz Bosanske',-152.08,-860.42,-.17,.211],['M-18 · prema dvorani',376.2,-267.1,-.521],['M-18 · iznad Bosanske',-88.48,-794.51,-.963],['Bosanska · podvožnjak',-161.7,-804.88,.594],['Oslobođenja · podvožnjak',295.7,-340,1.225],['Izložba · Hotel Konjuh',40.48,-534.54,-.595,.047]]
const tour=[railway.places[0],trafficLights.places[0],...firstBlock.places,...walkFilm.places,...parkWalk.places,...market.places,...markana.places,...trgovina.places,...art.places,...parkArea.places,...highwayTour,['HIFA OptiMax · M-18',...stations.places[7].slice(1)],...works.places,...eastSide.places,...konjuh.places,...railway.places.slice(1),...parish.places,...garage.places,...court.places,['Oskova · most',-654.5,-641,-.76,-.23],['Prema Oskovi',-519.19,-682.35,-1.876,.045],...campus.places,...strip.places,...trafficLights.places.slice(1),['Prolaz · Oslobođenja',112.9,-266.9,2.896,-.019],['Oranice · istok',1440,-720,-2.19,-.061],['Šumski rub i polja',2520,-820,-1.28,.01]]
tour.push(['Bista Josip Broz Tito',-51.42,-467.88,2.192,.007],['NLB Banka · Alije Izetbegovića',-70.13,-502.99,1.258,.183])
D.places.push(...tour)
const omegaView=['TC Omega · Bulevar',...tcOmega.view]
tour.push(...mainStreet.places,omegaView,...hall.places,...squareDetail.places,parkBar.view)
D.places.push(...mainStreet.places,omegaView,['Omega Home · II krajiške',-470.58,-643.19,0.882,.24])
const directory=await parts[6]
const catalog=directory.map(([id,name,status,view,centre,mask],i)=>{
 const prefix=String(i+1).padStart(3,'0')
 const desc=({'open site':'Open','base footprint':'Base','entry path':'Path','door':'Door','fuel scene':'Station','existing landmark':'Landmark'})[status]||'Est. facade'
 return [prefix+'  '+name,...view,desc,centre,mask,id]
})
const sections={priority:catalog.slice(0,100),highway:catalog.filter(q=>q[7]&1),industry:catalog.filter(q=>q[7]&2)}
let highlight=null
city.skipDistrict=gpuMode==='compact'
lanterns(city)
await breathe()
const energy=await energyReady;energy.dress({mats,pbr})
await breathe()
surfaces(city)
await breathe()
// The weather owns wetness, clouds and haze. The sliders hold one value by hand (weather.js).
if(early)await early.begun
const weather=city.weather=early?.weather||createWeather(city,{energy,sky,renderer,query,clock,still:!clockRuns})
if(town&&energy.light)try{
 await stage('Učitavam grad…')

 // Programs of the tiles have to be made for a picture that is drawn off screen, as the lens
 // does it. Made for the screen they fit nothing: three then linked them again one after the
 // other inside a frame, and the page stood still for 44 s.
 if(early?.booted)await early.booted
 else if(!await priming)await town.start({light:energy.light,target:new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false})})
 if(!early&&town.city.root.parent!==scene)scene.add(town.city.root)
 city.town=town
}catch(error){console.error('[town] tiles are not available, the classic town stays',error);town?.dispose();town=null
 if(city.tileFacades){
  const retryURL=new URL(location.href);retryURL.searchParams.set('engine','classic')
  location.replace(retryURL.href);return
 }
 paintAll();restful(false)}
early?.hang()
$('bounce').onchange=()=>energy.boost.value=+$('bounce').checked
window.arrive?.(88)
await stage('Likovi…')
const actor=early?.actor||await player(scene,await avatarBytes,energy)
renderView.attach(actor.shadows,sun,cascade)
avatarBytes=null
await breathe()
let third=query.get('camera')!=='first'&&!query.has('note')
let water=.42,nightOn=false,sunsetOn=false
const follow=()=>third&&!riding&&!hall.inside(x,z)&&!air&&!driving&&!flight&&!takeoff&&!sandbox&&!journey?.active
function perspective(active){
 third=active;actor.hide();dirty=refresh=true
 $('perspective').setAttribute('aria-pressed',String(third))
 $('aim').hidden=driving||air||follow()
}
$('perspective').onclick=()=>{if(!air&&!driving){journey?.exit();perspective(!third);canvas.focus()}}
function wetLevel(v){
 if(v>0)water=v
 weather.hold('wet',v)
}
// The two sliders and the puddle button show what the weather is heading for.
function showWeather(){
 const v=weather.goal('wet')
 $('rain').value=String(Math.round(v*100));$('clouds').value=String(Math.round(weather.goal('cloud')*100))
 $('water').setAttribute('aria-pressed',String(v>0))
}
weather.listen(showWeather);showWeather()
$('rain').oninput=()=>wetLevel(Number($('rain').value)/100)
$('water').onclick=()=>wetLevel(weather.goal('wet')?0:water)
const green=new T.MeshBasicMaterial({map:treeMap,fog:true,transparent:false,alphaTest:.29,side:T.DoubleSide})
const grove=new T.InstancedMesh(new T.PlaneGeometry(1,1).translate(0,.49,0),green,7400)
grove.frustumCulled=false;grove.castShadow=true
scene.add(grove)
let woodland=null
let x,z,yaw,pitch,alt,air,dirty=true,refresh=true,lastX=1e6,lastZ=1e6
const gameMenu=createMenu(settings),menu=$('gameMenu'),ui=createUI()
ui.weather(weather)
const keys={},stick={x:0,y:0},atlas=$('atlas'),about=$('about')
// Places where a crash has opened a wall. Asked before impacts.js exists, too.
let openings=null
// Rooms one can walk into (room-live.js), made further down.
let inside=null
const openSites=new Set(D.openSites)
const cell=(x,z)=>Math.floor(x/40)*10000+Math.floor(z/40)
const kiosk=[[1,1],[1,-1],[-1,-1],[-1,1]].map(([u,v])=>site(3.72+u*1.61,21.42+v*1.19))
const circles=D.circles.map(([x,z,r])=>[Array.from({length:16},(_,k)=>[x+r*Math.cos(k*Pi/8),z+r*Math.sin(k*Pi/8)])])
const solids=solidIndex(D.blocks,openSites,[[kiosk],...circles])
let parkedM4=null
await breathe()
const furnishings=await urban(terrainCity,network,walks,blocked,housingData)
lamps.poles.push(...(furnishings.lamps||[]))
await breathe()
// Occupy fitted furniture footprints in the existing static index.
for(const [kind,a,b,ang] of furnishings.placements){
 const [w,d]=[[.95,.36],[.243,.243],[.715,.6],[.65,.31],[.17,.17]][kind]
 const c=Math.cos(ang),s=Math.sin(ang)
 const poly=[[-w,-d],[-w,d],[w,d],[w,-d]].map(([u,v])=>[a+c*u+s*v,b-s*u+c*v]);poly.prop=['bench','bin','container','rack','post_metal'][kind]
 const buckets=new Set()
 for(const i of [-1,1])for(const j of [-1,1])buckets.add(cell(a+2*i,b+2*j))
 for(const id of buckets){if(!solids.has(id))solids.set(id,[]);solids.get(id).push(poly)}
}
const streetSigns=streetPlates(terrainCity,lanes,walks,crossing,blocked)
const roadSigns=raiseSigns(terrainCity,{roads:D.roads,crossing,blocked})
await breathe()
const directions={
 say(text){city.hud?.notice(text)},
 tick(text){
  const el=$('streetNote')
  if(el.textContent!==text)el.textContent=text
  el.hidden=!text
 }
}
const lightingCycle=lightCycle=nightDrive(city,lamps,energy,sun,lights,sky,green,gpu,renderer,art)
await breathe()
const slider=$('daytime')
// The clock of the shared world (world-clock.js) runs by itself. changeTime is the hand of the
// player, of a test or of the address: a fixed hour, or a day that goes on from there.
let shownMinute=-1
function runTime(){
 // Local sky overrides do not change the server clock.
 const c=clock.now(),v=Math.floor(c.minutes)
 lightingCycle.setTime(c.minutes,true,c.sky,true)
 if(v!==shownMinute)showTime(v,c)
}
function changeTime(minutes,instant=true){
 dirty=true
 const v=clamp(Math.round(minutes),0,1439)
 if(clockRuns)clock.jump(v/60);else clock.set({hours:v/60})
 const c=clock.now()
 lightingCycle.setTime(v,instant,c.sky,false)
 showTime(v,c)
}
function showTime(v,c){
 shownMinute=v
 const pad=n=>String(n).padStart(2,'0')
 const stamp=pad(Math.floor(v/60))+':'+pad(v%60)
 const night=v<c.dawn-45||v>=c.dusk+45
 const dusk=v>=c.dusk-50&&v<c.dusk+45
 const label=night?'Noć':v<395?'Svitanje':v<660?'Jutro':v<900?'Podne':dusk?'Zalazak':'Poslijepodne'
 nightOn=night;sunsetOn=dusk
 slider.value=v
 slider.setAttribute('aria-valuetext',stamp+' · '+label)
 $('hour').textContent=stamp
 $('hour').title=label
 $('clockBar').classList.toggle('lunar',night)
 $('sunset').setAttribute('aria-pressed',String(dusk))
 $('night').setAttribute('aria-pressed',String(night))
 scene.userData.clockMinutes=v
}
slider.oninput=()=>changeTime(+slider.value)
slider.onpointerup=()=>slider.blur()
function setNight(v,instant=false){changeTime(v===.61?1170:v?1320:938,instant)}
if(clockRuns||historyMinutes!=null)runTime();else changeTime(visitorStart?840:938)
$('night').onclick=()=>setNight(!nightOn)
$('sunset').onclick=()=>setNight(sunsetOn?false:.61)
await breathe()
const walkable=(a,b)=>shopWalk.paved(a,b)?shopWalk.walkable(a,b):transport.walkable(a,b)||forecourts.paved(a,b)?true:crossing.paved(a,b)?crossing.isFootway(a,b):walks.paved(a,b)||!!pavingHeight(a,b)||hall.paved?.(a,b)||market.paved(a,b)||markana.paved(a,b)||skolaWalk.paved(a,b)||omegaBlock.paved(a,b)||tcOmega.paved(a,b)||firstBlock.paved(a,b)||lastBlock.paved(a,b)||walkFilm.paved(a,b)||parkWalk.paved(a,b)||trgovina.paved(a,b)||eastSide.paved(a,b)||art.paved(a,b)||parkArea.paved(a,b)||works.paved(a,b)||konjuh.paved(a,b)||parish.paved(a,b)||railway.paved(a,b)||!!mainStreet.paved?.(a,b)||strip.paved(a,b)||campus.paved(a,b)||court.paved(a,b)||district.paved(a,b)||yards.paved(a,b)
D.market={night:()=>energy.night.value}
const neighbours=streetPeople(scene,city.parishAssets.figures,await pedestrianData,energy,reduced?7:10,{renderer})
pedestrianData=null
await breathe()
// Places for people in the gardens (yard-spots.mjs), read by folk-yards.js.
D.yardSpots=yardSpots()
const neighborhoods=neighborhoodLife(terrainCity,D.yardSpots,blocked)
let gardenYear=null
try{gardenYear=seasonYards({T,scene,ground,kit:city.kit,clock})}catch(e){console.error('[gardens]',e)}
await breathe()
const life=populate({D,neighbours,models:garage,rules:network.rules,stopDistance:(a,b,heading)=>Math.min(trafficLights.stopDistance(a,b,heading),railway.stopDistance(a,b,heading)),plan:await laneMap,lights:trafficLights.controllers,barrier:railway.stopDistance,hour:()=>+slider.value/60,
 junction:crossing,night:()=>energy.night.value,schools:[[-433,-748],[170,-60],[200,-69]],walkable,scene,ground,blocked,cam,span,parking:{...mall,cars:[...mall.cars,...works.cars,...konjuh.cars,...eastSide.cars,...adenCars,...parkArea.cars,...trgovina.cars,...bankCars,...haremCars,...omegaBlock.cars,...shopWalk.cars,...campus.cars,...tcOmega.cars,...(walkFilm.cars||[]),...streetCars,...yardCars,...(D.m18Strip?.cars||[]),...(railway.cars||[])]},hardstanding:(x,z)=>healthOffset(x,z)||shopWalk.height(x,z)||(scene.userData.driveMask?.(x,z)===false ? .078 : 0)||bayHeight(x,z)||haremHeight(x,z)||trgovina.height(x,z)||parkArea.height(x,z)||crossing.height(x,z)||lastBlock.height(x,z)||parkWalk.height(x,z)||walkFilm.height(x,z)||(stations.paved(x,z)?.123:district.paved(x,z)?.17:works.height(x,z)||eastSide.height(x,z)),footHeight:floorStep,liftGetter:()=>lift,roadMeshes:chunks.filter(([m])=>m.material===mats.road).map(([m])=>m.geometry.attributes.position.array)})

// Floor below the shoes of the people (forge-person.js). Where no surface is known: NaN.
scene.userData.floorAt=(a,b)=>{const f=floorStep(a,b);return f>.02?ground(a,b)+f:NaN}
const seated=null
await breathe()
const folk=streetLife({crowd:life.crowd,scene,root:document.body,player:()=>({x,z,y:soleHeight(x,z),yaw,third:follow(),shoulder:actor.rig.shoulder,onFoot:!riding&&!air&&!driving&&!journey?.active&&motion.grounded&&!motion.high&&!parkour?.busy}),
 aim(a,b,k){
  const delta=Math.atan2(Math.sin(a-yaw),Math.cos(a-yaw))
  if(Math.abs(delta)+Math.abs(b-pitch)<.00015)return
  yaw+=delta*k;pitch+=(b-pitch)*k;dirty=true
 },
})
// The grass mask is made further down. Whoever asks for the floor before gets the ground.
let exposed=null
// Use the solid tiles (including roof faces and ledges) from the tile worker.
const walkWorld={base:soleHeight,indoors:blocked,unsafeLanding:(a,b,y)=>life.nearCar(a,b,lift)||life.crowd.blocksFoot(x,z,a,b,y)}
parkour=createParkour({motion,...walkWorld,ground:createGround({solid:(i,j)=>town?.city?.solid?.(i,j)})})
const underfoot=(a,b)=>motion.perched?parkour.top(a,b,motion.feet+.48):soleHeight(a,b)
const game={acts:life.crowd.acts}
city.hud=streetHud()
// traffic=0 keeps moving cars out of the lens for reference photographs.
const stillStreet=query.get('traffic')==='0'?[]:null
function emptyStreet(now){
 // The fleet is created once its models have loaded, so look until it exists.
 if(!stillStreet.length&&now>(stillStreet.next||0)){
  stillStreet.next=now+1000
  scene.traverse(o=>{if(/^(City|Mid|Distant) traffic$|^Traffic lamps$|^Vehicle shadows$/.test(o.name))stillStreet.push(o)})
 }
 for(const m of stillStreet)m.count=0
}
await breathe()
exposed=grassMask(chunks,mats)
await breathe()
const rails=railDetail(city,span)
await breathe()
const plantedGrade=(a,b)=>terrainCity.ground(a,b)+parkArea.turf(a,b)
const plants=nature(scene,D,plantedGrade,blocked,(a,b)=>(exposed(a,b)||parkArea.turf(a,b)>0)&&!shopWalk.paved(a,b)&&!transport.paved(a,b)&&!forecourts.paved(a,b)&&!pavingHeight(a,b)&&!hall.paved?.(a,b)&&D.montePlan?.height(a,b,0)==null&&!crossing.paved(a,b)&&!market.paved(a,b)&&!markana.paved(a,b)&&!skolaWalk.paved(a,b)&&!omegaBlock.paved(a,b)&&!tcOmega.paved(a,b)&&!parkWalk.paved(a,b)&&!firstBlock.paved(a,b)&&!walkFilm.paved(a,b)&&!lastBlock.paved(a,b)&&!trgovina.paved(a,b)&&!works.excludes(a,b)&&!eastSide.paved(a,b)&&!art.paved(a,b)&&!parkArea.paved(a,b)&&!konjuh.paved(a,b)&&!parish.paved(a,b)&&!railway.paved(a,b)&&!waterways.wet(a,b)&&!walks.paved(a,b)&&!mall.paved(a,b)&&!stations.paved(a,b)&&!yards.paved(a,b)&&!court.paved(a,b)&&!district.paved(a,b)&&!campus.paved(a,b)&&!strip.paved(a,b),city.parishAssets,grove)
await breathe()
try{pond(terrainCity)}catch(e){console.error('[nature] pond',e)}
window.arrive?.(91)
for(const [poly,top] of landmarkShells)aerialShells.push([poly,top-ground(...poly[0])+2])
const clearDrone=await droneClearance({D,houseHeight,ground,lamps,breathe,solids,groveCells,network,shells:aerialShells,houses:aerialHomes.get(scene)})
if(!sights&&!globalThis.bakeStart)sights=await prepareSightlines(D,houseHeight,ground,breathe)
try{woodland=forest(terrainCity,{trees:stationTrees(D.trees,waterways.wet),woods:meadows.woods,wet:waterways.wet})}catch(e){console.error('[nature] forest',e)}
await breathe()
const lobby=$('room'),speedo=$('speed')
const sandbox=false
let speed=0,viewOffset=0
if(!__PRIVATE_HOME__)for(const id of ['frame1','frame2','frame3'])$(id).hidden=true
// Everybody is in one world (net-client.js, net-play.js). Rooms exist behind the public page and
// behind the local server, on every other address the game is for one.
const publicRooms=location.origin==='https://zivinice-3d.vercel.app',ownRooms=/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(location.origin)&&(location.port==='8765'||asked.has('net'))
const events=worldEvents(),net=createNet({host:publicRooms?'wss://zivinice-3d-rooms.zlatkomarjanovic-zm.workers.dev':ownRooms?'ws://'+location.host:'',events,store:memory})
try{
 actor.dress=createDress({actor,stock:neighbours.stock});events.on('character',c=>actor.dress?.set(c))
}catch(e){console.error('[body]',e)}
const invitation=location.hash.match(/^#room=([a-z0-9]{8,32})$/)
// Shops of the filling stations, cafés, the health centre, a school and homes to walk into.
try{
 inside=roomsLive({T,scene,blocks:D.blocks,ground,stationGround:id=>id==='optimax'||YARDS[id]?.bench?span.land:ground,lift:()=>lift,stations:fuelSites,health:healthFront,councilFloor:(a,b)=>{const h=D.council?.height(a,b);return h==null?null:h+ground(a,b)},
  player:()=>({x,z,yaw,driving:!!driving,air:!!air,alt,speed}),game:()=>game,hour:()=>+slider.value/60})
 city.inside=inside;life.crowd.sitInside?.(inside.cafes)
}catch(e){console.error('[rooms]',e)}
Object.assign(city,{net,events,join})
const play=netPlay({net,events,life,game,city,floor:soleHeight,view:{
 state:()=>({x,z,y:driving?ground(x,z)+lift:motion.high?motion.feet:soleHeight(x,z)+(motion.jump||0),yaw,driving,air,seated:!!seated,jump:motion.jump||0,talking:!!folk.open,heading:follow()?actor.heading():yaw,hidden:sandbox||!!journey?.active||!!flight,photo:document.body.classList.contains('cinema')}),
 go:(a,b,c)=>moveTo(a,b,c),blocked:(a,b)=>blocked(a,b)||span.blocked(a,b,lift),exitCar(){if(driving)exitCar()},say:text=>directions.say(text),night:()=>energy.night.value}})
// The person on the screen is the person in the town, for everybody (player.js listens as well).
function become(c){
 city.character={id:c.id,gender:c.gender,name:c.name,outfit:c.outfit};events.emit('character',city.character,{local:true});play.menu()
 if(c.how==='solo')net.solo();else if(c.how==='world'){if(!invitation||!net.friends(invitation[1]))net.world()}
 if(!straight||fromTour||asked.has('net'))net.character(city.character)
}
addEventListener('pagehide',()=>net.end())
addEventListener('pageshow',e=>{if(e.persisted)net.wake()})
addEventListener('online',()=>net.retry())
function motor(value){
 keys.Space=keys.jumpTap=0;handbrake=false
 zoomRemaining=0;takeoff=null
 mouse?.reset()
 if(value)life.car.reset(x,z,yaw)
 motion.reset();parkour?.reset();fpv.reset();roll=dolly=phase=0
 changedView=performance.now();driving=value;speed=0;viewOffset=0
 actor.hide()
 $('perspective').disabled=air||driving
 ui.mode(driving?'drive':air?'fly':'walk')
 if(ready)dock.select(driving?'drive':air?'fly':'walk')
 speedo.hidden=!driving;document.body.classList.toggle('motor',driving)
 $('aim').hidden=driving||air||follow()
 $('boost').textContent=driving?'C Exit':'Shift Faster'
 if(driving){pitch=-.205;alt=3.33;$('extra').textContent='Space';$('more').textContent='Handbrake'}
 dirty=refresh=true
}
// Where the own car waits for a player who stands here.
const ownStart=()=>Math.hypot(x-centreStart[0],z-centreStart[1])<3?life.road(127,-277,-1.876):life.road(x,z,yaw)
net.on('seat',id=>{
 if(id){
  if(driving||air){net.seat(null);return}
  const peer=play.friends.all.get(id)
  if(!peer){net.seat(null);return}
  motion.reset();parkour.reset();actor.hide();riding=id;rideYaw=yaw=peer.a.turn;rideSpeed=0;pitch=-.08;rideFirst=true
  directions.say('Suvozač · V pogled · F izađi')
 }else if(riding){
  riding=null
  const a=x+(rideWidth+.77)*Math.cos(rideYaw),b=z+(rideWidth+.77)*Math.sin(rideYaw),deck=lift
  moveTo(a,b,rideYaw,-.08);lift=span.height(x,z,deck)
 }
 dirty=refresh=true
})
function enter(){
 if(riding){net.seat(null);return}
 if(driving){exitCar();return}
 if(!air&&(parkour.busy||motion.high))return
 if(!air&&net.online){
  let dist=4,driver=null
  for(const [id,o] of play.friends.all){
   if(!o.peer.car||!o.box||!o.car?.root.visible)continue
   const d=Math.hypot(o.box.x-x,o.box.z-z,o.car.root.position.y-soleHeight(x,z))
   if(d<dist){dist=d;driver=id}
  }
  if(driver){net.seat(driver);return}
 }
 // On foot the nearest car of the street, else the own one on the nearest road.
 const near=air?null:life.takeCar(x,z)||(parkedM4&&Math.hypot(x-parkedM4.x,z-parkedM4.z)<5?life.takeCar(x,z,6):null)
 mode(false,true)
 if(near){({x,z,yaw}=near);lift=near.level}
 else if(!life.hasGarage&&parkedM4&&Math.hypot(x-parkedM4.x,z-parkedM4.z)<5&&!life.collision(parkedM4.x,parkedM4.z,parkedM4.yaw)){
  ;({x,z,yaw,lift}=parkedM4)
 }else{
  parkedM4=null;life.ownCar()
  ;[x,z,yaw]=ownStart()
 }
 parkedM4=null;life.leaveCar(false)
 lift=span.height(x,z,lift)
 motor(true);chase.fresh=true
 if(near){directions.say(near.title)}
 document.activeElement.blur()
}
function exitCar(){
 const saved={x,z,yaw,lift}
 const [a,b]=life.exitPoint(x,z,yaw)||safe(x+1.85*Math.cos(yaw),z+1.85*Math.sin(yaw));moveTo(a,b,yaw)
 lift=saved.lift;parkedM4=life.leaveCar(true)||saved
}
$('drive').onclick=()=>{if(!driving)enter()}
// The camera behind the car: distance, height and lens on springs of their own (car-camera.js).
const chase=carCamera({blocked:(a,b)=>blocked(a,b),height:(a,b)=>travel(a,b)})
function drive(dt){
 const v=clamp(key('KeyW')-key('KeyS')+key('ArrowUp')-key('ArrowDown')+stick.y,-1,1)
 const steering=clamp(key('KeyD')-key('KeyA')+stick.x+key('ArrowRight')-key('ArrowLeft'),-1,1)
 const car=life.car.step(dt,v,steering,!!key('Space')||handbrake)
 x=car.x;z=car.z;yaw=car.yaw;speed=car.speed;lift=span.height(x,z,lift)
 // The visible instruments are in street-hud. Only old tour embeds read gear.
 const gear=car.gear<0?'R':String(car.gear)
 if($('gear').textContent!==gear)$('gear').textContent=gear
 followCar(car,dt)
 dirty=true
}
const followCar=(car,dt)=>chase.follow(car,dt,{angle:car.view+viewOffset,alt,calm:!!settings.values.calm})
// Reproducible north-up framing of the municipal block. The final four
// degrees engage only at the bottom of the drone pitch range in this view.
const civicAerial=query.get('aerial')==='centar'
let instruments
function prepareCabin(){
 if(instruments||lost||showroom.active||sandbox)return
 try{
  instruments=cockpit(scene)
  const spec=life.car.spec
  if(life.vehicle&&spec){
   instruments.show(life.vehicle,autoSeat(spec.length*2,spec.width*2,spec.height),life.car)
   // Upload both instrument faces under the loading cover, ahead of V.
   instruments.group.traverse(o=>{
    const map=o.material?.map
    if(map?.isCanvasTexture)renderer.initTexture(map)
   })
   instruments.hide()
  }
  gate?.prepare(instruments.group).catch(error=>console.warn('[cockpit] preparation',error))
 }catch(error){console.warn('[cockpit]',error)}
}
function camera(){
 instruments?.hide()
 if(riding){
  const peer=play.friends.all.get(riding),car=peer?.car
  if(!car)return
  const {size,root}=car,p=autoSeat(size.length*2,size.width*2,size.height)
  if(rideFirst)cam.position.set(-p.x,p.y,p.z)
  else cam.position.set(0,2.6,size.length+4.1)
  root.localToWorld(cam.position)
  if(rideFirst)(instruments??=cockpit(scene)).show(root,p,{model:car.model,steer:car.state.steer,speed:rideSpeed})
  cam.rotation.set(rideFirst?pitch+root.rotation.x*.8:-.24,-(rideFirst?yaw:rideYaw),root.rotation.z*.6,'YXZ')
  if(cam.near!==.05||cam.fov!==68){cam.near=.05;cam.fov=68;cam.updateProjectionMatrix()}
  cam.updateMatrixWorld();sky.position.copy(cam.position);return
 }
 // Behind the wheel: the pose of the car at the time of this picture (car-physics.js).
 const wheel=driving?life.car:null,a=wheel?wheel.view+viewOffset:yaw
 if(wheel&&chase.fresh)followCar(wheel,0)
 const back=wheel?chase.back:0
 const motionLevel=tuning(air).motion/100
 const side=wheel?chase.side:optics&&!air?.018*Math.sin(phase)*dolly*motionLevel:0
 const bx=(wheel?wheel.sx:x)-Math.sin(a)*back+Math.cos(a)*side,bz=(wheel?wheel.sz:z)+Math.cos(a)*back+Math.sin(a)*side
 const y=!air&&!driving&&motion.high?motion.eye:ground(x,z)+alt-(seated?.42:0)+(air?0:lift+(driving?0:stepHeight-.105))
 cam.position.set(bx,driving?Math.max(travel(bx,bz)+1.05,chase.y+chase.rise):y,bz)
 if(driving)cam.position.y=Math.min(cam.position.y,ground(bx,bz)+Math.min(passageHeadroom(bx,bz),mall.headroom(bx,bz,lift)))
 const tilt=driving?chase.grade+chase.nod:0
 const target=driving?chase.fov+life.car.smash*3:air?67+Math.min(4,speed*.075)*motionLevel:65+1.7*motionLevel*Math.max(0,(dolly-.4)/.6)
 const naveView=!air&&!driving?parish.interior(x,z):0
 let f=flight?flight[6]:target-naveView*17
 if(!flight&&!air&&!driving&&document.body.classList.contains('cinema')){
  f=2*Math.atan(cam.getFilmHeight()/(2*35))*180/Math.PI
 }
 if(takeoff){
  const t=takeoff.t,blend=t*t*t*(10-15*t+6*t*t)
  cam.position.y=T.MathUtils.lerp(takeoff.eye,cam.position.y,blend)
  f=T.MathUtils.lerp(takeoff.fov,f,blend)
  if(t>=1)takeoff=null
 }
 const vertical=air&&civicAerial&&!flight?clamp((-pitch-1.22)/.28,0,1):0
 const lens=vertical*vertical*(3-2*vertical)
 const viewPitch=pitch-lens*(Math.PI/2-1.5)
 // A longer lens on the same footprint reduces radial lean at roof height.
 if(lens>0){
  const distance=Math.min(alt*2.72,360)*lens
  cam.position.y+=distance
  cam.position.x-=Math.sin(a)*distance/Math.tan(-viewPitch)
  cam.position.z+=Math.cos(a)*distance/Math.tan(-viewPitch)
  f=2*Math.atan(Math.tan(f*Math.PI/360)*alt/(alt+distance))*180/Math.PI
 }
 // Survey zoom offsets the real eye relative to the navigation point.
 if(air&&!flight&&!journey?.active&&!timeline?.active&&(takeoff||lens>0)){
  const eye=cam.position
  eye.y=Math.max(eye.y,ground(eye.x,eye.z)+clearDrone.floor(eye.x,eye.z))
 }
 // The terrain material uses depth bias. With the survey lens its previous
 // bias could lift grass through the entire sidewalk. Reserve depth bits
 // for the ground only when the drone is safely above the skyline.
 const near=air?Math.max(.18,Math.min(25,(cam.position.y-ground(x,z)-68)*.05)):.12
 if(!(driving&&city.play?.inside&&life.vehicle)&&(Math.abs(cam.fov-f)>.01||Math.abs(cam.near-near)>.001)){
  cam.fov=f;cam.near=near;cam.updateProjectionMatrix()
 }
 cam.rotation.set(viewPitch+tilt+(driving&&optics?-.024*life.car.smash:0),-a+(driving?chase.sway:0),optics?roll:0,'YXZ');if(driving&&city.play?.eye(cam,life.car,life.vehicle,a,pitch-.085,chase)){
  const s=life.car.spec
  ;(instruments??=cockpit(scene)).show(life.vehicle,autoSeat(s.length*2,s.width*2,s.height),life.car)
 }
 cam.updateMatrixWorld();sky.position.copy(cam.position)
}

function mode(value,entering=false){
 journey?.exit()
 if(flight)closeFlight()
 air=value;if(!entering)motor(false);alt=air?8+lift:1.78;pitch=air?-.087:.085
 $('aim').hidden=air||follow();$('pins').hidden=!air
 $('extra').textContent=air?'Q E':'M';$('more').textContent=air?'Altitude':'Map'
 cam.near=air?.18:.12;cam.updateProjectionMatrix()
 dirty=refresh=true
}
function reset(){
 const wasDriving=driving
 life.restore();handbrake=false
 moveTo(...D.places[0].slice(1))
 if(wasDriving)enter()
}
// Start fetching the chosen block while the map is still open.
let mapPreview=null,previewPending=false
function previewBlock(px,pz){
 mapPreview?.abort()
 mapPreview=null
 if(!town?.city||!ready||Math.hypot(px-x,pz-z)<80)return
 const preview=mapPreview=new AbortController()
 previewPending=true
 const radius=Math.min(96,town.city.profile.enter[0])
 town.ready(px,pz,radius,{local:true,detail:radius,signal:mapPreview.signal,hold:true})
  .catch(e=>console.warn('[map] preview',e))
  .finally(()=>{if(mapPreview===preview)previewPending=false})
}
atlas.addEventListener('close',()=>{if(!atlas.open){mapPreview?.abort();mapPreview=null}})
function endTravel(){
 if(!travelling)return
 travelling.close();travelling=null
 if(!lost&&retry.hidden)resume.hidden=true
}
function moveTo(px,pz,a=yaw,tilt){
 endTravel()
 const jump=ready&&Math.hypot(px-x,pz-z)>80
 if(jump)prepareTravel=true
 parkedM4=null;life.leaveCar(false)
 if(railway.places.some(([,a,b])=>Math.hypot(a-px,b-pz)<1))railway.callTrain(px,pz)
 if(oldCentre(px,pz)){[px,pz,a]=centreStart;tilt=undefined}
 // Nobody arrives inside a parked car: from there no step was possible.
 const [nx,nz]=hall.pass(px,pz)?[px,pz]:arrival(px,pz,(a,b)=>blocked(a,b)||life.nearCar(a,b),centreStart);x=nx;z=nz;yaw=a;lift=span.height(x,z);stepHeight=0;stepHeight=floorStep(x,z);lastMap=0;mode(false);if(stations.places.some(([,a,b])=>Math.hypot(px-a,pz-b)<1))pitch=.11;if(Math.hypot(x-centreStart[0],z-centreStart[1])<3)pitch=third?0:.26;if(Math.hypot(x-127,z+281)<1.4)pitch=.15;if(Math.hypot(x-130.3,z+282.8)<2)pitch=.035;if(Math.hypot(x+389,z+420)<2)pitch=.54;if(Math.hypot(x+580,z+899)<2)pitch=.223;if(Math.hypot(x+183,z+663)<2)pitch=.115;if(Math.hypot(x+721,z+1231)<2)pitch=.24;if(Math.hypot(x+18.4,z+326.7)<2)pitch=.228;if(Math.hypot(x+54.2,z-178.25)<1)pitch=.194;if(Number.isFinite(tilt))pitch=tilt
 if(jump&&town?.city&&warmed&&!lost){
  mapPreview?.abort();mapPreview=null
  travelling=arrivalCut(town,gate,x,z,performance.now())
  if(!atlas.open){message.textContent='Pripremam lokaciju…';resume.hidden=false}
  return travelling.done
 }
 atlas.close()
}
let shownSize=''
const dueFrame=frameClock()
let changedView=0
function resize(){
 // A new size empties the canvas. Windows that report the same size again (a browser pane
 // does so often) must not do that, and after a real change the next frame is always drawn.
 const ratio=outputRatio(),size=[ratio,innerWidth,innerHeight].join()
 if(size!==shownSize&&innerWidth>0&&innerHeight>0){shownSize=size;renderer.setPixelRatio(ratio);renderer.setSize(innerWidth,innerHeight,false);changedView=performance.now()}
 cam.aspect=flight?1080/608:innerWidth/innerHeight;cam.updateProjectionMatrix();dirty=true
}
addEventListener('resize',resize);resize()
function dist2(x,z,[a,b],[c,d]){
 let dx=c-a,dz=d-b,t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1),0,1)
 return (x-a-t*dx)**2+(z-b-t*dz)**2
}
// Walkers, traffic, plants and the camera ask thousands of times per second, so
// each outline keeps its bounds (grown by the body radius) and a flat copy.
function flatten(p){
 let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9
 const f=new Float64Array(4+2*p.length)
 for(let i=0;i<p.length;i++){
  const a=f[4+2*i]=p[i][0],b=f[5+2*i]=p[i][1]
  if(a<x0)x0=a;if(a>x1)x1=a;if(b<z0)z0=b;if(b>z1)z1=b
 }
 f[0]=x0-.48;f[1]=x1+.48;f[2]=z0-.48;f[3]=z1+.48
 return p.edge=f
}
function touches(f,X,Z){
 if(X<f[0]||X>f[1]||Z<f[2]||Z>f[3])return false
 let within=false,a=f[f.length-2],b=f[f.length-1]
 for(let j=4;j<f.length;j+=2){
  const c=f[j],d=f[j+1],dx=c-a,dz=d-b,s=((X-a)*dx+(Z-b)*dz)/(dx*dx+dz*dz||1),t=s<0?0:s>1?1:s
  const u=X-a-t*dx,v=Z-b-t*dz
  if(u*u+v*v<.23)return true
  if((b>Z)!==(d>Z)&&X<dx*(Z-b)/dz+a)within=!within
  a=c;b=d
 }
 return within
}
function blocked(X,Z){
 if(driving&&mall.gateBlocked(X,Z))return true
 if(hall.pass(X,Z)===false)return true
 if(court.blocked(X,Z)||railway.blocked(X,Z,.35))return true
 if(parkedM4&&!life.hasGarage){
  const a=X-parkedM4.x,b=Z-parkedM4.z,s=Math.sin(parkedM4.yaw),c=Math.cos(parkedM4.yaw)
  if(Math.abs(a*c+b*s)<1.19&&Math.abs(a*s-b*c)<2.51)return true
 }
 if(Math.abs(X)>3999||Math.abs(Z)>2999)return true
 const near=solids.get(cell(X,Z))
 if(near)for(let i=0;i<near.length;i++)if(touches(near[i].edge||flatten(near[i]),X,Z)&&!openings?.(near[i],X,Z)&&!inside?.open(near[i],X,Z))return true
 return false
}
function safe(X,Z){
 X=clamp(X,-3998,3998);Z=clamp(Z,-2998,2998)
 if(!blocked(X,Z))return [X,Z]
 for(let r=1;r<200;r++)for(let a=0;a<6.28;a+=.12)if(!blocked(X+r*Math.cos(a),Z+r*Math.sin(a)))return [X+r*Math.cos(a),Z+r*Math.sin(a)]
 return D.places[0].slice(1,3)
}
function toggle(){
 const prior=pitch,px=x,pz=z,keep=!driving&&!flight&&!journey?.active
 if(air)moveTo(x,z,yaw)
 else mode(true)
 if(keep){
  pitch=clamp(prior,-1.45,1.45)
  // Only blend local changes. A map jump or landing at a distant safe
  // point must never sweep the camera through the intervening buildings.
  const eye=cam.position.y
  if(Math.hypot(x-px,z-pz)<.1&&Math.abs(eye-(ground(x,z)+alt+(air?0:lift)))<13)
   takeoff={eye,fov:cam.fov,t:0}
 }
}
$('walk').onclick=()=>{if(riding)net.seat(null);else if(driving)exitCar();else if(air)toggle();else journey?.exit();mouse?.reset();mouse?.resume()}
$('fly').onclick=()=>{if(!air)toggle();mouse?.reset();mouse?.resume()}
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
document.querySelectorAll('.close').forEach(b=>b.onclick=()=>b.parentElement.close())
$('stats').textContent='8 × 6 km study area. '+D.stats[0].toLocaleString('en')+' mapped footprints and '+D.stats[1].toLocaleString('en')+' additional machine detections. Only '+D.stats[2]+' buildings had mapped floor counts. '+streetSigns.positions.length+' street plates at mapped junctions.'
const geo=()=>[(44.448-z/111121).toFixed(5),(18.65+x/79598).toFixed(5)]
$('help').onclick=$('credits').onclick=e=>{
 if(!driving)mouse?.release()
 for(const k in keys)keys[k]=0
 zoomRemaining=0
 journey?.pause()
 const pair=geo().join(',');$('gm').href='https://www.google.com/maps/search/?api=1&query='+pair
 $('sv').href='https://www.google.com/maps/@?api=1&map_action=pano&viewpoint='+pair+'&heading='+((yaw*180/Pi%360+360)%360).toFixed(1)+'&pitch='+(pitch*180/Pi).toFixed(1)
 $('ge').href='https://earth.google.com/web/search/'+pair
 about.showModal()
 about.scrollTop=0
 if(e.currentTarget===$('credits'))$('sources').scrollIntoView()
}
about.addEventListener('close',()=>{if(!driving&&!journey?.running&&!flight)mouse?.reset()})
const pins=[['Željeznička stanica',-66,232,17,D.places.indexOf(railway.places[0])],['Autobuska stanica',-65,185,9,4],['Islamski centar',115,-302,51,0],['Gradska uprava',15,-324,18,1],['Bezistan',100,-110,14,3],['Gradska pijaca',117,91,12,5],['Sportska dvorana',-146,-751,14,6],['Ciljuge',803,941,26,7],['TC Bingo',-644,-928,16,11],['Crkva sv. Ivana',-721,-1278,33,12],['BKC',-167,-683,12,13],['Živinička kugla',-411,-453,39,8],['Konjuh',-366,-322,43,9]]
// Rebuilt from the film and named by it, so they have a tag on the map even without an entry in the first list.
for(const [label,x,z,h,start] of [['Kapelica sv. Ante',-487.3,-752.6,9,'Kapelica'],['Omega Home',-439.1,-669.3,27,'Omega Home'],['TC Omega',108,-500,17,'TC Omega']]){
 const i=D.places.findIndex(([n])=>n.includes(start))
 if(i>=0)pins.push([label,x,z,h,i])
}
for(const p of pins){
 const el=document.createElement('button');el.className='pin';el.textContent=p[0];el.style.left=el.style.top='0px';p.elevation=ground(p[1],p[2])+p[3]
 el.onclick=()=>moveTo(...D.places[p[4]].slice(1));$('pins').append(el);p.push(el)
}
const pinProjection=new T.Vector3(),labelX=new Float32Array(pins.length),labelY=new Float32Array(pins.length)
function labels(){
 if(!air||timeline?.active)return
 let count=0
 const w=innerWidth,h=innerHeight
 for(let j=0;j<pins.length;j++){
  const pin=pins[j],a=pin[1],b=pin[2],el=pin[5],y=pin.elevation,v=pinProjection.set(a,y,b).project(cam)
  const X=(1+v.x)*w/2,Y=(1-v.y)*h/2
  let hide=v.z>1||v.z<0||Y<125||Y>h-145||X<96||X>w-96
  for(let i=0;i<count&&!hide;i++)hide=Math.abs(labelX[i]-X)<185&&Math.abs(labelY[i]-Y)<60
  if(!hide)hide=!clearView(a,y,b)
  if(el.hidden!==hide)el.hidden=hide
  if(!hide){
   labelX[count]=X;labelY[count++]=Y
   const left=Math.round(X*2)/2,top=Math.round(Y*2)/2
   if(el.pinX!==left||el.pinY!==top){
    el.pinX=left;el.pinY=top
    el.style.transform='translate3d('+left+'px,'+top+'px,0) translate(-50%,-100%)'
   }
  }
 }
}
let base
function ensureAtlas(){
 if(base)return
 base=document.createElement('canvas');base.width=4800;base.height=3600
const ctx=base.getContext('2d');ctx.scale(.6,.6);ctx.translate(4000,3000)
ctx.fillStyle='#242a2c';ctx.fillRect(-4000,-3000,8000,6000)
function trace(p){ctx.beginPath();for(const [u,v] of p)ctx.lineTo(u,v)}
ctx.lineJoin=ctx.lineCap='round'
for(const [k,w,q] of D.roads){trace(q);ctx.lineWidth=w+2;ctx.strokeStyle=k=='river'?'#3d6b80':k=='rail'?'#4f4d49':k=='path'?'#475054':w>=7?'#8b9599':'#667075';ctx.stroke()}
for(const [q,id] of D.blocks){if(id===retired||D.retired?.has(id))continue;trace(q);ctx.fillStyle=id>0?'#3d474b':'#4a433d';ctx.fill()}
}
let cx=0,cz=0,zoom=1
function bearing(){
 const d=$('az').getContext('2d')
 d.clearRect(0,0,480,70);d.textAlign='center';d.font='600 20px Segoe UI'
 const angle=((driving?life.car.cameraYaw+viewOffset:yaw)*180/Pi+3600)%360
 d.fillStyle='white'
 for(let i=-10;i<=10;i++){
  const q=Math.round(angle/5)*5+i*5,p=240+5.5*(q-angle)
  if(p<0||p>480)continue
  d.globalAlpha=Math.min(1,p/94,(480-p)/94)
  d.fillRect(p-1,1,2,q%15===0?15:8)
  if(q%45===0)d.fillText(['N','NE','E','SE','S','SW','W','NW'][((q+360)%360)/45],p,42)
 }
 d.globalAlpha=1;d.fillStyle='#8fbbe0'
 d.beginPath();d.moveTo(239,48);d.lineTo(249,63);d.lineTo(229,63);d.fill()
}
// Draw navigation chevrons from the same split edges as the traffic.
const arrows=[]
for(const [i,row] of Object.entries(network.rules)){
 if(!row.dir)continue
 const path=lanes[i][2]
 let next=10
 for(let j=1;j<path.length;j++){
  const [x,z]=path[j-1],[u,v]=path[j],L=Math.hypot(u-x,v-z)
  if(L<.01)continue
  const dx=(u-x)/L,dz=(v-z)/L
  for(;next<L;next+=41)arrows.push([x+dx*next,z+dz*next,dx*row.dir,dz*row.dir])
  next-=L
 }
}
// The map fills its place in the menu, whatever shape that has.
const chartTall=()=>8000*map.height/map.width
function fitMap(){
 const w=map.clientWidth,h=map.clientHeight;if(w<40||h<40)return
 const wide=Math.round(clamp(w,640,2400)),tall=Math.round(wide*h/w)
 if(map.width!==wide||map.height!==tall){map.width=wide;map.height=tall}
}
function frameMap(a,b,scale){
 fitMap()
 const deep=chartTall()/2
 zoom=clamp(scale,Math.max(1,deep/3000),36)
 cx=clamp(a,-4000+4000/zoom,4000-4000/zoom)
 cz=clamp(b,-3000+deep/zoom,3000-deep/zoom)
 drawMap(true)
}
// The small map moves with every step, but its streets do not change. They are
// drawn once for a wider area and only shifted until the player nears its edge.
const around=document.createElement('canvas'),margin=260
let aroundX=0,aroundZ=0,aroundScale=0
function drawMap(big=false,wide=false){
 const c=wide?around:$(big?'map':'mini'),b=c.getContext('2d'),w=c.width,h=c.height,S=big?w/8000*zoom:(air?.66:1.65)
 const X=big?cx:wide?aroundX:x,Z=big?cz:wide?aroundZ:z
 if(!big&&!wide){
  if(S!==aroundScale||Math.max(Math.abs(x-aroundX),Math.abs(z-aroundZ))*S>margin-4){
   around.width=w+2*margin;around.height=h+2*margin
   aroundX=x;aroundZ=z;aroundScale=S;drawMap(false,true)
  }
  b.drawImage(around,margin+(x-aroundX)*S,margin+(z-aroundZ)*S,w,h,0,0,w,h)
  return marker(b,w,h,S,X,Z,false)
 }
 b.fillStyle='#242a2c';b.fillRect(0,0,w,h)
 ensureAtlas()
 b.drawImage(base,.6*(4000+X-.5*w/S),.6*(3000+Z-.5*h/S),w*.6/S,h*.6/S,0,0,w,h)
 if(!big){
  b.lineCap='round'
  for(const [k,width,pts] of D.roads){
   if(k!=='river'&&(k!=='road'||width<4))continue
   b.strokeStyle=k==='river'?'#3d6b80':width>=7?'#a5afb3':'#79848a'
   b.lineWidth=width*S*.92
   let trace=false
   for(let i=1;i<pts.length;i++){
    const [a,v]=pts[i-1],[u,t]=pts[i]
    if(Math.min(a,u)>x+w*.5/S||Math.max(a,u)<x-w*.5/S||Math.min(v,t)>z+h*.5/S||Math.max(v,t)<z-h*.5/S)continue
    if(!trace){b.beginPath();trace=true}
    b.moveTo(w/2+(a-x)*S,h/2+(v-z)*S);b.lineTo(w/2+(u-x)*S,h/2+(t-z)*S)
   }
   if(trace)b.stroke()
  }
  for(const [name,a,v] of stations.places){
   b.fillStyle='#d9dedf';b.beginPath();b.arc(w/2+(a-x)*S,h/2+(v-z)*S,6,0,Pi*2);b.fill()
  }
 }
 if((!big&&!air)||(big&&zoom>=6)){
  b.save();b.lineJoin=b.lineCap='round';b.strokeStyle='#22282b'
  const r=big?5.8:4.7
  b.lineWidth=big?3.8:2.7;b.beginPath()
  for(const [a,d,ux,uz] of arrows){
   const i=w/2+(a-X)*S,j=h/2+(d-Z)*S
   if(i<0||j<0||i>w||j>h)continue
   b.moveTo(i-(ux-uz)*r,j-(uz+ux)*r);b.lineTo(i+ux*r,j+uz*r);b.lineTo(i-(ux+uz)*r,j-(uz-ux)*r)
  }
  b.stroke();b.restore()
 }
 // The walked route lies under the names, on the small map above everything.
 if(big)journey?.trace(b,X,Z,S,true)
 if(big&&sections[group]){
  b.lineWidth=2;b.strokeStyle='#1d2224'
  for(const q of sections[group]){
   const [a,d]=q[6],i=w/2+(a-X)*S,j=h/2+(d-Z)*S
   if(i<0||i>w||j<0||j>h)continue
   b.fillStyle=q[7]&2?'#c99a7c':'#8fbbe0'
   b.beginPath();b.arc(i,j,zoom>2?8:5,0,Pi*2);b.fill();b.stroke()
  }
  if(highlight){
   const i=w/2+(highlight[0]-X)*S,j=h/2+(highlight[1]-Z)*S
   b.lineWidth=5;b.strokeStyle='#1d2224';b.fillStyle='#ffffff'
   b.beginPath();b.arc(i,j,15,0,Pi*2);b.fill();b.stroke()
  }
 }else if(big){
  b.font='600 22px Segoe UI';b.lineWidth=5;b.strokeStyle='#1d2224';b.fillStyle='#eef1f1';let used=[]
  for(const [name,a,d] of [...D.places,...(zoom>=5?businesses.map(q=>[q[0]||q[1],q[2],q[3]]):[])]){
   if(Math.abs(a-X)*S>w/2||Math.abs(d-Z)*S>h/2)continue
   let i=w/2+(a-X)*S,j=h/2+(d-Z)*S
   const right=i+13+b.measureText(name).width
   if(i<8||j<25||j>h-17||right>w-7||used.some(k=>i-22<k[1]&&right+22>k[0]&&Math.abs(k[2]-j)<36))continue
   b.beginPath();b.arc(i,j,6,0,Pi*2);b.stroke();b.fill();b.strokeText(name,i+12,j+7);b.fillText(name,i+12,j+7);used.push([i,right,j])
  }
 }
 if(big&&highlight&&!sections[group]){
  const i=w/2+(highlight[0]-X)*S,j=h/2+(highlight[1]-Z)*S
  b.strokeStyle='#1d2224';b.lineWidth=5;b.fillStyle='#ffffff'
  b.beginPath();b.arc(i,j,12,0,Pi*2);b.fill();b.stroke()
 }
 if(!wide)marker(b,w,h,S,X,Z,big)
}
function marker(b,w,h,S,X,Z,big){
 if(!big)journey?.trace(b,X,Z,S,false)
 if(big)city.hud?.trace(b,w,h,S,X,Z)
 b.save();b.translate(w/2+(x-X)*S,h/2+(z-Z)*S);b.rotate(yaw)
 b.fillStyle='#8fbbe0';b.strokeStyle='#ffffff';b.lineWidth=4;b.beginPath();b.moveTo(0,-24);b.lineTo(16,17);b.lineTo(0,11);b.lineTo(-16,17);b.closePath();b.stroke();b.fill();b.restore()
}
// Allocate the full atlas raster only when a visitor opens it or uses the flat radar.
const heading0=document.createElement('b'),coordinates=document.createTextNode('')
// Bin street segments with the same 50 m search radius as the HUD.
const nearbyStreets=new Map(),streetCell=v=>Math.floor(v/64)
for(const [name,path] of D.streets)for(let i=1;i<path.length;i++){
 const a=path[i-1],b=path[i],seg={name,a,b}
 for(let u=streetCell(Math.min(a[0],b[0])-50);u<=streetCell(Math.max(a[0],b[0])+50);u++)
 for(let v=streetCell(Math.min(a[1],b[1])-50);v<=streetCell(Math.max(a[1],b[1])+50);v++){
  const key=u*65536+v
  if(!nearbyStreets.has(key))nearbyStreets.set(key,[])
  nearbyStreets.get(key).push(seg)
 }
}
let locatedX,locatedZ,locatedDeck
function updateLocation(){
 // Turning the camera cannot move the walker to another street.
 if(locatedX!==x||locatedZ!==z||locatedDeck!==(lift>1)){
  locatedX=x;locatedZ=z;locatedDeck=lift>1
  let nearest=50**2,street='Živinice'
 for(const {name,a,b} of nearbyStreets.get(streetCell(x)*65536+streetCell(z))||[]){
 const d=dist2(x,z,a,b);if(d<nearest){nearest=d;street=name}
 }
 if(Math.hypot(x-47,z+291)<22)street='Gradski park'
 for(const id of [0,64,65,66,67,229,230,320]){
  const [,w,points]=D.roads[id]
  for(let i=1;i<points.length;i++)if(dist2(x,z,points[i-1],points[i])<(w/2+.5)**2&&(!D.roads[id][4]||lift>1))street='M-18'
 }
 if($('street').textContent!==street)$('street').textContent=street
  coordinates.data=geo().join('° N  ·  ')+'° E'
  if(!heading0.parentNode)$('pos').replaceChildren(heading0,coordinates)
 }
 const elev=Math.round(210+ground(x,z)+lift)
 $('sector').textContent=(air?'Aerial':driving?'Driving':'On foot')+' · '+(air?Math.round(alt)+' m up':'~'+elev+' m a.s.l.')
 const heading=(((driving?life.car.cameraYaw+viewOffset:yaw)*180/Pi)%360+360)%360
 const label=heading0
 const direction=['N','NE','E','SE','S','SW','W','NW'][Math.round(heading/45)%8]+'   '+String(Math.round(heading)%360).padStart(3,'0')+'°'
 if(label.textContent!==direction)label.textContent=direction
 // The round map draws itself (hud-map.js). The flat one is for a computer that cannot.
 if(city.hud?.flat){bearing();drawMap()}
}
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d')
let group='main'
for(const tab of $('tabs').children)tab.onclick=()=>{
 group=tab.dataset.group;$('search').value='';highlight=null;destinations();drawMap(true)
}
function destinations(){
 for(const tab of $('tabs').children)tab.classList.toggle('selected',tab.dataset.group===group&&!$('search').value)
 const f=norm($('search').value),box=$('places');box.replaceChildren()
 let list=sections[group]?[...sections[group]]:f?[...D.places,...catalog]:group==='fuel'?[...stations.places]:group==='cross'?D.places.filter(([name])=>/podvožnjak|nadvožnjak|\bmost\b/i.test(name)):
  group==='streets'?[D.places[22]]:group==='sites'?district.places.slice(0,100):[...tour,...D.places.slice(0,14),...D.places.slice(19,23)]
 if(!f&&group==='sites'&&!list.length)list=[...D.places.slice(0,14)]
 if(f&&!sections[group])for(const [name,kind,X,Z,a,b,angle] of businesses){
  const label=(name||kind.replaceAll('_',' '))+' · '+(name?kind.replaceAll('_',' '):'OSM')
  if(norm(label).includes(f))list.push([label,a,b,angle])
 }
 if(f&&!sections[group])for(const store of ['Mliječni restoran Jasmina','Parlament','Butik Amra','Intimo 2','Sema.CH','Centar za biznis','Lilium Modest'])if(norm(store).includes(f))list.push([store+' · Centar',...D.places[0].slice(1)])
 if(f&&!sections[group]||group==='streets')for(const [name,path] of D.streets){
 if(path.length<2||list.some(p=>p[0]===name))continue
 let j=Math.floor((path.length-1)/2),[a,b]=path[j],[c,d]=path[j+1]
 list.push([name,(a+c)/2,(b+d)/2,Math.atan2(c-a,b-d),undefined,undefined,undefined,true])
 }
 box.scrollTop=0
 const seen=new Set()
 for(const [name,a,b,angle,tilt,desc,centre,streetEntry] of list.filter(p=>norm(p[0]).includes(f))){
 const key=name+'/'+Math.round(a)+'/'+Math.round(b)
 if(seen.has(key))continue
 seen.add(key)
 const el=document.createElement('button')
 el.innerHTML='<svg><use href="#pinIcon"/></svg>'
 el.append(document.createTextNode(name.replace('Benzinska pumpa · ','')))
 const metric=document.createElement('span'),distance=Math.round(Math.hypot(a-x,b-z))
 metric.textContent=desc?desc:group==='sites'&&levels.has(name)?levels.get(name):distance>=1000?(distance/1000).toFixed(1)+' km':distance+' m'
 el.onmouseenter=el.onfocus=()=>{highlight=centre||[a,b];drawMap(true)}
 el.onmouseleave=el.onblur=()=>{highlight=null;drawMap(true)}
 el.append(metric)
 el.onclick=()=>{
  previewBlock(a,b)
  const [px,pz]=centre||[a,b];frameMap(px,pz,Math.max(zoom,5))
  gameMenu.pick({x:px,z:pz,name:name.replace('Benzinska pumpa · ',''),go:()=>{
  if(streetEntry!==true)return moveTo(a,b,angle,tilt)
  const foot=(x,z)=>crossing.paved(x,z)?crossing.isFootway(x,z):walks.paved(x,z)
  const [sx,sz]=streetArrival(a,b,angle,foot,blocked)
  return moveTo(sx,sz,angle,tilt)
  }})
 }
 box.append(el)
 }
 if(!box.children.length)box.textContent='Nema takvog mjesta ni ulice na karti.'
}
$('search').oninput=destinations
$('locator').onclick=$('explore').onclick=()=>{
 highlight=null;group='main';$('search').value='';destinations()
 frameMap(journey.active?-180:x,journey.active?-350:z,journey.active?4.85:3.4);atlas.showModal()
}
const map=$('map')
function mapPoint(e){
 const r=map.getBoundingClientRect();return [cx+((e.clientX-r.left)/r.width-.5)*8000/zoom,cz+((e.clientY-r.top)/r.height-.5)*chartTall()/zoom]
}
new ResizeObserver(()=>{if(gameMenu.open&&gameMenu.page==='mapa')frameMap(cx,cz,zoom)}).observe(map)
let pan=null
map.onpointerdown=e=>{
 if(e.button!==0||!e.isPrimary)return
 map.setPointerCapture(e.pointerId)
 pan={id:e.pointerId,u:e.clientX,v:e.clientY,cx,cz}
}
map.onpointermove=e=>{
 if(pan?.id!==e.pointerId)return
 const du=e.clientX-pan.u,dv=e.clientY-pan.v
 if(!pan.moved&&Math.hypot(du,dv)<5)return
 pan.moved=true
 const r=map.getBoundingClientRect()
 frameMap(pan.cx-du*8000/(r.width*zoom),pan.cz-dv*chartTall()/(r.height*zoom),zoom)
}
map.onpointerup=e=>{
 if(pan?.id!==e.pointerId)return
 const click=!pan.moved;pan=null
 if(click){const [a,b]=mapPoint(e);previewBlock(a,b);highlight=[a,b];gameMenu.pick({x:a,z:b,go:()=>moveTo(a,b)});drawMap(true)}
}
map.onlostpointercapture=map.onpointercancel=()=>{pan=null}
map.onwheel=e=>{
 e.preventDefault()
 const [a,b]=mapPoint(e),next=clamp(zoom*Math.exp(-.003*clamp(e.deltaY,-150,150)),1,36)
 frameMap(a-(a-cx)*zoom/next,b-(b-cz)*zoom/next,next)
}
$('zoomPlus').onclick=()=>frameMap(cx,cz,zoom*1.6)
$('zoomMinus').onclick=()=>frameMap(cx,cz,zoom/1.6)
$('locateMap').onclick=()=>frameMap(x,z,5)
$('photo').onclick=()=>document.body.classList.add('cinema')
$('showControls').onclick=()=>document.body.classList.remove('cinema')
function closeFlight(){
 flight=null;document.body.classList.remove('compare');$('photoRef').hidden=true;resize()
}
function inspect(index){
 const q=D.flight[index]
 mode(true);flight=q;x=q[1];z=q[2];alt=q[3];yaw=q[4];pitch=q[5]
 $('photoRef').src=bundle.flight[index].url||'data:image/jpeg;base64,'+bundle.flight[index]
 $('photoRef').hidden=false;$('compareRange').value=50
 $('sceneName').textContent='Živinička kugla'
 $('compareTime').textContent=['10:22','10:28','9:13'][index]
 $('photoRef').style.clipPath='inset(0 50% 0 0)'
 document.body.classList.add('compare');resize()
 atlas.close();dirty=refresh=true
}
$('frame3').onclick=()=>inspect(2)
$('frame1').onclick=()=>inspect(0);$('frame2').onclick=()=>inspect(1)
$('compareRange').oninput=e=>$('photoRef').style.clipPath='inset(0 '+(100-Number(e.target.value))+'% 0 0)'
$('changeFrame').onclick=()=>inspect((D.flight.indexOf(flight)+1)%bundle.flight.length)
$('endCompare').onclick=()=>{closeFlight();reset()}
$('freeFly').onclick=()=>{closeFlight();dirty=refresh=true}
let drag=null,handbrake=false,down=null
$('handbrake').onpointerdown=e=>{e.target.setPointerCapture(e.pointerId);handbrake=true}
$('handbrake').onlostpointercapture=()=>handbrake=false
canvas.onpointerdown=e=>{
 if(flight||timeline?.active)return
 city.hud.free=false
 journey.pause()
 if(e.pointerType==='mouse'&&!sandbox)return
 canvas.setPointerCapture(e.pointerId);drag=down=[e.clientX,e.clientY]
}
canvas.onpointermove=e=>{
 if(!drag)return
 if(driving)viewOffset-=(e.clientX-drag[0])*.004;else yaw-=(e.clientX-drag[0])*.004;pitch=clamp(pitch+(e.clientY-drag[1])*.003,-1.49,1.34);drag=[e.clientX,e.clientY];dirty=true
}
canvas.onlostpointercapture=()=>{drag=down=null}
canvas.onwheel=e=>{
 if(!menu.open&&driving&&city.play?.wheel(e.deltaY)){e.preventDefault();return}
 if(menu.open||(!air&&!follow())||flight||journey.active||about.open||notes.dialog.open||atlas.open||lobby.open)return
 e.preventDefault()
 const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?innerHeight:1)
 if(follow()){actor.rig.zoom(delta);return}
 zoomRemaining=clamp(zoomRemaining+delta*.0011,-1,1)
}
function joystick(e){
 const r=$('stick').getBoundingClientRect();let a=e.clientX-r.left-r.width/2,b=e.clientY-r.top-r.height/2,l=Math.max(31,Math.hypot(a,b))
 stick.x=a/l;stick.y=-b/l;$('stick').firstChild.style.transform='translate('+stick.x*31+'px,'+(-stick.y*31)+'px)'
}
$('stick').onpointerdown=e=>{$('stick').setPointerCapture(e.pointerId);joystick(e)}
$('stick').onpointermove=e=>{if($('stick').hasPointerCapture(e.pointerId))joystick(e)}
$('stick').onlostpointercapture=()=>{stick.x=stick.y=0;$('stick').firstChild.style.transform=''}
addEventListener('keydown',e=>{
 if(timeline?.active){if(e.code==='Escape')timeline.close();return}
 if(e.code==='KeyU'&&!e.target?.closest?.('input,textarea,select,[contenteditable]')&&!e.defaultPrevented&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&timeline?.select()){e.preventDefault();return}
 if(e.target===slider&&/^(Arrow|Home|End|Page)/.test(e.code))return
 if(showroom.active){if(e.code==='Escape')showroom.close();return}
 if(menu.open){
  // The keys of the menu itself: hud-menu.js.
  return
 }
 if(notes.dialog.open||atlas.open||about.open||lobby.open||e.ctrlKey||e.metaKey||e.altKey)return
 if(flight){if(e.code==='Escape')$('endCompare').click();return}
 // Use the printed letter on both QWERTZ and QWERTY keyboards.
 if(ready&&!folk.open&&!riding&&!sandbox&&!e.defaultPrevented&&!e.target?.closest?.('input,textarea,select,[contenteditable]')&&dock.visible){
  const letter=e.key?.toLowerCase()
  const travel=letter==='z'?'walk':letter==='j'&&!air?'fly':letter==='f'&&!driving?'drive':null
  if(travel){
   e.preventDefault()
   if(!e.repeat){city.hud.free=false;$(travel).click();mouse.resume(false)}
   return
  }
 }
 // After Escape the mouse belongs to the browser and no key reaches the game, until a click on the picture.
 if(city.hud.free)return
 if(riding){
  if(!e.repeat&&['KeyF','KeyC'].includes(e.code))net.seat(null)
  if(!e.repeat&&e.code==='KeyV')rideFirst=!rideFirst
  return
 }
 if(!sandbox&&e.code==='KeyK'){if(!e.repeat)$('help').click();e.preventDefault();return}
 if(!sandbox&&e.code==='KeyT'){if(!e.repeat){mouse.release();journey.toggle()}e.preventDefault();return}
 if(journey.active){
  if(e.code==='Escape'||['KeyW','KeyA','KeyS','KeyD'].includes(e.code))journey.exit()
  if(e.code==='Space'&&e.target===document.body){if(!e.repeat)journey.toggle();e.preventDefault();return}
 }
 if(e.code==='Space'){
  if(e.defaultPrevented||e.target?.closest?.('input,textarea,select,[contenteditable]'))return
  e.preventDefault()
  if(e.repeat||!ready||air||journey.active||seated||folk.open||travelling)return
 }
 keys[e.code]=1
 if(!e.repeat){
 if(!sandbox&&driving&&city.play?.key(e)){e.preventDefault();keys[e.code]=0;return}
 if(folk.key(e.code)){e.preventDefault();keys[e.code]=0;return}
 // Keep taps that begin and end between two rendered frames.
 if(e.code==='Space'&&!driving)keys.jumpTap=1
 if(e.code==='Escape'){e.preventDefault();pauseGame();return}
 if(/^Key[WASD]$/.test(e.code)||(air&&/^Key[QE]$/.test(e.code)))mouse.resume(false)
 if(e.code==='KeyV'&&!air&&!driving&&!journey.active)perspective(!third)
 if(e.key?.toLowerCase()==='y')$('sunset').click()
 if(e.code==='KeyN')$('night').click()
 if(e.code==='KeyP')$('water').click()
 if(e.code==='KeyG')$('bounce').click()
 if(e.code==='KeyO'&&!e.repeat&&(driving||parkedM4&&Math.hypot(x-parkedM4.x,z-parkedM4.z)<6))life.toggleDoors()
 if(e.code==='KeyI'&&!e.repeat&&driving){const name=life.nextCar();if(name){directions.say(name);refresh=true}}
 if(e.code==='KeyH')document.body.classList.toggle('cinema')
 // E opens a conversation on foot. X sounds the horn when driving.
 if(e.code==='KeyX'&&driving){life.honk(x,z);ears?.horn()}
 if(e.code==='KeyJ'){toggle();mouse.resume(false)}
 if(!e.repeat&&(e.code==='KeyC'||e.code==='KeyF')){enter();mouse.resume(false)}
 if(e.code==='KeyM'){mouse.release();$('explore').click()}
 }
})
addEventListener('keyup',e=>{keys[e.code]=0})
canvas.addEventListener('contextmenu',e=>e.preventDefault())
addEventListener('blur',()=>{for(let k in keys)keys[k]=0;drag=null;zoomRemaining=0})
const key=c=>keys[c]||0
function floorStep(a,b){
 const f=floorSample
 if(!f.enabled||a!==x||b!==z)return resolveFloorStep(a,b)
 if(f.x!==x||f.z!==z||f.lift!==lift||f.step!==stepHeight||f.driving!==driving){
  const value=resolveFloorStep(a,b)
  f.x=x;f.z=z;f.lift=lift;f.step=stepHeight;f.driving=driving;f.sole=null;f.value=value
 }
 return f.value
}
function resolveFloorStep(a,b){
 const home=omegaBlock.height(a,b)??tcOmega.height(a,b)
 if(home!=null)return home
 if(!driving){
  const room=inside?.height(a,b)
  if(room!=null)return room
  const civic=D.council?.height(a,b)
  if(civic!=null)return civic
  const deck=parkBar.height(a,b)
  if(deck!=null)return deck
  const monte=D.montePlan?.height(a,b,stepHeight)
  if(monte!=null)return monte
 }
 if(!driving&&D.florist?.inside(a,b))return D.florist.floor-ground(a,b);const stair=hall.height(a,b,stepHeight+ground(a,b)-7.856);if(stair!==null&&!driving)return stair;const interior=court.height(a,b);if(interior!==null)return interior;return Math.max(driving?0:doorstep(scene,a,b,ground),transport.height(a,b),scene.userData.driveMask?.(a,b)===false ? .078 : 0,shopWalk.height(a,b),forecourts.height(a,b),pavingHeight(a,b),mainStreet.height?.(a,b)||0,market.height(a,b),markana.height(a,b),skolaWalk.height(a,b),parkWalk.height(a,b),firstBlock.height(a,b),walkFilm.height(a,b),lastBlock.height(a,b),trgovina.height(a,b),crossing.height(a,b),eastSide.height(a,b),art.height(a,b),parkArea.height(a,b),konjuh.height(a,b),works.height(a,b),parish.height(a,b),railway.height(a,b),mall.level(a,b),strip.height(a,b),campus.height(a,b),walks.height(a,b),span.height(a,b,lift)>.04?.14:0,(stations.paved(a,b)||yards.paved(a,b)||court.paved(a,b)||district.paved(a,b)) ? .166:0)}
function move(dt){
 if(air&&zoomRemaining){
  const step=zoomRemaining*(1-Math.exp(-dt*15))
  alt=clamp(alt*Math.exp(step),2.5,3200)
  zoomRemaining-=step
  if(Math.abs(zoomRemaining)<.0001||alt<=2.5||alt>=3200)zoomRemaining=0
  dirty=true
 }
 if(!air){
  const target=floorStep(x,z)
  if(Math.abs(target-stepHeight)>.0002){stepHeight+=(target-stepHeight)*(1-Math.exp(-18*dt));dirty=true}
 }
 const s={x,z,yaw,pitch,air,alt,bank:-roll}
 const run=(key('ShiftLeft')||key('ShiftRight'))&&(air||!city.hud.tired)
 const input={side:key('KeyD')-key('KeyA')+stick.x,forward:key('KeyW')-key('KeyS')+stick.y,
  turn:key('ArrowRight')-key('ArrowLeft'),tilt:key('ArrowUp')-key('ArrowDown'),
  lift:key('KeyE')-key('KeyQ'),jump:!!(keys.jumpTap||keys.Space),singleJump:true,sole:soleHeight,run}
 if(dt>0)keys.jumpTap=0
 const a=x,b=z
 if(auditInput)Object.assign(input,auditInput)
 input.motion=tuning(air).motion/100
 shoulderBump=!air&&!parkour.busy&&motion.grounded&&motion.feet!==null
  ?life.crowd.shoulders(dt,s,input,motion):null
 let moved=air?fpv.step(dt,s,input,ground):parkour.step(dt,s,input,(px,pz,feet)=>{
  if(life.crowd.blocksFoot(s.x,s.z,px,pz,feet))return true
  if(D.montePlan?.stop(s.x,s.z,px,pz,stepHeight))return true
  const prior=stepHeight+ground(s.x,s.z)-7.856
  const dest=hall.pass(px,pz,prior)
  if(dest===null)return barrier(px,pz)||hall.pass(s.x,s.z,prior)>.63
  return !dest||Math.abs(dest-(hall.pass(s.x,s.z,prior)||.23))>.54
 },travel)
 if(air&&!flight&&!journey?.active)moved=clearDrone(s,a,b,dt)||moved
 if(air)speed=s.speed
 const distance=Math.hypot(s.x-a,s.z-b)
 phase=(phase+distance*(run?2.68:4.18))%(Pi*2)
 const prior=dolly
 dolly+=((air?0:Math.min(1,distance/(dt||.001)/5.2))-dolly)*(1-Math.exp(-dt*9))
 const before=roll
 const target=air?-s.bank:Math.sin(phase)*.009*dolly-.012*input.side*dolly
 // Flight bank is already spring-damped by the controller.
 roll=air?target*input.motion:roll+(target*input.motion-roll)*(1-Math.exp(-dt*12))
 if(!moved&&Math.abs(before-roll)<.00001&&Math.abs(prior-dolly)<.001)return
 ;({x,z,yaw,pitch,alt}=s)
 if(!air)lift=span.height(x,z,lift)
 if(air&&(Math.abs(shadowAltitude-alt)>Math.max(3,alt*.079)||civicAerial&&(s.pitch< -1.42)!==overheadShadows))flightRefresh=true
 dirty=true
}
let shadowAltitude=0,overheadShadows=false,flightRefresh=false
const districts=districtWork([
 ()=>{market.tick(x,z,alt);markana.tick(x,z,alt);skolaWalk.tick(x,z,alt);parkWalk.tick(x,z,alt)},
 ()=>{omegaBlock.tick({x,z,y:cam.position.y},energy.night.value);tcOmega.tick({x,z,y:cam.position.y},energy.night.value)},
 ()=>{firstBlock.tick(x,z,alt);walkFilm.tick(x,z,alt);promenadeDetails.tick(x,z,alt);fuelDetails.tick(x,z,alt);lastBlock.tick(x,z,alt);trgovina.tick(x,z,alt)},
 ()=>{crossing.tick(x,z,alt);eastSide.tick(x,z,alt);art.tick(x,z,alt);parkArea.tick(x,z,alt)},
 ()=>{konjuh.tick(x,z,alt);works.tick(x,z,alt);campus.tick(x,z,alt,energy.night.value);strip.tick(x,z,alt)},
 ()=>{furnishings.tick(x,z,alt);gardenYear?.tick(x,z,alt);trim(x,z,alt)},
 ()=>{district.tick(x,z,alt);walks.tick(x,z,alt);yards.tick(x,z,alt);stations.tick(x,z,alt)},
 ()=>{apartments(x,z);west(x,z,alt)}
])
function updateWorld(){
 flightRefresh=false
 districts.request(!ready||prepareTravel)
 shadowAltitude=alt;rails.tick(x,z,alt);lamps(x,z);span.tick(x,z,air?alt:0)
 const range=air?Math.max(1600,alt*3.5):reduced?525:Math.hypot(x,z)>1040?1190:825
 let changed=false
 for(let i=0;i<chunks.length;i++){
  const row=chunks[i],mesh=row[0],s=row[1]
  const dx=x-s.center.x,dz=z-s.center.z,r=range+s.radius
  const visible=!mesh.userData.replaced&&!!(row[2]&&air&&alt>480||dx*dx+dz*dz<r*r)
  if(mesh.visible!==visible){mesh.visible=visible;changed=true}
 }
 if(changed||refresh)roots.shown()
 if(woodland)grove.count=0
 else updateFallbackTrees()
 // Size the shadow map for the visible ground, independently of lens height.
 const overhead=overheadShadows=air&&civicAerial&&pitch< -1.42
 const extent=overhead?Math.min(2.1,.74*Math.hypot(cam.aspect,1)+.15):2.1
 const size=air?clamp(alt*extent,60,510):60,dist=air&&!overhead?Math.min(350,alt*.88)*Math.max(0,Math.cos(pitch)):0
 const X=x+dist*Math.sin(yaw),Z=z-dist*Math.cos(yaw)
 sun.position.copy(sun.target.position).addScaledVector(scene.userData.sunDirection,745)
 const elevation=ground(x,z)
 cascade.fit(X,elevation,Z,air,size)
 scene.userData.fogGround=elevation
 renderer.shadowMap.needsUpdate=true;scene.userData.fogBase=air?1.47/Math.max(1680,alt*3.1,civicAerial?(cam.position.y-elevation)*14:0):Math.hypot(x,z)>1040?.00134:.00235
 lastX=x;lastZ=z;refresh=false
}
function updateFallbackTrees(){
 let N=0
 const rangeTrees=air?920:reduced?490:690,cx=Math.floor(x/64),cz=Math.floor(z/64),reach=Math.ceil(rangeTrees/64)
 const buckets=Array.from({length:reach+1},()=>[])
 for(let i=-reach;i<=reach;i++)for(let j=-reach;j<=reach;j++){
  const list=groveCells.get((cx+i)*2048+cz+j)
  if(list)buckets[Math.max(Math.abs(i),Math.abs(j))].push(list)
 }
 // Every tree of the forest has a card to the horizon, the billboards only stand in when it failed.
 outer:for(const layer of buckets)for(const pts of layer)for(const [a,b,h] of pts){
  const dx=x-a,dz=z-b,ds=dx*dx+dz*dz
  if(ds>rangeTrees*rangeTrees)continue
  const offsets=ds<(reduced?215:270)**2?[0,Math.PI/2]:[Math.atan2(dx,dz)-a*91]
  for(const off of offsets){
   dummy.position.set(a,terrainCity.ground(a,b),b)
   dummy.rotation.set(0,a*91+off,0);dummy.scale.set(h*(1.27+.27*Math.sin(a)),h,1);dummy.updateMatrix()
   grove.setMatrixAt(N++,dummy.matrix)
   grove.setColorAt(N-1,new T.Color().setRGB(1+.28*Math.sin(b),1.15+.14*Math.sin(a),.85))
  }
  if(N>=7398)break outer
 }
 grove.count=N;grove.instanceMatrix.needsUpdate=true;if(grove.instanceColor)grove.instanceColor.needsUpdate=true
}
let previous=performance.now(),lastMove=0,frames=0,lastCount=0

const roots=visibleTransforms(scene,T,query.get('branches')!=='0')
roots.near(chunks.map(row=>row[0]))
const perf=query.has('stats')?document.createElement('output'):null
const detailedStats=perf&&query.get('stats')==='2'
let playingStats=false,coverageStats=''
const intervals=perf?frameWindow():null
function pauseStats(now){
 if(!perf)return
 intervals.push(0,false);frames=0;lastCount=now
}
if(perf)document.addEventListener('visibilitychange',()=>intervals.push(0,false))
if(perf){
 perf.setAttribute('aria-live','off')
 perf.id='renderStats'
 const gl=renderer.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info')
 if(debug)perf.title=gl.getParameter(debug.UNMASKED_RENDERER_WEBGL)
 if(query.has('profileDraws')){
  let stamp=0,active=false,rows,worldStart=0,first=0,end=0,matrices=0
  const updateScene=scene.updateMatrixWorld
  scene.updateMatrixWorld=function(force){
   const start=performance.now()
   updateScene.call(this,force)
   matrices=performance.now()-start
  }
  const originalDraw=renderer.renderBufferDirect
  const originalScene=renderer.render
  const touched=new WeakSet(),cold=[]
  renderer.render=function(world,view){
   active=world===scene&&performance.now()>stamp+2300
   if(active){rows=new Map();stamp=performance.now();worldStart=stamp;first=end=0}
   const result=originalScene.call(this,world,view)
   if(active){
    const all=Array.from(rows,([key,[calls,n]])=>[key,calls,Math.round(n/1000)])
    const rank=i=>all.sort((a,b)=>b[i]-a[i]).slice(0,9)
    perf.dataset.breakdown=[matrices,first-worldStart,end-first,performance.now()-end].map(x=>x.toFixed(2)).join('/')
    perf.dataset.draws=JSON.stringify([renderer.info.render.calls,renderer.info.render.triangles,rank(1),rank(2)])
    active=false
   }
   return result
  }
  renderer.renderBufferDirect=function(view,world,g,mat,o,group){
   const draw=renderer.info.render
   if(active&&!first)first=performance.now()
   const base=draw.triangles
   const result=originalDraw.apply(this,arguments)
   {
    const program=renderer.properties.get(mat).currentProgram
    if(program&&!touched.has(program)){
     touched.add(program)
     if(playingStats){
      let root=o
      while(root.parent&&root.parent!==scene)root=root.parent
      cold.push([Math.round(performance.now()),program.id,root.name.slice(0,28),o.name.slice(0,28),mat.name.slice(0,28),mat.type])
      if(cold.length>16)cold.shift()
      perf.dataset.firstUses=JSON.stringify(cold)
     }
    }
   }
   if(!active)return result
   end=performance.now()
   let root=o
   while(root.parent&&root.parent!==scene)root=root.parent
   const key=(root.name||o.name||mat.name||'mesh:'+root.id).slice(0,25)
   const row=rows.get(key)||[0,0]
   row[0]++;row[1]+=draw.triangles-base;rows.set(key,row)
   return result
  }
 }
 document.body.append(perf)
}
const showroom=library(city,renderer,furnishings.kit,()=>{for(const k in keys)keys[k]=0;refresh=dirty=true;if(!warmed)prepareTravel=true})
journey=streetWalk({
 jump:moveTo,openMap:()=>$('explore').click(),
 clear(){for(const k in keys)keys[k]=0;motion.reset();parkour.reset();fpv.reset();speed=roll=dolly=0;drag=down=null},
 place(a,b,heading,tilt,seek){
  if(blocked(a,b))[a,b]=safe(a,b)
  x=a;z=b;yaw=heading;pitch=tilt
  lift=span.height(x,z)
  const h=floorStep(x,z)
  stepHeight=seek?h:stepHeight+(h-stepHeight)*.22
  if(seek)refresh=true
  dirty=true
 }
})
const notes=__PRIVATE_HOME__?review({T,scene,cam,sky,canvas,query,
 // Record the drone pose before the long-lens displacement. Applying
 // that displacement twice would reopen a pin hundreds of metres too high.
 snapshot:()=>({eye:air&&civicAerial?[x,ground(x,z)+alt,z,yaw,pitch,roll]:undefined,mode:air?'FPV':driving?'Auto':'Pješice',night:nightOn,wet:energy.wet.value,optics,street:$('street').textContent.slice(0,100)+journey.stamp}),
 canMark:()=>!menu.open&&!flight&&!sandbox&&!showroom.active&&!atlas.open&&!about.open&&!lobby.open,
 pause(){mouse?.release();zoomRemaining=0;takeoff=null;journey.pause();for(const k in keys)keys[k]=0;drag=down=null;handbrake=false;stick.x=stick.y=0;fpv.reset();if(!motion.high&&!parkour.busy)motion.stop()},
 restore(note){
  perspective(false)
  const [px,y,pz,a,b,r]=note.eye
  moveTo(px,pz,a,b)
  if(note.mode!=='Pješice'){
   mode(true);x=px;z=pz;alt=clamp(y-ground(x,z),2.5,3200);yaw=a;pitch=b;roll=r;fpv.reset()
  }
  if(note.night!==nightOn||sunsetOn)setNight(note.night,true)
  wetLevel(note.wet);optics=note.optics!==false;$('optics').checked=optics;refresh=dirty=true
 }
}):{dialog:$('reviewPanel')}
// Escape, or another window in front: the mouse is the browser's and the game takes no keys.
function letGo(){
 mouse.release();journey.pause()
 for(const k in keys)keys[k]=0
 drag=down=null;stick.x=stick.y=zoomRemaining=0;handbrake=false
}
function pauseGame(){
 if(menu.open||notes.dialog.open||lobby.open||showroom.active||flight||sandbox)return
 letGo();city.hud.free=!handheld
}
$('continueGame').onclick=$('leaveMenu').onclick=()=>menu.close()
$('touchMenu').onclick=()=>gameMenu.show()
for(const [button,target] of [['openAtlas','explore'],['openCamera','help']]){
 $(button).onclick=()=>{menu.close();$(target).click()}
}
const canLook=()=>!timeline?.active&&!menu.open&&!folk.open&&!flight&&!sandbox&&!showroom.active&&!journey.running&&
 !atlas.open&&!notes.dialog.open&&!about.open&&!lobby.open
const gameWindow=typeof window.chrome?.webview?.postMessage==='function'
$('mouseHelp').textContent=gameWindow?'Klikni u sliku da miš okreće pogled. Esc ga oslobađa, Tab otvara meni.':'Klikni u sliku ili kreni: miš okreće pogled, bez držanja dugmeta. Esc pušta kursor, Tab otvara meni.'
const looking={allowed:canLook,rotate:(dx,dy)=>viewInput.push(dx,dy),clear:viewInput.clear,pause:pauseGame}
mouse=early?early.mouse:mouseLook(canvas,canLook,looking.rotate,$('lookHint'),document,window,viewInput.clear,pauseGame)
// What the display (street-hud.js) and the menu (hud-menu.js) ask the game for.
let sprinting=()=>key('ShiftLeft')||key('ShiftRight'),paceX=0,paceZ=0,pace=0
const seasonNow=()=>clock.now().season||'summer'
const shared=()=>net.online
socialHud(net,{can:()=>canLook(),release:letGo,resume:()=>mouse.resume(),locked:()=>mouse.held})
const others=()=>{try{return city.players()}catch{return []}}
const hudWorld={city,game,settings:settings.values,lanes,rules:network.rules,blocks:D.blocks,height:houseHeight,retired:id=>id===retired||!!D.retired?.has(id),
 triangulate:p=>T.ShapeUtils.triangulateShape(p.map(([a,b])=>new T.Vector2(a,b)),[]).map(f=>f),radar:$('locator'),flat:$('mini'),ratio:()=>devicePixelRatio||1,
 places:()=>D.places.slice(0,14),peers:others,ownCar:()=>parkedM4,note:()=>$('streetNote').hidden?'':$('streetNote').textContent,sign:()=>({text:$('speedSign').hidden?'':$('speedSign').textContent,over:$('speedSign').classList.contains('over')}),
 radio:()=>{try{const s=city.radio?.station?.()??city.radio?.current;return typeof s==='string'?s:s?.name||''}catch{return ''}},redraw(){if(atlas.open)drawMap(true)},
 playing:()=>!riding&&canLook()&&!air&&!driving&&!seated&&!city.hud.free,
 state:()=>({x,z,alt,air,driving,riding,speed,pace,running:sprinting(),yaw:driving?life.car.yaw:follow()?actor.heading():yaw,view:driving?life.car.cameraYaw+viewOffset:yaw,car:driving?life.car:null,carName:driving?life.carTitle:'',
  hidden:sandbox||!!flight||!!journey?.active||showroom.active,menu:menu.open,street:$('street').textContent,night:energy.night.value,weather:weather.values,season:seasonNow(),online:shared(),name:city.character?.name||'',outfit:city.character?.look||'',
  near:null})}
city.hud.connect(hudWorld)
// Finish the 3D radar in short batches before it can be exposed as a blank disc.
const radarMap=city.hud.map
if(radarMap&&!radarMap.broken)try{
 while(!radarMap.build(5))await yieldMain()
}catch(error){console.warn('[hud] map',error)}
// Radio, seat view and the petrol stations: car-play.js.
try{city.play=carPlay({scene,city,life,storage:memory,notice:t=>city.hud.notice(t),state:()=>({x,z,driving,paused:menu.open})})}catch(e){console.error('[cars]',e)}
gameMenu.connect({hud:city.hud,game,state:hudWorld.state,peers:others,record:()=>0,net:()=>city.net,city,leaveMouse:letGo,season:v=>{clock.set({season:v});if(v==='winter')weather.mood('vedrasnijeg');else if(weather.goal('snow')>0)weather.set('suncano');runTime();dirty=true},worldTime(){clockRuns=true;clock.free();weather.auto();runTime();dirty=true},sky:()=>{const c=clock.now(),m=Math.floor(c.minutes);return String(m/60|0).padStart(2,'0')+':'+String(m%60).padStart(2,'0')+(c.name?' · '+c.name:'')},canOpen:()=>ready&&!timeline?.active&&!flight&&!sandbox&&!showroom.active&&!folk.open,
 openMap(){highlight=null;$('menuLocation').textContent=$('street').textContent;destinations();frameMap(x,z,3.4)},
 back(escaped){document.body.classList.remove('menuOpen');city.hud.free=escaped&&!handheld;if(!escaped&&!handheld)mouse.resume()}})
$('menuCharacter').replaceChildren()
city.hud.menu=gameMenu
let shownAuto=settings.values.auto,shownScale=settings.values.scale,shownDistance=settings.values.distance
settings.listen(s=>{
 hudWorld.settings=s
 const root=document.documentElement;root.style.setProperty('--hud',s.hud/100);root.style.setProperty('--words',s.text/100)
 document.body.classList.toggle('contrast',!!s.contrast);document.body.classList.toggle('calm',!!s.calm);document.body.classList.toggle('noMap',!s.map)
 if(s.scale!==shownScale||s.auto!==shownAuto){shownScale=s.scale;shownAuto=s.auto;resize()}
 if(s.distance!==shownDistance&&!reduced){shownDistance=s.distance;scene.userData.town?.setProfile?.(s.distance)}
 dirty=true
})
if(window.zvRender){lensGate(window.zvRender.fogOn,()=>settings.values.fog);lensGate(window.zvRender.shutter,()=>settings.values.blur)}
settings.listen(s=>{if(window.zvSurface)window.zvSurface.uniforms.zsRelief.value=s.relief})
// The field of view of the settings, on top of what the camera of the moment wants.
let widened=0
function widen(v){if(!v&&!widened)return;cam.fov+=v-widened;widened=v;cam.updateProjectionMatrix()}
const aimPose={};let wasHeld=false,lookedAt=0
function steerView(dt){
 if(!canLook()){viewInput.clear();if(mouse.held)mouse.release(),wasHeld=true;return}
 // After a talk the mouse turns the view again by itself.
 if(wasHeld){wasHeld=false;mouse.resume(false)}
 mouse.tick(dt)
 if(driving){
  // Behind the wheel the mouse looks around the car. Left alone, the view goes back.
  aimPose.yaw=viewOffset;aimPose.pitch=pitch;aimPose.air=false
  if(viewInput.step(dt,aimPose,tuning(false))){viewOffset=aimPose.yaw;pitch=clamp(aimPose.pitch,-.75,.22);lookedAt=performance.now();dirty=true}
  else if(!drag&&performance.now()-lookedAt>850&&Math.abs(speed)>1.5){
   // Take the short way back even after orbiting across the rear seam.
   const angle=Math.atan2(Math.sin(viewOffset),Math.cos(viewOffset))
   if(Math.abs(angle)>.001||Math.abs(pitch+.205)>.001){
    const k=Math.exp(-dt*3.8)
    viewOffset=angle*k;pitch=-.205+(pitch+.205)*k;dirty=true
   }
  }
  return
 }
 aimPose.yaw=yaw;aimPose.pitch=pitch;aimPose.air=air
 const settings=tuning(air)
 if(viewInput.step(dt,aimPose,settings)){
  yaw=aimPose.yaw;pitch=aimPose.pitch;dirty=true
 }
}
let gameSeconds=0,wasFollowing=false,auditInput=null
const audit=__PRIVATE_HOME__&&query.has('audit')&&!invitation&&!query.has('note')&&!query.has('walk')&&renderAudit({
 cycles:clamp(Math.floor(+query.get('audit')||1),1,6),places:tour,renderer,clock:changeTime,wet:wetLevel,
  dimensions:renderView.status,occupancy:neighbours.count,
 visit(place,view){
  moveTo(...place.slice(1))
  motion.reset();fpv.reset()
  if(view==='flight'){mode(true);alt=52}
  perspective(view!=='eye')
 },
 orbit(a,b){yaw=a;pitch=b;dirty=true}
})
const cameraObstacle=(a,b)=>motion.perched?parkour.wall(a,b):blocked(a,b)||span.blocked(a,b,lift)
function soleHeight(a,b){
 const step=floorStep(a,b),cache=floorSample.enabled&&a===x&&b===z
 if(cache&&floorSample.sole!==null)return floorSample.sole
 const base=ground(a,b)+lift,h=Math.max(exposed?exposed.surface(a,b,base):base,base+step)
 if(cache)floorSample.sole=h
 return h
}
function playerFloor(a,b){
 const base=ground(a,b)+lift
 return exposed?exposed.surface(a,b,base):base
}
let swing=null,eyeSeen=null
const smooth01=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)}
let lastStep=0,samples=[],pictureSerial=0,previewStep=0,awaitingPresentation=false
const previewEye=new T.Vector3()
function sample(label){
 if(!perf)return
 const time=performance.now()
 if(lastStep&&time-lastStep>24)samples.push(label+' '+Math.round(time-lastStep))
 lastStep=time
}
// The rest arrives while the player already moves: programs that were not finished, and
// those of the wider neighbourhood. Then this visit is remembered for the next one.
async function discardGeometry(covered){
 const corners=query.get('corners'),trap=corners==='trap'?k=>console.warn('[corners] '+k+' '+new Error().stack.split('\n').slice(3,9).join(' ')):null
 if(!town?.city||corners==='keep')return
 const r=await releaseCooked(city,covered?{trap,slice:4,pause:yieldMain}:{trap,slice:1.6})
 if(perf&&r.meshes)timings.push('corners of '+r.meshes+' objects, '+Math.round(r.MB)+' MB')
}
async function afterStart(gate){
 const idle=ms=>new Promise(resolve=>setTimeout(resolve,ms))
 while(gate?.stats.queued||gate?.stats.linking)await idle(100)
 if(gate&&paved&&!showroom.active&&!sandbox&&!document.hidden&&!gate.stats.skipped&&!gate.stats.later)life.endRehearsal()
 performance.mark('zv:complete')
 // Ways over yards and round houses, off unless nav.js or ?nav=1 says so. Without it the net of footpaths does the work.
 if(navWanted(query))try{city.nav=navJoin({life,events,at:()=>({x,z})})}catch(e){console.warn('[nav] stays off:',e)}
 // Never queue unused variants behind the interactive scene.
 bank?.pace('interactive')
 // The pixels are on the card now. The page keeps the compressed form only, and looks
 // again now and then, because a walk brings new pictures.
 // So do the corners of the objects that the tiles replaced (engine/release.js). ?corners=trap
 // tells in the console who still reads them.
 const canPack=()=>document.hidden||menu.open&&!gameMenu.live||lobby.open||notes.dialog.open
 const tidy=async()=>{
  await discardGeometry(false)
  if(query.get('pictures')!=='keep')await pictures.tidy(canPack)
 }
 if(!covered)await discardGeometry(false)
 while($('arrival'))await idle(250)
 // Compress spare textures while paused or after a sustained rest. Avoid
 // a fixed cleanup burst just as the player begins moving or recording.
 const rest=async()=>{
  const start=performance.now()
  while(!document.hidden&&!menu.open&&performance.now()-Math.max(start,lastMove)<10000)await idle(2000)
 }
 const firstTidy=rest().then(async()=>{
  if(query.get('pictures')!=='keep')await pictures.tidy(canPack)
  performance.mark('zv:tidy')
 }).catch(e=>console.warn('[pictures]',e))
 const keep=async()=>{if(bank&&bank.news())return remember(bankKey,await bank.listSlowly())}
 await idle(20000);await rest();await keep()
 // Cache priming is optional. Only use spare GPU time while the game is paused.
 if(bank){
  const prime=()=>bank.pace(document.hidden?'play':'interactive')
  document.addEventListener('visibilitychange',prime)
  if(document.hidden)prime()
 }
 // Walking adds programs. Leaving the page is too late to write them.
 await firstTidy
 for(let known=bank?.asked();;){
  await idle(60000);await rest();await tidy()
  if(bank&&bank.asked()!==known){known=bank.asked();await keep()}
 }
}
async function warmView(){
 const started=performance.now()
 const show=()=>{
  if(lost)return
  loading.textContent='Pripremam sliku · '+Math.floor((performance.now()-started)/1000)+' s'
  resume.hidden=false
 }
 const progress=setInterval(show,350)
 // The tiles load and link next to it. The first picture is drawn with them.
 const pump=town&&!ready&&!early?.shown?setInterval(()=>{if(!lost)town.update(cam,.016,null,true)},16):0
 try{
  // On the way into another district the picture waits two seconds at most. The gate
  // leaves out what is not linked by then and adds it when it is.
  await renderView.prepare(scene,cam,optics&&!flight,query.has('photo')?45000:ready?2000:4500)
  warmed=true
  if(perf)perf.dataset.preparation=JSON.stringify(renderView.warm)
 }finally{clearInterval(progress);clearInterval(pump)}
}
function frame(now){
 // Avoid queuing another full HDR draw ahead of synchronous shader reads.
 if(!lost&&(awaitingPresentation||gate?.draining&&$('arrival'))){previous=now;nextFrame(frame);return}
 const most=settings.values.fps
 if(!dueFrame(now,most)){nextFrame(frame);return}
 budget.goal=most||60;budget.lock=budget.strong||!settings.values.auto||query.has('photo')
 budget.pause=!ready||!!prepareTravel||menu.open||document.hidden||!!flight||now-changedView<3000
 floorSample.x=NaN;floorSample.enabled=true
 try{stepFrame(now)}catch(error){
  endTravel()
  frameFailure=error
  console.error('City frame failed',error)
  window.cancelArrival?.()
  resume.hidden=false;retry.hidden=false
  message.textContent='Slika je stala. '+error.message
  if(light||gpuMode==='compact')retry.textContent='Ponovo učitaj'
 }finally{floorSample.enabled=false}
}
// Nothing is heard before the first input. Rules: sound-scene.js, sources: SOUND.md.
let ears=null
try{
 ears=city.sound=gameSound(city,{cam,weather,life,railway,meet:garage,solid:blocked,hour:()=>Number($('daytime').value)/60,
  ground,fountain,player:()=>({x,z,alt,air,driving,rideFirst,rideSpeed,pushed:key('KeyW')||key('ArrowUp'),grounded:motion.grounded&&!seated&&!riding&&!journey?.active,running:actor.running,feet:motion.feet,
   fall:!air&&!driving&&!journey?.active?actor.footfall:undefined,foot:actor.foot,talking:folk.open}),
  friends:()=>play.friends?.all,riding:()=>riding,hall:(a,b)=>hall.inside(a,b),church:(a,b)=>parish.interior(a,b),garageHeight:(a,b)=>mall.headroom(a,b,lift),passageHeight:passageHeadroom,
  deckAbove:(a,b)=>span.height(a,b,lift+9)-lift>2.6,grass:(a,b)=>pavingHeight(a,b)?0:exposed(a,b)})
}catch(e){console.error('[sound]',e)}
// How far inside the church or the mosque the eye is, 0 to 1, on foot and in free flight.
const roomed=()=>Math.max(air&&alt>12?0:parish.interior(x,z),hall.inside(x,z,air?cam.position.y:undefined),!air&&!driving&&inside?.value(x,z)||0)
// ?engine=classic&near=300: the modules as they are now, only around the visitor (engine/near-only.js).
const workbench=__PRIVATE_HOME__&&!town&&+query.get('near')>0?nearOnly({T,scene,radius:+query.get('near')}):null
function stepFrame(now,prepare=false){
 if(!prepare&&(lost||document.hidden)){pauseStats(now);previous=now;nextFrame(frame);return}
 const dt=clamp((now-previous)/1000,0,.08)*city.hud.pace(shared());previous=now
 widen(0)
 if(showroom.active){pauseStats(now);showroom.render(dt);nextFrame(frame);return}
 if((menu.open&&!gameMenu.live||lobby.open||notes.dialog.open)&&!dirty&&!shared()&&!travelling){
  if(mapPreview&&previewPending&&atlas.open)town.update(cam,Math.max(.016,dt))
  pauseStats(now);nextFrame(frame);return
 }
 if(audit)auditInput=audit(now)
 if(perf)lastStep=performance.now()
 steerView(dt)
 gameSeconds+=dt
if(clockRuns)runTime()
 const storyFrame=!!timeline?.active
 if(!storyFrame){
  weather.tick(dt,{x,z,alt:air?alt:0,cam,inside:roomed(),driving:!!driving,time:now*.001})
  lightingCycle.tick(dt,x,z,yaw,driving,lift,life.car)
 }
 waterways.tick(x,z,alt,now*.001,energy.night.value)
 plaza.tick(x,z,alt);parkBar.tick(x,z,alt,energy.night.value)
 inside?.tick(dt);squareDetail.tick(x,z,alt);hall.tick(x,z,energy.night.value,alt,air?cam.position.y:undefined);court.tick(x,z,alt,energy.night.value);railway.tick(x,z,alt,gameSeconds);parish.tick(x,z,alt,energy.night.value)
 sky.material.uniforms.clock.value=now*.001
 if(!travelling&&!timeline?.active&&!menu.open&&!notes.dialog.open&&!flight&&!atlas.open&&!about.open&&!lobby.open){
  if(driving){drive(dt);roll=chase.roll}
  else if(journey.active)journey.tick(dt)
  else if(!riding&&!folk.open)move(dt)
  else if(!riding){motion.stop();keys.jumpTap=0;roll=dolly=0}
  Object.assign(game.acts.me,{x,z,y:motion.high?motion.feet:soleHeight(x,z),yaw,driving,air,hidden:air||!!journey.active||!!flight})
  if(takeoff){takeoff.t=Math.min(1,takeoff.t+dt/.48);dirty=true}
 }
 sample('motion')
 {const less=(100-settings.values.plants)*.13;plants(now*.001,x,z,air||less>0,Math.max(air?alt:0,less&&4+less*.72))}
 try{woodland?.update(x,z,alt,air,now*.001)}catch(e){console.error('[nature]',e);woodland=null}
 sample('plants')
 if(driving){life.syncCar(x,z,yaw);city.play?.stand()}
 play.tick(dt)
 if(riding){
  const peer=play.friends.all.get(riding)
  if(peer?.car&&peer.box){
   const b=peer.box
   x=b.x;z=b.z;lift=b.level;rideWidth=b.width;yaw+=b.yaw-rideYaw;rideYaw=b.yaw
   rideSpeed=Math.hypot(b.vx,b.vz);rideCourse=Math.atan2(b.vx,-b.vz);dirty=true;swing=null
  }
 }
 if(dirty){
  lastMove=now
  if(!follow())camera()
  if(refresh||flightRefresh||Math.hypot(x-lastX,z-lastZ)>(air?clamp(alt*.2,6,43):5))updateWorld()
  sample('world')
  labels()
  if(!storyFrame&&(now-lastMap>100||refresh||lastMap===0)){updateLocation();lastMap=now}
  dirty=false
 }
 districts.frame(budget.strong?1.45:1)
 if(!riding&&!driving)instruments?.hide()
 const following=follow()
 if(following!==wasFollowing){
  document.body.classList.toggle('following',following)
  $('aim').hidden=air||driving||following
  wasFollowing=following
  if(!riding&&!air&&!driving&&eyeSeen&&eyeSeen.foot)swing={t:0,x:eyeSeen.x,y:eyeSeen.y,z:eyeSeen.z}
 }
 if(following){
  const y=motion.high?motion.stand:Math.max(ground(x,z)+lift+stepHeight,playerFloor(x,z))
  actor.tick(dt,cam,{x,y,z,yaw,pitch,vx:motion.vx,vz:motion.vz,peer:folk.partner,reply:folk.reply,
   calm:settings.values.calm,jump:motion.jump,dip:motion.dip,landed:motion.landed,launch:motion.launch,seat:seated,parkour:parkour.now,
   bump:seated||folk.partner||parkour.busy?null:shoulderBump,
   view:motion.high||motion.view-motion.feet>.02?motion.view:null},cameraObstacle,playerFloor,underfoot)
  sky.position.copy(cam.position)
 }else{
   actor.hide()
   if(!riding&&!air&&!driving&&!journey?.active&&!seated)actor.pace(dt,{x,z,jump:motion.jump})
  }
 // Through the door of the mosque the view goes from behind the back to the eyes, and out
 // again: in half a second and not from one picture to the next.
 if(swing){
  swing.t+=dt/.5
  const k=1-smooth01(swing.t),u=x+swing.x-cam.position.x,v=z+swing.z-cam.position.z
  if(swing.t>=1||air||driving||Math.hypot(u,v)>6)swing=null
  else{cam.position.x+=u*k;cam.position.z+=v*k;cam.position.y+=(ground(x,z)+lift+swing.y-cam.position.y)*k}
  dirty=true
 }
 if(!swing)eyeSeen={x:cam.position.x-x,y:cam.position.y-ground(x,z)-lift,z:cam.position.z-z,foot:!air&&!driving}
 sample('actor')
 trafficLights.tick(x,z,now*.001)
 meadows.tick(x,z,alt)
 city.play?.tick(dt,cam)
 life.tick(now*.001,dt,x,z,yaw,driving,air);if(driving)city.play?.stand()
 if(stillStreet)emptyStreet(now)
 residential?.(x,z)
 neighborhoods.tick(dt,x,z,air?alt:0)
 forecourts.tick(x,z,energy.night.value)
 shopWalk.tick(x,z,alt)
 garage.tick(dt,x,z,alt,energy.night.value,driving)
 directions.tick(air||driving?'':folk.hint()||life.conversation(x,z)||'')
 folk.tick(dt)
 notes.tick?.()
 pace+=(Math.hypot(x-paceX,z-paceZ)/Math.max(dt,.004)-pace)*Math.min(1,dt*8);paceX=x;paceZ=z
 try{if(!storyFrame)city.hud.tick(dt)}catch(e){console.error('[hud]',e)}
 if(!prepare&&!flight&&!timeline?.active)widen(settings.values.fov)
 if(storyFrame){
  if(!early?.shown)timeline.frame(now,dt)
  const eye=cam.position
  weather.tick(dt,{x:eye.x,z:eye.z,alt:timeline.altitude,cam,inside:0,driving:false,time:now*.001})
  lightingCycle.tick(dt,eye.x,eye.z,yaw,false,0,null)
 }
 try{ears?.tick(dt,storyFrame,motion.landed)}catch(e){console.error('[sound]',e);ears?.close();ears=null}
 sample('traffic')
 // Exercise the next street sightlines without advancing player physics or input.
 if(previewStep){
  previewEye.copy(cam.position)
  if(air||driving){
   cam.translateZ(-previewStep)
   cam.position.y=Math.max(cam.position.y,ground(cam.position.x,cam.position.z)+2)
  }else{
   cam.position.x+=Math.sin(yaw)*previewStep
   cam.position.z-=Math.cos(yaw)*previewStep
  }
  cam.updateMatrixWorld()
 }
 kit.tick(cam.position.x,cam.position.z);workbench?.(cam)
 if(town&&!prepare)town.update(cam,travelling?Math.max(.016,dt):dt,driving?life.car:riding?play.friends.all.get(riding)?.box:null)
 woodland?.submit?.(cam)
 cascade.tick(now)
 sample('kit')
 if(prepare){
  // The first forest update and pedestrian tick create their draw layouts.
  if(typeof prepare==='function')prepare()
  return warmView()
 }
 if(prepareTravel&&gate?.enabled&&warmed)prepareTravel=false
 if(prepareTravel){
  prepareTravel=false
  warmView().catch(error=>console.warn('Shader preparation failed',error)).finally(()=>{
   if(!lost)resume.hidden=true
   lastCount=previous=performance.now();frames=0
   nextFrame(frame)
  })
  return
 }
 if(!timeline?.coversCity){
  if(!reduced&&!storyFrame&&(!warmed||now-lastMove>300))scene.userData.captureCouncil?.(renderer,cam,sky,now)
  const swapControls=driving&&instruments?.group.visible&&life.vehicle?.userData.driverView
  // During covered camera sweeps exercise the same render path as the
  // actual driver, including vertex arrays and the first lit material draw.
  const warmDash=previewStep&&!driving&&!riding&&instruments?.group
  if(warmDash){
   warmDash.visible=true
   warmDash.position.copy(cam.position)
   warmDash.quaternion.copy(cam.quaternion)
   warmDash.translateZ(-1)
  }
  if(swapControls)swapControls(true)
  try{
   renderView(scene,cam,air?0:driving?.25:1,dt,now*.001,optics&&!flight,energy.wet.value,now-lastMove>500,roomed())
  }finally{
   if(swapControls)swapControls(false)
   if(warmDash)warmDash.visible=false
  }
  weather.draw()
  if(previewStep){cam.position.copy(previewEye);cam.updateMatrixWorld()}
  pictureSerial++
  if(travelling?.frame(now))endTravel()
 }
 if(timeline?.active)timeline.draw()
 else if(playingStats||!early?.shown)timeline?.scan(now,x,z,alt,air)
 sample("draw")
 if(perf){
  if(!playingStats||!ready||prepare||lost||document.hidden||menu.open||lobby.open||notes.dialog.open||document.body.classList.contains('joining'))pauseStats(now)
  else intervals.push(now)
  frames++;if(now-lastCount>=1000){
   const summary=intervals.read()
   if(summary)perf.dataset.frameWindow=JSON.stringify(summary)
   perf.dataset.spikes=samples.slice(-20).join(", ");samples=samples.slice(-20);perf.dataset.gl=renderer.info.programs.length+" programs, "+renderer.info.memory.geometries+" geometries, "+renderer.info.memory.textures+" textures"
   const rate=Math.round(1000*frames/(now-lastCount))+" FPS"
   let report=rate+" · "+(optics&&!flight?renderView.status.width:renderer.domElement.width)+" × "+(optics&&!flight?renderView.status.height:renderer.domElement.height)
   if(summary&&playingStats)report+=' · p95 '+summary.p95+' ms · >50 ms '+summary.hitches+'/'+summary.count
   if(perf.dataset.firstPicture)report+=' · prikaz '+perf.dataset.terrain+' s · spremno '+(Number(perf.dataset.firstPicture)/1000).toFixed(1)+' s'+coverageStats
   perf.dataset.report=report
   perf.textContent=detailedStats?report:rate
   lastCount=now;frames=0}}
 nextFrame(frame)
}
// The tiles show the finished town. Its first version leaves the scene here, and again
// a few times later because some modules add their objects late.
if(town){
 const quiet=()=>town.quiet({fields:kit.fields,dress:homeHooks.dress,woodland})
 scene.userData.finishLight?.();quiet();town.replace(scene)
 if(city.facts&&town.replacer.stats.indexed){
  homeHooks.openings?.prune()
  town.replacer.stats.released=releaseBase(city,town.replacer)
 }
 let fields=kit.fields.length
 scene.userData.lateTown=root=>{
  if(fields!==kit.fields.length){quiet();fields=kit.fields.length}
  if(!root.isSkinnedMesh)town.replace(root)
 }
}
if(town){placeLayers(city);streetRepairs(city);chapelQuarter(city);roots.prime()}
reset()
perspective(third)

if(query.has('view')&&Number.isInteger(pick)&&D.places[pick])moveTo(...D.places[pick].slice(1))
if(query.has('building')){
 const row=catalog.find(q=>q[8]===Number(query.get('building')))
 if(row)moveTo(...row.slice(1,5))
}
if(query.has('site')){
 const search=norm(query.get('site'))
 const views=[...D.places,...tour]
 const view=views.find(([name])=>norm(name)===search)||views.find(([name])=>norm(name).startsWith(search))||views.find(([name])=>norm(name).includes(search))
 if(view)moveTo(...view.slice(1))
}
// ?at=x,z,yaw,pitch places the camera anywhere (metres east and south of the
// map origin). Local builds also expose window.zv for inspection.
if(query.has('at')){
 const [ax,az,ayaw=0,apitch=0]=query.get('at').split(',').map(Number)
 if([ax,az,ayaw,apitch].every(Number.isFinite))moveTo(ax,az,ayaw,clamp(apitch,-1.45,1.45))
}
// perf.mjs and the traversal testers read and place the player through this.
const pose=()=>({x,z,yaw,pitch,alt,air,driving,lift,speed,blocked:blocked(x,z),eye:cam.position.toArray()})
const place=p=>{
 if(p.air!==undefined&&p.air!==air)mode(p.air)
 if(p.x!==undefined)x=p.x;if(p.z!==undefined)z=p.z;if(p.yaw!==undefined)yaw=p.yaw
 if(p.pitch!==undefined)pitch=p.pitch;if(p.alt!==undefined)alt=p.alt
 if(!air)lift=span.height(x,z,lift)
 dirty=true
}
// Where the visitor has gone meanwhile.
if(early?.shown&&early.stats.moved){const s=early.spot;place({x:s.x,z:s.z,yaw:s.yaw,pitch:s.pitch})}
if(__PRIVATE_HOME__)window.zv={early,bank,desk,get gate(){return gate},get pictures(){return pictures},T,scene,cam,renderer,city,moveTo,changeTime,ground,folk,life,game,test:{motion,holds,pose,place,keys,enter,exitCar,blocked,walkable,barrier,timings,view:renderView}}
if(query.has('time')&&/^([01]?\d|2[0-3]):[0-5]\d$/.test(query.get('time'))){
 const [hh,mm]=query.get('time').split(':').map(Number)
 changeTime(hh*60+mm)
}
else if(query.get('night')==='1')setNight(true,true)
else if(query.get('sunset')==='1')setNight(.61,true)
if(query.get('dry')==='1')wetLevel(0);else if(query.get('wet')==='1')wetLevel(water)
if(query.get('drive')==='1')enter()
else if(query.get('aerial')==='dzamija'){
 mode(true);x=94;z=-248;yaw=0;pitch=-1.1;roll=0;alt=85;fpv.reset()
 dirty=refresh=true
}else if(civicAerial){
 mode(true);x=70.6;z=-320.1;yaw=0;pitch=-1.5;roll=0
 alt=Math.max(150,201/cam.aspect)/(2*Math.tan(67*Math.PI/360))
 dirty=refresh=true
}else if(query.get('district')==='bkc'){
 // Free flight over the district, looking from II ulica into the courtyard.
 // The usual walk, fly and drive controls remain active.
 mode(true)
 x=-143.71;z=-686.89;alt=33;yaw=.205;pitch=-.55;roll=0;fpv.reset()
 dirty=refresh=true
}else if(query.get('fpv')==='1'){
 mode(true)
 // Share the exact flight view without snapping onto the nearest pavement.
 if(spotGiven&&query.has('alt')&&Number.isFinite(+query.get('alt'))&&requestedSpot.slice(0,2).every(v=>Math.abs(v)<4200)){
  x=requestedSpot[0];z=requestedSpot[1];yaw=requestedSpot[2]??0;pitch=clamp(requestedSpot[3]??pitch,-1.45,1.45)
  alt=clamp(+query.get('alt'),Math.max(2.5,clearDrone.floor(x,z)),3200);fpv.reset()
 }
}
if(query.has('walk')&&!query.has('note'))journey.start(clamp(Number(query.get('walk')||9),0,2440.8),query.get('pause')!=='1')
if(query.get('photo')==='1')document.body.classList.add('cinema')
if(query.get('library')==='1'||/^\/lib\/?$/.test(location.pathname))showroom.open()
await breathe()
const pictures=pictureStore(renderer,scene)
await breathe()
// The trees forget their pixels at the upload. A lost graphics context needs them again.
pictures.guard(Object.values(treeAtlas()||{}).filter(t=>t?.isTexture))
// Request the spawn while the first camera, effects and people are being prepared.
clearInterval(primeTimer)
window.arrive?.(93)
const spawnFocus=new AbortController()
// Prepare the same frontage buffers for the first descent as for street entry.
const homeDetails=town&&!showroom.active&&!sandbox?residential?.prime?.(x,z,air?alt:0):null
let disposePrimer=null
let paved=!town
town?.ready(x,z,176,{local:true,detail:118,signal:spawnFocus.signal}).then(ok=>{paved=ok}).catch(error=>console.warn('[start] ground',error))
if(!showroom.active&&!sandbox&&!document.hidden){
 await stage('Pripremam sliku…')
 // The page asks for its programs now. The bank starts nothing of its own next to them.
 if(debugStats&&bank&&perf)perf.dataset.links=JSON.stringify(bank.stats)
 bank?.pace('ask')
 // Streets and traffic build their surroundings on the first tick. In turns of their own here,
 // the preparation below finds them done and repeats what depends on the camera.
 try{
  await breathe();updateWorld();dirty=refresh=true
  await breathe();life.tick(performance.now()*.001,0,x,z,yaw,driving,air);await breathe()
 }catch(error){console.warn('[startup] first tick',error)}
 if(homeDetails)await homeDetails
 const prime=straight&&!early?.shown&&$('arrival')&&!query.has('photo')
 try{await stepFrame(performance.now(),prime?()=>{disposePrimer=streetPrimer(scene,energy.finish)}:true)}catch(error){console.warn('Shader preparation failed',error)}
}
// Keep advancing the streaming workers while the textures arrive.
await Promise.all([homeDetails,tiled&&settled(early?.shown?1000:8000),town&&!showroom.active&&!sandbox&&!document.hidden&&town.linked(cam,30e3)])
if(tiled)await renderView.pictures()
window.arrive?.(95)
await stage('Još trenutak…')
lastCount=previous=performance.now();ready=true
// From the first frame on nothing waits for the driver inside a frame (engine/gate.js).
gate=query.get('gate')==='0'?null:installGate(renderer,{scene})
// Nobody sees or steers yet: more at a time than in play.
const inPlayFlight=gate?.flight,inPlayLoad=gate?.load
if(gate&&!early?.shown){gate.flight=budget.strong?24:16;gate.load=budget.strong?24e5:16e5}
// The first view hands over: the same place, the same look, the keys that are held.
if(early){
 const last=early.end(walkWorld)
 if(last?.seen)$('boot').hidden=true
 if(last.seen&&!driving&&!air&&(last.moved||last.motion.high||last.parkour.busy)){
  place({x:last.x,z:last.z,yaw:last.yaw,pitch:last.pitch,alt:last.alt})
  motion=last.motion;parkour=last.parkour
 }
 Object.assign(keys,last.keys);Object.assign(early.hooks,looking);dirty=refresh=true
}
const warmClock=straight&&$('arrival')&&!early?.shown?startupPulse():null
if(warmClock)nextFrame=warmClock.next
stepFrame(performance.now());timing('Frame')
window.arrive?.(96)
// Present the same fully shaded frames that the player will control.
const visiting=!sandbox&&!showroom.active&&!query.has('photo')&&!query.has('audit')&&!query.has('library')
if(town)await town.roomsReady
if(visiting&&straight&&!asked.has('frame'))dock.bind(m=>$(m).click(),driving?'drive':air?'fly':'walk')
// Draw all directions under the cover before the visitor can turn.
const covered=visiting&&straight&&!requestedStory&&!fromTour&&!flight&&!early?.shown&&!!$('arrival')
// Discard superseded geometry while the other views are warming.
const cleaned=covered?discardGeometry(true).catch(e=>console.warn('[geometry]',e)):null
if(covered){
 const startYaw=yaw
 prepareCabin()
 if(gate)gate.prepare(life.vehicle).catch(e=>console.warn('[vehicle]',e))
 const reach=air?clamp(alt*.42,4,40):driving?24:16
 const views=driving?[]:[[1.55,0],[Math.PI,0],[-1.55,0]]
 views.push([0,-reach*.33],[0,reach],[0,reach*.42])
 try{
  for(const [turn,advance] of views){
   if(document.hidden||lost)break
   yaw=startYaw+turn;previewStep=advance;dirty=true
   const start=pictureSerial,passes=advance?2:1
   for(let n=0;n<12&&!document.hidden&&!lost&&pictureSerial-start<passes;n++){
    dirty=true
    await new Promise(nextFrame)
   }
  }
 }finally{previewStep=0;yaw=startYaw;dirty=refresh=true}
 await new Promise(nextFrame)
 await settled(8000)
}
if(cleaned)await cleaned
let stableFrames=0,remaining=90000,spawnSerial=pictureSerial
while(stableFrames<2){
 if(frameFailure)throw frameFailure
 if(lost)throw Error('Prekinuta je veza s grafičkim uređajem.')
 if(document.hidden){
  await new Promise(r=>document.addEventListener('visibilitychange',r,{once:true}))
  continue
 }
 const before=performance.now()
 let interrupted=false
 const reset=()=>{interrupted=true}
 document.addEventListener('visibilitychange',reset)
 await new Promise(nextFrame)
 document.removeEventListener('visibilitychange',reset)
 if(document.hidden||interrupted){stableFrames=0;continue}
 remaining-=performance.now()-before
 const detailed=!town||town.city.programs.full&&!town.materials.busy()
 // Earlier camera views and the vehicle have their own programs. Only
 // dropped items in the actual render list block the start.
 const drawn=!gate||!gate.stats.skipped&&!gate.stats.later
 if(paved)window.arrive?.(97)
 if(paved&&detailed)window.arrive?.(98,gate?.stats.completed)
 if(spawnSerial!==pictureSerial){
  spawnSerial=pictureSerial
  stableFrames=paved&&detailed&&drawn?stableFrames+1:0
 }
 if(remaining<=0){
  spawnFocus.abort()
  throw Error(!paved?'Nisu stigle ulice na polazištu.':!detailed?'Materijali grada nisu spremni.':'Prikaz grada nije dovršen.')
 }
}
disposePrimer?.();disposePrimer=null
timing('Podloga spremna')
spawnFocus.abort()
if(gate){
 gate.flight=inPlayFlight;gate.load=inPlayLoad
}
// Additional directions are speculative. They may use time spent choosing a
// character, never an extra 20 s queue followed by another 25 s camera sweep.
if(!straight&&!lost&&!document.hidden){
 const home=[x,z,yaw],until=performance.now()+1800,c=ownStart()
 const waitFrame=()=>new Promise(resolve=>{
  const timer=setTimeout(resolve,180)
  requestAnimationFrame(()=>{clearTimeout(timer);resolve()})
 })
 const free=()=>!chosen&&!lost&&!document.hidden&&performance.now()<until
 bank?.pace(free()?'entry':'play')
 city.hud?.rehearse?.(true)
 let moved=false
 try{
  // Start with the driving direction and the reverse view of the start.
  look:for(const k of [0,3,1,5,2,4])for(const at of [c,home]){
   if(!at||at===home&&!k)continue
   if(!free())break look
   x=at[0];z=at[1];yaw=at[2]+k*Math.PI/3;dirty=refresh=moved=true
   for(let n=0;n<3&&free();n++)await waitFrame()
  }
 }finally{
  if(moved){[x,z,yaw]=home;dirty=refresh=true}
  await waitFrame();city.hud?.rehearse?.(false)
  bank?.pace('play')
 }
}
if(!covered&&gate){
 if(globalThis.requestIdleCallback)requestIdleCallback(prepareCabin,{timeout:3500})
 else setTimeout(prepareCabin,1600)
}
performance.mark('zv:first-picture',{detail:{paved}});inPlay()
// A photo has to be complete at once and may stand still for it.
if(gate&&query.get('photo')==='1')gate.enabled=false
afterStart(gate).catch(error=>console.error('[startup]',error))
if(perf){
 playingStats=!(covered&&$('arrival'));pauseStats(performance.now())
 perf.dataset.terrain=((performance.getEntriesByName('zv:early-picture')[0]?.startTime??performance.now())/1000).toFixed(1)
 if(town)setTimeout(()=>{
  const b=town.report().replaced.balance
  if(b){coverageStats=' · bez para '+b.open+'/'+b.cooked;perf.dataset.replaced=JSON.stringify(b)}
 },4000)
 perf.title=perf.title+String.fromCharCode(10)+timings.join(', ');perf.dataset.firstPicture=String(Math.round(performance.now()));perf.dataset.startup=String(Math.round(performance.now()-startup))}resume.hidden=!lost;settings.tidy()
 if(!sandbox&&!globalThis.bakeStart&&!query.has('photo')&&!query.has('audit')){
  let beforeHistory={air,alt,pitch,yaw,roll,free:false,held:false}
  if(timeline?.active){air=true;roll=0;dirty=refresh=true}
  const hooks={
   allowed:()=>ready&&(straight||!!chosen)&&!document.body.classList.contains('cinema')&&!driving&&!riding&&!seated&&!journey.active&&!motion.jump&&!motion.high&&!flight&&!menu.open&&!folk.open&&!showroom.active&&!atlas.open&&!about.open&&!lobby.open&&!notes.dialog.open,
   enter(){
    beforeHistory={air,alt,pitch,yaw,roll,free:city.hud.free,held:mouse.held}
    letGo();air=true;roll=0;swing=null;takeoff=null;dirty=true
   },
   leave(click){
    ;({air,alt,pitch,yaw,roll}=beforeHistory)
    eyeSeen=swing=null;city.hud.free=beforeHistory.free;lastMove=performance.now();dirty=refresh=true
    canvas.focus({preventScroll:true})
    if(click&&beforeHistory.held)mouse.resume(false)
   }}
  if(timeline)timeline.connect(hooks)
  else timeline=historyView({T,renderer,scene,cam,sky,dayCycle,clearView,town,D,ground,...hooks})
  timeline.bindPins(pins,mouse,clearDrone.floor)
  const localHistory=$('localHistory')
  if(localHistory)localHistory.onclick=()=>{
   if(driving)exitCar()
   if(!timeline.select())timeline.open(findStory('konjuh'))
  }
 }
 join.ready()
 if(visiting&&!straight&&!asked.has('frame'))dock.bind(m=>$(m).click(),driving?'drive':air?'fly':'walk')
 whenChosen=become
 if(chosen)become(chosen)
 else if(straight){const c=recallCharacter(memory)||newcomer();become({...c,name:c.name||'Gost',how:requestedStory||visitDirect&&!asked.has('net')&&!fromTour?'solo':'world'})}
 if(covered&&$('arrival')){
  // Run the actual player, HUD and shadows before revealing the scene.
  document.body.classList.add('primed')
  // Paint the dashboard under the cover before the first switch from flight.
  city.hud?.rehearse?.(true)
  const gl=renderer.getContext(),pacing=entryPacing(gl,pictureSerial)
  // The visible spawn, including roads, full materials and draw programs,
  // is complete. A fluctuating frame rate is not a missing resource.
  window.arrive?.(99)
  let last=performance.now(),left=30000
  const resumeClock=()=>{last=performance.now();awaitingPresentation=false;pacing.reset();dirty=true}
  document.addEventListener('visibilitychange',resumeClock)
  try{
   while(!lost){
    if(frameFailure)throw frameFailure
    await new Promise(nextFrame)
    const now=performance.now()
    if(document.hidden){last=now;continue}
    left-=now-last;last=now
    if(pacing.tick(now,pictureSerial))break
    awaitingPresentation=pacing.submitted
    if(!awaitingPresentation)dirty=true
    if(left<=0)throw Error('Grafički uređaj nije prikazao početni kadar.')
   }
  }finally{
   awaitingPresentation=false
   city.hud?.rehearse?.(false)
   document.removeEventListener('visibilitychange',resumeClock)
   pacing.reset()
  }
  if(perf){playingStats=true;samples.length=0;perf.dataset.firstPicture=String(Math.round(performance.now()));perf.dataset.startup=String(Math.round(performance.now()-startup));pauseStats(performance.now())}
  if(lost||gl.isContextLost())throw Error('Prekinuta je veza s grafičkim uređajem.')
 }
 warmClock?.stop()
 nextFrame=cb=>requestAnimationFrame(cb)
 if(gate)gate.playing=true
 window.arrive?.(100)
 if(requestedStory&&straight&&!storyShown){timeline?.open(requestedStory,true);if(asked.has('godina'))timeline?.seek(Number(asked.get('godina')));if(asked.get('kadar')==='sebilj')timeline?.courtyard(true)}

}
start().catch(e=>{clearInterval(primeTimer);window.cancelArrival?.();console.error(e);document.getElementById('join')?.remove();document.body.classList.remove('joining','historyView','early');document.getElementById('historyGlass')?.remove();const b=$('boot');b.hidden=false;b.querySelector('span').textContent=e.graphics?e.message:'Igra se nije pokrenula. '+e.message;const r=document.createElement('button');r.textContent='Pokušaj ponovo';r.onclick=()=>location.reload();const light=b.querySelector('button[hidden]');if(light&&!e.graphics&&new URLSearchParams(location.search).get('gpu')!=='light')light.hidden=false;b.append(r)})
