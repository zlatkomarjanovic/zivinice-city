// Texture compiler. Keep the exact game UV layout, lettering masks and
// transparent padding when mapping the ImageGen shop fronts onto the city.
import sharp from 'sharp'
import {readFileSync,mkdirSync} from 'node:fs'
import {resolve,join} from 'node:path'
const root=resolve(process.argv[2]),dir='game/art/signs'
const scene=JSON.parse(readFileSync(join(root,'scene.json'),'utf8'))
if(scene.source.hash!=='a871a0a963ce8615')throw Error('Check atlas slots against this scene first')
mkdirSync(dir,{recursive:true})
const range=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i)
const ids=[14,...range(20,26),43,60,95,96,97,98,102,103,105,121,122,138,139,144,145,151,155,156,
 166,167,168,169,...range(171,179),183,187,188,...range(191,197),199,200,201,202,203,...range(206,226),
 ...range(231,238),241,...range(243,245),...range(254,285),...range(295,305),...range(307,320),327]
const sheets=['shops','shops-modern','fascia'].map(n=>readFileSync('game/art/source/'+n+'.png'))
const rows=[[0,210,420,629,837,1046,1254],[0,226,444,657,862,1068,1254],[0,627,1254]]
const fronts=new Map([
 [272,[0,1]],[300,[0,4]],[302,[0,5]],[284,[0,6]],[212,[0,8]],[213,[0,9]],[268,[0,10]],
 [271,[1,0]],[273,[1,1]],[276,[1,3]],[210,[1,4]],[214,[1,5]],[261,[1,6]],[262,[1,7]],
 [280,[1,8]],[281,[1,9]],[166,[1,10]],[167,[1,10]],[245,[1,11]]
])
async function cell(sheet,id,w,h){
 const r=id>>1,top=rows[sheet][r]+3
 return sharp(sheets[sheet]).extract({top,left:(id%2)*627+3,width:621,height:rows[sheet][r+1]-top-3})
  .resize(w,h,{fit:'fill'}).removeAlpha().raw().toBuffer()
}
const clamp=x=>Math.min(255,Math.max(0,Math.round(x)))
for(const id of ids){
 const texture=scene.textures[id],{w,h}=texture
 if(!texture.srgb)throw Error('Expected RGB '+id)
 const src=await sharp(join(root,texture.file)).ensureAlpha().raw().toBuffer()
 const dest=Buffer.from(src)
 const combined=w>=1536||[139,151,156,187,192,223,231,233,236,243,244,254,258,264,265,266,267,274,283,312,313,314,319,320,327].includes(id)
 const wall=id<60||id===98
 const pitch=wall?3:combined||h>w/2?1:[121,122,166,167,168,169,175,178,179,202,211].includes(id)?2:id%3
 const scale=Math.min(1,512/w,512/h),tw=Math.round(w*scale),th=Math.round(h*scale)
 const grain=await cell(2,pitch,tw,th)
 let avg=0
 for(let i=0;i<grain.length;i+=3)avg+=grain[i]
 avg/=tw*th
 const front=fronts.get(id)
 const lettering=front?await cell(...front,w,h):null
 // Complex atlases keep each existing word, panel boundary and graphic.
 // Tangential light catches the top and left edges of raised lettering.
 const stride=Math.max(1,Math.round(Math.min(w,h)/200))
 const level=p=>(src[p]*.22+src[p+1]*.69+src[p+2]*.09)*src[p+3]/255
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const p=4*(y*w+x)
  if(!src[p+3])continue
  if(lettering){
   for(let c=0;c<3;c++)dest[p+c]=lettering[p/4*3+c]
   continue
  }
  const dx=Math.min(stride,x,w-1-x),dy=Math.min(stride,y,h-1-y)
  const bevel=(level(p-4*(dx+w*dy))-level(p+4*(dx+w*dy)))*(wall?.07:.24)
  const tone=grain[3*(Math.floor(y*th/h)*tw+Math.floor(x*tw/w))]-avg
  for(let c=0;c<3;c++){
   const base=src[p+c]
   dest[p+c]=clamp(base+tone*(wall?.22:combined?.55:1.1)*(.52+base/410)+bevel)
  }
 }
 await sharp(dest,{raw:{width:w,height:h,channels:4}}).png({compressionLevel:6}).toFile(join(dir,id+'.png'))
}
console.log(ids.length,'revised textures')
