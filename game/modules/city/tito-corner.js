// Geometry from ../Reference/Master/tito.md, surveyed in August and September 2025.
// Local +Z faces the crossing, +X follows the street towards the park.
import {hedgeLine} from './nature-hedge.js'
import {WALK_LIFT} from './alije-roads.js'
export const centre=[-43,-465],angle=-2*Math.PI/3
const c=Math.cos(angle),s=Math.sin(angle)
export function pos(u,v){return [centre[0]+c*u+s*v,centre[1]-s*u+c*v]}
// Intersect both limits of the pavers here: station 6.03 and offset -9.57.
// Extend 3 cm beneath the existing walk to close its surveyed seam.
const front=u=>Math.min((12.089+.67365*u-6.03)/.739,(13.259-.739*u-9.57)/.67365)
export function entry(x,z){
 const u=c*(x-centre[0])-s*(z-centre[1]),v=s*(x-centre[0])+c*(z-centre[1])
 return Math.abs(u)<3.88&&v> -1.86&&v<front(u)?WALK_LIFT+.004:0
}
export const contacts=[[...centre,.76],...[-.83,0,.83].map(i=>[...pos(2.63+i,.16),.36]),
 ...[-2,-1,0,1,2].map(i=>[...pos(i,-2.38),.53]),[...pos(-2.62,.26),.6]]
// Rise along the five ridges. The rim and the sides have their own vertices
// so the bright border follows the fold without interpolating into the red.
export function plinth(T){
 const p=[],shades=[]
 function triangle(a,b,d,tone){
  p.push(...a,...b,...d)
  const shade=new T.Color(tone)
  for(let k=0;k<3;k++)shades.push(shade.r,shade.g,shade.b)
 }
 const point=(i,scale=1,drop=false)=>{
  const a=i*Math.PI*.2,r=(i%2?.807:1.787)*scale
  return [r*Math.sin(a),drop?-.025:(i%2?.241:.103)+(1-scale)*.18,r*Math.cos(a)]
 }
 for(let i=0;i<10;i++){
  const a=point(i),b=point(i+1),A=point(i,.94),B=point(i+1,.94)
  triangle([0,.571,0],A,B,0xaf3427)
  triangle(A,a,b,0xe5b93f);triangle(A,b,B,0xe5b93f)
  triangle(a,point(i,1,true),b,0x82201d);triangle(b,point(i,1,true),point(i+1,1,true),0x82201d)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setAttribute('color',new T.Float32BufferAttribute(shades,3))
 g.computeVertexNormals()
 return g
}
export function corner(city,area){
 const {T,ground}=city,{root,frame,finish}=area('Tito · ugao 25. novembra',...centre,185)
 root.userData.live='Tito · izdvojeni ugao'
 const h=ground(...centre)+WALK_LIFT+.004
 const t=frame(...centre,angle,h),q=t.box
 t.slab(-3.88,3.88,-1.86,front,WALK_LIFT+.004)
 const star=new T.Mesh(plinth(T),new T.MeshStandardMaterial({vertexColors:true,roughness:.74,side:T.DoubleSide}))
 star.name='Petokraka';star.rotation.y=angle;star.position.set(centre[0],h,centre[1])
 star.castShadow=star.receiveShadow=true;root.add(star)
 q(0x434441,0,.494,0,.723,.164,.723)
 q(0x41413f,0,.934,0,.655,.73,.655)
 for(const y of [.587,1.288])q(0x292829,0,y,0,.658,.012,.658)
 q(0x585959,0,1.319,0,.688,.047,.688)
 t.text(['T I T O'],'#ebc478','#41413f',0,1.074,.331,.457,.145)
 q(0xb2986b,0,.843,.335,.283,.089,.018)
 for(const x of [-.12,.12])q(0x67553e,x,.843,.346,.013,.013,.007,1)
 // Retain the existing stylised bust, rescale the assembly to the measured cap.
 const bronze=0xd4ac5c,shadow=0x967138
 const bust=(mat,u,y,v,w,H,d,k=1,turn=0,tilt=0)=>q(mat,u*.66,1.342+(y-1.50)*.67,v*.66,w*.66,H*.67,d*.66,k,turn,tilt)
 bust(shadow,0,1.59,0,.523,.172,.401,2)
 bust(bronze,0,1.808,0,.986,.489,.5)
 bust(shadow,0,2,0,.362,.292,.345,2)
 bust(bronze,0,2.272,.042,.409,.553,.469)
 bust(bronze,0,2.156,.097,.316,.338,.37)
 bust(shadow,0,2.433,-.025,.452,.262,.462)
 bust(bronze,0,2.242,.266,.069,.139,.097)
 for(const k of [-1,1]){
  bust(shadow,k*.097,2.31,.246,.103,.026,.035)
  bust(bronze,k*.209,2.255,.01,.077,.148,.077)
  bust(shadow,k*.158,1.849,.205,.111,.327,.061,0,0,-k*.51)
 }
 // The bench and bed rest on the actual paving elevation.
 const bench=frame(...pos(2.63,.16),angle,ground(...pos(2.63,.16))+WALK_LIFT+.004)
 for(const x of [-.78,.78])bench.box(0x535557,x,.195,0,.445,.39,.44)
 bench.box(0xa6a59f,0,.444,0,2.2,.115,.52)
 const rows=[]
 for(let i=-2;i<=2;i++)rows.push([...pos(i*1.1-.49,-2.38),...pos(i*1.1+.49,-2.38),1.14,1.43+.04*Math.sin(i*4)])
 rows.push([...pos(-3.35,.26),...pos(-1.92,.26),1,.78])
 const hedge=city.kit&&hedgeLine(city,rows,'Tito · živica i ruže',{lift:(x,z)=>entry(x,z)||.02})
 if(hedge)root.add(hedge)
 else for(const [x,z,X,Z,d,H] of rows)frame((x+X)*.5,(z+Z)*.5,angle).box(0x40572c,0,H*.5-.12,0,.98,H,d)
 for(let i=0;i<26;i++){
  const u=-3.28+(i*7%26)*.051,v=.26+.37*Math.sin(i*3.81)
  const y=.65+.22*Math.sin(i*2.2)
  q(0x415834,u,y-.15,v,.012,.31,.012,2)
  q(i%3?0xc3536a:0xf2949f,u,y,v,.082,.066,.083,1)
 }
 finish()
}
