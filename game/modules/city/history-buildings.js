// Survey axes from mosque-body, school-block, council, church-parts,
// church-shell, walk-bulevar and kugla. Component order and older materials
// are interpretations. Only history-sites supplies dates for factual captions.
import {buildCourtyard} from './history-sebilj.js'
const {cos,sin,hypot,atan2,PI,sqrt}=Math
const white=0xece9dd,stone=0xbeb7aa,steel=0x565f62,copper=0x508075,frame=0xd2cec0,windowBlue=0x4c6976,
 amber=0xbd8848,timber=0x87563b,tile=0x934938,brick=0xc78365,cream=0xe8d2ac,iron=0x46494b
const sides=[-1,1]

// A single graded bed joins all clipped rectangles, including angled wings.
// In the uncovered outer strip the bed tapers through the sampled terrain.
// Use the same metre frame and yaw as each cut, so the covering patches
// never leave green triangles between a staircase and an adjoining wing.
export function* assemble(site,make){
 let origin
 const patches=[]
 function capture(x,z,yaw){
  const f=make(x,z,yaw)
  const cut=f.cut
  origin??=[x,z,yaw]
  function add(u,v,w,d){
   const [X,Z]=f.point(u,v),[ox,oz,a]=origin
   const ca=cos(a),sa=sin(a)
   patches.push({x:(X-ox)*ca-(Z-oz)*sa,z:(X-ox)*sa+(Z-oz)*ca,
    c:cos(yaw-a),s:sin(yaw-a),w,d})
  }
  f.apron=add
  f.cut=(...args)=>{cut(...args);add(...args)}
  return f
 }
 const result=yield* build(site,capture)
 // make() also restores the panel writer to the survey frame.
 yield
 if(result&&patches.length)yield* grades(make(...origin),patches,site.id)
 return result
}

function* grades(f,patches,id){
 const {height,panel}=f
 const mosqueSite=id==='dzamija',mill=id==='konjuh',chapel=id==='kapelica',tower=id==='kugla'
 const campus=id==='gimnazija'||id==='mjesovita'
 const step=mill?5.8:chapel?.57:mosqueSite?1.34:tower?1.21:1.87
 const border=mill?3.17:chapel?.39:mosqueSite?1.27:.92
 let L=Infinity,R=-Infinity,F=Infinity,B=-Infinity
 for(const p of patches){
  const w=Math.abs(p.c)*p.w+Math.abs(p.s)*p.d,d=Math.abs(p.s)*p.w+Math.abs(p.c)*p.d
  L=Math.min(L,p.x-w);R=Math.max(R,p.x+w)
  F=Math.min(F,p.z-d);B=Math.max(B,p.z+d)
 }
 function distance(x,z){
  let best=Infinity
  for(const p of patches){
   const X=x-p.x,Z=z-p.z
   const u=Math.abs(p.c*X-p.s*Z)-p.w,v=Math.abs(p.s*X+p.c*Z)-p.d
   const d=u>0&&v>0?hypot(u,v):Math.max(u,v)
   best=Math.min(best,d)
  }
  return best
 }
 const sat=t=>Math.min(1,Math.max(0,t))
 function grade(u,v,D){
  const y=height(u,v)
  const profile=mill?.064:tower?.087:chapel?.127:id==='bulevar'?.301:.164
  let h=y+profile
  if(mosqueSite){
   const ramp=sat((D+1.23)/1.34)
   const base=Math.max(y+.107,Math.min(.173,Math.max(.146,y+.157)))
   h=base+(y+.29-base)*ramp
   h+=(y+.247-h)*sat((-v-24.6)/4.05)
  }
  // Quietly join the existing paths. Only the exposed perimeter is lowered.
  const edge=sat((D-border*.38)/(border+step*.94))
  return h+(y-.109-h)*edge*edge*(3-2*edge)
 }
 const fringe=border+step*2.28
 const U=Math.floor((L-fringe)/step),V=Math.floor((F-fringe)/step)
 const n=Math.ceil((R+fringe)/step)-U,m=Math.ceil((B+fringe)/step)-V
 let prev
 for(let j=0;j<=m;j++){
  const row=[]
  for(let i=0;i<=n;i++){
   const x=(U+i)*step,z=(V+j)*step
   const D=distance(x,z)
   const node=D<=fringe?[x,grade(x,z,D),z]:null
   row.push(node)
   if(!i||!j||!node||!row[i-1]||!prev[i]||!prev[i-1])continue
   const u=x-step*.5,v=z-step*.5
   const lip=D>-.81
   const access=mosqueSite&&(v< -9.35||u< -11.3||u>11.3)||
     id==='crkva'&&v>7.9||chapel&&v>1.65
   const flags=(i+j)%5?0xddd5c5:0xd0caba
   const mix=sin(u*.48)+cos(v*.713)+sin((u-v)*.331)
   const base=mill||tower?(mix<.1?0x88745b:0x94836a):mix<-.64?0x94836a:0xb19f80
   // The 1977 school apron remains in use until the adjacent work begins.
   const campusCourt=u>20||v>17||v< -16
   const color=campus?(campusCourt?flags:0xc9bcaa):access||lip&&!mill&&!tower?flags:
    id==='gradska'||id==='crkva'?0xc9bcaa:base
   // The modern building is masked even before the first construction year.
   panel(-Infinity,color,prev[i-1],row[i-1],node,prev[i])
  }
  prev=row
  if(j%6===5)yield
 }
}

// Stone and aggregate are seated on the excavation. The continuous bed
// above takes the place of overlapping flat fan triangles under each slab.
function pad(f,day,u,v,w,d,Y,margin=1.6){
 const n=Math.ceil((d+w)/2.72)
 for(let i=0;i<n;i++){
  const a=i*2.39996,edge=i%2?1:-1,r=Math.min(margin,.811)*(.31+.17*cos(i*5.735))
  const x=u+(i%3?sin(a)*w*.48:edge*(w*.5+r)),z=v+(i%3?edge*(d*.5+r):cos(a)*d*.47)
  const y=f.height(x,z)
  f.put(day,i%2?0x897460:0xa69c82,x,Math.max(y+.058,Math.min(Y+.04,y+.146)),z,.164+.072*sin(a),.115,.17,a,'leaf')
 }
}
function rig(f,start,end,x,z,length,top,y=0){
 const {put,beam}=f
 // Trestles, scaffold ties, planks, posts and crossed guard rails. Temporary
 // sections disappear as an assembly when the last bay is closed.
 f.temporary(end,()=>{
  const n=Math.max(2,Math.ceil(length/3.1)),step=length/n
  const m=Math.max(1,Math.round((top-y)/2.25)),rise=(top-y)/m
  for(let i=0;i<m;i++){
   const Y=y+i*rise,t=start+(end-start)*.63*i/m
   for(let j=0;j<=n;j++){
    const p=x-length*.5+j*step
    for(const k of sides){
     if(!i)put(t,iron,p,y-.056,z+k*.41,.24,.27,.24)
     put(t,steel,p,Y+rise/2,z+k*.41,.066,rise+.02,.066)
    }
    put(t,steel,p,Y+rise-.91,z,.094,.088,1.08)
    if(j<n){
     const c=p+step*.5
     put(t,steel,c,Y+rise,z,step,.056,.07)
     for(const k of sides)put(t,0xb78b57,c,Y+rise-.827,z+k*.17,step-.012,.08,.331)
     put(t,0x937962,c,Y+rise-.748,z-.394,step,.19,.07)
     put(t,steel,c,Y+rise,z-.415,step,.071,.07)
     if(!(j%3))for(const k of sides)beam(t,steel,[c-k*step/2,Y,z-.44],[c+k*step/2,Y+rise,z-.44],.052)
    }
   }
  }
 })
}
function stores(f,day,end,u,v,h){
 const {put}=f
 f.temporary(end,()=>{
  for(let i=0;i<3;i++){
   const x=u+1.48*i
   for(const k of sides)put(day,timber,x+k*.41,h+.05,v,.15,.1,1.08)
   put(day,0xb78b57,x,h+.135,v,1.27,.075,1.11)
   for(let j=0;j<4+i;j++)for(let k=0;k<3;k++)put(day,brick,x,h+.267+.19*j,v+.33*(k-1),1.16,.178,.31)
   for(const k of sides)put(day,cream,x+k*.39,h+.17+.095*(4+i),v,.054,.191*(4+i),1.035)
  }
  for(let i=0;i<6;i++)for(let j=0;j<3;j++)put(day,i%2?timber:0xb78b57,u+1.44,h+.069+.14*i,v-.82-.214*j,4.6,.125,.19)
 })
}

