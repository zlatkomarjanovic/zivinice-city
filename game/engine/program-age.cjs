// Which programs of ../Assets/Cooked/programs.json still fit the shaders of today?
// The list holds whole shader texts. Most of their lines stand in the source files exactly
// like that, the others are put together while the game runs (numbers, unrolled loops). The
// list tool marks the first kind. When one of those lines is gone from the sources, every
// program that has it is old: linking it would only cost time, so the build leaves it out.
//   mark(list)    adds list.s, the numbers of the lines that stand in the sources
//   fresh(list)   {list, old}  the programs that still fit, and how many do not
const fs=require('node:fs'),path=require('node:path')
const HERE=path.join(__dirname,'..')
const files=d=>fs.existsSync(d)?fs.readdirSync(d,{withFileTypes:true}).filter(e=>e.isFile()&&/\.(js|rs|glsl)$/.test(e.name)).map(e=>path.join(d,e.name)):[]
let known=null
function pieces(texts){
 const all=new Set()
 for(const t of texts)for(const l of t.split(/\r?\n|\\n|[`'"]/)){const s=l.trim();if(s.length>11)all.add(s)}
 return all
}
const sources=()=>known??=pieces([HERE,path.join(HERE,'engine'),path.join(HERE,'render'),path.join(HERE,'render','src'),path.join(HERE,'node_modules/three/src/renderers/shaders/ShaderChunk'),path.join(HERE,'node_modules/three/src/renderers/shaders/ShaderLib')].flatMap(files).map(f=>fs.readFileSync(f,'utf8')))
function mark(list,have=sources()){list.s=list.lines.flatMap((l,i)=>have.has(l.trim())?[i]:[]);return list}
function fresh(list,have=sources()){
 if(!list.s)return {list,old:0}
 const gone=new Set(list.s.filter(i=>!have.has(list.lines[i].trim())))
 const programs=list.programs.filter(p=>!p.v.some(i=>gone.has(i))&&!p.f.some(i=>gone.has(i)))
 // Only the lines that are still needed travel to the page.
 const at=new Map(),lines=[],move=i=>{if(!at.has(i)){at.set(i,lines.length);lines.push(list.lines[i])}return at.get(i)}
 return {list:{version:list.version,made:list.made,lines,programs:programs.map(p=>({...p,v:p.v.map(move),f:p.f.map(move)}))},old:list.programs.length-programs.length}
}
module.exports={mark,fresh,pieces}
