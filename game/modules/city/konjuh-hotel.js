// Hotel Konjuh, the shell beside the park, as the Walk01 film shows it at seconds 762
// to 795. The plan was solved from five film cameras (768, 774, 777, 780, 783) against the
// mapped footprint of the old hotel and the path the walker comes from. The cameras lie on
// that path within a metre and 0.9 m/s apart, which nothing in the solve asked for.
//
// Axes of the hotel: u along the old front to the east, v towards the street.
//   old hotel    white, three storeys of rooms over a ground floor, set back from the street
//   new wing     two storeys of raw concrete, parallel to the street, partly filled with brick
//   link         one storey of concrete wall between the two, with starter bars on top
// Not visible in any frame, therefore assumed: rear sides, depth of the wing, its east end.
const {sin,cos,PI,min,max,abs,hypot,ceil,floor}=Math
export const TOWER={u0:-27.25,u1:-8.4,front:-11.5,back:-22.7,soffit:5.2,storey:2.86,top:14.55}
// Turn of the wing against the hotel (standard error .1) and its front line.
export const WING={turn:.33,u:4,v:10.71,from:-9.14,to:31,deep:16,floor:4.7,top:7.8}
const wingPoint=(a,d)=>[WING.u+a*cos(WING.turn)-d*sin(WING.turn),WING.v-a*sin(WING.turn)-d*cos(WING.turn)]
// The park side is visible from above. Retain the original tower and
// stay inside the east extent of way 238952186, short of the diagonal path.
const REAR={end:32,back:-25.6,front:-15.6}
const LINK=26.6
export const SHAPE=[wingPoint(WING.from,0),wingPoint(WING.to,0),wingPoint(WING.to,WING.deep),[REAR.end,REAR.front],[REAR.end,REAR.back],
 [TOWER.u1,REAR.back],[TOWER.u1,TOWER.back],[TOWER.u0,TOWER.back],[TOWER.u0,TOWER.front],wingPoint(WING.from,LINK)]
// Green safety netting, 2.2 m behind the timber booths.
const FENCE=[[-24,-6.2],[30.6,-6.2],[31,0]]
export function fenceCircles(point){
 const out=[]
 for(let i=1;i<FENCE.length;i++){
  const [a,b]=FENCE[i-1],[c,d]=FENCE[i],n=ceil(hypot(c-a,d-b)/1.1)
  for(let k=0;k<=n;k++)out.push([...point(...wingPoint(a+(c-a)*k/n,b+(d-b)*k/n)),.45])
 }
 return out
}
export const inWing=(u,v)=>{const x=u-WING.u,y=WING.v-v,c=cos(WING.turn),s=sin(WING.turn),a=x*c+y*s,d=y*c-x*s;return a>WING.from-2&&a<WING.to+2&&d>-1.5&&d<LINK}