function hall(f,start,duration,u,v,width,depth,floors,bays,color,{rise=0,h=3.22,roof=tile,entry=true}={}){
 const {put,panel,beam}=f
 const at=t=>start+t*duration
 const floor=.33,top=floor+floors*h
 pad(f,at(0),u,v,width+.3,depth+.3,.142,.69)
 put(at(0),0x897f6d,u,-.48,v,width+.48,1.44,depth+.48)
 for(let j=0;j<bays;j++){
  const x=u+(j+.5-bays*.5)*width/bays
  put(at(.028*j/bays),stone,x,.264,v,width/bays-.012,.132,depth+.4)
  for(const k of sides)put(at(0),timber,x,.17,v+k*(depth*.5+.258),width/bays-.013,.206,.075)
 }
 if(entry){
  f.apron(u,v+depth*.5+1.9,width*.492,2.55)
  rig(f,at(.045),at(.974),u,v+depth*.5+.98,width,top+.3,.18)
  stores(f,at(0),f.schoolBreak??1,u-width*.31,v+depth*.5+3.12,f.height(u-width*.31,v+depth*.5+3.12)+.162)
 }
 for(let i=0;i<floors;i++){
  const y=floor+h*i,time=k=>at(.03+.80*(i+k)/floors)
  for(let face=0;face<4;face++){
   const a=face*PI/2,c=cos(a),s=sin(a),w=face%2?depth:width,d=face%2?width:depth
   const n=face%2?Math.max(2,Math.floor(w/4)):bays,step=w/n
   const add=(t,col,x,H,z,W,L,D)=>put(time(t),col,u+c*x+s*z,y+H,v-s*x+c*z,W,L,D,a)
   for(let j=0;j<n;j++){
    const x=-w/2+step*(j+.5),z=d/2-.15,t=.13*j/n
    const doorway=entry&&!i&&!face&&j===Math.floor(n/2)
    const span=step*(doorway?.82:face%2?.45:.72)
    const sill=doorway?0:h*.28,lintel=h-.49
    add(t,stone,x-step/2+.15,h/2,z,.3,h,.3)
    for(const k of sides)add(.17+t,color,x+k*(step+span)/4,h/2,z,(step-span)/2,h,.28)
    if(sill)add(.29+t,color,x,sill/2,z,span,sill,.28)
    add(.39+t,color,x,(h+lintel)/2,z,span,h-lintel,.28)
    add(.53+t,j%4?windowBlue:0x385264,x,(sill+lintel)/2,z-.05,span,lintel-sill,.068)
    for(const k of [-1,0,1])add(.58+t,frame,x+k*span/2,(sill+lintel)/2,z+.04,.078,lintel-sill,.12)
    add(.6+t,frame,x,lintel-.39,z+.04,span,.062,.11)
    if(sill)add(.64+t,white,x,sill,z+.02,span+.12,.09,.48)
    if(sill){
     add(.67+t,stone,x,lintel+.019,z+.078,span+.18,.118,.258)
     add(.68+t,iron,x,sill+.076,z+.08,span-.031,.064,.102)
     if((i+bays+j)%6===0)add(.67+t,0xcab69e,x,lintel-.22,z+.002,span,.384,.048)
    }
    if(doorway){
     for(const k of sides)add(.69,amber,x+.14*k,1.04,z+.14,.042,.446,.066)
     put(time(.74),stone,u+x,.12,v+depth/2+.66,span+.73,.4,1.47)
     put(time(.78),steel,u+x,y+h-.25,v+depth/2+.81,span+.96,.17,1.69)
    }
   }
  }
  for(const k of sides){
   put(time(.816),0x92897c,u,y+h-.216,v+k*(depth*.5+.02),width,.087,.062)
   for(const j of sides)put(time(.82),steel,u+k*(width/2-.26),y+h/2,v+j*(depth/2+.084),.128,h,.128,0,'tube')
  }
  put(time(.83),frame,u,y+h-.093,v,width+.14,.186,depth+.14)
 }
 if(!rise){
  put(at(.85),steel,u,top+.06,v,width+.28,.14,depth+.28)
  for(const k of sides){
   put(at(.93),white,u,top+.2,v+k*depth/2,width+.34,.36,.26)
   put(at(.933),white,u+k*width/2,top+.2,v,.25,.36,depth-.25)
   put(at(.938),steel,u,top+.393,v+k*depth/2,width+.37,.039,.304)
   put(at(.938),steel,u+k*width/2,top+.393,v,.316,.039,depth-.31)
  }
  for(let j=0;j<bays;j++)put(at(.905),iron,u+width*(j/bays-.5),top+.143,v,.051,.041,depth-.26)
  for(let j=0;j<Math.ceil(width/16);j++){
   const x=u+width*(j/Math.ceil(width/16)-.38)
   put(at(.95),stone,x,top+.451,v-.16*depth,.82,.73,.91)
   put(at(.964),iron,x,top+.84,v-.16*depth,.94,.1,1.05)
  }
  return
 }
 const slope=atan2(rise,depth/2)
 for(const k of sides){
  panel(at(.84),color,[u+k*width/2,top,v-depth/2],[u+k*width/2,top+rise,v],[u+k*width/2,top,v+depth/2])
  for(let i=0;i<=bays;i++){
   const U=u-width/2+i*width/bays
   beam(at(.84+.04*i/bays),timber,[U,top,v+k*depth/2],[U,top+rise,v],.16)
  }
  for(let j=0;j<bays;j++)put(at(.89+.09*j/bays),roof,u+(j+.5-bays/2)*(width+.55)/bays,top+rise/2+.075,
   v+k*depth/4,(width+.55)/bays+.003,.14,hypot(depth/2,rise)+.54,0,'box',k*slope)
  put(at(.99),steel,u,top,v+k*(depth/2+.27),width+.6,.16,.14)
 }
 put(at(.99),roof,u,top+rise+.17,v,width+.67,.17,.23)
 for(let j=0,n=Math.ceil(width/.62);j<n;j++)put(at(.99),roof,u+(j+.5-n*.5)*width/n,top+rise+.257,v,width/n-.017,.128,.262)
 for(const k of sides){
  for(const j of sides)beam(at(.99),white,[u+(width*.5+.271)*k,top+rise+.144,v],[u+(width*.5+.271)*k,top,v+(depth/2+.236)*j],.088)
  if(width>12)put(at(.98),brick,u+k*.34*width,top+rise*.89,v-.151*depth,.69,rise*.43+.93,.62)
 }
}


