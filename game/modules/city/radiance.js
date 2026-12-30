import * as T from 'three'
import {skyUniforms,skyGLSL,skyBusy,probeTaken} from './atmosphere.js'

// The environment map is a small panorama of the renderer's own sky, without
// the disc of the sun (that is the directional light). It follows the time of
// day: night.js asks for a new one whenever the sky table has changed, which
// costs one tiny draw plus three's roughness filter.
// Every material takes its diffuse sky light from the hemisphere light, which
// carries the same sky. Reading it from this map as well counted it twice on
// standard materials and once on Lambert ones.
const twice='iblIrradiance += getIBLIrradiance( geometryNormal );'
T.ShaderChunk.lights_fragment_maps=T.ShaderChunk.lights_fragment_maps.replace(twice,'')
let paint=null
export const refreshProbe=(now=false)=>{if(now||!skyBusy())paint?.()}
export async function environmentProbe(unzip,renderer,fallback){
 if(renderer.extensions.has('EXT_color_buffer_float')){
  const target=new T.WebGLRenderTarget(256,128,{type:T.HalfFloatType,depthBuffer:false,wrapS:T.RepeatWrapping})
  const tex=target.texture
  tex.name='Sky panorama';tex.mapping=T.EquirectangularReflectionMapping
  const scene=new T.Scene(),eye=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({name:'Sky panorama',uniforms:skyUniforms,depthTest:false,depthWrite:false,toneMapped:false,
   vertexShader:'varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}',
   fragmentShader:`varying vec2 coord;${skyGLSL}
   void main(){
    vec2 a=(coord-vec2(.5))*vec2(6.283185307,3.141592654);
    gl_FragColor=vec4(skyRadiance(vec3(cos(a.x)*cos(a.y),sin(a.y),sin(a.x)*cos(a.y))),1.);
   }`}))
  quad.frustumCulled=false;scene.add(quad)
  paint=()=>{
   if(!renderer.render)return
   const prior=renderer.getRenderTarget()
   renderer.setRenderTarget(target);renderer.render(scene,eye);renderer.setRenderTarget(prior)
   tex.needsPMREMUpdate=true;probeTaken()
  }
  renderer.domElement?.addEventListener('webglcontextrestored',()=>paint())
  paint()
  return tex
 }
 const jpg=await fallback()
 jpg.colorSpace=T.SRGBColorSpace
 return jpg
}

const families=[
 [/^(?:shaft|iron|metal|trim)/,'metal_painted'],
 [/^(?:tankRib|silver|crownMetal|patina|copper|oxidised|bronze|gold)/,'metal_galvanized'],
 [/^(?:stucco|cream|pink|apricot|white|ivory|blue$|hall|workshop|mint|peach|civic|yellow|ochre|mill|kiln)/,'plaster_weathered'],
 [/^(?:plaza|square|path|yard)$/,'paver_grey'],
 [/^(?:tile|rowRed|rowWarm|rowBrown|olderTile|orangeTile|slateTile)/,'roof_tile_aged'],
 [/^(?:flat|concrete|curb|cement|stone|arcadeStone|dust|soot|charcoal)/,'concrete'],
 [/^(?:wood|joinery)/,'wood_planks'],[/^(?:greenRoof|seam)/,'roof_metal_seam'],
 [/^road$/,'asphalt_worn'],[/^bark$/,'bark_oak'],[/^rust$/,'metal_rusty'],
 [/^firedBrick$/,'brick_red'],[/^(?:grass|park|pitch|field)$/,'grass_lawn'],
 [/^(?:earth|sand)$/,'earth'],[/^(?:awning|rowAwning)$/,'fabric_awning']
]
export function substrateFor(key){return families.find(([p])=>p.test(key))?.[1]}

// Applied by the same material registration hook for streamed and static
// objects. Preserve authored glTF maps, custom UVs and transparent cutouts.
export function completeFinish(m,key,pbr,uv){
 if(!uv||!m?.isMeshStandardMaterial||m.userData?.pbr||m.transparent||m.alphaTest>0||!pbr||
    (m.normalMap&&m.roughnessMap)||m.isMeshPhysicalMaterial&&m.transmission>0)return
 const kind=m.userData?.cityFinish||key
 const name=({masonry:'plaster_white',paved:'paver_grey',wood:'wood_planks',metal:'metal_painted',stone:'concrete',wall:'plaster_weathered'})[kind]
 if(!name)return
 const scan=pbr.maps(name)
 if(!scan)return
 if(!m.normalMap&&scan.nor){m.normalMap=scan.nor;m.normalScale.setScalar(kind==='metal'?.085:.29)}
 if(!m.roughnessMap&&scan.arm)m.roughnessMap=scan.arm
}
