// Content-addressed files next to the page. A build used to carry every model
// and picture as base64 text inside one HTML file of 286 MB, which the browser
// had to download, parse and decode again on every visit. Here each asset is a
// file named after its content, cached for good, and the page only lists them.
const fs=require('fs'),z=require('zlib'),{createHash}=require('node:crypto')
const dir='../Deliverables/Local/a/',gz='.venv/gz/'
const put=(file,data)=>{
 if(fs.existsSync(file))return
 const tmp=file+'.'+process.pid+'.tmp';fs.writeFileSync(tmp,data)
 try{fs.renameSync(tmp,file)}catch(e){fs.rmSync(tmp,{force:true});if(!fs.existsSync(file))throw e}
}
// Gzip of a source file, kept until the file changes. Builds run in parallel,
// so every write goes through a rename.
function zipped(path){
 const s=fs.statSync(path)
 fs.mkdirSync(gz,{recursive:true})
 const file=gz+createHash('sha256').update(path).digest('hex').slice(0,20)+'-'+s.size+'-'+Math.round(s.mtimeMs)+'.gz'
 if(!fs.existsSync(file))put(file,z.gzipSync(fs.readFileSync(path),{level:6}))
 return fs.readFileSync(file)
}
const kind=b=>b[0]===0xff&&b[1]===0xd8?'jpg':b[0]===0x89&&b[1]===0x50?'png':b[0]===0x1f&&b[1]===0x8b?'gz':b.toString('latin1',0,4)==='RIFF'?'webp':'bin'
const webp=require('./lossless-picture.cjs')
function store(name,data,ext){
 if(!ext)data=webp(data)||data
 ext??=kind(data)
 fs.mkdirSync(dir,{recursive:true})
 const file=name.replace(/[^a-zA-Z0-9_.-]/g,'_').toLowerCase().slice(0,60)+'-'+createHash('sha256').update(data).digest('hex').slice(0,16)+'.'+ext
 put(dir+file,data)
 return {url:'/a/'+file,bytes:data.length}
}
// Replaces every long base64 string of a payload by a file reference.
function split(value,name='',keep=['gpu']){
 if(typeof value==='string')return value.length>24000&&!keep.includes(name)&&/^[A-Za-z0-9+/]+=*$/.test(value.slice(0,400))?store(name,Buffer.from(value,'base64')):value
 if(Array.isArray(value))return value.some(v=>typeof v==='string'&&v.length>24000)?value.map((v,i)=>split(v,name+i,keep)):value
 if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,split(v,k,keep)]))
 return value
}
const types={jpg:'image/jpeg',png:'image/png',webp:'image/webp',m4a:'audio/mp4',mp3:'audio/mpeg',js:'text/javascript; charset=utf-8',json:'application/json'}
// Answers /a/<file> and /city/<file> for the two local servers. Returns false for
// other paths. Cooked city files keep their names, so the page asks for them
// with ?v=<hash of its indices> and only those answers are kept for good.
// Every cook has its own folder (engine/cook/where.cjs): /city/ and /city-2/ are served side
// by side, and a build asks for the one that was chosen when it was made.
const where=require('./engine/cook/where.cjs')
function serve(req,res){
 const [path,query='']=req.url.split('?')
 const m=/^\/(a|city(?:-[a-z0-9]{1,16})?)\/([a-zA-Z0-9_./-]+)$/.exec(path)
 if(!m||m[2].includes('..'))return false
 const file=(m[1]==='a'?dir:where.cityOf(m[1]))+m[2]
 let s;try{s=fs.statSync(file);if(!s.isFile())throw 0}catch{res.writeHead(404);res.end();return true}
 res.writeHead(200,{'Content-Type':types[m[2].split('.').pop()]||'application/octet-stream','Content-Length':s.size,
  'Cache-Control':m[1]==='a'||/^v=[a-z0-9]+$/.test(query)?'public, max-age=31536000, immutable':'no-cache'})
 require('node:stream').pipeline(fs.createReadStream(file),res,()=>{})
 return true
}
// What the page needs to know about the cooked city, null when there is none. Tiles,
// material table and the list of objects they replace have to come from one dump. With a
// mixed set the game would show things twice or with a wrong material, so it gets none.
function cooked(){
 const name=where.name(),town=where.cityOf(name),read=f=>{try{return fs.readFileSync(town+f)}catch{return null}}
 const files=['city.json','replaced.json','trees.json','mat/materials.json'].map(read)
 if(files.some(f=>!f)){if(name!=='city')throw Error('No complete cooked town in '+town+'. Finish the cook or name another one in cooked.json');return null}
 if(JSON.parse(files[0]).source.hash!==JSON.parse(files[1]).source){console.warn('The cooked city is a mix of two bakes, this build stays classic. Run engine/cook/cook.mjs');return null}
 const h=createHash('sha256');for(const f of files)h.update(f)
 const start=read('start.json');if(start)h.update(start)
 return {base:where.base(name),...(start?{start:true}:{}),v:h.digest('hex').slice(0,16)}
}
module.exports={zipped,store,split,serve,cooked}
