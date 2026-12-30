let shortcut=null
let velocity=0,launchAngle=0,bank=0,priorYaw, tourLastHeight=-1e3, tourPosition=0, lastFlight=0
// Share the parish model's central axis from the approach to the altar.
const parishYaw=-.327,parishC=Math.cos(parishYaw),parishS=Math.sin(parishYaw)
const churchPoint=(v,h,pitch,u=0)=>[-722.44+parishC*u-parishS*v,-1272.56+parishS*u+parishC*v,ground(-722.44,-1272.56)+h,parishYaw,pitch,61]
const mosquePoint=(v,h,pitch)=>[115.63+.90845*v,-305.72+.4182*v,7.856+h,Math.PI-1.139398,pitch,63]
const [,bxTour,bzTour,baTour]=strip.places[0]
const memorial=(u,v,height,targetU,targetV,pitch,lens)=>{
 const a=-Math.atan2(14.83,32.61),s=Math.sin(a),c=Math.cos(a)
 const x=1+c*u+s*v,z=-415.91-s*u+c*v
 return [x,z,ground(x,z)+height,Math.atan2(targetU-u,v-targetV)-a,pitch,lens]
}
const flower=(u,v,h,pitch,fov)=>{
 const a=Math.atan2(6.78,2.61),s=Math.sin(a),c=Math.cos(a)
 const x=94.635+(93.15+u)*c+(-3.12+v)*s,z=-437.2+(93.15+u)*s-(-3.12+v)*c
 return [x,z,ground(x,z)+h,Math.atan2(-c*u-s*v,s*u-c*v),pitch,fov]
}
const sight=(x,z,h,X,Z,pitch,lens=57)=>[x,z,ground(x,z)+h,Math.atan2(X-x,z-Z),pitch,lens]
const theatre=(u,v,h,U,V,pitch,lens=57)=>{
 const point=(a,b)=>[-167.55+.833712*a-.5522*b,-683.49+.5522*a+.833712*b]
 return sight(...point(u,v),h,...point(U,V),pitch,lens)
}
const route=[
 [0,-409.37,-431.67,36.4,-.09495,-.147,46],
 [.17,-418,-429,43,.274,-.354,50],
 [.52,-432,-552,115,.06,-.68,58],
 [.74,...sight(-387,-684,39,-426,-733,-.55,65)],
 [.865,...sight(-417,-700,24,-426,-736,-.47,66)],
 [1,...sight(-434,-733,3.55,-448,-743,.063,61)],
 [1.165,...sight(-447,-702,22,-471,-729,-.53,63)],
 [1.265,...sight(-461,-697,23,-479,-724,-.565,60)],
 [1.41,-473,-719,42,-.93,-.66,56],
 [1.68,-509,-739,22,1.18,-.61,55],
 [1.87,-505,-752.22,ground(-505,-752.22)+3.24,1.559,.018,48],
 [2,-501.36,-752.26,ground(-501.36,-752.26)+1.82,1.546,.126,41],
 [2.14,-498.68,-752.26,ground(-498.68,-752.26)+2.17,1.546,.131,46],
 [2.35,-526,-806,67,.19,-.58,54],
 [2.58,-613,-1020,112,-.26,-.55,59],
 [2.74,...churchPoint(92,47,-.46)],
 [2.87,...churchPoint(65,23,-.205)],
 [3,...churchPoint(44,11.56,-.082)],
 [3.33,...churchPoint(16,2.1,.075)],
 [3.49,...churchPoint(10,3.28,.015)],
 [3.62,...churchPoint(7,3.28,.03)],
 [4,...churchPoint(.7,3.28,.15)],
 [4.17,...churchPoint(10,3.28,.03)],
 [4.25,...churchPoint(15,2.5,.12)],
 [4.38,...churchPoint(70,54,-.55,26)],
 [4.54,-506,-943,151,1.57,-.79,61],
 [4.71,-209,-600,119,2.42,-.68,58],
 [4.86,...memorial(-23,-4,23,0,0,-.606,58)],
 [5,...memorial(-14.6,-.33,2.65,0,0,.222,56)],
 [5.19,...memorial(-9,7.8,4.06,0,0,.121,65)],
 [5.32,...memorial(3.54,9.89,4.87,0,0,.018,67)],
 [5.55,...memorial(7.7,1.7,2.17,7,5,.055,57)],
 [5.85,...memorial(8.17,3.12,1.85,9.1,6.5,-.025,43)],
 [6,...memorial(8.25,3.62,1.88,9.1,6.5,-.079,38)],
 [6.19,...memorial(10.6,2,2,9.1,6.5,-.13,47)],
 [6.42,21,-412,49,1.86,-.6,58],
 [6.67,bxTour-39,bzTour-57,70,2.52,-.71,60],
 [7,bxTour,bzTour,ground(bxTour,bzTour)+2.12,baTour,.048,61],
 [7.27,...flower(-16,-2.61,2.2,.052,52)],
 [7.6,...flower(-14.5,-.92,2.34,.052,51)],
 [8,...flower(-13.45,.64,2.04,.036,50)],
 [8.24,...flower(-10,.84,6,-.25,54)],
 [8.52,82,-366,57,2.91,-.89,60],
 [8.79,...mosquePoint(-52,33,-.45)],
 [9,...mosquePoint(-36.4,3.4,.281)],
 [9.19,...mosquePoint(-26,4.63,.113)],
 [9.33,...mosquePoint(-20,5.72,.024)],
 [9.49,...mosquePoint(-13.46,5.53,.01)],
 [9.63,...mosquePoint(-8,5.53,.024)],
 [9.89,...mosquePoint(-1.7,5.73,.12)],
 [10,...mosquePoint(1.1,5.83,.355)],
 [10.13,...mosquePoint(-8,5.53,.03)],
 [10.22,...mosquePoint(-14,5.53,.02)],
 [10.32,...mosquePoint(-22,5.83,.11)],
 [10.41,...mosquePoint(-34,8,.11)],
 [10.55,...sight(68,-305,35,52,-259,-.46)],
 [10.72,...sight(48,-240,37,24,-251,-.67)],
 [10.84,...sight(12,-220,32,32,-259,-.51)],
 [10.94,...sight(6,-233,16,32,-257,-.247,62)],
 [11,...sight(6,-239,5.6,33,-257,.024,62)],
 [11.13,...sight(3,-242,24,33,-264,-.465,62)],
 [11.32,...sight(2,-260,41,26,-289,-.686,62)],
 [11.52,...sight(-7,-279,38,-5,-331,-.495)],
 [11.81,...sight(-22,-305,32,4,-329,-.615,63)],
 [12,...sight(-31,-314,34,6,-330,-.595,60)],
 [12.23,...sight(-59,-349,62,6,-332,-.693,59)],
 [12.39,...sight(-63,-431,78,-47,-517,-.615)],
 [12.62,...sight(-106,-571,88,-161,-670,-.54)],
 [12.79,...theatre(-31,37,27,-37,-17,-.36)],
 [12.91,...theatre(-62,7,16,-46,-27,-.29)],
 [13,...theatre(-65,-26.4,4.4,-47.57,-28,.07,57)],
 [13.16,...theatre(-62,-45,14,-38,-36,-.3)],
 [13.32,...theatre(-32,-53,18,-17,-40,-.59)],
 [13.46,...theatre(-5.3,-55.2,3.2,-8.25,-44.02,.08,58)],
 [13.58,...theatre(9,-49,18,3,-29,-.45)],
 // Park survey, matching the curtain, saw carriage and outside mural.
 [13.73,...theatre(25,-33,23,37,-33,-1.06)],
 [13.84,...theatre(34,-18,7,39.25,-33.25,-.26)],
 [14,...theatre(36.74,-23.64,2.34,39.25,-33.25,.064,48)],
 [14.22,...theatre(44,-26,10.2,39.25,-33.25,-.67)],
 [14.51,...theatre(50,-26,24,38,-51,-.57)],
 [14.78,...theatre(59,-47,14,37,-55.5,-.42)],
 [15,...theatre(52.89,-55.5,4.22,37,-55.5,-.108,58)],
 [15.33,...theatre(57,-51,10.8,41,-55.5,-.48,64)],
 [15.63,...theatre(63,-43,8.25,56,-49,-.52,63)],
 [16,...theatre(59.59,-41.27,1.94,54.19,-44.68,-.022,46)],
 [16.36,...theatre(63,-55,10,52,-60,-.458,60)],
 [16.67,...theatre(46,-65,12.5,20,-66,-.34,65)],
 [17,...theatre(32.81,-72.28,4.98,13.33,-65.54,-.057,65)],
 [17.18,...theatre(-10,-51,19,-10,-73,-.25)],
 [17.36,...sight(-207,-698,71,-346,-514,-.52)],
 [17.58,...sight(-365,-537,125,-593,-267,-.374)],
 [17.76,-350,-415,80,-1.67,-.419,54],
 [17.88,-356,-440,57,-1.37,-.31,51],
 [18,-375.67,-445.32,40.6,-1.368,-.021,47]
]
function tourMotion(dt){
 const now=performance.now()
 dt=lastFlight?Math.min(.115,(now-lastFlight)*.001):0
 lastFlight=now
 const goal=parent.routePosition||0
 if(tourPosition===0)launchAngle=parent.orbitAngle()
 const delta=goal-tourPosition
 // Direct flights bypass intermediate interiors and their streaming costs.
 if(Math.abs(delta)>1.65){
  shortcut=priorYaw===undefined?null:{
   at:now,x:cam.position.x,z:cam.position.z,y:cam.position.y,
   yaw:priorYaw,pitch:cam.rotation.x,fov:cam.fov
  }
  tourPosition=goal===4?3.34:goal===10?9.26:goal
  velocity=0
 }
 if(shortcut&&now-shortcut.at>2150)shortcut=null
 if(shortcut)dt=0
 // Critically damped following, integrated in small substeps for uneven wheel input.
 for(let left=dt;left>0;left-=1/120){
  const h=Math.min(left,1/120),err=goal-tourPosition
  const speed=.52+.52*Math.abs(err)
  velocity=clamp(velocity+h*(74*err-17.3*velocity),-speed,speed)
  tourPosition=clamp(tourPosition+velocity*h,0,18)
 }
 if(Math.abs(goal-tourPosition)<.0001&&Math.abs(velocity)<.002){tourPosition=goal;velocity=0}
 let i=1
 while(i<route.length-1&&route[i][0]<tourPosition)i++
 const a=route[i-1],b=route[i],u=clamp((tourPosition-a[0])/(b[0]-a[0]),0,1)
 const k=u*u*(3-2*u)
 const mix=j=>{
  const c=route[i-2]||a,d=route[i+1]||b
  const slope=(l,r)=>l*r<=0?0:2*l*r/(l+r)
  const m=b[j]-a[j],span=b[0]-a[0]
  const l=slope(m,(a[j]-c[j])*span/(a[0]-c[0]||1))
  const r=slope(m,(d[j]-b[j])*span/(d[0]-b[0]||1))
  return a[j]+m*k+u*(1-u)*((1-u)*l-u*r)
 }
 x=mix(1);z=mix(2);alt=mix(3)-ground(x,z)
 yaw=a[4]+Math.atan2(Math.sin(b[4]-a[4]),Math.cos(b[4]-a[4]))*k
 pitch=mix(5);air=alt>13
 cam.fov=mix(6)+Math.max(0,1-cam.aspect)*32
 // Keep the full inscription on screen even on narrow phones.
 if(tourPosition>15.6&&tourPosition<16.4&&cam.aspect<1){
  const blend=clamp(1-Math.abs(tourPosition-16)/.4,0,1)
  const needed=360/Math.PI*Math.atan(.453/cam.aspect)
  cam.fov+=Math.max(0,Math.min(needed,105)-cam.fov)*blend*blend*(3-2*blend)
 }
 // Interpolating X and Z independently can drift off a rotated centreline.
 if(tourPosition>2.65&&tourPosition<4.36){
  const q=clamp(Math.min((tourPosition-2.65)/.095,(4.36-tourPosition)/.10),0,1)
  const shift=((x+722.44)*parishC+(z+1272.56)*parishS)*q*q*(3-2*q)
  x-=shift*parishC;z-=shift*parishS;alt=mix(3)-ground(x,z)
 }
 // Hermite departure, with the initial velocity tangent to the live orbit.
 if(tourPosition<.52){
  const q=tourPosition/.52, t=q*q*(3-2*q), tangent=q*(1-q)**2
  const pull=parent.pullBack(),r=21+11*pull
  const a=launchAngle+.65*q, sn=Math.sin(a),cs=Math.cos(a)
  const xt=-411.37+r*sn,zt=-452.67+r*cs
  x=xt+(-432-xt)*t+cs*17*tangent
  z=zt+(-552-zt)*t-sn*17*tangent+110*q*q*(1-q)
  const h=36.4+1.917*pull
  alt=h+(115-h)*t-ground(x,z)
  const heading=Math.atan2(Math.sin(.06+launchAngle+.65),Math.cos(.06+launchAngle+.65))
  yaw=-a+heading*t
  pitch=Math.atan2(1.917*(1-pull),r)*(1-t)-.68*t
  air=true
 }
 if(tourPosition>17.3){
  // Widen the return on portrait displays, keeping the tower centered.
  const retreat=Math.max(0,.95/cam.aspect-1)*6*clamp((tourPosition-17.3)/.7,0,1)
  const y=ground(x,z)+alt
  x-=Math.sin(yaw)*retreat;z+=Math.cos(yaw)*retreat;alt=y-ground(x,z)
 }
 if(shortcut){
  const a=shortcut,t=(now-a.at)/2150,k=t*t*(3-2*t),arc=16*t*t*(1-t)*(1-t)
  const height=ground(x,z)+alt,reach=Math.hypot(x-a.x,z-a.z)
  x=a.x+(x-a.x)*k;z=a.z+(z-a.z)*k
  alt=a.y+(height-a.y)*k+arc*clamp(reach*.22,46,151)-ground(x,z)
  pitch=a.pitch+(pitch-a.pitch)*k-.58*arc
  yaw=a.yaw+Math.atan2(Math.sin(yaw-a.yaw),Math.cos(yaw-a.yaw))*k
  cam.fov=a.fov+(cam.fov-a.fov)*k+6*arc
  air=alt>13
 }
 if(goal===0&&tourPosition===0&&delta<0&&!shortcut)parent.syncOrbit(launchAngle)
 const turn=priorYaw===undefined?0:Math.atan2(Math.sin(yaw-priorYaw),Math.cos(yaw-priorYaw))
 bank+=(clamp(-turn/Math.max(.01,dt)*.032,-.085,.085)-bank)*(1-Math.exp(-dt*5))
 priorYaw=yaw
 parent.arrival?.(shortcut ? .5 : tourPosition)
}
function tourCamera(){
 cam.near=.12+Math.min(.95,Math.max(0,(alt-14)*.045))
 cam.position.set(x,ground(x,z)+alt,z)
 cam.rotation.set(pitch,-yaw,bank,'YXZ')
 cam.updateProjectionMatrix();cam.updateMatrixWorld();sky.position.copy(cam.position)
}
