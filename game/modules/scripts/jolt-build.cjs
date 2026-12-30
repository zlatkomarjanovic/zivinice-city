// The files of the physics engine for pack.cjs: the worker with the glue code of jolt-physics
// 1.1.2 (the single thread build whose wasm is a file of its own) and the wasm. Both go packed into
// the store of the page (asset-store.cjs) and travel from there like every other asset: named after
// their content, listed in the payload, sent by the file host in the public build.
const fs=require('node:fs'),path=require('node:path'),z=require('node:zlib'),{createHash}=require('node:crypto')
const {store}=require('./asset-store.cjs')
module.exports=function(){
 try{
  const esbuild=require('esbuild'),wasm=fs.readFileSync(require.resolve('jolt-physics/jolt-physics.wasm.wasm'))
  const js=esbuild.buildSync({entryPoints:[path.join(__dirname,'jolt-worker.js')],bundle:true,minify:true,write:false,format:'iife',target:'es2022',legalComments:'inline',
   banner:{js:'/*! jolt-physics 1.1.2, (c) 2022-2024 Jorrit Rouwe, MIT License. Jolt Physics, (c) 2021 Jorrit Rouwe, MIT License. */'},
   // Only for Node, never reached in a browser.
   external:['node:module'],define:{'import.meta.url':'""'}}).outputFiles[0].contents
  return {worker:keep('jolt-worker',Buffer.from(js)).url,wasm:keep('jolt-wasm',wasm).url}
 }catch(e){console.warn('[jolt] not in this build, the game keeps its own physics:',e.message);return null}
}
// The bytes of a packed file depend on the packer, so it is packed once for each content.
function keep(name,data){
 const dir='.venv/gz/',file=dir+name+'-'+createHash('sha256').update(data).digest('hex').slice(0,20)+'.gz'
 if(!fs.existsSync(file)){fs.mkdirSync(dir,{recursive:true});const tmp=file+'.'+process.pid+'.tmp';fs.writeFileSync(tmp,z.gzipSync(data,{level:9}));try{fs.renameSync(tmp,file)}catch(e){fs.rmSync(tmp,{force:true});if(!fs.existsSync(file))throw e}}
 return store(name,fs.readFileSync(file))
}
