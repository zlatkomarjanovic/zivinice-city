import {createServer} from 'node:http'
import {once} from 'node:events'
import {mkdtemp,readFile,unlink,rmdir} from 'node:fs/promises'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
import {reviewApi,readReview} from './review-store.mjs'
const folder=await mkdtemp(join(tmpdir(),'zivinice-review-'))
const server=createServer()
server.listen(0,'127.0.0.1')
await once(server,'listening')
const port=server.address().port,origin='http://127.0.0.1:'+port
const reviewer='a'.repeat(64)
server.on('request',reviewApi(port,folder))
const point=[-45.03,12,221.26],eye=[-29.167,15.59,216.19,-1.946,-.087,0]
const note={action:'add',text:'Provjeri visinu natpisa ŽIVINICE',point,eye,night:false,wet:.42,mode:'FPV',subject:'natpis',street:'Željeznička'}
async function send(body,status=200,key=reviewer,site=origin){
 const res=await fetch(origin+'/review',{method:'POST',headers:{'Content-Type':'application/json','X-Review-Key':key,'Origin':site},body:JSON.stringify(body)})
 assert.equal(res.status,status)
 return res.json()
}
try{
 await send(note,403)
 await send({action:'activate'},403,reviewer,'https://example.org')
 assert.deepEqual(await send({action:'activate'}),[])
 await send({action:'activate'},403,'b'.repeat(64))
 await send({...note,point:[0,0,9000]},400)
 await send({...note,text:'  '},400)
 await send({...note,text:'x'.repeat(1601)},400)
 const [first]=await send(note)
 assert.equal(first.text,note.text);assert.deepEqual(first.eye,eye);assert.deepEqual(first.point,point)
 await send({action:'list'},403,'c'.repeat(64))
 const edit={action:'edit',id:first.id,revision:first.at,text:'novi tekst'}
 const [updated]=await send(edit)
 assert.equal(updated.text,edit.text)
 await send({...edit,revision:'stale'},409)
 const [partial]=await send({action:'tackled',id:first.id,revision:updated.updated})
 assert(partial.tackled&&!partial.done)
 assert.equal(partial.text,edit.text);assert.deepEqual(partial.eye,eye)
 await send({action:'done',id:first.id,revision:updated.updated},409)
 const [done]=await send({action:'done',id:first.id,revision:partial.updated})
 assert(!done.tackled)
 assert(done.done)
 const [reopened]=await send({action:'reopen',id:first.id,revision:done.updated})
 assert(!reopened.done&&!reopened.tackled)
 await Promise.all([send({...note,text:'A'}),send({...note,text:'B'})])
 const saved=await readReview(folder)
 assert.equal(saved.length,3)
 assert.equal(new Set(saved.map(s=>s.number)).size,3)
 assert.equal((await readFile(join(folder,'comments.jsonl'),'utf8')).trim().split('\n').length,7)
 console.log('PASS device ownership, origin check, geometry, validation, reopen, edits, conflict handling and durable comments')
}finally{
 server.close()
 for(const file of ['comments.jsonl','owner.sha256'])await unlink(join(folder,file)).catch(()=>{})
 await rmdir(folder)
}