// Survey frame and section from portico.js. Sections are fitted in place
// from the two flights to the bowed metal eaves. Nothing changes scale.
function portico(f){
 const {put,panel,beam}=f
 const trim=0xf5f0e4,wall=0xe9e0d7,metal=0x7f898a,frame=0xa7a9a3
 const pane=0x384c57,oak=0x633b29,stone=0xcab397
 const zv=x=>-20.55+.0345*x*x
 const part=(t,c,x,y,z,w,h,d,a=0)=>put(t,c,x,y+h/2,z,w,h,d,a)
 const post=(t,c,x,y,z,w,h)=>put(t,c,x,y+h/2,z,w,h,w,0,'tube')
 // Landing at 3.89 m. The lower ten treads span the raised side terraces.
 part(0,stone,0,-.34,-14.208,11.27,.562,8.741)
 for(let j=0;j<7;j++)part(.022+.006*j,stone,0,.222+j*.524,-14.208,11.27,.525,8.741)
 for(let i=0;i<21;i++){
  const z=-25.14+.32*i,w=i<10?15.8:11.33,h=.11+.18*(i+1),t=.031+i*.0033
  part(t,i%3?stone:0xc1a689,0,-.302,z,w,h+.302,.321)
  part(t,0xe0cbad,0,h-.049,z-.158,w+.016,.048,.068)
  part(t,0x775942,0,h-.083,z-.164,w,.015,.013)
 }
 function rail(u,start,end,side){
  const p=(i,h)=>[u,.29+.18*i+h,-25.14+.32*i]
  for(let i=start;i<=end;i++){
   if(!side&&i%4&&i!==end)continue
   const [x,y,z]=p(i,0)
   post(.112,trim,x,y,z,side?.047:.071,1.026)
   if(i%3===0)post(.112,frame,x,y,z,.118,.09)
  }
  beam(.114,trim,p(start,1.02),p(end,1.02),.082)
  if(side)beam(.114,trim,p(start,.234),p(end,.234),.071)
 }
 for(const k of sides){
  rail(k*.41,0,20,false);rail(k*7.71,0,9,true);rail(k*5.49,10,20,true)
  part(.048,stone,k*6.64,-.302,-17.6,2.25,2.212,9)
  part(.063,wall,k*6.64,1.91,-17.55,2.26,.112,9.12)
  part(.073,wall,k*6.65,2.02,-17.62,2.15,1.87,6.15)
  part(.078,trim,k*6.65,3.85,-17.6,2.267,.155,6.25)
  for(const y of [2.071,2.943])part(.116,trim,k*6.68,y,-21.961,2.28,.083,.087)
  for(let i=0;i<14;i++)post(.116,trim,k*(5.58+i*.165),2.011,-21.96,.045,.97)
  part(.12,trim,k*7.7,1.964,-17.5,.145,1.08,8.9)
  const guard=(x,z,dx,dz,n)=>{
   const at=(i,y)=>[x+dx*i/n,y,z+dz*i/n]
   for(const y of [4.055,4.951])beam(.135,trim,at(0,y),at(n,y),.139)
   for(let i=0;i<n;i++){
    beam(.13,trim,at(i,4),at(i,4.91),.127)
    for(const d of sides)beam(.133,trim,at(i,4.51+d*.393),at(i+1,4.51-d*.393),.071)
   }
   beam(.13,trim,at(n,4),at(n,4.91),.119)
  }
  guard(k*7.69,-20.61,0,6.078,9);guard(k*5.59,-20.61,k*2.1,0,3)
  for(const z of [-19.45,-15.08]){
   const x=k*4.98,b=z< -18?3.53:3.89
   post(.118,trim,x,b,z,.442,6.598-b)
   post(.122,0x817066,x,b,z,.51,.17)
   post(.146,trim,x,6.548,z,.526,.128)
   post(.15,trim,x,6.66,z,.639,.099)
  }
  part(.084,wall,k*8.148,-.272,-13.003,.348,7.108,6.61)
  part(.119,wall,k*4.525,3.89,-11.535,6.956,3.09,3.89)
  part(.174,oak,k*.51,3.89,-13.766,1.014,2.18,.125)
  part(.18,pane,k*.51,4.73,-13.84,.854,1.177,.038)
  part(.184,amber,k*.108,4.62,-13.9,.049,.496,.063)
 }
 part(.171,oak,0,6.054,-13.516,2.12,.807,.34)
 for(let i=-5;i<=5;i++)part(.11,0x9f896e,i*1.012,3.889,-16.012,.01,.006,5.123)
 for(let i=1;i<=5;i++)part(.11,0x9f896e,0,3.889,-18.58+i*.944,11.268,.006,.01)
 // Form the five arched gallery lights and the two dark side windows.
 const window=(t,x,low,y,w,r,front)=>{
  const z=front?zv:()=>-13.537
  const p=(X,H,d=0)=>[X,H,z(X)+d]
  const arch=i=>p(x-w*cos(i*PI/10),y+r*sin(i*PI/10))
  const N=r?10:4
  for(let i=0;i<N;i++){
   const a=r?arch(i):p(x-w+w*i/2,y),b=r?arch(i+1):p(x-w+w*(i+1)/2,y)
   if(front)panel(t,trim,a,b,p(b[0],10.442),p(a[0],10.442))
   panel(t+.013,pane,p(a[0],low),a,b,p(b[0],low))
   beam(t+.017,frame,a,b,.076)
   if(!r&&i>0)beam(t+.017,metal,p(a[0],low),a,.061)
  }
  for(const u of [x-w,x,x+w])beam(t+.017,frame,p(u,low),p(u,y),.067)
  beam(t+.017,frame,p(x-w,y),p(x+w,y),.057)
  beam(t+.019,trim,p(x-w,low),p(x+w,low),.097)
 }
 for(const k of sides)for(let j=0;j<4;j++)window(.147+.006*j,k*(1.893+1.41*j),4.14,5.62,.569,.802,false)
 for(let j=-2;j<=2;j++)window(.243+.007*(j+2),j*1.516,7.761,8.781,.637,.657,true)
 for(const k of sides){
  window(.279,k*5.97,7.761,9.348,1.992,0,true)
  for(const [x,w] of [[.758,.121],[2.274,.121],[3.824,.153],[8.137,.177]]){
   const a=x-w,b=x+w
   panel(.22,trim,[k*a,7.595,zv(a)],[k*b,7.595,zv(b)],[k*b,10.445,zv(b)],[k*a,10.445,zv(a)])
  }
  part(.216,wall,k*8.148,6.94,-13.939,.332,3.497,8.529)
 }
 part(.214,wall,0,6.945,-12.81,16.57,3.492,6.087)
 // Bent landing, continuous transom glazing and folded zinc roof. The
 // diagonal flashing closes the wedge between the rear edge and the drum.
 const roof=x=>-sqrt(8.772**2-x*x)
 for(let j=0;j<24;j++){
  const a=(j-12)*8.38/12,b=(j-11)*8.38/12
  const face=(x,y,d)=>[x,y,zv(x)+d],over=(x,y)=>[x,y,-9.794],end=(x,y)=>[x,y,roof(x)]
  const band=(t,c,y,Y,d)=>panel(t,c,face(a,y,d),face(b,y,d),face(b,Y,d),face(a,Y,d))
  const bay=.029*j/24
  band(.158+bay,trim,6.746,7.009,-.197)
  panel(.158+bay,trim,face(a,6.746,-.197),face(b,6.746,-.197),over(b,6.746),over(a,6.746))
  panel(.158+bay,trim,face(a,7.009,-.197),face(b,7.009,-.197),over(b,7.009),over(a,7.009))
  band(.191+bay,pane,7.005,7.581,.023)
  beam(.193+bay,frame,face(a,6.948,0),face(a,7.592,0),.058)
  band(.22+bay,trim,7.576,7.768,-.074)
  band(.31+bay,trim,10.419,10.564,-.183)
  panel(.31+bay,trim,face(a,10.421,-.198),face(b,10.421,-.198),over(b,10.421),over(a,10.421))
  panel(.345+bay,metal,face(a,10.634,-.247),face(b,10.634,-.247),over(b,10.634),over(a,10.634))
  panel(.345+bay,0x7b8984,over(a,10.634),over(b,10.634),end(b,10.96),end(a,10.96))
  beam(.346+bay,0x576762,face(a,10.649,-.167),over(a,10.649),.043)
  beam(.346+bay,0x576762,over(a,10.649),end(a,10.975),.043)
  beam(.346+bay,metal,face(a,10.594,-.259),face(b,10.594,-.259),.13)
 }
}

// West wing surveyed in mosque-rows. The bank shares the x=-34.43 seam.
// No part of the wall, apron forms or shadow mask reaches past that joint.
function redWing(f){
 const {put,panel,beam}=f,salmon=0xd99786
 const left=-34.43,right=-12.75,x=(left+right)*.5
 const a=-.63,b=14.95,H=6.91
 f.apron(-23.7,15.9,10.49,2.55)
 rig(f,.0636,.69532,-23.7,14.98,21.4,6.39,.18)
 stores(f,.033,1,-30.334,17.12,f.height(-30.334,17.12)+.162)
 for(let i=0;i<8;i++)put(.033+i*.004,stone,left+(right-left)*(i+.5)/8,-.34,7,(right-left)/8,1.36,14)
 for(let j=0;j<2;j++){
  const t=.07+j*.224,y=.34+j*3.04
  for(const u of [left+.13,right-.13]){
   put(t,salmon,u,y+1.52,7,.26,3.04,14)
   put(t+.021,salmon,u+(u===left?1:-1)*1.34,y+1.52,13.84,2.52,3.04,.32)
  }
  for(let i=0;i<7;i++){
   const w=(right-left)/7,u=left+(i+.5)*w,k=t+i*.011
   put(k,salmon,u,y+.39,.144,w,.78,.28)
   put(k+.018,salmon,u,y+2.59,.144,w,.90,.28)
   for(const side of sides)put(k+.011,salmon,u+side*(w+1.7)*.25,y+1.46,.144,(w-1.7)*.5,1.36,.28)
   put(k+.04,windowBlue,u,y+1.46,.13,1.7,1.36,.073)
   for(const side of [-1,0,1])put(k+.042,white,u+side*.85,y+1.46,.076,.065,1.36,.111)
   put(k+.044,frame,u,y+.788,.04,1.86,.089,.285)
  }
  put(t+.172,stone,x,y+2.981,7,right-left,.142,14)
 }
 for(let i=0;i<5;i++){
  const t=.089+i*.018,u=-31.55+(i+.5)*3.27
  put(t,cream,u-1.635,1.64,13.75,.34,2.94,.34)
  put(t+.083,0x385264,u,1.655,13.12,3.27,2.64,.084)
  for(const q of [-1.59,-.537,.537,1.59])put(t+.086,frame,u+q,1.655,13.18,.065,2.64,.073)
  put(t+.086,frame,u,2.18,13.18,3.27,.061,.075)
 }
 put(.242,cream,-23.375,3.29,13.832,16.35,.584,.372)
 for(let i=0;i<16;i++){
  const t=.329+i*.007,u=-31.55+16.35*(i+.5)/16
  put(t,0x384c57,u,4.958,13.9,16.35/16,2.78,.072)
  put(t+.011,frame,u-16.35/32,4.958,13.95,i%4?.05:.075,2.78,.1)
 }
 for(let i=0;i<5;i++)put(.453,frame,-23.375,3.62+.68*i,13.95,16.35,.055,.09)
 for(const u of [-32.95,-13.8]){
  for(let i=0;i<5;i++)put(.091+.099*i,salmon,u,-.6+(i+.5)*1.58,14.1,2.34,1.58,2.34,0,'tube')
  put(.612,0x395750,u,7.32,14.1,2.68,.24,2.68,0,'tube')
  put(.632,copper,u,7.431,14.1,2.234,2.51,2.234,0,'cap')
  put(.668,amber,u,8.95,14.1,.097,.664,.097,0,'tube')
 }
 put(.482,salmon,-23.365,6.632,7.16,22.13,.51,b-a)
 for(const z of [a,b])put(.503,iron,-23.365,H-.083,z,22.13,.171,.14)
 const rim=[[-31.47,H,a],[-15.3,H,a],[-15.3,H,b],[-31.47,H,b]],apex=[-23.4,9.63,7.16]
 for(let i=0;i<4;i++){
  const t=.527+.016*i
  beam(t,timber,rim[i],apex,.127)
  panel(t+.06,0x934938,rim[i],rim[(i+1)%4],apex)
  beam(t+.065,0x73554d,rim[i],apex,.169)
 }
 for(const [l,r] of [[left,-31.47],[-15.3,-12.3]])for(const z of [a,b]){
  panel(.587,copper,[l,H,z],[r,H,z],[r,H+.34,7.16],[l,H+.34,7.16])
  for(let i=0;i<=4;i++){
   const u=l+(r-l)*i/4
   beam(.594,0x395750,[u,H+.021,z],[u,H+.361,7.16],.042)
  }
 }
}

