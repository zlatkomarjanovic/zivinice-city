import {noise,rnd,smooth} from './mosque-mesh.js'
import {paintLater} from './engine/lazy-picture.js'
// Weathering of copper and concrete at the mosque, painted once at the start.
// Standard materials with ordinary pictures, so the export into tiles keeps them.
// Colours are sRGB of the finished surface, read from Walk01 seconds 518 to 548
// and the street photograph and taken back from their sunlight.
const {floor,min,max,abs}=Math
const rgb=h=>[h>>16&255,h>>8&255,h&255]
const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]
// Pictures are written pixel by pixel. Row 0 is the bottom of the surface.
export function picture(T,w,h,paint,wrap=false,linear=false){
 const t=paintLater(new T.CanvasTexture(null),()=>{
  const c=document.createElement('canvas');c.width=w;c.height=h
  const g=c.getContext('2d'),im=g.createImageData?.(w,h)
  if(im?.data){
   for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const p=paint((i+.5)/w,(j+.5)/h,i,j),k=((h-1-j)*w+i)*4
    im.data[k]=p[0];im.data[k+1]=p[1];im.data[k+2]=p[2];im.data[k+3]=255
   }
   g.putImageData(im,0,0)
  }
  return c
 })
 if(!linear)t.colorSpace=T.SRGBColorSpace
 t.wrapS=wrap?T.RepeatWrapping:T.ClampToEdgeWrapping;t.wrapT=wrap===2?T.RepeatWrapping:T.ClampToEdgeWrapping
 t.anisotropy=8
 return t
}
const clean=rgb(0x639a7a),pale=rgb(0x80b392),deep=rgb(0x47856a),black=rgb(0x20382d),umber=rgb(0x33594a)
// One shell of standing seam strips. north(x) in 0..1 is the share of soot at
// azimuth x, strips is the number of sheets across the picture, height in metres.
export function copperShell(T,w,h,{strips,height,north,top=0}){
 return picture(T,w,h,(x,y)=>{
  const s=x*strips,k=floor(s),t=s-k,m=y*height
  // Sheets are about 1.9 m long and start at another height in every strip.
  const q=m/1.9+rnd(k,3),n=floor(q),cut=min(q-n,n+1-q)*1.9
  const tone=rnd(k,n+11),drift=noise(s*.9,m*.35)
  let c=mix(mix(deep,clean,min(1,.35+.8*drift)),pale,min(1,.75*smooth(.35,1,y)*(.55+.6*tone)+.25*smooth(.6,1,noise(s*3.1,m*.8))))
  c=c.map(v=>v*(.93+.13*tone))
  // Run-off. The front edge of the dirt hangs in long teeth, finer teeth sit
  // between them, and thin green runs stay open inside the black.
  const share=north(x)
  const edge=.13+.36*share+.2*(noise(s*1.15,7)-.5)+.2*(noise(s*4.7,19)-.5)+.16*(noise(s*13,31)-.5)+.07*(rnd(k,5)-.5)
  const run=noise(s*9+2.4*noise(s,m*.2),m*.42),thin=noise(s*31,m*.6)
  let dirt=1-smooth(edge-.07,edge+.13,y)
  dirt*=.6+.2*share
  dirt*=1-.72*smooth(.56,.86,run)*(1-.55*share)-.3*smooth(.6,.9,thin)
  // Rain washes the flared foot greener again.
  dirt*=1-(.5-.32*share)*(1-smooth(.01,.07+.04*run,y))
  const rim=smooth(.10,.0,min(t,1-t))
  dirt=min(1,dirt+rim*(.16+.22*share)*(1-smooth(edge,edge+.4,y))+top)
  c=mix(c,mix(umber,black,.35+.65*share),max(0,min(.86,1.02*dirt)))
  if(cut<.022)c=c.map(v=>v*.8)
  else if(cut<.05)c=c.map(v=>v*1.05)
  return c.map(v=>v*(1-.3*smooth(.035,.0,min(t,1-t))))
 })
}
// Fascia of the pods: dark sheets with green runs from the upper edge.
export function copperBand(T){
 return picture(T,1024,64,(x,y)=>{
  const s=x*18,k=floor(s),t=s-k,a=noise(x*64%64,3),b=noise(x*150%150,9)
  const fall=.24+.85*rnd(k,4)*a+.25*(b-.5)
  let green=smooth(1-fall-.12,1-fall+.1,y)*smooth(.38,.7,a+.25*(b-.5))
  green=max(green,.55*smooth(.9,.98,y))
  const c=mix(mix(black,umber,.8*noise(x*40%40,y*3+1)),mix(deep,clean,b),min(.9,green))
  return min(t,1-t)<.02?c.map(v=>v*.55):c
 },true)
}
// The round concrete fascia over the shops, unrolled. length and the joints in
// metres. Dirt runs down from the coping, most of it beside the joints.
export function concreteBand(T,length,joints){
 const base=rgb(0x7c7d76),warm=rgb(0x8a887c),stain=rgb(0x3f3e39),moss=rgb(0x5d6656)
 return picture(T,2048,128,(x,y)=>{
  const s=x*length,near=joints.reduce((d,j)=>min(d,abs(j-s)),9),panel=joints.filter(j=>j<s).length
  const n=noise(s*2.1,y*4),f=noise(s*19,y*21),g=noise(s*47,y*47)
  let c=mix(base,warm,.8*rnd(panel,2)).map(v=>v*(.87+.14*n+.09*f+.08*g))
  // y runs along the section from the soffit to the coping.
  const down=(1-y)*2.3,a=noise(s*2.9,3),b=noise(s*8.5,13),d=noise(s*23,29)
  const reach=.18+1.05*a*a+.4*(b-.4)+.42*smooth(.55,.05,near)
  const run=smooth(reach+.16,reach-.3,down)*smooth(.3,.62,.5*a+.32*b+.28*d+.22*smooth(.5,.05,near))
  c=mix(c,stain,min(.86,run*(.55+.45*d)))
  c=mix(c,moss,.38*smooth(.62,.2,y)*smooth(.35,.75,noise(s*.7,41)))
  c=c.map(v=>v*(.8+.2*smooth(.12,.34,y)))
  return c
 })
}
// A fine cast grain as normal map, one repeat is 1.2 m.
export function grain(T,power=1.5){
 const N=256,h=(i,j)=>{const x=(i+N)%N/N,y=(j+N)%N/N,f=(k,q)=>{const a=x*k,b=y*k,i=floor(a),j=floor(b),u=smooth(0,1,a-i),v=smooth(0,1,b-j),r=(p,s)=>rnd((p%k)+q*97,s%k);return (r(i,j)*(1-u)+r(i+1,j)*u)*(1-v)+(r(i,j+1)*(1-u)+r(i+1,j+1)*u)*v};return .5*f(16,1)+.3*f(48,2)+.25*f(110,3)}
 return picture(T,N,N,(x,y,i,j)=>{
  const a=(h(i-1,j)-h(i+1,j))*power,b=(h(i,j-1)-h(i,j+1))*power,l=Math.hypot(a,b,1)
  return [127.5+127.5*a/l,127.5+127.5*b/l,127.5+127.5/l]
 },2,true)
}
// Green cloth with the name of the restaurant, read in Walk01 second 518.
export function valance(T,text){
 const c=document.createElement('canvas');c.width=2048;c.height=96
 const g=c.getContext('2d')
 g.fillStyle='#2f7d55';g.fillRect(0,0,2048,96)
 for(let i=0;i<90;i++){g.fillStyle=i%2?'rgba(8,40,24,.10)':'rgba(190,235,205,.05)';g.fillRect(i*23+9*rnd(i),0,6+15*rnd(i,3),96)}
 g.fillStyle='#b9c4bb';g.font='600 47px "Century Gothic","Trebuchet MS",Arial';g.textAlign='center';g.textBaseline='middle'
 try{g.letterSpacing='7px'}catch{}
 g.fillText(text,1024,47)
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8
 return t
}
// Menu boards behind the cafe windows. Only words that can be read in the film.
export function menu(T){
 const c=document.createElement('canvas');c.width=1024;c.height=512
 const g=c.getContext('2d')
 g.fillStyle='#d9d6cf';g.fillRect(0,0,1024,512)
 g.fillStyle='#22211f';g.fillRect(0,250,1024,14);g.fillRect(505,0,14,512)
 g.font='600 46px "Trebuchet MS",Arial';g.textBaseline='middle'
 ;[['Kafa',40,50],['Gulaš',150,130],['Grah',270,205],['Pileći · Juneći',550,50],['Maslenjak',560,130],['Punjene paprike',30,310],['Hamburger',150,390],['Pomfrit',690,310]].forEach(([t,x,y])=>g.fillText(t,x,y))
 for(const [x,y,r,col] of [[420,90,58,'#7a3b22'],[430,190,30,'#a8782f'],[880,150,72,'#b98a43'],[90,440,44,'#8c3f25'],[420,430,60,'#a5672f'],[640,430,55,'#c39a4c'],[880,420,64,'#9a5a2c']]){
  g.fillStyle='#f1efe9';g.beginPath();g.arc(x,y,r*1.12,0,7);g.fill()
  g.fillStyle=col;g.beginPath();g.arc(x,y,r*.82,0,7);g.fill()
 }
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8
 return t
}
