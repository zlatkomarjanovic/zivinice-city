// Timeline only. Dates on individual building components are illustrative.
// Members retain their final dimensions, even when scrubbing backwards.
import {siteCrews} from './history-crews.js'
import {assemble,oldSquare} from './history-buildings.js'
import {setCourtyardPhase} from './history-sebilj.js'
const {sin,cos}=Math
const liveRoots={
 gradska:['Gradska uprava'],
 dzamija:['Islamski centar · '],
 crkva:['Crkva sv. Ivana Krstitelja'],
 konjuh:['Konjuh · ','Živinička kugla'],
 kugla:['Živinička kugla'],
 kapelica:['Kapelica sv. Ante Padovanskoga'],
 prva:['Prva osnovna škola'],
 druga:['Druga osnovna škola'],
 gimnazija:['Mješovita srednja škola','Gimnazija Živinice'],
 mjesovita:['Mješovita srednja škola','Gimnazija Živinice'],
 bulevar:['Trg · plava fontana','Sebilj · klupe','Bulevar · postolje i žardinjera']
}

// The four clipping rectangles also cover separate wings. Each angle is a
// Three rotation around Y. Match the surface shader's inverse transform.
function mask(u,bounds){
 if(!u?.zsPeriod)return
 const zero=[0,0,0,0,0]
 for(let i=0;i<4;i++){
  const [x,z,w,d,a]=bounds[i]||zero
  const slot=i?u.zsMore?.value[i-1]:u.zsPeriod.value
  slot?.set(x,z,w,d)
  if(i===0)u.zsDatum.value=a
  else u.zsYaw?.value.setComponent(i-1,a)
 }
}