// Woven safety net: thin strands with the light coming through between them.
function mesh(T){
 const N=64,data=new Uint8Array(N*N*4)
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const a=x%8<3,b=y%8<3,i=(y*N+x)*4,v=(a&&b?232:a?214:b?196:120)+18*((x*7+y*13)%5)/5
  data[i]=data[i+1]=data[i+2]=v;data[i+3]=a||b?250:206
 }
 const t=new T.DataTexture(data,N,N);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace
 t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true
 return t
}
export function hotelShell(city,F,parent){
 const {T,ground,pbr}=city,high=ground(F.x,F.z),bins=new Map(),bars=[]
 const look=(name,color,extra={})=>pbr?.get?pbr.get(name,{color,...extra}):new T.MeshStandardMaterial({color,roughness:.9,...extra})
 // Colours read in the frames: sunlit render #dad9d9, concrete #a39f97, brick #d08055.
 const M={
  white:look('plaster_white',0xd2d1cd),red:look('plaster_painted',0x93484a),groove:look('plaster_painted',0x6d6a66),
  // Raw concrete without the dirt of the weathered scan: its marks are modelled below.
  cast:look('plaster_white',0x969794),light:look('plaster_white',0xa4a5a2),stain:look('plaster_white',0x73726e),wash:look('plaster_white',0x85857f),
  rust:look('plaster_white',0x8b7f70),brick:look('brick_hollow',0xb07a5f),dark:look('plaster_painted',0x2a2725),rail:look('metal_painted',0x3c3331),
  net:new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.95,map:mesh(T),transparent:true,forceSinglePass:true})}
 const tower=(u,v)=>F.point(u,v),wing=(a,d)=>F.point(...wingPoint(a,d))
 // One box with coordinates in metres on every side, so scans keep their size.
 function box(m,at,a0,a1,y0,y1,d0,d1,skip=''){
  if(!bins.has(m))bins.set(m,{p:[],uv:[],n:[],i:[]})
  const o=bins.get(m),flip=at===wing
  const quad=(q,w)=>{
   const P=q.map(([a,y,d])=>{const [x,z]=at(a,d);return [x,high+y,z]}),s=o.p.length/3
   const e=[0,1,2].map(k=>P[1][k]-P[0][k]),f=[0,1,2].map(k=>P[3][k]-P[0][k])
   let n=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]];const l=hypot(...n)||1;n=n.map(v=>v/l)
   for(let k=0;k<4;k++){o.p.push(...P[k]);o.n.push(...n);o.uv.push(...w[k])}
   o.i.push(s,s+1,s+2,s,s+2,s+3)
  }
  // Depth counts inwards in the wing and outwards in the tower: turn the faces with it.
  const put=(q,w)=>flip?quad([q[0],q[3],q[2],q[1]],[w[0],w[3],w[2],w[1]]):quad(q,w)
  const rect=(a,b,c,d)=>[[a,c],[b,c],[b,d],[a,d]]
  if(!skip.includes('f'))put([[a0,y0,d1],[a1,y0,d1],[a1,y1,d1],[a0,y1,d1]],rect(a0,a1,y0,y1))
  if(!skip.includes('b'))put([[a1,y0,d0],[a0,y0,d0],[a0,y1,d0],[a1,y1,d0]],rect(-a1,-a0,y0,y1))
  if(!skip.includes('r'))put([[a1,y0,d1],[a1,y0,d0],[a1,y1,d0],[a1,y1,d1]],rect(-d1,-d0,y0,y1))
  if(!skip.includes('l'))put([[a0,y0,d0],[a0,y0,d1],[a0,y1,d1],[a0,y1,d0]],rect(d0,d1,y0,y1))
  if(!skip.includes('t'))put([[a0,y1,d1],[a1,y1,d1],[a1,y1,d0],[a0,y1,d0]],rect(a0,a1,-d1,-d0))
  if(!skip.includes('u'))put([[a0,y0,d0],[a1,y0,d0],[a1,y0,d1],[a0,y0,d1]],rect(a0,a1,d0,d1))
 }
 const bar=(at,a,d,y,h,lean=0,r=.011)=>{const [x,z]=at(a,d);bars.push([x,high+y,z,h,lean,r])}

 // --- old hotel -------------------------------------------------------------------
 const {u0,u1,front,back,soffit,storey,top}=TOWER,roof=soffit+3*storey,mid=(front+back)/2
 // Edges of the front as solved at second 780: solid fields, and openings between them.
 // kind 1: spandrel of red render, 2: door to the floor with a rail.
 const field=[[u0,-23.66,.08],[-23.6,-21.67,0],[-20.65,-20.32,.2],[-19.22,-17.69,.02],[-17.63,-15.66,.1],[-14.52,-14.19,.2],[-13.05,-11.58,.04],[-11.52,-9.48,.12],[-8.62,u1,.22]]
 const gaps=[[-21.67,-20.65,2],[-20.32,-19.22,1],[-15.66,-14.52,1],[-14.19,-13.05,1],[-9.48,-8.62,1]]
 for(const side of [1,-1]){
  // The rear repeats the front. No frame shows it.
  const v=side>0?front:back,D=(a,b)=>side>0?[v-b,v-a]:[v+a,v+b]
  for(const [a,b,rise] of field)box(M.white,tower,a,b,soffit,top-.24+rise,...D(-.12,.5))
  for(const [a,b] of [[-23.66,-23.6],[-17.69,-17.63],[-11.58,-11.52]])box(M.groove,tower,a,b,soffit,top-.3,...D(.05,.5))
  for(const [a,b,kind] of gaps){
   box(M.white,tower,a,b,roof-.16,top-.24,...D(.1,.5))
   for(let k=0;k<3;k++){
    const y=soffit+k*storey
    if(k)box(M.white,tower,a,b,y-.2,y+.02,...D(.12,.5))
    if(kind===1){box(M.red,tower,a,b,y+.02,y+1,...D(.2,.34));box(M.white,tower,a,b,y+1,y+1.05,...D(.14,.4))}
    else for(let r=0;r<5;r++)box(M.rail,tower,a,b,y+.18+r*.2,y+.21+r*.2,...D(.1,.13))
    // Frames are gone, the opening leads into a dark room.
    if(k===2&&a>-10&&side>0){box(M.red,tower,a,b,y+1.62,y+1.9,...D(.2,.34));box(M.red,tower,a,b,y+2.3,y+2.7,...D(.2,.34))}
   }
  }
 }
 for(let k=0;k<4;k++){const y=soffit+k*storey;box(M.white,tower,u0+.3,u1-.3,y-.2,y,back+.5,front-.5)}
 box(M.dark,tower,u0+.3,u1-.3,soffit,roof-.2,mid-.9,mid+.9)
 for(const a of [-23.6,-20.5,-17.66,-14.35,-11.55])box(M.dark,tower,a-.06,a+.06,soffit,roof-.2,back+.5,front-.5)
 // Gable ends, with the narrow stair window of the east side on the top floor.
 box(M.white,tower,u0,u0+.3,soffit,top-.2,back+.5,front-.5)
 const slit=[-19.6,-18.95],sy=[roof-2.3,roof-.5]
 box(M.white,tower,u1-.3,u1,soffit,sy[0],back+.5,front-.5);box(M.white,tower,u1-.3,u1,sy[1],top-.2,back+.5,front-.5)
 box(M.white,tower,u1-.3,u1,...sy,back+.5,slit[0]);box(M.white,tower,u1-.3,u1,...sy,slit[1],front-.5)
 box(M.dark,tower,u1-.42,u1-.3,...sy,slit[0]-.1,slit[1]+.1)
 box(M.groove,tower,u0-.02,u1+.02,top-.2,top-.12,back+.3,front-.3)
 // Frame of the former roof sign: two rails on struts at the west end.
 for(const y of [.55,1.15])box(M.rail,tower,-26,-19.6,top+y,top+y+.05,front-1.2,front-1.15)
 for(let i=0;i<5;i++)box(M.rail,tower,-26+i*1.58,-25.95+i*1.58,top-.2,top+1.2,front-1.2,front-1.15)
 // Ground floor: recessed dark lobby behind columns and a thin canopy.
 box(M.dark,tower,u0+1.2,u1-1.2,-.6,soffit-.2,back+1.6,front-2.6)
 for(let i=0;i<7;i++){const a=u0+.35+i*(u1-u0-.7)/6;for(const v of [front-.45,back+.45])box(M.light,tower,a-.2,a+.2,-.8,soffit-.2,v-.2,v+.2)}
 for(let i=0;i<12;i++){const a=u0+1.4+i*1.36;box(i%3?M.red:M.groove,tower,a,a+1.2,.1,i%3?.95:2.9,front-2.6,front-2.55);box(M.rail,tower,a-.06,a,.1,3.6,front-2.6,front-2.5)}
 box(M.light,tower,u0+.6,u1+.4,3.72,3.9,front-2.6,front+1)
 box(M.cast,tower,u0-.4,u1+.4,-1.2,.1,back-.4,front+.6)

 // --- new wing --------------------------------------------------------------------
 const {from:A,to:Z,deep,floor:H,top:R}=WING,B=-4.61,C=-3.71,Dd=.98,E=3.67,Fb=10.93,G=12.2,I=15.29,K=24.3,L=26.33,N=29.9
 const p=(m,a,b,y0,y1,d0,d1)=>box(m,wing,a,b,y0,y1,d0,d1)
 const beam=.56,low=H-.92
 p(M.cast,B,Z,-1.2,.12,0,deep)
 p(M.light,A,Z,H-.26,H,.12,deep);p(M.light,B,Z,R-.26,R-.02,.12,deep)
 // Low wall and the closed yard behind it, up to the old hotel.
 p(M.wash,A,B,-.8,H,0,.32);p(M.cast,A,A+.3,-.8,H,.32,LINK-.3);p(M.light,A+.3,B+.4,H-.26,H-.02,deep,LINK-.6)
 p(M.cast,B,B+.3,H,H+.95,1.1,LINK-3)
 // Piers and wall panels on the front, columns inside.
 p(M.cast,B,C,-.8,R,-.06,.7);p(M.light,Dd,E-.5,-.8,R,-.02,.34);p(M.cast,E-.5,E,-.8,R,-.07,.6);p(M.cast,Dd-.02,Dd+.3,-.8,R,-.05,.5)
 for(const [a,b] of [[Fb,G],[I,I+.5],[I+4.2,I+4.7],[K,K+.45],[L,L+1.02],[N,N+.65]])p(M.cast,a,b,-.8,R,-.05,.55)
 for(const [a,b] of [[C,Dd],[E,Fb],[G,K],[K,Z]]){p(M.light,a,b,R-beam,R,0,.36);if(b<=K)p(a===C?M.wash:M.light,a,b,low,H+.1,-.03,.36)}
 for(const d of [5.4,10.6,deep-.3])for(const a of [-4.3,1.4,7.2,11.6,17.4,23.2,Z-.6])p(M.cast,a,a+.45,.1,R-.2,d,d+.45)
 for(const d of [5.4,10.6]){p(M.cast,B,Z,H-.62,H-.26,d+.05,d+.4);p(M.cast,B,Z,R-.6,R-.26,d+.05,d+.4)}
 // Inside: partition walls, and a rear wall whose gaps let the daylight through.
 p(M.wash,C+.1,-.9,H,R-.26,4.4,4.6);p(M.dark,-.9,1.4,H,R-.26,7.2,7.4);p(M.wash,C-.2,C,H,R-.26,.7,8)
 p(M.dark,C,2.2,.1,H-.26,6.6,6.8)
 for(const [a,b] of [[-4,2.6],[4.6,9.4],[10.6,16],[19,22.8],[25,Z-.3]]){p(M.wash,a,b,.1,H-.26,deep-.3,deep);p(M.wash,a+.8,b+.5,H,R-.26,deep-.3,deep)}
 p(M.wash,Z-.3,Z,H,R-.26,1.2,deep-.4)
 // Hollow brick between the piers. The first field has the long slot under the beam.
 const s0=7.39,s1=10.15,sb=R-beam-.72
 p(M.brick,E,s0,H+.1,R-beam,.07,.3);p(M.brick,s1,Fb,H+.1,R-beam,.07,.3);p(M.brick,s0,s1,H+.1,sb,.07,.3)
 p(M.brick,G,I,H+.1,R-beam,.07,.3);p(M.light,I+.5,I+4.2,H+.1,R-beam,.07,.3)
 p(M.brick,I+4.7,K,H+.1,R-beam-.9,.07,.3);p(M.brick,K-.8,K,-.4,H-.92,.07,.3);p(M.brick,L+1.02,N,-.4,H-.5,.07,.3)
 p(M.cast,K,Z+.9,H-.3,H,-.9,.4);p(M.cast,L,Z+.9,R-.3,R,-.9,.4)
 // Rails of the open bay.
 for(const y of [.22,.45,.68,.91])p(M.rail,C,Dd,H+.1+y,H+.17+y,.1,.13)
 for(const a of [C+.02,-1.4,Dd-.08])p(M.rail,a,a+.06,H+.1,H+1.1,.08,.15)
 // Park wing. The pale deck and dark opening on the aerial are a lightwell.
 // The number of columns and the depth below the deck are estimates.
 const edge=REAR.end,outer=REAR.back,inner=REAR.front
 const deck=(a,b,l,h,y)=>box(M.light,tower,a,b,y-.24,y,l,h)
 const seam=(u,f)=>{
  const [x,z]=wingPoint(-4.6,deep),[X,Zv]=wingPoint(Z,deep)
  const t=(u-u1)/(edge-u1)
  return F.point(u+(x+(X-x)*t-u)*f,inner+(z+(Zv-z)*t-inner)*f)
 }
 for(const y of [.11,H,R-.02]){
  // The skewed strip meets the beam of the street wing exactly.
  box(M.cast,seam,u1,edge,y-.24,y,0,1)
  deck(u1,edge,outer,outer+2.4,y)
  deck(u1,edge,inner-2,inner,y)
  deck(u1,6,outer+2.4,inner-2,y)
  if(y===R-.02){
   deck(21,edge,outer+2.4,outer+3,y)
   deck(21,edge,outer+4.9,inner-2,y)
   deck(21,22,outer+3,outer+4.9,y)
   deck(26.64,edge,outer+3,outer+4.9,y)
  }else deck(21,edge,outer+2.4,inner-2,y)
 }
 // Parapets have a contrasting cap, visible from the air.
 for(const [a,b,d] of [[u1,edge,outer],[6,21,outer+2.16],[6,21,inner-2]]){
  box(M.cast,tower,a,b,R-.02,R+.41,d,d+.23)
  box(M.wash,tower,a,b,R+.41,R+.47,d-.025,d+.255)
 }
 for(const a of [5.77,21,edge-.23])box(M.cast,tower,a,a+.23,R-.02,R+.4,outer+2.4,inner-2)
 for(let k=0;k<=8;k++){
  const x=u1+.23+k*(edge-u1-.46)/8
  for(const d of [outer+.23,inner-.23])box(M.cast,tower,x-.21,x+.21,-.55,R-.26,d-.21,d+.21)
  if(k===8)continue
  for(const y of [H,R-.02]){
   box(M.wash,tower,x+.21,x+4.78,y-.64,y-.24,outer+.06,outer+.42)
   if(k===0||k===6||k===3&&y===H)box(M.brick,tower,x+.21,x+4.78,y===H?.11:H,y-.64,outer+.1,outer+.31)
  }
  for(const d of [outer+.1,outer+.35])bar(tower,x,d,R+.4,.42+.1*(k%3))
 }
 for(let i=0;i<16;i++){
  const y=i*(R-H)/16
  box(M.light,tower,22+i*.29,22.29+i*.29,H-.22+y,H+y,outer+3,outer+4.9)
 }
 // Joints of the shuttering, water marks from the top edge and rust below the bars.
 const seed=i=>{const q=sin(i*127.1+3.7)*43758.5453;return q-floor(q)}
 let n=0
 function weather(a,b,y0,y1,d,step){
  for(let x=a+step;x<b-.1;x+=step)p(M.stain,x,x+.012,y0,y1,d-.004,d)
  for(let y=y1-1.22;y>y0+.2;y-=1.22)p(M.stain,a,b,y,y+.012,d-.004,d)
  for(let x=a+.05;x<b-.16;x+=.19+.3*seed(++n)){
   const h=(y1-y0)*(.16+.78*seed(++n)**1.6),w=min(b-x,.05+.2*seed(++n)),tone=seed(++n)
   p(tone<.62?M.stain:tone<.8?M.wash:M.light,x,x+w,y1-h,y1-.01,d-.003-.001*tone,d)
  }
 }
 weather(A,B,.2,H,0,1.22);weather(C,Dd,low,H+.1,-.03,2.4);weather(Dd+.3,E-.5,.2,H,-.02,1.1);weather(E,Fb,low,H+.1,-.03,2.4);weather(G,I,low,H+.1,-.03,2.4)
 for(const [a,b] of [[C,Dd],[E,Fb],[G,I]])weather(a,b,R-beam,R,0,2.4)
 for(const [x,w,y0,y1,d] of [[A+.62,.12,.4,H,-.005],[A+.8,.05,1.1,H,-.005],[B-.42,.2,.3,H,-.005],[B-.16,.1,1.6,H,-.005],[B+.3,.07,4.4,R,-.066],[Dd+.1,.09,.4,R,-.056],[E-.3,.12,.9,R-.2,-.076],[E+.35,.14,low+.1,H+.1,-.036]])p(M.rust,x,x+w,y0,y1,d-.003,d)
 // Starter bars. Height and lean differ, as left by the workers.
 for(const [a,b] of [[B+.1,C-.1],[Dd+.05,Dd+.45],[E-.55,E-.05],[Fb+.1,G-.1],[I,I+.45],[L+.1,L+.9]])
  for(let i=0;i<=5;i++)for(const d of [.08,.5])bar(wing,a+(b-a)*i/5,d,R-.03,.62+.24*seed(++n),(seed(++n)-.5)*.16)
 for(let i=0;i<30;i++)bar(wing,A+.1+i*.15,.16,H-.03,.75+.2*(seed(++n)>.86?1:.2*seed(++n)),(seed(++n)-.5)*.1,.005)
 for(let i=0;i<9;i++)bar(wing,A+.95+i*.05,.2,H-.03,.95+.25*seed(++n),(seed(++n)-.5)*.2)
 for(let k=0;k<4;k++)p(M.rail,A+1.2,B-.1,H+.16+k*.16,H+.166+k*.16,.155,.161)
 for(let k=0;k<4;k++)p(M.rail,Dd+.5,E-.6,R+.1+k*.12,R+.106+k*.12,.2,.206)
 for(let i=0;i<14;i++)bar(wing,Dd+.52+i*.115,.2,R-.03,.55,0,.004)
 // Netting on concrete posts. It sags between them and folds near the ground.
 const net={p:[],c:[],uv:[],i:[]},tone=new T.Color()
 for(let i=1,bay=0;i<FENCE.length;i++){
  const [a,b]=FENCE[i-1],[c,d]=FENCE[i],m=ceil(hypot(c-a,d-b)/3.4)
  for(let j=0;j<m;j++,bay++){
   const s=net.p.length/3,nx=26,ny=9,back=i===1?1:0
   for(let q=0;q<=nx;q++)for(let r=0;r<=ny;r++){
    const t=(j+q/nx)/m,h=r/ny,sag=sin(q/nx*PI),fold=sin(q*.95+bay*3.3+h*1.6)*.6+sin(q*2.1+bay*1.7-h*2.2)*.4,k=sag*(.1*sin(7*h+bay*2.1)+.13*fold*(1.15-h*.75))
    const [x,z]=wing(a+(c-a)*t+(back?0:k),b+(d-b)*t+(back?k:0))
    net.p.push(x,ground(x,z)+.05+h*(1.92-.34*sag*(.6+.4*sin(bay*4.7))),z)
    tone.setHex([0x3f6b52,0x48765c,0x385f4c][bay%3]).multiplyScalar(.82+.16*seed(bay*97+q)+.24*fold-.14*(r===ny)-.2*(1-h)**3);net.c.push(tone.r,tone.g,tone.b);net.uv.push(hypot(c-a,d-b)*t/.16,h*12)
   }
   for(let q=0;q<nx;q++)for(let r=0;r<ny;r++){const o=s+q*(ny+1)+r;net.i.push(o,o+ny+1,o+1,o+1,o+ny+1,o+ny+2)}
   const u=a+(c-a)*j/m,v=b+(d-b)*j/m,[x,z]=wing(u,v),y=ground(x,z)-high
   p(M.light,u-.06,u+.06,y-.2,y+2.12,v+.04,v+.16)
  }
 }
 bins.set(M.net,net)

 let triangles=0
 for(const [m,o] of bins){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(o.p,3))
  if(o.uv)g.setAttribute('uv',new T.Float32BufferAttribute(o.uv,2))
  if(o.c)g.setAttribute('color',new T.Float32BufferAttribute(o.c,3))
  if(o.n)g.setAttribute('normal',new T.Float32BufferAttribute(o.n,3))
  g.setIndex(o.i);if(!o.n)g.computeVertexNormals()
  g.computeBoundingSphere();triangles+=o.i.length/3
  const mesh=new T.Mesh(g,m);mesh.name='Hotel Konjuh / '+Object.keys(M).find(k=>M[k]===m)
  mesh.castShadow=![M.stain,M.rust,M.net].includes(m);mesh.receiveShadow=true;parent.add(mesh)
 }
 const rod=new T.InstancedMesh(new T.CylinderGeometry(1,1,1,12,1,true),new T.MeshStandardMaterial({color:0x5b3a2b,roughness:.9}),bars.length)
 const d=new T.Object3D()
 bars.forEach(([x,y,z,h,lean,r],i)=>{d.position.set(x+sin(lean)*h/2,y+h/2,z);d.rotation.set(0,0,-lean);d.scale.set(r,h,r);d.updateMatrix();rod.setMatrixAt(i,d.matrix)})
 rod.name='Hotel Konjuh / armatura';rod.computeBoundingSphere?.();parent.add(rod)
 return {triangles:triangles+bars.length*24,bars:bars.length}
}
