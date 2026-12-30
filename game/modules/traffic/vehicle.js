import {hasCar,kitCar,currentKit} from './car-kit.js'
import {useFleet,hasFleet,fleetCar} from './fleet.js'
// Traffic silhouettes in metres. Width excludes mirrors. The cabin corners, wheel cuts,
// lamps and grilles are modeled here. All dimensions are approximate exterior references.
const shapes={
 // length, width, height, wheelbase, front overhang, tyre radius, sill, glass start/top, roof end, glass end
 golf2:[4.01,1.67,1.411,2.475,.787,.286,.848,-.878,-.338,1.272,1.802],
 golf6:[4.2,1.78,1.475,2.578,.865,.318,.904,-1.023,-.283,1.214,1.853],
 golf7:[4.255,1.8,1.452,2.637,.878,.319,.931,-1.015,-.252,1.281,1.854],
 passat:[4.767,1.832,1.46,2.791,.866,.33,.951,-1.106,-.282,1.02,1.967],
 tiguan:[4.49,1.84,1.655,2.681,.893,.357,1.069,-1.083,-.257,1.248,1.996],
 x1:[4.44,1.823,1.598,2.67,.845,.352,1.011,-.988,-.252,1.164,1.898],
 x6:[4.93,1.99,1.696,2.975,.889,.393,1.095,-1.14,-.213,.969,2.113],
 q5:[4.67,1.895,1.661,2.82,.908,.369,1.039,-1.056,-.254,1.389,2.117],
 q8:[4.986,1.995,1.705,2.995,.978,.398,1.091,-1.129,-.234,1.23,2.153],
 italia:[4.527,1.937,1.213,2.65,1.067,.348,.816,-1.108,-.127,.59,1.376],
 huracan:[4.52,1.924,1.165,2.62,1.022,.348,.807,-1.211,-.077,.577,1.445]
}
function legacyVehicle(T,model,paint,low=false){
 const police=model==='police',m=police?'golf7':model,retro=m==='golf2'
 const bmw=m==='x1'||m==='x6',audi=m==='q5'||m==='q8',big=m==='q8'||m==='x6'
 const suv=audi||bmw||m==='tiguan',italia=m==='italia',sport=italia||m==='huracan'
 const [len,width,H,wb,over,R,B,F,P,Q,E]=shapes[m]||shapes.golf7
 const L=len/2,W=width/2,front=-L+over,rear=front+wb,axles=[front,rear],sides=[-1,1]
 const {PI,cos,sin,pow,abs,min,max,hypot}=Math
 const color=police?0xe9e9e8:paint??0x747e84,chrome=0xadb7bd,ink=0x11161b,rubber=0x24272b
 const lens=0xdbfbff,red=0xbb0c1a,blue=0x175dba,alloy=0xd3d6d3,glass=0x293b48
 const g=sport?.102:suv?.189:.147,archR=R+(suv?.043:.028),round=retro?.076:sport?.231:.172
 const mix=(a,b,t)=>a+(b-a)*t,lerp=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t))
 const clamp=t=>min(1,max(0,t)),seq=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n,i))
 const pos=[],cols=[],ids=[],pigment=new T.Color()
 function grid(c,rows,gain=1){
  const n=rows[0].length,k=pos.length/3
  pigment.setHex(c)
  for(let i=0;i<rows.length;i++)for(let j=0;j<n;j++){
   const p=rows[i][j],t=typeof gain==='number'?gain:gain(i,j,p)
   pos.push(...p);cols.push(pigment.r*t,pigment.g*t,pigment.b*t)
   if(i&&j){
    const h=k+i*n+j
    ids.push(h-n-1,h-n,h,h-n-1,h,h-1)
   }
  }
 }
 function face(c,...p){
  const k=pos.length/3;pigment.setHex(c)
  for(let j=0;j<p.length;j++){
   pos.push(...p[j]);cols.push(pigment.r,pigment.g,pigment.b)
   if(j>1)ids.push(k,k+j-1,k+j)
  }
 }
 function block(c,x,y,z,w,h,d){
  const p=(u,v,t)=>[x+u*w*.5,y+v*h*.5,z+t*d*.5]
  for(const i of sides){
   face(c,p(i,-1,-1),p(i,1,-1),p(i,1,1),p(i,-1,1))
   face(c,p(-1,i,-1),p(1,i,-1),p(1,i,1),p(-1,i,1))
   face(c,p(-1,-1,i),p(-1,1,i),p(1,1,i),p(1,-1,i))
  }
 }
 const arch=z=>min(abs(z-front),abs(z-rear))
 function flank(z){
  const end=clamp(1-(L-abs(z))/.569),bulge=clamp(1-(arch(z)/.67)**2)
  return W-(retro?.033:.086)*end*end-(sport?.074:.025)*(1-bulge)
 }
 function deck(z){
  if(z<F)return B-(retro?.092:sport?.251:suv?.179:.214)*pow(clamp((F-z)/(L+F)),1.52)
  return B+(retro?.021:sport?.047:.068)*clamp((z-F)/(E-F))-.048*clamp((z-E)/(L-E))
 }
 const plan=(x,z)=>z-Math.sign(z)*round*pow(abs(x/W),3)*clamp(1-(L-abs(z))/.511)**2
 const shoulder=z=>deck(z)-.057+(sport?.071:.029)*clamp(1-(arch(z)/.492)**2)
 function side(i,y,z,offset=0){
  const low=clamp(1-(y-g)/.426),belt=clamp(1-(shoulder(z)-y)/.123)
  const x=flank(z)-.047*low*low-.017*belt
  return [i*(x+offset),y,plan(x,z)]
 }
 function hood(i,t,z){
  const [w,y,v]=side(i,shoulder(z),z),x=w*t
  return [x,mix(deck(z),y,t**4)+(sport?.034:.011)*sin(t*PI*2)**2*clamp(F-z),plan(x,z)]
 }
 const slices=[[-L,g],[L,g],[0,g]]
 for(const a of axles){
  slices.push([a-archR-.012,g],[a+archR+.012,g])
  for(const t of seq(low?3:12,t=>PI*t))slices.push([a-archR*cos(t),R+archR*sin(t)])
 }
 if(!low)for(const z of [-L+.172,F,P,Q,E,L-.149]){
  const d=arch(z)
  if(d>archR+.018)slices.push([z,g])
 }
 slices.sort((a,b)=>a[0]-b[0])
 const rim=low?[0,1]:[0,.188,.63,.899,1]
 for(const i of sides){
  grid(color,slices.map(([z,h])=>rim.map(f=>side(i,mix(h,shoulder(z),f),z))),(_,j)=>low?1:[.54,.88,.949,1.12,.937][j])
  grid(color,slices.map(([z])=>(low?[0,1]:[0,.408,.744,.916,1]).map(t=>hood(i,t,z))))
  if(low)continue
  for(const a of axles){
   const arc=seq(12,t=>PI*t)
   const ring=(t,s,h=0)=>side(i,R+s*sin(t),a-s*cos(t),h)
   grid(ink,arc.map(t=>[ring(t,archR),[i*(W-.279),R+archR*sin(t),a-archR*cos(t)]]))
   grid(suv&&!big?rubber:color,arc.map(t=>[ring(t,archR,.005),ring(t,archR+.016,.011),ring(t,archR+.028,.003)]))
  }
  grid(sport||suv?ink:rubber,seq(4,t=>mix(front+archR,rear-archR,t)).map(z=>[side(i,g,z,.016),side(i,g+.058,z,.015)]))
  const seams=sport?[F+.303,.799]:[front+archR+.055,.224,rear-(retro?.285:.187)]
  for(const z of seams){
   const h0=arch(z)<archR?R+Math.sqrt(max(0,archR**2-arch(z)**2))+.046:g+.063
   grid(ink,seq(5,t=>mix(h0,shoulder(z),t)).map(h=>[side(i,h,z,.004),side(i,h,z+.008,.004)]))
   if(z>0){
    const x=side(i,shoulder(z)-.132,z-.125,.016)
    block(sport?ink:chrome,...x,.026,.035,.16)
   }
  }
  if(police)grid(blue,seq(7,t=>mix(front+archR+.016,rear-archR-.019,t)).map(z=>[side(i,.528,z,.017),side(i,.679,z,.015)]))
  if(sport){
   face(ink,side(i,.321,.227,.017),side(i,.642,.824,.023),side(i,.339,.849,.024))
   for(let j=0;j<5;j++)block(ink,i*.35,deck(1.48+j*.091)+.019,1.48+j*.091,.481,.026,.047)
  }
 }
 face(ink,[-W+.173,g,-L+.08],[W-.173,g,-L+.08],[W-.173,g,L-.08],[-W+.173,g,L-.08])
 // Windshield, cabin and tapered quarter lights share the same rails.
 const corner=(i,z)=>[i*(flank(z)-.076),deck(z)-.026,z]
 function roof(i,t,z){return [i*t*W*(retro?.811:sport?.642:.735),H-.06*t*t-.042*pow((z-(P+Q)/2)/((Q-P)/2),2),z]}
 for(const i of sides){
  const f=corner(i,F),b=corner(i,E),l=roof(i,1,P),r=roof(i,1,Q)
  const at=(t,h)=>lerp(lerp(f,b,t),lerp(l,r,t),h)
  grid(glass,(low?[0,1]:[0,.5,1]).map(t=>[at(t,0),at(t,1)]),(_,j)=>j?.9:1.39)
  const strip=(color,u,v)=>grid(color,[u,v].map(t=>[at(t,0),at(t,1)].map(([x,y,z])=>[x+i*.009,y,z])))
  strip(color,0,.052);strip(color,sport?.813:retro?.82:.858,1)
  if(!sport)strip(ink,.441,.506)
  const frac=low?[0,1]:[0,.34,.72,1],rows=low?[P,(P+Q)*.5,Q]:[P,mix(P,Q,.25),mix(P,Q,.5),mix(P,Q,.75),Q]
  grid(color,rows.map(z=>frac.map(t=>roof(i,t,z))))
  for(const end of sides){
   const z=end<0?F:E,p=end<0?P:Q
   grid(end<0?0x394e5c:glass,frac.map(t=>{
    const pt=corner(i,z);pt[0]*=t;pt[1]=deck(z)+(pt[1]-deck(z))*t*t
    return [pt,roof(i,t,p)]
   }),(_,j)=>j?1.15:.747)
  }
  if(!low){
   for(const h of [0,.959])grid(bmw||retro||sport?ink:chrome,[0,1].map(t=>[h,h+.038].map(k=>{
    const [x,y,z]=at(t,k);return [x+.013*i,y,z]
   })))
   const z=F+.329
   block(ink,i*(W-.032),B+.047,z,.191,.047,.099)
   block(color,i*(W+.065),B+.103,z,.17,.116,.166)
   block(chrome,i*(W+.065),B+.104,z+.084,.145,.084,.008)
   if(suv&&!big){
    const x=i*W*.626
    block(chrome,x,H+.002,(P+Q)/2,.046,.052,Q-P-.267)
    for(const j of sides)block(ink,x,H-.062,(P+Q)/2+j*((Q-P)/2-.193),.05,.123,.094)
   }
  }
 }

 for(const s of sides){
  const z=s*L,Y=deck(z),w=flank(z)-.017
  const point=(x,y,d=.018)=>[x,y,plan(x,z)+s*d*.641]
  const rect=(c,x,y,u,h,d=.022)=>grid(c,seq(low?1:3,t=>x+(t-.5)*u).map(v=>[point(v,y-h/2,d),point(v,y+h/2,d)]))
  const disc=(c,x,y,r,d)=>face(c,...seq(12,t=>point(x+r*cos(PI*t*2),y+r*sin(PI*t*2),d)).slice(1))
  const profile=low?[-1,0,1]:[-1,-.916,-.744,-.408,0,.408,.744,.916,1]
  grid(color,profile.map(t=>{
   const top=hood(1,t,z),bottom=point(t*(flank(z)-.047),g,0)
   return low?[bottom,top]:[bottom,point(t*w,g+.114,0),point(t*w,Y*.707,0),top]
  }),(_,j)=>j?1:.57)
  if(!low){
   rect(ink,0,g+.056,1.67*W,.103,.022)
   if(retro)rect(rubber,0,Y-.289,w*1.953,.093,.039)
  }
  if(s<0){
   const y=Y-(suv?.199:.143)
   const u=retro?w*1.91:bmw?w*.906:audi?w*1.03:sport?w*1.49:m==='passat'?w*1.516:w*.899
   if(bmw&&!low){
    for(const i of sides){
     const x=i*u*.253,r=u*.219
     for(const [col,w,h,d] of [[chrome,r,.139,.035],[ink,r-.017,.119,.048]]){
      face(col,...seq(10,t=>{const a=2*PI*t,c=cos(a),b=sin(a);return point(x+w*Math.sign(c)*abs(c)**.55,y+h*Math.sign(b)*abs(b)**.55,d)}).slice(1))
     }
     for(let j=-2;j<=2;j++)rect(0x646f77,x+j*.046,y,.011,.201,.055)
    }
   }else if(audi&&!low){
    for(const [c,w,h,d] of [[chrome,u/2,.235,.033],[ink,u/2-.028,.211,.047]])face(c,...[[-.779,1],[.779,1],[1,.359],[.886,-.729],[.695,-1],[-.695,-1],[-.886,-.729],[-1,.359]].map(([j,k])=>point(w*j,y-.023+k*h,d)))
    for(let i=-2;i<=2;i++)rect(chrome,0,y-.02+i*.063,.815*u,.012,.057)
   }else rect(ink,0,sport?g+.105:y,u,sport?.157:.177,.029)
   if(!low&&!sport&&!audi){
    rect(ink,0,g+.167,w*1.233,.148,.047)
    if(!bmw)for(let i=-1;i<=1;i++)rect(retro?0x33383a:chrome,0,y+i*.052,u*.931,.011,.052)
   }
   for(const i of sides){
    if(retro&&!low){
     for(const j of [.385,.667]){
      disc(chrome,j*i*W,y,.094,.058);disc(lens,j*i*W,y,.076,.064)
     }
    }else{
     const outer=i*w*.959,inner=i*w*(retro?.52:bmw?.536:audi?.618:.434)
     const p=Y-(sport?.119:.139),u=m==='golf6'?.083:.043
     const lamp=(c,x,d)=>face(c,point(inner,p-u*x,d),point(outer,p-.008*x,d),point(outer,p+.075*x,d),point(inner,p+.034*x,d))
     lamp(ink,1,.039);lamp(lens,.643,.058)
     if(!low){
      if(sport)face(lens,point(outer,p+.019,.068),[i*.709*W,deck(-L+.42)+.045,-L+.42],[i*.791*W,deck(-L+.394)+.061,-L+.394])
      rect(ink,i*.744*W,g+.159,.266,.132,.052)
      rect(sport?0x353536:lens,i*.764*W,g+.178,.105,.029,.069)
      if(bmw)for(const j of [.586,.737])disc(lens,i*j*W,p,.041,.071)
     }
    }
   }
  }else{
   const p=Y-(retro?.191:.147)
   if(m==='q8'||m==='huracan')rect(red,0,p,w*1.65,.037,.043)
   for(const i of sides){
    if(italia&&!low){
     disc(ink,i*.675,p,.124,.032);disc(red,i*.675,p,.103,.042);disc(0xff6030,i*.675,p,.049,.061)
    }else{
     const a=i*w*(retro?.504:m==='golf6'?.492:.389),b=i*w*.997
     face(red,point(a,p-.04,.05),point(b,p-.084,.05),point(b,p+.069,.05),point(a,p+.043,.05))
     if(!low){
      rect(0xff4b2f,(a+b)*.5,p+.019,abs(a-b)*.937,.036,.063)
      rect(chrome,b*.844,p-.041,.143,.031,.067)
     }
    }
    if(!low){
     for(let j=0;j<(big||sport?2:1);j++){
      const x=i*(.512+j*.114)
      disc(chrome,x,g+.073,.055,.046);disc(ink,x,g+.073,.045,.053)
     }
    }
   }
  }
  if(!low){
   const y=s<0?g+.263:Y-.297
   rect(ink,0,y,.486,.119,.072);rect(0xe8e3d6,0,y,.442,.097,.078)
   rect(blue,-.203,y,.032,.091,.082)
   for(let j=0;j<6;j++)rect(0x39404a,j*.049-.121,y,.02,.041,.086)
  }
 }
 for(const z of axles)for(const s of sides){
  const n=low?7:16,x=W-.039,rr=R*(retro?.568:sport||big?.773:.683)
  const point=(t,r,f=0)=>[s*(x+f),R-r*cos(t),z+r*sin(t)]
  const strip=(c,profile)=>grid(c,seq(n,t=>profile.map(([r,d])=>point(t*PI*2,r,d))))
  if(low){
   strip(rubber,[[R,-.183],[R,.009]])
   face(rubber,...seq(n,t=>point(t*PI*2,R,.008)).slice(0,n))
   face(chrome,...seq(n,t=>point(t*PI*2,rr,.012)).slice(0,n))
  }else{
   strip(rubber,[[R*.83,-.214],[R,-.178],[R,-.028],[R*.928,.003],[rr,.003]])
   strip(chrome,[[rr,.003],[rr-.015,.009],[rr-.017,-.042]])
   face(ink,...seq(n,t=>point(t*PI*2,rr,-.041)).slice(1))
   face(rubber,...seq(n,t=>point(t*PI*2,R*.83,-.21)).slice(1))
   face(0x575e64,...seq(10,t=>point(t*PI*2,rr*.748,-.031)).slice(1))
   const count=retro?9:audi?6:5
   for(let k=0;k<count;k++){
    const a=k*2*PI/count
    face(retro?chrome:alloy,point(a-.443,.038,.009),point(a-.072,rr-.008,.008),point(a+.084,rr-.008,.008),point(a+.437,.038,.009))
    if(!retro)face(0x747e83,point(a+.371,.043,.004),point(a+.079,rr-.008,.008),point(a+.18,rr-.017,-.003))
   }
   face(chrome,...seq(9,t=>point(t*2*PI,.056,.011)).slice(1))
  }
 }
 if(police){
  block(ink,0,H+.035,.15,1.094,.068,.234)
  for(const i of sides)block(i>0?0x1b59e1:0xec352a,i*.265,H+.096,.148,.494,.089,.164)
 }
 // Fit the end trim within the requested length, preserving the axle centres.
 for(const s of sides){
  let peak=L
  for(let k=2;k<pos.length;k+=3)peak=max(peak,s*pos[k])
  const start=s<0?-front+archR+.018:rear+archR+.018
  for(let k=2;k<pos.length;k+=3)if(s*pos[k]>start)pos[k]-=s*(peak-L)*clamp((s*pos[k]-start)/(peak-start))
 }
 const g0=new T.BufferGeometry()
 g0.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g0.setAttribute('color',new T.Float32BufferAttribute(cols,3))
 g0.setIndex(ids);g0.computeVertexNormals()
 const geo=g0.toNonIndexed();g0.dispose()
 geo.computeBoundingBox();geo.computeBoundingSphere()
 // Clear coat on close paint, one cheaper material on distance meshes.
 const base={vertexColors:true,roughness:.34,metalness:.32,envMapIntensity:1.08,side:T.DoubleSide}
 const finish=low?new T.MeshStandardMaterial(base):new T.MeshPhysicalMaterial({...base,clearcoat:.72,clearcoatRoughness:.15})
 const out=new T.Mesh(geo,finish)
 out.castShadow=!low;out.receiveShadow=true;out.name=model
 return out
}

// Kit cars (Blender car_ assets, three levels of detail) replace the coded
// shapes whenever the asset is in the build. lod: 0 near, 1 mid, 2 distant.
// The cooked fleet (fleet.js) holds the near level of all of them in one file.
export function vehicle(T,model,paint,low=false,lod=low?2:0){
 if(!lod&&useFleet(currentKit())&&hasFleet(model))return fleetCar(model,model==='police'?0xe9e9e8:paint??0x747e84)
 if(hasCar(model))try{
  return kitCar(model,model==='police'?0xe9e9e8:paint??0x747e84,lod)
 }catch(e){console.error('[vehicles] kit car failed',model,e)}
 return legacyVehicle(T,model,paint,low||lod>1)
}
