// Bind visitors to active streamed cells and reuse the city's animated cast.
function residents(T,scene,live,ground){
 const dogs=new T.InstancedMesh(new T.SphereGeometry(1,8,6),new T.MeshStandardMaterial({roughness:.9}),20*8)
 dogs.name='Psi u avlijama';dogs.frustumCulled=false;dogs.visible=false
 dogs.castShadow=dogs.receiveShadow=true
 dogs.instanceMatrix.setUsage(T.DynamicDrawUsage)
 scene.add(dogs)
 const active=[],body=new T.Object3D(),part=new T.Object3D(),m=new T.Matrix4(),colour=new T.Color()
 const {sin,cos}=Math
 let count=0
 function shape(c,x,y,z,w,h,d,pitch=0,turn=0){
  part.position.set(x,y,z);part.scale.set(w,h,d);part.rotation.set(pitch,turn,0)
  part.updateMatrix()
  dogs.setMatrixAt(count,m.multiplyMatrices(body.matrix,part.matrix))
  dogs.setColorAt(count++,colour.setHex(c))
 }
 scene.userData.konjuhLocals=(x,z,alt,t)=>{
  active.length=0;count=0
  if(alt<91&&Math.hypot(x+411.37,z+452.67)<326)for(const cell of live.values())for(const a of cell.visitors){
   if(Math.hypot(a.bx-x,a.bz-z)>102)continue
   const phase=t*.58+(a.id%83),move=sin(phase),speed=.43*cos(phase),s=sin(a.angle),c=cos(a.angle)
   a.x=a.bx+.69*c*move;a.z=a.bz-.69*s*move
   a.y=ground(a.x,a.z)+.06;a.turn=Math.atan2(c,s)+Math.PI*.5*(1-Math.tanh(speed*12))
   a.pace=Math.abs(speed)
   a.distanceWalked=.69*(2*Math.floor((phase+Math.PI/2)/Math.PI)+1+Math.sign(speed)*move)
   a.anim=a.distanceWalked*4.21
   active.push(a)
   if(!a.dog||count>=dogs.instanceMatrix.count)continue
   const step=sin(phase*9)*.36,ox=a.bx+s*.78+.56*c*sin(phase+.93),oz=a.bz+c*.78-.56*s*sin(phase+.93)
   const coat=[0x55382a,0x995f37,0xb28d65,0x3f3b38][a.id%4],dark=0x2d251e
   body.position.set(ox,ground(ox,oz)+.05,oz)
   body.rotation.y=a.angle+1.54*Math.tanh(4*cos(phase+.93))
   body.updateMatrix()
   shape(coat,0,.39,0,.142,.161,.361)
   shape(dark,0,.49,-.03,.122,.069,.271)
   shape(coat,0,.52,.237,.118,.191,.119,.41)
   shape(0x9f3828,0,.572,.258,.129,.028,.13,.41)
   shape(coat,0,.668,.318,.115,.12,.145)
   shape(coat,0,.634,.446,.068,.063,.086)
   shape(dark,0,.655,.514,.046,.036,.039)
   shape(coat,0,.484,-.437,.036,.041,.192,.54,.51*sin(phase*11))
   for(const k of [-1,1]){
    shape(dark,k*.105,.663,.272,.043,.091,.06,-.32)
    shape(dark,k*.074,.693,.418,.015,.015,.018)
    for(const j of [-1,1]){
     shape(coat,k*.09,.211,j*.21,.05,.195,.058,k*j*step)
     shape(coat,k*.09,.044,j*.21-k*j*step*.18+.026,.054,.046,.084)
    }
   }
  }
  dogs.visible=count>0;dogs.count=count
  if(count){dogs.instanceMatrix.needsUpdate=true;dogs.instanceColor.needsUpdate=true}
  return active
 }
}
