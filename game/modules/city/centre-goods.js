// Goods and small furniture in front of the shops of the centre: drinks fridges, ice cream chests,
// fruit stands, snack racks, mannequins, parasols, shop chairs. Everything is drawn into the axes F
// of a front (centre-build.js), standing at u (right) and d (out of the wall) on height 0 of F.
// Shapes and colours after the walk film of 28 September 2024, sizes are the usual trade sizes.
const {PI,cos,sin}=Math
const all={skip:''}
export const box=(F,m,u,h,d,w,t,e,col,skip='')=>F.box(m,u-w/2,u+w/2,h,h+t,d-e/2,d+e/2,col,skip)
const pick=(list,i)=>list[((i%list.length)+list.length)%list.length]
// Repeatable small differences, so a shelf does not look stamped.
export const odd=i=>{const v=Math.sin(i*127.1+311.7)*43758.5453;return v-Math.floor(v)}

// Square market parasol: pole, ribs, canopy with a hanging edge that sags between the ribs, base slab.
export function parasol(F,u,d,{w=2.7,h=2.12,rise=.62,col=0x1d5a41,under=0x17442f,pole=0xb9bdbb,a=0}={}){
 const P=F.turn(u,d,a)
 box(P,'stone',0,.0,0,.62,.075,.62,0x9b978d)
 box(P,'stone',0,.075,0,.44,.055,.44,0xa8a49a)
 P.tube('metal',[[0,.1,0],[0,h+rise-.05,0]],.024,pole,10)
 P.tube('metal',[[0,.1,0],[0,.5,0]],.036,0x8d2f2a,10)
 const e=w/2,edge=[]
 for(let s=0;s<4;s++)for(let k=0;k<8;k++){
  const q=-1+k/4,[x,y]=s===0?[q,1]:s===1?[1,-q]:s===2?[-q,-1]:[-1,q]
  edge.push([x*e,-.085*Math.abs(sin(k*PI/4))-(k%8?0:.0),y*e])
 }
 const top=[0,h+rise,0],n=edge.length
 for(let i=0;i<n;i++){
  const a=edge[i],b=edge[(i+1)%n],A=[a[0],h+a[1]*.3,a[2]],B=[b[0],h+b[1]*.3,b[2]]
  const m=q=>[q[0]*.5,h+rise*.47,q[2]*.5]
  P.poly('cloth',[A,B,m(B),m(A)],col);P.poly('cloth',[m(A),m(B),top],col)
  P.poly('cloth',[m(A),m(B),B,A],under);P.poly('cloth',[top,m(B),m(A)],under)
  // Hanging edge, both faces.
  const lo=q=>[q[0]*1.004,h-.17+q[1]*.75,q[2]*1.004]
  P.poly('cloth',[lo(a),lo(b),B,A],col);P.poly('cloth',[A,B,lo(b),lo(a)],under)
 }
 for(const [x,y] of [[1,1],[1,-1],[-1,-1],[-1,1],[0,1],[1,0],[0,-1],[-1,0]]){
  P.tube('metal',[[x*e*.96,h-.02,y*e*.96],[0,h+rise-.06,0]],.009,0x9aa09c,6)
  P.tube('metal',[[x*e*.46,h+rise*.42,y*e*.46],[0,h-.12,0]],.008,0x9aa09c,6)
 }
 P.lathe('metal',0,0,[[0,h-.18],[.05,h-.18],[.05,h-.06],[0,h-.06]],0x7f8583,{n:10})
}
// Chest of ice cream with sliding glass lids.
export function iceChest(F,u,d,{w=1.45,e=.66,col=0xc3222b,label,front='#ffffff',band=0xf3f1ec,a=0,draw}={}){
 const P=F.turn(u,d,a)
 box(P,'metal',0,.07,0,w,.66,e,col);box(P,'metal',0,.0,0,w-.08,.07,e-.1,0x26282a)
 box(P,'metal',0,.73,0,w+.02,.09,e+.02,band)
 P.poly('glass',[[-w/2+.05,.9,e/2-.03],[w/2-.05,.9,e/2-.03],[w/2-.05,.97,-e/2+.05],[-w/2+.05,.97,-e/2+.05]],0xffffff)
 box(P,'metal',0,.82,e/2-.015,w,.085,.03,0xd9dcdb);box(P,'metal',0,.82,-e/2+.02,w,.155,.04,0xd9dcdb)
 for(const s of [-1,1])box(P,'metal',s*(w/2-.02),.82,0,.04,.1,e,0xd9dcdb)
 box(P,'metal',0,.9,0,.04,.05,e-.06,0xb9bebd)
 for(let i=0;i<10;i++)for(let j=0;j<3;j++){const c=pick([0xe8c44a,0x7a3f2a,0xe4e2dc,0xc3475e,0x4d82b5,0x8fae5a],i*3+j*2);box(P,'plaster',(-.45+i*.1)*w*.92,.76,-.17+j*.17,.075*w*.9,.05+.03*odd(i+j*7),.13,c)}
 P.text(label||'SLADOLED',-w/2+.03,w/2-.03,.12,.7,e/2+.004,{fg:front,bg:'#'+col.toString(16).padStart(6,'0'),px:128,key:'ice'+col,...(draw?{draw}:{})})
}
// Tall drinks fridge with a glass door, shelves and bottles.
export function fridge(F,u,d,{w=.62,e=.6,h=1.98,col=0xdfe2e1,head='',headCol='#1d3f86',a=0,goods=[0xb02a2a,0xd97a2a,0x2f6d3a,0xe4d9b8,0x3a6aa8]}={}){
 const P=F.turn(u,d,a),z=e/2
 box(P,'metal',0,0,-.02,w,.13,e-.06,0x2b2d2e)
 for(const s of [-1,1])box(P,'metal',s*(w/2-.02),.13,0,.04,h-.13,e,col)
 box(P,'metal',0,.13,-e/2+.02,w,h-.13,.04,col);box(P,'metal',0,.13,0,w,.05,e,col);box(P,'metal',0,h-.2,0,w,.2,e,col)
 P.rect('room',-w/2+.04,w/2-.04,.18,h-.2,-e/2+.045,0xe9ecec)
 for(const s of [-1,1])P.poly('room',s<0?[[-w/2+.041,.18,z-.05],[-w/2+.041,.18,-z+.05],[-w/2+.041,h-.2,-z+.05],[-w/2+.041,h-.2,z-.05]]:[[w/2-.041,.18,-z+.05],[w/2-.041,.18,z-.05],[w/2-.041,h-.2,z-.05],[w/2-.041,h-.2,-z+.05]],0xd8dcdc)
 P.box('litTube',-w/2+.05,-w/2+.075,.24,h-.26,z-.09,z-.065,0xf4f7f6,'k')
 for(let r=0;r<5;r++){
  const y=.2+r*.31
  box(P,'metal',0,y,-.03,w-.09,.012,e-.16,0xc6cbca)
  for(let i=0;i<6;i++){
   const c=goods[(r*2+(i>>1))%goods.length],x=(-.5+(i+.5)/6)*(w-.12)
   P.lathe('metal',x,.12,[[.032,y+.012],[.034,y+.15],[.013,y+.2],[.013,y+.235],[0,y+.235]],c,{n:7})
   P.lathe('metal',x,.03,[[.032,y+.012],[.034,y+.15],[.013,y+.2],[.013,y+.235],[0,y+.235]],c,{n:7})
  }
 }
 // Door frame, pane, handle.
 for(const s of [-1,1])box(P,'metal',s*(w/2-.02),.14,z+.018,.045,h-.36,.03,0x9da3a3)
 box(P,'metal',0,.14,z+.018,w,.045,.03,0x9da3a3);box(P,'metal',0,h-.25,z+.018,w,.045,.03,0x9da3a3)
 P.rect('glass',-w/2+.04,w/2-.04,.18,h-.25,z+.02,0xffffff)
 P.tube('metal',[[w/2-.045,.8,z+.03],[w/2-.045,.82,z+.07],[w/2-.045,1.22,z+.07],[w/2-.045,1.24,z+.03]],.009,0x55595a,6)
 if(head)P.text(head,-w/2+.03,w/2-.03,h-.17,h-.03,z+.004,{fg:'#ffffff',bg:headCol,px:64,glow:true})
}
const fruit={apple:[.036,0xb23a2c],green:[.036,0x8aa63c],orange:[.038,0xdb7d25],lemon:[.03,0xe2c334],tomato:[.034,0xc23a24],potato:[.034,0x9c7a4d],onion:[.032,0xb87b45],pepper:[.034,0xa9b83c],plum:[.022,0x4a3357],grape:[.018,0x6c8a3a],cabbage:[.085,0x9db873],melon:[.11,0x3e6a35]}
// Market crate with a slatted rim, filled with fruit in rows.
export function crate(F,u,h,d,kind='apple',{w=.56,e=.36,t=.15,wood=0xb99463,tilt=0,seed=1}={}){
 const P=F,y=v=>h+v
 const D=(dd,yy)=>[dd*cos(tilt)+d,h+yy*cos(tilt)-dd*sin(tilt)]
 const slab=(u0,u1,a,b,c,g,col)=>{// box between depth a..b and height c..g, tilted
  const q=(x,dd,yy)=>{const [z,k]=D(dd,yy);return [x,k,z]}
  const v=[q(u0,b,c),q(u1,b,c),q(u1,b,g),q(u0,b,g),q(u0,a,c),q(u1,a,c),q(u1,a,g),q(u0,a,g)]
  for(const [i,j,k,l] of [[0,1,2,3],[5,4,7,6],[4,0,3,7],[1,5,6,2],[3,2,6,7],[4,5,1,0]])P.poly('wood',[v[i],v[j],v[k],v[l]],col)
 }
 slab(u-w/2,u+w/2,-e/2,e/2,0,.014,wood)
 for(const s of [-1,1]){
  for(const [a,b] of [[.02,.07],[.09,t]]){
   slab(u-w/2,u+w/2,s*e/2-.007,s*e/2+.007,a,b,wood)
   slab(u+s*(w/2-.007)-.007,u+s*(w/2-.007)+.007,-e/2,e/2,a,b,wood)
  }
  for(const k of [-1,1])slab(u+s*(w/2-.03)-.018,u+s*(w/2-.03)+.018,k*(e/2-.03)-.018,k*(e/2-.03)+.018,0,t+.03,0xa88455)
 }
 const [r,col]=fruit[kind]||fruit.apple,nx=Math.max(1,Math.floor((w-.05)/(2.05*r))),nz=Math.max(1,Math.floor((e-.05)/(2.05*r)))
 for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
  const k=odd(seed*31+i*7+j*13),dd=(j-(nz-1)/2)*2.05*r+(k-.5)*r*.4,[z,yy]=D(dd,t-.035+k*r*.8),c=[1,.88,1.1][Math.floor(k*3)]
  const tone=[(col>>16)*c,(col>>8&255)*c,(col&255)*c].map(v=>Math.min(255,v|0))
  P.lathe('metal',u+(i-(nx-1)/2)*2.05*r,z,[[0,yy-r*.7],[r*.8,yy-r*.5],[r,yy],[r*.72,yy+r*.68],[0,yy+r*.95]],tone[0]<<16|tone[1]<<8|tone[2],{n:r>.05?9:6})
 }
}
// Stepped stand of a greengrocer: three tilted rows of crates on a steel frame.
export function fruitStand(F,u,d,{n=4,a=0,kinds=['apple','orange','tomato','pepper','green','lemon','potato','onion','plum','grape','cabbage','tomato'],awn=false}={}){
 const P=F.turn(u,d,a),W=n*.6
 for(const x of [-W/2+.04,0,W/2-.04]){
  P.tube('metal',[[x,0,.62],[x,.38,.62],[x,1.0,-.5],[x,0,-.5]],.016,0x4b5553,6)
  P.tube('metal',[[x,.02,.62],[x,.02,-.5]],.012,0x4b5553,6)
 }
 for(const [y,z] of [[.36,.62],[.985,-.48]])P.tube('metal',[[-W/2,y,z],[W/2,y,z]],.014,0x4b5553,6)
 for(let r=0;r<3;r++)for(let i=0;i<n;i++)crate(P,(i-(n-1)/2)*.6,.43+r*.215,.42-r*.37,pick(kinds,r*n+i),{tilt:.42,seed:r*9+i})
 // Price cards on small spikes.
 for(let r=0;r<3;r++)for(let i=0;i<n;i+=2){
  const p=['1,80','2,50','3,00','2,20','4,50','1,50'][(r*2+i)%6],x=(i-(n-1)/2)*.6+.12,y=.63+r*.215,z=.46-r*.37
  P.tube('metal',[[x,y-.1,z],[x,y+.06,z]],.004,0xd6d6d2,4);P.text(p,x-.075,x+.075,y+.03,y+.13,z+.008,{fg:'#1d1d1d',bg:'#f3e9a2',px:40})
 }
}
export function crisps(F,u,d,{w=.78,h=1.62,a=0,rows=5}={}){
 const P=F.turn(u,d,a),c=[0xc9242b,0xe1b02c,0x2f7a3c,0x2c5ea8,0xd86a24,0x7c3b86]
 for(const s of [-1,1]){P.tube('metal',[[s*w/2,0,.2],[s*w/2,.12,.18],[s*w/2,h,-.16],[s*w/2,0,-.2]],.011,0x2b2d2e,6)}
 for(let r=0;r<rows;r++){
  const y=.2+r*(h-.42)/(rows-1)*.93,z=.17-.33*(y/h)
  P.box('metal',-w/2,w/2,y-.012,y,z-.13,z+.12,0x35393a,'');P.box('metal',-w/2,w/2,y,y+.05,z+.112,z+.12,0x35393a,'')
  const n=6;for(let i=0;i<n;i++){const x=(-.5+(i+.5)/n)*w*.96,k=c[(r*2+(i>>1))%6],g=w/n*.45
   P.poly('metal',[[x-g,y+.01,z+.06],[x+g,y+.01,z+.06],[x+g*.96,y+.2,z+.0],[x-g*.96,y+.2,z+.0]],k)
   P.poly('metal',[[x+g,y+.01,z-.01],[x-g,y+.01,z-.01],[x-g*.96,y+.2,z+.0],[x+g*.96,y+.2,z+.0]],k)
   P.rect('plaster',x-g*.6,x+g*.6,y+.075,y+.125,z+.055,0xf2ead2)}
 }
}
// Shop dummy. coat: long, shirt, dress, jersey.
export function dummy(F,u,d,{coat='long',col=0x1d1e21,skin=0xd9cfc0,legs=0x1b1d22,a=0,h=0}={}){
 const P=F.turn(u,d,a,h),L=(list,c,o)=>P.lathe('plaster',0,0,list,c,{n:12,sd:.62,...o})
 box(P,'metal',0,0,0,.36,.02,.3,0x9aa0a0)
 for(const s of [-1,1])P.lathe('plaster',s*.085,0,[[.045,.03],[.05,.25],[.075,.6],[.088,.86]],legs,{n:9})
 const hem={long:.5,dress:.42,shirt:.8,jersey:.8}[coat]
 L([[.0,hem],[coat==='dress'?.25:.2,hem],[.165,1.02],[.205,1.28],[.2,1.4],[.07,1.47]],col)
 P.lathe('plaster',0,0,[[.05,1.44],[.05,1.52],[.085,1.6],[.095,1.68],[.075,1.76],[0,1.8]],skin,{n:12,sd:1.12})
 for(const s of [-1,1])P.tube('plaster',[[s*.2,1.38,0],[s*.27,1.16,.02],[s*.265,.93,.07]],.048,col,8),P.lathe('plaster',s*.265,.08,[[0,.82],[.03,.85],[.035,.93]],skin,{n:7})
 if(coat==='long')for(let i=0;i<5;i++)P.lathe('metal',.04,.125,[[.012,.72+i*.14],[0,.735+i*.14]],0xc9a24b,{n:6})
}
// Football shirt on a hanger, flat with a body, number on it.
export function jersey(F,u,h,d,{col='#1c4f9c',num='10',fg='#ffffff',s=1}={}){
 F.text(num,u-.3*s,u+.3*s,h-.68*s,h,d,{px:128,key:'jersey'+col+fg,draw(c,w,k){
  c.fillStyle=col;c.beginPath();const p=[[.34,.02],[.02,.2],[.12,.42],[.24,.35],[.22,.99],[.78,.99],[.76,.35],[.88,.42],[.98,.2],[.66,.02],[.5,.1]]
  p.forEach(([x,y],i)=>i?c.lineTo(x*w,y*k):c.moveTo(x*w,y*k));c.closePath();c.fill()
  c.strokeStyle='rgba(0,0,0,.35)';c.lineWidth=2;c.stroke();c.fillStyle=fg;c.font='bold '+Math.round(k*.42)+'px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(num,w/2,k*.52)}})
 F.tube('metal',[[u,h+.09*s,d-.012],[u,h-.03*s,d-.012]],.004,0x9a9d9c,4)
}
export function salonChair(F,u,d,{a=0,col=0x222326}={}){
 const P=F.turn(u,d,a)
 P.lathe('metal',0,0,[[.24,0],[.24,.025],[.04,.05],[.035,.42]],0xb7bcbc,{n:16})
 box(P,'plaster',0,.42,0,.54,.12,.52,col);box(P,'plaster',0,.54,-.23,.5,.5,.09,col)
 for(const s of [-1,1]){box(P,'plaster',s*.28,.62,.0,.06,.05,.4,col);P.tube('metal',[[s*.28,.46,.12],[s*.28,.64,.12]],.012,0xb7bcbc,6)}
 P.tube('metal',[[-.16,.2,.36],[.16,.2,.36]],.014,0xb7bcbc,6);P.tube('metal',[[0,.42,.2],[0,.2,.36]],.014,0xb7bcbc,6)
}
// Folding sign on the pavement with a chalk or printed face on both sides.
export function aboard(F,u,d,lines,{a=0,bg='#20302a',fg='#f3efe2',w=.6,h=.98}={}){
 for(const [s,b] of [[1,a],[-1,a+PI]]){
  const P=F.turn(u,d,b),q=(x,y)=>[x,y,.23-.2*y/h]
  P.poly('wood',[q(-w/2,0),q(w/2,0),q(w/2,h),q(-w/2,h)],0x6d4a31);P.poly('wood',[q(w/2,0),q(-w/2,0),q(-w/2,h),q(w/2,h)].map(([x,y,z])=>[x,y,z-.018]),0x5b3d29)
  const k=.21
  lines.forEach((t,i)=>{const y1=h-.08-i*k,y0=y1-k*.86;if(y0<.06)return;const T=P.turn(0,.23-.2*(y0+y1)/2/h+.012,0);T.text(t,-w/2+.05,w/2-.05,y0,y1,0,{fg,bg,px:56})})
 }
}
