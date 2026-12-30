// CC0, https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky
// Input: untonemapped 1K Radiance file. Average in scene light before
// quantizing. The shader sun already supplies direct light and its shadow.
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {gzipSync} from 'node:zlib'
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js'
import {FloatType} from 'three'
const bytes=readFileSync('../Assets/kloofendal_1k.hdr')
const {data,width,height}=new HDRLoader().setDataType(FloatType).parse(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length))
if(width!==1024||height!==512)throw Error('Expected a 1024 by 512 Radiance panorama')
const w=width/2,h=height/2,values=new Float32Array(w*h*3)
let best=0,col=0
const upper=[]
for(let y=0;y<h;y++)for(let x=0;x<w;x++){
 const i=(y*w+x)*3,j=(y*width+x)*8
 for(let k=0;k<3;k++)values[i+k]=(data[j+k]+data[j+k+4]+data[j+k+width*4]+data[j+k+4+width*4])*.25
 const Y=.2126*values[i]+.7152*values[i+1]+.0722*values[i+2]
 if(y<h/2)upper.push(Y)
 if(Y>best){best=Y;col=x}
}
const factor=.47/upper.sort((a,b)=>a-b)[upper.length>>1]
const encoded=Buffer.alloc(values.length)
for(let j=0;j<values.length;j+=3){
 const q=factor*Math.max(values[j],values[j+1],values[j+2])
 const scale=q<=2?factor:factor*(2+8*(1-Math.exp(-(q-2)/8)))/q
 for(let k=0;k<3;k++)encoded[j+k]=Math.round(255*Math.log2(1+values[j+k]*scale*3.1)/5)
}
const file={width:w,height:h,source:'https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky',license:'CC0',sha256:createHash('sha256').update(bytes).digest('hex'),azimuth:((col+.5)/w-.5)*2*Math.PI,logRGB:gzipSync(encoded,{level:9}).toString('base64')}
writeFileSync('radiance-sky.json',JSON.stringify(file)+'\n')
console.log(file.sha256,file.azimuth,factor,best,file.logRGB.length)