// The colour code also selects a finish. Surface detail is in metres, so
// seams run across masonry bays and do not stretch on long roof panels.
function finish(tint){
 switch(tint){
  case 0x4c6976:case 0x385264:case 0x4f7998:case 0x2c4349:case 0x384c57:case 0x38585f:return 1 // glazing
  case 0x508075:case 0x547b70:case 0x427361:case 0x395750:case 0x5f9678:case 0x416e58:return 2 // patina
  case 0x934938:case 0x835548:return 3 // fired clay
  case 0xa45740:case 0xc78365:return 4 // brick
  case 0xbeb7aa:case 0xd2cec0:case 0xc9bcaa:return 5 // concrete
  case 0x87563b:case 0xa4774f:case 0xb78b57:return 6 // timber
  case 0x565f62:case 0x46494b:case 0x80645b:case 0x856259:case 0x73554d:case 0x745651:case 0x878782:case 0x7f898a:case 0x7b8984:case 0x576762:return 7
  case 0x94836a:case 0xb19f80:case 0x88745b:return 8 // excavated fill
  case 0xddd5c5:case 0xd0caba:case 0xa87161:return 9 // flags
  default:return 0
 }
}
function siteSkin(T){
 // One small tile shared by both panel and instanced draws, never downloaded.
 const pixels=new Uint8Array(128*128)
 let seed=931
 for(let i=0;i<pixels.length;i++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  pixels[i]=seed>>>24
 }
 const grain=new T.DataTexture(pixels,128,128,T.RedFormat)
 grain.wrapS=grain.wrapT=T.RepeatWrapping
 grain.minFilter=T.LinearMipmapLinearFilter;grain.magFilter=T.LinearFilter
 grain.generateMipmaps=grain.needsUpdate=true
 const skin=shader=>{
  shader.uniforms.buildGrain={value:grain}
  shader.vertexShader='attribute float finishId; varying vec4 buildPoint;\n'+shader.vertexShader.replace('#include <project_vertex>',`
   #include <project_vertex>
   vec4 built=vec4(transformed,1.);
   #ifdef USE_INSTANCING
    built=instanceMatrix*built;
   #endif
   buildPoint=vec4((modelMatrix*built).xyz,finishId);
  `)
  shader.fragmentShader=`
  varying vec4 buildPoint;
  uniform sampler2D buildGrain;
  float plaster(vec2 p){return texture2D(buildGrain,p).r-.5;}
  float joints(vec2 p,vec2 grout){
   vec2 px=max(fwidth(p),vec2(.001));
   vec2 a=1.-smoothstep(grout,grout+px*.8,abs(fract(p+.5)-.5));
   a*=1.-smoothstep(vec2(.28),vec2(.8),px);
   return max(a.x,a.y);
  }
  `+shader.fragmentShader.replace('#include <metalnessmap_fragment>',`
   #include <metalnessmap_fragment>
   vec3 bp=buildPoint.xyz;
   vec3 upFace=abs(normalize(cross(dFdx(bp),dFdy(bp))));
   vec2 tileUV=upFace.y>.64?bp.xz:vec2(upFace.x>upFace.z?bp.z:bp.x,bp.y);
   float spread=plaster(tileUV*.0073),dust=plaster(tileUV*.039),grain=plaster(tileUV*.277);
   float streak=plaster(tileUV*vec2(.082,.004));
   float shade=1.+spread*.075+dust*.081+grain*.099+streak*.046;
   int kind=int(buildPoint.w+.5);
   if(kind==1){
    roughnessFactor=.16+.04*spread;metalnessFactor=.56;
    shade=.80+.09*dust+.14*streak;
   }else if(kind==2){
    roughnessFactor=.52+.18*dust;metalnessFactor=.31;
    diffuseColor.rgb*=vec3(.94+spread*.21,1.+dust*.14,1.+spread*.14);
    shade+=streak*.31;
   }else if(kind==3){
    vec2 t=tileUV*vec2(4.5,3.7);
    shade+=.13*cos(t.x*6.283)*clamp(1.-fwidth(t.x),0.,1.)-.28*joints(t,vec2(.017,.024));
   }else if(kind==4){
    vec2 t=tileUV*vec2(3.35,8.);
    t.x+=.5*mod(floor(t.y),2.);
    shade+=dust*.17;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.41,.32,.23),.69*joints(t,vec2(.016,.041)));
   }else if(kind==5){
    shade+=spread*.15+dust*.13+streak*.085-.18*joints(tileUV/vec2(2.4,1.2),vec2(.002));
   }else if(kind==6){
    shade+=plaster(tileUV*vec2(.01,.48))*.48;
   }else if(kind==7){
    roughnessFactor=.42+.28*dust;metalnessFactor=.48;
    shade+=streak*.16;
   }else if(kind==8){
    shade+=spread*.27+dust*.42+grain*.49;
   }else if(kind==9){
    shade-=.23*joints(tileUV*1.84,vec2(.009));
   }
   diffuseColor.rgb*=max(.31,shade);
  `)
 }
 const material=new T.MeshStandardMaterial({roughness:.82,metalness:.045})
 material.onBeforeCompile=skin
 material.addEventListener('dispose',()=>grain.dispose())
 return material
}

export function historicalBuild(context){
 const work=buildStages(context)
 let step
 do step=work.next();while(!step.done)
 return step.value
}

