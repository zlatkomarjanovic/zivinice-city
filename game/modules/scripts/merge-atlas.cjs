// Compile sign rectangles into the normal city texture stream. The browser
// sees one complete BC7 page per mip, with no patch queue or extra uploads.
const fs=require('node:fs'),z=require('node:zlib'),assert=require('node:assert/strict')
const hash=b=>require('node:crypto').createHash('sha256').update(b).digest('hex')
module.exports=async function mergeAtlas(city,host,beside){
 const folder='art/atlas'
 if(!fs.existsSync(folder+'/index.json'))return null
 const {library,files,sources}=JSON.parse(fs.readFileSync(folder+'/index.json'))
 const {zones}=await import('./engine/atlas-zone-data.js')
 assert.equal(library,zones.library)
 assert.equal(city.v,zones.city)
 for(const [file,expected] of Object.entries(sources))
  assert.equal(hash(fs.readFileSync('art/signs/'+file)),expected,'Rebuild signs for '+file)
 const cache='../atlas-cache'
 fs.mkdirSync(cache,{recursive:true})
 async function base(path){
  const name=path.split('/').pop(),pin=name.match(/-([0-9a-f]{16})\./)?.[1]
  assert(pin)
  const file=cache+'/'+name
  if(fs.existsSync(file)){
   const b=fs.readFileSync(file)
   if(hash(b).startsWith(pin))return b
  }
  for(let i=0;;i++)try{
   const res=await fetch(host+path,{signal:AbortSignal.timeout(60000)})
   assert(res.ok,'Missing '+name)
   const buf=Buffer.from(await res.arrayBuffer())
   assert(hash(buf).startsWith(pin),'Invalid base atlas '+name)
   fs.writeFileSync(file,buf)
   return buf
  }catch(error){if(i===2)throw error}
 }
 const total=zones.packs.length,output={},remaining=new Set(Object.keys(files))
 const side=m=>Math.max(1,512>>m)
 function apply(key,page,mip,offset){
  const entry=files[key]
  if(!entry)return
  assert(remaining.delete(key))
  const raw=fs.readFileSync(folder+'/'+entry.file)
  assert.equal(entry.file,'signs-'+hash(raw).slice(0,16)+'.dat')
  const src=z.gunzipSync(raw)
  let at=0
  for(const [p,m,x,y,w,h] of entry.rects){
   assert(p>=0&&p<total&&m>=0&&m<10&&x>=0&&y>=0&&w>0&&h>0&&x+w<=side(m)&&y+h<=side(m))
   assert(key==='tail'?m>=3:m<3&&Math.min(1,m)===mip&&key===p+'-'+mip)
   for(let r=0;r<h;r++){
    const to=offset(p,m)+16*((y+r)*side(m)+x)
    assert.equal(src.copy(page,to,at,at+16*w),16*w)
    at+=16*w
   }
  }
  assert.equal(at,src.length)
 }
 function save(bytes){
  const name='paint-'+hash(bytes).slice(0,16)+'.dat'
  beside.push([name,bytes])
  return '/'+name
 }
 const tail=await base(city.files['mat/atlas.tail.bin'].slice(host.length))
 let end=0
 const levels=[]
 for(let m=3;m<10;m++){levels[m]=end;end+=total*16*side(m)**2}
 assert.equal(tail.length,end)
 apply('tail',tail,null,(p,m)=>levels[m]+p*16*side(m)**2)
 const tailURL=save(tail)
 let before=0,after=0
 const queue=zones.packs.flatMap((pair,p)=>pair.map(([name,size],i)=>({name,size,p,i})))
 await Promise.all(Array.from({length:4},async()=>{
  while(queue.length){
   const {name,size,p,i}=queue.shift()
   const raw=await base('/w/'+name)
   assert.equal(raw.length,size)
   const page=z.gunzipSync(raw)
   assert.equal(page.length,i?4194304:1310720)
   apply(p+'-'+(1-i),page,1-i,(_,m)=>m===1?262144:0)
   const merged=z.gzipSync(page,{level:9})
   assert(z.gunzipSync(merged).equals(page))
   output[name]=[save(merged),merged.length]
   before+=size;after+=merged.length
  }
 }))
 assert.equal(remaining.size,0)
 console.log('BC7 atlas',{before,after,packs:Object.keys(output).length,tail:tail.length})
 return {tailURL,packs:Object.fromEntries(Object.entries(output).sort())}
}
