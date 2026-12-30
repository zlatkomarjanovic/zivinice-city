const fs=require('node:fs'),path=require('node:path')
const {execFileSync}=require('node:child_process')
module.exports=function build(){
 const files=['sky-render.rs','radiance.glsl','diffusion.glsl','scatter.glsl','resolve.glsl','fog.glsl','ao.glsl','print.glsl','fxaa.glsl','build-render.cjs']
 const out='.venv/sky-render.wasm'
 if(!fs.existsSync(out)||files.some(f=>fs.statSync(f).mtimeMs>fs.statSync(out).mtimeMs)){
  fs.mkdirSync('.venv',{recursive:true})
  const local=path.join(process.env.USERPROFILE||process.env.HOME||'.','.cargo','bin',process.platform==='win32'?'rustc.exe':'rustc')
  execFileSync(fs.existsSync(local)?local:'rustc',['--edition=2021','--crate-type=cdylib','--target','wasm32-unknown-unknown','-O','-C','panic=abort','-C','strip=symbols','sky-render.rs','-o',out],{stdio:'inherit'})
 }
 return fs.readFileSync(out)
}
if(require.main===module)console.log('GPU controller',module.exports().length,'bytes')
