import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {rippleGLSL,gatherGLSL,showGLSL,sunBelow,glimmer} from './water-light.js'
import {withMirror,mirrorApply,registerWater} from './water-mirror.js'

// Local metres, measured against the two existing stone profiles in landmarks.py.
const tau=Math.PI*2,top=1.891,level=.566,outlet=1.65,impact=2.64
const flight=Math.sqrt(2*(top-level)/9.81)
// Slope of the surface in xz, y up. lower: 1 in the basin, 0 in the bowl.
const slopeGLSL=rippleGLSL+`
 vec2 parkWaves(vec2 p,float tm,float lower){
  vec2 slope=vec2(.016,.022)*sin(dot(p,vec2(14.,19.))+tm*2.5)
            +vec2(.020,-.012)*sin(dot(p,vec2(30.,-18.))-tm*3.7)
            +vec2(.039,.007)*cos(dot(p,vec2(6.,1.))+tm*1.6);
  float nearest=floor(atan(p.y,p.x+.000001)/.52359878+.5);
  for(int i=-1;i<=1;i++){
   float ang=(nearest+float(i))*.52359878;
   vec2 axis=vec2(cos(ang),sin(ang));
   vec2 v=p-axis*mix(1.52,2.64,lower);
   float d=length(v);
   float phase=d*33.-tm*13.+dot(axis,vec2(4.,7.));
   slope+=exp(-1.55*d)*mix(.29,1.,lower)*(v/max(.001,d))*(.14*cos(phase)+.065*sin(1.73*phase));
  }
  return slope;
 }
 vec2 parkLight(vec2 p,float tm){return parkWaves(p,tm,1.)*.6+zvRipple(p,tm);}
`
export function parkFountain(T,scene,kit,tex={}){
 const clock=scene.userData.surfaceTime||{value:0}
 // The shell overlaps the old polygonal profile at the wet joint only.
 const sections=[[.44,.492],[.47,.564],[.39,.92],[.282,1.47],[.29,1.55],[.37,1.597],[1.65,1.727],[1.668,1.747],[1.65,1.849],[1.616,1.875],[1.59,1.875],[1.59,1.848]]
 const lining=[[4.038,.619],[4.038,.53],[4.049,.48]]
 // The older wall behind it is a polygon with 48 corners at 4.48 m. One centimetre of air was less than
 // the depth buffer and the baked positions resolve: its corners came through as slanted patches.
 const wall=[[4.512,.262],[4.516,.294],[4.513,.585],[4.508,.612],[4.496,.627],[4.478,.634]]
 const stoneParts=[sections,lining,wall].map((profile,k)=>{
  const g=new T.LatheGeometry(profile.map(pair=>new T.Vector2(...pair)),144)
  const {position,uv}=g.attributes
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*(k?12:4),position.getY(i)*.68)
  return g
 })
 const finish=new T.MeshStandardMaterial({map:tex.centre_concrete||null,normalMap:tex.centre_concrete_nor||null,
  roughness:.64,side:T.DoubleSide,color:0xc2beb4})
 finish.customProgramCacheKey=()=>'park-travertine'
 finish.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 stoneP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nstoneP=position;')
  s.fragmentShader='varying vec3 stoneP;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   {
    float a=atan(stoneP.x,stoneP.z);
    float r=length(stoneP.xz);
    float stain=.5+.21*sin(53.*a+sin(15.*a))+.19*cos(137.*a)+.1*sin(261.*a);
    float wetBand=1.-smoothstep(.55,.63+.16*stain,stoneP.y);
    if(r>4.3)wetBand=1.-smoothstep(.26,.31+.09*stain,stoneP.y);
    if(stoneP.y>1.6)wetBand=smoothstep(.91,1.,cos(12.*a))*(.35+.52*stain);
    diffuseColor.rgb*=mix(vec3(1.),vec3(.39,.45,.38),wetBand)*(.87+.18*stain);
    // Dark line where the water stands against the wall.
    if(r<4.3)diffuseColor.rgb*=1.-.55*exp(-900.*(stoneP.y-.572)*(stoneP.y-.572));
    roughnessFactor=mix(.68,.225,wetBand);
   }
  `)
 }
 const shell=kit.mesh(mergeGeometries(stoneParts),finish,0,0,0)
 shell.castShadow=true
 for(const g of stoneParts)g.dispose()
 const water=new T.MeshPhysicalMaterial({color:0xffffff,roughness:.095,ior:1.333,envMapIntensity:1.65})
 water.customProgramCacheKey=()=>'park-basin-2'
 water.onBeforeCompile=s=>{
  s.uniforms.parkTime=clock
  s.vertexShader='varying vec3 parkLocal;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nparkLocal=position;')
  s.fragmentShader=`
   varying vec3 parkLocal;
   uniform float parkTime;
   float parkHash(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
   float parkNoise(vec2 p){
    vec2 cell=floor(p),f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(parkHash(cell),parkHash(cell+vec2(1.,0.)),f.x),
               mix(parkHash(cell+vec2(0.,1.)),parkHash(cell+1.),f.x),f.y);
   }
   float parkFoam=0.;
  `+withMirror(s)+slopeGLSL+gatherGLSL('parkLight')+s.fragmentShader.replace('#include <lights_pars_begin>','#include <lights_pars_begin>\n'+showGLSL).replace('#include <normal_fragment_maps>',`
   #include <normal_fragment_maps>
   {
    vec2 p=parkLocal.xz;
    float tm=parkTime, r=length(p), lower=1.-step(1.,parkLocal.y);
    float edge=mix(1.59,4.06,lower)-r;
    float a=atan(p.y,p.x+.000001);
    float sector=.52359878;
    float nearest=floor(a/sector+.5);
    vec2 slope=parkWaves(p,tm,lower)+.55*zvRipple(p,tm);
    float froth=0.;
    for(int i=-1;i<=1;i++){
     float ang=(nearest+float(i))*sector;
     vec2 axis=vec2(cos(ang),sin(ang));
     vec2 v=p-axis*mix(1.52,2.64,lower);
     float d=length(v);
     float phase=d*33.-tm*13.+dot(axis,vec2(4.,7.));
     froth+=lower*exp(-d*d*23.)*(.78+.19*cos(phase));
    }
    float fade=1.-smoothstep(12.,48.,length(vViewPosition));
    slope*=.26+.74*fade;
    normal=normalize(normal+mat3(viewMatrix)*vec3(slope.x,0.,slope.y));
    vec3 eye=normalize(vViewPosition)*mat3(viewMatrix);
    // A continuous submerged lining. Avoid outlines and tiled caustic contours.
    vec2 floorPoint=p+refract(-eye,normalize(vec3(slope.x,1.,slope.y)),.75).xz*mix(.035,.22,lower);
    float sediment=parkNoise(floorPoint*1.9)*.14+parkNoise(floorPoint*7.4)*.055;
    vec3 bed=mix(vec3(.052,.105,.091),vec3(.102,.155,.132),sediment*3.);
    bed*=.78+.22*smoothstep(.0,.62,edge);
    bed*=.45+.55*smoothstep(.0,.39,edge);
    bed*=1.-lower*.62*(1.-smoothstep(.35,1.7,r));
    float bubbles=parkHash(floor((p+slope*.24)*119.));
    float foam=clamp(froth*(.73+1.24*bubbles),0.,.95);
    parkFoam=foam;
    diffuseColor.rgb=mix(bed,vec3(.72,.87,.85),foam);
    roughnessFactor=mix(.17,.083,fade)+foam*.29;
   }
  `).replace('#include <lights_fragment_maps>',`
   // Direct sun on the floor, gathered by the waves above it (water-light.js).
   {
    ${sunBelow}
    float lower=1.-step(1.,parkLocal.y),depth=mix(.05,.34,lower);
    vec3 eye=normalize(vViewPosition)*mat3(viewMatrix);
    vec2 q=parkLocal.xz+refract(-eye,vec3(0.,1.,0.),.75).xz*depth+zvSunDown.xz/min(zvSunDown.y,-.2)*depth;
    float shown=zvPatternShown(zvSunIn.y,parkLocal.xz)*(1.-parkFoam)*mix(.35,1.,lower);
    float light=zvGather(q,mix(.10,.36,lower),parkTime);
    // Long ways through water take the red out of it.
    vec3 through=exp(-vec3(.55,.12,.09)*depth*(1.+1./max(-zvSunDown.y,.3)));
    reflectedLight.directDiffuse*=mix(vec3(1.),through*vec3(1.05,.83,1.12)*(.40+.95*light),shown);
   }
   #include <lights_fragment_maps>`)
 }
 const basinShader=water.onBeforeCompile
 water.onBeforeCompile=(s,r)=>{
  basinShader(s,r)
  // Reserve a narrow opacity tag for water in the HDR buffer, below puddle range.
  // With the mirror (water-mirror.js) in place the later pass must not add its own.
  s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',mirrorApply('(1.-parkFoam)*.72')+'\n#include <opaque_fragment>\ngl_FragColor.a=zvMirrorIs.y>.5&&zvMirrorShare>.001?1.0006:.055;')
 }
 const bowls=[new T.CircleGeometry(4.066,128).rotateX(-Math.PI/2).translate(0,level,0),
  new T.CircleGeometry(1.594,96).rotateX(-Math.PI/2).translate(0,top,0)]
 const surface=kit.mesh(mergeGeometries(bowls),water,0,0,0)
 surface.name='Park water'
 registerWater(scene,surface,level,Array.from({length:24},(_,k)=>[Math.cos(k*tau/24)*4.066,Math.sin(k*tau/24)*4.066]))
 // The waves throw sunlight up at the column and under the bowl.
 try{
  const skin=[[.475,.60],[.395,.92],[.287,1.47],[.295,1.55],[.375,1.592],[1.655,1.722],[1.674,1.747],[1.656,1.849]]
  const glow=glimmer(new T.LatheGeometry(skin.map(p=>new T.Vector2(...p)),96),{name:'Park water light',level,inner:.5,outer:4.03,slope:slopeGLSL,call:'parkLight',time:clock})
  kit.root.add(glow)
 }catch(e){console.error('[water light]',e)}
 const streams=[],bronze=[],spray=[]
 for(let j=0;j<12;j++){
  const a=j*tau/12
  const at=(r,y)=>new T.Vector3(Math.cos(a)*r,y,Math.sin(a)*r)
  const curve=new T.QuadraticBezierCurve3(at(outlet,top),at((outlet+impact)/2,top),at(impact,level-.018))
  const tube=new T.TubeGeometry(curve,64,.032,9,false)
  const pos=tube.attributes.position,uv=tube.attributes.uv
  const data=[]
  for(let i=0;i<pos.count;i++){
   const u=curve.getUtoTmapping(uv.getX(i))
   const center=curve.getPoint(u)
   data.push(center.x,center.y,center.z,u)
  }
  tube.setAttribute('axisTime',new T.Float32BufferAttribute(data,4))
  streams.push(tube)
  for(const [r,w,h] of [[1.584,.061,.177],[1.651,.073,.027]]){
   bronze.push(new T.CylinderGeometry(w,w,h,18,1,true).rotateZ(-Math.PI/2).rotateY(-a).translate(...at(r,top).toArray()))
  }
  // Wet bronze couplings, retaining nuts and drilled ends.
  const radial=(r,geo)=>geo.rotateZ(-Math.PI/2).rotateY(-a).translate(...at(r,top).toArray())
  bronze.push(radial(1.674,new T.RingGeometry(.034,.073,24).rotateX(-Math.PI/2)),
   radial(1.603,new T.CylinderGeometry(.092,.092,.023,24)),
   radial(1.635,new T.CylinderGeometry(.065,.065,.012,12)))
  for(let n=0;n<6;n++){
   const b=n*tau/6
   const fastener=radial(1.678,new T.CylinderGeometry(.007,.007,.008,6))
   bronze.push(fastener.translate(-Math.sin(a)*.054*Math.cos(b),.054*Math.sin(b),Math.cos(a)*.054*Math.cos(b)))
  }
  for(let k=0;k<112;k++)spray.push(...at(impact,level).toArray())
 }
 // Recessed screen at the overflow and weathered drip edges.
 const trim=[]
 for(const [y,r,t] of [[1.738,1.665,.009],[1.852,1.641,.008],[.602,4.035,.008]]){
  trim.push(new T.TorusGeometry(r,t,6,144).rotateX(Math.PI/2).translate(0,y,0))
 }
 for(let k=0;k<4;k++){
  const a=k*tau/4+.264
  for(let i=-5;i<=5;i++){
   const theta=a+i*.0046
   trim.push(new T.BoxGeometry(.009,.04,.008).translate(0,.59,4.035).rotateY(theta))
  }
 }
 const lip=kit.mesh(mergeGeometries(trim),new T.MeshStandardMaterial({color:0x655846,roughness:.36,metalness:.63}),0,0,0)
 lip.name='Basin trim'
 for(const g of trim)g.dispose()
 const brass=kit.mesh(mergeGeometries(bronze),new T.MeshStandardMaterial({color:0x997046,roughness:.36,metalness:.68,side:T.DoubleSide}),0,0,0)
 brass.castShadow=true
 const liquid=new T.MeshPhysicalMaterial({color:0xc4d3ce,roughness:.105,ior:1.333,envMapIntensity:2.1,transparent:true,opacity:.74,depthWrite:false})
 liquid.customProgramCacheKey=()=>'park-stream-1'
 liquid.onBeforeCompile=s=>{
  s.uniforms.parkTime=clock
  s.vertexShader='attribute vec4 axisTime;uniform float parkTime;varying vec2 flowUV;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   float t=axisTime.w;
   float phase=dot(axisTime.xz/max(length(axisTime.xz),.01),vec2(23.,51.));
   float flow=t*${flight.toFixed(6)}-parkTime;
   flowUV=vec2(flow,phase);
   float ripple=.18*sin(flow*63.+phase)+.11*sin(flow*111.-phase);
   float scale=inversesqrt(length(vec2(1.,2.68*t)));
   transformed=axisTime.xyz+(position-axisTime.xyz)*scale*(1.+ripple*(.25+1.32*t));
   transformed.xz+=vec2(sin(flow*34.+phase),cos(flow*41.-phase))*.024*t*t;
  `)
  s.fragmentShader='varying vec2 flowUV;\n'+s.fragmentShader.replace('#include <normal_fragment_maps>',`
   #include <normal_fragment_maps>
   float racing=sin(flowUV.x*99.+flowUV.y);
   normal=normalize(normal+.12*vec3(racing,cos(flowUV.x*135.),0.));
   float rim=1.-abs(dot(normal,normalize(vViewPosition)));
   float sheet=sin(233.*flowUV.x+flowUV.y+3.*normal.x);
   diffuseColor.a=clamp(.22+.81*rim+.15*racing+.16*sheet,.08,.91);
   totalEmissiveRadiance+=vec3(.48,.55,.59)*smoothstep(.72,1.,sheet)*rim;
   diffuseColor.rgb*=.87+.22*racing;
  `)
 }
 const jets=kit.mesh(mergeGeometries(streams),liquid,0,0,0)
 jets.name='Park cascades';jets.renderOrder=2
 for(const g of [...bowls,...streams,...bronze])g.dispose()
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(spray,3))
 geo.computeBoundingSphere();geo.boundingSphere.radius+=1.85
 const drops=new T.Points(geo,new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  uniforms:{parkTime:clock,ambient:{value:new T.Color()}},
  vertexShader:`
   uniform float parkTime;
   varying float coverage;
   float seed(float id){return fract(sin(id*12.9898)*43758.5453);}
   void main(){
    float id=float(gl_VertexID)+1.;
    float v=.56+1.54*seed(id);
    float span=2.*v/9.81;
    float t=fract(parkTime/span+seed(id+343.))*span;
    float a=6.283185*seed(id+547.);
    vec3 p=position+vec3(cos(a),0.,sin(a))*(.04+t*(.14+.82*seed(id+17.)));
    p.y+=t*(v-4.905*t);
    if(mod(id-1.,112.)>=64.){
     // Broken filaments fall beside the core with the same acceleration.
     float f=fract(parkTime/.520+seed(id+46.));
     vec2 outward=normalize(position.xz);
     p.xz=outward*(1.65+.99*f)+vec2(sin(a),cos(a))*(.015+.092*f*f);
     p.y=1.891-1.325*f*f;
    }
    vec4 view=modelViewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*view;
    gl_PointSize=clamp((9.+19.*seed(id+116.))/max(.01,-view.z),1.,5.);
    coverage=(1.-smoothstep(13.,34.,-view.z))*(.35+.55*seed(id+78.));
   }`,
  fragmentShader:`
   uniform vec3 ambient;
   varying float coverage;
   void main(){
    vec2 d=gl_PointCoord-.5;
    gl_FragColor=vec4(ambient,coverage*(1.-smoothstep(.02,.25,dot(d,d))));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 }))
 drops.onBeforeRender=()=>{
  const daylight=1-(scene.userData.lightState?.[17]??0)
  drops.material.uniforms.ambient.value.setRGB(.79,.94,1.).multiplyScalar(.13+daylight*1.25)
 }
 drops.renderOrder=3;kit.root.add(drops)
 return {jets,drops}
}
