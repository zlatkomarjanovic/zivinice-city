import {bayHeight} from './civic-bays.js'
import {locate} from './alije-data.js'
import {kerbOf} from './road-surface.js'
import {TINT} from './lamp-town.js'
import {lampKind} from './lamp-sources.js'
// Local X points across the road. All lengths are metres, with Y up and Z south.
// Keep each fixture in one mesh per finish, instance the repeated poles, and
// never attach a dynamic light to every LED in a daytime scene.
// Row of the modern lamps along II. ulica from Alije Izetbegovića to Bingo. Returns the
// places [x,z,yaw] and the plain mapped masts of the same street, which they replace.
export function lampRow(D,kerb,step=30){
 const way=D.roads.filter(r=>r[0]==='road'&&/^II\.? ulica/.test(r[3]||'')).sort((a,b)=>b[2].length-a[2].length)[0]
 const row=[],replaced=[]
 if(!way)return {row,replaced}
 const [,w,path]=way,leg=[];let total=0
 for(let i=1;i<path.length;i++){const [x,z]=path[i-1],[u,v]=path[i],l=Math.hypot(u-x,v-z);if(l>.01){leg.push({x,z,dx:(u-x)/l,dz:(v-z)/l,l,s:total});total+=l}}
 const off=(x,z)=>Math.min(...leg.map(g=>{const t=Math.max(0,Math.min(g.l,(x-g.x)*g.dx+(z-g.z)*g.dz));return Math.hypot(g.x+t*g.dx-x,g.z+t*g.dz-z)}))
 for(const [x,z] of D.props)if(off(x,z)<8)replaced.push([x,z])
 const sign=leg[0].x>leg.at(-1).x?1:-1
 for(let s=13;s<total-6;s+=step)for(const shift of [0,2,-2,4,-4,6,-6,8,-8]){
  const at=s+shift,g=leg.find(g=>at<=g.s+g.l)||leg.at(-1),t=at-g.s
  // Right hand side on the way to Bingo, a little behind the kerb.
  const cx=g.x+t*g.dx,cz=g.z+t*g.dz,nx=-g.dz*sign,nz=g.dx*sign
  let x=cx+nx*(w/2+.75),z=cz+nz*(w/2+.75)
  if((kerb.postGap?.(x,z)??9)<.4)continue
  if(kerb.gap(x,z)<.4||kerb.gap(x,z)<9&&kerb.gap(x,z)>1.4){const q=kerb.verge(x,z,2,.45);if(!q)continue;[x,z]=q}
  if((kerb.postGap?.(x,z)??9)<.4)continue
  // Not in the mouth of a side street, not against a trunk.
  if(Math.hypot(x-cx,z-cz)>w/2+2.2||Math.hypot(x-cx,z-cz)<w/2+.3||(D.trees||[]).some(q=>(q[0]-x)**2+(q[1]-z)**2<1.6))continue
  row.push([x,z,Math.atan2(cz-z===0?0:-(cz-z),cx-x)]);break
 }
 return {row,replaced}
}
export function lighting({T,scene,D,ground}){
 const {sin,cos,PI,hypot,atan2,min,max}=Math
 const steel=0x292f36,graphite=0x191e25,black=0x111519,aluminium=0x879195,
       brass=0xc49b54,white=0xf3f3de,blue=0x3978c2,cyan=0x76cded
 const metal=new T.MeshStandardMaterial({vertexColors:true,roughness:.42,metalness:.43,envMapIntensity:.9})
 const matte=new T.MeshStandardMaterial({vertexColors:true,roughness:.71,metalness:.14})
 const lit=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false})
 const base=new T.BoxGeometry(1,1,1)
 const color=new T.Color(),mat=new T.Matrix4(),pt=new T.Vector3(),normal=new T.Vector3()
 const up=new T.Vector3(0,1,0),q=new T.Quaternion(),scale=new T.Vector3(),offset=new T.Vector3()
 const scratch=new T.Matrix3()
 // Reuse one copy of each primitive for vertices and face normals.
 function builder(){
  const p=[],n=[],c=[],idx=[]
  function add(g,rgb,x,y,z,w,h,d,angle=0,axis){
   if(typeof axis==='number')q.setFromAxisAngle(up,axis)
   else if(axis)q.setFromUnitVectors(up,axis)
   else q.setFromAxisAngle(new T.Vector3(0,0,1),angle)
   mat.compose(offset.set(x,y,z),q,scale.set(w,h,d))
   scratch.getNormalMatrix(mat)
   const first=p.length/3
   color.setHex(rgb)
   for(let i=0;i<g.attributes.position.count;i++){
    pt.fromBufferAttribute(g.attributes.position,i).applyMatrix4(mat)
    normal.fromBufferAttribute(g.attributes.normal,i).applyNormalMatrix(scratch)
    p.push(pt.x,pt.y,pt.z);n.push(normal.x,normal.y,normal.z);c.push(color.r,color.g,color.b)
   }
   for(let i=0;i<g.index.count;i++)idx.push(first+g.index.getX(i))
  }
  function box(...args){add(base,...args)}
  function drum(rgb,x,y,z,bottom,top,h,count=12){
   const g=new T.CylinderGeometry(top,bottom,h,count)
   add(g,rgb,x,y,z,1,1,1);g.dispose()
  }
  function bar(rgb,a,b,w,d,z=0){
   const dx=b[0]-a[0],dy=b[1]-a[1],len=hypot(dx,dy)
   if(len>.00001)box(rgb,(a[0]+b[0])*.5,(a[1]+b[1])*.5,z,len+.002,w,d,atan2(dy,dx))
  }
  function run(rgb,xy,w,d,z=0){
   for(let i=1;i<xy.length;i++)bar(rgb,xy[i-1],xy[i],w,d,z)
  }
  function finish(){
   const g=new T.BufferGeometry()
   for(const [name,data] of [['position',p],['normal',n],['color',c]])g.setAttribute(name,new T.Float32BufferAttribute(data,3))
   g.setIndex(idx);g.computeBoundingSphere()
   return g
  }
  return {add,box,drum,bar,run,finish}
 }
 const curve=(pts,count=12)=>new T.CubicBezierCurve(...pts.map(a=>new T.Vector2(...a))).getPoints(count).map(v=>[v.x,v.y])
 function cover(b,w,d,h){
  b.box(black,0,.58,-d/2-.001,w*.72,.59,.008)
  b.box(steel,0,.58,-d/2-.006,w*.68,.572,.009)
  for(const y of [.324,.836])for(const x of [-.26,.26])b.box(aluminium,w*x,y,-d/2-.014,.012,.012,.008)
  b.box(brass,0,h-.046,0,w+.012,.085,d+.013)
  b.box(black,0,h+.01,0,w+.019,.039,d+.019)
  for(const sx of [-1,1])for(const sz of [-1,1])
   b.drum(aluminium,(w/2+.039)*sx,.082,(d/2+.038)*sz,.021,.021,.039,6)
 }
 function cityPole(near){
  const b=builder(),e=builder()
  // Trace the left elevation of the 1024 x 1536 design at 175px per metre.
  const xy=([x,y])=>[(x-320)/175,(1490-y)/175]
  const rail=(a,c,d,f)=>{
   const line=curve([a,c,d,f].map(xy),near?26:8)
   b.run(graphite,line,.126,.189)
   for(const z of [-.099,.099])e.run(0xeaeaff,line,.033,.012,z)
  }
  b.box(graphite,0,1.08,0,.54,2.16,.36)
  b.box(brass,0,.08,0,.68,.16,.47)
  b.box(0xe3bd72,0,.176,0,.59,.044,.397)
  b.box(brass,0,2.131,0,.564,.071,.38)
  if(near)cover(b,.54,.36,2.155)
  b.box(graphite,0,1.02,0,.525,1.87,.392)
  rail([305,1112],[305,947],[233,850],[291,659])
  rail([291,659],[337,494],[331,341],[76,257])
  rail([337,1112],[327,955],[399,884],[343,559])
  rail([343,559],[287,303],[423,90],[542,35])
  rail([76,257],[216,299],[313,233],[431,115])
  for(const [x,y,a,len] of [[-1.38,7.01,-.24,.27],[1.245,8.275,.55,.402]]){
   const lens=new T.SphereGeometry(1,near?16:8,near?9:5)
   b.add(lens,steel,x,y,0,len*.59,.067,.126,a)
   e.add(lens,0xffedcd,x+.052*sin(a),y-.052*cos(a),0,len*.49,.042,.101,a)
   lens.dispose()
  }
  const ring=new T.TorusGeometry(.193,.017,6,near?32:12)
  for(const z of [-.113,.113])b.add(ring,steel,-.251,6.806,z,1,1,1)
  ring.dispose()
  const glass=e.finish(),rgb=glass.attributes.color
  // Keep warm diffusers above the HDR bloom knee, separate from the strips.
  for(let i=0;i<rgb.count;i++)if(rgb.getZ(i)<.8){
   rgb.setXYZ(i,6.4,4.95,3.38)
  }
  return [b.finish(),glass]
 }
 function inlays(){
  // Geometry inside the rails only. Reverse the back UV for legible lettering.
  const pos=[],uv=[],idx=[]
  function strip(rows,depth){
   for(const sign of [-1,1]){
    const start=pos.length/3
    rows.forEach(([y,l,r],i)=>{
     for(const x of [l,r]){
      pos.push((x-320)/175,(1490-y)/175,sign*depth)
      uv.push((sign>0?x:l+r-x)/1024,1-y/1536)
     }
     const k=start+i*2
     if(i)idx.push(...(sign>0?[k-2,k,k+1,k-2,k+1,k-1]:[k-2,k+1,k,k-2,k-1,k+1]))
    })
   }
  }
  strip([[1126,275,366],[1450,275,366]],.199)
  strip([[550,320,337],[608,306,346],[690,283,357],[763,274,360],[832,280,354],[910,296,341],[989,307,335]],.065)
  strip([[170,370,376],[217,298,353],[245,246,342],[264,161,335],[282,167,330],[308,215,323],[344,254,319],[388,286,318],[426,306,320]],.071)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx)
  return g
 }
 function roadPole(near){
  const b=builder()
  const enamel=0x7d8587 // the same galvanised lamp as prop_light_cobra
  b.drum(enamel,0,3.28,0,.088,.045,7.08,near?12:6)
  b.bar(enamel,[0,6.79],[1.295,7.39],.073,.077)
  b.bar(aluminium,[1.23,7.37],[2.09,7.69],.119,.31)
  b.bar(white,[1.37,7.353],[2.094,7.62],.037,.251)
  if(near){
   b.drum(enamel,0,.451,0,.142,.115,.91)
   b.drum(enamel,0,.952,0,.115,.082,.095)
   for(const y of [.08,.85,1,5.94,6.74])b.drum(steel,0,y,0,y<1?.144:.088,y<1?.144:.088,.043)
   b.drum(steel,0,.031,0,.23,.22,.079,8)
   b.box(steel,0,.48,.122,.14,.462,.013)
   for(const y of [.31,.66])b.box(aluminium,0,y,.132,.014,.017,.016)
   for(const sign of [-1,1])for(const other of [-1,1])b.drum(aluminium,.124*sign,.083,.124*other,.019,.019,.035,6)
   b.bar(graphite,[1.213,7.435],[2.089,7.767],.046,.323)
   for(let i=0;i<7;i++)b.box(aluminium,1.34+i*.08,7.523+i*.03,0,.032,.057,.267,.363)
   for(let i=0;i<4;i++)b.box(steel,1.4+i*.211,7.355+i*.078,0,.018,.048,.251,.355)
  }
  return b.finish()
 }
 function bin(){
  const b=builder()
  b.drum(graphite,0,.383,0,.203,.203,.685,20)
  b.drum(steel,0,.051,0,.253,.226,.09,20)
  b.drum(black,0,.717,0,.186,.186,.02,20)
  b.drum(steel,0,.855,0,.263,.218,.06,20)
  for(let j=0;j<22;j++){
   const a=j*2*PI/22
   b.add(base,[0x926142,0x9b6845,0x7b5335,0x895434][j%4],.221*sin(a),.38,.221*cos(a),.054,.53,.019,0,a)
  }
  for(const y of [.112,.651,.707])b.drum(steel,0,y,0,.239,.239,.043,22)
  for(const sign of [-1,1])b.box(steel,sign*.215,.753,0,.042,.201,.06)
  return b.finish()
 }
 function bollard(){
  const b=builder()
  for(const [y,r,t,h] of [[-.126,.103,.103,.154],[.027,.112,.105,.058],[.084,.081,.067,.071],[.153,.066,.05,.412],[.566,.064,.064,.029],[.589,.049,.049,.048],[.637,.066,.061,.041],[.678,.061,.026,.031]]){
   b.drum(y===.589?aluminium:steel,0,y+h/2,0,r,t,h)
  }
  return b.finish()
 }
 const route=[],main=[],poles=[],posts=[],bins=[]
 const rows=new Map(),key=(a,b)=>a*2048+b
 // Only segments within the current cell are considered to orient each head.
 for(const [k,w,path,name] of D.roads){
  if(k!=='road')continue
  for(let i=1;i<path.length;i++){
   const [x,z]=path[i-1],[u,v]=path[i],dx=u-x,dz=v-z,dd=dx*dx+dz*dz
   if(dd<.01)continue
   const seg={x,z,dx,dz,dd,w,name}
   if(name==='Oslobođenja')route.push(seg)
   for(let a=Math.floor((min(x,u)-12)/32);a<=Math.floor((max(x,u)+12)/32);a++)
    for(let b=Math.floor((min(z,v)-12)/32);b<=Math.floor((max(z,v)+12)/32);b++){
     const id=key(a,b)
     if(!rows.has(id))rows.set(id,[])
     rows.get(id).push(seg)
    }
  }
 }
 function nearest(x,z){
  let found,dist=Infinity
  for(const s of rows.get(key(Math.floor(x/32),Math.floor(z/32)))||[]){
   const t=min(1,max(0,((x-s.x)*s.dx+(z-s.z)*s.dz)/s.dd))
   const dx=s.x+t*s.dx-x,dz=s.z+t*s.dz-z
   const d=hypot(dx,dz)-s.w*.5
   if(d<dist){found=[d,atan2(-dz,dx),s.name];dist=d}
  }
  return found
 }
 function place(set,x,z,yaw,level=.222,street=''){
  const M=new T.Matrix4().makeRotationY(yaw)
  M.setPosition(x,ground(x,z)+level,z)
  set.push({x,z,M,street})
  if(set===main||set===poles)(D.poles??=[]).push({x,z,cls:'lamp',h:set===main?8.6:7.9,r:.14,name:'street lamp'})
 }
 const coords=[]
 const kerb=kerbOf(D.roads)
 function pole(x,z,style){
  // Keep the enamel mast out of the bus shelter at the council junction.
  if(Math.hypot(x+17.59,z+370.43)<.09){x=-19.805;z=-372.7}
  // This one stood in the drive of the Bingo forecourt, the grass is 8 m to the west.
  if((x+584.3)**2+(z+970.8)**2<4)[x,z]=[-591.6,-974.7]
  // A mast never stands on the asphalt, also where a corner was rounded later.
  if(kerb.gap(x,z)<.4){const q=kerb.verge(x,z,3);if(!q)return;[x,z]=q}
  if((kerb.postGap?.(x,z)??9)<.33)return
  const fit=nearest(x,z)
  if(!fit||fit[0]<.36||coords.some(([a,b])=>(x-a)**2+(z-b)**2<6.5**2))return
  const modern=(x>70&&x<165&&z>-340&&z< -262)||style===1||(x> -32&&x<71&&z> -384&&z< -229)||(style===undefined&&fit[2]==='Alije Izetbegovića'&&z>-382&&z<220&&locate(x,z).metres<630)
  const inCentre=modern||fit[2]==='Oslobođenja'
  place(modern?main:poles,x,z,fit[1],inCentre ? .172 : .04,fit[2])
  coords.push([x,z])
 }
 // Fill the gap left by polygon clearances along both sides of the junction.
 for(const [x,z] of [[-.64,-316.43],[9.44,-284.77],[17.31,-261.29],[31.2,-236.5],[102.2,-271.77],[62.05,-257.13],[39.53,-249.59]])pole(x,z,1)
 // Keep opposite heads out of the gallery and away from the entrance stair.
 for(const [x,z] of [[135.4,-284.64],[1.5,-237.82],[-79.85,-209.12],[-183.28,-236.42]])pole(x,z,0)
 // The fork with the blue grille goes on past BKC up to Bingo (owner, 24 December 2026).
 // Side and spacing from Walk01, 14:28 to 22:05: one row on the right when walking to
 // Bingo, about 30 m apart. The film of 2024 still shows plain masts in that row.
 const druga=lampRow(D,kerb)
 for(const [x,z] of druga.replaced)coords.push([x,z])
 for(const [x,z,yaw] of druga.row){place(main,x,z,yaw,.172);coords.push([x,z])}
 for(const [x,z] of D.props)pole(x,z)
 for(const s of route){
  if(s.x<15||s.x>160.53)continue
  const len=Math.sqrt(s.dd),side=s.dx<0?-1:1
  for(let q=3;q<len-1;q+=4.05){
   const x=s.x+q*s.dx/len-side*4.01*s.dz/len,z=s.z+q*s.dz/len+side*4.01*s.dx/len
   if(!bayHeight(x,z,.45)&&nearest(x,z)?.[0]>.35&&kerb.gap(x,z)>.35&&coords.every(([a,b])=>(x-a)**2+(z-b)**2>2.2))place(posts,x,z,0)
  }
 }
 for(const [x,z] of [[138,-286.42],[111.95,-276.63],[80.82,-265.25],[54.53,-255.39],[30.31,-247.39],[-20.21,-229.92],[-62.71,-215.7],[-103.52,-202.65],[-142.37,-213.99],[-173.18,-222.15]]){
  if(nearest(x,z)?.[0]>.5&&coords.every(([a,b])=>(x-a)**2+(z-b)**2>1))place(bins,x,z,0)
 }
 const batches=[]
 function batch(g,material,list,lo,hi,label,tinted=false){
  if(!list.length)return
  const mesh=new T.InstancedMesh(g,material,list.length)
  mesh.name=label;mesh.frustumCulled=false
  mesh.castShadow=lo===0&&material!==lit&&!tinted
  if(tinted)mesh.setColorAt(0,new T.Color())
  mesh.receiveShadow=true
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.count=0;scene.add(mesh)
  if(tinted)mesh.userData.live=true
  batches.push({mesh,list,lo:lo*lo,hi:hi*hi,tinted})
 }
 if(typeof __POLE_ART__==='string'&&__POLE_ART__){
  const map=new T.TextureLoader().load(__POLE_ART__)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  batch(inlays(),new T.MeshBasicMaterial({map,toneMapped:false}),main,0,105,'Zivinice | Enamel')
 }
 for(const near of [true,false]){
  const [body,lights]=cityPole(near),lo=near?0:87,hi=near?87:406
  batch(body,metal,main,lo,hi,'Živinice 2024 | LED')
  batch(lights,lit,main,lo,hi,'Živinice 2024 | Diffusers')
  batch(roadPole(near),metal,poles,lo,hi,'Živinice | Road lamps')
 }
 // What shines in a road lamp is small and very bright, the head around it stays dark. Diode
 // heads hold rows of lenses in a dark plate, the older sodium heads a drop of ribbed glass.
 // Each lamp has the colour of its street (lamp-sources.js). Drawn live, never cooked.
 const optic=new T.MeshBasicMaterial({name:'Lamp glass',vertexColors:true})
 const shine=(v,g)=>{const c=g.attributes.color;for(let i=0;i<c.count;i++){const k=c.getX(i)>.5?v:v*.035;c.setXYZ(i,k,k,k)}return g}
 const along=a=>[a,7.327+(a-1.37)*.369],tilt=atan2(.369,1)
 function diodes(near){
  const b=builder(),[x0,y0]=along(1.735)
  if(!near){b.box(0xffffff,x0,y0-.004,0,.60,.012,.19,tilt);return shine(8.5,b.finish())}
  b.box(0x000000,x0,y0+.004,0,.70,.012,.236,tilt)
  for(let i=0;i<10;i++)for(let k=0;k<4;k++){const [x,y]=along(1.735+(i-4.5)*.063);b.box(0xffffff,x,y-.009,(k-1.5)*.052,.030,.012,.027,tilt)}
  return shine(30,b.finish())
 }
 function drop(near){
  const b=builder(),ball=new T.SphereGeometry(1,near?16:8,near?8:4),[x,y]=along(1.76)
  b.add(ball,0xffffff,x,y+.012,0,.285,.092,.118,tilt);ball.dispose()
  const g=b.finish();shine(9,g)
  // The burner is a short bright rod behind the ribs.
  if(near){const p=g.attributes.position,c=g.attributes.color;for(let i=0;i<p.count;i++){const d=hypot((p.getX(i)-x)/.17,p.getZ(i)/.055),k=4.5+17*Math.exp(-d*d);c.setXYZ(i,k,k,k)}}
  return g
 }
 for(const l of poles)l.kind=lampKind(l.street,l.x,l.z)
 for(const l of poles)l.tint=new T.Color(...TINT[l.kind])
 const older=poles.filter(l=>l.kind==='sodium'),newer=poles.filter(l=>l.kind!=='sodium')
 for(const near of [true,false]){
  batch(diodes(near),optic,newer,near?0:38,near?38:240,'Street optic',true)
  batch(drop(near),optic,older,near?0:38,near?38:240,'Street optic',true)
 }
 batch(bin(),matte,bins,0,135,'Živinice | Bins')
 batch(bollard(),metal,posts,0,122,'Živinice | Bollards')
 base.dispose()
 let prevX=Infinity,prevZ=Infinity
 function update(x,z){
  if((prevX-x)**2+(prevZ-z)**2<6.25)return
  prevX=x;prevZ=z
  for(const {mesh,list,lo,hi,tinted} of batches){
   let n=0
   for(const item of list){
    const dist=(item.x-x)**2+(item.z-z)**2
    if(dist>=lo&&dist<hi){if(tinted)mesh.setColorAt(n,item.tint);mesh.setMatrixAt(n++,item.M)}
   }
   mesh.visible=n>0;mesh.count=n
   if(n){
    mesh.instanceMatrix.clearUpdateRanges()
    mesh.instanceMatrix.addUpdateRange(0,n*16)
    mesh.instanceMatrix.needsUpdate=true
    if(tinted){mesh.instanceColor.clearUpdateRanges();mesh.instanceColor.addUpdateRange(0,n*3);mesh.instanceColor.needsUpdate=true}
   }
  }
 }
 for(const item of main)item.modern=true
 update.poles=[...main,...poles]
 update.setDusk=n=>{lit.color.setScalar(.29+1.38*n);optic.color.setScalar(.035+.965*n)}
 update.invalidate=()=>{prevX=Infinity}
 return update
}
