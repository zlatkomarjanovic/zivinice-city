// Restore the original 16-byte records and all vertex offsets exactly.
function unpackTerrain(buffer){
 const n=buffer.byteLength/16
 if(!Number.isInteger(n))throw Error('Invalid terrain stride')
 const planes=new Uint8Array(buffer),coords=new Int32Array(4*n)
 for(let c=0;c<4;c++){
  let value=0
  for(let i=0,j=c*4*n;i<n;i++,j++){
   const word=planes[j]|planes[j+n]<<8|planes[j+2*n]<<16|planes[j+3*n]<<24
   value=(value+((word>>>1)^-(word&1)))|0
   coords[i*4+c]=value
  }
 }
 return coords.buffer
}
