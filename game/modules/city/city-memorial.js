import {LIFT} from './lily-park.js'
import {mergeGeometries as castMerge} from 'three/addons/utils/BufferGeometryUtils.js'
// Geometry study from Walk01 08:00, 08:12 and 08:31. The portrait is
// an interpretation in cast bronze. No inferred names on the roll of honour.
// The lily, its stone and the flags stand in lily-park.js.
export function memorialDetail(T,root,garden,azimuth,ground,BUST){
 const {sin,cos,PI}=Math
 function group(u,v,a,y){
  const [x,z]=garden(u,v)
  const g=new T.Group()
  g.position.set(x,y??ground(x,z)+.21,z);g.rotation.y=a;root.add(g);return g
 }
 function add(parent,geo,m,x=0,y=0,z=0){
  const o=new T.Mesh(geo,m)
  o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;parent.add(o);return o
 }
 const noise=new Uint8Array(256*256*4)
 let seed=5412
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 for(let i=0;i<noise.length;i+=4){
  const k=75+rand()*155
  noise.set([k,k,k,255],i)
 }
 const grit=new T.DataTexture(noise,256,256)
 grit.wrapS=grit.wrapT=T.RepeatWrapping;grit.magFilter=T.LinearFilter;grit.minFilter=T.LinearMipmapLinearFilter
 grit.generateMipmaps=grit.needsUpdate=true
 // Granite pedestal and the narrow shoulders visible from the path.
 const bust=group(...BUST.at,azimuth+BUST.turn,ground(...garden(...BUST.at))+LIFT)
 const rock=new T.MeshStandardMaterial({map:grit,bumpMap:grit,bumpScale:.004,color:0x888b91,roughness:.79})
 const bronze=new T.MeshStandardMaterial({color:0x605c5a,metalness:.64,roughness:.62,roughnessMap:grit,bumpMap:grit,bumpScale:.003,envMapIntensity:.94})
 const dark=bronze.clone();dark.color.setHex(0x383737)
 const rubbed=bronze.clone();rubbed.color.setHex(0x837871);rubbed.roughness=.43
 add(bust,new T.BoxGeometry(.69,1.18,.64),rock,0,.59,0)
 add(bust,new T.BoxGeometry(.81,.076,.75),rock,0,.038,0)
 // Register the Walk01 cast at 08:31 to the cheek, brow, chin and coat
 // profiles. The hidden side uses bronze sampled from the same casting.
 const cast=bronze.clone()
 if(typeof Image!=='undefined'){
  const study=new T.TextureLoader().load('/nesib-cast.webp',tex=>{
   cast.map=tex;cast.color.setScalar(1.49)
   cast.metalness=.24;cast.roughness=.77;cast.roughnessMap=null
   cast.bumpMap=tex;cast.bumpScale=.0021;cast.needsUpdate=true
  })
  study.colorSpace=T.SRGBColorSpace;study.anisotropy=4
 }
 // [height, image row, left temple, centreline, right temple]
 const head=[[1.744,501,272,316,398],[1.77,485,258,316,449],
  [1.796,462,241,314,451],[1.85,414,220,311,461],
  [1.92,355,198,302,478],[1.996,280,189,296,484],
  [2.036,242,187,296,486],[2.076,195,179,299,490],
  [2.147,122,204,317,480],[2.209,66,294,347,422],[2.23,48,346,362,389]]
 const coat=[[1.18,1040,154,384,628],[1.29,942,125,374,644],
  [1.52,730,79,365,705],[1.603,655,57,364,720],
  [1.69,559,235,350,495],[1.73,526,258,344,474],[1.87,509,259,344,457]]
 function projected(y,a,marks){
  let i=1
  while(i<marks.length-1&&marks[i][0]<y)i++
  const p=marks[i-1],q=marks[i],f=(y-p[0])/(q[0]-p[0])
  const at=k=>p[k]+(q[k]-p[k])*f
  const s=sin(a),t=cos(a),r=at(1)
  const px=at(3)+s*(s<0?at(3)-at(2):at(4)-at(3))
  const py=r-s*(marks===head?17:10)
  const back=Math.min(1,Math.max(0,-t*4))
  return [(px+(393+62*s-px)*back)/770,1-(py+(marks===head?85+44*(2.23-y)-py:0)*back)/1080]
 }
 function sculpt(rows,face=false){
  if(face){
   // Interpolate the profile before evaluating the facial relief, so eye
   // sockets, brow and lip contours are sampled between the measured rings.
   const profile=rows
   rows=[]
   for(let i=0;i<profile.length-1;i++){
    const a=profile[Math.max(0,i-1)],b=profile[i],c=profile[i+1],d=profile[Math.min(i+2,profile.length-1)]
    for(let j=0;j<5;j++){
     const t=j/5,span=c[0]-b[0]
     rows.push(b.map((v,k)=>{
      const left=span*(c[k]-a[k])/(c[0]-a[0]),right=span*(d[k]-b[k])/(d[0]-b[0])
      return v+(c[k]-v)*t*t*(3-2*t)+t*(1-t)*((1-t)*left-t*right)
     }))
    }
   }
   rows.push(profile.at(-1))
  }
  const positions=[],uv=[],faces=[]
  for(let j=0;j<rows.length;j++){
   const [y,w,r,z0]=rows[j]
   for(let i=0;i<=112;i++){
    const a=PI*(i/56-1),x=w*sin(a),k=positions.length/3
    let z=z0+r*cos(a)
    if(face&&cos(a)>0){
     const bell=(u,v,s,t)=>Math.exp(-(((Math.abs(x)-u)/s)**2+((y-v)/t)**2))
     z+=.048*bell(0,1.944,.021,.062)+.019*bell(0,1.994,.022,.072)-.035*bell(.071,1.995,.053,.026)+.022*bell(.068,2.031+Math.abs(x)*.083,.067,.019)
     z-=.012*bell(.121,1.875,.024,.056)+.009*bell(.147,2.047,.022,.047)
     z+=.006*bell(.07,1.997,.024,.013)+.003*Math.sin(94*x+58*y)*Math.cos(y*44-x*8)
     z+=.009*bell(.065,1.987,.036,.013)-.005*bell(.033,1.901,.011,.009)
     z+=.005*bell(.043,1.863,.019,.008)-.006*bell(.044,1.849,.045,.005)
     z+=.012*bell(.102,1.828,.034,.043)+.009*bell(0,1.812,.057,.019)
     z+=.016*bell(.097,1.94,.045,.036)+.012*bell(0,1.86,.058,.028)
     z+=.009*bell(.049,1.846,.024,.011)+.017*bell(0,1.795,.058,.026)
     z-=.009*bell(.064,1.883,.013,.029)+.008*bell(0,1.827,.051,.008)
    }
    if(face&&cos(a)>0){
     const bridge=Math.max(0,1-Math.abs(x)/.037)
     z+=bridge*.023*Math.exp(-(((y-1.925)/.027)**2))
     z+=.006*Math.exp(-(((y-2.114-x*.32)/.016)**2))*cos(a)
    }
    positions.push(x,y,z);uv.push(...projected(y,a,face?head:coat))
    if(i&&j)faces.push(k-114,k-113,k,k-114,k,k-1)
   }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(faces);g.computeVertexNormals()
  add(bust,g,cast)
 }
 sculpt([[1.18,.247,.166,0],[1.29,.265,.178,0],[1.52,.327,.179,-.013],[1.603,.339,.167,-.02],[1.69,.157,.145,-.033],[1.73,.122,.131,-.024],[1.87,.106,.117,-.03]])
 sculpt([[1.744,.025,.039,.084],[1.77,.085,.114,.037],[1.796,.123,.149,.01],[1.84,.146,.174,0],[1.86,.151,.176,0],[1.89,.159,.169,0],[1.926,.172,.175,-.005],[1.95,.178,.179,-.009],[1.992,.176,.174,-.006],[2.013,.177,.179,-.005],[2.036,.173,.183,-.003],[2.076,.172,.179,-.007],[2.147,.169,.173,-.022],[2.209,.109,.102,-.022],[2.23,.004,.004,-.014]],true)
 function oval(m,x,y,z,a,b,c,angle=0){
  const o=add(bust,new T.SphereGeometry(1,20,12),m,x,y,z)
  o.scale.set(a,b,c);o.rotation.z=angle
 }
 for(const s of [-1,1]){
  oval(bronze,s*.172,1.937,-.012,.026,.054,.036,-s*.14)
 }
 const sign=document.createElement('canvas');sign.width=768;sign.height=450
 const pen=sign.getContext('2d');pen.textAlign='center';pen.fillStyle='#ebbb67'
 pen.font='bold 106px Arial';pen.fillText('NESIB MALKIĆ',384,170,704)
 pen.font='bold 85px Arial';pen.fillText('1961 · 1993',384,320)
 const letters=new T.CanvasTexture(sign);letters.colorSpace=T.SRGBColorSpace;letters.anisotropy=4
 add(bust,new T.PlaneGeometry(.651,.374),new T.MeshStandardMaterial({map:letters,alphaTest:.4,metalness:.28,roughness:.4,emissiveMap:letters,emissive:0x96672d}),0,.858,.324)
 function ridge(mat,path,r){
  const curve=new T.CatmullRomCurve3(path.map(v=>new T.Vector3(...v)))
  add(bust,new T.TubeGeometry(curve,16,r,6,false),mat)
 }
 for(const s of [-1,1]){
  const arc=(mat,pts,r)=>ridge(mat,pts.map(([x,y,z])=>[x*s,y,z]),r)
  arc(rubbed,[[.172,1.971,.013],[.192,1.959,.009],[.176,1.891,.015]],.004)
 }
 // Weathered joints, pale aggregate and the yellow flowers at the foot.
 const petals=[0xf8f5db,0xecd17a,0xd6ac44].map(color=>new T.MeshStandardMaterial({color}))
 for(let j=0;j<6;j++)for(let k=0;k<3;k++){
  const a=j*2.4+k*.6
  oval(petals[k],sin(a)*.193,.095+k*.049,.47+.07*cos(a),.056,.038,.053)
 }
 // Loosely clipped hedges beside the benches. One batch of leaf sprays.
 const verts=[],col=[],tone=new T.Color()
 for(let i=1;i<7;i++){
  const side=i%2?1:-1
  for(let j=0;j<1500;j++){
   const a=rand()*2*PI,t=rand()*2-1,r=.33+.16*rand()
   const [x,z]=garden(side*(4.17+cos(a)*r*Math.sqrt(1-t*t)),8.9+i*3.86+(rand()-.5)*3.42)
   const y=ground(x,z)+.585+.365*t+.064*sin(z*6.2)+rand()*.052
   const w=.035+.038*rand(),dx=sin(a)*w,dz=cos(a)*w
   verts.push(x-dx,y,z+dz,x+dz,y+.09,z+dx,x+dx,y,z-dz)
   tone.setHex([0x416322,0x51782c,0x637932,0x719143][j%4]).multiplyScalar(.78+.33*t)
   for(const k of [.73,1.42,.83])col.push(tone.r*k,tone.g*k,tone.b*k)
  }
 }
 const hedge=new T.BufferGeometry()
 hedge.setAttribute('position',new T.Float32BufferAttribute(verts,3));hedge.setAttribute('color',new T.Float32BufferAttribute(col,3))
 hedge.computeVertexNormals()
 add(root,hedge,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.84}))
 // Merge small cast details locally, keeping the plinth and portrait separate.
 for(const parent of [bust]){
  const bins=new Map()
  for(const m of parent.children){
   if(m.scale.x<0)continue
   if(!bins.has(m.material))bins.set(m.material,[])
   bins.get(m.material).push(m)
  }
  for(const [material,list] of bins)if(list.length>1){
   const parts=list.map(m=>{
    m.updateMatrix()
    const g=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone()
    return g.applyMatrix4(m.matrix)
   })
   const g=castMerge(parts)
   if(g){parent.remove(...list);add(parent,g,material)}
  }
 }
 return bust
}
