// Verify the bytes and the order the public browser will actually load.
const fs=require('node:fs'),assert=require('node:assert/strict'),{createHash}=require('node:crypto')
const from=process.env.ZV_STAGE||'../Deliverables/Files',site=process.env.ZV_OUT||'web-tour/public'
const pins=JSON.parse(fs.readFileSync(process.env.ZV_STAGE?from+'/public-world.json':'public-world.json','utf8')),base='https://zivinice-3d.vercel.app'
if(process.env.ZV_STAGE&&process.env.ZV_FILES)pins.host=process.env.ZV_FILES
const local=process.argv.includes('--local'),live=process.argv.includes('--live')
const hash=b=>createHash('sha256').update(b).digest('hex')
async function read(path){
 if(local)return fs.readFileSync(from+path)
 const r=await fetch(pins.host+path,{signal:AbortSignal.timeout(60000)})
 assert.equal(r.status,200,path)
 assert.equal(r.headers.get('access-control-allow-origin'),'*',path)
 if(path.endsWith('.js'))assert.match(r.headers.get('content-type'),/javascript/)
 console.log(path,r.headers.get('cache-control'))
 return Buffer.from(await r.arrayBuffer())
}
async function main(){
 let html=fs.readFileSync(site+'/world.html','utf8')
 if(live){
  const res=await fetch(base+'/igra',{cache:'no-store'})
  assert.equal(res.status,200)
  html=await res.text()
 }
 const files=Object.keys(pins.cdn)
 // Program, world, two catalogues and four pictures.
 assert.equal(files.length,8)
 let bytes=0,city,program=''
 const art=[]
 for(const name of files){
  if(name.startsWith('game-')&&!html.includes(pins.host+'/w/'+name)){
   const match=html.match(/integrity="sha256-([^"]+)" src="\/(game-[a-f0-9]+\.js)"/)
   assert(match,'missing local game script')
   const bytesLocal=fs.readFileSync(site+'/'+match[2])
   if(live){
    const response=await fetch(base+'/'+match[2])
    assert.equal(response.status,200)
    assert(bytesLocal.equals(Buffer.from(await response.arrayBuffer())))
   }
   assert.equal(hash(bytesLocal),Buffer.from(match[1],'base64').toString('hex'))
   assert.equal('game-'+hash(bytesLocal).slice(0,16)+'.js',match[2])
   program=bytesLocal.toString()
   bytes+=bytesLocal.length
   continue
  }
  const url='/w/'+name
  if(name.endsWith('.webp'))art.push(name);else assert(html.includes(pins.host+url),name)
  const b=await read(url)
  assert.equal(hash(b),pins.cdn[name],name)
  if(name.endsWith('.js'))assert(html.includes('integrity="sha256-'+Buffer.from(hash(b),'hex').toString('base64')+'" src="'+pins.host+url+'"'))
  if(name.startsWith('world-'))city=JSON.parse(b.toString().slice('window.WORLD='.length,-2)).city
  if(name.endsWith('.dat'))require('node:zlib').gunzipSync(b)
  if(name.startsWith('game-'))program=b.toString()
  bytes+=b.length
 }
 for(const name of art)assert(program.includes(pins.host+'/w/'+name),name)
 assert(html.indexOf('/w/world-')<html.indexOf('/game-'))
 assert.equal(city.base,pins.host+'/t/'+city.v+'/')
 // Everything the first picture of the town waits for has to be there.
 for(const name of ['city.json','start.json','mat/materials.json','mat/table.bin','mat/tail.bin','mat/mid.bin','rooms/rooms.bin']){
  const own=city.files?.[name],path=own?own.slice(own.indexOf('/a/')):'/t/'+city.v+'/'+name
  const b=await read(path)
  if(name.endsWith('.json'))JSON.parse(b)
  const expected=local?hash(fs.readFileSync(from+path)):require('./startup-hashes.json')[name]
  assert.equal(hash(b),expected,name)
 }
 console.log({live,version:city.v,pageBytes:Buffer.byteLength(html),cdnBytes:bytes})
}
main().catch(e=>{console.error(e.message.slice(0,300));process.exitCode=1})
