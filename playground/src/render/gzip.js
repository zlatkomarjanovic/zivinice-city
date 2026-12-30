import {gunzipSync} from 'three/addons/libs/fflate.module.js'

// The mesh workers copy this function as text, so keep all dependencies explicit.
export async function nativeInflate(bytes,fallback){
 const u8=bytes instanceof Uint8Array?bytes:new Uint8Array(bytes)
 if(u8[0]!==0x1f||u8[1]!==0x8b)return bytes // Content-Encoding was already decoded.
 let stream
 try{
  stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
 }catch{
  if(!fallback)throw 'gzip-unavailable'
  const raw=fallback(u8)
  return raw.byteLength===raw.buffer.byteLength?raw.buffer:raw.slice().buffer
 }
 // Preserve native validation errors for corrupt downloads.
 return new Response(stream).arrayBuffer()
}
export const inflate=bytes=>nativeInflate(bytes,gunzipSync)
