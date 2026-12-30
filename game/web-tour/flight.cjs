// Build-time changes scoped to the public fly-through. The walking view
// keeps the original near detail, parking and dynamic player shadows.
function tune(file,replace,section){
 if(file==='night.js'){
  // At 19:42 all four spotlights have zero power. Exclude their BRDF
  // loops entirely. Preserve all four if night driving is ever enabled.
  replace('if(n>.005)select(x,z)', 'lamp.visible=n>0;for(const slot of slots)slot.light.visible=n>0; if(n>.005)select(x,z)')
 }
 if(file==='daylight.js'){
  // Only pink has different bay depth, and only roads add wet tyre tracks.
  replace("home?'home'+key:ground?key:", "home?(key==='pink'?'homePink':'home'):ground?(key==='road'?'road':'paved'):")
 }
 if(file==='surfaces.js'){
  replace("bind(m,'world-'+id,s=>{",`const family=id[0]==='r'&&!['rolderTile','rslateTile'].includes(id)?'roofClay':
    /^w(stucco[0-9]+|workshop|hall)$/.test(id)?'plainWall':
    /^w(ivory|cream|apricot|white|pink|blue|civic|peach|mint|cement|dust)$/.test(id)?'tintedWall':id
  bind(m,'world-'+family,s=>{`)
 }
 if(file==='cascade.js'){
  // Skip construction and repeated traversal of caster lists on cached frames.
  replace('const far=list.filter',`if(!renderer.shadowMap.autoUpdate&&!renderer.shadowMap.needsUpdate)return
  const far=list.filter`)
  replace('const moved=[true,d(1)>halves[1]*.22||fitted[1].x>1e8||air]',`const changed=i=>Math.abs(lights[i].shadow.camera.right-halves[i])>halves[i]*.19
  const moved=[d(0)>halves[0]*.21||changed(0),d(1)>halves[1]*.18||changed(1)]
  if(!moved[0]&&!moved[1]&&dir.distanceToSquared(lastDir)<=1e-7)return`)
  // An update of the distant shadow alone shouldn't redraw the near cascade.
  replace('sun.shadow.mapSize.setScalar(mapSize[0])','sun.shadow.autoUpdate=false;sun.shadow.mapSize.setScalar(mapSize[0])')
  replace('if(i)scheduleFar','if(!i)l.shadow.needsUpdate=true;else scheduleFar')
 }
 if(file==='homes-dress.js'){
  replace('const pm=new T.Matrix4(),im=new T.Matrix4()', 'const pm=new T.Matrix4(),im=new T.Matrix4()\n'+require('fs').readFileSync('house-cull.js','utf8')+'\n'+require('fs').readFileSync('house-parts.js','utf8'))
  replace('e.mesh.count=0;e.mesh.visible=false','e.mesh.count=0;e.mesh.visible=false;e.full=null;e.rows=null')
  section('        grow(e,cnt);const mesh=e.mesh','  function unload(c)',`        writePool(e,l,cnt,(+lod===0||tier===1)&&[...big].some(b=>name.startsWith(b)))
      }
    }
  }`)
  replace('function rebuild(px,pz){','let priorTier=-1;function rebuild(px,pz,tier){priorTier=tier;')
  replace('const near=dist<NEAR*NEAR',`if(tier&&dist>104**2&&/^(fence_|gate_|house_(dish|downpipe|gutter))/.test(name))continue
        const near=tier===0&&dist<NEAR*NEAR`)
  replace('if(dirty||(x-lastX)**2+(z-lastZ)**2>14*14)rebuild(x,z)',`const tier=alt>22?1:0
    if(dirty||tier!==priorTier||(x-lastX)**2+(z-lastZ)**2>(tier?24:14)**2)rebuild(x,z,tier)`)

 }
 if(file==='forest.js'){
  // Avoid resending identical instance matrices while only the angle
  // changes. Wind is updated in the vertex shader, independently of uploads.
  replace('let n = 0\n      for (const p of b.parts) {', 'let n = 0, same = !regroup\n      for (const p of b.parts) {\n        const was=p.visible')
  replace('changed = false\n    frustum.', 'const regroup=changed; changed = false\n    frustum.')
  replace('if (p.visible) n += p.count','if(was!==p.visible)same=false; if (p.visible) n += p.count')
  replace('let m = b.mesh', 'let m = b.mesh; if(same&&m&&m.visible&&n===m.count)continue')
  // Thin only verified pairs of leaf-card triangles at distance.
  // Keep alpha-cut silhouettes on all profiles, with full crowns nearby.
  replace('leaves.map(p=>({...p}))', 'leaves.map(p=>({...p,geometry:city.reduced?thinCrown(p.geometry):p.geometry}))')
  replace('const models = new Map()', `const models = new Map()
  function thinCrown(g){
   const index=g.index
   if(!index||index.count<180||index.count%6)return g
   const dst=[]
   for(let i=0;i<index.count;i+=6){
    const a=index.array.subarray(i,i+6)
    if(new Set(a).size!==4)return g
    if((i/6)%3!==1)dst.push(...a)
   }
   const lod=new T.BufferGeometry()
   for(const [key,attribute] of Object.entries(g.attributes))lod.setAttribute(key,attribute)
   lod.setIndex(dst)
   return lod
  }`)
  replace('air ? 211','air ? 176')
  replace('d < 57 ? 0 : d < (city.reduced ? 96 : 145)','d < 53 ? 0 : d < (city.reduced ? 108 : 145)')
 }
 if(file==='station.js')replace('alt**2<1210**2','alt**2<575**2')
 if(file==='parked-lod.js'){
  replace("proxy(cars[i],lotCount,", "proxy(cars.mid[i],lotCount,")
  replace("scene.userData.webBudget?52*52","scene.userData.webBudget?38*38")
 }
 if(file==='render-scale.js'){
  replace('let i=reduced?5:3','let i=3')
  replace('quiet=0,skip=.9','quiet=0,skip=.35')
  replace('if(total>=1.2)','if(total>=(i>2&&total/frames>.021 ? .48 : 1.2))')
 }
 if(file==='lens.js'){
  // Request shaders for the first turn as soon as the visible set is
  // linked. Compile a few new materials per idle slice, without waiting
  // for the background programs to finish before presenting the orbit.
  replace('await compiling',`await compiling
  if(renderer.getContext().flightLinks?.active||!window.requestIdleCallback||renderer.userDataFlightWarm)return
  renderer.userDataFlightWarm=true
  const seen=new Set(),queue=[]
  const id=o=>o.material.id*4+(o.isInstancedMesh?1:0)+(o.instanceColor?2:0)
  for(const o of meshes)if(!Array.isArray(o.material))seen.add(id(o))
  city.traverseVisible(o=>{
   if(!o.isMesh||o.isSkinnedMesh||!o.material?.isMaterial||seen.has(id(o)))return
   seen.add(id(o))
   queue.push(o)
  })
  const prepareMore=deadline=>{
   if(!queue.length||renderer.getContext().isContextLost())return
   if(deadline.timeRemaining()>3){
    const prev=renderer.getRenderTarget()
    try{
     if(enabled)renderer.setRenderTarget(rt)
     const next=queue.splice(0,6)
     renderer.compile({traverse:fn=>next.forEach(fn),traverseVisible:()=>{}},cam,city)
    }finally{renderer.setRenderTarget(prev)}
   }
   if(queue.length)requestIdleCallback(prepareMore)
  }
  if(queue.length)requestIdleCallback(prepareMore)`)
  replace('if(actor)actor.draw','if(actor&&view.near<.45)actor.draw')
  // Leave target resizing to the hysteretic frame controller. Adjust
  // volumetric steps without reallocating the HDR stack on each scroll.
  replace('u.nave.value=nave','if(city.userData.fastFly)u.fogSteps.value=Math.min(u.fogSteps.value,8);u.nave.value=nave')
 }
}
tune.app=(patch,read)=>{
 patch('if(prepare)return warmView()', 'scene.userData.cullHouses?.(cam);if(prepare)return warmView()')
 patch('const b64=x=>Uint8Array.fromBase64?', 'const b64=x=>x instanceof Uint8Array?x:Uint8Array.fromBase64?')
 patch('let binary=await decompress(bundle.geo)',read('unpack.js')+'\nlet binary=unpackTerrain(await decompress(bundle.geo))')
 patch('const stream=new Blob([bytes])',`if(file.binary){
   if(!key.startsWith('models'))return new Uint8Array(bytes)
   const n=new DataView(bytes).getUint32(0,true)
   const rows=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,4,n)))
   const result=Object.create(null)
   let offset=4+n
   for(const [name,length] of rows){
    result[name]=new Uint8Array(bytes,offset,length)
    offset+=length
   }
   if(offset!==bytes.byteLength)throw Error('Invalid kit table')
   return result
  }
  const stream=new Blob([bytes])`)
 patch('setTimeout(resolve,16)','setTimeout(resolve,0)')
 patch('renderer.shadowMap.needsUpdate=true;scene.userData.fogBase','scene.userData.fogBase')
 patch('cascade.fit(-411.37,6.524,-452.67,true,119)','cascade.fit(-403,6.524,-444,true,149)')
 patch('const offsets=ds<(reduced?215:270)**2?[0,Math.PI/2]:[Math.atan2(dx,dz)-a*91]', 'const offsets=ds<(reduced?215:270)**2?crossed:(single[0]=Math.atan2(dx,dz)-a*91,single)')
 patch('let N=0\n const rangeTrees=', 'let N=0;const tint=new T.Color(),crossed=[0,Math.PI/2],single=[0]\n const rangeTrees=')
 patch('grove.setColorAt(N-1,new T.Color()', 'grove.setColorAt(N-1,tint')
 patch('yards.tick(x,z,alt,',`scene.userData.fastFly=inTour()&&air&&(!!shortcut||Math.abs(velocity)>.16)
  yards.tick(x,z,alt,`)

}
module.exports=tune
