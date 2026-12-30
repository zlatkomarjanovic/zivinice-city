// Lead only. Records a known-good copy of the lighting, shading and material
// core (core.json) in .venv/stable. Preview builds of every other workstream
// use that copy, so an unfinished shader in one workstream cannot blank the
// city in everyone else's preview. See PRODUCTION.md.
//   node stable.mjs               snapshot the live tree
//   node stable.mjs --only=render refresh one group (render, raytrace or
//                                 materials, comma separated), keep the rest
//   node stable.mjs --from=<rev>  snapshot a Git revision (shaders recompiled),
//                                 with the lighting data file given by --light=<path>
import {mkdirSync,copyFileSync,writeFileSync,existsSync,rmSync,renameSync,readFileSync,readdirSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {join} from 'node:path'
import {createRequire} from 'node:module'
const flags=Object.fromEntries(process.argv.slice(2).map(a=>/^--([a-z]+)=(.*)$/.exec(a)).filter(Boolean).map(m=>[m[1],m[2]]))
const core=JSON.parse(readFileSync('core.json','utf8')),modules=[...core.render,...core.raytrace,...core.materials]
const next='.venv/stable.next/',live='.venv/stable/'
rmSync(next,{recursive:true,force:true});mkdirSync(next,{recursive:true})
if(flags.from){
 const show=f=>{try{return execFileSync('git',['show',flags.from+':'+f],{maxBuffer:64<<20})}catch{return null}}
 for(const f of modules){const b=show(f);if(b)writeFileSync(next+f,b)}
 const work=next+'shaders/';mkdirSync(work)
 for(const f of core.shaders){const b=show(f);if(b)writeFileSync(work+f,b)}
 const rustc=join(process.env.USERPROFILE||'.','.cargo','bin','rustc.exe')
 execFileSync(existsSync(rustc)?rustc:'rustc',['--edition=2021','--crate-type=cdylib','--target','wasm32-unknown-unknown','-O','-C','panic=abort','-C','strip=symbols','sky-render.rs','-o','../sky-render.wasm'],{cwd:work,stdio:'inherit'})
 rmSync(work,{recursive:true,force:true})
 copyFileSync(flags.light||'../Assets/Street/daylight.dat',next+'daylight.dat')
}else if(flags.only){
 // Refresh one or more groups (render, raytrace, materials) from the live
 // tree and keep the rest of the stable copy as it is.
 for(const f of readdirSync(live))copyFileSync(live+f,next+f)
 for(const group of flags.only.split(',')){
  if(!core[group]||group==='shaders')throw Error('Unknown group '+group)
  for(const f of core[group])if(existsSync(f))copyFileSync(f,next+f)
  if(group==='render')writeFileSync(next+'sky-render.wasm',createRequire(import.meta.url)('./build-render.cjs')())
  if(group==='raytrace')copyFileSync('../Assets/Street/daylight.dat',next+'daylight.dat')
 }
}else{
 for(const f of modules)if(existsSync(f))copyFileSync(f,next+f)
 writeFileSync(next+'sky-render.wasm',createRequire(import.meta.url)('./build-render.cjs')())
 copyFileSync('../Assets/Street/daylight.dat',next+'daylight.dat')
}
let before={};try{before=JSON.parse(readFileSync(live+'manifest.json','utf8'))}catch{}
const taken=new Date().toISOString(),source=flags.from||'live'
const groups=flags.only?{...before.groups,...Object.fromEntries(flags.only.split(',').map(g=>[g,{taken,from:source}]))}:Object.fromEntries(['render','raytrace','materials'].map(g=>[g,{taken,from:source}]))
writeFileSync(next+'manifest.json',JSON.stringify({taken,from:source,groups,files:modules.filter(f=>existsSync(next+f))},null,1))
rmSync('.venv/stable.old',{recursive:true,force:true})
if(existsSync(live))renameSync(live,'.venv/stable.old')
renameSync(next,live)
console.log('Stable core recorded from',flags.from||'the live tree')
