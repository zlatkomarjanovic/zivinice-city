// Upper parts and wear of the secondary schools and Dom zdravlja that the first shells left out.
// AER (drone photograph, March 2024): the gym of the secondary school stands above its low link, with a
// stepped black roof, a brick chimney and white walls; the workshops carry ridged roofs with white
// hoods over the west ends. DZ (press photographs, 2018 and 2019): green gate and flaking render at
// the north end of the west side of Dom zdravlja. Heights and every downpipe are estimated.
import {kit,finishOf,turned} from './school-kit.js'
import {west} from './health-centre.js'
const {hypot,atan2,PI,sin,cos,max,min}=Math
const edgeFrame=(p,i)=>{
 // s runs along the wall, t points into the open air whatever way the outline turns.
 let area=0;p.forEach((a,j)=>{const b=p[(j+1)%p.length];area+=a[0]*b[1]-b[0]*a[1]})
 let a=p[i],b=p[(i+1)%p.length];if(area>0)[a,b]=[b,a]
 const f=turned(a[0],a[1],atan2(a[1]-b[1],b[0]-a[0]));f.l=hypot(b[0]-a[0],b[1]-a[1]);return f
}
export const gym={frame:turned(155.6,-112.6,atan2(11.3,35.1)),s:[10.6,36.6],t:[.25,22.2],high:8.5}
export const shop={frame:turned(156,-25.7,.347),s:[.4,15.2],t:[.8,12.8],high:4.8}
export function landmarkWalls(city){
 const {T,D,scene,ground}=city,root=new T.Group(),detail=new T.Group();root.name='Srednje škole i Dom zdravlja · zidovi';root.add(detail);scene.add(root)
 const of=id=>D.blocks.find(b=>b[1]===id)?.[0],finish=(K,n)=>K.finish(root,detail,finishOf(city),n)
 // ---- gym
 {
  const K=kit(city,gym.frame),[a,b]=gym.s,[c,d]=gym.t,y=ground(160,-56),low=y+5.4,top=y+gym.high,n=5,w=(b-a)/n
  K.box('white',a,low,c,b,top-.5,d,'tb')
  for(let i=0;i<n;i++){
   // every bay falls towards the west, the step between two bays is closed with a white board
   const s=a+i*w,e=s+w;K.poly('flatRoof',[[s,top-.45,c-.15],[e,top+.25,c-.15],[e,top+.25,d+.15],[s,top-.45,d+.15]],[-.12,1,0])
   for(const [t,o] of [[c,-1],[d,1]])K.poly('white',[[s,top-.52,t],[e,top-.52,t],[e,top+.22,t],[s,top-.48,t]],[0,0,o])
   K.poly('white',[[e,top-.52,c],[e,top-.52,d],[e,top+.22,d],[e,top+.22,c]],[1,0,0])
   for(const t of [c-.15,d+.15])K.bar('anthracite',[s,top-.42,t],[e,top+.28,t],.08,.14)
  }
  // band of high windows on the north and south side, the piers stay visible between them
  for(const [t,o] of [[c,-1],[d,1]])for(let i=0;i<10;i++){
   const s=a+.35+i*(b-a-.5)/10,e=s+2.05,z=(x)=>o<0?[t-x,t-x+.05]:[t+x-.05,t+x]
   {const [p,q]=z(.06);K.box('frame',s,y+6.05,p,e,y+7.65,q)}
   {const [p,q]=z(.085);for(const [u,U] of [[s+.07,s+.98],[s+1.07,e-.07]])K.box('glass',u,y+6.13,p,U,y+7.57,q)}
   K.box('steel',s-.05,y+5.97,min(t,t+o*.16),e+.05,y+6.03,max(t,t+o*.16))
  }
  K.box('ramp',a+1.2,y+5.7,d-3.4,a+2.7,y+11.2,d-1.9,'b');K.box('concrete',a+1.1,y+11.2,d-3.5,a+2.8,y+11.35,d-1.8);K.box('darkRubber',a+1.5,y+11.35,d-3.1,a+2.4,y+11.4,d-2.2)
  finish(K,'SŠ sala')
 }
 // ---- workshops: four ridged roofs, glass to the north, white hoods at the west end
 {
  const K=kit(city,shop.frame),[a,b]=shop.s,[c,d]=shop.t,y=ground(160,-56)+shop.high-.12,w=(d-c)/4
  for(let i=0;i<4;i++){
   const t=c+i*w,e=t+w
   K.poly('flatRoof',[[a,y+1.35,t+.12],[b,y+1.35,t+.12],[b,y+.06,e],[a,y+.06,e]],[0,1,.45])
   K.box('frame',a,y,t,b,y+.2,t+.1);K.box('glass',a,y+.2,t+.03,b,y+1.22,t+.07);K.box('frame',a,y+1.22,t,b,y+1.36,t+.12)
   for(let k=0;k<=8;k++){const s=a+(b-a)*k/8;K.box('frame',s-.03,y+.2,t,s+.03,y+1.22,t+.1)}
   for(const [s,o] of [[a,-1],[b,1]])K.poly('white',[[s,y-.05,t],[s,y+1.35,t+.12],[s,y+.06,e],[s,y-.05,e]],[o,0,0])
   K.fine(()=>{for(let s=a+.5;s<b;s+=.6)K.bar('anthracite',[s,y+1.37,t+.13],[s,y+.08,e-.02],.05,.035,false)})
   if(i<3){
    const g=min(K.g(-3,t+w/2),K.g(-1,t+w/2)),h=y+1.3-g,p=j=>{const q=PI/2*j/8;return [a-2.9*sin(q)-(i?.35:0),g+h*cos(q)]}
    for(let j=0;j<8;j++){const [s,u]=p(j),[S,U]=p(j+1),m=PI/2*(j+.5)/8;K.poly('white',[[s,u,t+.3],[S,U,t+.3],[S,U,e-.3],[s,u,e-.3]],[-sin(m)*.9-.2,cos(m)+.05,0]);K.poly('white',[[s,u-.16,t+.3],[S+.14,U-.02,t+.3],[S+.14,U-.02,e-.3],[s,u-.16,e-.3]],[sin(m),-cos(m)-.05,0])
     for(const [z,o] of [[t+.3,-1],[e-.3,1]])K.poly('white',[[s,u,z],[S,U,z],[S+.14,U-.02,z],[s,u-.16,z]],[0,0,o])}
    const x=p(8)[0];D.blocks.push([[[x-.1,t+.3],[a-1.9,t+.3],[a-1.9,e-.3],[x-.1,e-.3]].map(([s,z])=>[shop.frame.x+s*shop.frame.c+z*shop.frame.s,shop.frame.z-s*shop.frame.s+z*shop.frame.c]),'landmark-hood-'+i])
   }
  }
  finish(K,'SŠ radionice')
 }
 // ---- rainwater pipes and the concrete apron along the walls
 for(const [id,top,edges,colour] of [[198669880,10.7,[2,7,12],'steel'],[238959780,5.6,[7,8,4],'steel'],[238982419,4.6,[5,7,10],'steel'],[198669884,10.3,[1,7,8],'brown'],[198669888,4.1,[0,3,4,5],'steel']]){
  const p=of(id);if(!p)continue
  for(const i of edges){
   if(i>=p.length)continue
   const f=edgeFrame(p,i),K=kit(city,f),base=ground(...{198669880:[160,-56],238959780:[160,-56],238982419:[160,-56],198669884:[205,-69],198669888:[229.32,-53.52]}[id])
   K.pave('slabOld',[[.1,.02],[f.l-.1,.02],[f.l-.1,.72],[.1,.72]],.13,{step:4,skirt:'slabOld'})
   for(const s of f.l>14?[.75,f.l/2,f.l-.75]:[f.l-.75]){
    const t=.52,g=K.g(s,t)+.18;K.tube(colour,[[s,base+top,t],[s,g+.25,t],[s+.12,g+.08,t+.14]],.055,8)
    K.box(colour,s-.14,base+top-.05,t-.13,s+.14,base+top+.22,t+.13)
    K.fine(()=>{for(let h=g+1;h<base+top;h+=2.1){K.box('steel',s-.08,h,.05,s+.08,h+.04,t+.07)}})
   }
  }
 }
 // ---- north end of the west side of Dom zdravlja: closed bay, green gate, render gone in patches
 {
  const K=kit(city,west),y=K.g(3,.5);K.box('wallCream',.05,y-.3,.02,7.5,y+3.45,.14,'b')
  K.box('greenDark',4.5,y+.05,.14,7.1,y+2.95,.17)
  for(const s of [4.56,5.84]){K.box('green',s,y+.1,.16,s+1.2,y+2.15,.21);K.fine(()=>{for(let k=1;k<6;k++)K.box('greenDark',s+k*.2-.008,y+.14,.205,s+k*.2+.008,y+2.1,.216)});K.box('glass',s+.05,y+2.25,.165,s+1.15,y+2.85,.185)}
  K.box('anthracite',5.68,y+1,.21,5.72,y+1.22,.26)
  const patch=(s,h,r,k,seed)=>K.poly('concrete',Array.from({length:18},(_,i)=>{const a=i*PI/9,e=r*(1+.24*sin(i*2.7+seed)+.13*sin(i*4.9+seed*2));return [s+e*cos(a)*k,y+h+e*sin(a),.146]}),[0,0,1])
  for(const [s,h,r,k,q] of [[.7,2.5,.34,1.2,1],[1.35,1.75,.27,.8,2],[1.9,2.75,.3,1.4,3],[.55,1.2,.22,.8,4],[1.5,2.3,.16,1.3,5]])patch(s,h,r,k,q)
  K.box('red',2.75,y+.95,.14,3.45,y+2,.36);K.fine(()=>{for(const s of [2.97,3.23])K.bar('white',[s,y+1.28,.37],[s,y+1.67,.37],.045,.01,false);K.bar('white',[2.97,y+1.475,.37],[3.23,y+1.475,.37],.045,.01,false)})
  K.tube('anthracite',[[4,y+7,.24],[4,y+.3,.24],[4.05,y+.12,.4]],.055,8)
  finish(K,'Dom zdravlja · sjeverni ugao')
 }
 root.traverse(o=>{if(o.isMesh)o.userData.street=true})
 return {root}
}
