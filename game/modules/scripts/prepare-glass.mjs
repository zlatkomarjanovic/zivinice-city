// Preserve the source PNGs. Sample an elevation profile from alpha coverage,
// trace the visible ornaments, and compress the glass and devotional textures for WebGL.
import {loadImage,createCanvas} from '@napi-rs/canvas'
import {writeFileSync} from 'node:fs'
const dir='../Assets/Church/'
async function asset(name){
 const image=await loadImage(dir+name+'.png'),c=createCanvas(image.width,image.height)
 c.getContext('2d').drawImage(image,0,0)
 return c
}
const [pine,windowA,windowB,icons,garden,bark,lawn]=await Promise.all(['Bor','Jordan','Sveti','Slike','Vrt','Kora','Trava'].map(asset))
const {width:w,height:h}=pine,rgba=pine.getContext('2d').getImageData(0,0,w,h).data
const profile=[]
for(let j=0;j<18;j++){
 const y=Math.round(h*(.904-j*.047)),a=[]
 for(let r=y-28;r<=y+28;r++)for(let x=0;x<w;x++){
  const k=4*(r*w+x)
  if(rgba[k+3]>209&&rgba[k+1]>rgba[k+2]+8)a.push(Math.abs(x-w/2)/h)
 }
 a.sort((u,v)=>u-v)
 const edge=a[Math.floor(a.length*.99)]
 if(!edge)throw Error('Missing tree section')
 profile.push(+edge.toFixed(4))
}
// Mark centres in the generated 1024 by 1536 elevation, from crown down.
const ornaments=[[465,288],[603,349],[572,489],[372,513],[326,612],[692,611],[568,750],[389,725],
 [248,825],[673,903],[806,885],[240,946],[449,972],[316,1106],[741,1069],[848,1135],[150,1130],[706,1306],[550,1215],[284,1271]]
const map=c=>c.toBuffer('image/webp',93).toString('base64')
console.log(profile,windowA.width,windowA.height,windowB.width,windowB.height)
writeFileSync(dir+'glass.json',JSON.stringify({tree:{profile,ornaments},jordan:map(windowA),saints:map(windowB),icons:map(icons),garden:map(garden),bark:map(bark),lawn:map(lawn)}))
