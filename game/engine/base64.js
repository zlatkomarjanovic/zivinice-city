// Avoid a per-byte callback and a temporary array on engines without fromBase64.
export function decode64(s){
 if(Uint8Array.fromBase64)return Uint8Array.fromBase64(s)
 const binary=atob(s),bytes=new Uint8Array(binary.length)
 for(let i=0;i<bytes.length;i++)bytes[i]=binary.charCodeAt(i)
 return bytes
}
