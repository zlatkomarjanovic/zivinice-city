import * as T from 'three'

// The player and the people nearby cast through the sun maps of cascade.js now,
// drawn there every frame with the cars. What stays here is the soft contact
// under both soles, too small for any map, which the resolve pass adds.
export function actorShadow(){
 const caster=new T.Scene()
 caster.name='Igrač'
 caster.overrideMaterial=new T.MeshDepthMaterial({side:T.DoubleSide,colorWrite:false})
 const focus=new T.Vector3()
 const uniforms={actorActive:{value:0},leftSole:{value:new T.Vector3()},rightSole:{value:new T.Vector3()}}
 let feet
 const foot=(a,b,p)=>{
  a.getWorldPosition(p)
  b.getWorldPosition(focus)
  p.lerp(focus,.39)
 }
 function draw(renderer,sun,world){
  uniforms.actorActive.value=0
  // cascade.js finds the rig here and draws it into the moving layer.
  world.userData.playerCaster=caster
  if(!caster.visible)return
  const model=caster.children[0]
  if(!feet)feet=['LeftFoot','RightFoot','LeftToeBase','RightToeBase'].map(n=>model.getObjectByName(n))
  foot(feet[0],feet[2],uniforms.leftSole.value)
  foot(feet[1],feet[3],uniforms.rightSole.value)
  uniforms.actorActive.value=1
 }
 return {caster,uniforms,draw}
}