// Peach commercial row sharing the mosque end wall. Its long facade faces
// away from the steps. Use merak.js promenade coordinates (s, -v) throughout.
function mosqueShops(f){
 const {cut,put,panel,beam}=f
 // Include projecting gallery, ridge metal and gutters, stop at the joint
 // before Merak's separate lantern roof and the opposite apartment block.
 cut(102.735,21.2,14.535,7.48)
 const l=88.3,r=116.95,width=r-l,mid=(l+r)*.5,datum=f.height(mid,14.9)+.284
 const render=0xc9a893,plaster=0xc6a591,red=0x702924
 const part=(t,col,u,h,v,w,H,d)=>put(t,col,u,datum+h+H*.5,v,w,H,d)
 const p=(s,v,h)=>[s,datum+h,v]
 for(let j=0;j<8;j++){
  const t=.063+.009*j,x=l+2.1+j*3.5
  part(t,stone,l+(j+.5)*width/8,-.91,21.45,width/8,1,13.1)
  part(t+.04,frame,x,.08,27.84,.32,3.1,.325)
  part(t+.084,render,l+(j+.5)*width/8,.08,27.82,width/8,3.05,.32)
  part(t+.149,frame,l+(j+.5)*width/8,2.98,21.45,width/8,.22,13.11)
  part(t+.228,render,l+(j+.5)*width/8,3.2,27.82,width/8,.4,.32)
  part(t+.266,render,l+(j+.5)*width/8,5.2,27.82,width/8,1.76,.32)
  const a=j?x-1.75:l,b=j===7?r:x+1.75
  part(t+.241,render,(a+x-.9)*.5,3.6,27.82,x-.9-a,1.6,.32)
  part(t+.241,render,(x+.9+b)*.5,3.6,27.82,b-x-.9,1.6,.32)
  part(t+.298,windowBlue,x,3.6,27.771,1.8,1.6,.066)
  for(const k of [-1,0,1])part(t+.3,white,x+.9*k,3.6,27.84,.066,1.6,.093)
  part(t+.304,white,x,3.55,27.97,1.91,.096,.268)
 }
 for(const k of sides){
  const u=mid+k*(width/2-.12)
  part(.162,plaster,u,.04,21.45,.24,3.14,13.1)
  part(.314,render,u,3.18,21.45,.24,3.79,13.1)
 }
 // Recessed shop bays under a continuous, projecting glazed gallery.
 for(let i=0;i<8;i++){
  const t=.102+.01*i,x=i<7?r-.7-i*3.8:l+1.3,w=i<7?3.32:1.12
  part(t,plaster,x+.235,.04,15.03,.484,2.8,.26)
  part(t+.062,plaster,x-w*.5,2.56,15.04,w+.02,.56,.28)
  part(t+.216,0x384c57,x-w*.5,.12,15.055,w,2.44,.088)
  for(const q of [0,w*.451,w*.78,w])part(t+.221,white,x-q,.12,14.998,.058,2.44,.082)
  part(t+.222,white,x-w*.5,2.105,14.99,w,.057,.114)
  part(t+.226,stone,x-w*.5,-.42,14.65,w+.46,.52,.51)
 }
 part(.235,plaster,r-.24,.04,15.04,.48,2.8,.28)
 part(.245,stone,mid,2.68,14.78,width,.44,.74)
 part(.388,render,l+.421,3.12,15.04,.85,3.75,.27)
 const step=(width-1.1)/26
 for(let i=0;i<26;i++){
  const x=r-.25-(i+.5)*step,t=.39+i*.002
  part(t,0x385264,x,3.12,14.48,step,2.93,.08)
  part(t+.004,white,x+.5*step,2.68,14.45,.069,3.42,.126)
  part(t+.004,white,x,4.12,14.45,step,.067,.133)
 }
 part(.474,plaster,mid,6.05,14.65,width,.97,.867)
 part(.477,stone,mid,6.84,21.44,width,.182,13.13)
 const tip=p(117.05,21.4,9.72),hip=p(92.4,21.4,9.72)
 panel(.514,render,p(r,14.9,6.95),p(r,28,6.95),p(r,21.4,9.72))
 for(const v of [14.05,28.35]){
  const at=(x,s,h=0)=>p(x,v+(21.4-v)*s,7.04+2.68*s+h)
  for(let i=0;i<10;i++)beam(.519+i*.004,timber,at(92.4+i*2.715,0),at(92.4+i*2.715,1),.085)
  const t=v>20?.607:.573
  panel(t,red,at(88.65,0),at(117.05,0),tip,hip)
  beam(t+.004,0x835548,at(88.65,0),hip,.23,.108)
  beam(t+.01,white,at(88.65,0,-.08),at(117.05,0,-.08),.16,.139)
  for(let i=0;i<9;i++){
   const x=95.5+2.45*i,h=i%2?.62:.36,k=.638+.004*i
   panel(k,0x2c4349,at(x-.16,h-.07,.08),at(x+.16,h-.07,.08),at(x+.16,h+.09,.08),at(x-.16,h+.09,.08))
   for(const q of [-.17,.17])beam(k,white,at(x+q,h-.07,.08),at(x+q,h+.09,.08),.057,.11)
   for(const q of [h-.07,h+.09])beam(k,white,at(x-.19,q,.08),at(x+.19,q,.08),.056,.11)
  }
 }
 panel(.607,red,p(88.65,14.05,7.04),p(88.65,28.35,7.04),hip)
 beam(.619,0x835548,hip,tip,.3,.1)
}

