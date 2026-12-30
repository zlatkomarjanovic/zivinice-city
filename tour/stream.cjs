// Release each pack to its first consumer, keeping the full scene-ready
// barrier. Never let a slower model pack block the terrain worker.
module.exports=function stream(app){
 function change(from,to){
  if(!app.includes(from))throw Error('Tour stream hook missing: '+from)
  app=app.replace(from,()=>to)
 }
 function span(a,b,code){
  const lo=app.indexOf(a),hi=app.indexOf(b,lo+1)
  if(lo<0||hi<0)throw Error('Tour stream boundary: '+a)
  app=app.slice(0,lo)+code+'\n'+app.slice(hi)
 }
 change('if(bundle.files){','let packs,kitPacks,completePacks; if(bundle.files){')
 span('const pending=files.slice().sort','const parishAssets=',`
 // Let HTTP/2 multiplex the whole queue. The first four requests have
 // already started in the HTML scanner. Observe errors immediately,
 // propagate to the existing retry UI when a consumer awaits its pack.
 packs=Object.create(null)
 kitPacks=[]
 for(const entry of files){
  const key=entry[0]==='fine'?'light':entry[0]
  const job=read(entry)
  job.catch(()=>{})
  if(key.startsWith('models'))kitPacks.push(job)
  else packs[key]=job
 }
 delete bundle.files
 Object.assign(bundle,await packs.core)
 await stage('Loading models and materials…')
} else throw Error('This tour requires the public manifest')
`)
 change("fetch('/'+file.url,{cache:", "fetch('/'+file.url,{priority:['core','geo','pbr','fine','light'].includes(key)?'high':'auto',cache:")
 change('const parishAssets=decompress(bundle.parish)', 'const parishAssets=packs.parish.then(decompress)')
 span('let avatarBytes=','const loader=new T.TextureLoader()',`
let avatarBytes=packs.player.then(decompress)
let pedestrianData=packs.rigs.then(decompress).then(bytes=>JSON.parse(new TextDecoder().decode(bytes)))
`)
 change('const terrainReady=decompress(bundle.geo)','const terrainReady=packs.geo.then(data=>{bundle.geo=data;return decompress(data)})')
 change('const raw=await decompress(bundle[k]);bundle[k]=null;return k===', "const raw=await decompress(k==='light'?await packs.light:bundle[k]);bundle[k]=null;return k===")
 change('const pbr=createPBR(T,bundle.pbr,decode,reduced)','const pbr=createPBR(T,await packs.pbr,decode,reduced)')
 change('loadKit(T,bundle.kit,pbr,decompress,scene.userData)','loadKit(T,kitPacks,pbr,decompress,scene.userData)')
 change('bundle.kit=null','bundle.images=Object.assign(await packs.textures,await packs.normals)')
 change('const kit=await kitReady','const kit=await kitReady;packs=kitPacks=null;bundle.geo=null;completePacks()')
 change('let loaded=0,complete=0','let loaded=0,complete=0;completePacks=()=>{complete=1}')
 return app
}
module.exports.kit=function kit(code){
 const from=code.indexOf('await Promise.all(Array.from({length:8}')
 const end=code.indexOf('entries.sort(',from)
 if(from<0||end<0)throw Error('Kit loader changed')
 const worker=`const jobs=[]
 let active=0
 const pump=()=>{
  while(active<8&&jobs.length){
   const {pair,done,fail}=jobs.shift()
   active++
   decodeModel(pair).then(done,fail).finally(()=>{active--;pump()})
  }
 }
 await Promise.all(payload.map(async pack=>{
  const items=Object.entries(await pack)
  await Promise.all(items.map(pair=>new Promise((done,fail)=>{
   jobs.push({pair,done,fail})
   pump()
  })))
 }))
 `
 return (code.slice(0,from)+worker+code.slice(end)).replace('const items=Object.entries(payload||{})','')
}
