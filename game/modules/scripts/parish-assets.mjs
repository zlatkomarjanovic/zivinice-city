import {readFileSync} from 'node:fs'
import {loadImage,createCanvas} from '@napi-rs/canvas'
import {loadParishAssets} from './congregation.js'
export const parishData=()=>({
 people:JSON.parse(readFileSync('../Assets/Church/congregation.json')),
 ...JSON.parse(readFileSync('../Assets/Church/glass.json'))
})
export const readParish=T=>loadParishAssets(T,parishData(),async bytes=>{
 const img=await loadImage(Buffer.from(bytes,'base64'))
 const canvas=createCanvas(img.width,img.height)
 canvas.getContext('2d').drawImage(img,0,0)
 return canvas
})
