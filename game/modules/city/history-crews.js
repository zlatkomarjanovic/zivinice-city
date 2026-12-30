// Temporary site crews. All paths are in the same metre coordinates as the
// structure, and all staging and gait are pure functions of time.
const {sin,cos,PI,sqrt,hypot,atan2,min,max,floor}=Math
const sat=t=>min(1,max(0,t))
function smooth(t){t=sat(t);return t*t*(3-2*t)}
const sides=[-1,1]

function assignments(id,frames){
 const routes=[]
 function route(f,job,from,to,u,v,X,Z,h=null){
  const [x,z]=f.point(u,v),[a,b]=f.point(X,Z)
  const length=hypot(X-u,Z-v),n=Math.ceil(length/.42),levels=[]
  for(let i=0;i<=n;i++){
   const U=u+(X-u)*i/n,V=v+(Z-v)*i/n
   const ground=f.height(U,V)
   levels.push(f.datum+(typeof h==='function'?h(U,V,ground):h??ground+(id==='konjuh'||id==='kugla'?.012:.153)))
  }
  routes.push({job,from,to,x,z,dx:a-x,dz:b-z,length,heading:atan2(a-x,b-z),levels})
 }
 const f=frames[0]
 function hall(g,start,duration,x,z,w,top){
  const at=t=>start+duration*t
  const store=x-w*.31
  route(g,'brick',start,at(.79),store,z+3.91,x-.72,z+2.1)
  route(g,'barrow',start,at(.96),x+w*.41,z+4.28,x+1.98,z+1.89)
  route(g,'hammer',at(.03),at(.995),x+w*.38,z+1.89,x+w*.31,z+1.71)
  const n=max(2,Math.ceil(w/3.1)),step=w/n,m=max(1,Math.round((top-.18)/2.25))
  for(let j=0;j<m;j+=2){
   const U=x-w*.5+(j%4?1:n-2)*step
   route(g,'hammer',at(.048+.63*j/m),at(.972),U+.38,z+.98,U+step-1.29,z+.98,.18+(top-.18)*(j+1)/m-.787)
  }
 }
 switch(id){
  case 'dzamija':{
   const apron=(u,v,y)=>max(.15,y+.15)
   route(f,'brick',0,.426,-9.02,-10.79,-9.24,-13.86,apron)
   route(f,'timber',0,.642,9.04,-10.79,9.14,-13.98,apron)
   route(f,'hammer',0,.41,-10.32,-4.56,-10.05,-2.08,apron)
   route(f,'barrow',0,.994,-13.64,-17.33,-10.24,-16.15,apron)
   route(f,'barrow',.09,.964,13.72,-16.8,10.37,-15.41,apron)
   route(f,'hammer',.332,.82,-4.684,-21.89,-3.854,-21.89,2.23+3*2.4025-.787)
   route(f,'hammer',.447,.82,3.04,-21.89,3.776,-21.89,2.23+4*2.4025-.787)
   for(const k of sides){
    const u=k*15.55
    route(f,'hammer',.31,.677,u-1.989,-2.91,u-1.298,-2.91,.17+3*(14.32-.17)/6-.787)
    route(f,'timber',.69,1,k*12.49,-11.71,k*14.74,-3.68,apron)
    route(f,'hammer',.82,1,k*3.88,-17.97,k*3.88,-15.68,3.89)
   }
   hall(frames[1],.033,.68,-23.7,14,21.4,6.39)
   const court=(u,v,y)=>{
    const t=sat((-(u+v)*Math.SQRT1_2-24.6)/4.05)
    return (1-t)*apron(u,v,y)+t*(y+.247)
   }
   route(frames[1],'barrow',.399,.646,-16.87,-20.13,-20.65,-21.25,court)
   route(frames[1],'timber',.619,.807,-24.05,-14.86,-24.41,-18.48,court)
   route(frames[1],'hammer',.824,.918,-22.72,-20.52,-23.06,-20.86,(u,v,y)=>y+.284)
   break
  }
  case 'gradska':
   hall(f,.06,.825,0,1.94,10.39,13.21)
   route(f,'timber',0,1,-22.6,2.73,-15.12,.92)
   route(f,'barrow',.203,.966,21.03,2.8,14.55,1.64)
   break
  case 'prva':
   hall(f,0,.23,-5.15,19,10.3,6.77)
   hall(f,.154,.21,3.35,29.4,27.3,6.77)
   hall(f,.33,.444,20.4,0,40.8,9.57)
   hall(f,.764,.22,71.45,8.6,16.9,6.5)
   break
  case 'druga':
   hall(f,0,.52,-12,8,32,9.93)
   route(f,'timber',.402,.646,5.7,8.93,12.15,7.15)
   hall(f,.6,.389,24.95,11.9,21.91,6.43)
   break
  case 'gimnazija':
  case 'mjesovita':
   route(f,'barrow',0,.201,-9.7,-19.62,1.81,-18.49)
   hall(f,.068,.117,2.5,18,38.6,9.99)
   hall(frames[1],.21,.771,0,6.895,37.25,9.99)
   break
  case 'kapelica':
   route(f,'brick',0,.384,-3.98,3.41,-2.34,.24)
   route(f,'hammer',.048,.646,-1.38,-3.18,-1.171,-3.18,1.448)
   route(f,'timber',.264,.97,4.63,-2.79,2.36,1.95)
   route(f,'hammer',.53,1,1.72,3.45,1.61,3.35)
   break
  case 'crkva':
   route(f,'barrow',0,.58,12.98,1.63,10.93,8.2)
   route(f,'brick',0,.535,8.38,14.55,5.61,11.89)
   route(f,'hammer',.18,.54,-8.92,10.67,-8.061,10.67,.11+2*(6.84-.11)/3-.787)
   route(f,'timber',.46,1,-6.56,15.27,-10.28,14.66)
   route(f,'hammer',.65,.919,-14.38,14.65,-14.242,14.65,.49+3*(20.07-.49)/9-.787)
   break
  case 'kugla':
   route(f,'barrow',0,.699,-6.75,4.26,-2.67,2.51)
   route(f,'hammer',0,.971,1.36,1.38,.23,1.39,.38)
   route(f,'timber',.17,1,8.21,6.64,3.19,1.66)
   route(f,'hammer',.448,.931,1.11,2.08,-.28,2.08,26.486)
   break
  case 'bulevar':
   for(let i=0;i<5;i++){
    const u=7+19*i,t=.17*i
    const level=(x,z,h)=>h+(i<2?.332:.371)
    route(f,'barrow',t,t+.302,u-4,-1.36,u+6.03,-1.36,level)
    route(f,'hammer',t,t+.32,u+3.76,1.72,u+6.07,1.72,level)
   }
   break
  case 'konjuh':
   for(const [t,end,u,v] of [[0,.18,24,-21],[.073,.253,42,14],[.178,.338,71,43],[.286,.477,4,-45],[.361,.529,61,-45],[.422,.61,95,-15],[.51,.712,-83,-21],[.574,.782,-221,45],[.638,.814,-144,46],[.684,.859,-83,46],[.75,.93,-77,76],[.812,1,179,-47]]){
    const k=v<0?-1:1
    route(f,'timber',t,end,u-7,v+k*2.7,u-1,v+k*1.62)
    route(f,'barrow',t,end,u+8,v+k*3.7,u+1,v+k*2.21)
    route(f,'hammer',t,end,u+4,v+k*.93,u+6,v+k*.93)
   }
   break
 }
 return routes
}

