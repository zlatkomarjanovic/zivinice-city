const fs=require('fs')
const read=f=>fs.readFileSync(f,'utf8')
function launch(patch,cache){
 patch("import {visibleTransforms}", "import {GLTFLoader as FlightLoader} from 'three/addons/loaders/GLTFLoader.js';const parseAvatar=bytes=>new FlightLoader().parseAsync(bytes,'');import {visibleTransforms}")
 patch('const bundle=window.WORLD',read('prime.js')+`
 const bundle=window.WORLD
 const warmGL=canvas.getContext('webgl2',{alpha:true,depth:true,stencil:false,antialias:false,powerPreference:'high-performance'})
 if(!new URLSearchParams(location.search).has('cold'))primeFlight(warmGL,${JSON.stringify(cache)})`)
 // Let network and image decoders run during JS construction.
 patch("const extra=Promise.all",`const treeReady=decode(bundle.tree,'image/png')
 const terrainReady=decompress(bundle.geo)
 const extra=Promise.all`)
 patch("await decode(bundle.tree,'image/png')","await treeReady")
 patch("unpackTerrain(await decompress(bundle.geo))","unpackTerrain(await terrainReady)")
 patch("const loader=new T.TextureLoader(),tex={},mats={}","const tex={},mats={}")
 patch("const treeReady=", "const loader=new T.TextureLoader();const treeReady=")
 patch("const actor=await player(scene,await avatarBytes,energy)","const actor=await actorReady")
 patch("const energy=daylight(city,probes)","const energy=daylight(city,probes);const actorReady=player(scene,playerReady,energy)")
 patch("await Promise.all(Array.from({length:4},async()=>{\n while(queue.length)", "const texturePass=Promise.all(Array.from({length:6},async()=>{\n while(queue.length)")
 patch("const occlusion=new T.CanvasTexture(contact)", "await texturePass;const occlusion=new T.CanvasTexture(contact)")
 // Parse the avatar while the city is being assembled. Retain the actual
 // player setup after lighting, so material hooks and walk mode are unchanged.
 patch("const terrainReady=","const playerReady=avatarBytes.then(bytes=>parseAvatar(bytes));const terrainReady=")
}
function shaders(b,cache){
 if(!cache)return
 b.onLoad({filter:/three\.module\.js$/},({path})=>{
  let code=read(path)
  const k=code.indexOf('const glVertexShader = WebGLShader( gl, gl.VERTEX_SHADER, vertexGlsl )')
  const end=code.indexOf('gl.linkProgram( program );',k)
  if(k<0||end<0||!code.includes('const program = gl.createProgram();'))throw Error('Unsupported WebGLProgram version')
  code=code.slice(0,k)+`
 const bind0=parameters.index0AttributeName??(parameters.morphTargets===true?'position':undefined)
 const hit=gl.takeFlightProgram?.(vertexGlsl,fragmentGlsl,bind0)
 const program=hit?.program??gl.createProgram()
 const glVertexShader=hit?.vs??WebGLShader(gl,gl.VERTEX_SHADER,vertexGlsl)
 const glFragmentShader=hit?.fs??WebGLShader(gl,gl.FRAGMENT_SHADER,fragmentGlsl)
 if(!hit){
  gl.attachShader(program,glVertexShader)
  gl.attachShader(program,glFragmentShader)
  if(bind0!==undefined)gl.bindAttribLocation(program,0,bind0)
  gl.linkProgram(program)
 }
 `+code.slice(end+'gl.linkProgram( program );'.length)
  // Diagnostics on failure only. Querying three logs on every first
  // material use introduces GPU readbacks during scrolling.
  code=code.replace('if ( renderer.debug.checkShaderErrors ) {','if ( renderer.debug.checkShaderErrors && !hit?.uniforms && gl.getProgramParameter(program, gl.LINK_STATUS) === false ) {')
  code=code.replace('cachedUniforms = new WebGLUniforms( gl, program );','cachedUniforms = hit?.uniforms ?? new WebGLUniforms( gl, program );')
   .replace('cachedAttributes = fetchAttributeLocations( gl, program );','cachedAttributes = hit?.attributes ?? fetchAttributeLocations( gl, program );')
  code+='\nexport function prepareFlightLayout(gl,p){p.uniforms=new WebGLUniforms(gl,p.program);p.attributes=fetchAttributeLocations(gl,p.program)}'
  return {contents:code.replace('const program = gl.createProgram();',''),loader:'js'}
 })
}
module.exports={launch,shaders}
