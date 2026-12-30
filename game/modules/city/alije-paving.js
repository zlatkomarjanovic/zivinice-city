// Paving patterns of Ulica Alije Izetbegovica, drawn in code after the film of 28 September 2024 (no photographs used).
const {round}=Math
// ---- drawn patterns, 2.4 m square ---------------------------------------------------------------------------------
export function pattern(T,kind){
 const N=1024,c=document.createElement('canvas');c.width=c.height=N
 const g=c.getContext?.('2d');if(!g||typeof g.arc!=='function')return null
 let s=kind.length*977+5
 const r=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)
 const base={hex:[122,119,113],slab:[131,128,121],band:[118,90,78],asphalt:[104,104,104],concrete:[134,131,124],gravel:[132,127,118],cobble:[118,114,107]}[kind]||[128,125,118]
 const shade=(k,t=0)=>'rgb('+base.map((v,i)=>round(v*k+t*(i?0:6))).join(',')+')'
 const loose=kind==='asphalt'||kind==='gravel'
 g.fillStyle=loose?shade(1):kind==='band'?'#4b3f39':'#55524d';g.fillRect(0,0,N,N)
 if(loose){
  // stones and wear of a surface laid without joints
  const big=kind==='gravel'?5:2.2
  for(let i=0;i<26000;i++){g.fillStyle=shade(.72+r()*.5);g.fillRect(r()*N,r()*N,1+r()*big,1+r()*big)}
 }else if(kind==='hex'){
  const C=12,R=14,w=N/C,h=N/R
  for(let j=-1;j<=R;j++)for(let i=-1;i<=C;i++){
   const id=((i+C)%C)*31+((j+R)%R)*17,k=.9+((id*7919)%101)/101*.2,x=(i+(j&1?.5:0)+.5)*w,y=(j+.5)*h
   g.fillStyle=shade(k,((id*13)%7)/7)
   g.beginPath();for(let q=0;q<6;q++){const a=Math.PI/6+q*Math.PI/3;g.lineTo(x+Math.cos(a)*(w/1.732-2.2),y+Math.sin(a)*(h/1.5-2.2))}g.closePath();g.fill()
  }
 }else{
  const [C,R,gap]=kind==='slab'?[4,6,3]:kind==='concrete'?[2,2,2]:kind==='cobble'?[20,20,3]:[12,24,1.6],w=N/C,h=N/R
  for(let j=0;j<R;j++)for(let i=-1;i<C;i++){
   const k=.88+(((((i+C)%C)*53+j*29)*7919)%97)/97*.22
   g.fillStyle=shade(k);g.fillRect((i+(j&1?.5:0))*w+gap,j*h+gap,w-2*gap,h-2*gap)
  }
 }
 // dirt, gum and worn spots
 for(let i=0;i<2600;i++){g.fillStyle=r()<.6?'rgba(40,36,30,'+(.05+r()*.1).toFixed(3)+')':'rgba(205,200,188,'+(.04+r()*.08).toFixed(3)+')';const d=1+r()*r()*13;g.beginPath();g.arc(r()*N,r()*N,d,0,7);g.fill()}
 const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t
}
