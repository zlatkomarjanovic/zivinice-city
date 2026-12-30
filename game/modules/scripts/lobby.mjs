export function valid(msg){
 if(typeof msg!=='string'||msg.length>400)return null
 try{
  const {name,x,z,yaw,drive}=JSON.parse(msg)
  if(typeof name!=='string'||![x,z,yaw].every(Number.isFinite)||Math.abs(x)>4000||Math.abs(z)>3000)return null
  const safe=name.normalize('NFC').replace(/[^\p{L}\p{N} _.-]/gu,'').trim().slice(0,20)
  return safe?{name:safe,x,z,yaw:yaw%(2*Math.PI),drive:!!drive}:null
 }catch{return null}
}
export function roomName(path){return path.match(/^\/meet\/([a-z0-9]{8,32})$/)?.[1]}

// UE's libwebsockets emits its own portless Origin before the explicit one.
// Do not accept partial matches, other ports, or foreign origins.
export function localOrigin(origin,host,port=8765){
 const local='127.0.0.1:'+port
 return host===local&&(origin==='http://'+local||origin==='http://127.0.0.1, http://'+local)
}