export function* buildStages({T,scene,site,ground,uniforms}){
 const root=new T.Group(),batches=new Map(),bounds=[],parts=[]
 root.name='Historijska rekonstrukcija · '+site.title
 const dummy=new T.Object3D(),world=new T.Matrix4(),up=new T.Vector3(0,1,0),vector=new T.Vector3()
 const ink=new T.Color()
 // Solid modules use instances. Irregular roof panels use a shared mesh
 // with a prefix draw range. Scrubbing never uploads new matrices.
 let expiry=Infinity
 function temporary(until,run){
  const saved=expiry
  expiry=until;run();expiry=saved
 }
 function record(shape,day,tint){
  dummy.updateMatrix()
  const key=shape+' '+expiry
  if(!batches.has(key))batches.set(key,{rows:[],shape,expiry})
  batches.get(key).rows.push({day,tint,matrix:new T.Matrix4().multiplyMatrices(world,dummy.matrix)})
 }
 const panels=[],frames=[]
 function frame(x,z,yaw,datum=ground(x,z)){
  world.makeRotationY(yaw).setPosition(x,datum,z)
  const point=(a,b)=>[x+a*cos(yaw)+b*sin(yaw),z-a*sin(yaw)+b*cos(yaw)]
  function cut(u,v,halfWidth,halfDepth){
   bounds.push([...point(u,v),halfWidth,halfDepth,yaw])
  }
  function put(day,tint,u,h,v,w,H,d,a=0,shape='box',pitch=0,roll=0){
   dummy.position.set(u,h,v);dummy.scale.set(w,H,d)
   dummy.rotation.set(pitch,a,roll,'YXZ')
   record(shape,day,tint)
  }
  function beam(day,tint,[u,h,v],[X,Y,Z],width,depth=width){
   vector.set(X-u,Y-h,Z-v)
   dummy.position.set((u+X)/2,(h+Y)/2,(v+Z)/2)
   dummy.scale.set(width,vector.length(),depth)
   dummy.quaternion.setFromUnitVectors(up,vector.normalize())
   record('box',day,tint)
  }
  function panel(day,tint,...corners){
   const p=corners.map(c=>vector.fromArray(c).applyMatrix4(world).toArray())
   for(let j=2;j<p.length;j++)panels.push({day,tint,p:[...p[0],...p[j-1],...p[j]]})
  }
  const height=(u,v)=>ground(...point(u,v))-datum
  frames.push({datum,point,height})
  return {put,beam,panel,cut,point,temporary,height}
 }
 const span=yield* assemble(site,frame)
 // A live model can arrive after an early view opens. Re-index the direct
 // children on attachment only. Respect distance culling on restoration.
 const hidden=new Map()
 const boulevard=site.id==='bulevar'
 const fountainCuts=boulevard?oldSquare.map(([s,v,w,d])=>[...frames[0].point(s,v),w,d,-Math.atan2(6.78,2.61)]):null
 const west=['Bulevar · sjeverna strana dvorišta','Bulevar · Merak i trgovine','Bulevar · terase kafića']
 let previous=-1,squareOnly=false
 function hideLive(show){
  if(!show){
   for(const [g,visible] of hidden)g.visible=visible
   hidden.clear();previous=-1;return
  }
  if(previous!==scene.children.length){
   previous=scene.children.length
   for(const g of scene.children){
    if(g===root||!g.name)continue
    if(boulevard&&g.name==='Bulevar Nesiba Malkića'){
     for(const child of g.children)if(child.name.startsWith('Sebilj ')&&!hidden.has(child))hidden.set(child,child.visible)
    }
    if(!liveRoots[site.id]?.some(n=>g.name.startsWith(n))&&!(boulevard&&!squareOnly&&west.includes(g.name)))continue
    // The apron and rectory lie outside the nave and belfry masks.
    if(site.id==='crkva'){
     for(const child of g.children){
      if(child.name!=='Župno dvorište'&&child.name!=='Župni dvor'&&!hidden.has(child))hidden.set(child,child.visible)
     }
    }else if(!hidden.has(g))hidden.set(g,g.visible)
   }
  }
  for(const g of hidden.keys())g.visible=false
 }
 if(!span)return null
 const material=siteSkin(T)
 const add=(mesh,rows,triangles=false,until=Infinity)=>{
  mesh.name=site.id+' · '+mesh.geometry.type
  mesh.userData.periodStage=true
  mesh.receiveShadow=true;mesh.castShadow=true
  root.add(mesh)
  parts.push({mesh,days:rows.map(r=>r.day),triangles,until})
 }
 const byDay=(a,b)=>a.day-b.day
 for(const {shape,rows,expiry} of batches.values()){
  rows.sort(byDay)
  const geo=shape==='tube'?new T.CylinderGeometry(.5,.5,1,32):
    shape==='cone'?new T.CylinderGeometry(.012,.5,1,32):
    shape==='cap'?new T.SphereGeometry(.5,24,10,0,Math.PI*2,0,Math.PI/2):
    shape==='leaf'?new T.IcosahedronGeometry(.5,1):new T.BoxGeometry()
  geo.setAttribute('finishId',new T.InstancedBufferAttribute(new Float32Array(rows.map(r=>finish(r.tint))),1))
  const mesh=new T.InstancedMesh(geo,material,rows.length)
  for(let i=0;i<rows.length;i++){
   const {matrix,tint}=rows[i]
   mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,ink.setHex(tint))
   if(i%768===767)yield
  }
  mesh.computeBoundingSphere()
  add(mesh,rows,false,expiry)
  yield
 }
 if(panels.length){
  const p=new Float32Array(panels.length*9),colors=new Float32Array(p.length),finishes=new Float32Array(panels.length*3)
  panels.sort(byDay)
  for(let j=0;j<panels.length;j++){
   const {tint,p:row}=panels[j]
   p.set(row,9*j);finishes.fill(finish(tint),3*j,3*j+3)
   ink.setHex(tint)
   for(let i=0;i<3;i++)ink.toArray(colors,j*9+i*3)
   if(j%1024===1023)yield
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(p,3))
  geo.setAttribute('color',new T.BufferAttribute(colors,3))
  geo.setAttribute('finishId',new T.BufferAttribute(finishes,1))
  geo.computeVertexNormals()
  const mat=material.clone();mat.onBeforeCompile=material.onBeforeCompile;mat.vertexColors=true;mat.side=T.DoubleSide
  add(new T.Mesh(geo,mat),panels,true)
 }
 // Crew placement retains the survey frames. Release the temporary
 // matrices and panel corners before retaining a linked story.
 batches.clear();panels.length=0
 root.visible=false
 scene.add(root)
 let disposed=false,crews
 return {root,span,bounds,
  prepare(){
   if(!disposed&&!crews){
    crews=siteCrews(T,root,site.id,frames)
    crews.update(-1,0)
   }
  },
  get moving(){return !disposed&&root.visible&&!!crews?.moving},
  set(year,now){
   if(disposed)return
   const campus=site.id==='gimnazija'||site.id==='mjesovita'
   const show=Number.isFinite(year)&&year<(campus?2010.748:boulevard?2020:span[1])
   const square=show&&boulevard&&year>=span[1]
   if(root.visible!==show||square!==squareOnly){
    hideLive(false)
    squareOnly=square;root.visible=show
    mask(uniforms,square?fountainCuts:show?bounds:[])
   }
   hideLive(show)
   if(site.id==='dzamija')setCourtyardPhase(scene,show?(year-span[0])/(span[1]-span[0]):1)
   if(!show)return
   // The two buildings share a site, but the construction years differ.
   const start=1976+277/366,finish=1977+276/365
   const between=campus&&year>=finish&&year<2006
   const phase=!campus?(year-span[0])/(span[1]-span[0]):between?.20999:
    year<finish?.20999*(year-start)/(finish-start):.21+.79*(year-2006)/4.748
   if(!between&&!squareOnly&&phase>=0&&Number.isFinite(now)){
    crews??=siteCrews(T,root,site.id,frames)
    crews.update(phase,now)
   }else crews?.update(-1,0)
   for(const {mesh,days,triangles,until} of parts){
    let l=0,r=days.length
    while(l<r){
     const k=(l+r)>>1
     if(days[k]<=phase)l=k+1
     else r=k
    }
    mesh.visible=l>0&&phase<until&&(!squareOnly||until===24)
    if(triangles)mesh.geometry.setDrawRange(0,l*3)
    else mesh.count=l
   }
  },
  dispose(pending=false){
   if(disposed)return
   if(!pending){
    if(site.id==='dzamija')setCourtyardPhase(scene,1)
    hideLive(false);mask(uniforms,[])
   }
   disposed=true;scene.remove(root)
   crews?.dispose()
   for(const {mesh,triangles} of parts){
    mesh.geometry.dispose()
    if(triangles)mesh.material.dispose()
    else mesh.dispose()
   }
   material.dispose()
  }
 }
}
