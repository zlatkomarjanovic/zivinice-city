// Contact sheet of single trees in sunlight, without the town: a quick judge of
// crown shape, gaps and colour. node tree-look.mjs out.jpg [--kit=dir] [--lod=0]
// [--el=.05] [--sun=az,el] [--px=700] name ...
import sharp from 'sharp'
import {readdirSync} from 'node:fs'
import {readTree,bounds,chain,picture,raster,look,toSRGB} from './tree-raster.mjs'
const args=process.argv.slice(2),opt=(k,d)=>args.find(a=>a.startsWith('--'+k+'='))?.split('=')[1]??d
const [out,...names]=args.filter(a=>!a.startsWith('--')),PACK=process.env.TREE_PACK||'.venv/trees/pack/',kit=opt('kit','../Assets/Kit/').replace(/\/?$/,'/')
const px=+opt('px',620),el=+opt('el',.05),az=+opt('az',.6),lod=+opt('lod',0),[sa,se]=opt('sun','1.7,.75').split(',').map(Number)
const raw=async(f,solid)=>{const {data,info}=await sharp(f).raw().toBuffer({resolveWithObject:true});if(solid)for(let i=3;i<data.length;i+=4)data[i]=255;return chain({w:info.width,h:info.height,d:data})}
const leaves=await raw(PACK+'leaf_col_0.png'),normals=await picture(PACK+'leaf_nor.png',false),barks=[]
for(let i=0;i<9;i++)barks.push(await raw(PACK+`bark_${i}_col.png`,true))
const SS=2,gap=8,tiles=[],scale=+opt('scale',0)
for(const name of names){
 const t=readTree(kit+`tree_${name}.glb`,lod),b=bounds(t),view=look(az,el),sun=look(az+sa,se)
 const c=[0,b.H/2,0],hh=(b.H/2*Math.cos(el)+b.R*Math.sin(el))*1.03,h=scale?Math.round(2*hh*scale):px,ppm=h/(2*hh),w=Math.ceil(2*b.R*1.04*ppm)
 const g=raster(t,{...view,centre:c,hw:w/ppm/2,hh,w:w*SS,h:h*SS},{leaves,normals,barks})
 const D=Math.hypot(b.R,b.H/2)*1.02,N=1024,sh=raster(t,{...sun,centre:c,hw:D,hh:D,w:N,h:N},{leaves,barks},{depthOnly:true})
 const img=Buffer.alloc(w*h*3)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const s=[0,0,0]
  for(let j=0;j<SS;j++)for(let i=0;i<SS;i++){
   const k=(y*SS+j)*w*SS+x*SS+i
   if(!g.kind[k]){const f=1-y/h;s[0]+=.42-.12*f;s[1]+=.52-.08*f;s[2]+=.66+.02*f;continue}
   const X=((x*SS+i+.5)/(w*SS)*2-1)*(w/ppm/2),Y=(1-(y*SS+j+.5)/(h*SS)*2)*hh,Z=g.z[k]
   const p=[0,1,2].map(a=>view.right[a]*X+view.up[a]*Y+view.eye[a]*Z),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
   const u=(dot(p,sun.right)/D*.5+.5)*N,v=(.5-dot(p,sun.up)/D*.5)*N,d=dot(p,sun.eye)
   let lit=0;for(const [a,e] of [[-1,-1],[1,-1],[-1,1],[1,1],[0,0]]){const q=(Math.min(N-1,Math.max(0,v+e*1.2|0))*N+Math.min(N-1,Math.max(0,u+a*1.2|0)));if(sh.z[q]<d+.16)lit+=.2}
   const n=[g.nor[k*3],g.nor[k*3+1],g.nor[k*3+2]],nl=dot(n,sun.eye),leaf=g.kind[k]===255,o=g.open[k]
   const thru=leaf?.10+.42*Math.max(0,-nl)+.35*Math.max(0,-dot(view.eye,sun.eye))**3:0
   const direct=lit*(Math.max(0,nl)+thru),sky=(.5+.5*n[1])*(.25+.75*o)
   for(let a=0;a<3;a++)s[a]+=g.alb[k*3+a]*(direct*[3.4,3.1,2.55][a]*(leaf&&nl<0?[1.1,1,.55][a]:1)+sky*[.62,.74,.95][a]+(1-n[1])*.5*o*[.20,.19,.15][a])
  }
  for(let a=0;a<3;a++){const c=s[a]/SS/SS*1.05;img[(y*w+x)*3+a]=toSRGB(c*(1+c*.12)/(1+c*.55))}
 }
 tiles.push({input:img,raw:{width:w,height:h,channels:3},w,h})
 console.log(name,'H',b.H.toFixed(1),'R',b.R.toFixed(1),'tris',t.idx.length/3)
}
let x=0;const H=Math.max(...tiles.map(t=>t.h))
const placed=tiles.map(t=>{const r={input:t.input,raw:t.raw,left:x,top:H-t.h};x+=t.w+gap;return r})
await sharp({create:{width:x-gap,height:H,channels:3,background:'#8fa6bd'}}).composite(placed).jpeg({quality:90}).toFile(out)
