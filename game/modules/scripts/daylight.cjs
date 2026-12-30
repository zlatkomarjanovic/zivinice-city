// Offline C++ ray-traced baked global illumination. Run from Source: node daylight.cjs
// Finds MSVC itself (vswhere or C:\BuildTools) when cl is not already on PATH.
const fs=require('node:fs'),cp=require('node:child_process'),path=require('node:path')
const A='../Assets/Street'
fs.mkdirSync(A,{recursive:true})
const d=JSON.parse(fs.readFileSync('../Assets/Street/world.json'))
const albedo={road:0x65625e,plaza:0xada39a,path:0xaaa399,grass:0x638040,park:0x618044,square:0xacaaaa,vitrine:0x364248,oxidised:0x528177,arcadeStone:0xaaa99e}
cp.execFileSync(process.execPath,['prom-light.mjs'],{stdio:'inherit'})
const skip=new Set(JSON.parse(fs.readFileSync(A+'/prom-replaced.json')))
let part=-1
let meta=d.grid.flat().join(' ')+'\n'
const ground=new Set(['grass','forest','field','park','pitch','water','road','path','plaza','square','yard','stripe','rail'])
for(const [key,n,type] of d.parts){
 const [c,img]=d.materials[key]
 part++
 const rgb=type||skip.has(part)?-1:albedo[key]??(img?0xaba39a:parseInt(c,16))
 meta+=n+' '+rgb+' '+(ground.has(key)?1:0)+'\n'
}
fs.writeFileSync(A+'/trees.txt',d.trees.map(t=>t.slice(0,3).join(' ')).join('\n')+'\n')
fs.writeFileSync(A+'/urban.txt',d.blocks.map(b=>{let x=0,z=0;for(const q of b[0]){x+=q[0];z+=q[1]}return (x/b[0].length).toFixed(1)+' '+(z/b[0].length).toFixed(1)}).join('\n')+'\n')
fs.writeFileSync(A+'/geometry.txt',meta)
const west=fs.readFileSync('Unreal/Source/Zivinice/West.inl','utf8').replace('const double WHeight=Ground(WS.X,WS.Y);','if(WS.Kind==2||WS.Kind==0)continue;const double WHeight=Ground(WS.X,WS.Y)+.11;')
fs.writeFileSync(A+'/WestWeb.inl',west)
const args=['/nologo','/EHsc','/O2','/std:c++20','/utf-8','/openmp','/D_USE_MATH_DEFINES','/I'+A,'bake.cpp','/Fo'+A+'/bake.obj','/Fe'+A+'/bake.exe']
let haveCl=true
try{cp.execSync('where cl',{stdio:'ignore'})}catch{haveCl=false}
if(haveCl)cp.execFileSync('cl',args,{stdio:'inherit'})
else{
 let root='C:\\BuildTools'
 try{root=cp.execSync('"C:\\Program Files (x86)\\Microsoft Visual Studio\\Installer\\vswhere.exe" -latest -products * -property installationPath').toString().trim()||root}catch{}
 cp.execSync('call "'+root+'\\VC\\Auxiliary\\Build\\vcvarsall.bat" amd64 && cl '+args.join(' '),{stdio:'inherit',shell:'cmd.exe'})
}
const t0=Date.now()
cp.execFileSync(path.resolve(A,'bake.exe'),[],{stdio:'inherit'})
console.log('Bake seconds',((Date.now()-t0)/1000).toFixed(1))
const next=A+'/daylight-next.dat'
if(fs.statSync(next).size<768*384*6*4+256)throw Error('Missing baked tiles')
if(fs.existsSync(A+'/daylight.dat'))fs.copyFileSync(A+'/daylight.dat',A+'/daylight-prior.dat')
fs.renameSync(next,A+'/daylight.dat')
fs.renameSync(A+'/details-next.json',A+'/details.json')
console.log('Baked',fs.statSync(A+'/daylight.dat').size,'bytes of daylight')
