// Exercise the exact generated worker in both scheduling modes.
const fs=require('fs'),z=require('zlib'),assert=require('node:assert/strict')
async function terrain(){
 const html=fs.readFileSync('public/city.html','utf8')
 const {files}=JSON.parse(html.split('window.WORLD=')[1].split('</script>')[0])
 const core=JSON.parse(z.gunzipSync(fs.readFileSync('public/'+files.core.url)))
 const [D,roadCuts]=['data','roadedges'].map(k=>JSON.parse(z.gunzipSync(Buffer.from(core[k],'base64'))))
 const packed=Uint8Array.from(z.gunzipSync(fs.readFileSync('public/'+files.geo.url))).buffer
 const code=fs.readFileSync('public/'+html.match(/ground-[a-z0-9]+\.js/)[0],'utf8')
 const run=Function('postMessage','let onmessage;'+code+'\nreturn onmessage')
 async function produce(jobs){
  const blocks=[],queue=[{parts:D.parts,packed,job:0}]
  for(const {parts,packed,offset,job} of queue){
   await run((data,transfer)=>{
    assert(data)
    assert.equal(transfer.length,new Set(transfer).size)
    if(data.job)queue.push(data)
    else blocks[job]=data
   })({data:{packed,offset,raw:job>0,jobs:job?1:jobs,D:{grid:D.grid,materials:D.materials,parts},roadCuts}})
  }
  assert.equal(blocks.length,jobs)
  const all=[].concat(...blocks)
  assert.equal(all.length,D.parts.length)
  return all
 }
 const original=await produce(1),parallel=await produce(3)
 for(let i=0;i<original.length;i++)assert.deepEqual(parallel[i],original[i],'Terrain mismatch at '+i)
 console.log('PASS: all '+original.length+' terrain parts, spans, attributes, indices and bounds')
}
terrain().catch(e=>{console.error(e.message);process.exitCode=1})
