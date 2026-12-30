// Local review only. Neither credentials nor feedback are part of the game bundle.
// Storage is a short append-only journal. Updates preserve the original observation.
import {readFile,writeFile,mkdir,appendFile} from 'node:fs/promises'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {createHash,randomUUID} from 'node:crypto'

export const directory=fileURLToPath(new URL('../Reference/MapReview/',import.meta.url))
function fail(code){throw Object.assign(new Error('Review request rejected'),{status:code})}
export function observation(input){
 const {text,eye,point,mode,street,subject,night,wet}=input||{}
 if(typeof text!=='string'||!text.trim()||text.length>1600)fail(400)
 for(const [p,n] of [[point,3],[eye,6]]){
  if(!Array.isArray(p)||p.length!==n||!p.every(Number.isFinite)||
   Math.abs(p[0])>4050||Math.abs(p[2])>3050||p[1]<-250||p[1]>3500)fail(400)
 }
 if(eye.slice(3).some(q=>Math.abs(q)>Math.PI*2)||!['FPV','Auto','Pješice'].includes(mode))fail(400)
 if(![street,subject].every(s=>typeof s==='string'&&s.length<=120)||!Number.isFinite(wet)||wet<0||wet>1)fail(400)
 return {text:text.trim(),eye,point,mode,street,subject,night:!!night,wet,optics:input.optics!==false}
}
export async function readReview(dir=directory){
 const notes=new Map()
 let data=''
 try{data=await readFile(join(dir,'comments.jsonl'),'utf8')}catch(e){if(e.code!=='ENOENT')throw e}
 for(const line of data.split('\n')){
  if(!line)continue
  const entry=JSON.parse(line)
  if(entry.action==='add')notes.set(entry.id,entry)
  else if(notes.has(entry.id)){
   const item=notes.get(entry.id)
   if(entry.action==='edit')item.text=entry.text
   else if(['done','tackled','reopen'].includes(entry.action)){
    item.done=entry.action==='done'
    item.tackled=entry.action==='tackled'
    if(entry.progress)item.progress=entry.progress
   }
   item.updated=entry.at
  }
 }
 return [...notes.values()].reverse()
}
export function reviewApi(port,dir=directory){
 const host='127.0.0.1:'+port
 let queue=Promise.resolve()
 async function apply(key,input){
  const hash=createHash('sha256').update(key).digest('hex')
  const owner=join(dir,'owner.sha256')
  if(input.action==='activate'){
   await mkdir(dir,{recursive:true})
   try{await writeFile(owner,hash,{flag:'wx'})}catch(e){if(e.code!=='EEXIST')throw e}
  }
  let actual
  try{actual=await readFile(owner,'utf8')}catch(e){if(e.code==='ENOENT')fail(403);throw e}
  if(hash!==actual)fail(403)
  const list=await readReview(dir)
  const {id,action}=input,at=new Date().toISOString()
  if(action==='list'||action==='activate')return list
  let record
  if(action==='add'){
   if(list.length>=4000)fail(409)
   record={id:randomUUID(),number:list.length+1,at,action,done:false,...observation(input)}
  }else{
   const item=list.find(o=>o.id===id)
   if(!item||!['edit','done','tackled','reopen'].includes(action))fail(400)
   if((item.updated||item.at)!==input.revision)fail(409)
   record={id,action,at:new Date(Math.max(Date.now(),Date.parse(item.updated||item.at)+1)).toISOString()}
   if(action==='edit')record.text=observation({...item,text:input.text}).text
  }
  await appendFile(join(dir,'comments.jsonl'),JSON.stringify(record)+'\n')
  return readReview(dir)
 }
 return async(req,res)=>{
  function reply(code,data){
   res.writeHead(code,{'content-type':'application/json; charset=utf-8','cache-control':'no-store','X-Content-Type-Options':'nosniff'})
   res.end(JSON.stringify(data))
  }
  try{
   if(req.method!=='POST'||req.headers.host!==host||req.headers.origin!=='http://'+host||
      req.headers['content-type']!=='application/json'||req.socket.remoteAddress!=='127.0.0.1')fail(403)
   const key=req.headers['x-review-key']
   if(typeof key!=='string'||!/^[a-f0-9]{64}$/.test(key))fail(403)
   const bytes=[];let size=0
   for await(const b of req){size+=b.length;if(size>12288)fail(413);bytes.push(b)}
   let input
   try{input=JSON.parse(Buffer.concat(bytes).toString('utf8'))}catch{fail(400)}
   if(!input||typeof input.action!=='string')fail(400)
   const next=queue.then(()=>apply(key,input))
   queue=next.catch(()=>{})
   reply(200,await next)
  }catch(e){reply(e.status||500,{error:'Zahtjev nije obrađen'})}
 }
}
