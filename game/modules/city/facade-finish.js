// Colour is sRGB. The normal and packed occlusion/roughness/metalness
// images are linear. Reuse the same ARM texture for all three channels.
const treated=new WeakSet()
export function finishFacade(T,pbr,m,key,relief=.38,metric=false){
 if(treated.has(m))return m
 const a=pbr?.maps?.(key)
 if(!a?.col||!a.nor||!a.arm||!m.isMeshStandardMaterial)return m
 treated.add(m)
 m.map=a.col;m.normalMap=a.nor;m.normalScale.setScalar(relief)
 m.aoMap=m.roughnessMap=m.metalnessMap=a.arm
 m.aoMapIntensity=.64
 m.metalness=key.startsWith('metal_')?1:0
 m.roughness=.97
 const prior=m.onBeforeCompile,cache=m.customProgramCacheKey()
 m.customProgramCacheKey=()=>cache+'mineral3'+metric
 m.onBeforeCompile=(s,r)=>{
  prior.call(m,s,r)
  s.uniforms.facadeFrequency={value:1/(a.size||1)}
  s.uniforms.scanMean={value:key==='concrete_weathered'?new T.Vector3(.246,.224,.184):
   key==='curb_concrete'?new T.Vector3(.48,.46,.335):new T.Vector3(.57,.57,.57)}
  // The kit uses one unit cube per instance. Project in metres after
  // scaling to avoid stretching a single tile across the whole shop row.
  s.vertexShader='uniform float facadeFrequency;\n'+s.vertexShader.replace('#include <uv_vertex>',`
   #include <uv_vertex>
   vec2 facadeUV=uv;
   ${metric?'':`
   vec3 fp=position,fn=normal;
   #ifdef USE_INSTANCING
    fp=(instanceMatrix*vec4(fp,1.)).xyz;
    fn=mat3(instanceMatrix)*fn;
   #endif
   vec3 an=abs(fn);
   facadeUV=an.y>max(an.x,an.z)?fp.xz:(an.x>an.z?fp.zy:fp.xy);
   `}
   vMapUv=facadeUV*facadeFrequency;
   vNormalMapUv=vAoMapUv=vRoughnessMapUv=vMetalnessMapUv=vMapUv;
  `)
  // Preserve the reference paint and shop colours under scan variation.
  s.fragmentShader='uniform vec3 scanMean;\n'+s.fragmentShader.replace('#include <map_fragment>',`
   vec3 plasterSample=texture2D(map,vMapUv).rgb;
   diffuseColor.rgb*=mix(vec3(1.),clamp(plasterSample/scanMean,vec3(.5),vec3(1.43)),.55);
  `)
 }
 m.needsUpdate=true
 return m
}
export function finishRow(T,pbr,root){
 for(const o of root.children){
  if(!o.isInstancedMesh)continue
  if(o.name.endsWith(' / box')||o.name.endsWith(' / post'))
   finishFacade(T,pbr,o.material,'plaster_white',.32)
  if(o.name.endsWith(' / metal'))finishFacade(T,pbr,o.material,'metal_painted',.18)
 }
 return root
}
