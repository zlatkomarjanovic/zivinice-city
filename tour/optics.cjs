module.exports=function optics(file,replace,section){
 const read=f=>require('fs').readFileSync(f,'utf8')
 if(file==='lens.js'){
  // Shared by the lean and FXAA paths. Apply the lens before output encoding.
  replace('const passes=[null]',`u.glassView={value:new T.Vector2(1,1)}
  u.glassBox={value:new Float32Array(20)}
  u.syncWave={value:1}
  const passes=[null]`)
  replace('const quad=new T.Mesh',`const resolve=passes[5]
  resolve.fragmentShader=resolve.fragmentShader
   .replace('gl_FragColor=vec4(rgb,1.);','rgb=assembleCity(rgb,p,d);rgb=liquid(rgb,frame,uv,coord);gl_FragColor=vec4(rgb,1.);')
  const entry=resolve.fragmentShader.lastIndexOf('void main()')
  if(entry<0||!resolve.fragmentShader.includes('rgb=liquid('))throw Error('Unrecognized display shader')
  resolve.fragmentShader=resolve.fragmentShader.slice(0,entry)+${JSON.stringify(read('aerosol.glsl')+'\n'+read('liquid.glsl')+'\n'+read('sync.glsl'))}+resolve.fragmentShader.slice(entry)
  const quad=new T.Mesh`)
  replace('renderer.getDrawingBufferSize(size)',`u.glassView.value.set(innerWidth,innerHeight)
  if(parent.tourGlass)u.glassBox.value=parent.tourGlass
  u.syncWave.value=parent.syncWave?.()??1
  renderer.getDrawingBufferSize(size)`)
  // Hold aerial discriminators stable even if the quality controller
  // alternates between FXAA and reduced-resolution display paths.
  replace('depthCull?.begin(world,view)','if(view.near<.45)depthCull?.begin(world,view)')
  replace('depthCull?.capture(view)','if(view.near<.45)depthCull?.capture(view)')
  // Camera cuts are rejected by the shared reprojection stage at any altitude.
 }
 if(file==='atmosphere.js'){
  // All sky fragments at exactly cleared depth. Avoid rasterisation of
  // kilometres-long triangles clipped against the far and side planes.
  replace('uniforms,side:T.BackSide','uniforms,side:T.FrontSide')
  section('ray=position;', 'gl_Position=p.xyww;',`vec3 v=vec3(position.x/projectionMatrix[0][0],position.y/projectionMatrix[1][1],-1.);
   ray=v*mat3(viewMatrix);
   vec4 p=vec4(position.xy,1.,1.);`)
  replace('new T.SphereGeometry(6000,36,20)','new T.PlaneGeometry(2,2)')
  replace('uniform sampler2D horizonDEM','uniform highp sampler2D horizonDEM')
 }
 if(file==='cascade.js'){
  replace('[[.012,.014]', '[[.019,.028]')
  // A continuous blocker comparison and a wider 12 tap penumbra across
  // the corrugated shed roofs. Flat lit interiors still skip the loop.
  replace('blocked+=step(.0000001,delta);','blocked+=smoothstep(-.000016,.000016,delta);')
  replace('clamp(.76+gap*1542./blocked*.082,.76,2.65)','clamp(1.2+gap*1542./max(.5,blocked)*.082,1.2,3.25)')
  replace('for(int k=0;k<8;k++)','for(int k=0;k<12;k++)')
  replace('sqrt((float(k)+.5)*.125)','sqrt((float(k)+.5)/12.)')
  replace('blocked+=step(unpackRGBAToDepth(texture2D(directionalShadowMap[0],uv)),q.z);','blocked+=smoothstep(-.000016,.000016,q.z-unpackRGBAToDepth(texture2D(directionalShadowMap[0],uv)));')
  replace('occ=blocked/13.;','occ=blocked/17.;')
  replace('float s0=1.;','#ifdef KONJUH_VAULT\n'+read('vault-shadow.glsl')+'\n#else\n   float s0=1.;')
  replace('if(e0<.41)return s0;', '#endif\n   if(e0<.41)return s0;')
 }
}
