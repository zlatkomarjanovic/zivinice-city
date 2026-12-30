import {finishHero} from './coachwork.js'
import {bodyKit} from './bodykit.js'
import {currentKit,rolling} from './car-kit.js'
// BMW M4 Competition Coupe (G82). Metres, front towards local -Z.
// Geometry is drawn here from profiles. No external mesh or texture payload.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

const {PI,sin,cos,abs,sqrt,max,min,pow}=Math
const front=-1.425,rear=1.432,lo=-2.245,hi=2.458
const mix=(a,b,t)=>a+(b-a)*t,sat=t=>min(1,max(0,t))
function profile(keys,z){
 for(let i=1;i<keys.length;i++){
  const [x,y]=keys[i-1],[u,v]=keys[i]
  if(z<=u)return mix(y,v,sat((z-x)/(u-x)))
 }
 return keys.at(-1)[1]
}
const ink=0x10161a,carbon=0x1a242a,chrome=0xadb8c2,red=0xc30c12,ice=0xd4f4ff,anthracite=0x494e54
const sides=[-1,1]
function grid(rows){
 const g=new T.BufferGeometry(),ix=[],n=rows[0].length
 g.setAttribute('position',new T.Float32BufferAttribute(rows.flat(2),3))
 for(let i=0;i<rows.length-1;i++)for(let j=0;j<n-1;j++){
  const k=i*n+j
  ix.push(k,k+1,k+n,k+n,k+1,k+n+1)
 }
 g.setIndex(ix);g.computeVertexNormals()
 return g
}
function batch(material){
 const parts=[]
 function add(c,g,at=[0,0,0],rot=[0,0,0]){
  if(g.index)g=g.toNonIndexed()
  g.deleteAttribute('uv')
  if(!g.attributes.normal)g.computeVertexNormals()
  g.applyQuaternion(new T.Quaternion().setFromEuler(new T.Euler(...rot))).translate(...at)
  const a=new Float32Array(g.attributes.position.count*3),col=new T.Color(c)
  for(let i=0;i<a.length;i+=3)col.toArray(a,i)
  g.setAttribute('color',new T.BufferAttribute(a,3));parts.push(g)
 }
 function box(c,x,y,z,w,h,d,r=0){add(c,new T.BoxGeometry(w,h,d),[x,y,z],[r,0,0])}
 function ell(c,x,y,z,w,h,d){add(c,new T.SphereGeometry(1,20,10).scale(w,h,d),[x,y,z])}
 function stroke(c,pts,r=.004,loop=false,smooth=false){
  const path=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)),loop,'catmullrom',smooth?.5:.095)
  add(c,new T.TubeGeometry(path,max(4,(pts.length-(loop?0:1))*(smooth?3:1)),r,6,loop))
 }
 function face(c,pts){
  const g=new T.BufferGeometry(),v=[]
  for(let i=2;i<pts.length;i++)v.push(...pts[0],...pts[i-1],...pts[i])
  g.setAttribute('position',new T.Float32BufferAttribute(v,3));add(c,g)
 }
 function finish(parent,name,shadow=false){
  const mesh=new T.Mesh(mergeGeometries(parts),material)
  mesh.name=name;mesh.castShadow=shadow;mesh.receiveShadow=true
  parent.add(mesh);parts.length=0;return mesh
 }
 return {add,box,ell,stroke,face,finish}
}

