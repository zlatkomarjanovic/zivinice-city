// The round map at the bottom left: the town as a small tilted model. Houses stand on their
// real footprints (D.blocks) with their mapped heights (hud-heights.js), streets, paths, rails
// and water come from D.roads. Drawn on a WebGL picture of its own of some 300 px, what
// belongs on top (arrow, pins, people) on a flat canvas above it.
//
//   const map=createMap({lanes,blocks,triangulate,retired})   builds itself in small slices
//   map.setWay(way)                   the yellow line, hud-route.js, null takes it away
//   map.draw({x,z,view,heading,range,palette,marks,time,s})
//       view: compass heading that points up, range: metres from the player to the upper rim
//       marks: [{x,z,kind,rim,yaw,text}], kinds: pin, player, place, car
//   map.canvas, map.over              the two canvases, the owner puts them into the page
import {HEIGHTS} from './hud-heights.js'
const {sin,cos,min,max,abs,hypot,floor,atan2,PI,tan,round}=Math
const CELL=250,COLS=34,ROWS=26,X0=-4250,Z0=-3250
const VS=`attribute vec3 p;attribute vec4 q;uniform mat4 m;uniform vec4 o;uniform vec2 light;uniform float tall,time;
uniform vec3 tone[9];varying vec3 col;varying float deep;varying float glow;
void main(){vec2 d=p.xz-o.xy;vec3 l=vec3(d.x*o.w+d.y*o.z,p.y*tall,d.x*o.z-d.y*o.w);
 gl_Position=m*vec4(l,1.);deep=l.z;glow=0.;float k=q.w*255.;
 if(k<.5){vec2 n=(q.xy*2.-1.);float up=1.-step(.2,length(n));vec2 ln=vec2(n.x*o.w+n.y*o.z,n.x*o.z-n.y*o.w);
  float f=clamp(dot(ln,light)*.5+.5,0.,1.);col=mix(mix(tone[1],tone[2],f*f*(3.-2.*f)),tone[0]*(.9+.2*q.z),up);
  if(up<.5){col*=.72+.28*smoothstep(0.,9.,p.y*tall);glow=step(.72,q.z)*(1.-smoothstep(2.,9.,p.y*tall));}
 }else{int i=int(k+.5);col=i==1?tone[3]:i==2?tone[4]:i==3?tone[5]:i==4?tone[6]:tone[7];}
}`
// The same precision as above: a uniform that both halves read must agree, or nothing links.
const FS=`precision highp float;varying vec3 col;varying float deep;varying float glow;uniform vec3 tone[9];uniform vec4 far;uniform float lamp;
void main(){float f=smoothstep(far.x,far.y,deep);vec3 c=col+vec3(1.,.66,.3)*glow*lamp;gl_FragColor=vec4(mix(c,tone[8],f*far.z),1.);}`
const WVS=`attribute vec4 p;attribute float s;uniform mat4 m;uniform vec4 o;uniform float wide,lift;varying float at;
void main(){vec2 d=p.xy+p.zw*wide-o.xy;at=s;gl_Position=m*vec4(d.x*o.w+d.y*o.z,lift,d.x*o.z-d.y*o.w,1.);}`
const WFS=`precision highp float;varying float at;uniform float from;uniform vec4 tint;void main(){if(at<from)discard;gl_FragColor=vec4(tint.rgb*tint.a,tint.a);}`
// Straight matrices, column by column.
const times=(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+r]*b[c*4+k];o[c*4+r]=s}return o}
export function lens(range){
 // Local axes: x right, y up, z ahead. The eye stands behind and above the player.
 const tilt=.86,fov=.62,D=range*1.92,ahead=range*.4,ex=0,ey=D*sin(tilt),ez=ahead-D*cos(tilt)
 const f=1/tan(fov/2),n=D*.2,F=D*6,P=new Float32Array([f,0,0,0, 0,f,0,0, 0,0,-(F+n)/(F-n),-1, 0,0,-2*F*n/(F-n),0])
 const s=sin(tilt),c=cos(tilt)
 // Rows: right (1,0,0), up (0,c,s), back (0,s,-c)
 const V=new Float32Array([1,0,0,0, 0,c,s,0, 0,s,-c,0, -ex,-(c*ey+s*ez),-(s*ey-c*ez),1])
 return times(P,V)
}
export const heightOf=(()=>{let t=null;return i=>{t??=typeof atob==='function'?Uint8Array.from(atob(HEIGHTS),c=>c.charCodeAt(0)):new Uint8Array(Buffer.from(HEIGHTS,'base64'));return i<t.length?t[i]/4:5}})()
// Later parts of the game take houses out of D.blocks. The heights are in the order of the
// file, so every row gets its number while the list is still whole.
export function numbered(blocks){
 const rows=new WeakMap(),ids=new Map();blocks.forEach((b,i)=>{rows.set(b,i);ids.set(b[1],i)})
 return row=>{const i=rows.get(row)??ids.get(row[1]);return i===undefined?6:heightOf(i)}
}
const kindOf=(k,w)=>k==='river'?5:k==='rail'?4:k==='path'?1:w>=6.4?3:2
// One list of vertices for every cell and layer. layer 0 houses, 1 to 5 flat things.
export function* buildTown({lanes,blocks,triangulate,retired=()=>false,height=(row,i)=>heightOf(i)}){
 const lists=Array.from({length:6},()=>new Map())
 // Pack each vertex once. Concatenate packed cells in row order at the end.
 let row=null,total=0
 function select(layer,x,z){
  const c=max(0,min(COLS-1,floor((x-X0)/CELL)))+COLS*max(0,min(ROWS-1,floor((z-Z0)/CELL)))
  row=lists[layer].get(c)
  if(!row)lists[layer].set(c,row={n:0,x0:Infinity,x1:-Infinity,z0:Infinity,z1:-Infinity,top:0,bytes:null,f:null})
 }
 function put(x,y,z,r,g,b,k){
  if(!row.bytes||row.n*16===row.bytes.length){
   const buf=new Uint8Array(row.n?row.n*32:768)
   if(row.bytes)buf.set(row.bytes)
   row.bytes=buf;row.f=new Float32Array(buf.buffer)
  }
  const at=row.n++,u=at*4,v=at*16
  row.f[u]=x;row.f[u+1]=y;row.f[u+2]=z
  row.bytes[v+12]=r;row.bytes[v+13]=g;row.bytes[v+14]=b;row.bytes[v+15]=k
  row.x0=min(row.x0,x);row.x1=max(row.x1,x);row.z0=min(row.z0,z);row.z1=max(row.z1,z);row.top=max(row.top,y)
  total++
 }
 const ring=Array.from({length:7},(_,i)=>[cos(i*PI/3),sin(i*PI/3)])
 let n=0
 for(const row of lanes){
  if(!row)continue
  const [k,w0,p]=row,kind=kindOf(k,w0),w=(k==='rail'?2.4:k==='path'?max(1.8,w0):k==='river'?max(6,w0):w0+.8)/2
  for(let i=0;i<p.length;i++){
   const [x,z]=p[i];select(kind,x,z)
   if(i){
    const [a,b]=p[i-1],L=hypot(x-a,z-b);if(L<.01)continue
    const u=-(z-b)/L*w,v=(x-a)/L*w
    put(a+u,0,b+v,0,0,0,kind);put(a-u,0,b-v,0,0,0,kind);put(x+u,0,z+v,0,0,0,kind)
    put(x+u,0,z+v,0,0,0,kind);put(a-u,0,b-v,0,0,0,kind);put(x-u,0,z-v,0,0,0,kind)
   }
   for(let j=0;j<6;j++){
    put(x,0,z,0,0,0,kind)
    put(x+w*ring[j][0],0,z+w*ring[j][1],0,0,0,kind)
    put(x+w*ring[j+1][0],0,z+w*ring[j+1][1],0,0,0,kind)
   }
  }
  if(++n%60===0)yield
 }
 for(const [i,row] of blocks.entries()){
  const [p,id]=row
  if(p.length<3||retired(id))continue
  select(0,p[0][0],p[0][1])
  const h=height(row,i),r=(i*7919+floor(p[0][0]*13))&255;let turn=0
  for(let j=0;j<p.length;j++){const a=p[j],b=p[(j+1)%p.length];turn+=a[0]*b[1]-b[0]*a[1]}
  const sign=turn>0?1:-1
  for(let j=0;j<p.length;j++){
   const [a,b]=p[j],[c,d]=p[(j+1)%p.length],L=hypot(c-a,d-b);if(L<.05)continue
   const u=round(((d-b)/L*sign*.5+.5)*255),v=round((-(c-a)/L*sign*.5+.5)*255)
   put(a,0,b,u,v,r,0);put(c,0,d,u,v,r,0);put(a,h,b,u,v,r,0)
   put(a,h,b,u,v,r,0);put(c,0,d,u,v,r,0);put(c,h,d,u,v,r,0)
  }
  try{for(const f of triangulate(p))for(const k of f)put(p[k][0],h,p[k][1],128,128,r,0)}catch{}
  if(++n%120===0)yield
 }
 // Side by side in one buffer: float x y z and four bytes.
 const data=new ArrayBuffer(total*16),b=new Uint8Array(data),index=lists.map(()=>new Map());let at=0
 for(const [layer,l] of lists.entries())for(const [c,v] of [...l].sort((a,b)=>a[0]-b[0])){
  if(!v.n)continue
  const {x0,x1,z0,z1,top}=v,from=at
  b.set(v.bytes.subarray(0,v.n*16),at*16);at+=v.n
  v.f=v.bytes=null
  // A street may cross several cells. Bound the actual vertices, including roofs.
  index[layer].set(c,[from,at-from,(x0+x1)/2,(z0+z1)/2,(x1-x0)/2,(z1-z0)/2,top/2])
  if(at-from>=40000||Math.floor(at/40000)!==Math.floor(from/40000))yield
 }
 return {data,index,count:total}
}
// Project an enclosing box onto the same clip planes as the vertex shader.
const TALL=1.45
export function inRadar(q,m,o){
 const x=q[2]-o[0],z=q[3]-o[1],a=o[2],b=o[3],h=q[6]*TALL
 const r=x*b+z*a,f=x*a-z*b,dr=q[4]*abs(b)+q[5]*abs(a),df=q[4]*abs(a)+q[5]*abs(b)
 const w=m[7]*h+m[11]*f+m[15]+abs(m[7])*h+abs(m[11])*df+.04
 return abs(m[0]*r)<=w+abs(m[0])*dr&&abs(m[5]*h+m[9]*f+m[13])<=w+abs(m[5])*h+abs(m[9])*df
}
const hex=c=>[(c>>16)/255,(c>>8&255)/255,(c&255)/255]
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
// roof, wall in the shade, wall in the light, path, street, main street, rail, water, ground
const DAY=[0x8c9193,0x4b5053,0xd8dbdc,0x565c60,0xa4aaad,0xcdd2d4,0x6d6863,0x2b7096,0x2a2e31].map(hex)
const NIGHT=[0x515961,0x23292f,0x8d959d,0x343b42,0x68717a,0x97a1aa,0x413f3e,0x174763,0x12171b].map(hex)
const SNOW=[0xe3e8eb,0x7a838a,0xf6f8f9,0x767f85,0xa9b2b8,0xc7ced3,0x6c6b6a,0x3a6880,0x4d555b].map(hex)
const SEASON={spring:[.97,1.05,.97],summer:[.98,1.03,.95],autumn:[1.09,1,.88],winter:[.96,1,1.06]}
// The colours of the hour and the weather. All between 0 and 1.
export function palette({night=0,rain=0,fog=0,snow=0,season='summer',time=0,plain=false}={}){
 let p=DAY.map((c,i)=>mix(mix(c,SNOW[i],snow*.9),NIGHT[i],night*(1-.25*snow)))
 const tint=SEASON[season]||SEASON.summer
 p=p.map((c,i)=>i===5||i===4?c:c.map((v,k)=>v*(i===8||i===3?tint[k]:1)))
 if(rain)p=p.map((c,i)=>i===7?mix(c,hex(0x2f86b4),rain*.4):c.map((v,k)=>v*(1-rain*[.24,.17,.08][k])))
 if(fog){const g=mix(hex(0x8b9296),hex(0x3b4248),night);p=p.map((c,i)=>mix(c,g,fog*(i===8?.34:.24)))}
 return {tone:p,lamp:night*.34*(1-fog*.5),fog,night,rain,snow}
}
export function createMap({lanes,blocks,triangulate,retired,height,doc=document}){
 const canvas=doc.createElement('canvas'),over=doc.createElement('canvas'),pen=over.getContext('2d')
 let gl=null,town=null,data=null,way=null,wayBuffer=null,wayCount=0,prog=null,line=null,size=0,broken=false
 let making=buildTown({lanes,blocks,triangulate,retired,height})
 const compile=(vs,fs)=>{
  const p=gl.createProgram();for(const [t,s] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS)&&!gl.isContextLost())throw Error(gl.getShaderInfoLog(h));gl.attachShader(p,h)}
  gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS)&&!gl.isContextLost())throw Error(gl.getProgramInfoLog(p));const u={},attrs={};return {p,a:k=>attrs[k]??=gl.getAttribLocation(p,k),u:k=>u[k]??=gl.getUniformLocation(p,k)}
 }
 function open(){
  gl=canvas.getContext('webgl',{alpha:false,antialias:true,depth:true,powerPreference:'high-performance',preserveDrawingBuffer:false})
  if(!gl)throw Error('no picture for the map')
  prog=compile(VS,FS);line=compile(WVS,WFS);town=null;wayBuffer=gl.createBuffer();if(way)setWay(way)
 }
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();broken=true})
 canvas.addEventListener('webglcontextrestored',()=>{broken=false;data=null;try{open()}catch(e){console.error('[hud] map',e);broken=true}})
 try{open()}catch(e){console.error('[hud] map',e);broken=true}
 // Some milliseconds at a time, so that the game does not feel it.
 function build(budget=3){
  if(data)return true
  const end=performance.now()+budget
  making??=buildTown({lanes,blocks,triangulate,retired,height})
  do{const r=making.next();if(r.done){data=r.value;making=null;return true}}while(performance.now()<end)
  return false
 }
 function setWay(w){
  paint=null;way=w;wayCount=0;if(!gl||!w)return
  const p=w.points,out=[]
  const normal=(a,b)=>{const L=hypot(b.x-a.x,b.z-a.z)||1;return [-(b.z-a.z)/L,(b.x-a.x)/L]}
  for(let i=0;i<p.length;i++){
   const n0=i?normal(p[i-1],p[i]):normal(p[0],p[1]),n1=i<p.length-1?normal(p[i],p[i+1]):n0
   let u=n0[0]+n1[0],v=n0[1]+n1[1];const l=hypot(u,v)||1;u/=l;v/=l;const k=1/max(.5,u*n0[0]+v*n0[1])
   out.push(p[i].x,p[i].z,u*k,v*k,p[i].s,p[i].x,p[i].z,-u*k,-v*k,p[i].s)
  }
  gl.bindBuffer(gl.ARRAY_BUFFER,wayBuffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(out),gl.STATIC_DRAW);wayCount=p.length*2
 }
 function resize(px){if(px===size)return;paint=null;size=px;canvas.width=canvas.height=over.width=over.height=px}
 let M=null,lastRange=0,paint=null
 const o=[0,0,0,1],tones=new Float32Array(27)
 // Heading, markers and precipitation can move independently of the street layer.
 function changed(colours){
  let diff=false
  for(let i=0;i<9;i++)for(let j=0;j<3;j++){
   const n=i*3+j,v=Math.fround(colours.tone[i][j])
   if(tones[n]!==v){diff=true;tones[n]=v}
  }
  return diff
 }
 const local=(x,z)=>{const u=x-o[0],v=z-o[1];return [u*o[3]+v*o[2],u*o[2]-v*o[3]]}
 function project(x,z,h=0){const [r,f]=local(x,z),w=M[7]*h+M[11]*f+M[15]+M[3]*r;return [(M[0]*r+M[4]*h+M[8]*f+M[12])/w,(M[1]*r+M[5]*h+M[9]*f+M[13])/w,w]}
 function draw({x,z,view=0,heading=view,range=140,colours,marks=[],s=0,time=0,scale=1,arrow='#fff'}){
  if(!M||range!==lastRange){M=lens(range);lastRange=range}
  o[0]=x;o[1]=z;o[2]=sin(view);o[3]=cos(view)
  if(gl&&!broken&&build()&&(changed(colours)||!town||!paint||paint.x!==x||paint.z!==z||paint.view!==view||
   paint.range!==range||paint.lamp!==colours.lamp||paint.fog!==colours.fog||(wayCount&&paint.s!==s))){
   paint??={}
   paint.x=x;paint.z=z;paint.view=view;paint.range=range;paint.lamp=colours.lamp;paint.fog=colours.fog;paint.s=s
   if(!town){town=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,town);gl.bufferData(gl.ARRAY_BUFFER,data.data,gl.STATIC_DRAW);data.data=null}
   const t=colours.tone,g=t[8];gl.viewport(0,0,size,size);gl.clearColor(g[0],g[1],g[2],1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
   gl.useProgram(prog.p);gl.uniformMatrix4fv(prog.u('m'),false,M);gl.uniform4fv(prog.u('o'),o);gl.uniform2f(prog.u('light'),-.64,-.77);gl.uniform1f(prog.u('tall'),TALL)
   gl.uniform3fv(prog.u('tone'),tones);gl.uniform1f(prog.u('lamp'),colours.lamp);const reach=range*(2.7-1.4*colours.fog);gl.uniform4f(prog.u('far'),reach*.42,reach,.9,0)
   gl.bindBuffer(gl.ARRAY_BUFFER,town);const a=prog.a('p'),b=prog.a('q');gl.enableVertexAttribArray(a);gl.enableVertexAttribArray(b)
   gl.vertexAttribPointer(a,3,gl.FLOAT,false,16,0);gl.vertexAttribPointer(b,4,gl.UNSIGNED_BYTE,true,16,12)
   // The vertex buffer is row-major within a layer. Submit adjacent visible
   // cells together without drawing any extra streets or houses.
   const R=range*2.7,i0=max(0,floor((x-R-X0)/CELL)),i1=min(COLS-1,floor((x+R-X0)/CELL))
   const j0=max(0,floor((z-R-Z0)/CELL)),j1=min(ROWS-1,floor((z+R-Z0)/CELL))
   const layer=k=>{
    const index=data.index[k]
    let first=0,count=0
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
     const q=index.get(i+COLS*j)
     if(!q||!inRadar(q,M,o))continue
     if(count&&first+count!==q[0]){gl.drawArrays(gl.TRIANGLES,first,count);count=0}
     if(!count)first=q[0]
     count+=q[1]
    }
    if(count)gl.drawArrays(gl.TRIANGLES,first,count)
   }
   gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);for(const k of [5,1,4,2,3])layer(k)
   if(wayCount)ribbon(s,range,[.93,.95,.96,1],.052,0)
   if(wayCount)ribbon(s,range,[1,.9,.03,1],.04,0)
   if(wayCount){gl.useProgram(prog.p);gl.bindBuffer(gl.ARRAY_BUFFER,town);gl.vertexAttribPointer(a,3,gl.FLOAT,false,16,0);gl.vertexAttribPointer(b,4,gl.UNSIGNED_BYTE,true,16,12);gl.enableVertexAttribArray(b)}
   gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);layer(0)
   // Behind a house the way shines through.
   if(wayCount){gl.depthFunc(gl.GREATER);gl.depthMask(false);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);ribbon(s,range,[1,.9,.03,.5],.036,.2);gl.disable(gl.BLEND);gl.depthMask(true);gl.depthFunc(gl.LEQUAL)}
  }
  overlay(marks,heading-view,colours,time,scale,arrow,x,z)
 }
 function ribbon(s,range,tint,wide,lift){
  gl.useProgram(line.p);gl.uniformMatrix4fv(line.u('m'),false,M);gl.uniform4fv(line.u('o'),o);gl.uniform1f(line.u('wide'),max(2.2,range*wide));gl.uniform1f(line.u('lift'),lift);gl.uniform1f(line.u('from'),s);gl.uniform4fv(line.u('tint'),tint)
  gl.bindBuffer(gl.ARRAY_BUFFER,wayBuffer);const a=line.a('p'),b=line.a('s');gl.enableVertexAttribArray(a);gl.enableVertexAttribArray(b);gl.vertexAttribPointer(a,4,gl.FLOAT,false,20,0);gl.vertexAttribPointer(b,1,gl.FLOAT,false,20,16);gl.drawArrays(gl.TRIANGLE_STRIP,0,wayCount)
 }
 const teardrop=(X,Y,k,fill)=>{pen.beginPath();pen.moveTo(X,Y);pen.bezierCurveTo(X-3*k,Y-7*k,X-10*k,Y-12*k,X-10*k,Y-20*k);pen.arc(X,Y-20*k,10*k,PI,0);pen.bezierCurveTo(X+10*k,Y-12*k,X+3*k,Y-7*k,X,Y);pen.fillStyle=fill;pen.fill();pen.beginPath();pen.arc(X,Y-20*k,6*k,0,2*PI);pen.fillStyle='#0c1013';pen.fill();pen.beginPath();pen.arc(X,Y-20*k,2.7*k,0,2*PI);pen.fillStyle='#fff';pen.fill()}
 function overlay(marks,turn,colours,time,scale,arrow,px,pz){
  const S=size,k=S/300*scale;pen.clearRect(0,0,S,S)
  // A hint of the weather, never more than that.
  if(colours.rain>.05){pen.strokeStyle='rgba(205,226,240,'+.2*colours.rain+')';pen.lineWidth=S/300;pen.beginPath();for(let i=0;i<26;i++){const u=((i*97.3+time*38)%330)/300*S-S*.05,v=((i*61.7+time*330)%330)/300*S-S*.05;pen.moveTo(u,v);pen.lineTo(u-S*.008,v+S*.045)}pen.stroke()}
  if(colours.flakes>.05){pen.fillStyle='rgba(255,255,255,'+.55*colours.flakes+')';for(let i=0;i<24;i++){const u=((i*83.1+sin(time*.7+i)*9+time*7)%310)/300*S,v=((i*47.9+time*24)%310)/300*S;pen.fillRect(u,v,S/150,S/150)}}
  const rank={place:0,car:1,player:2,pin:5}
  for(const m of [...marks].sort((a,b)=>rank[a.kind]-rank[b.kind])){
   let [u,v,w]=project(m.x,m.z);const [r,f]=local(m.x,m.z);let out=w<=0||hypot(u,v)>.93
   if(out){if(!m.rim)continue;const a=atan2(r,f+1e-6);u=.9*sin(a);v=.9*cos(a)}
   const X=(u+1)/2*S,Y=(1-v)/2*S
   if(m.kind==='pin'){teardrop(X,out?Y+14*k:Y,1.25*k,'#4aa5e8');continue}
   if(m.kind==='place'){pen.save();pen.translate(X,Y);pen.rotate(PI/4);pen.fillStyle='#f2f4f5';pen.strokeStyle='rgba(8,11,13,.9)';pen.lineWidth=1.6*k;const q=3.6*k;pen.fillRect(-q,-q,2*q,2*q);pen.strokeRect(-q,-q,2*q,2*q);pen.restore();continue}
   pen.beginPath();if(m.kind==='player'||m.kind==='car'){pen.save();pen.translate(X,Y);if(m.yaw!==undefined)pen.rotate(m.yaw-atan2(o[2],o[3]));pen.moveTo(0,-9*k);pen.lineTo(6.5*k,7*k);pen.lineTo(0,3.4*k);pen.lineTo(-6.5*k,7*k);pen.closePath();pen.restore()}
   else pen.arc(X,Y,5.4*k,0,2*PI)
   pen.lineJoin='round';pen.lineWidth=3*k;pen.strokeStyle='rgba(8,11,13,.92)';pen.stroke();pen.fillStyle=m.colour||(m.kind==='car'?'#d7dcdf':'#5fd38a');pen.fill()
  }
  const [u,v]=project(px,pz),X=(u+1)/2*S,Y=(1-v)/2*S
  pen.save();pen.translate(X,Y);pen.scale(1,.94);pen.rotate(turn);pen.beginPath();pen.moveTo(0,-19*k);pen.lineTo(14.5*k,14*k);pen.lineTo(0,7.5*k);pen.lineTo(-14.5*k,14*k);pen.closePath();pen.lineJoin='round';pen.strokeStyle='#0a0d0f';pen.lineWidth=5*k;pen.stroke();pen.fillStyle=arrow;pen.fill();pen.restore()
 }
 return {canvas,over,draw,setWay,resize,project,build,get ready(){return !!data},get broken(){return broken}}
}
