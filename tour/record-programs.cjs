// Local training run only. Data consists of the tour's generated GLSL.
const fs=require('fs'),http=require('http'),z=require('zlib')
const origin='http://127.0.0.1:8813'
const names=new Map(),lines=[],pairs=[]
function pack(s){
 return s.split('\n').map(line=>{
  if(!names.has(line)){names.set(line,lines.length);lines.push(line)}
  return names.get(line)
 })
}
function save(){
 const data=z.gzipSync(JSON.stringify([lines,pairs]),{level:7})
 fs.writeFileSync('public/pipeline-training.gz',data)
 console.log(pairs.length,'programs',data.length,'bytes')
}
const server=http.createServer((req,res)=>{
 const path=req.url.split('?')[0]
 if(req.headers.host!=='127.0.0.1:8813'){res.writeHead(403).end();return}
 if(path==='/pairs'&&req.method==='POST'&&req.headers.origin===origin){
  req.setEncoding('utf8');let s=''
  req.on('data',chunk=>{s+=chunk;if(s.length>8000000)req.destroy()})
  req.on('end',()=>{
   try{
    for(const [v,f,a] of JSON.parse(s)){
     if(!v.includes('gl_Position')||!f.includes('void main')||pairs.length>650)continue
     pairs.push([pack(v),pack(f),a])
    }
    save();res.writeHead(204).end()
   }catch{res.writeHead(400).end()}
  })
  return
 }
 const file=path==='/'?'index.html':path.slice(1)
 if(!/^[a-z0-9][a-z0-9._-]*$/i.test(file)||!fs.existsSync('public/'+file)){res.writeHead(404).end();return}
 res.setHeader('Content-Type',({'js':'text/javascript','css':'text/css','html':'text/html'})[file.split('.').pop()]||'application/octet-stream')
 if(file==='city.html'){
  const source=fs.readFileSync('public/city.html','utf8')
  const pos=source.indexOf('window.WORLD=')
  res.end(source.slice(0,pos)+'('+capture.toString()+')();'+source.slice(pos))
 }else fs.createReadStream('public/'+file).pipe(res)
})
function capture(){
 const p=WebGL2RenderingContext.prototype,source=p.shaderSource,attach=p.attachShader,bind=p.bindAttribLocation,link=p.linkProgram
 const code=new WeakMap(),data=new WeakMap(),pending=[]
 let token
 function flush(){
  token=0
  fetch('/pairs',{method:'POST',body:JSON.stringify(pending.splice(0,20))})
  if(pending.length)token=setTimeout(flush,25)
 }
 p.shaderSource=function(shader,s){code.set(shader,s);return source.apply(this,arguments)}
 p.attachShader=function(program,shader){
  if(!data.has(program))data.set(program,[])
  data.get(program).push(code.get(shader))
  return attach.apply(this,arguments)
 }
 p.bindAttribLocation=function(program,k,name){if(k===0&&data.has(program))data.get(program)[2]=name;return bind.apply(this,arguments)}
 p.linkProgram=function(program){
  const pair=data.get(program)
  if(pair?.[0]&&pair[1]){pending.push(pair);if(!token)token=setTimeout(flush,125)}
  return link.apply(this,arguments)
 }
}
server.listen(8813,'127.0.0.1',()=>console.log('Open '+origin+'/?stats&benchmark in the built-in browser'))
