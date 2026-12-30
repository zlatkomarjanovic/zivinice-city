// Keep the large renderer independent of camera, weather and profiling query strings.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
module.exports=(out,host)=>{
 const read=f=>fs.readFileSync(path.join(out,f),'utf8')
 const write=(f,s)=>fs.writeFileSync(path.join(out,f),s)
 function asset(key,src){
  const file=key+'-'+crypto.createHash('sha256').update(src).digest('hex').slice(0,16)+'.js'
  write(file,src)
  return file
 }
 let renderer
 const city=require('./safe-flight.cjs')(require('./quick-flight.cjs')(read('city.html'),out))
 // Start the dependent normals and the largest geometry packs while the
 // renderer downloads and acquires WebGL. Both GPU profiles use these files.
 const {files}=JSON.parse(city.match(/window\.WORLD=(.*?)<\/script>/)[1])
 const early=['normals','models3','models4','models5','parish'].map(key=>{
  const url=host+'/tour/'+files[key].url
  return city.includes('href="'+url+'"')?'':'<link rel="preload" as="fetch" crossorigin href="'+url+'">'
 }).join('')
 const html=city.replace('<title>',early+'<title>').replace(/<script>([\s\S]*?)<\/script>/g,(tag,src)=>{
  if(src.length<1000000)return tag
  if(renderer)throw Error('Unexpected second renderer')
  renderer=asset('flight',src)
  return '<script onerror="parent.failed?.()" src="/'+renderer+'"></script>'
 })
 if(!renderer)throw Error('Missing flight script')
 write('city.html',html)
 const quick=require('./quick-flight.cjs'),tower=quick.towers(out)
 if(tower)write('tour.css',read('tour.css')+tower.css)
 const page=read('index.html'),index=page.replace(/<script defer src="intro\.js[^"]*"><\/script>/,
  '')
 if(index===page)throw Error('Opening script of the tour has moved')
 const faces=fs.readFileSync(path.join(__dirname,'../hud.css'),'utf8').split('\n').filter(s=>s.startsWith('@font-face{font-family:Barlow;font-weight:600')).join('\n')
 const launch=fs.readFileSync(path.join(__dirname,'flight-launch.css'),'utf8')
 write('index.html',index.replace('<meta charset="utf-8">','<meta charset="utf-8"><style>'+faces+launch+'</style>').replace('<title>', (tower?.head||'')+'<link rel="preconnect" crossorigin href="'+host+'"><link rel="preload" href="DM-Sans-Light.ttf" as="font" type="font/ttf" crossorigin><link rel="preload" as="script" href="/'+renderer+'"><title>'))
}
