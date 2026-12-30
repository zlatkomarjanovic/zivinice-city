// Render the first orbit through the same lens as the full city.
const introTarget=new T.WebGLRenderTarget(1,1,{samples:2})
const presentation=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
const display=new T.ShaderMaterial({
 depthTest:false,depthWrite:false,uniforms:{
 frame:{value:introTarget.texture},glassView:{value:new T.Vector2()},glassBox:{value:window.tourGlass}
 },
 vertexShader:'varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:LIQUID+`
 varying vec2 coord;
 uniform sampler2D frame;
 void main(){
  vec3 c=texture2D(frame,coord).rgb;
  gl_FragColor=vec4(liquid(c,frame,coord,coord),1.);
  #include <colorspace_fragment>
 }`
})
presentation.add(new T.Mesh(new T.PlaneGeometry(2,2),display))
const reveal={value:0},pulse={value:0}
const startSync=window.sceneTime()
const hull=tank.children[0]
hull.material.onBeforeCompile=shader=>{
 shader.uniforms.assembly=reveal
 shader.uniforms.pulse=pulse
 shader.vertexShader='varying vec3 plate;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nplate=position;')
 shader.fragmentShader='varying vec3 plate; uniform float assembly,pulse;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
  float radius=length(plate);
  float lat=asin(clamp(plate.y/radius,-1.,1.));
  float a=atan(plate.x,plate.z);
  vec2 cell=vec2(a*10.185916,lat*9.);
  vec2 lines=abs(fract(cell+.5)-.5)/max(fwidth(cell),vec2(.0001));
  float edge=1.-smoothstep(.2,1.3,min(lines.x,lines.y));
  float delay=.08*sin(a*6.)+.045*sin(13.*a+lat*4.);
  float pos=(plate.y+4.45)/8.90+delay;
  float scan=pos-assembly*1.45+.23;
  float band=exp(-abs(scan)*32.);
  float detail=.05+.4*edge;
  vec3 metal=outgoingLight;
  vec3 blueprint=vec3(.21,.3,.39)+vec3(.76,.84,.92)*detail;
  outgoingLight=mix(metal,blueprint,smoothstep(-.055,.062,scan));
  outgoingLight+=vec3(.96,.86,.67)*band+.27*edge*exp(-abs(plate.y-pulse)*2.);
  #include <opaque_fragment>`)
}
function present(){
 const age=(window.sceneTime()-startSync)*.001
 reveal.value=matchMedia('(prefers-reduced-motion: reduce)').matches?1:Math.min(1,age*.32)
 pulse.value=window.syncWave()<1?8:-7+((age*.31)%1)*14
 if(introTarget.width!==gl.domElement.width||introTarget.height!==gl.domElement.height){
  introTarget.setSize(gl.domElement.width,gl.domElement.height)
  display.uniforms.glassView.value.set(innerWidth,innerHeight)
 }
 gl.setRenderTarget(introTarget);gl.render(scene,camera)
 gl.setRenderTarget(null);gl.render(presentation,ortho)
}
