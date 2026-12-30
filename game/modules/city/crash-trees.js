// Trees and cars. A thin tree breaks at the foot and falls away from the car, a grown one holds and
// the car stops at it. The trees themselves belong to tree-cards.js, which gives a handle to one tree
// (userData.treeAt) that can be leaned and set upright again.
//   const t=crashTrees({scene,ground,throwBits,dust})   t.find(x,z)  t.hit(e)  t.step(dt)  t.restore()
const {min,max,hypot,sin,PI,atan2}=Math
// Radius of a trunk that a car can still break, metres, and what a break costs: about 3 kJ for five
// centimetres, with the square of the diameter more.
export const THIN=.15
export const costOf=r=>3000*(r/.05)**2
export function crashTrees({scene,ground,throwBits,dust}){
 const down=[]
 const find=(x,z)=>scene.userData.treeAt?.(x,z)||null
 function hit({x,z,nx,nz,speed,mass=1450}){
  const t=find(x,z);if(!t)return null
  const n=hypot(nx,nz)||1,e=mass*speed*speed/2,need=costOf(t.r),leaves=min(34,8+t.H*3)
  throwBits('leaf',Math.round(leaves*min(1.3,speed/12)),t.x,t.y+min(2.4,t.H*.5),t.z,nx,nz,speed*.35,min(2.5,t.H*.4))
  if(t.r>THIN||e<need){if(speed>5)throwBits('plank',3,x,t.y+.4,z,-nx,-nz,speed*.25,.6);t.shake?.(min(.05,speed*.0022));return false}
  const X=nx/n,Z=nz/n,far=ground(t.x+X*t.H*.8,t.z+Z*t.H*.8)
  // It lies on its branches, so a little less than flat.
  down.push({t,from:{x,z},nx:X,nz:Z,a:.02,w:min(2.6,speed*.16),end:PI/2-atan2(far-t.y,t.H*.8)-.12,done:false,bounce:0})
  throwBits('plank',4,t.x,t.y+.2,t.z,nx,nz,speed*.5,.5)
  return {absorb:min(.7,need/e+.04),level:1,kind:'tree',mat:'wood',x:t.x,z:t.z}
 }
 function step(dt){
  for(const f of down){
   if(f.done)continue
   f.w+=dt*1.5*9.81/max(1.5,f.t.H)*sin(f.a+.04);f.a+=f.w*dt
   if(f.a>=f.end){
    f.a=f.end;if(f.bounce++<2&&f.w>.5){f.w*=-.18;const r=f.t.H*.6;throwBits('leaf',18,f.t.x+f.nx*r,f.t.y+.5,f.t.z+f.nz*r,f.nx,f.nz,2,.7);dust(f.t.x+f.nx*r,f.t.y+.2,f.t.z+f.nz*r,3,1.4,{wide:2,rise:.3,life:1.8,strength:.25})}
    else f.done=true
   }
   f.t.lean(f.nx,f.nz,f.a)
  }
 }
 return {find,hit,step,down,
  mend(x,z,r=2.5){for(let i=down.length-1;i>=0;i--){const f=down[i];if(hypot(f.from.x-x,f.from.z-z)<r){f.t.restore();down.splice(i,1)}}},
  restore(){for(const f of down)f.t.restore();down.length=0}}
}