const iron=0x43494a,boot=0x30281f,strip=0xe8e5c9
export function siteCrews(T,root,id,frames){
 const routes=assignments(id,frames)
 const surface=new T.MeshStandardMaterial({roughness:.78,metalness:.035})
 const contact=new T.MeshBasicMaterial({color:0x382d22,transparent:true,opacity:.27,depthWrite:false})
 const all=[],capacity=16
 function batch(geometry,size,name,material=surface){
  const m=new T.InstancedMesh(geometry,material,size*capacity)
  m.name='Gradilište · '+name
  m.count=0;m.frustumCulled=false;m.receiveShadow=material===surface
  m.instanceMatrix.setUsage(T.DynamicDrawUsage)
  // Keep the prelinked program's USE_INSTANCING_COLOR on the first shift.
  if(material===surface){
   m.setColorAt(0,new T.Color(0xffffff))
   m.instanceColor.setUsage(T.DynamicDrawUsage)
  }
  root.add(m);all.push(m)
  return m
 }
 const box=batch(new T.BoxGeometry(),28,'oprema')
 const oval=batch(new T.SphereGeometry(.5,10,7),18,'radnici')
 const tube=batch(new T.CylinderGeometry(.5,.5,1,9),20,'zglobovi')
 const shade=batch(new T.CircleGeometry(.5,10).rotateX(-PI/2),3,'kontakt',contact)
 const base=new T.Matrix4(),world=new T.Matrix4(),p=new T.Object3D(),color=new T.Color()
 const v=new T.Vector3(),up=new T.Vector3(0,1,0)
 function draw(m,c){
  p.updateMatrix()
  m.setMatrixAt(m.count,world.multiplyMatrices(base,p.matrix))
  if(m!==shade)m.setColorAt(m.count,color.setHex(c))
  m.count++
 }
 function solid(m,c,x,y,z,w,h,d,r=0,a=0){
  p.position.set(x,y,z);p.rotation.set(r,a,0,'YXZ');p.scale.set(w,h,d)
  draw(m,c)
 }
 function link(c,x,y,z,X,Y,Z,w){
  v.set(X-x,Y-y,Z-z)
  p.position.set((x+X)/2,(y+Y)/2,(z+Z)/2)
  p.scale.set(w,v.length()+w*.28,w)
  p.quaternion.setFromUnitVectors(up,v.normalize())
  draw(tube,c)
 }

 function actor(path,index,seconds,phase){
  const {job,length,heading,levels,x,z,dx,dz,from,to}=path
  const fixing=job==='hammer',cart=job==='barrow'
  const pace=cart?1.12:fixing?.83:1.28
  const leg=length/pace,load=1.52,work=fixing?3.62:1.63
  const loop=2*leg+load+work
  const t=(seconds+index*3.418)%loop
  const out=sat((t-load)/leg),arrive=t-load-leg,back=sat((arrive-work)/leg)
  let along=out-back,angle=heading+PI*(smooth((arrive-work+.62)/.62)+smooth((t-load+.51)/.51)-1)
  // Stagger the last trip. Workers bring their tools back to their source.
  const retreat=smooth((phase-from)/(to-from)*13-12)
  along*=1-retreat
  angle+=(heading+PI-angle)*retreat
  const steps=levels.length-1,a=along*steps,j=min(floor(a),steps-1)
  const level=levels[j]+(levels[j+1]-levels[j])*(a-j)
  // Prepare material on fixed trestles. At the end of the forward trip
  // the hammer head lands on the board and the load is set on a pallet.
  if(fixing){
   base.makeRotationY(heading).setPosition(x+dx,levels[steps],z+dz)
   for(const k of sides){
    solid(box,0x75513b,.068+k*.212,.378,1.002,.078,.753,.274)
    solid(box,0x5b4633,.068+k*.212,.041,1.002,.134,.078,.436)
   }
   solid(box,0xa1794d,.068,.756,1.002,.616,.078,.419)
   solid(box,0xc59456,.068,.824,1.002,.665,.069,.199)
  }else if(!cart){
   base.makeRotationY(heading).setPosition(x+dx,levels[steps],z+dz)
   for(const k of sides)solid(box,0x976a49,k*.281,.076,.678,.119,.151,.684)
   solid(box,0xbf965e,0,.171,.678,.863,.061,.694)
   if(job==='timber'){
    for(let i=0;i<3;i++)solid(box,0xc48c52,0,.238+i*.068,.674,1.264,.064,.258)
   }else for(const k of sides)for(const l of sides)solid(box,0xb96244,k*.117,.291,.687+l*.126,.224,.182,.241)
  }
  base.makeRotationY(angle).setPosition(x+along*dx,level,z+along*dz)
  const moving=max(sat(min(out,1-out)*length*4.3),sat(min(back,1-back)*length*4.3))
  const walk=moving+(1-moving)*sin(retreat*PI)
  const stride=(out+back+retreat)*length/1.1
  const strike=fixing?sat(min(arrive,work-.62-arrive)*5)*(1-retreat):0
  const pulse=.5-.5*cos(arrive*PI*3.4)
  const pickup=sin(PI*sat(t/.97)),unload=sin(PI*sat(arrive/.94))
  const carry=!fixing&&!cart?smooth((t-.24)/.39)*(1-smooth((arrive-.34)/.36))*(1-retreat):0
  const reach=(fixing?strike*(.66+.34*pulse):cart?.14:max(pickup,unload))*(1-retreat)
  const hip=.908-.246*reach-.029*walk*cos(4*PI*stride)
  const lean=.086+reach*.612+walk*.061
  const chest=hip+.281*cos(lean),front=.281*sin(lean)
  const shoulder=hip+.45*cos(lean),forward=.45*sin(lean)
  const vest=index%3?0xeb6b23:0xc5d74b,shirt=index%2?0x335171:0x3d4848,pants=index%3?0x324154:0x5b5646
  const hair=index%2?0x593826:0x372d26,skin=index%3?0xbe8258:0xcf9871,hat=index%3?0xffba24:0xf4efd8
  const grip=cart?.915:hip+.178-.31*reach,hold=cart?.294:.352+front
  solid(oval,pants,0,hip,0,.368,.257,.257,lean)
  solid(tube,vest,0,chest,front,.411,.503,.288,lean)
  solid(oval,vest,0,shoulder-.033,forward,.466,.207,.29,lean)
  solid(tube,boot,0,hip+.044,0,.396,.069,.301,lean)
  solid(box,0x66432c,.191,hip-.036,.028,.105,.166,.126)
  for(const d of [.147,.226])solid(tube,strip,0,hip+d*cos(lean),d*sin(lean),.422,.041,.303,lean)
  for(const k of sides){
   solid(box,strip,k*.096,chest+.062,front+.14,.047,.306,.033,lean)
   solid(box,strip,k*.096,chest+.085,front-.085,.047,.306,.033,lean)
  }
  const headY=shoulder+.213,headZ=forward+.026+.066*reach
  solid(tube,skin,0,shoulder+.074,forward,.122,.148,.12,lean)
  solid(oval,skin,0,headY,headZ,.208,.265,.223,reach*.22)
  solid(oval,hair,0,headY+.021,headZ-.043,.219,.234,.174)
  solid(oval,hat,0,headY+.106,headZ,.259,.179,.273,reach*.21)
  solid(tube,hat,0,headY+.072,headZ+.026,.292,.027,.329,reach*.24)
  solid(box,hat,0,headY+.189,headZ,.036,.024,.11)
  solid(box,0x393b39,0,headY+.015,headZ+.094,.166,.036,.044)
  for(const k of sides){
   // Each stance foot travels backwards by the actual distance covered.
   // Solve the knee from the two leg lengths rather than stretching legs.
   const q=(stride+(k<0?.5:0))%1,lift=q>.5?sin((q-.5)*2*PI):0
   const toe=walk*(q<.5?.275-q*1.1:-.275+.55*smooth(2*q-1))
   const ankle=.091+walk*.133*lift,X=k*.106,dy=hip-ankle
   const reach2=dy*dy+toe*toe,offset=sqrt(max(.001,.438**2-reach2*.25)/reach2)
   const kneeY=(hip+ankle)*.5+toe*offset,kneeZ=toe*.5+dy*offset
   link(pants,X,hip,0,X,kneeY,kneeZ,.157)
   solid(oval,pants,X,kneeY,kneeZ,.155,.159,.165)
   link(pants,X,kneeY,kneeZ,X,ankle,toe,.135)
   solid(oval,boot,X,ankle-.023,toe+.041,.136,.128,.271)
   solid(box,0x1e2120,X,ankle-.068,toe+.048,.14,.043,.258)
   solid(shade,0,X,.011,toe+.031,.244,1,.37)
   const task=cart?1:carry
   const swing=.226*sin(stride*2*PI)*walk*k
   const hit=k>0?strike:0
   const wristY=(shoulder-.541+.12*reach+.087*Math.abs(swing))*(1-task)+grip*task+hit*(.68-.39*pulse)
   const wristZ=(forward+.108+swing)*(1-task)+hold*task+hit*(.164+.19*pulse)
   const elbowZ=(wristZ+forward)/2-.119*(.35+.65*task)
   const elbowY=(shoulder+wristY)*.5-.103*(task+hit)
   const handX=k*(cart?.194:.228)
   link(shirt,k*.213,shoulder,forward,k*.278,elbowY,elbowZ,.119)
   solid(oval,shirt,k*.276,elbowY,elbowZ,.117,.124,.124)
   link(shirt,k*.276,elbowY,elbowZ,handX,wristY,wristZ,.103)
   solid(oval,0xb99b6c,handX,wristY,wristZ,.104,.128,.124)
   if(fixing&&k===1){
    const r=1.92-1.68*hit+1.318*hit*pulse
    const H=wristY+.277*cos(r),D=wristZ+.277*sin(r)
    link(0x965329,handX,wristY,wristZ,handX,H,D,.043)
    solid(box,iron,handX,H,D,.076,.065,.184,r)
   }
  }
  if(cart){
   for(const k of sides){
    link(iron,.194*k,.915,.286,.136*k,.22,1.315,.041)
    link(iron,.134*k,.319,.79,.134*k,.71,.764,.036)
   }
   solid(oval,0x262828,0,.206,1.3,.117,.412,.412)
   solid(oval,0x979696,0,.206,1.3,.131,.207,.207)
   solid(shade,0,0,.022,1.3,.24,1,.342)
   solid(box,0x617b7d,0,.676,1.029,.694,.216,.795,.095)
   for(const k of sides)solid(box,0x90a0a2,k*.338,.806,1.033,.039,.19,.838,.095)
   if(arrive<.42&&retreat<.54)for(let n=-1;n<=1;n++)solid(oval,0x917b66,n*.137,.813,1.027,.337,.233,.579)
  }else if(carry>.47){
   if(job==='timber'){
    for(let i=0;i<3;i++)solid(box,0xc48c52,0,grip+i*.065,hold,1.264,.058,.216)
   }else{
    for(const k of sides)solid(box,k>0?0xc36f47:0xcd8456,.114*k,grip,hold,.217,.179,.237)
   }
  }
 }
 let last=-1,lastPhase=NaN
 function update(phase,now){
  const tick=floor(now*.03)
  if(tick===last&&phase===lastPhase)return
  last=tick;lastPhase=phase
  for(const m of all)m.count=0
  let total=0
  for(let i=0;i<routes.length&&total<capacity;i++){
   const path=routes[i]
   if(phase>=path.from&&phase<path.to){
    actor(path,i,tick/30+phase*126,phase)
    total++
   }
  }
  for(const m of all){
   m.visible=m.count>0
   if(m.count){
    m.instanceMatrix.needsUpdate=true
    if(m.instanceColor)m.instanceColor.needsUpdate=true
   }
  }
 }
 return {
  update,get moving(){return shade.count>0},
  dispose(){
   for(const m of all){root.remove(m);m.geometry.dispose();m.dispose()}
   surface.dispose();contact.dispose()
  }
 }
}
