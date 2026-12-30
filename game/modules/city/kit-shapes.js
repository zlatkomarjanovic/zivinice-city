// Terrace furniture, trolleys and troughs of the kit, computed anew. The files in ../Assets/Kit
// stay as they are; kit.js calls refineKit after loading, and every place that uses the asset gets
// the new shape in the same size, place and finish, with three levels: 0 close by, 1 across the
// street, 2 far away. A new finish takes the material of the part it replaces.
import {bag,sheet,tube,block,turned,loft,through,canopy,valance,geometry,steps} from './cloth.js'
const {PI,sin,cos,abs,max,min,hypot,floor}=Math
const mirror=(pts,x=-1)=>pts.map(p=>[p[0]*x,p[1],p[2]])
// A dished seat with a rounded edge and a front that falls away. Middle x 0, z along the depth.
function seat(b,y,w,d,thick,{dish=.014,front=.012,z=0,sides=32,hex,power=3.4,rough=false}={}){
 const ring=a=>{const c=cos(a),s=sin(a),k=(abs(c)**power+abs(s)**power)**(-1/power);return [c*k,s*k]}
 const r=thick/2,rows=rough?[[0,1],[.9,1],[1,0],[.9,-1],[0,-1]]:[[0,1],[.35,1],[.65,1],[.86,1],[.955,.92],[.99,.5],[1,0],[.985,-.6],[.94,-1],[0,-1]]
 const at=t=>{const i=min(rows.length-2,floor(t)),q=t-i;return [0,1].map(k=>rows[i][k]+(rows[i+1][k]-rows[i][k])*q)}
 return sheet(b,(s,t)=>{const [k,h]=at(t),[c,e]=ring(s),X=c*k,Z=e*k,hollow=h>0?dish*(1-min(1,X*X+Z*Z))*h:0;return [X*w/2,y+h*r-hollow-front*max(0,Z-.55)**2*4.9,z+Z*d/2]},steps(0,2*PI,sides),rows.map((_,i)=>i),{hex,out:p=>[p[0]*.1,p[1]-y+dish*.6,(p[2]-z)*.1]})
}
// A bent board across the back: hollow towards the sitter, rounded on all edges.
function board(b,y,z,w,h,thick,{bend=.028,lean=.1,cols=8,sides=12,hex}={}){
 const rows=steps(-1,1,cols).map(u=>{const e=1-max(0,(abs(u)-.8)/.2)**3*.28;return [u*w/2,y,z-bend*(1-u*u),thick/2,h/2*e]})
 const at=b.p.length/3;loft(b,rows,hex,{sides,e:3,axis:'x'})
 for(let i=at;i<b.p.length/3;i++){b.p[3*i+2]-=(b.p[3*i+1]-y)*lean}
 return b
}
// Bistro chair: one bent tube from the back feet over the back rest, one under the front of the seat.
export function chairAlu(level=0){
 const iron=bag(),wood=bag(),n=[9,6,4][level],k=[4,2,1][level],T={sides:n,smooth:k}
 const back=[[-.195,0,-.215],[-.195,.22,-.2],[-.198,.43,-.198],[-.2,.62,-.214],[-.2,.8,-.236],[-.19,.846,-.242],[-.16,.862,-.244],[0,.864,-.258],[.16,.862,-.244],[.19,.846,-.242],[.2,.8,-.236],[.2,.62,-.214],[.198,.43,-.198],[.195,.22,-.2],[.195,0,-.215]]
 const front=[[-.198,0,.205],[-.194,.2,.194],[-.19,.39,.184],[-.176,.424,.18],[-.14,.43,.178],[0,.43,.178],[.14,.43,.178],[.176,.424,.18],[.19,.39,.184],[.194,.2,.194],[.198,0,.205]]
 tube(iron,back,.0112,0xffffff,T);tube(iron,front,.0112,0xffffff,T)
 for(const s of [-1,1]){
  tube(iron,mirror([[.192,.4,.184],[.192,.424,.15],[.194,.426,0],[.197,.424,-.17],[.198,.41,-.198]],s),.009,0xffffff,{...T,caps:false})
  if(level<2)tube(iron,mirror([[.194,.17,.194],[.2,.165,0],[.196,.17,-.202]],s),.0072,0xffffff,{...T,caps:false})
  if(!level)for(const z of [-.215,.205])turned(iron,s*(z<0?.195:.198),0,z,[[0,0],[.0145,0],[.0155,.004],[.0145,.026],[.011,.03]],0xffffff,{sides:10})
 }
 if(level<2)tube(iron,[[-.2,.166,0],[0,.16,0],[.2,.166,0]],.0072,0xffffff,{...T,caps:false})
 if(level<2)seat(wood,.45,.42,.415,.022,{z:-.002,sides:level?16:28,rough:level>0});else block(wood,0,.449,0,.42,.024,.41,0xffffff,{r:.006})
 for(const [y,z] of [[.735,-.216],[.605,-.2]])board(wood,y,z,.405,level?.085:.088,.014,{bend:.022,lean:.12,cols:[10,5,2][level],sides:[14,8,4][level]})
 // The rivets that hold the boards.
 if(!level)for(const [y,z] of [[.735,-.206],[.605,-.189]])for(const x of [-.192,.192])turned(iron,x,y,z,[[0,-.006],[.007,-.004],[.0075,0],[.007,.004],[0,.006]],0xffffff,{sides:8})
 return {iron_black:iron,'wood_natural|#a8794a':wood}
}
// Wooden café chair: turned legs, back posts that lean and bend, a crest rail and three splats.
export function chairWood(level=0){
 const dark=bag(),wood=bag(),n=[10,7,4][level],k=[4,2,1][level]
 for(const s of [-1,1]){
  tube(dark,mirror([[.192,0,.2],[.19,.15,.196],[.186,.43,.186]],s),t=>.0125+.0062*t,0xffffff,{sides:n,smooth:k})
  tube(dark,mirror([[.196,0,-.224],[.19,.2,-.2],[.19,.44,-.192],[.192,.62,-.202],[.194,.78,-.222],[.192,.888,-.24]],s),t=>.0135+.0055*sin(PI*min(1,t*1.15)),0xffffff,{sides:n,smooth:k})
  tube(dark,mirror([[.19,.19,.194],[.193,.185,0],[.19,.19,-.202]],s),t=>.008+.0045*sin(PI*t),0xffffff,{sides:n,smooth:k,caps:false})
  if(level<2)block(dark,s*.183,.415,-.004,.022,.05,.36,0xffffff,{r:.004})
 }
 tube(dark,[[-.189,.235,.193],[0,.235,.196],[.189,.235,.193]],t=>.008+.0045*sin(PI*t),0xffffff,{sides:n,smooth:k,caps:false})
 tube(dark,[[-.189,.235,-.199],[0,.235,-.203],[.189,.235,-.199]],t=>.008+.0045*sin(PI*t),0xffffff,{sides:n,smooth:k,caps:false})
 if(level<2)for(const z of [.18,-.19])block(dark,0,.415,z,.36,.05,.02,0xffffff,{r:.004})
 if(level<2)seat(wood,.45,.44,.43,.034,{dish:.016,front:.01,sides:level?16:30,rough:level>0});else block(wood,0,.45,0,.44,.036,.42,0xffffff,{r:.008})
 board(dark,.868,-.216,.41,.068,.022,{bend:.03,lean:.14,cols:[12,6,2][level],sides:[16,8,4][level]})
 board(dark,.56,-.182,.37,.036,.018,{bend:.02,lean:.1,cols:[8,4,1][level],sides:[12,8,4][level]})
 for(const x of [-.115,0,.115]){const m=.03*(1-(x/.205)**2)
  loft(dark,[[x,.57,-.178-m*.7,.014,.0055],[x,.65,-.19-m*.8,.017,.006],[x,.76,-.206-m*.9,.017,.006],[x,.85,-.214-m,.0135,.0055]],0xffffff,{sides:[12,8,4][level],e:3,axis:'y'})}
 return {'wood_painted|#3b2a20':dark,'wood_natural|#a8794a':wood}
}
// Parasol 3 by 3 metres: pole, slider, eight ribs with stays, hung cloth, a cap over the vent.
export function parasolParts(cloth,stripe,level=0){
 const metal=bag(),top=bag(),strip=bag(),low=2.65,high=2.91,n=[20,12,6][level]
 tube(metal,[[0,.09,0],[0,2.88,0]],.03,0xffffff,{sides:n})
 if(level<2){turned(metal,0,.09,0,[[.03,0],[.062,0],[.062,.012],[.05,.022],[.05,.13],[.046,.142],[.03,.145]],0xffffff,{sides:n})
  turned(metal,0,2.12,0,[[.03,-.05],[.044,-.05],[.05,-.04],[.05,.02],[.058,.028],[.058,.05],[.03,.056]],0xffffff,{sides:n})}
 turned(metal,0,2.9,0,[[.045,-.05],[.045,.01],[.026,.045],[.018,.058],[.024,.072],[.022,.088],[.012,.098],[0,.1]],0xffffff,{sides:level?8:14})
 const q=canopy(top,{R:1.5,low,high,detail:2-level,hang:0}),K={sides:[8,5,3][level],caps:!level}
 canopySkirt(strip,q,level)
 for(let k=0;k<8;k++){
  const under=t=>{const p=q.point(k,t);return [p[0],p[1]-.016,p[2]]}
  tube(metal,steps(.03,.985,[6,3,2][level]).map(under),t=>.0095-.003*t,0xffffff,K)
  if(level<2){const e=under(k%2?.42:.52);tube(metal,[[e[0]*.05,2.15,e[2]*.05],[e[0]*.55,2.15+(e[1]-2.15)*.55,e[2]*.55],e],.0068,0xffffff,K)}
 }
 // The crank on the pole.
 if(!level){block(metal,0,1.25,.045,.05,.09,.05,0xffffff);tube(metal,[[0,1.25,.07],[0,1.25,.11],[.02,1.25,.12],[.1,1.25,.12],[.11,1.25,.13],[.11,1.25,.19]],.0065,0xffffff,{sides:8,smooth:3})}
 return {aluminium:metal,[cloth]:top,[stripe]:strip}
}
function canopySkirt(b,q,level){
 const bows=5,m=bows*8
 valance(b,s=>q.point(s/bows,1),m,.22,s=>[cos(s/bows*q.A),0,sin(s/bows*q.A)],{hex:0xffffff,cols:[6,3,1][level],rows:level?1:2,wave:.012})
}
// Shopping trolley with a real wire basket on a bent tube frame and four castors.
export function trolley(level=0,parts={metal_galvanized:bag(),'plastic|#d44a2a':bag(),rubber:bag()},[ox,oy,oz]=[0,0,0]){
 const M=parts.metal_galvanized,G=parts['plastic|#d44a2a'],R=parts.rubber,P=(x,y,z)=>[ox+x,oy+y,oz+z]
 const wire=(pts,r,sides=level?3:5,smooth=0)=>tube(M,pts.map(p=>P(...p)),r,0xffffff,{sides,smooth,caps:false})
 // The rim is as wide as the old basket, the floor a little narrower and shorter at the front.
 const back=-.45,front=.395,wide=.275,y0=.415,y1=.635,narrow=.225,nose=.335
 const cut=(t,q=0)=>[wide+(narrow-wide)*(1-t)-.0*q,y0+(y1-y0)*t,front+(nose-front)*(1-t)]
 const ring=(t,r,sides)=>{const [w,y,f]=cut(t);wire([[-w,y,back],[-w,y,f-.05],[-w+.015,y,f-.015],[-w+.05,y,f],[w-.05,y,f],[w-.015,y,f-.015],[w,y,f-.05],[w,y,back],[-w,y,back]],r,sides)}
 ring(1,.0062,level?5:8);ring(0,.005,level?4:7);for(const t of level?[.5]:[.25,.5,.75])ring(t,.0024)
 const long=level>1?.2:level?.1:.05,n=Math.round((front-back)/long),c=Math.round(2*narrow/long)
 for(let i=1;i<n;i++){const t=i/n;for(const s of [-1,1]){const a=cut(1),b=cut(0);wire([[s*a[0],a[1],back+(a[2]-back)*t],[s*b[0],b[1],back+(b[2]-back)*t]],.0024)}
  const z=back+(nose-back)*t;if(!(i%2)||level)wire([[-narrow,y0,z],[narrow,y0,z]],.0026)}
 for(let i=1;i<c;i++){const u=-1+2*i/c;wire([[u*wide,y1,front],[u*narrow,y0,nose],[u*narrow,y0,back],[u*wide,y1,back]],.0024)}
 // Frame: down from the handle, bent forward along the wheels.
 for(const s of [-1,1]){
  const t=[[s*.25,.95,-.49],[s*.252,.93,-.485],[s*.255,.62,-.455],[s*.25,.3,-.435],[s*.25,.17,-.41],[s*.248,.14,-.36],[s*.24,.14,0],[s*.225,.14,.36]]
  wire(t,.0105,[10,6,4][level],[4,2,1][level]);wire([[s*.235,.14,.12],[s*.232,.28,.18],[s*.225,y0,.22]],.008,[8,5,3][level],level?1:3)
  if(level<2)turned(G,ox+s*.25,oy+.95,oz-.49,[[0,-.018],[.018,-.016],[.02,0],[.018,.016],[0,.018]],0xffffff,{sides:10})
 }
 wire([[-.24,.14,-.1],[.24,.14,-.1]],.008,[8,5,3][level]);wire([[-.226,.14,.33],[.226,.14,.33]],.008,[8,5,3][level])
 tube(G,[P(-.25,.95,-.49),P(-.13,.952,-.494),P(.13,.952,-.494),P(.25,.95,-.49)],t=>.0135+.003*sin(PI*t),0xffffff,{sides:[14,8,4][level]})
 // Castors: fork, axle, wheel with a round tread.
 for(const s of [-1,1])for(const z of [-.39,.33]){
  const x=s*(z<0?.25:.226)
  if(level<2){for(const e of [-1,1])loft(M,[[ox+x+e*.017,oy+.058,oz+z,.0022,.012],[ox+x+e*.017,oy+.1,oz+z+.006,.0022,.014],[ox+x+e*.013,oy+.122,oz+z+.01,.003,.015]],0xffffff,{sides:8,axis:'y'})
   tube(M,[P(x,.118,z+.01),P(x,.142,z+.01)],.012,0xffffff,{sides:8});tube(M,[P(x-.021,.06,z),P(x+.021,.06,z)],.005,0xffffff,{sides:6})}
  wheel(R,[ox+x,oy+.06,oz+z],.05,.026,[20,12,8][level],level?3:6)
 }
 return parts
}
// A tyre or roller about an axle along x.
function wheel(b,[x,y,z],r,w,sides,rows){
 const line=rows>3?[[.3,-.5],[.86,-.5],[.96,-.36],[1,-.14],[1,.14],[.96,.36],[.86,.5],[.3,.5],[.3,-.5]]:[[0,-.5],[.93,-.5],[1,0],[.93,.5],[0,.5]]
 const at=t=>{const i=min(line.length-2,floor(t)),q=t-i;return line[i].map((v,k)=>v+(line[i+1][k]-v)*q)}
 sheet(b,(s,t)=>{const [k,u]=at(t);return [x+u*w,y+k*r*cos(s),z+k*r*sin(s)]},steps(0,2*PI,sides),line.map((_,i)=>i),{out:p=>[(p[0]-x)*.3,p[1]-y,p[2]-z]})
}
// What grows in the concrete trough: seven dense low shrubs of folded leaves, geraniums between
// them and shoots over the edge. Soil at .47 m, inner size 1.08 by .3 m.
export function troughPlants(level=0){
 const b=bag(),greens=[0x3f6230,0x55793a,0x6b8c44,0x486f36,0x2f4d29]
 let seed=4127;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 // A pointed leaf, folded along its middle, both sides present.
 function leaf(p,dir,len,wide,hex,droop){
  const a=Math.atan2(dir[2],dir[0]),up=dir[1],c=cos(a),s=sin(a)
  sheet(b,(u,t)=>{const w=wide*sin(PI*min(1,.1+.9*t**.8))*u,h=up*len*t-droop*t*t+abs(u)*wide*.42*(1-t*.6),d=len*t*max(.25,1-abs(up)*.6);return [p[0]+c*d-s*w,p[1]+h,p[2]+s*d+c*w]},[-1,0,1],[0,.55,1],{hex,thick:.0007,rim:false})
 }
 const plants=7,leaves=[58,24,10][level],k=[1,1.45,2.1][level]
 for(let i=0;i<plants;i++){
  const x=-.47+i*.94/(plants-1)+(rnd()-.5)*.03,z=(i%2?-.04:.045),tall=.2+.09*rnd(),wide=.13+.03*rnd()
  for(let j=0;j<leaves;j++){
   const e=1-.97*(j+.5)/leaves,a=j*2.39996+i,r=Math.sqrt(1-e*e),shell=.72+.28*rnd()
   const p=[x+cos(a)*r*wide*shell,.468+max(.01,e*tall*shell),z+sin(a)*r*wide*shell*.86]
   leaf(p,[cos(a+rnd()-.5),.2+.75*e,sin(a+rnd()-.5)],(.058+.025*rnd())*k,(.0155+.006*rnd())*k,greens[(i+j)%5],.022*k)
  }
  if(level<2)for(let j=0;j<4;j++){const a=j*1.7+i,q=[x,.47,z],e=[x+cos(a)*wide*.55,.47+tall*.75,z+sin(a)*wide*.5];tube(b,[q,[(q[0]+e[0])/2,.5+tall*.3,(q[2]+e[2])/2],e],.0035,0x5c4a34,{sides:4,caps:false})}
  // Umbels of red and pink flowers, five petals each.
  if(i%2)for(let m=0;m<[3,2,1][level];m++){
   const a=m*2.1+i,h=[x+cos(a)*wide*.5,.47+tall+.045+.02*rnd(),z+sin(a)*wide*.42],col=i%4===1?0xc02a33:0xd76f8e
   if(level<2)tube(b,[[x+cos(a)*.03,.5,z+sin(a)*.03],[h[0],h[1]-.012,h[2]]],.0022,0x5f7f40,{sides:4,caps:false})
   for(let f=0;f<[8,5,4][level];f++){
    const y=1-1.3*(f+.5)/[8,5,4][level],r=Math.sqrt(max(0,1-y*y)),t=f*2.4+a,c=[h[0]+cos(t)*r*.026,h[1]+y*.02,h[2]+sin(t)*r*.026]
    for(let g=0;g<(level?3:5);g++)leaf(c,[cos(g*PI*2/(level?3:5)+f),.45,sin(g*PI*2/(level?3:5)+f)],level?.022:.0155,level?.0085:.0058,col,.004)
   }
  }
 }
 return b
}
export const shapes={cafe_chair_alu:chairAlu,cafe_chair_wood:chairWood,
 cafe_parasol_green:l=>parasolParts('fabric_awning|#1f6b3f','fabric_awning|#f1efe4',l),
 cafe_parasol_red:l=>parasolParts('fabric_awning|#a8262c','fabric_awning|#f1efe4',l),
 cafe_parasol_cream:l=>parasolParts('fabric_awning|#e8dec4','fabric_awning|#8b6f4e',l),
 retail_trolley:l=>trolley(l),
 retail_trolley_shelter:l=>{const p=trolley(l,undefined,[-.1,.06,2.6]);for(let i=1;i<5;i++)trolley(l,p,[-.1,.06,2.6-.55*i]);return p}}
