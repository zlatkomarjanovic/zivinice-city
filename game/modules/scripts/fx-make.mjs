// Builds ../Assets/Effekseer/fx.gz: the runtime (js, wasm), its licence, the effects of
// fx-effects.mjs and their pictures in one file. pack.cjs puts it beside the page.
//   node fx-make.mjs        needs the runtime files in ../Assets/Effekseer/ (see CREDITS.md)
// The pictures are computed here from noise with a fixed seed, nothing is taken from elsewhere.
import {readFileSync,writeFileSync,renameSync,mkdirSync} from 'node:fs'
import {deflateSync,gzipSync,crc32} from 'node:zlib'
import {efk} from './fx-efk.mjs'
import {EFFECTS} from './fx-effects.mjs'
const dir=new URL('../Assets/Effekseer/',import.meta.url),{min,max,hypot,floor,sqrt,exp,sin}=Math
const clamp=(v,a=0,b=1)=>min(b,max(a,v)),soft=(a,b,v)=>{v=clamp((v-a)/(b-a));return v*v*(3-2*v)}
function png(w,h,rgba){
 const rows=Buffer.alloc((w*4+1)*h);for(let y=0;y<h;y++){const at=y*(w*4+1);rows[at]=2;for(let i=0;i<w*4;i++)rows[at+1+i]=rgba[y*w*4+i]-(y?rgba[(y-1)*w*4+i]:0)}
 const part=(type,data)=>{const b=Buffer.alloc(12+data.length);b.writeUInt32BE(data.length);b.write(type,4,'latin1');data.copy(b,8);b.writeUInt32BE(crc32(b.subarray(4,8+data.length)),8+data.length);return b}
 const head=Buffer.alloc(13);head.writeUInt32BE(w);head.writeUInt32BE(h,4);head.set([8,6],8)
 return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),part('IHDR',head),part('IDAT',deflateSync(rows,{level:9})),part('IEND',Buffer.alloc(0))])
}
let seed=20261225
const random=()=>{seed=seed*48271%2147483647;return seed/2147483647}
const table=Float32Array.from({length:4096},random),hash=(x,y,z)=>table[(x*73+y*179+z*1031)&4095]
function noise(x,y,z){
 const a=floor(x),b=floor(y),c=floor(z);x-=a;y-=b;z-=c;x*=x*(3-2*x);y*=y*(3-2*y);z*=z*(3-2*z)
 const l=(p,q,t)=>p+(q-p)*t,row=(j,k)=>l(hash(a,b+j,c+k),hash(a+1,b+j,c+k),x)
 return l(l(row(0,0),row(1,0),y),l(row(0,1),row(1,1),y),z)
}
const cloud=(x,y,z,n=4)=>{let s=0,a=.5,t=0;for(let k=0;k<n;k++){s+=noise(x,y,z)*a;t+=a;a*=.5;x=x*2.03+7.1;y=y*2.03+3.7;z=z*1.7+1.9}return s/t}
// A sheet of 4 x 4 pictures of one thing that changes. paint(x,y,t) gives r,g,b,a in 0..1,
// x to the right and y up, both -1..1, t 0..1 over the sixteen pictures.
function sheet(cell,paint){
 const w=cell*4,data=new Uint8Array(w*w*4)
 for(let k=0;k<16;k++)for(let j=0;j<cell;j++)for(let i=0;i<cell;i++){
  const x=(i+.5)/cell*2-1,y=1-(j+.5)/cell*2,c=paint(x,y,k/15),at=(((k>>2)*cell+j)*w+(k%4)*cell+i)*4
  // The edge of a cell is empty, so that the neighbour never shows in the smaller mip levels.
  const edge=soft(1,.86,max(Math.abs(x),Math.abs(y)))
  for(let q=0;q<4;q++)data[at+q]=255*clamp(q===3?c[3]*edge:c[q])
 }
 return png(w,w,data)
}
const single=(w,h,paint)=>{
 const data=new Uint8Array(w*h*4)
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){const c=paint((i+.5)/w*2-1,1-(j+.5)/h*2);for(let q=0;q<4;q++)data[(j*w+i)*4+q]=255*clamp(c[q])}
 return png(w,h,data)
}
// Thickness of a billowing ball: noise pushed around by noise, eaten away at its rim.
function ball(x,y,t,rough){
 const z=t*1.5,u=cloud(x*1.3+4,y*1.3-t*.5,z,3)-.5,v=cloud(x*1.3-6,y*1.3+8-t*.5,z+5,3)-.5
 const d=hypot(x,y),n=cloud((x+u*.55)*2.3+20,(y+v*.55)*2.3-t*.8,z+9,5)
 return max(0,(1-d*d*1.25)*1.05+(n-.5)*rough*(1+t*.6)-.12)
}
// Smoke is lit from above in the picture itself, because the runtime has no light of the scene.
const smoke=sheet(256,(x,y,t)=>{
 const a=ball(x,y,t,1.9),up=ball(x+.06,y+.13,t,1.9),light=clamp(.66+(a-up)*.62+y*.12,.28,1)
 return [light,light,light,(1-exp(-a*2.3))*soft(0,.12,a)*(1-t*.12)]
})
const heat=k=>[clamp(k*2.1),clamp((k-.2)*1.35)**1.35,clamp((k-.58)*1.5)**1.6]
const fire=sheet(128,(x,y,t)=>{
 const r=y*.5+.5,wave=(cloud(x*1.6+3,y*1.5-t*4.2,t*1.6,3)-.5)*(.25+r*1.1),wide=.62*(1-r)**.62*(.45+min(1,r*5)*.55)
 const n=cloud((x+wave)*2.8,y*1.9-t*5.4,t*2+3,4),body=clamp(1.35-Math.abs(x+wave)/max(.03,wide)),k=clamp(body*(.45+n*1.15)-r*.38-t*t*.35)
 const [a,b,c]=heat(k);return [a,b,c,soft(.03,.5,k)*soft(.02,.2,r)]
})
// A burst: white hot, then orange veins in soot, then soot alone.
const blast=sheet(256,(x,y,t)=>{
 const a=ball(x,y,t,2),n=cloud(x*3.1+40,y*3.1-t*1.4,t*2.2,4),k=clamp(min(a,1)*1.05+(n-.5)*1.6+.3-t*1.3),[r,g,b]=heat(k),soot=.008+.012*n
 return [r+soot,g+soot,b+soot,(1-exp(-a*3.6))*soft(0,.1,a)*(1-t*.25)]
})
const pictures={
 'smoke.png':smoke,'fire.png':fire,'blast.png':blast,
 'dot.png':single(64,64,(x,y)=>{const d=hypot(x,y);return [1,1,1,max(0,1-d)**2*.55+soft(.32,.05,d)*.45]}),
 'streak.png':single(16,64,(x,y)=>[1,1,1,exp(-x*x*7)*(1-x*x)*soft(1,.55,y)*soft(-1,.7,y)]),
 'shard.png':single(64,64,(x,y)=>{const q=min(x*.9+y*.35+.72,-x*.75+y*.6+.66,-y*.95-x*.12+.62);return [.72+.28*sin(x*3+y*4),.8+.2*sin(x*3+y*4),.8+.2*sin(x*3+y*4),soft(0,.07,q)]})
}
const read=f=>readFileSync(new URL(f,dir)),effects=Object.fromEntries(Object.entries(EFFECTS).map(([k,e])=>[k,efk(e)]))
mkdirSync(new URL('effects/',dir),{recursive:true})
for(const [k,b] of Object.entries(effects))writeFileSync(new URL('effects/'+k+'.efk',dir),b)
for(const [k,b] of Object.entries(pictures))writeFileSync(new URL('effects/'+k,dir),b)
const text=o=>Object.fromEntries(Object.entries(o).map(([k,b])=>[k,b.toString('base64')]))
const all=gzipSync(JSON.stringify({version:'1.80.8',license:read('LICENSE').toString(),js:read('effekseer.min.js').toString(),wasm:read('effekseer.wasm').toString('base64'),effects:text(effects),pictures:text(pictures)}),{level:9})
writeFileSync(new URL('fx.gz.tmp',dir),all);renameSync(new URL('fx.gz.tmp',dir),new URL('fx.gz',dir))
console.log('Effekseer pack',all.length,'bytes,',Object.keys(effects).length,'effects,',Object.entries(pictures).map(([k,b])=>k+' '+b.length).join(', '))
