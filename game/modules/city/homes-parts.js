// Small parts of the houses that are repeated many times: railings by the metre, shutters, awnings,
// antennas, roof windows, reinforcement. Own geometry, authored here, metric, one origin per part in the
// frame of the Blender parts (x along the wall, y up, z out of the wall). No THREE, see makeParts below.
//
// part = [{mat, role, p, n, uv, i}]   role 'frame' takes the tint of the placement, 'none' keeps its own
const {cos,sin,PI,hypot,sqrt}=Math
function mesh(){
 const g={p:[],n:[],uv:[],i:[]}
 const quad=(a,b,c,d)=>{const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[d[0]-a[0],d[1]-a[1],d[2]-a[2]];let n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];const l=hypot(...n)||1;n=n.map(q=>q/l);const o=g.p.length/3
  for(const q of [a,b,c,d]){g.p.push(...q);g.n.push(...n);const x=Math.abs(n[0]),y=Math.abs(n[1]),z=Math.abs(n[2]);g.uv.push(...(z>=x&&z>=y?[q[0],q[1]]:x>=y?[q[2],q[1]]:[q[0],q[2]]))}
  g.i.push(o,o+1,o+2,o,o+2,o+3)}
 // A bar with four sides from a to b, w wide and t deep. Caps only when asked.
 const bar=(a,b,w,t=w,cap=false)=>{const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=hypot(...d)||1,e=d.map(q=>q/l);let s=Math.abs(e[1])>.9?[1,0,0]:[-e[2],0,e[0]];const m=hypot(...s)||1;s=s.map(q=>q/m);const r=[e[1]*s[2]-e[2]*s[1],e[2]*s[0]-e[0]*s[2],e[0]*s[1]-e[1]*s[0]]
  const c=(o,x,y)=>[o[0]+s[0]*x*w/2+r[0]*y*t/2,o[1]+s[1]*x*w/2+r[1]*y*t/2,o[2]+s[2]*x*w/2+r[2]*y*t/2],K=[[-1,-1],[1,-1],[1,1],[-1,1]]
  for(let k=0;k<4;k++){const [p,q]=[K[k],K[(k+1)%4]];quad(c(a,...p),c(a,...q),c(b,...q),c(b,...p))}
  if(cap){quad(c(a,-1,-1),c(a,-1,1),c(a,1,1),c(a,1,-1));quad(c(b,-1,-1),c(b,1,-1),c(b,1,1),c(b,-1,1))}}
 const box=(x0,x1,y0,y1,z0,z1,skip='')=>{const f=(k,...q)=>skip.includes(k)||quad(...q)
  f('f',[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]);f('k',[x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0]);f('t',[x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0]);f('b',[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1]);f('r',[x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1]);f('l',[x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0])}
 // A turned body: rings [radius, y] about (x,z).
 const turn=(x,z,rings,s=6)=>{for(let i=0;i<rings.length-1;i++)for(let k=0;k<s;k++){const [r,y]=rings[i],[q,w]=rings[i+1],a=2*PI*k/s,b=2*PI*(k+1)/s;quad([x+cos(b)*r,y,z+sin(b)*r],[x+cos(a)*r,y,z+sin(a)*r],[x+cos(a)*q,w,z+sin(a)*q],[x+cos(b)*q,w,z+sin(b)*q])}}
 return {g,quad,bar,box,turn}
}
const part=(mat,role,make)=>{const m=mesh();make(m);return {mat,role,...m.g}}
const METAL='metal_painted',WOOD='wood_painted',STONE='plaster_white'
// Upright bars between two rails, unit length 1, height 1.
const rail=(n,w,extra=()=>{},{hand=.05,low=.09}={})=>()=>[part(METAL,'frame',m=>{m.box(0,1,.97,1.01,-hand/2,hand/2,'lr');m.box(0,1,low,low+.03,-.013,.013,'lr');for(let k=0;k<n;k++){const x=(k+.5)/n;m.bar([x,low+.03,0],[x,.97,0],w)}m.bar([.012,0,0],[.012,.98,0],.036);extra(m)})]
export const PARTS={
 hs_rail_bar:rail(8,.016),
 hs_rail_iron:rail(6,.014,m=>{for(const x of [.25,.75])for(const s of [-1,1]){m.bar([x+s*.075,.54,0],[x,.70,0],.012);m.bar([x+s*.075,.54,0],[x,.38,0],.012)}m.box(0,1,.80,.82,-.008,.008,'lr')}),
 // Bars with a belly, as on the balconies of the eighties.
 hs_rail_bow:()=>[part(METAL,'frame',m=>{m.box(0,1,.97,1.01,-.025,.025,'lr');m.box(0,1,.06,.09,-.013,.013,'lr');for(let k=0;k<7;k++){const x=(k+.5)/7,P=[[.09,0],[.26,.12],[.45,.15],[.66,.05],[.97,0]];for(let i=0;i<4;i++)m.bar([x,P[i][0],P[i][1]],[x,P[i+1][0],P[i+1][1]],.015)}m.bar([.012,0,0],[.012,.98,0],.036)})],
 hs_rail_cross:()=>[part(WOOD,'frame',m=>{m.box(0,1,.93,1.0,-.045,.045,'lr');m.box(0,1,.1,.17,-.03,.03,'lr');m.box(0,.08,0,.95,-.04,.04,'b');for(const o of [.08,.54]){m.bar([o,.17,0],[o+.46,.93,0],.05,.022);m.bar([o,.93,.006],[o+.46,.17,.006],.05,.022)}m.box(.515,.565,.17,.93,-.02,.02,'tb')})],
 hs_rail_wood:()=>[part(WOOD,'frame',m=>{m.box(0,1,.95,1.0,-.055,.055,'lr');m.box(0,1,.16,.22,-.012,.03,'lr');m.box(0,1,.74,.8,-.012,.03,'lr');for(let k=0;k<7;k++){const x=k/7+.012;m.box(x,x+.119,.07,.94,.03,.05,'tb')}m.box(0,.07,0,.95,-.045,.025,'b')})],
 hs_rail_glass:()=>[part('aluminium','none',m=>{m.box(0,1,.98,1.02,-.022,.022,'lr');m.box(0,1,.03,.07,-.02,.02,'lr');m.box(0,.04,0,.98,-.02,.02,'tb')}),part('glass','none',m=>{m.quad([.05,.08,0],[.99,.08,0],[.99,.97,0],[.05,.97,0]);m.quad([.99,.08,-.008],[.05,.08,-.008],[.05,.97,-.008],[.99,.97,-.008])})],
 hs_rail_bal:()=>[part(STONE,'frame',m=>{m.box(0,1,.86,1.0,-.1,.1,'lr');m.box(0,1,0,.1,-.09,.09,'lr');for(let k=0;k<4;k++)m.turn((k+.5)/4,0,[[.06,.1],[.06,.15],[.034,.2],[.078,.36],[.034,.66],[.055,.78],[.06,.86]],7)})],
 hs_rail_conc:()=>[part(STONE,'frame',m=>{m.box(0,1,0,.92,-.05,.05,'lr');m.box(0,1,.92,.98,-.08,.08,'lr');for(const x of [.17,.5,.83])m.box(x-.012,x+.012,.08,.84,.05,.066,'k')})],
 // Ridge tiles, unit length: a half round row with the lip of every tile. x along the ridge, y up.
 hs_ridge:()=>[part('roof_tile_red','frame',m=>{const n=4,r=.12;for(let k=0;k<n;k++){const a=k/n,b=(k+1)/n+.015,R=[[a,r*.92],[b,r]];for(let i=0;i<6;i++){const p=PI*i/6,q=PI*(i+1)/6,P=([x,s],t)=>[x,sin(t)*s*.8-.02,cos(t)*s];m.quad(P(R[1],p),P(R[0],p),P(R[0],q),P(R[1],q))}m.quad([b,-.02,r],[b,-.02,-r],[b,r*.62,-r*.6],[b,r*.62,r*.6])}})],
 hs_post:()=>[part(METAL,'frame',m=>m.turn(0,0,[[.075,0],[.075,1]],10))],
 // One leaf of a window shutter with slats, 1 x 1.
 hs_leaf:()=>[part(WOOD,'frame',m=>{m.box(0,.12,0,1,0,.035,'k');m.box(.88,1,0,1,0,.035,'k');m.box(.12,.88,0,.07,0,.03,'klr');m.box(.12,.88,.93,1,0,.03,'klr');m.box(.12,.88,.47,.53,0,.03,'klr');for(let k=0;k<18;k++){if(k===8||k===9)continue;const y=.07+k*.0478;m.quad([.12,y,.026],[.88,y,.026],[.88,y+.05,.004],[.12,y+.05,.004])}})],
 hs_grille:()=>[part(METAL,'frame',m=>{for(let k=0;k<=8;k++)m.bar([k/8,-.02,0],[k/8,1.02,0],.016);for(const y of [.05,.5,.95])m.box(0,1,y,y+.02,-.006,.006,'lr')})],
 // Shop window bay, 1 x 1: frame, pane, a lit shelf behind it.
 hs_pane:()=>[part('aluminium','none',m=>{m.box(0,.03,0,1,-.05,.02);m.box(.97,1,0,1,-.05,.02);m.box(0,1,0,.03,-.05,.02);m.box(0,1,.97,1,-.05,.02);m.box(0,1,.78,.8,-.04,.015)}),part('house_glass','glass',m=>m.quad([.03,.03,-.02],[.97,.03,-.02],[.97,.97,-.02],[.03,.97,-.02])),
  part('house_interior','room',m=>{m.quad([0,0,-.7],[1,0,-.7],[1,1,-.7],[0,1,-.7]);m.quad([0,0,-.05],[1,0,-.05],[1,0,-.7],[0,0,-.7]);for(const y of [.22,.46,.68])m.box(.06,.94,y,y+.02,-.7,-.45,'k');for(let k=0;k<6;k++)m.box(.1+k*.14,.18+k*.14,.24+(k%3)*.23,.33+(k%3)*.23,-.64,-.5,'kb')})],
 // Fabric on two arms, unit width, 1 out, falls .55.
 hs_awning:()=>[part('fabric_awning','frame',m=>{m.quad([0,-.5,1],[1,-.5,1],[1,.05,0],[0,.05,0]);m.quad([1,-.52,1],[0,-.52,1],[0,.03,0],[1,.03,0]);m.quad([0,-.68,1.005],[1,-.68,1.005],[1,-.5,1],[0,-.5,1]);m.quad([1,-.68,1],[0,-.68,1],[0,-.5,.995],[1,-.5,.995])}),part(METAL,'none',m=>{for(const x of [.02,.98])m.bar([x,-.52,.98],[x,-.35,.02],.02)})],
 hs_skylight:()=>[part(METAL,'dark',m=>{m.box(-.42,.42,0,.09,-.6,-.52,'b');m.box(-.42,.42,0,.07,.52,.6,'b');m.box(-.42,-.35,0,.08,-.52,.52,'b');m.box(.35,.42,0,.08,-.52,.52,'b')}),part('house_glass','glass',m=>m.quad([-.35,.05,.52],[.35,.05,.52],[.35,.05,-.52],[-.35,.05,-.52]))],
 hs_solar:()=>[part('aluminium','none',m=>m.box(-.56,.56,.05,.085,-.84,.84,'b')),part('house_solar','solar',m=>m.quad([-.54,.088,.82],[.54,.088,.82],[.54,.088,-.82],[-.54,.088,-.82]))],
 hs_antenna:()=>[part('metal_galvanized','none',m=>{m.bar([0,0,0],[0,2.1,0],.034);m.bar([-.55,1.95,0],[.6,1.95,0],.018);for(let k=0;k<8;k++){const x=-.5+k*.15,l=.42-k*.026;m.bar([x,1.95,-l],[x,1.95,l],.009)}for(const s of [-1,1])m.bar([-.6,1.7,s*.02],[-.6,2.2,s*.02],.012);m.bar([0,1.4,-.35],[0,1.4,.35],.014);for(let k=0;k<5;k++)m.bar([-.2,1.4,-.3+k*.15],[.2,1.4,-.3+k*.15],.008)})],
 hs_snow:()=>[part(METAL,'dark',m=>{m.bar([-.6,.09,0],[.6,.09,0],.022);m.bar([-.4,0,0],[-.4,.12,.03],.02);m.bar([.4,0,0],[.4,.12,.03],.02)})],
 hs_rebar:()=>[part('concrete','none',m=>m.box(-.12,.12,0,.35,-.12,.12,'b')),part('metal_rusty','none',m=>{for(const [x,z,h] of [[-.08,-.08,1.05],[.08,-.08,.95],[.08,.08,1.1],[-.08,.08,.9]])m.bar([x,.3,z],[x*1.15,h,z*1.15],.016);for(const y of [.5,.72])for(const [a,b] of [[[-.09,-.09],[.09,-.09]],[[.09,-.09],[.09,.09]],[[.09,.09],[-.09,.09]],[[-.09,.09],[-.09,-.09]]])m.bar([a[0],y,a[1]],[b[0],y,b[1]],.008)})]
}
const cache=new Map()
export const partData=name=>{if(!cache.has(name))cache.set(name,PARTS[name]());return cache.get(name)}
export const isPart=name=>name in PARTS
export const partNames=()=>Object.keys(PARTS)
// For homes-dress.js: the same as kit.meshes() gives, with the colour role known.
export function makeParts(T,pbr,own){
 const made=new Map(),one=new T.Matrix4()
 return name=>{
  if(!made.has(name))made.set(name,partData(name).map(q=>{
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(q.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(q.n,3));g.setAttribute('uv',new T.Float32BufferAttribute(q.uv,2));g.setIndex(q.i);g.computeBoundingSphere();g.computeBoundingBox()
   const material=own[q.role]||(q.role==='frame'?pbr.get(q.mat,{color:'#f4f4f4'}):q.role==='dark'?pbr.get(q.mat,{color:'#2b2d2f'}):pbr.get(q.mat))
   return {geometry:g,material,matrix:one,role:q.role==='dark'?'none':q.role}
  }))
  return made.get(name)
 }
}