// Put the shapes into the loaded kit. The finish of a part is its name in the file.
export function refineKit(T,models){
 const done=[]
 for(const [name,make] of Object.entries(shapes))try{
  const model=models.get(name);if(!model)continue
  const old=model.levels,finish=new Map(),kept=[]
  for(const [i,level] of old.entries())level.traverse(o=>{
   if(!o.isMesh)return
   const key=o.userData.finish||o.material.name
   if(!finish.has(key))finish.set(key,o.material);(kept[i]??=[]).push([key,o])
  })
  const levels=[0,1,2].map(l=>{
   const parts=make(l),g=new T.Group();g.name='LOD'+l
   for(const [key,b] of Object.entries(parts)){
    if(!finish.has(key))throw Error('no finish '+key)
    const m=new T.Mesh(geometry(T,b,{color:false}),finish.get(key));m.name=name+'.'+key;g.add(m)
   }
   // Parts that were right stay: the concrete foot, the slab and roof of the shelter.
   for(const [key,o] of kept[min(l,kept.length-1)])if(!parts[key]){const m=new T.Mesh(o.geometry,o.material);m.name=o.name;o.updateWorldMatrix(true,false);m.applyMatrix4(o.matrixWorld);g.add(m)}
   return g
  })
  place(model,levels);done.push(name)
 }catch(e){console.warn('[kit] shape',name,e)}
 const trough=models.get('cafe_planter_trough')
 if(trough)try{
  const leaf=new T.MeshStandardMaterial({vertexColors:true,roughness:.72,metalness:0,envMapIntensity:.5});leaf.name='planter_leaves'
  const base=trough.levels[0]
  place(trough,[0,1,2].map(l=>{const g=new T.Group();g.name='LOD'+l;const c=base.clone();c.name='korito';g.add(c);const m=new T.Mesh(geometry(T,troughPlants(l),{uv:false}),leaf);m.name='bilje';g.add(m);return g}));done.push('cafe_planter_trough')
 }catch(e){console.warn('[kit] shape trough',e)}
 return done
 function place(model,levels){
  const root=new T.Group();root.name=model.scene.name;root.userData=model.scene.userData;root.add(...levels)
  root.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true})
  root.updateMatrixWorld(true);model.scene=root;model.levels=levels
 }
}
// Tyres of the street cars that were turned with some twenty sides get forty, a round shoulder,
// three grooves and a bulging wall, within the old outline. The rim stays. Positions, normals,
// tone and hub are the packed streams of fleet.js.
// Specialize the cloth sampler for a closed tyre profile. Reuse the
// angular and profile derivatives across the grid and emit only P, N, I.
function tyreSheet(b,line,w,c,h,sides){
 const [x0,y0,z0]=w.at,Q=line.length,angles=steps(0,2*PI,sides)
 const es=angles.at(-1)*1e-4,et=(Q-1)*1e-4
 const sample=t=>{
  const i=min(Q-2,floor(t)),q=t-i,[r,x]=line[i],[s,y]=line[i+1]
  return [r+(s-r)*q,x0+c+(x+(y-x)*q)*h]
 }
 const rows=line.map((_,i)=>[...sample(i),...sample(max(0,i-et)),...sample(min(Q-1,i+et))])
 const count=angles.length*Q,at=new Uint32Array(count),p=new Float64Array(count*3),n=new Float64Array(count*3)
 let turn=0,k=0
 for(const s of angles){
  const l=max(0,s-es),r=min(angles.at(-1),s+es)
  const cl=cos(l),sl=sin(l),cr=cos(r),sr=sin(r),cs=cos(s),ss=sin(s)
  for(const [a,x,r0,u,r1,v] of rows){
   const y=y0+a*cs,z=z0+a*ss
   const dy=(y0+a*cr)-(y0+a*cl),dz=(z0+a*sr)-(z0+a*sl)
   const ex=v-u,ey=(y0+r1*cs)-(y0+r0*cs),ez=(z0+r1*ss)-(z0+r0*ss)
   const nx=dy*ez-dz*ey,ny=dz*ex,nz=-dy*ex,len=hypot(nx,ny,nz)||1
   p[k]=x;p[k+1]=y;p[k+2]=z;n[k]=nx/len;n[k+1]=ny/len;n[k+2]=nz/len
   turn+=n[k]*((x-x0-c)*.4)+n[k+1]*(y-y0)+n[k+2]*(z-z0)
   k+=3
  }
 }
 const sign=turn<0?-1:1
 function vertex(i){
  if(at[i])return at[i]-1
  const j=i*3
  b.p.push(p[j],p[j+1],p[j+2]);b.n.push(sign*n[j],sign*n[j+1],sign*n[j+2])
  at[i]=b.p.length/3
  return at[i]-1
 }
 for(let i=1;i<angles.length;i++)for(let j=1;j<Q;j++){
  const t=i*Q+j,a=vertex(t-Q-1),b0=vertex(t-1),d=vertex(t),e=vertex(t-Q)
  if(sign<0)b.i.push(a,d,b0,a,e,d)
  else b.i.push(a,b0,d,a,d,e)
 }
}
export function roundTyres(T,geo,sides=40){
 const {position:P,normal:N,tone:C,hub:H}=geo.attributes,ix=geo.index.array,solid=geo.groups[0]?.count??ix.length,sets=new Map()
 const of=i=>{const v=ix[i];return H.getY(v)>10&&H.getW(v)%10===6?H.getX(v)*65536+H.getZ(v):null}
 // Dense tyres stay as authored. Count faces before any polar sampling.
 for(let i=0;i<solid;i+=3){
  const key=of(i);if(key===null)continue
  let w=sets.get(key);if(!w)sets.set(key,w={r0:9,r1:0,x0:9,x1:-9,ring:new Set(),v:ix[i],at:[H.getX(ix[i])*.001,H.getY(ix[i])*.001,H.getZ(ix[i])*.001],faces:[]})
  if(w.faces.length<=250)w.faces.push(i)
 }
 for(const [key,w] of sets){
  if(w.faces.length>250){sets.delete(key);continue}
  const points=[]
  for(const i of w.faces)for(let j=0;j<3;j++){
   const v=ix[i+j],x=P.getX(v)-w.at[0],y=P.getY(v)-w.at[1],z=P.getZ(v)-w.at[2],r=hypot(y,z)
   w.r0=min(w.r0,r);w.r1=max(w.r1,r);w.x0=min(w.x0,x);w.x1=max(w.x1,x);points.push(r,Math.atan2(y,z))
  }
  for(let j=0;j<points.length;j+=2)if(points[j]>w.r1*.985)w.ring.add(Math.round((points[j+1]+PI)/(2*PI)*180)%180)
  if(w.ring.size>=34)sets.delete(key)
 }
 if(!sets.size)return geo
 const b=bag(),from=[]
 for(const w of sets.values()){
  const at=b.p.length/3,c=(w.x0+w.x1)/2,h=(w.x1-w.x0)/2,d=w.r1-w.r0,g=.011
  const half=[[w.r0,.8],[w.r0+d*.12,.9],[w.r0+d*.45,1],[w.r0+d*.78,.965],[w.r1-d*.075,.86],[w.r1,.74],[w.r1,.5],[w.r1-g,.485],[w.r1-g,.43],[w.r1,.415],[w.r1,.05],[w.r1-g,.035]]
  const line=[...half.map(([r,x])=>[r,-x]),...half.map(([r,x])=>[r,x]).reverse()]
  tyreSheet(b,line,w,c,h,sides)
  from.push([at,b.p.length/3,w])
 }
 const n=P.count,m=b.p.length/3,out=new T.BufferGeometry()
 for(const [name,a] of [['position',P],['normal',N],['tone',C],['hub',H]]){
  const k=a.itemSize,to=new a.array.constructor((n+m)*k)
  if(a.isInterleavedBufferAttribute)for(let i=0;i<n;i++)for(let j=0;j<k;j++)to[i*k+j]=a.array[a.offset+i*a.data.stride+j]
  else to.set(a.array.subarray(0,n*k))
  const unit=a.normalized&&to instanceof Int16Array?32767:1
  for(const [p,q,w] of from)for(let i=p;i<q;i++)for(let j=0;j<k;j++){
   const v=name==='position'?b.p[3*i+j]:name==='normal'?(j<3?b.n[3*i+j]*unit:0):a.isInterleavedBufferAttribute?a.array[a.offset+w.v*a.data.stride+j]:a.array[w.v*k+j]
   to[(n+i)*k+j]=unit>1?Math.round(v):v
  }
  out.setAttribute(name,new T.BufferAttribute(to,k,a.normalized))
 }
 let body=b.i.length+solid
 for(const w of sets.values())body-=w.faces.length*3
 const index=new (n+m>=65536?Uint32Array:Uint16Array)(body+ix.length-solid)
 let cursor=0
 for(let i=0;i<solid;i+=3)if(!sets.has(of(i))){
  index[cursor++]=ix[i];index[cursor++]=ix[i+1];index[cursor++]=ix[i+2]
 }
 for(let i=0;i<b.i.length;i++)index[cursor++]=b.i[i]+n
 index.set(ix.subarray(solid),cursor)
 out.setIndex(new T.BufferAttribute(index,1))
 if(geo.groups.length){out.addGroup(0,body,0);out.addGroup(body,ix.length-solid,1)}
 out.userData={...geo.userData}
 return out
}
