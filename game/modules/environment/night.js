import {fillSky} from './atmosphere.js'
import {refreshProbe} from './radiance.js'
import {lampField,emptyField,wallMap,write,W,ROWS,LIVE,LAMPS,WALLS,BINS,PLACES,REACH,ROAD,LANTERN,ROOM} from './lamp-town.js'
import {headsOf,lantern,room,shopFronts} from './lamp-sources.js'
import {liveLights} from './lamp-live.js'
import {turnSky,setPlanets} from './sky-night.js'
import {awake} from './engine/surface.js'

// Share of the homes with light in the evening and at night, after the hours of a small town.
const AWAKE=[[0,.34],[1,.16],[3,.07],[4.5,.10],[5.5,.30],[6.5,.62],[8,.45],[16,.55],[18,.92],[21,1],[22,.86],[23,.58],[24,.34]]
export const homesLit=h=>{const i=Math.max(1,AWAKE.findIndex(a=>a[0]>=h)),[a,b]=[AWAKE[i-1],AWAKE[i]];return a[1]+(b[1]-a[1])*(h-a[0])/(b[0]-a[0])}

// The night: collects every lamp of the town into the data picture of lamp-town.js, keeps
// its living part up to date and moves sun, sky and ambient light with the clock.
export function nightDrive({T,scene,ground,D={}},lamps,energy,sun,hemi,sky,green,gpu,renderer,park=null){
 const fixed=[...(park?.lanterns||[])]
 // Service passage on the BKC side of the sports hall. Follow the wall
 // defined in civic-hall.js, outside the red band and clear of its chimney.
 const turn=.543,cs=Math.cos(turn),sn=Math.sin(turn)
 for(const u of [-19,-7,5,17]){
  const v=12.276+.56,x=-144+cs*u-sn*v,z=-755+sn*u+cs*v,h=4.35
  fixed.push({x,z,y:ground(x,z)+h,h})
 }
 // Older materials still ask for a picture of light pools (player.js). There are none in it.
 const none=new T.DataTexture(new Uint8Array(4),1,1);none.needsUpdate=true;energy.pool.value=none
 // The numbers stay here: the picture store takes them out of the texture after the upload.
 // Later changes go over in rows, never the whole picture again.
 const numbers=emptyField(),field=new T.DataTexture(numbers,W,ROWS,T.RGBAFormat,T.FloatType)
 const plain=(data,rows)=>{const t=new T.DataTexture(data,W,rows,T.RGBAFormat,T.FloatType);t.minFilter=t.magFilter=T.NearestFilter;return t}
 field.minFilter=field.magFilter=T.NearestFilter;(energy.lamps??={}).value=field
 const whole=plain(numbers,ROWS),moving=plain(numbers.subarray(LIVE*W*4,(LIVE+3)*W*4),3),box=new T.Box2(),spot=new T.Vector2()
 function send(first,last){
  if(field.version<1||!renderer?.copyTextureToTexture)return field.needsUpdate=true
  box.min.set(0,first);box.max.set(W,last+1);renderer.copyTextureToTexture(whole,field,box,spot.set(0,first))
 }
 const compact=!!scene.userData.webBudget||new URLSearchParams(globalThis.location?.search||'').get('gpu')==='compact'
 const set4=energy.lampSet?.value||new T.Vector4(),live4=energy.lampLive?.value||new T.Vector4()
 const live=liveLights({scene,ground,trees:D.trees||[],data:numbers})
 const mist={value:1e-6},far={value:1}
 // A lamp far away is smaller than a pixel. The point keeps the light of its lens, spread
 // over the pixels it covers, and only downwards, where the housing lets it out. Nearer
 // than 30 m the lens of the lamp itself is there to be seen.
 const bulb=new T.BufferGeometry()
 const points=new T.Points(bulb,new T.ShaderMaterial({
  name:'Lamps far away',uniforms:{strength:energy.night,mist,lines:far},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`attribute vec3 tint;attribute vec4 way;varying vec3 lamp;uniform float mist,lines,strength;
   void main(){
    vec4 p=modelViewMatrix*vec4(position,1.);
    gl_Position=projectionMatrix*p;
    float d=length(p.xyz),px=way.w*projectionMatrix[1][1]*lines*.5/max(1.,-p.z),size=clamp(px,1.7,5.);
    vec3 v=(position-cameraPosition)/d;
    // Flat glass: bright from below, nearly dark from the side, nothing from above.
    float seen=way.z>.5?smoothstep(-.35,.1,v.y)*.8+.2:smoothstep(-.012,.05,v.y)*.30+.70*smoothstep(.04,.42,v.y);
    lamp=tint*strength*seen*min(1.,px*px/(size*size)*3.5+.012)*smoothstep(16.,38.,d)*exp(-min(d*d*mist*mist,30.));
    gl_PointSize=size+1.;
    if(dot(lamp,vec3(1.))<.004)gl_Position=vec4(2.,2.,2.,1.);
   }`,
  fragmentShader:`varying vec3 lamp;
   void main(){
    float r=length(gl_PointCoord-.5)*2.;
    gl_FragColor=vec4(lamp*(1.-smoothstep(.45,1.,r)),1.);
   }`
 }))
 points.name='Lamps far away';points.frustumCulled=false;points.renderOrder=2;scene.add(points)
 // The nearest lamps, for the light that hangs in moist air (fog.glsl), for falling rain
 // and snow, and for the small shadows of benches and kerbs (resolve.glsl).
 const heads=energy.heads?.value??Array.from({length:8},()=>new T.Vector4()),air={at:Array.from({length:10},()=>new T.Vector4()),hue:Array.from({length:10},()=>new T.Vector4()),beta:0}
 scene.userData.streetEmitters=heads;scene.userData.airLamps=air
 let sources=[],outdoors=[],lastX=Infinity,lastZ=Infinity,burning=false
 function select(x,z){
  if((x-lastX)**2+(z-lastZ)**2<2)return
  lastX=x;lastZ=z
  const near=[];burning=false
  for(const p of outdoors){const d=(p.x-x)**2+(p.z-z)**2;if(d<100**2)near.push([d,p])}
  for(const p of sources)if(p.inside&&(p.x-x)**2+(p.z-z)**2<60**2){burning=true;break}
  near.sort((a,b)=>a[0]-b[0])
  heads.forEach((v,i)=>{const q=near[i];if(q)v.set(q[1].x,q[1].y,q[1].z,1-T.MathUtils.smoothstep(Math.sqrt(q[0]),26,60));else v.set(0,0,0,0)})
  // The eleventh lamp takes a place only when the tenth has faded to nothing.
  const end=Math.min(96,Math.sqrt(near[10]?.[0]??9216))
  air.at.forEach((v,i)=>{
   const q=near[i];if(!q||Math.sqrt(q[0])>=end){air.hue[i].set(0,0,0,0);v.set(0,-999,0,0);return}
   const p=q[1],w=1-T.MathUtils.smoothstep(Math.sqrt(q[0]),end*.7,end)
   v.set(p.x,p.y,p.z,p.kind);air.hue[i].set(p.rgb[0]*w,p.rgb[1]*w,p.rgb[2]*w,p.h)
  })
 }
 // Houses that stand in the way of the light. Reading all footprints and looking round from
 // every lamp takes about a second, so it is done in small portions, near lamps first.
 const walls=wallMap(),blocks=D.blocks||[],tall=D.houseHeight||(()=>6)
 let laid=0,queue=null,places=0,fronts=null
 const seenFrom=new Map(),nameOf=l=>Math.round(l.x*4)+'/'+Math.round(l.y*4)+'/'+Math.round(l.z*4)
 function lay(until){
  while(laid<blocks.length&&(laid%64||performance.now()<until)){
   const row=blocks[laid++],[p,id]=row
   if(D.retired?.has?.(id)||!p?.length)continue
   let low=Infinity;for(const [x,z] of p)low=Math.min(low,ground(x,z))
   walls.add(p,low+tall(row)+.3)
  }
  return laid>=blocks.length
 }
 function look(until,x,z){
  if(!queue){queue=sources.filter(l=>!l.seen);for(const l of queue)l.far=(l.x-x)**2+(l.z-z)**2;queue.sort((a,b)=>b.far-a.far)}
  let lo=Infinity,hi=-1,first=Infinity,last=-1
  while(queue.length&&performance.now()<until){
   const l=queue.pop(),k=nameOf(l);let row=seenFrom.get(k)
   l.seen=true
   if(row===undefined){
    const o=places<PLACES?walls.around(l.x,l.y,l.z,Math.min(REACH,l.reach),!!l.inside||!!l.shop):null
    row=0
    if(o){row=WALLS*W+places++*BINS;numbers.set(o,row*4);lo=Math.min(lo,row>>10);hi=Math.max(hi,row+BINS-1>>10)}
    seenFrom.set(k,row)
   }
   l.wall=row
   if(l.id&&row){const at=LAMPS*W+l.id*3;numbers[at*4+11]=row;first=Math.min(first,at>>10);last=Math.max(last,at+2>>10)}
  }
  if(hi>=0)send(lo,hi)
  if(last>=0)send(first,last)
  if(scene.userData.lampCount)Object.assign(scene.userData.lampCount,{waiting:queue.length,places})
 }
 let counted='',hour=20
 const count=()=>(scene.userData.posts?.length||0)+'/'+(scene.userData.fixtures?.length||0)
 function rebuild(){
  counted=count();sources=[]
  for(const l of lamps.poles)if(!l.fallen){l.foot??=ground(l.M.elements[12],l.M.elements[14]);sources.push(...headsOf(l))}
  for(const {x,y,z,h} of fixed)sources.push(lantern({x,y,z},h,1.15))
  const posts=scene.userData.posts||[]
  for(const p of posts)sources.push(lantern(p,p.h,.42+.34*p.power))
  // A post with a globe also stands in the list of the small lamps. Once is enough.
  for(const f of scene.userData.fixtures||[])if(f.minimum>0||!posts.some(p=>(p.x-f.x)**2+(p.z-f.z)**2<.8&&Math.abs(p.y-f.y)<1.2))sources.push(room(f))
  if(fronts)sources.push(...fronts)
  for(const l of sources){const row=seenFrom.get(nameOf(l));l.seen=row!==undefined;l.wall=row||0}
  outdoors=sources.filter(l=>l.kind===ROAD||l.kind===LANTERN)
  queue=null;lastX=Infinity
  const n=outdoors.length,p=new Float32Array(n*3),c=new Float32Array(n*3),w=new Float32Array(n*4)
  outdoors.forEach((l,i)=>{
   const m=Math.max(...l.rgb)
   p.set([l.x,l.y-.06,l.z],i*3);c.set(l.rgb.map(v=>v/m*(l.kind===ROAD?17:7)),i*3);w.set([l.ax,l.az,l.kind,l.kind===ROAD?.34:.30],i*4)
  })
  bulb.setDrawRange(0,n)
  bulb.setAttribute('position',new T.BufferAttribute(p,3));bulb.setAttribute('tint',new T.BufferAttribute(c,3));bulb.setAttribute('way',new T.BufferAttribute(w,4))
  closing(true)
  const r=lampField(sources,numbers)
  if(r.dropped>1e8)console.warn('[lamps] the lists are full, '+sources.length+' lamps')
  scene.userData.lampCount={lamps:r.count,longest:r.longest,used:r.used}
  if(field.version<1)field.needsUpdate=true;else{send(0,LIVE-1);send(LAMPS,WALLS-1)}
 }
 // Shops turn most of their light off after closing time.
 let shut=''
 function closing(quiet=false){
  const now=[];let lo=Infinity,hi=-1
  for(const l of fronts||[]){
   const on=hour>=l.closes||hour<6.5?.16:1;now.push(on===1?1:0)
   l.full??=l.rgb;l.rgb=l.full.map(v=>v*on)
   if(l.id&&!quiet){const at=LAMPS*W+l.id*3;write(numbers,at,l);lo=Math.min(lo,at>>10);hi=Math.max(hi,at+2>>10)}
  }
  const s=now.join('');if(s!==shut&&!quiet&&hi>=0)send(lo,hi)
  shut=s
 }
 rebuild()
 let grown=0,coming='',shutAt=-1
 function keep(x,z){
  // Modules hang up their lamps while the town is loading. Collect them once it is quiet.
  const c=count()
  if(c!==counted){grown=c===coming?grown+1:0;coming=c;if(grown>40){grown=0;rebuild()}return}
  const until=performance.now()+(scene.userData.lampHurry?40:1.6)
  if(!lay(until))return
  if(!fronts){fronts=shopFronts(D.shops,walls,ground);rebuild();return}
  if(!queue||queue.length)look(until,x,z)
  const q=Math.floor(hour*12);if(q!==shutAt){shutAt=q;closing()}
 }
 const u=sky.material.uniforms
 const horizon=new T.Color()
 if(u.finish)u.finish.value=0
 let sought=-1,soughtCover=-1,soughtAt=-1e9
 const soughtSun=new T.Vector3()
 // How far the sun may go before the sky is worked out again, as a sine. At dusk every
 // third of a degree counts, a high sun changes little and deep night nothing.
 const patience=y=>y>.05?.003+.010*T.MathUtils.smoothstep(y,.05,.45):y<-.16?.003+.022*T.MathUtils.smoothstep(-y,.16,.34):.0024
 let target=938,time=target,last=-1,clouds=-1,eye=1.72,runs=false,above=null,shown=null
 // Cover and season in the one number that sky-render.rs reads.
 const covered=()=>u.cover.value+2*Math.round(100*(scene.userData.weather?.values.snow||0))
 // heavens: sun, moon and stars of the day (world-clock.js). flow: the hour goes on by
 // itself, a little with every frame.
 function setTime(value,instant=false,heavens=null,flow=false){
  target=Math.min(1439.999,Math.max(0,value));runs=flow
  if(heavens)above=heavens
  if(instant)time=target
 }
 function set(v,instant=false){setTime(v===.61?1170:v?1320:938,instant)}
 // wheel: the state of the car the player drives (car-physics.js), for its brake lamps.
 function tick(dt,x,z,yaw,drive,lift,wheel=null){
  keep(x,z)
  time+=(target-time)*(1-Math.exp(-dt*6.7))
  if(Math.abs(time-target)<.32)time=target
  if(above!==shown&&above){
   gpu.calendar?.(above.dec,above.noon,...above.moon,above.lit);last=-1
   u.moonDir?.value.fromArray(above.moon);if(u.skyTurn){turnSky(u.skyTurn.value,above.sidereal);if(u.wander)setPlanets(u.wander.value,above.planets)}
   shown=above
  }
  const weather=scene.userData.weather
  if(last!==time||clouds!==covered()){
   const changed=last!==time
   last=time;clouds=covered()
   const s=gpu.light(time,clouds)
   scene.userData.lightState=s;eye=s[12]
   const gold=s[14],dusk=s[15],night=s[16],over=s[18]
   energy.night.value=s[17]
   u.dusk.value=dusk;u.light.value.fromArray(s);u.star.value.fromArray(s,3)
   u.gold.value=gold;u.night.value=night;u.over.value=over
   u.sunlight?.value.fromArray(s,6).multiplyScalar(s[9]*(1-s[19]))
   u.dome?.value.fromArray(s,24).multiplyScalar(1/Math.PI)
   u.cloudLight?.value.fromArray(s,32);u.veilLight?.value.fromArray(s,35)
   sun.color.fromArray(s,6);sun.intensity=s[9]
   sun.position.copy(sun.target.position).addScaledVector(u.light.value,745)
   // Keep the shadow atlas cached until either the light or camera moves.
   if(changed)renderer.shadowMap.needsUpdate=true
   // Light of the whole sky from above, light returned by the town from below.
   const peak=Math.max(s[24],s[25],s[26],1e-4)
   hemi.color.setRGB(s[24]/peak,s[25]/peak,s[26]/peak)
   hemi.groundColor.setRGB(s[27]/peak,s[28]/peak,s[29]/peak)
   // Moonlit surfaces keep the direct moon. Suppress uniform city
   // bounce at night, especially the floor fill on indoor ceilings.
   hemi.groundColor.multiplyScalar(1-.2*night)
   hemi.intensity=peak*(1-.15*night)
   // Unlit card trees get the mean light a canopy receives.
   green.color.setRGB(...[0,1,2].map(i=>(.6*s[24+i]+.4*s[27+i]+.3*s[6+i]*s[9])/Math.PI))
   scene.userData.probeFollows=true
   scene.environmentRotation.y=0
   points.visible=s[17]>.001;hour=time/60;awake.value=homesLit(hour)
  }
  // The sky table and the environment map follow a moving clock ten times a
  // second and settle on the exact minute.
  const now=performance.now()
  if(gpu.sky&&(sought!==time||soughtCover!==clouds)&&(time===target&&!runs||now-soughtAt>450&&(soughtCover!==clouds||now-soughtAt>5000||soughtSun.distanceTo(u.star.value)>patience(u.star.value.y)))){
   sought=time;soughtCover=clouds;soughtAt=now;soughtSun.copy(u.star.value)
   const s=scene.userData.lightState
   fillSky(gpu,s);refreshProbe()
   const e=u.skyTable.value.image.data,at=(33*64+34)*4
   horizon.setRGB(...[0,1,2].map(i=>T.DataUtils.fromHalfFloat(e[at+i])))
  }
  // Haze over distance belongs to the renderer, where it takes the colour of
  // the sky behind it. The scene fog is the fog and rain of the weather. Thick fog
  // glows with the light of the whole sky, thin haze has the colour of the horizon.
  const n=energy.night.value,s=scene.userData.lightState
  // A rainy day is darker than a dry grey one, the camera does not open up for all of it.
  s[12]=eye*(1-.24*(weather?.values.rain||0)*(1-s[16]))
  const haze=mist.value=weather?.haze??1e-6,thick=Math.min(1,(weather?.ground??haze)*150)
  scene.fog.density=haze
  scene.fog.color.setRGB(...[0,1,2].map(i=>[horizon.r,horizon.g,horizon.b][i]*(1-thick)+thick*(s[24+i]*.34+s[6+i]*s[9]*.012+n*[.021,.0168,.0122][i])))
  // Drops of fog are larger than the light is long and scatter every colour alike.
  const f=scene.fog.color,grey=f.r*.25+f.g*.6+f.b*.15;f.r+=(grey*1.01-f.r)*thick*.72;f.g+=(grey-f.g)*thick*.72;f.b+=(grey*1.03-f.b)*thick*.72
  // Same strike for clouds and surfaces, independent of audio, also under a frozen clock.
  const bolt=scene.userData.lightning,flash=Math.max(0,Math.min(1,bolt?.flash||0))
  if(energy.flash)energy.flash.value.w=0
  if(u.stormRay)u.stormRay.value.w=0
  if(flash>.0004){
   const az=bolt.azimuth,dx=Math.sin(az),dz=-Math.cos(az),d=Math.max(120,bolt.d)
   const slope=Math.min(5,bolt.y/d),scale=1/Math.hypot(1,slope)
   energy.flash?.value.set(dx*scale,slope*scale,dz*scale,flash*(.38+.41*(1-n)))
   if(u.stormRay){
    u.stormRay.value.set(dx,slope,dz,flash)
    u.stormFork.value.set(bolt.seed%997,bolt.ground&&d<6000?1050/d:0)
   }
   const fogPulse=flash*(.13+.4*(1-n))
   f.r+=fogPulse*.78;f.g+=fogPulse*.87;f.b+=fogPulse
  }
  if(u.haze){u.haze.value=haze;u.hazeHue.value.copy(scene.fog.color)}
  // How many lamps a pixel may ask, whether bodies throw shadows, whether lamps burn here by
  // day, and how much light the ground gives back.
  const snow=weather?.values.snow||0
  select(x,z)
  set4.set(compact?9:24,compact?0:1,burning?1:0,.11+.62*snow)
  air.beta=.00020+.0030*(weather?.mist??.2)**2+.8*haze
  const body=scene.userData.playerCaster,spec=wheel?.spec
  const me=drive?{drive:true,x,y:ground(x,z)+lift+.05,z,yaw,half:spec?.length,wide:spec?.width&&spec.width-.06,brake:wheel?.braking||wheel?.handbrake>.65?1:0}
   :{seen:!!body?.visible,x:body?.children[0]?.position.x??x,y:body?.children[0]?.position.y??ground(x,z),z:body?.children[0]?.position.z??z}
  const now4=live.update(x,z,yaw,me,n,!compact)
  live4.set(now4.corner.x,now4.corner.z,now4.lights||now4.bodies?1:0,0)
  if(live4.z&&field.version>0&&renderer?.copyTextureToTexture)renderer.copyTextureToTexture(moving,field,null,spot.set(0,LIVE))
  if(renderer?.getDrawingBufferSize)far.value=renderer.getDrawingBufferSize(spot).y
  lamps.setDusk?.(n)
  park?.setDusk(n)
 }
 return {tick,rebuild,set,setTime,get sources(){return sources},get waiting(){return fronts&&queue?queue.length:-1}}
}
