// Passwordless, origin-local identity. The private key never leaves IndexedDB.
const enc=new TextEncoder()
const algorithm={name:'ECDSA',namedCurve:'P-256'}
const signature={name:'ECDSA',hash:'SHA-256'}
const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))
const to64=b=>btoa(String.fromCharCode(...new Uint8Array(b)))
const challenge=(nonce,room,name)=>enc.encode(JSON.stringify(['zv-profile-v1',nonce,room,name]))
export const generate=()=>crypto.subtle.generateKey(algorithm,false,['sign','verify'])
export async function prove(pair,nonce,room,name){
 return {name,key:to64(await crypto.subtle.exportKey('raw',pair.publicKey)),
  sig:to64(await crypto.subtle.sign(signature,pair.privateKey,challenge(nonce,room,name)))}
}
export async function verify(msg,nonce,room){
 try{
  if(!nonce||typeof msg!=='string'||msg.length>480)return null
  const {name,key,sig}=JSON.parse(msg)
  if(typeof name!=='string'||!name.trim()||!/^[\p{L}\p{N} ._-]{1,20}$/u.test(name)||typeof sig!=='string'||typeof key!=='string')return null
  const raw=bytes(key)
  if(raw.length!==65||raw[0]!==4)return null
  const pub=await crypto.subtle.importKey('raw',raw,algorithm,false,['verify'])
  if(!await crypto.subtle.verify(signature,pub,bytes(sig),challenge(nonce,room,name)))return null
  const hash=await crypto.subtle.digest('SHA-256',raw)
  return {name:name.trim(),player:Array.from(new Uint8Array(hash,0,6),v=>v.toString(16).padStart(2,'0')).join('')}
 }catch{return null}
}
export async function deviceProfile(name){
 const store='players'
 const db=await new Promise((resolve,reject)=>{
  const open=indexedDB.open('zivinice-players',1)
  open.onupgradeneeded=()=>open.result.createObjectStore(store)
  open.onsuccess=()=>resolve(open.result)
  open.onerror=()=>reject(open.error)
 })
 try{
  const pair=await generate()
  return await new Promise((resolve,reject)=>{
   const tx=db.transaction(store,'readwrite'),profiles=tx.objectStore(store)
   const get=profiles.get(name)
   get.onsuccess=()=>{if(!get.result)profiles.add(pair,name)}
   tx.oncomplete=()=>resolve(get.result||pair)
   tx.onabort=()=>reject(tx.error)
  })
 }finally{db.close()}
}