function m4Legacy(){
 const root=new T.Group(),body=new T.Group(),wheels=[]
 root.name='Player sedan';root.userData.model='BMW M4';root.userData.chassis='G82'
 body.name='M4 Competition';root.add(body)
 const m=(roughness,metalness,envMapIntensity=1,params={})=>new T.MeshStandardMaterial({
  vertexColors:true,side:T.DoubleSide,roughness,metalness,envMapIntensity,...params})
 const coat=batch(new T.MeshPhysicalMaterial({vertexColors:true,side:T.DoubleSide,color:0xffffff,
  metalness:.64,roughness:.232,clearcoat:1,clearcoatRoughness:.116,envMapIntensity:1.24}))
 const details=batch(m(.32,.52,1.1)),glass=batch(m(.105,.53,1.48)),alloy=batch(m(.219,.78,1.24))
 const tails=batch(m(.245,.1,.5,{emissive:0xff1307,emissiveIntensity:.32}))
 const reverse=batch(m(.35,.15,.7,{emissive:0xa9cfff,emissiveIntensity:0}))
 const lights=batch(m(.19,.24,1,{emissive:0xb8ddff,emissiveIntensity:1.75}))
 const range=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n))
 const axle=z=>z<0?front:rear
 const arch=z=>abs(z-axle(z))
 const width=z=>profile([[lo,.858],[-2.12,.889],[-1.81,.914],[front,.927],[-1.04,.899],[-.68,.885],[.41,.889],[.87,.91],[1.2,.935],[rear,.9435],[1.72,.938],[2.16,.915],[hi,.889]],z)
 const deck=z=>profile([[lo,.714],[-2.056,.749],[-1.58,.813],[-1.04,.887],[-.887,.916],[-.21,.943],[.56,.955],[1,.966],[1.65,.994],[2.014,1.016],[2.322,1.023],[hi,.991]],z)
 const bulge=z=>sat(1-(arch(z)/.79)**2)
 const belt=z=>deck(z)-.06+.032*bulge(z)
 const skin=(z,y)=>width(z)+profile([[.13,-.057],[.21,-.008],[.254,-.005],[.29,-.021],[.4,-.024],[.59,-.004],[belt(z)-.04,0],[belt(z),-.011]],y)*(1-.79*bulge(z))
 const end=(s,x)=>s<0?lo+.249*pow(abs(x)/.88,3):hi-.201*pow(abs(x)/.893,3)
 function plan(x,z){
  const e=z<0?lo:hi
  return z+(end(Math.sign(z),x)-e)*pow(sat(1-abs(z-e)/.487),2)
 }
 const base=z=>arch(z)>.377?.144+.074*sat((z-1.836)/.622):.342+sqrt(max(0,.377**2-arch(z)**2))
 const slices=[lo,hi,-.887,1.94,...range(82,t=>mix(lo,hi,t))]
 for(const a of [front,rear])slices.push(a-.378,a+.378,...range(28,t=>a-.377*cos(PI*t)))
 const zs=[...new Set(slices)].sort((a,b)=>a-b)
 const hood=(s,z,f)=>{
  const x=s*skin(z,belt(z))*f
  const bump=sat((-z-.86)*3)*sat((z-lo)*3.9)*profile([[0,0],[.24,.002],[.317,-.007],[.37,.015],[.412,.018],[.548,.008],[.7,.005],[1,0]],f)
  return [x,mix(deck(z),belt(z),f**4)+bump,plan(x,z)]
 }
 // Sidewall and shoulder lofts share a rail. Arches are open cuts in the panel.
 for(const s of sides){
  const side=(z,y,d=0)=>[s*(skin(z,y)+d),y,plan(skin(z,y),z)]
  coat.add(anthracite,grid(zs.map(z=>[0,.064,.11,.173,.24,.435,.63,.827,.939,1].map(t=>side(z,mix(base(z),belt(z),t))))))
  coat.add(anthracite,grid(zs.map(z=>[0,.15,.24,.317,.37,.412,.548,.7,.816,.91,.965,1].map(f=>hood(s,z,f)))))
  details.stroke(ink,zs.filter(z=>z<=-.887).map(z=>{const p=hood(s,z,.816);p[1]+=.001;return p}),.0033)
  for(const a of [front,rear]){
   const arc=(r,t)=>[a-r*cos(t),.342+r*sin(t)]
   const seq=[[-.377,.149],...range(32,t=>arc(.377,t*PI)).map(([z,y])=>[z-a,y]),[.377,.149]]
   details.add(ink,grid(seq.map(([z,y])=>[side(a+z,y),[s*.605,y,a+z]])))
   coat.add(anthracite,grid(seq.map(([z,y],i)=>{
    const [u,h]=i===0?[a-.403,y]:i===seq.length-1?[a+.403,y]:arc(.403,(i-1)*PI/32)
    return [side(a+z,y,.002),side(a+(z+u-a)*.5,(y+h)*.5,.0055),side(u,h,.001)]
   })))
  }
  const edge=[[-.985,.211],[-.964,.198],[.935,.196],[1.034,.267],[.876,.172],[-1.046,.154]]
  details.stroke(carbon,edge.map(([z,y])=>[s*.894,y,z]),.022,true)
  details.box(ink,s*.862,.145,.002,.093,.052,2.099)
  details.stroke(ink,[[-.793,.903],[-.778,.731],[-.791,.357],[-.736,.234],[.521,.234],[.631,.305],[.694,.442],[.704,.704],[.667,.899]].map(([z,y])=>side(z,y,.002)),.0036,false,true)
  // The rear lenses wrap onto the shoulder. The indicator strip follows
  // the fender instead of looking like a decal on the vertical tail panel.
  const lens=(z,y,d)=>side(z,y,d)
  glass.add(0x420b13,grid([[1.991,.868,.873],[2.037,.853,.885],[2.137,.812,.881],[2.24,.776,.875],[2.305,.777,.871],[2.451,.795,.87]].map(([z,b,t])=>[lens(z,b,.004),lens(z,t,.004)])))
  tails.stroke(red,[[2.025,.87],[2.14,.863],[2.25,.856],[2.364,.854],[2.452,.852]].map(([z,y])=>lens(z,y,.013)),.0054,false,true)
  details.stroke(carbon,[[-2.231,.618],[-2.083,.639],[-1.951,.679],[-1.807,.687]].map(([z,y])=>lens(z,y,.005)),.0061,false,true)
  details.stroke(0xd88422,[[-2.173,.621],[-2.064,.645],[-2.004,.66]].map(([z,y])=>lens(z,y,.011)),.0041,false,true)
  // Two narrow pressed creases under the waistline catch grazing reflections.
  const run=range(64,t=>mix(-1.739,1.968,t))
  coat.add(anthracite,grid(run.map((z,i)=>{
   const y=mix(.756,.842,i/64),p=.007*sin(PI*i/64)
   return [side(z,y-.027,-.003),side(z,y,p),side(z,y+.006,p),side(z,y+.024,-.003)]
  })))
  details.stroke(ink,[side(1.948,.39,.005),side(2.177,.431,.004),side(2.309,.446,.002),side(2.439,.45,.002)],.0026,false,true)
  details.stroke(carbon,[side(1.845,.157,.003),side(2.028,.164,.003),side(2.291,.209,.003),side(2.445,.22,.003)],.014,false,true)
  const handle=skin(.529,.808)
  details.ell(ink,s*handle,.808,.529,.009,.036,.114)
  coat.ell(anthracite,s*(handle+.009),.814,.529,.016,.019,.092)
  details.face(ink,[[-.994,.664],[-.831,.64],[-.983,.585],[-1.027,.478]].map(([z,y])=>side(z,y,.008)))
  details.stroke(carbon,[side(-1.009,.459,.011),side(-.982,.607,.011),side(-.828,.639,.011)],.009)
 }
 details.box(ink,0,.15,.06,1.31,.045,4.11)
 // Continuous bowed glass across the windscreen, roof and backlight.
 const cabin=[[-.887,.916,.826],[-.784,.991,.789],[-.561,1.137,.735],[-.285,1.281,.688],[-.165,1.328,.668],[-.064,1.356,.648],[.111,1.383,.636],[.34,1.393,.631],[.641,1.38,.629],[.89,1.353,.638],[1.048,1.319,.647],[1.249,1.255,.681],[1.518,1.161,.722],[1.792,1.059,.781],[1.94,deck(1.94),.846]]
 const heightKeys=cabin.map(([z,h])=>[z,h]),widthKeys=cabin.map(([z,,x])=>[z,x])
 function cabinPoint(s,z,f){
  const h=profile(heightKeys,z),width=profile(widthKeys,z)
  const camber=mix(.044,.032,sat((h-deck(z))*5))
  const x=s*width*f
  return [x,h-camber*f*f,z]
 }
 function windowPoint(s,z,t){
  const p=hood(s,z,.945),q=cabinPoint(s,z,1)
  p[1]-=.008
  return [mix(p[0],q[0],t)+s*.008*sin(PI*t),mix(p[1],q[1],t),z]
 }
 for(const s of sides){
  for(const [start,stop,mat,tone] of [[-.887,-.093,glass,0x17313c],[-.093,.922,details,0x172228],[.922,1.94,glass,0x152730]]){
   const layers=range(16,t=>mix(start,stop,t))
   mat.add(tone,grid(layers.map(z=>range(8,f=>cabinPoint(s,z,f)))))
   ;(mat===glass?coat:details).stroke(mat===glass?anthracite:carbon,layers.map(z=>cabinPoint(s,z,1)),.014)
  }
  const segs=[[-.887,-.728,coat,anthracite],[-.728,.512,glass,0x132b34],[.512,.584,details,ink],[.584,1.197,glass,0x12242b],[1.197,1.94,coat,anthracite]]
  for(const [start,stop,mat,c] of segs){
   const layers=range(16,t=>mix(start,stop,t))
   mat.add(c,grid(layers.map(z=>range(6,t=>windowPoint(s,z,t)))))
   if(mat===glass||mat===details){
    for(const t of [.043,.968])details.stroke(ink,layers.map(z=>windowPoint(s,z,t)),.0102)
   }
  }
  // Rear quarter window's forward hook and sloping rear pillar.
  const wedge=[[.837,.98],[1.21,1],[1.208,.02],[1.047,.018],[1.13,.183],[1.132,.309]]
  const pillar=wedge.map(([z,t])=>{const p=windowPoint(s,z,t);p[0]+=s*.012;return p})
  coat.face(anthracite,pillar)
  details.stroke(ink,[pillar[0],pillar[5],pillar[4],pillar[3]],.009,false,true)
  details.stroke(ink,[windowPoint(s,-.672,.16),[s*.857,.979,-.587],[s*.949,.999,-.562]],.024)
  details.stroke(ink,[[s*.867,1.006,-.626],[s*.905,1.052,-.58],[s*.961,1.054,-.55]],.013)
  details.ell(ink,s*.942,1.007,-.543,.097,.055,.092)
  coat.ell(anthracite,s*.942,1.031,-.558,.098,.046,.085)
  glass.ell(chrome,s*.945,1.016,-.489,.082,.039,.022)
  lights.stroke(ice,[[s*.925,1.01,-.634],[s*.983,1.012,-.626],[s*1.031,1.017,-.583]],.0037)
  for(const z of [-.094,.921])details.stroke(ink,range(12,t=>cabinPoint(s,z,t)),.009)
  for(const z of [-.886,1.939])details.stroke(ink,range(12,t=>cabinPoint(s,z,t)),.011)
 }
 for(let i=0;i<10;i++){
  const z=1.1+i*.073
  details.stroke(0x394446,range(18,t=>{const p=cabinPoint(1,z,1.92*t-.96);p[1]+=.001;return p}),.00135)
 }
 details.face(ink,[[0,1.35,.746],[0,1.393,.858],[0,1.344,.972]])
 details.ell(ink,0,1.345,.855,.03,.033,.118)
 for(const e of [lo,hi]){
  const s=Math.sign(e)
  const rows=[0,.064,.11,.173,.24,.435,.63,.827,.939,1].map(t=>range(34,u=>{
   const f=2*u-1,[,h]=hood(1,e,f),y=mix(.144+(s>0?.074*f*f:0),h,t)
   const x=f*skin(e,min(y,belt(e)))
   return [x,y,end(s,x)]
  }))
  coat.add(anthracite,grid(rows))
 }
 const point=(s,x,y,lift=.009)=>[x,y,end(s,x)+s*lift]
 // Conform coloured fascia inlays to the curved plan of each bumper.
 function stripe(batch,c,s,pts,d,r,close=false,smooth=true){
  batch.stroke(c,pts.map(([x,y])=>point(s,x,y,d)),r,close,smooth)
 }
 function inset(batch,c,s,profile,d){
  const out=[]
  for(let j=1;j<profile.length;j++){
   const [a,b,h]=profile[j-1],[x,y,k]=profile[j]
   out.push(...range(5,t=>{
    const u=mix(a,x,t)
    return [point(s,u,mix(b,y,t),d),point(s,u,mix(h,k,t),d)]
   }).slice(j>1?1:0))
  }
  batch.add(c,grid(out))
 }
 for(const s of sides){

  const kidney=[[.018,.597],[.036,.653],[.083,.681],[.295,.668],[.343,.64],[.36,.585],[.327,.254],[.295,.211],[.067,.195],[.022,.234]].map(([x,y])=>[s*x,y])
  inset(details,0x070c10,-1,[[.018,.235,.616],[.042,.207,.661],[.084,.19,.681],[.294,.209,.667],[.329,.26,.652],[.359,.567,.601]].map(([x,y,h])=>[x*s,y,h]),.01)
  stripe(details,carbon,-1,kidney,.023,.013,true)
  for(let i=0;i<10;i++){
   const y=.228+.043*i
   stripe(details,0x384348,-1,range(6,t=>[s*mix(.028,.316+i*.0035,t),y+.005*t]),.018,.0064)
  }
  inset(details,ink,-1,[[.379,.197,.292],[.546,.192,.432],[.737,.21,.471],[.812,.29,.45]].map(([x,y,h])=>[x*s,y,h]),.012)
  stripe(details,carbon,-1,[[.383,.196],[.527,.351],[.655,.379],[.791,.403]].map(([x,y])=>[x*s,y]),.024,.015)
  inset(glass,0x15202a,-1,[[.371,.544,.603],[.464,.51,.638],[.682,.528,.664],[.811,.599,.665],[.841,.625,.638]].map(([x,y,h])=>[x*s,y,h]),.014)
  for(const x of [.472,.647]){
   const y=x<.5?.555:.576
   const [u,,z]=point(-1,s*x,y,.025)
   alloy.ell(chrome,u,y+.032,z,.044,.032,.019)
   glass.ell(0x274660,u,y+.035,z-.008,.033,.026,.019)
   stripe(lights,ice,-1,[[x-.071,y+.028],[x-.049,y],[x+.03,y-.001],[x+.063,y+.05]].map(([u,h])=>[s*u,h]),.034,.0086)
  }
  stripe(lights,ice,-1,[[s*.663,.643],[s*.754,.654],[s*.82,.65]],.021,.0043)
  stripe(details,ink,-1,range(22,t=>[s*t*.816,.155+.014*t]),.013,.024)
  stripe(details,carbon,-1,[[s*.723,.165],[s*.83,.182],[s*.862,.24]],.024,.015)
 }
 // Cutbacks in the rear valance, floating LED blades, and polished quad tips.
 for(const s of sides){
  const mirrored=path=>path.map(([x,y])=>[x*s,y])
  const tail=(b,c,path,d,r)=>stripe(b,c,1,mirrored(path),d,r)
  inset(glass,0x3a080e,1,[[.331,.761,.835],[.39,.716,.845],[.614,.708,.864],[.747,.735,.884],[.856,.808,.876],[.875,.842,.869]].map(([x,y,h])=>[x*s,y,h]),.011)
  tail(glass,0x8f0813,[[.359,.802],[.436,.777],[.592,.768],[.711,.78],[.831,.854]],.016,.023)
  tail(tails,red,[[.347,.819],[.409,.802],[.563,.792],[.701,.799],[.834,.857]],.026,.0108)
  tail(tails,red,[[.384,.786],[.451,.76],[.623,.747],[.701,.757],[.815,.831]],.026,.0068)
  const edgeX=skin(hi,.853)
  glass.add(0x420b13,grid([[.833,.799,.879],[.866,.807,.871],[edgeX+.004,.799,.87]].map(([x,y,h])=>[point(1,x*s,y,.013),point(1,x*s,h,.013)])))
  tails.stroke(red,[point(1,.827*s,.852,.026),point(1,.862*s,.861,.026),point(1,(edgeX+.011)*s,.853,.016),[(edgeX+.013)*s,.852,end(1,edgeX)-.005]],.006,false,true)
  tail(tails,red,[[.59,.827],[.699,.841],[.849,.863]],.022,.0044)
  tail(reverse,0x555f66,[[.409,.732],[.535,.73]],.021,.0082)
  for(let k=0;k<8;k++){
   const x=.584+.019*k
   tail(glass,0x8f1b1f,[[x,.813+(x-.584)*.132],[x+.012,.83+(x-.584)*.128]],.021,.0035)
  }
  tail(details,ink,[[.54,.977],[.524,.877],[.54,.721],[.507,.618],[.48,.487],[.401,.466],[.046,.466]],.004,.0036)
  tail(details,carbon,[[.024,.661],[.329,.66],[.408,.638],[.478,.562]],.009,.007)
  tail(details,carbon,[[.843,.677],[.851,.533],[.819,.412],[.778,.358]],.012,.018)
  tail(glass,red,[[.831,.615],[.816,.471],[.799,.425]],.024,.0096)
  inset(details,ink,1,[[0,.147,.365],[.456,.154,.371],[.584,.171,.324],[.737,.188,.261],[.857,.206,.236]].map(([x,y,h])=>[x*s,y,h]),.012)
  for(const x of [.347,.47]){
   const z=end(1,x)
   alloy.add(chrome,new T.CylinderGeometry(.058,.055,.111,30,1,true),[s*x,.249,z-.009],[PI/2,0,0])
   alloy.add(0xc2c5bf,new T.TorusGeometry(.054,.005,8,32),[s*x,.249,z+.047])
   details.add(0x040608,new T.CylinderGeometry(.05,.05,.088,30),[s*x,.249,z-.006],[PI/2,0,0])
  }
  for(const x of [.053,.165,.257,.588])details.box(carbon,s*x,.208,end(1,x)+.005,.016,.139,.086,-.13)
  const blade=range(24,t=>{
   const x=s*.73*t,z=hi-.082-.135*t*t
   const h=deck(z)-.058*pow(x/.88,4)
   return [[x,h-.007,z-.048],[x,h+.019,z-.016],[x,h+.033,z+.043],[x,h+.017,z+.066],[x,h-.006,z+.021]]
  })
  details.add(carbon,grid(blade))
  details.face(ink,blade.at(-1))
  const outline=range(16,t=>cabinPoint(s,1.014,.388*t))
  details.stroke(ink,outline,.017)
  tails.stroke(red,outline.map(([x,y,z])=>[x,y+.008,z+.014]),.0084)
 }
 // Radial blue and white emblems. The trunk carries a three-colour M badge.
 for(const s of sides){
  const y=s<0?.727:.823,z=s<0?lo+.037:hi+.015
  const rx=s<0?-2.04:0
  const disc=(b,c,r,z0,start=0,arc=2*PI)=>{
   b.add(c,new T.CircleGeometry(r,40,start,arc),[0,y-sin(rx)*z0,z+cos(rx)*z0],[rx,0,0])
  }
  disc(alloy,chrome,.045,0);disc(details,ink,.042,.002)
  for(let i=0;i<4;i++)disc(details,i%2?0xf3f4f1:0x2f8bd7,.029,.004,i*PI/2,PI/2)
 }
 for(const [i,c] of [0x428dc1,0x152b63,0xee2618].entries()){
  const u=.43+i*.015
  stripe(details,c,1,[[u,.903],[u+.015,.941]],.014,.006)
 }
 for(const path of [[[.482,.903],[.496,.942],[.501,.907],[.524,.94],[.513,.901]],[[.558,.907],[.526,.907],[.557,.938],[.543,.898]]])
  stripe(alloy,chrome,1,path,.014,.004)
 for(const s of sides){
  const z=s<0?lo-.022:hi+.015,y=s<0?.432:.565
  details.box(ink,0,y,z,.548,.144,.027)
  if(typeof document!=='undefined'){
   const c=document.createElement('canvas');c.width=512;c.height=112
   const ctx=c.getContext('2d')
   ctx.fillStyle='#eeeede';ctx.fillRect(0,0,512,112)
   ctx.fillStyle='#1b4092';ctx.fillRect(0,0,46,112)
   ctx.fillStyle='white';ctx.font='bold 19px Arial';ctx.fillText('BIH',5,92)
   ctx.fillStyle='#181921';ctx.font='bold 92px monospace'
   ctx.textAlign='center';ctx.fillText('ZV  M4',273,89)
   const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
   const plate=new T.Mesh(new T.PlaneGeometry(.514,.112),new T.MeshStandardMaterial({map,roughness:.27}))
   plate.position.set(0,y,z+s*.0141);plate.rotation.y=s<0?PI:0;plate.name='ZV M4';body.add(plate)
  }else details.box(0xeeefe3,0,y,z+s*.014,.514,.112,.003)
 }
 coat.finish(body,'Anthracite metallic',true)
 glass.finish(body,'Tinted glazing and lenses')
 details.finish(body,'Carbon trim and inlays')
 alloy.finish(body,'Machined accents')
 const stop=tails.finish(body,'Brake lights'),back=reverse.finish(body,'Reverse')
 const dipped=lights.finish(body,'Running lights')
 // Lathing each tyre and rim keeps the sidewall round right up to the lip.
 // The calipers share steering and suspension, but never spin with the rotor.
 const tyreMaterial=m(.793,.039,.7),forged=m(.27,.68,1.36),brakes=m(.425,.47)
 for(const a of [front,rear]){
  const isFront=a===front,r=isFront?.338:.34,h=isFront?.136:.14
  const rim=isFront?.2413:.254,track=isFront?.8085:.8025
  const tyre=batch(tyreMaterial),rimParts=batch(forged),caliper=batch(brakes)
  const axis=(x,d,ang)=>[x,cos(ang)*d,sin(ang)*d]
  function spin(b,c,profile,n=56){
   b.add(c,grid(range(n,t=>profile.map(([x,d])=>axis(x,d,t*2*PI)))))
  }
  function disk(b,c,x,d,w,n=32){
   b.add(c,new T.CylinderGeometry(d,d,w,n),[x,0,0],[0,0,PI/2])
  }
  spin(tyre,0x1b1e1f,[[-h+.013,rim-.009],[-h,rim+.025],[-h,r-.039],[-h+.01,r-.013],
   [-h+.025,r-.003],[-.074,r],[-.066,r-.006],[-.06,r],[-.025,r],[-.018,r-.006],[-.012,r],
   [.012,r],[.018,r-.006],[.025,r],[.06,r],[.066,r-.006],[.074,r],[h-.025,r-.003],
   [h-.01,r-.013],[h,r-.039],[h,rim+.025],[h-.013,rim-.009]])
  spin(tyre,0x292d30,[[h-.002,rim+.029],[h+.001,rim+.031],[h,rim+.033]])
  spin(rimParts,0x22282b,[[-h,rim-.006],[h-.009,rim-.006],[h-.003,rim+.008],[h+.001,rim]])
  spin(rimParts,0x919697,[[h-.009,rim-.014],[h-.002,rim-.01],[h-.002,rim]])
  disk(rimParts,0x15181b,-h,rim,.015,44)
  disk(rimParts,0x6b7377,h-.064,.188,.021,48)
  disk(rimParts,0x363c40,h-.049,.099,.019)
  for(let i=0;i<25;i++){
   const ang=2*PI*i/25
   for(const d of [.144,.169])rimParts.add(ink,new T.CircleGeometry(.0053,6),axis(h-.052,d,ang+d*3.2),[0,PI/2,0])
  }
  caliper.ell(0xcf2819,h-.049,.165,0,.029,.041,.089)
  caliper.box(0xbb1d15,h-.034,.169,0,.036,.056,.128)
  caliper.box(chrome,h-.014,.172,0,.002,.012,.063)
  for(let i=0;i<5;i++){
   const theta=i*.4*PI
   for(const s of sides){
    const beam=[[h-.029,.036,theta+s*.14,.131],[h-.026,.077,theta+s*.119,.084],
     [h-.019,.137,theta+s*.22,.068],[h-.011,rim-.009,theta+s*.229,.043]]
    rimParts.add(0x292f32,grid(beam.map(([x,d,t,w])=>[
     axis(x-.017,d,t-w),axis(x,d,t-w),axis(x+.004,d,t-w*.57),axis(x+.004,d,t+w*.8),axis(x,d,t+w),axis(x-.017,d,t+w)
    ])))
    rimParts.stroke(0xb2b7b7,beam.map(([x,d,t,w])=>axis(x+.005,d,t+s*w*.37)),.0039)
    rimParts.stroke(0x42494d,[axis(h-.018,.137,theta+s*.22),axis(h-.008,rim-.011,theta+s*.392)],.0077)
   }
   rimParts.add(chrome,new T.CylinderGeometry(.0085,.008,.013,6),axis(h-.005,.043,theta),[0,0,PI/2])
  }
  disk(rimParts,carbon,h-.02,.06,.021)
  disk(rimParts,chrome,h-.009,.03,.009)
  disk(rimParts,ink,h-.003,.028,.004)
  for(let i=0;i<4;i++)rimParts.add(i%2?0xffffff:0x2586c3,new T.CircleGeometry(.019,8,i*PI/2,PI/2),[h,0,0],[0,PI/2,0])
  const assembly=new T.Group(),holder=new T.Group()
  tyre.finish(assembly,'Performance tyre',true)
  rimParts.finish(assembly,'Double-spoke alloy and ventilated rotor')
  caliper.finish(holder,'Fixed brake caliper')
  for(const s of sides){
   const pivot=new T.Group(),wheel=assembly.clone(),pad=holder.clone()
   pivot.name=(isFront?'Front':'Rear')+(s<0?' left':' right')
   pivot.position.set(s*track,r,a)
   wheel.scale.x=pad.scale.x=s*1.13
   wheel.position.x=pad.position.x=s*.028
   pivot.add(wheel,pad);root.add(pivot)
   wheels.push({pivot,wheel,isFront,r,s})
  }
 }
 bodyKit(T,body)
 const roll=rolling(wheels,rear-front)
 function pose(car){
  body.rotation.set(car.pitch||0,0,car.roll||0)
  body.position.y=car.heave||0
  heroLamps(root,car,dipped.material,stop.material,back.material)
  roll(car)
 }
 return {root,pose}
}

