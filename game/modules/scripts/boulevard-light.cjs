// Copy the existing irradiance basis, without re-tracing or changing the full profile.
// x [0,256), z [-640,-192). 4x7 tiles include a halo for bilinear sampling.
const FINE=768*384*6*4
function districtLight(src){
 const header=src.subarray(FINE),out=[src.subarray(0,FINE)]
 if(!header.length)return out[0]
 const g=i=>header.readInt32LE(i*4)
 if([0x31545a52,64,16,8,3,8,-4096,-3072,128,96].some((v,i)=>v!==g(i)))throw Error('Unexpected daylight grid')
 const ranks=[],mask=header.subarray(256,256+128*96)
 let n=0
 for(let i=0;i<mask.length;i++){
  const x=i%128,z=i>>7
  if(x>=64&&x<68&&z>=38&&z<45){
   if(!mask[i])throw Error('Missing central tile '+i)
   ranks.push(n)
  }
  if(mask[i])n++
 }
 if(n!==g(10)||src.length!==FINE+256+mask.length+n*12288)throw Error('Invalid irradiance payload')
 out.push(Buffer.from('BVL1'),header.subarray(64,192))
 let start=256+mask.length
 for(const stride of [3072,3072,6144]){
  for(const rank of ranks)out.push(header.subarray(start+stride*rank,start+stride*(rank+1)))
  start+=stride*n
 }
 return Buffer.concat(out)
}
module.exports={districtLight,FINE}
