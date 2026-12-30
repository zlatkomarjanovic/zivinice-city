// Solid sign letters for the first district. Each glyph is a set of open
// strokes in a cell one unit high; a stroke becomes a ribbon with a face,
// four sides and mitred bends, so a sign stands off its fascia and throws a
// shadow. Only the glyphs used on the two buildings are drawn.
const arc=(x,y,rx,ry,a,b,n=7)=>Array.from({length:n+1},(_,i)=>{const t=(a+(b-a)*i/n)*Math.PI/180;return [x+rx*Math.cos(t),y+ry*Math.sin(t)]})
const glyphs={
 A:[.74,[[.06,0],[.37,1],[.68,0]],[[.17,.33],[.57,.33]]],
 D:[.72,[[.1,0],[.1,1]],[[.1,.93],...arc(.3,.5,.33,.43,90,-90,9),[.1,.07]]],
 E:[.6,[[.1,0],[.1,1]],[[.1,.93],[.55,.93]],[[.1,.52],[.48,.52]],[[.1,.07],[.55,.07]]],
 N:[.76,[[.1,0],[.1,1]],[[.12,.95],[.62,.05]],[[.64,0],[.64,1]]],
 S:[.62,[...arc(.32,.72,.22,.21,30,250,8),...arc(.3,.28,.23,.21,70,-150,8)]],
 P:[.64,[[.1,0],[.1,1]],[[.1,.93],...arc(.32,.7,.23,.23,90,-90,7),[.1,.47]]],
 O:[.8,[...arc(.4,.5,.3,.43,90,450,16)]],
 R:[.68,[[.1,0],[.1,1]],[[.1,.93],...arc(.32,.71,.23,.22,90,-90,7),[.1,.49]],[[.34,.47],[.6,0]]],
 T:[.62,[[.31,0],[.31,1]],[[.02,.93],[.6,.93]]],
 K:[.68,[[.1,0],[.1,1]],[[.13,.42],[.6,1]],[[.27,.56],[.64,0]]],
 V:[.7,[[.05,1],[.35,.02],[.65,1]]],
 ' ':[.4]
}
export const textWidth=(text,gap=.1)=>[...text].reduce((w,ch)=>w+glyphs[ch][0]+gap,-gap)
// F: frame of the kit. (x,y): lower left corner. z: back of the letters.
export function letters(F,text,x,y,z,{height=1,depth=.1,weight=.15,slant=0,face=0xffffff,edge=face,key='plain',rim=0,gap=.1}={}){
 for(const ch of text){
  const [w,...strokes]=glyphs[ch]
  for(const line of strokes)ribbon(line,x)
  x+=(w+gap)*height
 }
 function ribbon(line,x0){
  const closed=Math.hypot(line[0][0]-line.at(-1)[0],line[0][1]-line.at(-1)[1])<1e-6,n=closed?line.length-1:line.length
  const at=i=>line[closed?(i+n)%n:i]
  const offset=(i,k)=>{
   const p=at(i),a=closed||i>0?at(i-1):null,b=closed||i<n-1?at(i+1):null
   const dir=(s,t)=>{const l=Math.hypot(t[0]-s[0],t[1]-s[1])||1;return [(t[0]-s[0])/l,(t[1]-s[1])/l]}
   const u=a?dir(a,p):dir(p,b),v=b?dir(p,b):u
   let nx=-(u[1]+v[1]),ny=u[0]+v[0];const l=Math.hypot(nx,ny)||1;nx/=l;ny/=l
   const m=Math.min(2.2,1/Math.max(.35,-nx*u[1]+ny*u[0]))
   // Horizontal cut at the foot and the head of a stem, like cut sheet.
   return [p[0]+nx*k*m,p[1]+ny*k*m]
  }
  const P=([a,b],q)=>[x0+(a+slant*b)*height,y+b*height,z+q]
  const count=closed?n:n-1
  for(const [k,col,front,back] of rim?[[weight/2+rim,edge,depth*.86,0],[weight/2,face,depth,depth*.86]]:[[weight/2,face,depth,0]])for(let i=0;i<count;i++){
   const a=offset(i,k),b=offset(i+1,k),c=offset(i+1,-k),d=offset(i,-k)
   F.sheet(key,col,P(d,front),P(c,front),P(b,front),P(a,front))
   F.sheet(key,edge,P(c,front),P(d,front),P(d,back),P(c,back))
   F.sheet(key,edge,P(a,front),P(b,front),P(b,back),P(a,back))
   if(!closed&&i===0)F.sheet(key,edge,P(d,front),P(a,front),P(a,back),P(d,back))
   if(!closed&&i===count-1)F.sheet(key,edge,P(b,front),P(c,front),P(c,back),P(b,back))
  }
 }
}
