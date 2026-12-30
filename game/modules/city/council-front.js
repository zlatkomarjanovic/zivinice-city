// Street side of the ground floor of Gradska uprava, read window by window from
// the walk film (seconds 368 to 405), and the few prints of the house. x runs
// along the street to the south, z to the road, 0 is the face of the wall.
const cells={foil:[0,0,256,560],wide:[264,0,256,360],board:[528,0,400,560],plate:[264,368,256,130],sala:[528,568,400,300],notice:[0,568,300,220],white:[960,960,48,48]}
const SIZE=1024
export function councilPrints(T){
 const at=name=>{const [x,y,w,h]=cells[name],a=(x+2)/SIZE,b=1-(y+h-2)/SIZE,c=(x+w-2)/SIZE,d=1-(y+2)/SIZE;return [[a,b],[c,b],[c,d],[a,d]]}
 const marks=new Map()
 // Four corners from the lower left, counter-clockwise for the reader.
 function put(m,name,a,b,c,d,tint=0xffffff){
  if(!marks.has(m))marks.set(m,new Set())
  for(let i=0;i<4;i++)marks.get(m).add(m.p.length/3+i)
  m.quad(a,b,c,d,tint,null,at(name))
 }
 // Everything else in the layer is plain colour: one white spot of the picture.
 function plain(m){
  const keep=marks.get(m)||new Set(),[x,y,w,h]=cells.white,u=(x+w/2)/SIZE,v=1-(y+h/2)/SIZE
  for(let i=0;i<m.uv.length/2;i++)if(!keep.has(i)){m.uv[i*2]=u;m.uv[i*2+1]=v}
 }
 let map=null
 if(typeof document!=='undefined'){
  const c=document.createElement('canvas');c.width=c.height=SIZE
  const g=c.getContext('2d')
  const cell=(name,fn)=>{const [x,y,w,h]=cells[name];g.save();g.beginPath();g.rect(x,y,w,h);g.clip();g.translate(x,y);g.textAlign='center';g.textBaseline='middle';fn(w,h);g.restore()}
  const fill=(s,w,h)=>{g.fillStyle=s;g.fillRect(0,0,w,h)}
  fill('#fff',SIZE,SIZE)
  // Navy above, bright blue at the bottom. The crest is only a yellow blot in the
  // film, so it stays one.
  const foil=(w,h,text)=>{
   for(let y=0;y<h;y+=4){const t=y/h,k=Math.max(0,Math.min(1,(t-.6)/.26));fill(`rgb(${20+11*k|0},${26+62*k|0},${48+132*k|0})`,0,0);g.fillRect(0,y,w,4)}
   g.fillStyle='#8f7f35';g.beginPath();g.ellipse(w*.5,h*.2,15,18,0,0,7);g.fill();g.fillStyle='#2b356a';g.beginPath();g.ellipse(w*.5,h*.2,8,10,0,0,7);g.fill()
   g.fillStyle='#f2dc2a';g.font='bold 30px Arial';g.fillText('GRAD ŽIVINICE',w*.5,h*text,w-14)
  }
  cell('foil',(w,h)=>foil(w,h,.885));cell('wide',(w,h)=>foil(w,h,.86))
  cell('board',(w,h)=>{
   fill('#eef0f0',w,h);g.strokeStyle='#8fa2b8';g.lineWidth=4;g.strokeRect(16,16,w-32,h-32)
   // Lines of small type and a blue drawing, not readable at any second.
   for(let i=0;i<13;i++){g.fillStyle='#7f94b4';const l=.5+.35*Math.abs(Math.sin(i*2.7));g.fillRect(w*(.5-l*.4),110+i*30,w*l*.8,7)}
   g.fillStyle='#5b8fc4';g.beginPath();g.ellipse(w*.5,300,96,44,0,0,7);g.fill();g.fillStyle='#b9d2e4';g.beginPath();g.ellipse(w*.42,292,44,18,0,0,7);g.fill()
   g.fillStyle='#5b8fc4';g.beginPath();g.ellipse(w*.5,66,34,24,0,0,7);g.fill();g.fillStyle='#6d86ac';g.fillRect(w*.3,h-64,w*.4,14)
  })
  cell('plate',(w,h)=>{fill('#1d4aa5',w,h);g.strokeStyle='#e9eef7';g.lineWidth=4;g.strokeRect(5,5,w-10,h-10);g.fillStyle='#fff';g.font='bold 34px Arial';g.fillText('ul. Alije',w*.5,h*.32,w-24);g.fillText('Izetbegovića',w*.5,h*.68,w-24)})
  cell('sala',(w,h)=>{fill('#eceeec',w,h);g.fillStyle='#2f6fb5';g.fillRect(0,0,w,42);g.fillStyle='#3a3d42';g.font='bold 62px Arial';g.fillText('ŠALTER',w*.5,h*.4);g.fillText('SALA',w*.5,h*.64);g.fillRect(w*.24,h*.84,w*.44,12);g.beginPath();g.moveTo(w*.8,h*.86);g.lineTo(w*.67,h*.77);g.lineTo(w*.67,h*.95);g.fill()})
  cell('notice',(w,h)=>{fill('#8d9795',w,h);for(const [x,y,a,b] of [[24,26,50,70],[86,30,46,62],[24,112,60,80],[176,24,54,74],[240,40,40,56],[180,116,52,70]]){g.fillStyle='#e6e7e2';g.fillRect(x,y,a,b)}})
  map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 }
 return {put,plain,map}
}
const salmon=0xd48a6c,worn=0xc3b196,frame=0xe6e5df
export function streetFront({box,rod,layer,D,world,gap,iron,steel,clay,basecoat,ac,prints}){
 const low=-.54,top=3.38,sill=1.235,head=2.675
 // [centre, width, kind, lower edge, upper edge]
 const north=[[-7.75,2.35,'bulge'],[-14.2,1.62,'bars'],[-17.2,1.5,'bars'],[-20.4,1.25,'bars'],[-23.6,1.25,'bars'],[-26.9,1.25,'bars']]
 const south=[[10.75,1.25,'foil'],[13.35,1.5,'milky'],[16.05,1.6,'milky'],[18.8,1.85,'milky'],[21.6,2.1,'milky'],[25.228,1.96,'niche',.753,2.98],[28.05,2.25,'milky']]
 const panel=[[7.35,2.35,'foil']]
 const wall=(a,b,list,colour,id)=>{
  const m=layer(id),face=(x0,x1,y0,y1)=>{if(x1-x0>.002&&y1-y0>.002)for(let n=Math.ceil((x1-x0)/2.4),i=0;i<n;i++){const p=x0+(x1-x0)*i/n,q=x0+(x1-x0)*(i+1)/n;m.quad([p,y0,0],[q,y0,0],[q,y1,0],[p,y1,0],colour)}}
  let x=a
  for(const [u,w,kind,y0=sill,y1=head] of list.slice().sort((p,q)=>p[0]-q[0])){
   const l=u-w/2,r=u+w/2,d=kind==='niche'?-.86:-.15,c=kind==='niche'?salmon:colour
   face(x,l,low,top);face(l,r,low,y0);face(l,r,y1,top);x=r
   m.quad([l,y0,0],[l,y0,d],[l,y1,d],[l,y1,0],c,[1,0,0]);m.quad([r,y0,0],[r,y1,0],[r,y1,d],[r,y0,d],c,[-1,0,0])
   m.quad([l,y1,0],[l,y1,d],[r,y1,d],[r,y1,0],c,[0,-1,0]);m.quad([l,y0,0],[r,y0,0],[r,y0,d],[l,y0,d],c,[0,1,0])
   if(kind==='niche')niche(u,w,y0,y1,d);else opening(u,w,y0,y1,kind)
  }
  face(x,b,low,top)
  // The ends of the cavity behind this wall.
  for(const [e,n] of [[a,-1],[b,1]])m.quad([e,low,0],[e,low,-.96],[e,top,-.96],[e,top,0],colour,[n,0,0])
  // Dark red foot, and the white plaster that shows where the paint has gone.
  if(colour!==clay)return
  let p=a+.01
  for(const [u,w,kind] of [...list.filter(q=>q[2]==='niche'),[b+.98,1.96]]){box((p+u-w/2)/2,low-.02,.008,u-w/2-p,.96,.026,basecoat,'wall');p=u+w/2}
  const q=layer('print')
  for(let u=a+.5;u<b-.6;u+=1.15){
   const k=Math.abs(Math.sin(u*12.9898)*43758.5453)%1
   if(k<.35||list.some(([c,w,kind])=>kind==='niche'&&Math.abs(c-u)<w/2+.4))continue
   const w=.35+1.3*((k*13)%1),h=.03+.075*((k*7)%1),n=5+Math.floor(k*4)
   // Torn upper edge: strips of different height side by side.
   for(let i=0;i<n;i++){const y=j=>.415+h*Math.sin(Math.PI*Math.min(.97,Math.max(.03,j/n)))*(.55+.45*Math.sin(j*2.7+k*40)),x=j=>u-w/2+w*j/n;q.quad([x(i),.41,.006],[x(i+1),.41,.006],[x(i+1),y(i+1),.006],[x(i),y(i),.006],0xd9d0c3,[0,0,1])}
  }
 }
 function opening(u,w,y0,y1,kind){
  const l=u-w/2,h=y1-y0,z=-.13,t=.062,three=w>2.2&&kind!=='milky',n=three?3:2,m=layer('print')
  // Daylight does not reach far: a room wall half a metre behind the pane.
  m.quad([l,y0,-.62],[l+w,y0,-.62],[l+w,y1,-.62],[l,y1,-.62],0x3d4142);m.quad([l,y0,-.62],[l,y0,-.15],[l,y1,-.15],[l,y1,-.62],0x6a665f,[1,0,0]);m.quad([l+w,y0,-.62],[l+w,y1,-.62],[l+w,y1,-.15],[l+w,y0,-.15],0x6a665f,[-1,0,0])
  m.quad([l,y0,-.62],[l,y0,-.15],[l+w,y0,-.15],[l+w,y0,-.62],0x777069,[0,1,0]);m.quad([l,y1,-.15],[l,y1,-.62],[l+w,y1,-.62],[l+w,y1,-.15],0x8d8a83,[0,-1,0])
  for(const e of [-1,1]){box(u+e*(w-t)/2,y0,z,t,h,.07,frame);box(u,e<0?y0:y1-t,z,w,t,.07,frame)}
  for(let i=1;i<n;i++)box(l+w*i/n,y0,z+.003,.085,h,.07,frame)
  box(u,y0+h*.68,z+.002,w,.055,.068,frame)
  for(let i=0;i<n;i++){
   const a=l+w*i/n+.045,b=l+w*(i+1)/n-.045,c=y0+t,d=y0+h*.68,e=d+.055,f=y1-t
   if(kind==='foil'){prints.put(m,'wide',[a,c,z+.006],[b,c,z+.006],[b,d,z+.006],[a,d,z+.006]);m.quad([a,e,z+.006],[b,e,z+.006],[b,f,z+.006],[a,f,z+.006],0x1c2342)}
   else{
    if(kind==='milky')m.quad([a,c,z+.004],[b,c,z+.004],[b,d,z+.004],[a,d,z+.004],0xb7c2bd)
    const g=layer('pane');for(const [p,q] of [[c,d],[e,f]])if(kind!=='milky'||p===e)g.quad([a,p,z+.01],[b,p,z+.01],[b,q,z+.01],[a,q,z+.01],0x5a6d74)
    if(kind!=='milky'&&(i+Math.round(u))%2)m.quad([a,c+.25,z-.05],[b,c+.25,z-.05],[b,f,z-.05],[a,f,z-.05],0xb9b4a8)
   }
  }
  // Sheet sill with a turned edge.
  box(u,y0-.03,-.045,w+.08,.03,.21,0xb7b2a6);box(u,y0-.055,.055,w+.08,.03,.012,0xa49e92,'fine')
  if(kind!=='bars'&&kind!=='bulge')return
  const k=Math.round(w/.105),fine=layer('fine'),bend=[[y0+.42,.045],[y0+.2,.17],[y0+.06,.18],[y0-.03,.045]]
  for(let i=0;i<=k;i++){
   const x=l+.02+(w-.04)*i/k
   box(x,y0+.42,.045,.013,h-.44,.013,iron,'fine')
   for(let j=0;j<3;j++){const [p,a]=bend[j],[q,b]=bend[j+1];for(const e of [-1,1])fine.quad([x+e*.0065,p,a],[x+e*.0065,q,b],[x+e*.0065,q,b-.014],[x+e*.0065,p,a-.014],iron);fine.quad([x-.0065,p,a],[x+.0065,p,a],[x+.0065,q,b],[x-.0065,q,b],iron)}
  }
  for(const y of [y1-.05,y0+.44,y0-.03])box(u,y,.045,w+.05,.022,.022,iron,'fine')
  box(u,y0+.13,.172,w,.018,.018,iron,'fine')
  for(const e of [-1,1])for(const y of [y1-.05,y0+.44])box(u+e*(w/2+.01),y,.02,.03,.03,.06,iron,'fine')
 }
 // Service entrance: a deep darker niche with a door, a cable box beside it and
 // two worn light steps in front.
 function niche(u,w,y0,y1,d){
  const m=layer('wall');m.quad([u-w/2,y0,d],[u+w/2,y0,d],[u+w/2,y1,d],[u-w/2,y1,d],salmon)
  const x=u+.36;box(x,y0,d+.03,1.06,2.1,.09,0x8f8478);box(x,y0+.05,d+.075,.92,1.98,.03,0x6f655c);box(x,y0+1.12,d+.1,.68,.72,.02,0x3c4244,'glass');box(x-.38,y0+.98,d+.13,.03,.16,.05,steel,'fine')
  box(u-.62,y0+.16,d+.09,.42,.72,.16,0xd9977a,'wall')
  box(u,.36,.64,1.96,.24,1.22,worn,'print');box(u,.60,.447,1.96,.153,.87,worn,'print');box(u,-.2,.64,1.96,.56,1.22,worn,'print')
 }
 wall(-30.4,-5.16,north,clay,'wall');wall(5.16,gap,panel,0xdcdcd8,'panel');wall(gap,30.4,south,clay,'wall')
 // Joints of the bare panels and the narrow window above them.
 {
  const m=layer('panel');box((5.2+gap)/2,3.36,.02,gap-5.2,6.77,.06,0xdcdcd8,'panel')
  for(let x=5.95;x<gap-.2;x+=.8)box(x,-.1,.056,.014,10.1,.008,0x9ea1a0,'fine')
  for(const y of [4.75,7.95]){box(7.35,y,.07,1.5,1.5,.05,frame);box(7.35,y+.06,.1,1.38,1.38,.02,0x4c6273,'glass');box(7.35,y+.06,.115,.07,1.38,.03,frame)}
 }
 // Things on the wall between the windows.
 const p=layer('print')
 box(-10.35,1.32,.02,1.06,1.46,.05,0xb9bdbd);prints.put(p,'board',[-10.85,1.35,.048],[-9.85,1.35,.048],[-9.85,2.75,.048],[-10.85,2.75,.048])
 for(const y of [.62,1.28]){box(-11.85,y,.1,.42,.6,.2,0xc9bb98,'print');box(-11.85,y+.05,.203,.34,.5,.008,0xd6caa9,'print');box(-11.85,y+.4,.21,.16,.1,.006,0x4a4b48,'fine')}
 box(-11.85,1.88,.03,.05,1.5,.04,0xd2c5a6,'print');p.quad([-12.15,.42,.007],[-11.6,.42,.007],[-11.62,1.2,.007],[-12.1,1.1,.007],0xd9d0c2,[0,0,1])
 box(-5.98,1.98,.02,.6,.32,.03,0x1d4aa5,'print');prints.put(p,'plate',[-6.27,1.99,.037],[-5.69,1.99,.037],[-5.69,2.29,.037],[-6.27,2.29,.037])
 box(-5.98,1.78,.02,.26,.17,.03,0x1d4aa5,'print')
 box(26.72,1.3,.14,.42,.36,.27,0xe0b426,'print');box(26.72,1.66,.14,.46,.05,.31,0xc99b1e,'print');box(26.72,1.57,.28,.28,.03,.008,0x3b3320,'fine');box(26.72,1.05,.05,.08,.25,.05,0xc99b1e,'print')
 for(const [u,y] of [[22.95,2.74],[23.95,2.78],[-6.35,2.76]])ac(u,y)
 for(const u of [-5.32,gap+.12]){rod([u,.12,.09],[u,3.3,.09],.055,0x4a3a33,'metal');for(const y of [.7,2,3])box(u,y,.07,.15,.04,.12,0x4a3a33,'fine')}
 // Counter hall sign, square to the wall at the south corner.
 box(29.75,2.58,.6,.1,.68,.92,0xdfe1de,'print');box(29.75,3.0,.08,.05,.05,.16,steel,'fine')
 prints.put(p,'sala',[29.803,2.6,1.04],[29.803,2.6,.16],[29.803,3.24,.16],[29.803,3.24,1.04]);prints.put(p,'sala',[29.697,2.6,.16],[29.697,2.6,1.04],[29.697,3.24,1.04],[29.697,3.24,.16])
 // Notice cabinet around the corner, white with a small blue roof.
 box(30.5,1.02,-2.2,.16,1.42,1.62,0xe2e2dc);prints.put(p,'notice',[30.585,1.1,-1.46],[30.585,1.1,-2.94],[30.585,2.36,-2.94],[30.585,2.36,-1.46])
 box(30.59,1.05,-2.2,.03,1.36,.07,0xe2e2dc);for(const y of [1.05,2.36])box(30.59,y,-2.2,.03,.06,1.56,0xe2e2dc);box(30.56,2.46,-2.2,.36,.05,1.8,0x3b7f9b)
}
