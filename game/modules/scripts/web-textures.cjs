// Build smaller delivery textures without touching the originals.
const {createHash}=require('node:crypto')
const fs=require('node:fs')
const sharp=require('sharp')
// Longest side by what the texture does. The ground lies closest to the eye of a
// walker, bark and metal hardly show their relief.
const limitOf=key=>key.endsWith('_arm')?384:!key.endsWith('_nor')?768:
 /^(bark_|metal_|fabric_awning)/.test(key)?384:/^(roof_|plaster_)/.test(key)?512:768
module.exports=async function webTextures(...collections){
 const dir='.venv/web-mips'
 fs.mkdirSync(dir,{recursive:true})
 const queue=collections.flatMap(set=>Object.keys(set).map(key=>[set,key]))
 await Promise.all(Array.from({length:3},async()=>{
  while(queue.length){
   const [set,key]=queue.pop(),bytes=Buffer.from(set[key],'base64')
   const limit=limitOf(key),data=/_(nor|arm)$/.test(key)
   const hash=createHash('sha256').update(bytes).update('web-v3:'+limit+data).digest('hex')
   const path=dir+'/'+hash+'.jpg'
   if(!fs.existsSync(path)){
    const {width,height}=await sharp(bytes).metadata()
    let result=bytes
    if(Math.max(width,height)>limit){
     // Red and green of a normal, and the three masks of an ARM map, are separate
     // figures. Half colour resolution would mix them, so these keep the full one.
     const jpeg=await sharp(bytes).resize(limit,limit,{fit:'inside'}).jpeg({quality:key.endsWith('_arm')?80:87,chromaSubsampling:data?'4:4:4':'4:2:0',mozjpeg:true}).toBuffer()
     if(jpeg.length<bytes.length)result=jpeg
    }
    fs.writeFileSync(path,result)
   }
   set[key]=fs.readFileSync(path).toString('base64')
  }
 }))
}