function* mosque(f){
 const {put,cut,beam,panel}=f
 cut(0,0,19,3.9)
 cut(0,-23.46,8.48,14.15)
 f.apron(0,-9.3,16.26,8.68)
 f.apron(0,-21.606,10.08,5.081)
 // Continuous rubble bed with an exposed strip footing and a mesh of
 // reinforcing steel. A raised landing carries the entrance colonnade.
 pad(f,0,0,-.43,24,25.64,.148,2.18)
 pad(f,0,0,-15.15,11.32,3.84,.176,1.04)
 for(let j=-9;j<=9;j++){
  const length=2*sqrt(82-j*j)
  put(0,iron,j,.186,0,.042,.04,length)
  put(0,iron,0,.204,j,length,.04,.042)
 }
 for(let j=-9;j<9;j++){
  const span=2*sqrt(85.1-(j+.5)**2)
  put(.003+(j+9)*.0012,stone,j+.5,.231,0,.999,.082,span)
 }
 for(const k of sides){
  // Beds from the circular drum to the two stair towers.
  put(0,stone,k*11.8,-.178,0,5.9,.864,3.64)
  put(.023,stone,k*11.38,1.917,0,4.84,3.39,2.91)
  for(let j=0;j<4;j++)put(.041,windowBlue,k*(9.68+.91*j),2.15,-1.475,.745,1.94,.113)
 }
 yield
 portico(f)
 rig(f,.104,.821,0,-21.89,10.23,11.84,2.23)
 f.temporary(.821,()=>{
  for(let j=-2;j<=2;j++)put(.104,timber,j*2.5575,1.999,-22.3,.287,.194,.287)
 })
 // Keep the supply bays to either side of the four lower cupolas.
 stores(f,0,1,-13.16,-8.82,.184)
 stores(f,0,1,10.44,-8.53,.177)
 for(const k of sides){
  const x=k*8.14,z=-10.105
  for(const s of sides)put(0,timber,x+s*.568,.224,z,.109,.153,.576)
  put(0,0xb78b57,x,.33,z,1.553,.086,.559)
  for(let j=0;j<3;j++){
   if(k>0)put(0,0xb78b57,x,.423+j*.107,z,1.385,.095,.481)
   else for(let p=-2;p<=2;p++)put(0,brick,x+.26*p,.446+j*.157,z,.252,.148,.43)
  }
 }
 for(let i=0;i<32;i++){
  const a=i*PI/16,s=sin(a),c=cos(a),t=i/850
  const ring=(day,col,y,w,h,d,r=9.23)=>put(day+t,col,r*s,y,r*c,w,h,d,a)
  ring(-t,stone,-.044,1.942,.63,1.147)
  ring(-t,timber,.189,1.957,.235,.079,9.826)
  ring(-t,iron,.584,.072,.724,.072,9.228)
  ring(.025,stone,1.87,.43,3.36,.58)
  ring(.087,cream,.73,1.86,.99,.35)
  ring(.123,windowBlue,2.24,1.86,2.1,.22)
  ring(.131,white,2.24,.109,2.19,.312)
  ring(.139,cream,2.73,1.863,.103,.319)
  ring(.153,white,1.213,1.922,.145,.442)
  ring(.157,white,3.48,1.91,.45,.61)
  ring(.191,white,5.18,.37,3.11,.45)
  ring(.236,i%2?windowBlue:white,5.14,1.86,2.84,.27)
  ring(.249,white,5.14,.115,2.91,.389)
  ring(.254,white,5.74,1.852,.103,.351)
  ring(.27,stone,6.52,1.87,.35,.6)
 }
 put(.084,frame,0,3.53,0,18.42,.24,18.42,0,'tube')
 put(.267,white,0,6.53,0,18.44,.24,18.44,0,'tube')
 for(const k of sides){
  const u=15.55*k,bias=k===1?.026:0
  pad(f,0,u,0,5.744,5.74,.11,.71)
  put(0,stone,u,-.22,0,5.9,1.18,5.9,0,'tube')
  put(.067,brick,u,1.96,0,4.509,3.26,4.509,0,'tube')
  rig(f,.12+bias,.68+bias,u,-2.91,4.88,14.32,.17)
  for(let i=0;i<10;i++){
   const a=i*PI/5
   put(.087+i*.006,white,u+2.31*cos(a),2.11,2.31*sin(a),.34,4,.34)
   put(.103+i*.004,windowBlue,u+2.216*sin(a),2.149,2.216*cos(a),.878,2.217,.225,a)
   put(.218+i*.002,cream,u+2.297*sin(a),5.309,2.297*cos(a),.115,2.499,.148,a)
  }
  put(.16,stone,u,4,0,5.7,.33,5.7,0,'tube')
  put(.18,white,k*11.19,3.855,0,4.28,.525,2.92)
  put(.202,windowBlue,u,5.3,0,4.5,2.57,4.5,0,'tube')
  put(.243,white,u,6.61,0,5.7,.4,5.7,0,'tube')
  // Glazed circular gallery and bridge below each shaft (mosque-body.pods).
  put(.26,0xe6ebee,u,6.856,0,5.12,.29,5.12,0,'tube')
  put(.269,0x38585f,u,7.636,0,4.88,1.33,4.88,0,'tube')
  put(.291,0x416e58,u,8.803,0,5.26,1.057,5.26,0,'tube')
  for(let i=0;i<16;i++){
   const p=(n,r,h)=>[u+r*sin(n*PI/8),h,r*cos(n*PI/8)]
   beam(.277,0x20282a,p(i,2.46,6.964),p(i,2.46,8.31),.083)
   const a=p(i,2.66,9.324),b=p(i,1.157,9.881)
   panel(.312,0x5f9678,a,b,p(i+1,1.157,9.881),p(i+1,2.66,9.324))
   beam(.313,0x416e58,a,b,.051)
  }
  put(.247,0xe6ebee,k*10.975,6.359,0,4.75,1.248,3.998)
  put(.268,0x38585f,k*10.975,7.63,0,4.75,1.33,3.82)
  put(.286,0x416e58,k*10.975,8.804,0,4.75,1.023,4.11)
  for(const side of sides){
   panel(.312,0x5f9678,[k*8.6,9.31,side*2.1],[k*13.35,9.31,side*2.1],[k*13.35,9.473,0],[k*8.6,9.473,0])
   for(let j=0;j<=6;j++){
    const X=k*(9+.725*j)
    put(.276,0x20282a,X,7.63,1.94*side,.076,1.341,.081)
    beam(.313,0x416e58,[X,9.318,side*2.1],[X,9.49,0],.047)
   }
  }
  for(let j=0;j<24;j++){
   const day=.255+j*.024+bias,h=6.8+j*1.307
   put(day,j<8?0xa4c9bd:white,u,h+.6535,0,2.3-j*.006,1.307,2.3-j*.006,0,'tube')
   put(day,stone,u,h,0,2.33-j*.006,.044,2.33-j*.006,0,'tube')
   if(j%3===1)for(let p=0;p<4;p++){
    const a=p*PI/2+j*.133,r=1.15-j*.003
    put(day,0x2c4349,u+r*sin(a),h+.66,r*cos(a),.188,.698,.037,a)
   }
  }
  for(let j=0;j<24;j++){
   const a=j*PI/12
   put(.855+bias,white,u+2.064*sin(a),38.613,2.064*cos(a),.081,1.17,.127,a)
  }
  put(.857+bias,white,u,39.176,0,4.29,.149,4.29,0,'tube')
  for(const [t,y,W,H,col,form] of [[.84,37.82,4.12,.49,white],[.85,38.57,4.2,1.2,0x455854],
    [.86,40.15,2.03,2.16,white],[.89,41.66,3.08,1.14,copper],[.92,45.33,2.81,6.18,copper,'cone'],
    [.965,49.08,.175,1.52,amber]]){
   put(t+bias,col,u,y,0,W,H,W,0,form||'tube')
  }
 }
 yield
 // Seven small cupolas, not a scaled copy of the tall double shell.
 for(const [u,v,h,r] of [[0,-13.6,10.6,2.1],[-3.75,-13.2,10.6,1.42],[3.75,-13.2,10.6,1.42],
  [-8.15,-8.05,6.55,1.42],[8.15,-8.05,6.55,1.42],[-11.2,-5.35,6.35,1.42],[11.2,-5.35,6.35,1.42]]){
  const day=.119+Math.abs(u)*.009
  const y=.141
  if(h<7){
   put(.08,stone,u,-.147,v,2.27*r,.79,2.21*r,0,'tube')
   put(day+.154,0x395750,u,h-.39,v,2.24*r,.76,2.24*r,0,'tube')
   put(day+.181,copper,u,h-.745,v,2.27*r,.082,2.27*r,0,'tube')
  }
  if(h<7)for(const k of sides)for(const l of sides){
   const x=u+k*r*.605,z=v+l*r*.605
   put(day,white,x,(y+h)/2,z,.328,h-y,.328)
   put(day+.031,cream,x,y+.21,z,.52,.427,.52)
   put(day+.063,white,x,h-.547,z,.562,.621,.562)
   if(k<0)put(day+.077,white,u,h-.74,z,1.227*r,.291,.32)
  }
  if(h<7)put(day+.1,cream,u,h-.26,v,2.18*r,.57,2.18*r,0,'tube')
  else put(.38,0x576762,u,h+.064,v,2.16*r,.119,2.16*r,0,'tube')
  // Same lathe profile and seam counts as the permanent entrance.
  const ribs=u===0?24:18
  const section=[[1.09,0],[1.11,.05],[1.1,.13],[1,.15],[1.015,.32],[.99,.52],[.9,.75],[.74,.97],[.53,1.14],[.3,1.26],[.12,1.34],[.05,1.42]]
  function at(i,j){
   const alpha=2*PI*i/ribs,[R,y]=section[j]
   return [u+sin(alpha)*r*R,h+.86*y*r,v+cos(alpha)*r*R]
  }
  for(let j=0;j<section.length-1;j++)for(let i=0;i<ribs;i++){
   const t=day+.282+.064*j/(section.length-1)+.006*i/ribs
   const a=at(i,j),b=at(i+1,j),c=at(i+1,j+1),d=at(i,j+1)
   panel(t,i%3?0x5f9678:0x508075,a,b,c,d)
   if(j>=3)beam(t,0x416e58,a,d,.047)
  }
  const peak=h+1.42*r*.86
  put(day+.354,0x3c423f,u,peak+.337,v,.082,.759,.082,0,'tube')
  for(const y of [.11,.36])put(day+.356,0x3c423f,u,peak+y,v,.191,.129,.191,0,'tube')
 }
 yield
 const rim=[]
 for(const [a,b,H,p,q,z,offset] of [[9.51,9.15,15.65,1.907,.549,-.47,PI],[7.47,7.52,13.17,1.726,.498,-1.06,0]]){
  function at(i,j){
   const angle=i*PI/32+offset,X=sin(j*PI/32),w=(1-X**p)**q
   return [a*w*cos(angle),6.65+H*X,z+b*w*sin(angle)]
  }
  for(let j=0;j<16;j++)for(let i=0;i<32;i++){
   const t=.327+.34*j/16+i*.00057+(offset?0:.089)
   const a0=at(i,j),b0=at(i+1,j),a1=at(i,j+1),b1=at(i+1,j+1)
   if(j<15)panel(t,i%2?copper:0x547b70,a0,b0,b1,a1)
   else panel(t,copper,a0,b0,a1)
   beam(t-.022,0x395750,a0,a1,.08)
   if(j%4===0)beam(t,0x395750,a0,b0,.064)
  }
  rim.push([...Array.from({length:17},(_,i)=>at(0,i)),...Array.from({length:16},(_,i)=>at(32,15-i))])
 }
 for(let i=0;i<32;i++){
  const a=rim[0][i],b=rim[0][i+1],c=rim[1][32-i],d=rim[1][31-i]
  beam(.764,white,a,b,.46)
  panel(.807,windowBlue,a,b,d,c)
  beam(.823,white,a,c,.092)
 }
}

