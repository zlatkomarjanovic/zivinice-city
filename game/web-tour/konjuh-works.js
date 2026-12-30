// Same hall frames as konjuh.py and konjuh.js (world metres). The structural
// sequence, machinery and stock levels are illustrative, not dated surveys.
// Konjuh/konjd0.jpg shows the pair of painted silos and overhead trunking.
// The modern aerial and the existing site model show their cleared footings.
const plan=[
 // way suffix, centre x/z, bearing, width, length, bays, eave, start, finish
 [704,-421.7225,-423.2925,-.5898,20.7819,164,1,7.5,-.055,.305],
 [705,-517.175,-502.015,-.5899,39.822,60.9617,2,7.5,.135,.408],
 [706,-478.94,-443.0625,-.5829,39.6679,67.9766,2,7.5,.065,.355],
 [707,-431.275,-372.635,-.6,39.6736,90.6639,2,7.5,.014,.326],
 [708,-464.7625,-352.9375,-.5861,21.6503,90.996,1,7.5,.18,.475],
 [712,-347.865,-241.5975,-.5981,25.3559,48.3918,1,6.1,.085,.38],
 [719,-305.4725,-290.6175,-.5922,24.4983,32.3365,1,7.8,.157,.43],
 [721,-348.8725,-362.93,-.5923,15.6731,116.9152,1,6.8,-.085,.24]
]

