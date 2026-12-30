// Rock doves. One draw for the flock, including articulated primaries.
// Local +Z is the bill. Each flight has a flared approach and a powered climb.
function towerFlock(T,root){
 const flock=new T.InstancedMesh(new T.SphereGeometry(1,10,7),new T.MeshStandardMaterial({roughness:.83}),260)
 flock.name='Golubovi kod vodotornja'
 flock.frustumCulled=false
 flock.instanceMatrix.setUsage(T.DynamicDrawUsage)
 root.add(flock)
 const frame=new T.Object3D(),bone=new T.Object3D(),m=new T.Matrix4(),colour=new T.Color()
 const {sin,cos,PI}=Math
 const seats=[[.06,36.446,-.08],[.61,36.318,.14],[-.46,36.302,.52],[-.29,36.298,-.71],[.4,36.31,-.53]]
 const feathers=[0x778391,0xa9a59c,0x616972,0x86888b,0xd6ccc1]
 const smooth=q=>{q=Math.max(0,Math.min(q,1));return q*q*(3-2*q)}
 let n=0
 function part(c,x,y,z,w,h,d,rx=0,rz=0,ry=0){
  bone.position.set(x,y,z);bone.scale.set(w,h,d)
  bone.rotation.set(rx,ry,rz,'YXZ')
  bone.updateMatrix()
  flock.setMatrixAt(n,m.multiplyMatrices(frame.matrix,bone.matrix))
  flock.setColorAt(n++,colour.setHex(c))
 }
 return (time,cam,az)=>{
  flock.visible=cam.position.distanceToSquared(root.position)<150*150
  if(!flock.visible)return
  n=0
  for(let i=0;i<seats.length;i++){
   const t=(time+21-i*3.85)%19,side=i%2?1:-1
   const [px,py,pz]=seats[i],coat=feathers[i]
   const resting=t>=5&&t<=11,arriving=t<5
   const q=resting?0:arriving?(5-t)/5:(t-11)/8
   // Flare into the perch, then launch with an impulse from the legs.
   const f=smooth(q*(arriving?11:19))
   const flight=arriving?q*(1-.87*Math.exp(-14*q)):q*(1-.38*Math.exp(-17*q))
   const thrust=arriving?0:2.1*(1-Math.exp(-15*q))*(1-q)
   const brake=arriving?Math.exp(-q*12)*f:0
   const s=sin(az),c=cos(az),dir=side*(arriving?1:-1)
   const ax=dir*(32*flight+14*flight*flight),azm=10*sin(PI*flight)+5*flight
   const lift=thrust+(arriving?1.59:2.98)*sin(PI*flight)+flight*flight*(2+i*.92)
   const phase=(i*.92+time*(4.3+i*.21)+.19*sin(time*3.75+i)+.65*thrust)*2*PI
   const flap=1-.92*smooth(.17+.94*sin(t*2.7+i))*smooth(q*3.6)
   const peck=(1-f)*Math.pow(Math.max(0,sin(t*2.07+i)),12)
   frame.position.set(px+c*ax+s*azm-1.4*flight,py+.157+lift+.027*cos(phase)*f*flap,pz-s*ax+c*azm+.39*f*sin(1.53*time+i))
   const heading=az-side*(PI/2+Math.atan2(31.4*cos(PI*q)+5,32+28*q)*(1-2*smooth((t-5)/6)))
   frame.rotation.set(-.25*(1-f)+.27*peck-(arriving?.08:.33)*f-.57*brake,
    heading+side*.49*(1-f)*sin(1.1*t+i),side*.48*sin(flight*PI)*f+.13*f*cos(time*1.53+i),'YXZ')
   frame.updateMatrix()
   part(coat,0,0,0,.079,.078,.155)
   part(0x405456,0,.044-.048*peck,.105,.058,.084,.066,.28)
   part(0x525765,.023*sin(t*4.2)*(1-f),.106-.104*peck,.14,.051,.053,.058)
   part(0x322c2a,0,.102-.118*peck,.202,.016,.015,.035,.12+peck)
   part(0x393d46,0,.002,-.161,.059+.038*f,.019,.098,-.07)
   for(const k of [-1,1]){
    const nod=.023*sin(t*4.2)*(1-f)
    part(0xe6aa55,nod+.046*k,.116-.104*peck,.15,.008,.008,.008)
    part(0x1a191b,nod+.051*k,.116-.104*peck,.15,.004,.005,.004)
    part(0x355052,.05*k,.064-.048*peck,.09,.013,.042,.045,.28)
    for(let j=0;j<3;j++){
     part(j===1?0x43464f:coat,k*.028*(j-1),.003,-.185,.025+.012*brake,.012,.1,-.08+brake*.33,0,k*(j-1)*(.09+.18*brake))
    }
    part(0x915046,.032*k,-.09+.038*f,-.02-.074*f,.009,.071,.009,.05+f)
    part(coat,.064*k,.018,-.034,.034,.064,.139)
    const roll=.18+1.01*sin(phase)*flap+.48*brake,tip=roll-.56*cos(phase)*flap-.19
    const w=.145*f,elbow=.057+cos(roll)*w,h=.02+sin(roll)*w
    for(let j=0;j<2;j++)part(0x30343c,k*(.082+w*(.53+j*.23)),h*(.61+j*.22)+.017,-.029,.01*f+.001,.014,.081,0,k*roll)
    part(coat,k*(elbow+.057)*.5,(h+.02)*.5,-.01,w*.68+.001,.022,.107,0,k*roll)
    for(let j=0;j<7;j++){
     const length=f*(.225-.003*j*j),sweep=.12+j*.132
     part(j<4?0x383c45:coat,k*(elbow+.45*length*cos(tip)),h+.45*length*sin(tip),
      .052-.025*j-length*sweep*.46,.56*length+.001,.010,.027,0,k*tip,k*sweep)
    }
   }
  }
  flock.count=n;flock.instanceMatrix.needsUpdate=true;flock.instanceColor.needsUpdate=true
 }
}
