// Bundles the lab page into .venv/lab. The worker is bundled first and travels as
// text inside the page script, exactly as the single file build of the game does.
//   node engine/lab/build.mjs
import {buildSync} from 'esbuild'
import {mkdirSync,copyFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
const at=p=>fileURLToPath(new URL(p,import.meta.url)),out=at('../../.venv/lab/')
export function build({minify=false}={}){
 mkdirSync(out,{recursive:true})
 const worker=buildSync({entryPoints:[at('../tile-worker.js')],bundle:true,minify:true,format:'iife',write:false}).outputFiles[0].text
 const r=buildSync({entryPoints:[at('lab.js')],bundle:true,minify,format:'esm',outfile:out+'lab.js',define:{__TILE_WORKER__:JSON.stringify(worker)},metafile:true})
 copyFileSync(at('index.html'),out+'index.html')
 return {worker:worker.length,page:Object.values(r.metafile.outputs)[0].bytes}
}
if(process.argv[1]===fileURLToPath(import.meta.url))console.log('lab built',build({minify:process.argv.includes('--minify')}))