function parish(f){
 const {put,panel,beam,cut}=f
 cut(0,0,12.2,12.2);cut(-13,12.8,3.7,4.6)
 f.apron(0,12.83,10.13,2.84)
 pad(f,0,0,0,19.72,19.72,.174,.88)
 put(0,0x847a6b,0,-.066,0,19.1,.488,19.1)
 for(let i=-4;i<=4;i++){
  const day=.013+.004*(i+4)
  for(const k of sides){
   put(0,stone,i*2.11,.33,k*9.32,2.08,.48,.46)
   put(day,brick,i*2.11,.977,k*9.313,2.084,.816,.42)
   put(day,brick,k*9.313,.754,i*2.04,.42,1.27,2.045)
  }
  put(day+.015,stone,i*2.11,1.487,0,2.107,.256,19.14)
 }
 rig(f,.109,.542,-6.78,10.67,5.25,6.84,.11)
 rig(f,.109,.542,6.78,10.67,5.25,6.84,.11)
 stores(f,.076,.376,-6.9,-3.76,1.61)
 for(let i=0;i<9;i++)put(.02+i*.009,cream,0,.04+.092*i,13.2-i*.41,9.4,.19*(i+1),.53)
 const top=[0,17.94,0],hip=9.2
 for(let j=0;j<4;j++){
  const a=j*PI/2,s=sin(a),c=cos(a),base=.14+j*.028
  const p=(u,h,v)=>[u*c+v*s,h,v*c-u*s]
  for(let i=-6;i<=6;i++){
   const y=10.43-1.18*Math.abs(i),x=i*1.13
   const glass=!(i%3)
   put(base+.008*(i+6),glass?0x4f7998:white,...p(x,(y+1.61)/2,9.04),1.13,y-1.61,.24,a)
   put(base+.042+.008*(i+6),stone,...p(x-.55,(y+1.61)/2,9.16),.1,y-1.61,.12,a)
   if(glass)for(let n=2.39;n<y;n+=1.012)put(base+.045+.008*(i+6),frame,...p(x,n,9.161),1.16,.071,.114,a)
   if(!j&&Math.abs(i)<2){
    put(.302,timber,...p(x,2.847,9.234),1.116,2.47,.132,a)
    for(const k of sides){
     put(.317,0xa4774f,...p(x+.247*k,2.925,9.318),.43,1.87,.055,a)
     put(.33,amber,...p(x+.1*k,2.677,9.343),.048,.437,.057,a)
    }
   }
  }
  const joint=p(0,10.36,4.22),tip=p(0,10.83,11.13)
  beam(.36,steel,joint,tip,.29)
  for(const k of sides){
   const corner=p(k*hip,1.4,hip),edge=p(k*7.43,1.4,hip)
   beam(.34,steel,corner,top,.23)
   beam(.37,steel,edge,joint,.22)
   panel(.413+j*.04,copper,corner,top,joint,edge)
   panel(.43+j*.04,0x427361,edge,joint,tip)
   beam(.607,white,tip,edge,.21)
   beam(.608,white,joint,top,.18)
   // Standing seams on each of the four folded roofs.
   const blend=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t)
   for(let n=1;n<=9;n++){
    const t=n/10
    beam(.425+j*.041,0x395750,blend(edge,corner,t),blend(joint,top,t),.064)
    beam(.441+j*.041,0x395750,blend(joint,tip,t),edge,.042)
   }
  }
 }
 const u=-12.95,v=12.83
 pad(f,.036,u,v,4.37,4.34,.123,.73)
 put(.04,stone,u,.14,v,4.25,.82,4.25)
 rig(f,.61,.927,u,v+1.82,3.7,20.07,.49)
 for(let j=0;j<6;j++){
  const h=3.458+j*3
  put(.64+.032*j,stone,u,h,v,2.15,.143,2.15)
  for(const k of sides)beam(.65+.032*j,iron,[u-.72,h-2.785,v+k*.77],[u+.72,h-.033,v+k*.77],.068)
 }
 for(let j=0;j<9;j++)for(const k of sides)for(const l of sides)
  put(.61+j*.021,white,u+.78*k,1.36+j*2,v+l*.78,.45,2,.45)
 put(.807,stone,u,18.5,v,3.88,.46,3.66)
 for(const k of sides){
  put(.838,white,u+k*1.37,21,v,.44,5.14,.62)
  put(.875,amber,u+k*.56,20.5,v,1,1.15,1,0,'cone')
 }
 put(.864,steel,u,21.1,v,2.9,.26,.37)
 for(const k of sides)put(.864,iron,u+k*.56,21.012,v,.117,.33,.128)
 put(.89,white,u,23.5,v,3.25,.5,.61)
 cross(put,.93,u,24.39,v,1)
}
function cross(put,day,u,h,v,r){
 put(day,white,u,h,v,.125*r,2.12*r,.125*r)
 put(day,white,u,h+.415*r,v,1.07*r,.125*r,.125*r)
}
function chapel(f){
 const {put,cut,panel,beam}=f
 cut(0,0,2.3,3.55)
 f.apron(0,3.52,1.72,.84)
 pad(f,0,0,0,4.4,6.11,.134,.354)
 put(0,stone,0,-.18,0,4,1.01,5.85)
 rig(f,.04,.65,0,-3.18,3.62,4.33,.141)
 for(let j=0;j<3;j++)put(.097+.031*j,stone,0,.047+.048*j,3.558-j*.253,2.049-.142*j,.092*(j+1),.29)
 for(const k of sides){
  f.temporary(.307,()=>{
   for(let j=0;j<3;j++)for(let n=0;n<8;n++)put(.003+.001*n,0x938578,k*(1.4-.4*j),.353+n*.056,-1.53,.378,.056,1.65)
  })
  for(const l of sides){
   put(.207,white,1.617*k,1.93,l*2.618,.259,3.03,.33)
   put(.263,stone,1.617*k,.612,l*2.618,.327,.543,.377)
  }
 }
 for(let n=0;n<10;n++)for(const k of sides)put(.01+n*.021,n%2?cream:0xddc498,k*1.55,.454+n*.31,0,.24,.31,5.44)
 for(const k of sides){
  for(let j=-1;j<=1;j++){
   put(.23,windowBlue,k*1.682,1.96,j*1.35,.052,1.36,.45)
   put(.25,white,k*1.69,1.27,j*1.35,.12,.075,.52)
   for(const l of [-1,0,1])put(.243,white,k*1.719,1.966,j*1.35+l*.221,.074,1.406,.038)
   for(const y of [1.668,2.196,2.641])put(.251,white,k*1.717,y,j*1.35,.074,.042,.489)
  }
  put(.19,cream,k*1.16,1.86,2.63,1,3.08,.22)
  panel(.29,cream,[-1.67,3.4,k*2.72],[0,5.2,k*2.72],[1.67,3.4,k*2.72])
  for(let i=0;i<12;i++){
   const z=-2.86+i*.52
   beam(.31+i*.012,timber,[1.8*k,3.32,z],[0,5.2,z],.11)
   put(.48+i*.013,tile,.908*k,4.36,z,2.7,.123,.524,0,'box',0,-k*.807)
  }
 }
 put(.19,cream,0,1.86,-2.61,3.06,3.08,.22)
 put(.24,cream,0,2.96,2.63,1.35,.89,.22)
 put(.26,timber,0,1.44,2.64,1.36,2.29,.166)
 for(let i=0;i<16;i++){
  const a=i*PI/16,b=(i+1)*PI/16
  const arch=t=>[.708*cos(t),2.18+.71*sin(t),2.76]
  panel(.279,timber,[0,2.18,2.76],arch(a),arch(b))
  beam(.31,white,arch(a),arch(b),.12)
 }
 for(const k of sides)put(.31,white,k*.72,1.23,2.76,.13,1.92,.13)
 for(let i=-4;i<=4;i++)put(.322,0xa4774f,.137*i,1.362,2.769,.13,1.969,.049)
 for(const k of sides){
  for(const y of [.84,1.968])put(.342,iron,.417*k,y,2.812,.483,.056,.038)
  put(.345,amber,.091*k,1.314,2.816,.038,.24,.042)
  put(.637,iron,1.841*k,3.38,-.023,.146,.131,6.193)
 }
 for(let i=0;i<18;i++)put(.646,tile,0,5.273,-2.921+.342*i,.227,.118,.333)
 put(.65,white,0,5.16,1.94,.94,.23,1.07)
 for(const k of sides)for(const j of sides)put(.695,cream,k*.373,5.72,1.94+j*.364,.152,1.05,.165)
 put(.713,timber,0,6.119,1.94,.827,.124,.16)
 put(.742,amber,0,5.74,1.94,.48,.64,.48,0,'cone')
 put(.75,amber,0,5.431,1.94,.52,.081,.52,0,'tube')
 put(.777,iron,0,5.327,1.94,.056,.213,.056,0,'tube')
 put(.782,white,0,6.261,1.94,1.109,.14,1.109)
 put(.807,steel,0,6.67,1.94,1.43,.97,1.43,0,'cone')
 cross(put,.89,0,7.36,1.94,.39)
}
function tank(f){
 const {put,cut,beam,panel}=f
 cut(0,0,8.6,8.6)
 pad(f,0,0,0,4.61,4.61,.13,.54)
 put(0,stone,0,-.17,0,4.44,1.1,4.44,0,'tube')
 for(let i=0;i<14;i++){
  const h=.38+i*1.866,w=1.64-i*.01
  put(.01+i*.026,0x80645b,0,h+.933,0,w,1.866,w,0,'tube')
  put(.01+i*.026,iron,0,h,0,w+.054,.079,w+.054,0,'tube')
  const t=.018+i*.026
  for(const k of sides){
   put(t,iron,k*.227,h+.933,1.11,.057,1.87,.057)
   put(t,steel,k*.227,h+.183,.879,.052,.05,.501)
  }
  for(let j=0;j<6;j++)put(t,steel,0,h+.148+.311*j,1.111,.494,.049,.047)
  if(i>0)for(let j=0;j<8;j++){
   const p=l=>[.377*cos(l*PI/8),h+.91,1.11+.551*sin(l*PI/8)]
   beam(t,iron,p(j),p(j+1),.041)
  }
 }
 for(const [b,d] of [[333,22],[93,22],[213,14.4]]){
  const a=PI*b/180,u=sin(a),v=-cos(a)
  for(const k of sides)beam(.39,iron,[u*.75,24.86,v*.75],[u*d-k*v,.1,v*d+k*u],.041)
 }
 const point=(i,j)=>{
  const a=i*PI/12,b=(j/16-.5)*PI,r=4.45*cos(b)
  return [r*cos(a),31.79+4.45*sin(b),r*sin(a)]
 }
 put(.41,copper,0,27.4,0,3.67,2.25,3.67,0,'tube')
 put(.428,steel,0,26.415,0,5.74,.142,5.74,0,'tube')
 for(let i=0;i<24;i++){
  const p=(j,h,r=2.767)=>[r*cos(j*PI/12),h,r*sin(j*PI/12)]
  beam(.429,iron,p(i,26.478),p(i,27.61),.064)
  for(const y of [27.005,27.609])beam(.43,iron,p(i,y),p(i+1,y),.051)
  if(i%3===0)beam(.415,iron,p(i,24.162,.736),p(i,26.395),.113)
 }
 for(let j=0;j<16;j++)for(let i=0;i<24;i++){
  const t=.454+j*.03+i*.0012,a=point(i,j),b=point(i+1,j),c=point(i+1,j+1),d=point(i,j+1)
  if(j)panel(t,i%2?0x856259:0x73554d,a,b,c)
  if(j<15)panel(t,0x745651,a,c,d)
  beam(t,iron,a,d,.071)
  if(j%3===1)beam(t,iron,a,b,.082)
 }
 put(.96,steel,0,36.33,0,1.24,.28,1.24,0,'tube')
}
// Western frontage of the 1996 pedestrian section. The shop runs and
// returns follow the surveyed footprints in court-north and Merak. Timing
// within the documented construction waves is an estimate.
function marketRow(make,f){
 const A=-atan2(6.78,2.61)
 for(const [s,v,w,d,bays,start,end,paint,rise] of [
  [-32.68,21.3,13.67,13.62,4,1988,1990.5,0xe6dfd2,2.94],
  [-14.9,18.8,21.2,8.82,6,1989.5,1992.8,0xd9c29f,2.2],
  [6.4,18.7,20.78,8.8,6,1990,1994,0xe9dfcc,2.29],
  [27.68,18.66,21.15,8.72,6,1991,1995,0xe3ccaf,2.37],
  [44.63,18.87,12.46,9.52,4,1994.9,1996.83,0xe6dfd2,2.41],
  [80.9,21.4,13.43,12.45,4,1994,1996.35,0xe1d4c7,2.96],
  [102.65,21.48,28.31,12.97,8,1995,1996.92,0xc6a591,2.76]
 ]){
  const g=make(...f.point(s,v),A),startPhase=start-1996,duration=end-start
  hall(g,startPhase,duration,0,0,w,d,2,bays,paint,{entry:false,rise})
  for(let i=0;i<bays;i++){
   const x=w*((i+.5)/bays-.5),z=-d*.5,day=startPhase+duration*(.83+.07*i/bays)
   const col=[0x2d544b,0x884335,0x31404c][i%3]
   g.put(day,windowBlue,x,1.66,z-.082,w/bays-.33,2.63,.115)
   g.put(day+.014,frame,x-.45,1.52,z-.17,.08,2.33,.08)
   g.put(day+.02,col,x,3.16,z-.22,w/bays-.05,.41,.36)
   g.put(day+.03,col,x,2.74,z-.68,w/bays-.13,.11,1.27,0,'box',-.18)
  }
 }
 const back=make(...f.point(44.55,41.1),A+PI/2)
 hall(back,-5.8,5.61,0,0,34.12,12.46,2,9,cream,{entry:false,rise:2.87})
}
export const oldSquare=[[93.15,3.12,3.88,5.21],[62.328,38.61,4.4,4.4]]
function avenue(f){
 const {put,cut,height,beam}=f
 // Match the four masks to the centreline and both returns into the
 // court. Local +z points west, opposite to the present-day v axis.
 cut(28.5,2.82,70,10.96)
 cut(5.6,21.17,46.26,7.55)
 cut(55.8,41.06,18.45,18.32)
 cut(95.24,21.39,22.49,7.61)
 // The current fountains opened in 2020. The smaller dated cuts keep
 // neighbouring shops intact after the paving is handed back in 1997.
 f.temporary(24,()=>{
  for(const [s,v,w,d] of oldSquare){
   const n=Math.ceil(w*2),m=Math.ceil(d*2)
   for(let i=0;i<n;i++)for(let j=0;j<m;j++){
    const x=s-w+(i+.5)*2*w/n,z=v-d+(j+.5)*2*d/m
    put(1,(i+j)%3?0xd0caba:0xccc4b8,x,height(x,z)+.134,z,w*2/n+.002,.318,d*2/m+.002)
   }
  }
 })
 // The stone flags follow the actual centreline and terrain.
 for(let i=0;i<49;i++){
  const u=1+2*i
  for(const k of sides){
   const z=k*9.657,y=height(u,z)+.146
   put(.212+.23*i/49,stone,u,y+.079,z,1.994,.42,.155)
   put(.418+.211*i/49,iron,u,y+.214,k*9.515,1.962,.037,.071)
  }
  for(let j=-4;j<=4;j++){
   const v=j*2.14,Y=height(u,v)+.146
   put(0,0xb19f80,u,Y-.133,v,2.001,.64,2.14)
   put(.44+.29*i/49+.07*Math.abs(j)/4,(j===3||j===-3)?0xa87161:i%2?0xddd5c5:0xd0caba,u,Y+.17,v,1.993,.107,2.133)
  }
 }
 for(let i=0;i<11;i++){
  const u=4+i*8,v=7.96,y=height(u,v)+.146,t=.66+.019*i
  put(t,stone,u,y+.311,v,1.8,.25,1.8)
  put(t,0x88745b,u,y+.445,v,1.591,.058,1.584)
  for(const k of sides){
   put(t,stone,u+k*.864,y+.472,v,.119,.147,1.84)
   put(t,stone,u,y+.472,v+k*.864,1.587,.147,.119)
   put(t+.009,timber,u+k*.411,y+1.196,v,.101,1.494,.101)
   put(t+.016,iron,u,y+1.723,v+k*.102,.906,.084,.049)
  }
  put(t+.009,timber,u,y+1.92,v,.3,3.15,.3,0,'tube')
  for(let j=0;j<11;j++){
   const a=j*PI*.765,r=1.5*sin(PI*j/11)
   beam(t+.024,timber,[u,y+1.97+j*.11,v],[u+r*sin(a),y+3.2+j*.263,v+r*cos(a)],.107)
   put(t+.025,j%2?0x60854b:0x749759,u+r*sin(a),y+3.2+j*.263,v+r*cos(a),2.51,2.85,2.22,a,'leaf')
  }
  const Y=height(u+3.8,v)+.146
  for(const k of sides){
   put(t+.042,iron,u+3.8+k*.73,Y+.43,v,.11,.48,.53)
   beam(t+.043,iron,[u+3.8+k*.73,Y+.55,v+.221],[u+3.8+k*.73,Y+1.317,v+.328],.065)
  }
  for(let j=0;j<3;j++)put(t+.05,timber,u+3.8,Y+.947+.147*j,v+.283+j*.023,2.01,.132,.076,0,'box',.14)
  for(let j=0;j<4;j++)put(t+.05,timber,u+3.8,Y+.712,v-.214+.143*j,2.01,.082,.132)
 }
}

