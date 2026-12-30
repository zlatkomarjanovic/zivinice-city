import {finishFacade} from './facade-finish.js'

export function coatHall(city,o,carpet,lime){
 const {T,pbr}=city
 if(o.isInstancedMesh)o.material=o.material.clone()
 const m=o.material
 const kind=o.isInstancedMesh||o.name==='Curved stair / timber'?o.name.split(' / ').pop():
  m===carpet?'rug':m===lime?'vault':m.metalness>.5?'brass':'stone'
 const alloy=/^brass/.test(kind)
 const key=alloy?'metal_galvanized':({
  timber:'wood_planks',metal:'metal_painted',post:'concrete_weathered',rug:'fabric_awning'
 })[kind]||'plaster_white'
 const original=m.map
 finishFacade(T,pbr,m,key,alloy?.18:kind==='rug'?.62:.42)
 if(!m.normalMap)return m
 if(kind==='rug')m.map=original
 const apply=m.onBeforeCompile
 m.customProgramCacheKey=()=> 'hallFinish4:'+kind
 m.onBeforeCompile=(s,r)=>{
  apply.call(m,s,r)
  const mean={plaster_white:[.4,.36,.35],wood_planks:[.214,.132,.08]}
  if(mean[key])s.uniforms.scanMean.value.fromArray(mean[key])
  const projection=kind==='vault'?'uv*vec2(54.,19.)':
   /post/i.test(kind)?'uv*vec2(3.14159*length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz))':null
  if(projection)s.vertexShader=s.vertexShader.replace('vMapUv=facadeUV*','vMapUv='+projection+'*')
  if(kind==='rug'){
   s.vertexShader=s.vertexShader.replace('vMapUv=facadeUV*facadeFrequency;','')
    .replace('vMetalnessMapUv=vMapUv;', 'vMetalnessMapUv=facadeUV*facadeFrequency;')
   s.fragmentShader=s.fragmentShader.replace(/vec3 plasterSample=[^;]+;\s*diffuseColor.rgb\*=[^;]+;/,'#include <map_fragment>')
  }
  if(alloy)s.fragmentShader=s.fragmentShader.replace('#include <metalnessmap_fragment>',
   '#include <metalnessmap_fragment>\n metalnessFactor=.72+.25*metalnessFactor;')
 }
 return m
}

export function motes(city,root,code,icDay,icSun,icTint){
 const {T,scene}=city
 const g=new T.BufferGeometry(),p=[]
 for(let i=1;i<=1450;i++){
  const a=i*2.399963,r=Math.sqrt(i/1450)*8.34
  p.push(Math.sin(a)*r,.14+1.66*((i*.75487766)%1),Math.cos(a)*r)
 }
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 const m=new T.ShaderMaterial({
  uniforms:{icDay,icSun,icTint,icClock:scene.userData.surfaceTime||{value:0}},
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:code+`
   uniform float icClock;
   varying vec3 glint;
   void main(){
    float a=position.y*42.+icClock*.37;
    vec3 p=position+.129*vec3(sin(a),sin(a*.6),cos(a*.8));
    vec4 view=modelViewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*view;
    gl_PointSize=clamp(6./max(.5,-view.z),1.,3.);
    glint=icTint*icDay*icBeam(p,icSun,.063)*smoothstep(.04,.13,icSun.y)
      *(1.-smoothstep(6.,13.,-view.z))*(.28+.14*sin(a*3.));
   }`,
  fragmentShader:`
   varying vec3 glint;
   void main(){
    gl_FragColor=vec4(glint,1.-smoothstep(.05,.5,length(gl_PointCoord-.5)));
   }`
 })
 const dust=new T.Points(g,m)
 dust.name='Prašina na sunčevoj svjetlosti'
 root.add(dust)
 return dust
}
