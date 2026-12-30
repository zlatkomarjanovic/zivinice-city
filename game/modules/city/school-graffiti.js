// Graffiti on the walls of the schools, painted here stroke by stroke. Place, size, colours and
// kind (wildstyle, fat bubble letters, quick tags) follow the drone film. The lettering is new:
// the real pieces belong to their writers, no photograph and no copied name is used.
const {sin,cos,PI,max,min,hypot}=Math
// Skeletons in a unit box, y runs down. a: arrow at the end of that stroke.
const G={
 'Ž':[[[.02,.2],[.96,.14],[.12,.82],[1,.8]],[[.3,-.2],[.52,-.06],[.8,-.24]]],
 I:[[[.3,.06],[.42,.5],[.28,.98]],[[.02,.1],[.64,.02]],[[.02,.94],[.66,1.02]]],
 V:[[[.0,.04],[.36,.98],[.62,.6],[.94,-.04]],[[.2,.1],[.5,.02]]],
 N:[[[.04,1.04],[.14,.06],[.72,.92],[.88,-.08]],[[-.08,.62],[.22,.5]]],
 C:[[[.96,.2],[.5,.0],[.08,.28],[.1,.76],[.54,1],[1.02,.8]]],
 G:[[[.94,.2],[.5,.0],[.08,.28],[.1,.78],[.52,1],[.96,.84],[.94,.52],[.5,.54]]],
 Z:[[[.02,.08],[.96,.02],[.1,.92],[1.02,.94]]],
 E:[[[.92,.04],[.16,.1],[.1,.94],[1,.92]],[[.16,.5],[.74,.44]]],
 S:[[[.94,.16],[.42,.0],[.1,.26],[.82,.62],[.7,.94],[.0,.88]]],
 K:[[[.12,.0],[.16,1.02]],[[.9,-.02],[.22,.52],[1.02,1.04]]],
 O:[[[.5,.0],[.08,.28],[.12,.78],[.52,1],[.9,.74],[.88,.24],[.5,.0]]],
 L:[[[.2,-.04],[.12,.92],[.94,.96]]],
 A:[[[.0,1.02],[.42,-.02],[.94,1.02]],[[.16,.64],[.82,.6]]],
 R:[[[.12,1.04],[.14,.02],[.78,.12],[.72,.48],[.2,.54],[.98,1.04]]],
 D:[[[.12,.02],[.14,.98],[.7,.88],[.9,.46],[.62,.08],[.06,.02]]],
 T:[[[-.04,.08],[.98,.02]],[[.5,.06],[.46,1.04]]],
 U:[[[.08,-.02],[.12,.78],[.5,1],[.86,.74],[.9,-.04]]]
}
const random=s=>()=>(s=(s*48271)%2147483647)/2147483647
function trace(c,p,round){
 c.beginPath();c.moveTo(...p[0])
 if(!round){for(const q of p.slice(1))c.lineTo(...q);return}
 for(let i=1;i<p.length-1;i++){const [a,b]=p[i],[u,v]=p[i+1];c.quadraticCurveTo(a,b,(a+u)/2,(b+v)/2)}
 c.lineTo(...p.at(-1))
}
// One word. box x,y,w,h in pixels. bubble draws fat round letters, otherwise sharp ones.
export function piece(c,word,{x,y,w,h,fill,line='#15161c',deep='#2a2450',glow='#f3f3ee',cloud='',bubble=false,weight=.17,seed=5,arrows=true}){
 const rnd=random(seed),n=word.length,step=w/(n+.12),lw=h*(bubble?weight*1.75:weight)
 const letters=[...word].map((ch,i)=>{
  const lx=x+step*(i+.08),ly=y+h*(.17+.06*sin(i*2.1+seed)),lh=h*(.7+.07*cos(i*1.7+seed)),tilt=(rnd()-.5)*.24,wide=step*(bubble?.84:1.06)
  return (G[ch]||G.I).map(s=>s.map(([a,b])=>[lx+a*wide+(.5-b)*lh*tilt,ly+b*lh+(a-.5)*lh*(rnd()*.05-.02)]))
 })
 c.save();c.lineJoin=bubble?'round':'miter';c.miterLimit=3;c.lineCap=bubble?'round':'butt'
 if(cloud){
  c.fillStyle=cloud
  for(let i=0;i<n*5;i++){const a=x+w*(i+.5)/(n*5),r=h*(.2+.09*rnd());c.beginPath();c.arc(a,y+h*(.32+.36*rnd()),r,0,7);c.fill();c.beginPath();c.arc(a,y+h*(i%2?.74:.24),r*.72,0,7);c.fill()}
 }
 const all=job=>letters.forEach((l,i)=>l.forEach(s=>job(s,i)))
 const stroke=(s,width,colour,dx=0,dy=0)=>{c.save();c.translate(dx,dy);c.lineWidth=width;c.strokeStyle=colour;trace(c,s,bubble);c.stroke();c.restore()}
 const head=(s,size,colour,out)=>{
  const [a,b]=s.at(-2),[u,v]=s.at(-1),l=hypot(u-a,v-b)||1,p=(u-a)/l,q=(v-b)/l
  c.beginPath();c.moveTo(u+p*size*1.25,v+q*size*1.25);c.lineTo(u-q*size,v+p*size);c.lineTo(u+q*size,v-p*size);c.closePath()
  c.fillStyle=colour;c.fill();if(out){c.lineWidth=out;c.strokeStyle=colour;c.stroke()}
 }
 const tip=i=>arrows&&!bubble&&(i%3===0||i===n-1)
 all(s=>stroke(s,lw+h*.1,glow))
 for(let k=9;k>0;k--){all(s=>stroke(s,lw+h*.03,deep,k*h*.0085,k*h*.009));if(!bubble)letters.forEach((l,i)=>tip(i)&&(c.save(),c.translate(k*h*.0085,k*h*.009),head(l[0],lw*.8,deep,h*.03),c.restore()))}
 letters.forEach((l,i)=>{
  l.forEach(s=>stroke(s,lw+h*.036,line));if(tip(i))head(l[0],lw*.8,line,h*.036)
  const g=c.createLinearGradient(0,y+h*.06,0,y+h*.95);fill[i%fill.length].forEach((q,k,o)=>g.addColorStop(k/(o.length-1),q))
  l.forEach(s=>stroke(s,lw,g));if(tip(i))head(l[0],lw*.8,g)
  // Cuts between the strokes, highlights on the upper left edge, a few spots.
  c.save();c.globalAlpha=.85
  for(const s of l)stroke(s,lw*(bubble?.1:.13),'#ffffff',-lw*.28,-lw*.28)
  c.globalAlpha=.5;for(const s of l)stroke(s,lw*.16,deep,lw*.3,lw*.3)
  c.globalAlpha=.8
  for(let k=0;k<4;k++){const s=l[0],p=s[1+Math.floor(rnd()*(s.length-1))];c.beginPath();c.arc(p[0]+(rnd()-.5)*lw*.7,p[1]+(rnd()-.5)*lw*.7,lw*(.05+.07*rnd()),0,7);c.fillStyle=k%2?'#ffffff':deep;c.fill()}
  c.restore()
 })
 c.restore()
}
export function tag(c,x,y,size,colour,seed=3){
 const rnd=random(seed);c.save();c.lineCap='round';c.lineJoin='round';c.strokeStyle=colour;c.lineWidth=size*.055;c.beginPath();c.moveTo(x,y)
 let a=x
 for(let i=0;i<9;i++){const b=a+size*(.12+.16*rnd());c.bezierCurveTo(a+size*.05,y-size*(.5+.4*rnd()),b-size*.16,y+size*(.3*rnd()),b,y-size*.18*rnd());a=b}
 c.bezierCurveTo(a+size*.3,y+size*.25,x+size*.6,y+size*.3,x-size*.05,y+size*.2);c.stroke();c.restore()
}
// Sun, rain and flaked plaster: small holes and a chalky veil.
function weather(c,w,h,seed,holes=500){
 const rnd=random(seed);c.save();c.globalCompositeOperation='destination-out'
 for(let i=0;i<holes;i++){c.globalAlpha=.35+.65*rnd();c.beginPath();c.arc(rnd()*w,rnd()*h,.5+2.1*rnd()**3,0,7);c.fill()}
 for(let i=0;i<holes/22;i++){c.globalAlpha=.5;c.beginPath();c.ellipse(rnd()*w,h*(.72+.28*rnd()),3+12*rnd(),2+4*rnd(),rnd()*3,0,7);c.fill()}
 c.globalCompositeOperation='source-atop';c.globalAlpha=.13;c.fillStyle='#b9b0a8';c.fillRect(0,0,w,h)
 for(let i=0;i<60;i++){c.globalAlpha=.05;c.fillRect(rnd()*w,0,2+9*rnd(),h)}
 c.restore()
}
const silver=['#f4f6f7','#dfe6ee','#9fc0de','#4d79b4'],violet=['#f1edf6','#cdbfe4','#8f6fc0','#5a3f97'],magenta=['#f7e9f1','#e3a9cf','#b1539a','#5b3a8c'],ice=['#ffffff','#cfe3ef','#7fb0d4']
export const works={
 // gym wall towards the yard: silver letters, blue to violet and magenta towards the parking
 gym:{size:[2048,352],draw(c){
  tag(c,40,70,120,'#5a4c86',11);tag(c,1720,54,150,'#7a3f7c',5)
  piece(c,'ŽIVINICE',{x:26,y:22,w:1990,h:316,fill:[silver,ice,silver,violet,silver,ice,violet,magenta],line:'#1c2342',deep:'#3b4a94',glow:'#e8ebee',weight:.165,seed:7})
  c.fillStyle='#d1589f';for(let i=0;i<26;i++){c.globalAlpha=.7;c.beginPath();c.arc(1500+520*((i*37)%26)/26,40+(i*83)%290,3+(i%5)*2,0,7);c.fill()}c.globalAlpha=1
 }},
 // short wall beside it: green bubble letters
 link:{size:[768,384],draw(c){piece(c,'ZVK',{x:36,y:46,w:690,h:300,fill:[['#a7e3b8','#46b877','#1d7f55']],line:'#1a1322',deep:'#4b2a68',glow:'#0f0d14',bubble:true,weight:.17,seed:9})}},
 // end wall of the L wing by the gate: dark wildstyle, then green to yellow bubble letters
 wing:{size:[2048,304],draw(c){
  piece(c,'SKOLA',{x:20,y:14,w:1010,h:272,fill:[['#c9a5a6','#8b4c52','#4b2630'],['#c4ccd2','#7d8890','#3b4148'],['#cfe4ee','#86b4cc','#4a6f8c']],line:'#130f14',deep:'#30171f',glow:'#a9c9d9',weight:.17,seed:13})
  piece(c,'DRUG',{x:1080,y:26,w:930,h:250,fill:[['#1f9a63','#5fc46a','#e6df4a','#f0e23f']],line:'#0c0f10',deep:'#101318',glow:'#111417',cloud:'#4d8fc8',bubble:true,weight:.18,seed:21})
 }},
 // quick marks on the court side
 marks:{size:[1024,256],draw(c){tag(c,40,120,190,'#2d6f4c',17);tag(c,430,170,150,'#27282d',23);tag(c,760,110,180,'#7c3340',31)}},
 // four white panels of the workshop hall of the secondary school
 hall:{size:[2048,256],draw(c){
  piece(c,'MSS',{x:30,y:22,w:430,h:210,fill:[['#e9e9e6','#a9abb0','#55585f']],line:'#17181b',deep:'#23242a',glow:'#d9d9d6',seed:3})
  piece(c,'RAD',{x:560,y:24,w:400,h:206,fill:[['#e4e5e7','#9fa3aa','#4d5159']],line:'#111215',deep:'#2b2d33',glow:'#cfd0d2',seed:15})
  piece(c,'TOK',{x:1070,y:18,w:440,h:220,fill:[['#e78bb2','#b15fc0','#3a64b8'],['#b8e06a','#4fb06b','#1f7f72'],['#f3d451','#e4913b','#b9473a']],line:'#101116',deep:'#2b1f55',glow:'#eef0ee',cloud:'#7fc6a4',seed:27})
  c.fillStyle='#e9c93c';c.beginPath();c.moveTo(1770,26);c.lineTo(1930,226);c.lineTo(1610,226);c.closePath();c.fill();c.lineWidth=12;c.strokeStyle='#16171a';c.stroke()
  c.fillStyle='#16171a';c.beginPath();c.arc(1770,150,34,0,7);c.fill();c.fillRect(1745,176,50,26);c.fillStyle='#e9c93c';for(const x of [1756,1784]){c.beginPath();c.arc(x,148,9,0,7);c.fill()}
 }}
}
const made=new WeakMap()
export function graffiti(T,name){
 let store=made.get(T);if(!store)made.set(T,store={})
 if(store[name])return store[name]
 const {size:[w,h],draw}=works[name],m=new T.MeshStandardMaterial({roughness:.86,transparent:true,alphaTest:.06,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})
 m.name='grafit '+name
 if(typeof document!=='undefined'){
  const cv=document.createElement('canvas');cv.width=w;cv.height=h
  const c=cv.getContext('2d')
  if(c?.createLinearGradient&&c.quadraticCurveTo&&c.arc){draw(c);weather(c,w,h,w+h+name.length*977)}
  m.map=new T.CanvasTexture(cv);m.map.colorSpace=T.SRGBColorSpace;m.map.anisotropy=8
 }
 return store[name]=m
}
// A painted field on a wall: corners low left, low right seen from outside, height, all world.
export function sprayed(city,parent,name,a,b,high,[nx,nz],{off=.014,cols=1}={}){
 const {T}=city,p=[],u=[],n=[],o=[nx*off,nz*off]
 for(let i=0;i<cols;i++){
  const A=a.map((v,k)=>v+(b[k]-v)*i/cols),B=a.map((v,k)=>v+(b[k]-v)*(i+1)/cols),s=i/cols,t=(i+1)/cols
  for(const [q,e,x,y] of [[A,0,s,0],[B,0,t,0],[B,1,t,1],[A,0,s,0],[B,1,t,1],[A,1,s,1]]){p.push(q[0]+o[0],q[1]+e*high,q[2]+o[1]);u.push(x,y);n.push(nx,0,nz)}
 }
 const g=new T.BufferGeometry()
 for(const [k,v,s] of [['position',p,3],['normal',n,3],['uv',u,2]])g.setAttribute(k,new T.Float32BufferAttribute(v,s))
 const mesh=new T.Mesh(g,graffiti(T,name));mesh.name='grafit · '+name;mesh.receiveShadow=true;mesh.renderOrder=1;parent.add(mesh)
 return mesh
}