// Production M4 from the Blender kit (car_m4 body, car_wheel_m4f/m4r wheels).
// Same contract as the coded car: {root,pose}, wheel pivots on root, body group
// carrying roll, pitch, damage and lights.
const ancestorKind=o=>{
 for(let n=o;n;n=n.parent){const k=/^(tyre|rim|disc|caliper)/.exec(n.name||'');if(k)return k[1]}
 return ''
}
// The local Blender cars have no UV channel. Keep the weave continuous
// through the shut lines by projecting the assembled body before hinging.
export function coatUV(g,first=0,shift=0){
 const pos=g.attributes.position,uv=g.attributes.uv?.array??new Float32Array(pos.count*2)
 for(let i=first;i<pos.count;i++){
  const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
  uv[2*i]=x+.73*y
  uv[2*i+1]=z-shift-.67*y
 }
 g.setAttribute('uv',new T.BufferAttribute(uv,2))
}
// Coachwork appends the new painted profiles after UV generation. Fill just
// those vertices in the same body space as the existing paint.
export function finishPaint(body,paint,model,shift=0){
 const g=body.children.find(o=>o.isMesh&&o.material===paint)?.geometry
 const first=g?.attributes.position.count
 finishHero(body,model,shift)
 if(g&&g.attributes.position.count>first)coatUV(g,first,shift)
}
export function bake(src){
 src.updateMatrixWorld(true)
 const inv=new T.Matrix4().copy(src.matrixWorld).invert(),out=[]
 src.traverse(o=>{
  if(!o.isMesh)return
  const g=o.geometry.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld))
  if(!g.attributes.uv&&/^car_(paint|carbon)(\||$)/.test(o.material.name))coatUV(g)
  const m=new T.Mesh(g,o.material);m.name=o.name;m.userData.kind=ancestorKind(o)
  for(let n=o;n;n=n.parent){
   if(n.name==='DriverLeaf'||n.name==='PassengerLeaf')m.userData.door=n.name==='DriverLeaf'?-1:1
  }
  m.castShadow=m.receiveShadow=true
  out.push(m)
 })
 return out
}
let flake=null
function flakeMap(){
 if(flake||typeof document==='undefined')return flake
 const c=document.createElement('canvas');c.width=c.height=256
 const g=c.getContext('2d'),d=g.createImageData(256,256)
 let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647}
 for(let i=0;i<65536;i++){const a=(rnd()-.5)*70,b=(rnd()-.5)*70;d.data[i*4]=128+a;d.data[i*4+1]=128+b;d.data[i*4+2]=255-Math.abs(a+b)*.3;d.data[i*4+3]=255}
 g.putImageData(d,0,0)
 flake=new T.CanvasTexture(c);flake.wrapS=flake.wrapT=T.RepeatWrapping;flake.repeat.set(40,40)
 return flake
}
let weave=null
function carbonMap(){
 if(weave||typeof document==='undefined')return weave
 const c=document.createElement('canvas');c.width=c.height=64
 const g=c.getContext('2d')
 g.fillStyle='#0b0d0e';g.fillRect(0,0,64,64)
 for(let y=0;y<8;y++)for(let x=0;x<8;x++){
  const l=(x+y)%2?'#2a3033':'#171b1d'
  g.fillStyle=l;g.fillRect(x*8,y*8+((x+y)%2?0:1),8,3);g.fillStyle='#1d2225';g.fillRect(x*8+1,y*8+4,6,3)
 }
 weave=new T.CanvasTexture(c);weave.colorSpace=T.SRGBColorSpace
 weave.wrapS=weave.wrapT=T.RepeatWrapping;weave.anisotropy=8
 return weave
}
// Paint, lamps, glass and trim of the car the player sits in, tuned for close views.
export function heroLook(tone=0x43494e){
 const paint=new T.MeshPhysicalMaterial({name:'M4 anthracite metallic',color:tone,metalness:.76,roughness:.235,clearcoat:1,clearcoatRoughness:.035,envMapIntensity:1.4,sheen:0})
 const map=carbonMap()
 const fl=flakeMap();if(fl){paint.normalMap=fl;paint.normalScale.set(.12,.12)}
 const carbon=new T.MeshPhysicalMaterial({name:'carbon fibre',color:map?0xffffff:0x171b20,map,metalness:.3,roughness:.34,clearcoat:.85,clearcoatRoughness:.08,envMapIntensity:1.1})
 if(map)map.repeat.set(6,6)
 const tailM=new T.MeshStandardMaterial({name:'tail lamps',color:0x6d0a10,roughness:.22,metalness:.1,envMapIntensity:.8,emissive:0xff1307,emissiveIntensity:.37})
 const revM=new T.MeshStandardMaterial({name:'reverse lamps',color:0xcdd2d6,roughness:.3,emissive:0xa9cfff,emissiveIntensity:0})
 const headM=new T.MeshStandardMaterial({name:'head lamps',color:0xdbe6f0,roughness:.18,metalness:.2,emissive:0xb8ddff,emissiveIntensity:1.5})
 const swap={car_paint:paint,car_carbon:carbon,car_tail:tailM,car_reverse:revM,car_head:headM}
 // Hero finishes tuned here rather than taken from the shared presets.
 const cache=new Map()
 const own=mat=>{
  const n=mat.name.split('|')[0]
  if(swap[n])return swap[n]
  const key=mat.name+mat.color.getHexString()
  if(cache.has(key))return cache.get(key)
  const c=mat.color.clone()
  let m
  if(n==='rubber')m=new T.MeshStandardMaterial({color:0x161616,roughness:.86,metalness:0})
  else if(n==='aluminium')m=new T.MeshStandardMaterial({color:c,roughness:.26,metalness:1,envMapIntensity:1.3})
  else if(n==='steel')m=new T.MeshStandardMaterial({color:c,roughness:.42,metalness:1,envMapIntensity:1.1})
  else if(n==='chrome')m=new T.MeshStandardMaterial({color:0xe2e6e9,roughness:.07,metalness:1,envMapIntensity:1.6})
  else if(n==='glass_car')m=new T.MeshPhysicalMaterial({color:0x203238,roughness:.09,metalness:0,ior:1.52,transparent:true,opacity:.46,depthWrite:false,envMapIntensity:1.38})
  else if(n==='glass')m=new T.MeshPhysicalMaterial({color:0xcdd9df,roughness:.03,metalness:0,ior:1.51,transparent:true,depthWrite:false,opacity:.38,envMapIntensity:1.8})
  else if(n==='plastic'&&mat.color.getHexString()==='16181a')m=new T.MeshStandardMaterial({color:c,roughness:.78,metalness:0})
  else if(n==='paint_gloss')m=new T.MeshPhysicalMaterial({color:c,roughness:.3,metalness:.2,clearcoat:1,clearcoatRoughness:.08})
  else if(n==='emissive_cool')m=new T.MeshStandardMaterial({color:0x10202a,emissive:0x9fd0ff,emissiveIntensity:.8,roughness:.5})
  else m=new T.MeshStandardMaterial({color:c,roughness:.55,metalness:.05})
  // A single sheet of glazing is visible from both the cabin and street.
  if(m.transparent){m.side=T.DoubleSide;m.forceSinglePass=true}
  m.name='M4 '+n
  cache.set(key,m)
  return m
 }
 return {own,paint,tailM,revM,headM}
}
export function heroLamps(root,car,head,tail,back){
 const night=sat(root.userData.night||0)
 head.emissiveIntensity=.58+night*1.12
 tail.emissiveIntensity=car.braking?3.6:.14+night*.36
 back.emissiveIntensity=car.gear<0?2.1:0
}
// Licence plate in Bosnian format (invented number).
export function plateMesh(text='A12 K 345'){
 const c=document.createElement('canvas');c.width=512;c.height=112
 const g=c.getContext('2d')
 g.fillStyle='#f0efe4';g.fillRect(0,0,512,112)
 g.fillStyle='#1b4092';g.fillRect(0,0,46,112)
 g.fillStyle='white';g.font='bold 19px Arial';g.fillText('BIH',5,92)
 g.fillStyle='#181921';g.font='bold 80px monospace';g.textAlign='center';g.fillText(text,282,86)
 g.strokeStyle='#181921';g.lineWidth=4;g.strokeRect(2,2,508,108)
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8
 const plate=new T.Mesh(new T.PlaneGeometry(.52,.112),new T.MeshStandardMaterial({map:tex,roughness:.28}))
 return plate
}
// G82 split housings follow the rear light mesh, with independent light guides
// and a dark backing. The new strips share the existing stop light response.
function rearTrim(body,tail,reverse){
 const frame=batch(new T.MeshStandardMaterial({roughness:.21,metalness:.38,vertexColors:true,side:T.DoubleSide}))
 const led=batch(tail),clear=batch(reverse)
 const row=[[.281,.790,2.420],[.353,.786,2.418],[.418,.776,2.416],[.473,.762,2.413],[.534,.755,2.409],[.585,.760,2.399],[.648,.774,2.384],[.717,.800,2.365],[.775,.822,2.335],[.829,.842,2.287]]
 for(const s of [-1,1]){
  const strip=(a,y,d)=>a.map(([x,h,z])=>[s*x,h+y,z+d])
  for(let j=1;j<row.length;j++){
   const pair=row.slice(j-1,j+1)
   frame.face(0x581019,[...strip(pair,-.026,-.004),...strip(pair,.036,-.004).reverse()])
   frame.stroke(0x24191c,strip(pair,.039,-.005),.004)
  }
  for(const offset of [.019,.031])led.stroke(0x9e161e,strip(row.slice(0,6),offset,.002),.0036)
  // Two clear reverse chambers recessed below the inner red guides.
  const inner=row.slice(1,4)
  frame.stroke(0x231d21,strip(inner,-.018,.0005),.009)
  clear.stroke(0xaebcc4,strip(inner,-.018,.005),.006)
  for(let n=0;n<3;n++){
   const a=.02*n
   led.stroke(0xa9171b,[[s*.566,.779+a*.22,2.409],[s*.646,.792+a*.3,2.39],[s*(.733+a),.834+a*.57,2.362-a*.64],[s*(.683+a),.773+a*.37,2.384-a*.45],[s*(.625+a),.748+a*.35,2.398-a*.35]],.0034)
  }
  frame.stroke(0x271f20,[[s*.585,.76,2.399],[s*.575,.724,2.402],[s*.56,.703,2.398]],.003)
 }
 // Enamel and turned chrome on the boot, under the lip.
 const center=[0,.851,2.421]
 frame.add(0x12171c,new T.CircleGeometry(.043,32),center)
 frame.add(0xc7cbd0,new T.TorusGeometry(.042,.002,6,32),center)
 for(let j=0;j<4;j++)frame.add(j%2?0x3181bf:0xdee4ea,new T.CircleGeometry(.028,10,j*PI/2,PI/2),[0,.851,2.422])
 frame.finish(body,'G82 enamel and rear optical chambers')
 led.finish(body,'G82 brake light guides')
 clear.finish(body,'G82 reversing lights')
}
function m4Kit(kit){
 const root=new T.Group(),body=new T.Group(),wheels=[]
 root.name='Player sedan';root.userData.model='BMW M4';root.userData.chassis='G82';root.userData.status='estimated'
 body.name='M4 Competition';root.add(body)
 const {own,paint,tailM,revM,headM}=heroLook()
 const hinges=[-1,1].map(side=>{
  const joint=new T.Group()
  joint.name=side<0?'Driver hinge':'Passenger hinge'
  joint.position.set(side*.879,.68,-.817)
  body.add(joint)
  return joint
 })
 let open=0,angle=0
 root.userData.toggleDoors=()=>{open=open?0:1}
 root.userData.animateDoors=(dt,speed)=>{
  if(Math.abs(speed)>.45)open=0
  angle=T.MathUtils.clamp(angle+Math.min(.1,dt)*(open?1.48:-1.95),0,1)
  const swing=angle*angle*(3-2*angle)*1.025
  hinges[0].rotation.y=-swing
  hinges[1].rotation.y=swing
 }
 const src=kit.get('car_m4',0),marks={}
 src.traverse(o=>{if(/^(wheel_|plate_|lamp_)/.test(o.name))marks[o.name]=o.position.clone()})
 for(const m of bake(src)){
  const sw=own
  m.material=Array.isArray(m.material)?m.material.map(sw):sw(m.material)
  for(const mat of [m.material].flat()){
   if(m.geometry.attributes.color)mat.vertexColors=true
   if(!mat.transparent)mat.side=T.DoubleSide
  }
  if([m.material].flat().every(mat=>mat.transparent))m.castShadow=false
  m.geometry.userData={}
  if(m.userData.door){
   const joint=hinges[m.userData.door<0?0:1]
   m.position.copy(joint.position).negate()
   joint.add(m)
  }else body.add(m)
 }
 finishPaint(body,paint,'m4')
 rearTrim(body,tailM,revM)
 // Licence plates in Bosnian format (invented number).
 if(typeof document!=='undefined')for(const [key,front] of [['plate_F',true],['plate_R',false]]){
  const at=marks[key]
  if(!at)continue
  const plate=plateMesh()
  plate.position.set(0,at.y,at.z+(front?-.014:.014));plate.rotation.y=front?Math.PI:0;plate.name='plate';body.add(plate)
 }

 // Wheels: tyre, rim and disc spin together; the caliper stays on the knuckle.
 const span=marks.wheel_RL.z-marks.wheel_FL.z
 for(const isFront of [true,false]){
  const wsrc=kit.get(isFront?'car_wheel_m4f':'car_wheel_m4r',0)
  const assembly=new T.Group(),holder=new T.Group()
  for(const m of bake(wsrc)){m.material=own(m.material);(m.userData.kind==='caliper'?holder:assembly).add(m)}
  // Opposing callipers face the centre of the car.
  holder.rotation.x=isFront?1.32:-1.32
  for(const s of sides){
   const at=marks['wheel_'+(isFront?'F':'R')+(s<0?'L':'R')]
   const r=at.y
   const pivot=new T.Group(),wheel=assembly.clone(),pad=holder.clone()
   pivot.name=(isFront?'Front':'Rear')+(s<0?' left':' right')
   pivot.position.copy(at)
   wheel.scale.x=pad.scale.x=s
   pivot.add(wheel,pad);root.add(pivot)
   wheels.push({pivot,wheel,isFront,r,s})
  }
 }
 const roll=rolling(wheels,span)
 function pose(car){
  body.rotation.set(car.pitch||0,0,car.roll||0)
  body.position.y=car.heave||0
  heroLamps(root,car,headM,tailM,revM)
  roll(car)
 }
 return {root,pose}
}
export function m4(){
 const kit=currentKit()
 if(kit&&kit.has('car_m4')&&kit.has('car_wheel_m4f')&&kit.has('car_wheel_m4r'))try{return m4Kit(kit)}catch(e){console.error('[vehicles] kit M4 failed, using the coded car',e)}
 return m4Legacy()
}
