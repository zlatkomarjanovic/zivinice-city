// Each compressed mesh is a view into a shared pack. Transfer only its own
// bytes and keep the pack intact for neighbouring meshes and local fallback.
function tourMeshDecoder(url,local){
 const workers=[],pending=new Map()
 const count=Math.max(1,Math.min(2,Math.floor((navigator.hardwareConcurrency||4)/4)))
 let id=0,closed=false
 function close(){
  closed=true
  for(const worker of workers)worker.terminate()
  workers.length=0
  for(const {resolve} of pending.values())resolve(null)
  pending.clear()
 }
 function start(){
  const worker=new Worker(url)
  workers.push(worker)
  worker.onmessage=({data:{key,mesh}})=>{
   pending.get(key)?.resolve(mesh)
   pending.delete(key)
  }
  worker.onerror=worker.onmessageerror=close
 }
 async function decode(bytes){
  if(!closed)try{
   if(workers.length<count)start()
   const key=id++,copy=bytes.slice()
   const result=new Promise(resolve=>pending.set(key,{resolve}))
   workers[key%workers.length].postMessage({key,copy},[copy.buffer])
   const mesh=await result
   if(mesh)return mesh
  }catch{close()}
  return local(bytes)
 }
 return {decode,close}
}
