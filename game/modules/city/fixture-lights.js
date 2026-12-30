import * as T from 'three'

// Fixture locations come from the built geometry. A fixed, camera-local
// spatial table keeps the shader's loop independent of the city size.
// Lamps on posts outside also light the ground around them, like the street lamps do. They go
// into the lamp field of night.js. h is the height that sets how far the light spreads.
export function addPost(scene,p,h=6.5,power=2.5){(scene.userData.posts??=[]).push({x:p.x,y:p.y,z:p.z,h,power})}
export function addFixture(scene,p,hex,radius,power,minimum=0){
 const list=scene.userData.fixtures??=[]
 const c=new T.Color(hex)
 list.push({x:p.x,y:p.y,z:p.z,radius,minimum,r:c.r*power,g:c.g*power,b:c.b*power})
}

const SIDE=96,PITCH=1.5,SLOTS=8,LEVELS=4
// Group by elevation as well as horizontal position. The top and bottom
// slabs extend to infinity so a flight never drops ground lighting.
export const floorBand=(y,ref)=>Math.max(0,Math.min(3,Math.floor((y-ref)/2.5)))
function table(w,h){
 const t=new T.DataTexture(new Float32Array(w*h*4),w,h,T.RGBAFormat,T.FloatType)
 t.minFilter=t.magFilter=T.NearestFilter
 return t
}
export function fixtureGrid(){
 const cells=table(SIDE*2,SIDE*LEVELS),lights=table(2,512)
 const index=cells.image.data,flux=lights.image.data,score=new Float32Array(index.length)
 const origin=new T.Vector2()
 const uniforms={fixtureIndex:{value:cells},fixtures:{value:lights},fixtureOrigin:{value:origin},fixtureFloor:{value:0},indoorLamp:{value:0}}
 let cx=Infinity,cz=Infinity,prior=-1,count=0
 function update(scene,p){
  const list=scene.userData.fixtures||[]
  const base=Math.floor((p.y||0)/5)*5-2.5
  if(prior===list.length&&base===uniforms.fixtureFloor.value&&Math.abs(cx-p.x)<12&&Math.abs(cz-p.z)<12)return count
  uniforms.fixtureFloor.value=base
  prior=list.length
  cx=Math.floor(p.x/PITCH)*PITCH;cz=Math.floor(p.z/PITCH)*PITCH
  origin.set(cx-SIDE*PITCH*.5,cz-SIDE*PITCH*.5)
  score.fill(0);index.fill(0);count=0
  uniforms.indoorLamp.value=0
  for(const lamp of list){
   const {x,y,z,radius,r,g,b,minimum}=lamp
   if(Math.max(Math.abs(cx-x),Math.abs(cz-z))>SIDE*PITCH*.5+radius||count>=511)continue
   const id=++count
   flux.set([x,y,z,radius,r,g,b,minimum],id*8)
   if(minimum>0)uniforms.indoorLamp.value=1
   const X=(x-origin.x)/PITCH,Z=(z-origin.y)/PITCH,R=radius/PITCH+1
   for(let v=Math.max(0,Math.floor(Z-R));v<=Math.min(SIDE-1,Z+R);v++){
    for(let u=Math.max(0,Math.floor(X-R));u<=Math.min(SIDE-1,X+R);u++){
     const d=(Math.max(0,Math.abs(v+.5-Z)-.5)**2+Math.max(0,Math.abs(u+.5-X)-.5)**2)*PITCH*PITCH
     const r2=radius*radius
     if(d>r2+.0008)continue
     for(let level=0;level<LEVELS;level++){
      const bottom=level===0?-Infinity:base+level*2.5
      const top=level===LEVELS-1?Infinity:base+(level+1)*2.5
      // Same downward fixture cone and cutoff as the fragment program.
      const dy=Math.max(0,bottom-y,y-top)
      const d2=d+dy*dy
      if(bottom>y+.371||d2>r2+.0008)continue
      const priority=(r+g+b)*Math.max(.00001,1-d2/r2)**2/(1+.118*d2)
      const start=((level*SIDE+v)*SIDE+u)*SLOTS
      let at=start
      for(let j=start+1;j<start+SLOTS;j++)if(score[j]<score[at])at=j
      if(score[at]<priority){score[at]=priority;index[at]=id}
     }
    }
   }
  }
  if(count){cells.needsUpdate=true;lights.needsUpdate=true}
  return count
 }
 return {uniforms,update}
}