function works(make){
 const a=-.98,{cut,point}=make(-366,-322,a)
 cut(-125,26,146,54);cut(17,-8,105,41);cut(73,49,40,39);cut(172,-9,69,45)
 // Surveyed Konjuh mill sheds. Older workshops preceded the long halls.
 const sheds=[
  [9,33,-21,28,.005],[38,60,-11,14,.072],[53,101,17,43,.179],
  [-83,34,-45,-29,.288],[44,76,-45,-21,.369],[85,106,-15,10,.441],
  [-197,-33,-21,0,.512],[-264,-203,5,45,.579],[-198,-129,6,46,.642],
  [-124,-33,6,46,.691],[-126,-35,54,76,.754],[110,238,-47,-21,.816]
 ]
 for(const [u,U,v,V,start] of sheds){
  const f=make(...point((u+U)/2,(v+V)/2),a)
  const {put,beam,panel}=f,w=U-u,d=V-v,n=Math.ceil(w/6),pitch=w/n
  pad(f,start,0,0,w+.9,d+.9,.129,.797)
  put(start,stone,0,-.69,0,w+.52,2.32,d+.52)
  if(start<.01||start>.8)rig(f,start+.006,start+.119,0,-d*.5-1.16,Math.min(23,w),7.49,.093)
  for(const k of sides){
   put(start+.066,stone,w/2-.139,3.87,k*(d/2-.13),.473,7.03,.53)
   put(start+.139,iron,0,7.329,k*(d/2+.204),w+.358,.245,.228)
  }
  put(start+.14,steel,0,10.491,0,w+.408,.212,.371)
  for(let j=0;j<n;j++){
   const x=(j+.5-n/2)*pitch,t=start+.067*j/n
   for(const k of sides){
    put(t,stone,x-pitch/2,3.87,k*(d/2-.13),.53,7.03,.53)
    put(t+.018,brick,x,2.37,k*(d/2-.16),pitch,4.2,.28)
    put(t+.035,windowBlue,x,5.6,k*(d/2-.19),pitch,2.26,.15)
    for(let p=0;p<4;p++)put(t+.044,frame,x-pitch/2+pitch*p/4,5.6,k*(d/2-.09),.088,2.3,.18)
    put(t+.055,cream,x,7.04,k*(d/2-.16),pitch,.78,.28)
    beam(t+.062,steel,[x-pitch/2,7.31,k*d/2],[x-pitch/2,10.34,0],.29)
    put(t+.045,steel,x,5.64,k*(d/2-.089),pitch,.066,.15)
    put(t+.05,cream,x,4.441,k*(d/2-.091),pitch,.129,.433)
    if(k===1)put(t+.064,iron,x-pitch*.5,7.281,0,.146,.205,d-.31)
    for(let p=0;p<4;p++){
     const h=p*.755,z=k*d*(.5-.125*p)
     beam(t+.064,steel,[x-pitch/2,7.29,z],[x-pitch/2,8.047+h,z-k*d*.125],.119)
    }
    const roof=start<.5?0x835548:0x878782
    put(t+.072,roof,x,8.86,k*d/4,pitch+.007,.27,hypot(3.03,d/2)+.42,0,'box',k*atan2(3.03,d/2))
    beam(t+.074,steel,[x-pitch/2,7.498,k*d/2],[x-pitch/2,10.542,0],.086)
    if(!(j%4))put(t+.082,steel,x,3.853,k*(d/2+.19),.173,7.022,.173,0,'tube')
    if(!(j%3)){
     const angle=k*atan2(3.03,d*.5),len=hypot(3.03,d*.5)*.246
     put(t+.082,frame,x,9.473,k*d*.181,pitch*.633,.274,len,0,'box',angle)
     put(t+.083,0x385264,x,9.607,k*d*.181,pitch*.588,.111,len*.924,0,'box',angle)
     for(const q of sides)put(t+.084,steel,x+pitch*.099*q,9.662,k*d*.181,.079,.092,len*.92,0,'box',angle)
    }
   }
  }
  for(const k of sides){
   const x=k*(w/2-.15)
   put(start+.075,stone,x,3.9,0,.3,7.07,d)
   panel(start+.104,cream,[x,7.38,-d/2],[x,10.36,0],[x,7.38,d/2])
   put(start+.115,steel,x+k*.176,3.25,0,.13,5.86,6.8)
   for(const q of sides)put(start+.117,iron,x+k*.219,3.39,3.494*q,.235,5.883,.216)
   put(start+.12,iron,x+k*.535,6.317,0,1.391,.176,7.49)
   for(let j=0;j<6;j++)put(start+.125,windowBlue,x+k*.198,7.989,(j-2.5)*.623,.177,.771,.549)
   for(let i=0;i<8;i++)put(start+.129,0x707670,x+k*.243,.7+.65*i,0,.08,.058,6.7)
  }
 }
 const {put}=make(...point(16,-24),a)
 put(0,stone,0,.13,0,5,2.7,5)
 for(let j=0;j<26;j++){
  const d=4.51-j*.078
  put(.023+j*.0057,j%7===6?iron:0xa45740,0,2.21+j*1.7,0,d,1.7,d,0,'tube')
  put(.028+j*.0057,iron,0,2.97+j*1.7,0,d+.073,.088,d+.073,0,'tube')
 }
 // Lumber stacks parallel to the sawmill.
 for(let j=0;j<14;j++){
  const {put}=make(...point(-77+5.9*j,-24),a)
  for(let i=0;i<6;i++)put(j*.025,0xa4774f,0,.21+i*.29,0,5.6,.25,2.3)
 }
}
function cohort(f,early){
 f.schoolBreak=early+.185
 const {cut,put}=f
 cut(-1,-.4,20,19);cut(-23,-1,13,3.7);cut(20,14,3.6,5.2)
 hall(f,early,.107,1,-13.5,36.7,7.2,3,14,white,{entry:false})
 hall(f,early+.022,.122,2,0,25,19.8,3,10,0xd1ccc1,{entry:false})
 hall(f,early+.068,.117,2.5,14,38.6,8,3,14,white)
 for(let j=0;j<7;j++){
  const x=-33.2+j*3.62
  for(const k of sides){
   put(early+.14+.009*j,stone,x,.079,-1+k*2,.484,.55,.482)
   put(early+.144+.009*j,white,x,2,-1+k*2,.23,3.54,.23)
  }
  put(early+.158+.009*j,cream,x,3.8,-1,3.63,.39,5.34)
 }
}
export const buildSpans={
 dzamija:[1995,2002],
 gradska:[1964,1965],
 crkva:[1972,1973],
 kapelica:[1912,1913],
 kugla:[1970,1971],
 bulevar:[1996,1997],
 konjuh:[1908,1962],
 prva:[1933,1934],
 druga:[1980,1981],
 gimnazija:[2006,2010.748],
 mjesovita:[1976+277/366,1977+276/365]
}
function* build(site,make){
 const {x,z}=site
 switch(site.id){
  case 'dzamija': {
   yield* mosque(make(x,z,.354+PI/4))
   yield
   const wing=make(x,z,.354)
   wing.cut(0,.13,13.54,13.97)
   wing.cut(-23.07,7.38,11.36,8.1)
   buildCourtyard(wing)
   yield
   redWing(wing)
   yield
   mosqueShops(make(94.635,-437.2,-atan2(6.78,2.61)))
   return buildSpans[site.id]
  }
  case 'gradska':{
   const f=make(-2.18+7*cos(1.24),-335.3+7*sin(1.24),-1.24)
   f.cut(0,-5.34,31.53,8.84);f.cut(23.52,-18.58,7.6,6.8)
   for(const k of sides){
    hall(f,k===1?.213:0,.55,k*17.78,-6.35,25.15,12.7,3,8,0xe6b29a,{rise:1.91,entry:false})
    yield
   }
   hall(f,.26,.46,23.52,-18.58,13.76,12.05,3,4,cream,{entry:false,rise:1.45})
   hall(f,.06,.825,0,-5.51,10.39,14.9,4,4,white)
   return buildSpans[site.id]
  }
  case 'crkva':parish(make(x,z,.327));return buildSpans[site.id]
  case 'kapelica':chapel(make(x,z,-1.5428));return buildSpans[site.id]
  case 'kugla':tank(make(x,z,0));return buildSpans[site.id]
  case 'bulevar':{
   const f=make(94.635,-437.2,-atan2(6.78,2.61))
   avenue(f);marketRow(make,f)
   return buildSpans[site.id]
  }
  case 'konjuh':works(make);return buildSpans[site.id]
  case 'prva':{
   const f=make(-458.8,-744.1,5.4*PI/180)
   f.cut(31.16,-9,32.4,11);f.cut(-5.9,1.3,6.3,18.3)
   f.cut(3.5,24.4,14.58,6.25);f.cut(71.4,-5.7,9.23,15.22)
   hall(f,0,.23,-5.15,5.8,10.3,26.4,2,4,cream,{rise:3.86})
   hall(f,.154,.21,3.35,24.2,27.3,10.4,2,10,cream,{rise:3.9})
   hall(f,.33,.444,20.4,-9.6,40.8,19.2,3,17,0xe5b4a0,{rise:1.14,h:3.08,roof:steel})
   hall(f,.707,.136,51.9,-7.45,22.2,14.5,2,8,cream,{entry:false})
   hall(f,.764,.22,71.45,-5.7,16.9,28.6,1,4,0xe5b4a0,{h:6.17})
   return buildSpans[site.id]
  }
  case 'druga':{
   const f=make(336,252,-atan2(26.05,18.41))
   f.cut(-13,-2.55,19.6,11.85);f.cut(20,4.3,17.5,9.03)
   hall(f,0,.52,-12,-2.5,32,21,3,12,0xe2c88b,{h:3.2})
   hall(f,.42,.21,8.99,4,10,4,1,4,white,{entry:false})
   hall(f,.6,.389,24.95,5.7,21.91,12.4,1,6,cream,{h:6.1})
   return buildSpans[site.id]
  }
  case 'gimnazija':
  case 'mjesovita':{
   const f=make(170,-59,.31)
   cohort(f,0)
   const g=make(199.7,-68.5,-1.25)
   g.cut(0,0,20.11,9.54)
   hall(g,.21,.771,0,0,37.25,13.79,3,14,0xd39861)
   return buildSpans[site.id]
  }
 }
}
