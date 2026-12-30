import * as T from 'three'

// Keep the complete traffic and collision snapshots. Cull only the CPU pose
// submission and GPU instances. The margin also covers camera shake and the
// slight lens warp. A pedestrian outside the view can still cast into it.
export function nearView(camera,scene){
 const f=new T.Frustum(),projection=new T.Matrix4(),sun=new T.Vector3()
 const ball=new T.Sphere(),end=new T.Vector3()
 let valid=false,cast=false
 function update(){
  valid=!!camera?.isPerspectiveCamera
  if(!valid)return
  f.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  const key=scene.userData.sunDirection
  cast=!!key&&key.y>.01
  if(cast)sun.copy(key).multiplyScalar(-Math.min(17.5,2.2/key.y))
 }
 function vehicle(point){
  if(!valid)return true
  ball.center.copy(point);ball.center.y+=.87
  ball.radius=3.35
  return f.intersectsSphere(ball)
 }
 function person(a){
  if(!valid)return true
  ball.center.set(a.x,a.y+.92,a.z);ball.radius=1.46
  if(f.intersectsSphere(ball))return true
  if(!cast||!a.detailed)return false
  end.copy(ball.center).add(sun)
  // A plane separating both ends excludes the whole swept capsule.
  for(const plane of f.planes){
   if(plane.distanceToPoint(ball.center)<-1.46&&plane.distanceToPoint(end)<-1.46)return false
  }
  return true
 }
 return {update,person,vehicle}
}
