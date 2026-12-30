import {meshes,noise,rnd,smooth} from './mosque-mesh.js'
import {valance,menu} from './mosque-paint.js'
import {finishes,panels,onLine,glazing,datum} from './mosque-body.js'
// Forecourt of the shops: awning and terrace of the milk restaurant Jasmina, the
// beds of split stone and stone balls. The kiosk is drawn in walk-centre.js. Read in Walk01
// second 518 and the street photograph. Wing axes, see mosque-body.js.
const yaw=.354,c=Math.cos(yaw),s=Math.sin(yaw),{sin,cos,PI,hypot,max}=Math
const world=(u,v)=>[115.63+c*u+s*v,-305.72-s*u+c*v]
// The awning is 8.7 m long. Both pictures agree on it within half a metre.
export const awning={a:1.7,b:10.4,back:13.95,front:15.75,top:2.79,low:2.47}
export const beds=[
 [[-9.1,15.6],[-2.6,15.8],[-2.6,18.2],[-9.1,17.6]],
 [[-1.7,15.9],[2.5,15.5],[3.7,16.8],[1,18.8],[-1.7,18.4]]
]
export const round={u:7.5,v:17.75,r:1.24}
// The last four keep the places of the first model, its fifth stood in the round bed.
const balls=[[10.75,14.95,.27],[12.6,25.9,.33],[14.4,26.1,.33],[2.7,19.68,.35],[5.02,19.17,.35],[15.47,12.66,.35],[16.64,11,.35]]
// The posts of the awning. The corner one can be seen down to the ground.
const posts=[1.8,6.1,10.3]
const tones=[[.92,.88,.8],[.74,.72,.69],[.62,.6,.57],[.86,.8,.7],[.7,.64,.57],[.98,.95,.9]]
// Rough blocks in four courses, each with its own size, depth and tone.
function wall(M,line,y,closed){
 const N=line.length-(closed?0:1)
 for(let k=0;k<N;k++){
  const [u0,v0]=line[k],[u1,v1]=line[(k+1)%line.length],l=hypot(u1-u0,v1-v0),a=Math.atan2(-(v1-v0),u1-u0),e=[(u1-u0)/l,(v1-v0)/l]
  const g=y((u0+u1)/2,(v0+v1)/2)
  M.box('mortar',(u0+u1)/2,g-.2,(v0+v1)/2,l,.73,.2,a,{skip:'b'})
  for(let j=0;j<4;j++){
   let d=-.1*rnd(k*7+j,3)
   for(let i=0;d<l-.03;i++){
    const w=.13+.13*rnd(i+k*31,j+5),m=Math.min(l+.05,d+w),q=(d+m)/2,t=tones[Math.floor(6*rnd(i*3+k,j+11))],h=.128+.022*rnd(i,j+k*5)
    M.box('split',u0+e[0]*q,g-.02+j*.146,v0+e[1]*q,m-d-.012,h,.27+.055*rnd(i+j,k+17),a+.05*(rnd(i,k+j)-.5),{skip:'b',tint:()=>t})
    d=m
   }
  }
 }
}
const circle=(u,v,r,n)=>Array.from({length:n},(_,i)=>[u+r*sin(i*2*PI/n),v+r*cos(i*2*PI/n)])
// One picnic set of varnished pine: table with two benches on common trestles.
function table(M,u,v,g,a,tilt=0){
 const C=cos(a),S=sin(a),t=tilt,at=(x,y,z)=>{const Y=y*cos(t)+z*sin(t),Z=-y*sin(t)+z*cos(t);return [u+C*x+S*Z,g+Y+(tilt?.32:0),v-S*x+C*Z]}
 const tone=k=>()=>{const d=.8+.35*rnd(k,Math.round(u*9));return [d,d*.97,d*.92]}
 const board=(x0,x1,y,z,w,h,k)=>M.bar('pine',at(x0,y,z),at(x1,y,z),w,h,{tint:tone(k)})
 for(let i=0;i<5;i++)board(-.88,.88,.75,-.3+i*.15,.138,.035,i)
 for(const e of [-1,1]){
  for(let i=0;i<2;i++)board(-.88,.88,.44,e*(.62+i*.145),.13,.035,i+7*e)
  board(-.88,.88,.72,e*.92,.03,.12,3*e);board(-.88,.88,.88,e*.95,.03,.12,4*e)
 }
 for(const x of [-.66,.66]){
  for(let i=0;i<3;i++)M.bar('pine',at(x,.02,-.13+i*.13),at(x,.73,-.13+i*.13),.045,.125,{tint:tone(i+20)})
  M.bar('pine',at(x,.37,-.8),at(x,.37,.8),.05,.1,{tint:tone(25)})
  for(const e of [-1,1]){M.bar('pine',at(x,.03,e*.48),at(x,.42,e*.72),.045,.12,{tint:tone(26)});M.bar('pine',at(x,.4,e*.82),at(x,.95,e*.95),.045,.09,{tint:tone(27)})}
 }
}
function cafe(M,y){
 const {a,b,back,front,top,low}=awning,n=58
 // Cloth with a light sag between its ribs, the scalloped edge hangs from it.
 const sag=x=>.035*Math.abs(sin((x-a)*PI/1.45))
 for(const under of [0,1])M.grid('awning',(i,j)=>{const u=a+(b-a)*(under?1-i:i);return [u,low+(top-low)*j-sag(u)*(1-Math.abs(2*j-1))-under*.012,front+(back-front)*j]},n,6,{tint:()=>under?.42:1})
 for(const f of [0,1])M.grid(f?'awning':'valance',(i,j)=>{const t=f?1-i:i,u=a+(b-a)*t;return [u,low-(1-j)*(.235+.045*Math.abs(sin(t*PI*24))),front+.02+.018*sin(t*PI*24)-f*.008]},144,1,{uv:(i,j)=>[i,j],flip:false,tint:()=>f?.5:1})
 // Closed ends.
 for(const [u,k] of [[a,0],[b,1]])M.grid('awning',(i,j)=>{const t=k?1-i:i,z=back+(front-back)*t,h=top+(low-top)*t;return [u,h-.2*(1-j)*t,z]},6,1,{smooth:false,tint:()=>.8})
 M.bar('greenpaint',[a,low-.03,front],[b,low-.03,front],.05,.05)
 for(const u of posts){
  const g=y(u,front)
  M.box('greenpaint',u,g-.1,front,.08,low-g+.08,.08,0,{skip:'b',tint:p=>p[1]<g+.12?.6:1})
  M.box('greenpaint',u,g+.003,front,.18,.012,.18)
  M.bar('greenpaint',[u,top-.06,back],[u,low-.05,front],.045,.05)
 }
 // Six white pots with dry stems under the front beam.
 for(let i=0;i<6;i++){
  const u=2.9+i*1.43+(i>2?.22:0),z=front-.12,h=1.72-.03*(i%2)
  M.lathe('pot',u,z,[[.075,h],[.085,h+.01],[.118,h+.16],[.128,h+.165],[.128,h+.18],[.1,h+.175]],14)
  M.lathe('soil',u,z,[[.11,h+.155],[0,h+.16]],10)
  for(let q=0;q<3;q++){const t=q*2.094;M.bar('pot',[u+.118*sin(t),h+.17,z+.118*cos(t)],[u,low-.07,z],.006,.006)}
  // A fan of thin stems that rise, bend over the rim and hang down.
  for(let q=0;q<26;q++){
   const t=rnd(q,i)*2*PI,l=.2+.17*rnd(q,i+3),up=.05+.1*rnd(q,i+9),down=.08+.24*rnd(q,i+13)
   const P=[[0,.16],[.45,.16+up],[1,.16+up*.6],[1.25,.16-down]].map(([r,k])=>[u+l*r*sin(t),h+k,z+l*r*cos(t)*.8])
   for(let k=1;k<4;k++)M.bar('dry',P[k-1],P[k],.008,.006,{tint:()=>.7+.5*rnd(q,k)})
   for(let k=0;k<7;k++){const w=.012+.012*rnd(q,k),p=P[1+k%3],o=()=>.07*(rnd(q*5+k,i+k*3+21)-.5);const x=[p[0]+o(),p[1]+o()-.02,p[2]+.02*k-.03];M.grid('dry',(a,b)=>[x[0]+(a-.5)*w*2,x[1]+(b-.5)*w,x[2]+(a-.5)*w],1,1,{smooth:false,tint:()=>q%6===0?[.4,.6,.25]:.7+.7*rnd(k,q)})}
  }
 }
 // Printed menu boards stand behind the panes of the restaurant.
 const {P,L}=panels
 for(let u=2.15;u<9;u+=2.15){let k=0;while(P[k].u<u)k++;const p=onLine(P,P[k].s,glazing+.03);M.grid('menu',(i,j)=>[p.u+(i-.5)*1.7,1.18+j*1.2,p.v],1,1,{smooth:false,uv:(i,j)=>[(Math.round(u/2.15)%2*.5)+i*.5,j]})}
 table(M,3.05,14.3,y(3,14.3),.05);table(M,5.5,14.35,y(5.5,14.3),-.08);table(M,8.6,14.5,y(8.6,14.5),PI/2+.1)
 // One set was folded up on its side beside the entrance bed.
 M.box('trough',11.5,y(11.5,12.8)-.05,14.35,.46,.5,.46,.1,{tint:p=>.75+.3*noise(p[0]*9,p[1]*9)})
 // Black board on a green tube frame. Its chalk writing cannot be read.
 {const u=3.35,z=18.75,g=y(u,z),A=-.35,C=cos(A),S=sin(A),q=(x,h,d)=>[u+C*x+S*d,g+h,z-S*x+C*d]
  for(const e of [1,-1]){
   for(const x of [-.3,.3])M.bar('greenpaint',q(x,0,e*.24),q(x,.98,e*.04),.03,.03)
   const arc=t=>q(-.3*cos(t*PI),.98+.16*sin(t*PI),e*.04);for(let i=0;i<8;i++)M.bar('greenpaint',arc(i/8),arc((i+1)/8),.03,.03)
   M.grid('dark',(i,j)=>q((e>0?i-.5:.5-i)*.56,.2+j*.76,e*(.2-.155*j)+e*.012),1,1,{smooth:false})
  }}
}
export function frontMeshes(T,y){
 const M=meshes()
 cafe(M,y)
 for(const bed of beds){
  wall(M,bed,y,true)
  const g=Math.max(...bed.map(p=>y(...p)))
  M.flat(T,'soil',bed.map(([u,v])=>[u,-v]),[],(x,z)=>[x,g+.47+.05*noise(x*3,z*3),-z])
 }
 const ring=circle(round.u,round.v,round.r,26),g=y(round.u,round.v)
 wall(M,ring,()=>g,true);M.flat(T,'soil',ring.map(([u,v])=>[u,-v]),[],(x,z)=>[x,g+.5,-z])
 for(const [u,v,r] of balls){const h=y(u,v)+r*.86;M.lathe('stoneball',u,v,Array.from({length:13},(_,i)=>[max(1e-4,r*sin(i*PI/12)),h-r*cos(i*PI/12)]),22,{tint:p=>.72+.32*noise(p[0]*6+p[1]*4,p[2]*6)-.2*smooth(h-r*.3,h-r,p[1])})}
 return M
}
export function mosqueFront(city,material=finishes(city)){
 const {T,scene,D,ground,kit,pbr}=city
 const h=(u,v)=>ground(...world(u,v))-datum
 // The paving on this side lies on the terrain itself.
 const paved=(u,v)=>h(u,v)+.01
 const group=new T.Group();group.name='Islamski centar · predvorje';group.position.set(115.63,datum,-305.72);group.rotation.y=yaw;scene.add(group)
 const own=new Map(),plain=(color,roughness,o={})=>new T.MeshStandardMaterial({color,roughness,metalness:0,vertexColors:true,...o})
 const scan=(key,color,rough,o={})=>{if(!pbr?.has(key))return plain(color,rough);const m=pbr.get(key,{color,roughness:rough,envMapIntensity:.78,...o});m.vertexColors=true;return m}
 const text=map=>{const m=plain(0xffffff,.85,{map,vertexColors:false});return m}
 const make={
  awning:()=>scan('fabric_awning',0x2f8a5b,.85,{normalScale:.4}),valance:()=>text(valance(T,'MLIJEČNI RESTORAN JASMINA')),menu:()=>text(menu(T)),
  greenpaint:()=>scan('metal_painted',0x2f7a52,.5,{normalScale:.3}),pot:()=>plain(0xe9e8e3,.45),soil:()=>scan('soil_field',0x5a4636,.98),dry:()=>plain(0x8a5d36,.95,{side:T.DoubleSide}),
  pine:()=>scan('wood_natural',0xc7843f,.6,{normalScale:.4}),mortar:()=>plain(0x6d675d,.97),split:()=>scan('concrete_weathered',0xb3aa99,.92,{normalScale:.9}),
  stoneball:()=>scan('concrete_weathered',0xa39c8e,.9),trough:()=>scan('concrete_weathered',0x9c988e,.9)
 }
 frontMeshes(T,paved).build(T,group,key=>{if(!make[key])return material(key);if(!own.has(key)){const m=make[key]();m.name='Predvorje · '+key;own.set(key,m)}return own.get(key)},'Predvorje')
 const near=group.children.filter(o=>/ · (dry|pine|menu|pot)$/.test(o.name)),mid=group.children.filter(o=>/ · (split|soil)$/.test(o.name))
 if(D?.circles){
  for(const u of posts)D.circles.push([...world(u,awning.front),.09])
  for(const [u,v,r] of balls)D.circles.push([...world(u,v),r])
  D.circles.push([...world(round.u,round.v),round.r+.15],[...world(3.05,14.3),.75],[...world(5.5,14.35),.75],[...world(8.6,14.5),.8],[...world(11.5,14.35),.33])
 }
 // The two long beds as a grid of circles: outlines in blocks count as houses.
 if(D?.circles)for(const bed of beds)for(let u=-8.75;u<3.8;u+=.7)for(let v=15.9;v<18.8;v+=.7){
  let odd=false;for(let i=0,j=bed.length-1;i<bed.length;j=i++)if((bed[i][1]>v)!==(bed[j][1]>v)&&u<(bed[j][0]-bed[i][0])*(v-bed[i][1])/(bed[j][1]-bed[i][1])+bed[i][0])odd=!odd
  if(odd)D.circles.push([...world(u,v),.5])
 }
 if(kit?.has){
  const set=(name,rows,range,near)=>{
   if(!kit.has(name))return
   const list=rows.map(([u,v,y,a,sx,sy,sz])=>{const [x,z]=world(u,v),Y=datum+paved(u,v)+y;return [x,Y,z,a,1,new T.Matrix4().compose(new T.Vector3(x,Y,z),new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),a),new T.Vector3(sx,sy,sz))]})
   const f=kit.field(name,list,{cell:28,near,far:range,shadowFar:70,placed:true});if(f?.group)scene.add(f.group)
  }
  // Two slim columns stand in the bed beside the awning, a smaller one further west.
  set('tree_cypress_a',[[1,17.2,.42,0,.46,.58,.46],[2.35,16.6,.42,1.9,.44,.54,.44],[-3.7,16.9,.42,.7,.32,.42,.32]],330,[45,110])
  // Dark red barberry.
  set('tree_redplum_a',[[-.6,17.2,.05,.4,.4,.37,.4],[2.9,17,.1,2,.33,.33,.33],[-5.2,16.8,.05,1.2,.36,.34,.36],[-7.6,16.6,.05,2.6,.38,.36,.38]],220,[30,70])
  // Clipped balls of box. The pot of the model sits deep below the soil.
  const ball=(u,v,k,a)=>[u,v,.42-.66*k,a,k*1.05,k,k*1.05]
  set('centre_shrub_ball',[[7.5,17.75,.42-.62*2.5,0,2.75,2.5,2.75],ball(-1,18,1.1,.3),ball(.3,18.2,1.35,1.1),ball(-8.3,16.9,1.3,.2),ball(-6.5,17.4,1.1,.9),ball(-4.7,17.3,1.4,2.1),ball(-3.3,17.8,1,.6)],190,[25,57])
 }
 // centre-square.js runs right after this one. It still hangs flowers on the
 // awning of the first model and plants its four stone boxes. Both are gone.
 const former=[[-13.9,10],[-9.69,14.2],[-7.7,16.3],[10.7,12.3]].map(([u,v])=>world((u+v)*Math.SQRT1_2,(v-u)*Math.SQRT1_2))
 // court-garden.js still pins its shrubs and their circles on the same boxes.
 const gone=[[-3.6,17.2],[-2.8,16.9],[-2,16.6],[2.4,17.2],[3.2,16.9],[4,16.5],[5.3,17.3],[6.1,17],[6.9,16.6],[15.5,1.5],[16.3,1.1],[17.1,.8]].map(p=>world(...p))
 const clear=()=>{for(let i=(D?.circles?.length||0)-1;i>=0;i--){const [x,z,r]=D.circles[i];if(Math.abs(r-.416)<.02&&gone.some(([a,b])=>hypot(x-a,z-b)<.16))D.circles.splice(i,1)}}
 clear()
 queueMicrotask(()=>{
  clear()
  scene.getObjectByName('Parlament · cvijeće')?.removeFromParent()
  kit?.claim?.((x,z)=>former.some(([a,b])=>hypot(x-a,z-b)<.02||Math.abs(Math.abs(x-a)-.789)<.02&&Math.abs(Math.abs(z-b)-.33)<.02))
 })
 return {group,tick(x,z){const d=hypot(x-120,z+290);for(const o of near)o.visible=d<75;for(const o of mid)o.visible=d<190}}
}
