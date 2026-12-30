import {konjuhWorks} from './konjuh-works.js'

const clamp=x=>Math.max(0,Math.min(1,x))
const ramp=(a,b,x)=>{const q=clamp((x-a)/(b-a));return q*q*(3-2*q)}
const lerp=(a,b,t)=>a+(b-a)*t

// Reuse the registered survey material. The green and blue relief channels
// already encode vertical runoff and the distribution of oxide on each plate.
export function ageTower(scene){
 const age={value:1}
 let shell
 scene.traverse(m=>{
  if(m.geometry?.parameters?.radius===4.45&&m.material?.bumpMap&&m.material?.map)shell=m
 })
 if(!shell)return null
 const mat=shell.material,prior=mat.onBeforeCompile
 mat.onBeforeCompile=function(shader,renderer){
  prior?.call(this,shader,renderer)
  shader.uniforms.konjuhWear=age
  shader.fragmentShader='uniform float konjuhWear;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   vec3 reliefK=texture2D(bumpMap,vBumpMapUv).rgb;
   float scarK=clamp(.79*reliefK.g-.94*reliefK.b+.58*reliefK.r,0.,1.);
   float chipK=smoothstep(.80,1.05,konjuhWear+scarK*.76);
   vec3 enamelK=vec3(.34,.36,.35)*(.72+.38*reliefK.r);
   vec3 oxideK=mix(vec3(.23,.081,.028),diffuseColor.rgb,smoothstep(.6,1.,konjuhWear));
   diffuseColor.rgb=mix(enamelK,oxideK,max(chipK,smoothstep(.75,1.,konjuhWear)));
  `)
 }
 mat.needsUpdate=true
 return age
}

// Lift from the live orbit, over the mill, then back to the very same orbit.
// The eye moves in polar coordinates so it cannot fly through the tank.
export function konjuhSequence(T,scene,ground,host=parent){
 const age=ageTower(scene)
 let update,p=0,last=-1
 return (dt,route,x,z,h,yaw,pitch,fov,aspect)=>{
  const goal=clamp(host.worksTarget||0)
  if(host.historyMill===false&&last===0&&!goal)return
  if(route>.52||host.showCiljuge){
   if(last!==-1){update?.(null);scene.userData.millLight=0;last=-1;if(age)age.value=1}
   p=goal
   return
  }
  const step=Math.min(.06,dt)
  p+=Math.sign(goal-p)*Math.min(step*.47,Math.abs(goal-p)*(1-Math.exp(-9*step)))
  if(Math.abs(goal-p)<.00015)p=goal
  if(last!==p){
   scene.userData.millLight=ramp(.02,.28,p)*(1-ramp(.76,.98,p))
   const work=clamp((p-.035)/.913)
   if(age)age.value=1-ramp(.005,.125,p)+ramp(.818,.998,p)
   if(p>0&&p<1){
    update??=konjuhWorks(T,scene,ground)
    update(work)
   }else update?.(null)
   host.worksCaption?.(p,work)
   last=p
  }
  if(p===0||p===1)return
  const lift=ramp(.01,.32,p)*(1-ramp(.92,1,p))*(1-ramp(0,.52,route))
  const drift=ramp(.18,.8,p)
  const tx=-411.37,tz=-452.67
  const a=Math.atan2(x-tx,z-tz)+lift*(1.18+drift*1.13)
  const wide=ramp(.28,.5,p)*(1-ramp(.69,.88,p)),south=ramp(.66,.903,p)
  const dist=lerp(Math.hypot(x-tx,z-tz),119+88*wide-35*south,lift)
  const sx=lerp(tx,lerp(-428,-316,ramp(.28,.55,p))+115*south,lift)
  const sz=lerp(tz,lerp(-424,-287,ramp(.28,.55,p))+200*south,lift)
  const px=sx+Math.sin(a)*dist,pz=sz+Math.cos(a)*dist
  const cy=lerp(ground(x,z)+h,126+195*wide-15*south+145*ramp(.91,.967,p),lift)
  const tilt=lerp(pitch,Math.atan2(ground(sx,sz)+7-cy,dist),lift)
  const az=yaw+Math.atan2(Math.sin(-a-yaw),Math.cos(-a-yaw))*ramp(0,.04,lift)
  return [px,pz,cy-ground(px,pz),az,tilt,lerp(fov,64+Math.max(0,1-aspect)*31,lift)]
 }
}
