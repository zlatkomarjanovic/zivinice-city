// A single skin per hall, with independent slopes at each valley and gable.
// Coordinates and elevations follow the surveyed local frame in konjuh.js.
function factoryRoofs(T,city){
 const scan=city.pbr.maps('metal_painted')
 const metal=new T.MeshStandardMaterial({
  defines:{KONJUH_VAULT:1,STANDARD:''},color:0xb6afaa,metalness:.46,roughness:.61,envMapIntensity:1.08,
  map:scan?.col||null,normalMap:scan?.nor||null,
  normalScale:new T.Vector2(.13,.13),roughnessMap:scan?.arm||null,
  shadowSide:T.DoubleSide
 })
 metal.name='Konjuh · pocinčani lim'
 metal.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec2 sheet;\n'+shader.vertexShader.replace('#include <uv_vertex>',
   '#include <uv_vertex>\nsheet=uv*4.;')
  // Filter transverse joints to subpixel coverage. The key still comes
  // exclusively from the shadowed directional light. The broad sky lobe
  // represents the coloured horizon missing from the studio environment.
  shader.fragmentShader='varying vec2 sheet;\n'+shader.fragmentShader
   .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    float fw=max(.002,fwidth(sheet.y));
    float distFold=abs(fract(sheet.y*.2+.5)-.5)*5.;
    float fold=(1.-smoothstep(.016,.038+fw,distFold))*(1.-smoothstep(.16,1.2,fw));
    float panel=fract(sheet.x*.8+.5)-.5;
    float px=max(.001,fwidth(sheet.x)*.8);
    float seam=1.-smoothstep(.009,.02+px*.63,abs(panel));
    seam*=.02/(.02+.45*px)*(1.-smoothstep(.24,.67,px));
    vec2 cell=floor(sheet*vec2(.8,.2));
    float zinc=fract(52.982*fract(dot(cell,vec2(.06711,.00584))))-.5;
    zinc*=1.-smoothstep(.11,.74,px);
    float stain=sin(sheet.y*.491+.3*sin(sheet.x*.72)+cos(sheet.y*.88));
    diffuseColor.rgb*=1.-.23*fold+.033*stain-.29*seam+.116*zinc;
    roughnessFactor+=.13*zinc+.08*seam;
    roughnessFactor=clamp(roughnessFactor+.06*fold+.02*stain,.41,.64);`)
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    vec3 axis=cross(dFdy(vViewPosition),normal)*dFdx(sheet.x)
             +cross(normal,dFdx(vViewPosition))*dFdy(sheet.x);
    axis/=max(length(axis),.000001);
    normal=normalize(normal+axis*(.195*seam*sign(panel)+.023*sin(panel*6.283)*max(0.,1.-px*3.)));
   `)
   .replace('#include <opaque_fragment>',`
    vec3 viewRoof=normalize(vViewPosition);
    vec3 mirrored=inverseTransformDirection(reflect(-viewRoof,normal),viewMatrix);
    float rim=pow(1.-clamp(dot(viewRoof,normal),0.,1.),4.);
    float sunset=pow(max(0.,dot(mirrored,normalize(vec3(-.923,.065,-.382)))),4.);
    vec3 horizon=mix(vec3(.49,.27,.185),vec3(1.,.41,.13),sunset);
    vec3 dome=mix(horizon,vec3(.26,.38,.57),smoothstep(.0,.58,mirrored.y));
    float visibility=smoothstep(-.16,.085,mirrored.y);
    outgoingLight+=dome*visibility*(.14+.28*rim)*(1.-roughnessFactor)*(.96-.22*fold);
    #include <opaque_fragment>`)
 }
 return function makeRoof(F,n,arched,ridge,oid){
  const {w,d,r}=F,half=w/(2*n),base=city.ground(F.x,F.z)
  const positions=[],normals=[],uv=[],indices=[]
  const length=d+.66
  for(let bay=0;bay<n;bay++){
   const centre=(bay+.5)*2*half-w/2
   for(const side of [-1,1]){
    const steps=arched?24:1
    for(let i=0;i<=steps;i++){
     const t=(side<0?-1:0)+i/steps
     const slope=arched?-4.84*t/half:-side*2.65/half
     const inv=1/Math.hypot(1,slope),j=positions.length/3
     for(const v of [-length/2,length/2]){
      const [x,z]=F.point(centre+t*half,v)
      positions.push(x,base+ridge(t)+.052,z)
      normals.push(-slope*Math.cos(r)*inv,inv,-slope*Math.sin(r)*inv)
      uv.push((half*(t+1)+bay*7+oid%11)/4,(v+d/2)/4)
     }
     if(i)indices.push(j-2,j-1,j+1,j-2,j+1,j)
    }
   }
  }
  const geo=new T.BufferGeometry()
  for(const [key,data,stride] of [['position',positions,3],['normal',normals,3],['uv',uv,2]])
   geo.setAttribute(key,new T.Float32BufferAttribute(data,stride))
  geo.setIndex(indices)
  geo.computeBoundingSphere()
  const skin=new T.Mesh(geo,metal)
  skin.name='Konjuh · krov '+oid
  skin.castShadow=skin.receiveShadow=true
  return skin
 }
}
