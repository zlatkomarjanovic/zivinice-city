// Tour-local changes to the shared game. Fail the build on upstream drift.
function tune(file,code){
 if(file==='schools.js'||file==='walk-school.js')code=code.replaceAll('\r\n','\n')
 function replace(old,value){
  if(!code.includes(old))throw new Error(file+' missing '+old)
  code=code.replace(old,()=>value)
 }
 function section(from,until,body){
  const a=code.indexOf(from),b=code.indexOf(until,a+from.length)
  if(a<0||b<0)throw Error(file+' missing interval '+from)
  code=code.slice(0,a)+body+'\n'+code.slice(b)
 }
 if(file==='rivers.js'){
  const rough='roughnessFactor=clamp(.109+.077*choppy+.173*shore+.083*(1.-fineWave),.116,.49);'
  replace(rough,rough+`
   \`).replace('#include <opaque_fragment>',\`
   // Broad sky reflection at shallow angles. Suppress sparkles on distant banks.
   vec3 toEye=normalize(cameraPosition-streamP);
   float fresnel=pow(1.-clamp(abs(toEye.y),0.,1.),3.);
   float lowSun=pow(max(0.,dot(-toEye,normalize(vec3(-.923,-.084,-.382)))),15.);
   float ripple=riverNoise(streamP.xz*.083-flowTime*direction*.042);
   vec3 skyRiver=mix(vec3(.31,.416,.53),vec3(1.12,.57,.229),lowSun);
   float widthMix=(1.-.79*shore)*smoothstep(48.,210.,lensDist);
   outgoingLight=mix(outgoingLight,skyRiver*(.79+.32*ripple),widthMix*(.14+.59*fresnel));
   #include <opaque_fragment>`)
 }
 if(file==='church.js'){
  const anchor='// Timber shelter in the yard, benches and conifers.'
  replace(anchor,require('fs').readFileSync('rectory.js','utf8')+'\n '+anchor)
 }
 if(file==='walk-bulevar.js'){
  code="import {mergeGeometries as combineTulip} from 'three/addons/utils/BufferGeometryUtils.js'\n"+code
  section('// A pair of broad arches','// Plinth accessories',require('fs').readFileSync('fountain.js','utf8')+'\n const flower=tulip(T,root,FS,y0,-FV)')
  replace('if(root.visible)for(const [m,r]', 'flower.visible=d<149; if(root.visible)for(const [m,r]')
 }
 if(file==='cascade.js'){
  replace('Math.min(3000,size*5)','Math.min(2300,size*3.3)')
  replace('l.shadow.intensity=.9','l.shadow.intensity=.985')
  replace('[.22,.32]','[.076,.126]')
 }
 if(file==='atmosphere.js'){
  section('float moon=','// Fine translucent wisps',require('fs').readFileSync('sunset.glsl','utf8'))
  replace('cover:{value:.385}','cover:{value:.372}')
  replace('vec3 base=mid*.00285+wind;', 'vec3 base=mid*vec3(.0032,.0051,.0032)+wind;')
  section('vec3 c=mix(vec3(.192','scat+=c*t*alpha;',`// Shade dense portions blue-grey. Lower, thinner edges transmit amber.
    float heightFade=1.-smoothstep(.07,.39,h);
    float fringe=(1.-smoothstep(.085,.53,alpha))*(.24+.76*lit);
    float transmitted=heightFade*(.44+.56*west)*clamp(.23+lit*.58+fringe*.62,0.,1.);
    vec3 c=mix(vec3(.047,.059,.112),vec3(.247,.283,.376),lit);
    c=mix(c,vec3(1.08,.171,.021),transmitted);
    c+=vec3(.47,.103,.011)*fringe*warm*heightFade;
    `)
  replace('smoothstep(.031,.177,abs(d.y))','smoothstep(.046,.124,abs(d.y))')
  replace('gl_FragColor=vec4(col,1.);',`// A high, nearly horizontal altocumulus band, wind driven like the low deck.
   vec3 sheet=vec3(d.xz*3.7,h*32.)+vec3(.008*clock,.006*clock,0.);
   float bands=density(sheet+noise3(sheet*.81)*.39);
   float cloudEdge=smoothstep(.44,.58,bands);
   float sheetWeight=smoothstep(.047,.096,h)*(1.-smoothstep(.185,.37,h));
   vec3 shadow=mix(vec3(.117,.118,.171),vec3(.35,.11,.082),west*(1.-smoothstep(.08,.24,h)));
   vec3 bandColor=mix(vec3(.98,.186,.035),shadow,smoothstep(.48,.665,bands));
   col=mix(col,bandColor,sheetWeight*cloudEdge*(.32+.46*west)*cover*2.1);
   gl_FragColor=vec4(col,1.);`)
 }
 require('./neighbourhood.cjs')(file,replace)
 require('./weather.cjs')(file,replace,section)
 require('./optics.cjs')(file,replace,section)
 if(file==='centre-hero.js'){
  // The 32 m orbit straddled the medium-to-low threshold every lap.
  replace('dist:[0,220,560]','dist:[0,220,770]')
 }
 if(file==='mosque-wing.js')replace('root.visible=d<430**2','root.visible=d<670**2')
 if(file==='mosque-shell.js'){
  // The low GLB has just six copper triangles. Keep the same shell at
  // every distance and leave the fine raised strips on the near mesh.
  replace('for(const {object} of lod.levels)object.traverse(m=>{',`
 let copper,trim
 for(const {object} of lod.levels)object.traverse(m=>{`)
  replace('const seam=old.color.getHex()===0x3e7461',`const seam=old.color.getHex()===0x3e7461
   if(!seam){
    copper??=m.geometry
    m.geometry=copper
   }else if(trim)m.geometry=trim
   else{
    // Rows of the 56 seams in landmark_islamski_centar.py. Retain the
    // arch and minaret caps, which share the dark copper material.
    const g=m.geometry,pos=g.attributes.position
    const rows=Array.from({length:13},(_,i)=>6.65+15.77*Math.sin(i*1.42/12))
    const strip=Array.from({length:pos.count},(_,i)=>rows.some(h=>Math.abs(h-pos.getY(i))<.056))
    const keep=[],index=g.index?.array
    const count=index?.length??pos.count
    for(let i=0;i<count;i+=3){
     const a=index?.[i]??i,b=index?.[i+1]??i+1,c=index?.[i+2]??i+2
     if(!strip[a]||!strip[b]||!strip[c])keep.push(a,b,c)
    }
    trim=new T.BufferGeometry()
    for(const [key,attr] of Object.entries(g.attributes))trim.setAttribute(key,attr)
    trim.setIndex(keep)
   }`)
  // Suppress subpixel copper seams at distance. Preserve the patina.
  replace('float run=.5+', 'float detailOx=1.-smoothstep(85.,330.,length(vViewPosition));float run=.5+')
  replace('float rear=smoothstep','run=mix(.5,run,detailOx);float rear=smoothstep')
  replace('float deposit=streak*','runoff=mix(.134,runoff,detailOx);stain=mix(.5,stain,.2+.8*detailOx);float deposit=streak*')
 }
 if(file==='night.js'){
  replace('sun.intensity=s[9]','sun.intensity=s[9]*1.055;sun.color.setRGB(1.,.325,.094)')
  replace('hemi.intensity=s[10]','hemi.intensity=.805*s[10]')
  replace('scene.environmentIntensity=s[11]','scene.environmentIntensity=.81*s[11]')
  replace('0x92baff','0xb7bdd9')
  replace('0xe6b18a','0xee9756')
  replace('mist=new T.Color(0xf4b996)','mist=new T.Color(0xb07661)')
 }
 if(file==='boundaries.js'){
  section('const group=new T.InstancedMesh','if(!lines?.length)return',`const groups=new Map(),color=new T.Color()
  for(const rail of rails){
   const e=rail[0].elements,key=Math.floor(e[12]/65)*2048+Math.floor(e[14]/65)
   if(!groups.has(key))groups.set(key,[])
   groups.get(key).push(rail)
  }
  const box=new T.BoxGeometry(),material=new T.MeshStandardMaterial({roughness:.59,metalness:.36})
  for(const list of groups.values()){
   const m=new T.InstancedMesh(box,material,list.length)
   list.forEach(([mat,c],i)=>{m.setMatrixAt(i,mat);m.setColorAt(i,color.setHex(c))})
   m.computeBoundingSphere()
   const lod=new T.LOD(),middle=m.boundingSphere.center.clone()
   m.position.copy(middle).negate()
   lod.position.copy(middle)
   lod.addLevel(m,0);lod.addLevel(new T.Group(),154,.08)
   lod.name='Ograde';m.receiveShadow=true;scene.add(lod)
  }
  `)
 }
 if(file==='crowd.js'){
  // Keep the same path samples, installation order, seat pairs and IDs.
  // Yield even for a single long road. Solids exist before prepare() runs.
  replace('function build(){','function* build(){')
  replace('function propose(', 'function* propose(')
  const start=code.indexOf('function* build(){'),end=code.indexOf('let built=false',start)
  if(start<0||end<0)throw Error('Crowd route boundaries')
  code=code.slice(0,start)+code.slice(start,end).replaceAll('propose(','yield* propose(')+code.slice(end)
  replace('for(let i=0;i<=steps;i++){','for(let i=0;i<=steps;i++){if(!(i%24))yield')
  replace('let built=false,frame=0,time=0',`let built=false,frame=0,time=0,building
 function prepare(){
  if(building||built)return
  building=build()
  function slice(){
   const until=performance.now()+3.5
   do{
    if(building.next().done){built=true;building=null;return}
   }while(performance.now()<until)
   setTimeout(slice,0)
  }
  setTimeout(slice,0)
 }`)
  replace('if(!built){built=true;build()}','if(!built){prepare();return}')
  replace('return {tick,reset,shown','return {prepare,tick,reset,shown')
 }
 if(file==='life.js'){

  replace('return {car,road,collision','return {preparePaths:walkersOnFoot.prepare,aerialParking(){view.update();drawParking()},car,road,collision')
  replace('if(!collision(x,z,yaw)){best=',`// Spawn on a clear stretch with room both to accelerate and to see the car.
    if(!collision(x,z,yaw)&&[3.4,7,-4.6].every(t=>!collision(x+sin(yaw)*t,z-cos(yaw)*t,yaw))){best=`)
 }
 if(file==='lens.js'){
  const valley=JSON.stringify(require('fs').readFileSync('valley.glsl','utf8'))
  replace('Math.round(Math.min(1,scale)*((reduced?8:20)', 'Math.round(Math.max(.78,Math.min(1,scale))*((reduced?8:20)')
  replace('(reduced?3:8)','8')
  replace('fragmentShader:gpu.source(i)',`fragmentShader:gpu.source(i)
    // Sunset luminance is lower than midday. Recalibrate the shaft mask
    // from linear sky radiance while retaining geometry depth as a hard gate.
    .replace('sky*smoothstep(.22,1.25,l)','sky*smoothstep(.16,.52,l)')
    .replace('float u=(float(i)+jitter)/n;', 'float u=(float(i)+jitter)/n; u=1.-(1.-u)*(1.-u);')
    .replace('vec2 q=coord+p*(.94*u);', 'vec2 q=coord+p*(.957*u);')
    .replace('float weight=gate*(1.38-.76*u);', 'float weight=gate*(.42+.92*u);')
    // Keep direct sky and solid silhouettes clear. Emphasise openings
    // between occluders instead of painting an even veil over the frame.
    .replace('(.055+.28*gold)*fine/n+.91*gold*opening','(.003+.009*gold)*fine/n+.14*gold*opening+.012*gold*smoothstep(.09,.69,fine/n)*(1.-smoothstep(.61,.99,fine/n))')
    .replace('1.-.65*sky','1.-.57*sky')
    .replace('sunTint*broad.a','mix(sunTint,vec3(1.,.472,.168),gold)*broad.a')
    .replace('mix(vec3(grey),rgb,1.12)','mix(vec3(grey),rgb,1.1+.09*sunset-.155*skyWeight)')
    // Preserve orange chromaticity through AgX highlight compression.
    // The far plane identifies actual sky. Silhouettes stay depth tested.
    .replace('float grey=dot(rgb', 'vec3 skyLight=max(source.rgb,vec3(0.)); float peak=max(skyLight.r,max(skyLight.g,skyLight.b)); skyLight*=min(1.,.994/max(.01,peak)); rgb=mix(rgb,skyLight,.83*skyWeight); rgb=mix(rgb,valleyMist(ray,keyLight),outerAir); float grey=dot(rgb')
    .replace('rgb=rgb*medium.a+medium.rgb;', 'rgb=rgb*medium.a+medium.rgb*mix(1.,.37,smoothstep(10.,28.,eyeSite.y-7.));')
    .replace('rgb*=light*(1.-power',${valley}+'rgb*=light*(1.-power')
    .replace('rgb+=soft*(1.+.33*lampGlow)+broad.rgb*(1.-.22*lampGlow);','rgb+=(soft*(1.+.33*lampGlow)+broad.rgb*(1.-.22*lampGlow))*mix(1.,smoothstep(32.,94.,d),gold*(1.-nave)*.95);')
    .replace('float prev=0.;','float prev=0.;float beamLit=0.,beamTotal=0.;')
    .replace('if(strength>.001&&t<155.&&vis>0.){','if(strength>.001&&t<154.){')
    .replace('acc+=sunTint*(strength*vis*T*dt*.014*fall*drift);','float mass=T*dt*fall*drift; beamLit+=vis*mass;beamTotal+=mass;')
    .replace('acc*=(1.-nave);','float fraction=beamLit/max(.001,beamTotal); float beamEnergy=strength*beamLit*(.001+.014*smoothstep(.49,.985,fraction)); acc+=vec3(1.,.424,.086)*beamEnergy; acc*=(1.-nave);')
    .replace('vec3 sunCol=sunTint*direct*3.1','vec3 sunCol=sunTint*direct*1.36')
    .replace('beam*min(1.35,fogDensity/.00042)','beam*min(1.25,fogDensity/.000105)')
    .replace('exp(-t*.019-h*.046)','exp(-t*.014-h*.031)')
    .replace('power*(1.-nave)*grain','(.67+.33*power)*(1.-nave)*grain')
    // Keep radial scatter out of the sky. Retain depth-tested air light.
    .replace('broad.a*smoothstep(2.,23.,d)','broad.a*.17*(1.-smoothstep(160.,400.,d))*smoothstep(14.,69.,d)')
    .replace('grain*.0014','grain*.0023')
    .replace('.34*veil','.105*veil')
    .replace('max(d-34.,0.)*.0032','max(d-85.,0.)*.0017')
    .replace('1.31,1.16,lampGlow','1.035,1.02,lampGlow')`)
 }
 if(file==='player.js')replace("await new GLTFLoader().parseAsync(bytes,'')","await bytes")
 if(file==='kit.js'){
  code=require('./mesh-stream.cjs').restoreMesh.toString()+'\n'+code
  replace("export async function loadKit",require('fs').readFileSync('plain-kit.js','utf8')+'\nexport async function loadKit')
  replace("const {scene}=await loader.parseAsync(await decompress(packed),'')","const raw=restoreMesh(await decompress(packed));const {scene}=plainKit(T,raw)||await loader.parseAsync(raw,'')")
  // The original two-dimensional selection loads shop interiors directly
  // below a high camera. Measure actual distance above the street as well.
  replace('function tick(x,z){','function tick(x,z,alt=0){')
  replace('let lastX=1e9,lastZ=1e9','let lastY=1e9,lastX=1e9,lastZ=1e9')
  replace('Math.hypot(x-lastX,z-lastZ)<4','Math.hypot(x-lastX,z-lastZ,alt-lastY)<4')
  replace('lastX=x;lastZ=z','lastX=x;lastZ=z;lastY=alt')
  replace('f.update(x,z)','f.update(x,z,alt)')
  replace('function update(x,z){','function update(x,z,alt=0){')
  // Keep distance boundaries exact, but avoid scanning distant street
  // furniture once the last visible cell has been hidden.
  replace('const count=lods(name)',`let minX=Infinity,minZ=Infinity,maxX=-Infinity,maxZ=-Infinity,outside=false
  for(const cell of cells.values()){
   minX=Math.min(minX,cell.x);minZ=Math.min(minZ,cell.z)
   maxX=Math.max(maxX,cell.x);maxZ=Math.max(maxZ,cell.z)
  }
  const count=lods(name)`)
  replace('function update(x,z,alt=0){',`function update(x,z,alt=0){
   const h=Math.max(0,alt-4),away=x<minX-far||z<minZ-far||x>maxX+far||z>maxZ+far||h>far
   if(away&&outside)return
   outside=away`)
  replace('const d=Math.hypot(c.x-x,c.z-z)',`const dx=c.x-x,dz=c.z-z
     if((c.shown===-1||c.shown===undefined)&&(away||Math.abs(dx)>far||Math.abs(dz)>far))continue
     const d=away?Infinity:Math.hypot(dx,dz,h)`)
 }
 if(file==='render-scale.js'){
  replace('[.5,.6,.72,.82,.92,1]','[.72,.76,.8,.86,.93,1]')
 }
 if(file==='forest.js'){
  // Keep actual leaf alpha contours at distance. The cheap trunk and
  // branching foliage come from different tiers of the same Blender tree.
  replace('let top = 1',`const leaves=parts[1].filter(p=>/^leaf_(?!flat)/.test(p.material.name))
    if(leaves.length)parts[2]=parts[2].filter(p=>!/^leaf_flat/.test(p.material.name)).concat(leaves.map(p=>({...p})))
    let top = 1`)
  replace('380 + alt * .4','218 + alt * .34')
  replace('air ? 300','air ? 211')
  replace('city.reduced ? 195','city.reduced ? 162')
  replace('m.receiveShadow = true; m.frustumCulled = false','m.castShadow = m.receiveShadow = true; m.frustumCulled = false')
  replace('m.visible = true; m.count = n','m.visible = true; m.count = n; m.castShadow=b.parts.some(p=>p.visible&&p.boundingSphere.distanceToPoint(camera.position)<95)')
  replace('p.visible = frustum.intersectsSphere(p.boundingSphere)','p.visible = frustum.intersectsSphere(p.boundingSphere) || p.boundingSphere.distanceToPoint(camera.position)<85')
  replace('if (air && want === 0) want = 1','if (air && alt > 28 && want === 0) want = 1')
  replace('d - 45 < 14 ? 0 : d - 45 < (city.reduced ? 42 : 85)','d < 57 ? 0 : d < (city.reduced ? 96 : 145)')
  section('function build(c, lod) {','const streetFar =',require('fs').readFileSync('forest-flight.js','utf8'))
  replace('for (const c of cells.values()) {','for (const c of nearbyCells(x,z,reach)) {')
  replace('let best = list.map(m => [Math.abs(Math.log(h / m.top)) + hs(i * 3.3 + m.top) * .35, m]).sort((a, b) => a[0] - b[0])[0][1]', 'let best=list[0],score=Infinity;for(const m of list){const s=Math.abs(Math.log(h/m.top))+hs(i*3.3+m.top)*.35;if(s<score){score=s;best=m}}')
  replace('if(!city.reduced)barkFinish','if(src.map)barkFinish')
 }
 if(file==='homes-dress.js'){
  // -64407 has a complete parish residence. A second, 20 cm house skin
  // used to conceal both front window rows while their sills poked through.
  replace('for(const id of D.openSites||[])byId.delete(id)','for(const id of D.openSites||[])byId.delete(id);byId.delete(-64407)')
  replace("mesh.castShadow=false;mesh.name='Dressed '","mesh.castShadow=true;mesh.name='Dressed '")
  // Loading reaches .7 cells past LOAD. Keep one extra aerial update
  // interval, or cells in the overlap unload and rebuild on every tick.
  replace('LOAD=175,KEEP=240,NEAR=38','LOAD=167,KEEP=LOAD+CELL*.7+24,NEAR=50')
  replace('const near=(s.p[2*q]-px)**2+(s.p[2*q+1]-pz)**2<NEAR*NEAR',`const dist=(s.p[2*q]-px)**2+(s.p[2*q+1]-pz)**2
        if(dist>192**2||dist>138**2&&/^(yard_|gate_|fence_|house_(dish|downpipe|gutter))/.test(name))continue
        const near=dist<NEAR*NEAR`)
  replace('mesh.count=cnt;mesh.instanceMatrix','mesh.count=cnt;mesh.computeBoundingSphere();mesh.frustumCulled=true;mesh.instanceMatrix')
  replace("near&&!name.startsWith('tree_')","near")
 }
 if(file==='konjuh.js'){
  replace('const box=new T.BoxGeometry()',`// Project the existing scan at metre scale, independent of the length of each beam.
  for(const [finish,name] of [[iron,'metal_painted'],[plaster,'concrete']]){
   const scan=city.pbr.maps(name)
   if(!scan)continue
   finish.map=scan.col
   if(scan.nor){finish.normalMap=scan.nor;finish.normalScale=new T.Vector2(.32,.32)}
   if(scan.arm)finish.roughnessMap=scan.arm
   finish.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',[
     '#include <uv_vertex>',
     '#ifdef USE_INSTANCING',
     'vec3 sizeK=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));',
     'vec3 axisK=abs(normal);',
     'vec2 repeatK=axisK.y>.6?sizeK.xz:axisK.x>.6?sizeK.zy:sizeK.xy;',
     'vMapUv=uv*max(vec2(.05),repeatK*.46)+instanceMatrix[3].xz*.039;',
     '#ifdef USE_NORMALMAP',
     'vNormalMapUv=vMapUv;',
     '#endif',
     '#ifdef USE_ROUGHNESSMAP',
     'vRoughnessMapUv=vMapUv;',
     '#endif',
     '#endif'
    ].join('\\n'))
   }
  }
  const box=new T.BoxGeometry()`)
  replace('if((j+oid)%4===1)pipe(0x554e49,x+side*.262,-.027,z-step*.5,.076,h-.731)','')
  replace('vent,masonry,finish}=section(F,','vent,masonry,pad,finish}=section(F,')
  replace('const tint=arched?',`// Loading aprons, narrow service strips and wall drainage at the actual hall edges.
  for(const side of [-1,1]){
   const start=side<0?-w/2-1.48:w/2-.04
   pad(start,-d/2,start+1.52,d/2,.092,0xaaa69d)
   const end=side<0?-d/2-3.04:d/2-.08
   pad(-w/2,end,w/2,end+3.12,.101,0xb3aea5)
   for(let i=0;i<n;i++){
    const u=(i+.5)*w/n-w/2
    metal(0x484444,u,.104,side*(d/2+1.75),4.4,.024,.16)
    for(let j=-12;j<=12;j++)fine(0x898981,u+j*.17,.13,side*(d/2+1.75),.036,.009,.16)
   }
  }
  const tint=arched?`)
  replace('if(Math.abs(x-F.x)>58||Math.abs(z-F.z)>58)continue','if(Math.abs(x-F.x)>110||Math.abs(z-F.z)>110)continue')
  replace('x< -500','x< -600')
  replace('if(x>84||x< -600||z> -140||z< -550)','if(x>84||x< -600||z> -120||z< -550)')
  replace('const mesh=new T.Mesh(geo,material);mesh.receiveShadow=true','const mesh=new T.Mesh(geo,material);mesh.receiveShadow=true;mesh.castShadow=material===brick')
  replace('map:city.tex?.asphalt_02||null','map:city.tex?.asphalt_02||city.tex?.white_plaster_02||null,normalMap:city.tex?.asphalt_02_nor||null,roughnessMap:city.tex?.asphalt_02_rough||null')
  replace('122+d*.5','197+d*.5')
  replace('alt<120&&d<min(reach,161)','alt<142&&d<min(reach,212)')
  replace('const x=side*(w/2+.021),count=',`// Zinc eaves, gutter returns, downpipes and wall brackets.
   const out=side*(w/2+.30)
   metal(0x625c54,out,h-.19,0,.21,.16,d+.38)
   fine(0xb8aba0,out+side*.093,h-.038,0,.042,.038,d+.38)
   const drains=max(2,ceil(d/18))
   for(let i=0;i<=drains;i++){
    const zv=(i/drains-.5)*(d-1.25)
    pipe(0x817d74,out,.21,zv,.072,h-.34)
    metal(0x514e46,out,h-.42,zv,.19,.28,.26)
    for(let y=.54;y<h-.4;y+=2.17)fine(0x473f36,out,y,zv,.225,.06,.186)
   }
   const x=side*(w/2+.021),count=`)

  // One reflective, shadowed surface per hall. Keep it independent of
  // the range gate for small wall fittings and vents.
  const crossSection='const half=w/(2*n),centre=(b+.5)*w/n-w/2'
  replace(crossSection,crossSection+`
   // Standing valley caps, downpipes, rain heads and end-wall louvres.
   for(const k of [-1,1]){
    if(k===1||b===0){
     const edge=centre+k*half
     metal(0x5a5c58,edge,h-.084,0,.258,.191,d+.73)
     for(const side of [-1,1]){
      const z=side*(d*.5+.365)
      fine(0x81827a,edge,h-.55,z,.425,.437,.32)
      pipe(0x737971,edge,.12,z,.089,h-.65)
      for(let i=1;i<h-1;i+=1.86)fine(0x423f3b,edge,i,z,.222,.072,.23)
     }
    }
    const r=arched?.088:.035
    metal(0x97998d,centre+k*r*half,ridge(r)+.028,0,.143,.084,d+.65)
    for(const side of [-1,1]){
     const z=side*(d*.5+.19),x=centre+k*half*.25
     fine(0x393c3a,x,h+.294,z,1.57,.87,.096)
     for(let j=0;j<6;j++)fine(0x959284,x,h+.356+j*.137,z+side*.083,1.612,.051,.112,0,-side*.27)
    }
   }`)
  const roof=require('fs').readFileSync('roof.js','utf8')
  replace('for(const [oid,n,h] of halls){',roof+'\n const makeRoof=factoryRoofs(T,city)\n const skins=[]\n for(const [oid,n,h] of halls){')
  const ridge='const ridge=t=>h+(arched?2.42*(1-t*t):2.65*(1-Math.abs(t)))'
  replace(ridge,ridge+'\n  const skin=makeRoof(F,n,arched,ridge,oid);scene.add(skin);skins.push({skin,F})')
  replace('for(const {group,lod,F,reach} of batches){','for(const {skin,F} of skins)skin.visible=hypot(x-F.x,z-F.z)<(alt>13?880:480)\n  for(const {group,lod,F,reach} of batches){')
 }
 require('./flight.cjs')(file,replace,section)
 if(file==='driving.mjs'){
  replace('let throttleState=0','let rack=0,throttleState=0')
  replace('remaining=0;throttleState','remaining=0;rack=0;throttleState')
  replace('const maxSteer=.664/(1+.0104*forward*forward)+.012',`// A tap makes a lane correction. Sustained input progressively opens lock.
  const rush=clamp((forward-5)/26,0,1)
  const opposite=turn*rack<0
  const recovery=c.drifting&&turn*c.slip>0
  rack=lerp(rack,turn,1-exp(-H*(!turn?23:opposite||recovery?24:13-6*rush)))
  const maxSteer=.672/(1+.0108*forward*forward)+.008`)
  replace('turn*(.76+.24*abs(turn))','rack*(.68+.32*abs(rack))')
  replace('const rate=!turn?19:turn*c.steer<0?19:12.5','const rate=!turn?32:opposite||recovery?31:22')
  replace('steering*maxSteer','steering*maxSteer+clamp(c.slip,-.3,.3)*.35*Number(c.drifting&&!hand&&u>4)')
  replace('*(1-.54*corner)','*(1-.37*corner)')
  replace('const trail=c.u>0?clamp(c.slip*.48,-.31,.31):0',`// Chase camera blends travel direction and yaw lead.
  const trail=c.u>0?clamp(c.slip*.57+.054*r*(1-slide),-.37,.37):0`)
  replace('c.yaw+trail,1-exp(-H*11)','c.yaw+trail,1-exp(-H*(9+3*rush))')
 }
 return code
}
module.exports=tune