export function konjuhWorks(T,scene,ground){
 if(scene.userData.konjuhWorks)return scene.userData.konjuhWorks
 const {sin,cos,PI,hypot,ceil,max,min,abs}=Math
 const root=new T.Group(),dummy=new T.Object3D(),color=new T.Color()
 root.name='Konjuh · od montaže do zatvaranja'
 const unit=new T.BoxGeometry(),drum=new T.CylinderGeometry(1,1,1,16)
 const finish=new T.MeshStandardMaterial({roughness:.79,metalness:.09})
 const phases=[],gates=[],roofs=new Map()
 const steel=0x455453,brick=0xbf7351,primer=0x92472e,amber=0xe9a335,pale=0xcac3ac,glass=0x456268
 const timber=[0xb67c49,0xe3b979,0xbd8e60,0xd7a162]
 let seed=46029
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 function frame(x,z,r){
  const c=cos(r),s=sin(r),base=ground(x,z)
  return {x,z,r,base,at:(u,v)=>[x+c*u-s*v,z+s*u+c*v],local:(a,b)=>[(a-x)*c+(b-z)*s,(b-z)*c-(a-x)*s]}
 }
 // Every batch is sorted in installation order. Scrubbing changes an
 // instance count, never the geometry or the renderer's culling flags.
 function batch(F,name,until=2,geo=unit){
  const rows=[]
  function add(t,u,y,v,w,h,d,tint,roll=0,pitch=0,yaw=0){
   dummy.position.set(u,y,v)
   dummy.rotation.set(pitch,yaw,roll,'YXZ')
   dummy.scale.set(w,h,d);dummy.updateMatrix()
   rows.push([t,dummy.matrix.clone(),tint])
  }
  function pack(){
   rows.sort((a,b)=>a[0]-b[0])
   const mesh=new T.InstancedMesh(geo,finish,rows.length)
   mesh.name='Konjuh · '+name
   mesh.position.set(F.x,F.base,F.z);mesh.rotation.y=-F.r
   rows.forEach(([,matrix,tint],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color.setHex(tint))})
   mesh.castShadow=mesh.receiveShadow=true
   mesh.computeBoundingSphere()
   phases.push({mesh,until,steps:rows.map(row=>row[0])})
   root.add(mesh)
   return mesh
  }
  return {add,pack}
 }
 function deck(F,u,v){return ground(...F.at(u,v))-F.base+.17}
 function stock(add,t,u,y,v,count){
  for(let i=0;i<count;i++){
   for(const a of [-1.77,1.77])add(t,u,y+.08+i*.415,v+a,1.85,.15,.19,0x655039)
   add(t,u,y+.28+i*.415,v,1.7,.28,4.85,timber[i%4])
  }
  for(const a of [-1.46,1.46])add(t,u,y+.415*count/2,v+a,1.76,.415*count+.02,.072,steel)
 }
 // Each surveyed hall has independent detail, roof and Blender material
 // chunks. Require the entire chunk to fit, so shared roads, nearby homes,
 // pipes and the tower do not disappear with a shell.
 function existing(F,w,d,h,id,end){
  const members=[]
  function shell(m){
   const g=m.geometry,b=g?.boundingSphere
   if(!m.isMesh||m.isInstancedMesh||typeof m.userData.south!=='boolean'||!b||
      hypot(b.center.x-F.x,b.center.z-F.z)>hypot(w,d)/2+1)return false
   const p=g.attributes.position
   let top=-Infinity
   for(let k=0;k<p.count;k++){
    const [u,v]=F.local(p.getX(k),p.getZ(k))
    if(abs(u)>w/2+.6||abs(v)>d/2+.7)return false
    top=max(top,p.getY(k)-F.base)
   }
   return top>=h-1&&top<h+3.6
  }
  for(const m of scene.children){
   const skin=m.name==='Konjuh · krov '+id,details=m.name==='Konjuh · hala '+id
   if(skin&&m.material?.color)roofs.set(m.material,m.material.color.clone())
   if(skin||details||shell(m))m.traverse(o=>{if(o.isMesh)members.push([o,o.layers.mask])})
  }
  gates.push({members,end,hidden:false})
 }
 const yard=frame(-411.37,-452.67,-.594)
 const scars=batch(yard,'zapuštena dvorišta'),scrub=batch(yard,'samoniklo raslinje',2,new T.IcosahedronGeometry(1,0))
 for(const [key,x,z,r,w,d,n,h,start,end] of plan){
  const F=frame(x,z,r),id=944706000+key
  existing(F,w,d,h,id,end)
  const erection=batch(F,'montaža hale '+id,end),put=erection.add
  const ageing=batch(F,'istrošen lim '+id),mark=ageing.add
  const clock=f=>start+(end-start)*f,bays=ceil(d/10),spacing=d/bays
  const span=w/n,half=span/2,vault=key<=708
  const rise=t=>h+(vault?2.42*(1-t*t):2.65*(1-abs(t)))
  put(clock(0),0,-.24,0,w+.24,.77,d+.24,0xaaa28f)
  for(let j=0;j<=bays;j++){
   const v=(j/bays-.5)*(d-.36),f=j/bays
   for(let k=0;k<=n;k++){
    const u=k*span-w/2
    put(clock(.035+.12*f),u,.29,v,1.15,.46,1.2,0x8b8475)
    put(clock(.105+.26*f),u,h/2,v,.34,h,.39,0xb6b5a9)
    if(j<bays)put(clock(.37+.2*f),u,h-.1,v+spacing/2,.26,.32,spacing,steel)
   }
   for(let k=0;k<n;k++){
    const u=(k+.5)*span-w/2,time=clock(.25+.31*f)
    put(time,u,h-.34,v,span,.24,.25,primer)
    const segments=vault?8:2
    for(let q=0;q<segments;q++){
     const a=2*q/segments-1,b=2*(q+1)/segments-1,mid=u+half*(a+b)/2
     const A=rise(a),B=rise(b),len=hypot(B-A,half*(b-a)),angle=Math.atan2(B-A,half*(b-a))
     put(time,mid,(A+B)/2,v,len+.035,.21,.22,steel,angle)
     if(vault&&q%2===0)put(time,mid,(A+B)/4+h/2-.17,v,.13,(A+B)/2-h+.34,.13,primer)
     if(j<bays){
      put(clock(.71+.24*f+.032*k),mid,(A+B)/2+.096,v+spacing/2,len+.04,.12,spacing+.03,0x9fa9a5,angle)
      // Local replacement sheets, oxidation and patched skylight surrounds.
      // The short facets follow the same vault equation as the zinc skin.
      if(rnd()<.29){
       const t=.64+.35*rnd(),length=spacing*(.42+.44*rnd())
       mark(t,mid,(A+B)/2+.164,v+spacing/2,len-.09,.047,length,[0x755144,0x826c5c,0x65706a,0x916451][(j+q+k)%4],angle)
      }
     }
    }
    if(j>=bays)continue
    const b=v+spacing/2
    // Parallel roller feed beds, cutter housing, bin and extraction riser.
    const install=clock(.36+.26*f),a=u+2.54
    put(install,a,.81,b,1.95,.27,spacing-.43,0x3c4947)
    for(let m=0;m<6;m++)put(install,a,.994,b+(m-2.5)*(spacing-.9)/6,1.84,.104,.34,0xbbc1b5)
    put(install,a-2.2,.94,b,2.32,1.66,2.37,0x3a746c)
    put(install,a-1.7,1.99,b,3.32,.57,1.06,amber)
    put(install,a-2.35,3.54,b,.48,2.7,.48,0x999e96)
    put(install,a-2.35,5,b,.66,.61,spacing+.02,0x899294)
    if(j%2===0)stock(put,install,u-4.5,.155,b,3)
   }
   if(j<bays)for(const side of [-1,1]){
    const pos=side*w/2,b=v+spacing/2
    put(clock(.51+.28*f),pos,2.21,b,.24,4.23,spacing-.34,brick)
    put(clock(.62+.23*f),pos,h-1.84,b,.16,2.32,spacing-.31,glass)
    for(let k=0;k<4;k++)put(clock(.62+.23*f),pos,h-1.84,b+(k-1.5)*spacing/4,.23,2.35,.083,pale)
    if(rnd()<.46){
     const t=.71+rnd()*.27
     mark(t,pos+side*.19,h-2,b,.063,1.54,1.31,0x20282a)
     mark(t,pos+side*.24,h-2,b,.097,.25,1.84,0x786049,0,.63)
    }
   }
  }
  erection.pack();ageing.pack()
 }
 // The service aisle on the tower side of 704 is only 6.75 m wide.
 // Keep the centre open. A travelling portal lifts roof members above
 // the concrete columns and then leaves before the roof is complete.
 const crane=batch(yard,'montažni portal',.284),hoist=crane.add
 for(const side of [-1,1]){
  const u=-25+side*12.46
  for(const a of [-2.15,2.15]){
   hoist(0,u,.53,a,1.42,.8,1.12,steel)
   hoist(0,u,7.84,a/2,.46,14.55,.56,amber,0,-a/14.55)
  }
  hoist(0,u,1.24,0,.64,.57,5.72,amber)
  hoist(0,u,14.71,0,1.24,1.33,2,steel)
 }
 for(const s of [-1,1]){
  hoist(0,-25,15.51,s*.64,26.4,.62,.32,amber)
  for(let j=0;j<13;j++)hoist(0,-37+j*2,16.12,s*.64,2.19,.15,.13,amber,j%2?.46:-.46)
  hoist(0,-25,16.61,s*.64,26.4,.16,.17,amber)
  hoist(0,-25+5*s,12.83,0,.06,3.86,.06,steel)
 }
 hoist(0,-25,10.94,0,19.85,.34,.43,primer)
 hoist(0,-14.91,14.09,0,1.53,2.03,1.95,amber)
 hoist(0,-14.91,14.39,0,1.65,1.02,2.04,glass)
 const portal=crane.pack()
 // The original footings are centred at (-402,-308) and (-393,-309).
 const silo=frame(-397.8,-308.85,-.11),bins=batch(silo,'spremnici piljevine',.922,drum)
 const link=batch(silo,'cjevovodi i servisna galerija',.922)
 for(const side of [-1,1]){
  const u=side*4.56,y=deck(silo,u,0)
  for(let j=0;j<9;j++){
   const t=.27+j*.014
   bins.add(t,u,y+1.14+j*2.13,0,3.16,2.13,3.16,j%2?0xb35030:0xad4627)
   bins.add(t,u,y+2.2+j*2.13,0,3.26,.14,3.26,primer)
  }
  bins.add(.395,u,y+19.43,0,3.31,.42,3.31,0x753b2d)
  bins.add(.401,u,y+20.11,0,1.14,1.02,1.14,0x994334)
  for(const a of [-.36,.36])link.add(.406,u+a,y+10,3.27,.09,20,.09,steel)
  for(let j=0;j<37;j++)link.add(.406,u,y+.38+j*.53,3.27,.79,.063,.1,pale)
  link.add(.408,u,y+20.38,0,.49,.49,5.63,steel)
 }
 for(const z of [-.85,.85])link.add(.416,0,15,z,12,.89,.21,steel)
 for(let j=0;j<12;j++)link.add(.416,-5.5+j,15.52,0,.7,.16,1.89,pale)
 // Trunk lines run above the service court. Rise from the actual hall
 // roof height to a discharge head on each bin, with independent hangers.
 for(const [u,v,target] of [[-13,-28,-4.56],[5,-37,4.56]]){
  const y=ground(...silo.at(u,v))-silo.base+10.86
  const top=deck(silo,target,0)+20.42
  const dx=target-u,dz=-v,L=hypot(dx,dz),pitch=-Math.atan2(top-y,L),yaw=Math.atan2(dx,dz)
  const place=(a,h,w,d,col)=>link.add(.435,u+a*dx,y+(top-y)*a,v+a*dz,w,h,d,col,0,pitch,yaw)
  place(.5,.55,.66,hypot(L,top-y),0xa0a49b)
  for(let j=1;j<11;j++)place(j/11,.63,.77,.13,steel)
  link.add(.435,u,y-1.35,v,1.63,2.7,1.81,0x737b77)
  const a=.43,x=u+a*dx,z=v+a*dz,base=deck(silo,x,z),H=y+a*(top-y)-base
  for(const side of [-1,1])link.add(.435,x+side*.84,base+H/2,z,.2,H,.2,steel)
  link.add(.435,x,base+H-.41,z,2.1,.33,.6,primer)
 }
 bins.pack();link.pack()
 const stacks=batch(yard,'sortirana građa',.759),late=batch(yard,'preostala građa',.87)
 for(const side of [-1,1])for(let j=0;j<8;j++){
  const u=side===1?-12.19:-38.43,v=27+j*8.5
  stock(j%4===1?late.add:stacks.add,.23+j*.026,u,deck(yard,u,v),v,2+j%5)
 }
 stacks.pack();late.pack()
 // Loaded flatbed follows the surveying frame without entering the
 // tower footing. The wheels and cab translate together when reversing.
 const body=batch(yard,'otprema namještaja',.753),wheels=batch(yard,'točkovi',.753,drum)
 const truck=(x,y,z,w,h,d,col)=>body.add(.372,x,y,z,w,h,d,col)
 truck(0,.79,0,2.5,.36,8.69,steel)
 truck(0,1.92,3.1,2.46,2.06,2.27,0xad3e28)
 truck(0,2.44,3.23,2.53,.79,2.14,0x233c41)
 truck(0,2.97,3.1,2.59,.18,2.42,0xe6d8b5)
 truck(0,1.34,4.26,1.76,.56,.13,steel)
 for(const side of [-1,1]){
  truck(.95*side,1.18,4.348,.39,.23,.115,0xffdeb1)
  for(const z of [-3.22,-2.07,3.02])wheels.add(.372,1.12*side,.51,z,.509,.36,.509,0x302e2b,PI/2)
 }
 stock(body.add,.372,0,1.01,-1.12,4)
 const moving=[body.pack(),wheels.pack()]
 // Grass and scrub reclaim the loading margins after cargo disappears.
 for(let i=0;i<82;i++){
  const u=[-13.56,-36.9,-40.18,-82.1][i%4]+(rnd()-.5)*.84
  const v=-58+154*rnd(),y=deck(yard,u,v),t=.78+rnd()*.21
  const size=.36+1.02*rnd()
  for(let k=0;k<3;k++)scrub.add(t,u+rnd()*.65,y+size*.41,v+rnd()*1.6,size*.78,size*(.58+.52*rnd()),size,[0x52603a,0x686b3a,0x78804b][k],rnd(),rnd())
  for(let j=0;j<4;j++)scars.add(t,u+rnd(),y+.21,v+rnd()*2,.064,.59,.094,0x948447,rnd()-.5,rnd()-.5)
 }
 scrub.pack();scars.pack()
 // The two remnant slabs are 944706714 and 717 in konjuh.py.
 // The six storage plots farther southeast interpret the 2021 project,
 // cadastral areas 1355/8-13 (1395, 1113, 823, 702, 930, 615 m²).
 // https://gradzivinice.ba/wp-content/uploads/2021/10/UP-Konjuh-%C5%BDivinica-text.pdf
 // Exact surveyed outlines and removal dates are unknown. Retain the
 // operating sheds, boiler and chimney seen in the July 2026 aerial.
 const south=[
  [-2,308,23,124,.125,.363,.817,.91],
  [-106,145,37,37,.19,.304,.766,.821],
  [-27,416,25,55.8,.08,.215,.853,.908],
  [-69,380,21,53,.162,.254,.781,.85],
  [-68,446,19,43.32,.201,.28,.811,.884],
  [-113,397,18,39,.235,.316,.765,.813],
  [-27,495,20,46.5,.268,.384,.799,.861],
  [-74,526,15,41,.306,.426,.861,.914]
 ]
 const debris=batch(yard,'uklanjanje i odvoz šuta',.914,new T.IcosahedronGeometry(1,0))
 const loads=batch(yard,'otprema uz prugu',.754)
 const road=batch(yard,'servisni put i utovar',.916)
 for(let j=0;j<24;j++){
  const u=-47,v=291+j*11
  road.add(.08+j*.004,u,deck(yard,u,v)-.27,v,7,.56,11.02,0x968e7e)
  if(j%3!==1)stock(loads.add,.3+j*.004,u-6,deck(yard,u-6,v),v,3)
 }
 road.pack()
 for(const [i,[a,b,w,d,start,end,strip,gone]] of south.entries()){
  const F=frame(...yard.at(a,b),yard.r)
  // Each layer carries its own assembly times. Working from cladding to
  // steel, then concrete, leaves a frame that can also be rebuilt in reverse.
  const lot=batch(F,'skladište '+(i+1),gone),put=lot.add
  const bays=ceil(d/8),step=d/bays,h=i===1?8.25:6.75
  const n=w>30?2:1,span=w/n
  for(let j=0;j<bays;j++){
   const v=-d/2+(j+.5)*step,f=j/bays,base=deck(F,0,v)
   put(.12*f,0,base-.52,v,w+.36,1.26,step+.02,0xb5aea4)
   for(let k=0;k<=n;k++){
    const u=k*span-w/2
    for(let l=0;l<=(j===bays-1?1:0);l++)put(.13+.21*f,u,base+h/2,v+(l-.5)*step,.43,h,.42,steel)
    if(k!==0&&k!==n)continue
    const sign=k?1:-1
    if(j%4===1){
     put(.4+.18*f,u,base+2.12,v,.22,4.24,step,0x454d49)
     for(const dy of [1,2,3,4])put(.4+.18*f,u+sign*.11,base+dy,v,.07,.067,step,0x919994)
    }else put(.4+.18*f,u,base+2.12,v,.28,4.24,step,i%2?0xb98568:brick)
    put(.61+.14*f,u,base+(h+4.24)/2,v,.17,h-4.24,step,glass)
    for(const dv of [-.35,0,.35])put(.61+.14*f,u+sign*.09,base+(h+4.24)/2,v+dv*step,.1,h-4.24,.107,pale)
   }
   for(let k=0;k<n;k++){
    const u=(k+.5)*span-w/2,angle=Math.atan2(2.2,span/2)
    put(.35+.03*f,u,base+h-.16,v-step*.48,span,.3,.29,primer)
    for(const side of [-1,1]){
     const mid=u+side*span/4
     put(.35+.03*f,mid,base+h+1.1,v-step*.47,hypot(span/2,2.2),.23,.24,steel,-side*angle)
     put(.78+.21*f,mid,base+h+1.23,v,hypot(span/2,2.2)+.39,.16,step+.05,j%3===1?0x898f8e:0x9c9f9d,-side*angle)
     put(.78+.21*f,u+side*1.24,base+h+2.53-1.24*Math.tan(angle),v,1.25,.15,step-.4,0xcad6cb,-side*angle)
    }
   }
   if(j===0||j===bays-1){
    const z=(j===0?-1:1)*d/2
    put(.5,0,base+h/2,z,w,h,.29,0xbb896d)
    for(let k=0;k<n;k++)for(let l=-4;l<=4;l++){
     const rise=2.2*(1-abs(l)/4.5)
     put(.603,(k+.5+l/9)*span-w/2,base+h+rise/2,z,span/9,rise,.26,0x71483b)
    }
   }
   const u=a+w/2-2,z=b+v
   for(let k=0;k<8;k++){
    const x=u-4*rnd(),y=z+step*(rnd()-.5)
    debris.add(strip+(gone-strip)*(.08+.63*(1-f)),x,deck(yard,x,y)+.21,y,.4+rnd(),.21+rnd()*.64,.8+rnd(),[0xa89c90,0xad775c,0x7d786d][k%3],rnd(),rnd())
   }
  }
  lot.pack()
  phases.at(-1).clock=t=>min((t-start)/(end-start),(gone-t)/(gone-strip))
 }
 loads.pack();debris.pack()
 // Active machinery moves along the edge of the long remnant, inside
 // the clearing. No automatic simulation runs outside a scrub.
 const excavator=batch(yard,'uklanjanje krova',.91)
 const arm=(x,y,z,w,h,d,col,p=0)=>excavator.add(.817,x,y,z,w,h,d,col,0,p)
 for(const x of [-1.2,1.2])arm(x,.5,0,.7,.86,4.64,0x292825)
 arm(0,1.2,0,2.93,.77,3.46,amber)
 arm(-.68,2.28,-.54,1.28,1.57,1.94,0x3e5155)
 arm(-.68,3.1,-.54,1.36,.15,2.14,amber)
 arm(.52,3.83,2.66,.71,.71,6.98,amber,-.79)
 arm(.52,4.76,6.42,.53,.53,4.17,amber,.88)
 arm(.52,2.88,8.19,1.33,1.44,1.56,steel)
 const digger=excavator.pack()
 // PU Zivinice, cornerstone 27 April 2026. Ground and upper floor over a
 // basement. Show construction only. Footprint and crane are estimates.
 // https://www.tk.gov.ba/index.php/clanak/svecano-polozen-kamen-temeljac-za-izgradnju-novog-objekta-policijske-uprave-zivinice
 const office=frame(...yard.at(-27,416),yard.r),build=batch(office,'gradilište Policijske uprave'),add=build.add
 add(.916,0,-.32,0,41,1.16,50,0x957f62)
 add(.923,0,.32,0,24.6,.39,34.8,0xb8b2a5)
 for(let level=0;level<2;level++){
  const start=.928+level*.035,y=.52+level*3.83
  for(let k=0;k<=6;k++){
   const z=(k-3)*5.55,t=start+.013*k/6
   for(let j=-2;j<=2;j++)add(t,5.84*j,y+1.8,z,.49,3.6,.49,0xc7c6bc)
   add(t+.007,0,y+3.44,z,23.83,.32,.44,0xbcbcb5)
   if(k===6)continue
   add(t+.021,0,y+3.715,z+2.775,24,.23,5.55,0xada79d)
   if(level===0&&k!==3)for(const side of [-1,1]){
    add(t+.036,side*11.65,y+.57,z+2.775,.27,1.14,5.13,0xc06d42)
    add(t+.038,side*11.65,y+2.19,z+.82,.27,2.12,1.22,0xbd6337)
   }
  }
 }
 for(const side of [-1,1])for(let j=0;j<10;j++){
  if(side===1&&j===5)continue
  add(.918,side*20,.96,(j-4.5)*4.82,.12,1.89,4.75,0x708590)
 }
 add(.92,14,1.77,-20,8.6,3,3.65,0xe0dbca)
 for(let j=0;j<12;j++){
  add(.925,-16,.82+j*1.74,0,1.42,.18,1.42,amber)
  for(const side of [-1,1])add(.925,-16+side*.58,1.56+j*1.74,0,.18,1.79,.65,amber)
 }
 add(.926,-6,21,0,36,.9,1.26,amber)
 add(.926,-22,20,0,4,1.8,2.1,0x74736d)
 add(.926,4,16.8,0,.09,8.44,.09,steel)
 add(.926,4,12.44,0,2.3,.43,2.8,0xb8aea1)
 build.pack()
 scene.add(root);root.visible=false
 const clamp=x=>max(0,min(1,x))
 const update=progress=>{
  const active=Number.isFinite(progress),t=active?clamp(progress):1
  if(!active&&!root.visible)return
  root.visible=active
  for(const gate of gates){
   const hide=t<gate.end
   if(gate.hidden===hide)continue
   gate.hidden=hide
   scene.userData.millShadows=true
   for(const [mesh,mask] of gate.members)mesh.layers.mask=hide?0:mask
  }
  for(const [material,base] of roofs){
   material.color.copy(base)
   if(active)material.color.multiplyScalar(1.18-.49*clamp((t-.59)/.39))
  }
  if(!active)return
  for(const {mesh,until,steps,clock} of phases){
   const progress=clock?clock(t):t
   mesh.visible=progress>=steps[0]&&t<until
   if(!mesh.visible)continue
   let lo=0,hi=steps.length
   while(lo<hi){
    const mid=(lo+hi)>>1
    if(steps[mid]<=progress)lo=mid+1
    else hi=mid
   }
   mesh.count=lo
  }
  if(digger.visible){
   const fraction=clamp((t-.817)/.093)
   const [dx,dz]=yard.at(-19.36,365-115*fraction)
   digger.position.set(dx,ground(dx,dz)+.13,dz)
   digger.rotation.y=PI/2-yard.r+.22*sin(32*PI*fraction)
  }
  const v=-58+151*clamp((t-.032)/.25)
  const [x,z]=yard.at(0,v)
  portal.position.set(x,ground(...yard.at(-25,v))+.14,z)
  // The southwest guy anchor lies at (-8.63,4.21) in this frame.
  // Steer around its concrete base, then straighten before the timber.
  const distance=-51+136*clamp((t-.372)/.381)
  const side=v=>{const f=clamp((abs(v-4)-6)/12);return -11.24+1.86*f*f*(3-2*f)}
  const [a,b]=yard.at(side(distance),distance)
  const heading=Math.atan2(side(distance+.5)-side(distance-.5),1)-yard.r
  for(const mesh of moving){
   mesh.position.set(a,ground(a,b)+.1,b)
   mesh.rotation.y=heading
  }
 }
 scene.userData.konjuhWorks=update
 return update
}
