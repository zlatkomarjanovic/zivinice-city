// Dubravska. The shop faces west, the wall sign faces Bingo. The Bingo side was read again from
// Drone.mp4 (May 2026, frames 374 and 377): brown frame, lettering, one undivided band of glass,
// six slit windows in two rows, white doors, sloping white cheek. Estimated: the slits hidden by
// the house in front, the white screen on the roof corner and the rear.
// Local +u runs along the gravel lane, +v towards the intersection.
import {soften} from './soft-box.js'
import {spray} from './round-kit.js'
const PI=Math.PI,r=-.214,c=Math.cos(r),s=Math.sin(r)
export const point=(u,v)=>[-552.7+u*c-v*s,-1082.1+u*s+v*c]
const local=(x,z)=>[(x+552.7)*c+(z+1082.1)*s,(z+1082.1)*c-(x+552.7)*s]
const outline=[[-16,-14],[16,-14],[16,14],[-16,14]]
const former=new Set([966828209,966828210,966828211,966828212])
function yard(u,v){
 return (v>=-20&&v< -14&&u>=-29.23&&u<17)||(v>=-14&&v<=15.55&&u>=-28.14&&u<=16.4)
}
const key=-900000031,cache=new WeakMap()
export function prepareElvisa(D,housingData,corridorData){
 if(cache.has(D))return cache.get(D)
 const ring=outline.map(q=>point(...q))
 const i=D.blocks.findIndex(([,id])=>id===key)
 if(i<0)D.blocks.push([ring,key])
 const block=i<0?D.blocks.length-1:i
 for(const name of ['trees','props'])if(D[name])D[name]=D[name].filter(([x,z])=>{
  const [u,v]=local(x,z)
  return !yard(u,v)
 })
 const removed=new Set()
 for(const [j,[,id]] of D.blocks.entries())if(former.has(id)){
  removed.add(j)
  if(!D.openSites.includes(id))D.openSites.push(id)
 }
 for(const [data,field] of [[housingData,'links'],[housingData,'doors'],[corridorData,'facades']])
  if(data?.[field])data[field]=data[field].filter(row=>!removed.has(row[0]))
 const info={block,ring}
 cache.set(D,info)
 return info
}
function lettering(T,lines,ratio=.29){
 const m=new T.MeshStandardMaterial({color:0x1b1b1b,roughness:.71})
 if(typeof document==='undefined')return m
 const canvas=document.createElement('canvas')
 const H=Math.round(1536*ratio)
 canvas.width=1536;canvas.height=H
 const ctx=canvas.getContext('2d')
 ctx.fillStyle='#3a434b';ctx.fillRect(0,0,1536,H)
 ctx.fillStyle='#343c44';for(let x=0;x<1536;x+=36)ctx.fillRect(x,0,3,H)
 ctx.textAlign='center';ctx.fillStyle='#faf8ed'
 // The first line is set in small capitals: the first letter of each word stands taller.
 const big=Math.min(H*.36,214),words=lines[0].split(' '),part=words.flatMap((w,i)=>[[w[0],1],[w.slice(1)+(i<words.length-1?'  ':''),.76]])
 const width=part.map(([t,k])=>{ctx.font='bold '+big*k+'px Georgia, serif';return ctx.measureText?.(t).width||200}),sum=width.reduce((a,b)=>a+b,0),fit=Math.min(1,1440/sum)
 ctx.textAlign='left';let at=768-sum*fit/2
 part.forEach(([t,k],i)=>{ctx.font='bold '+big*k*fit+'px Georgia, serif';ctx.fillText(t,at,H*.37);at+=width[i]*fit})
 ctx.textAlign='center'
 for(const [i,line] of lines.slice(1).entries()){
  ctx.font='bold '+H*(i?.105:.14)+'px Georgia, serif'
  ctx.fillText(line,768,H*(.56+i*.17),1330)
 }
 const t=new T.CanvasTexture(canvas)
 t.colorSpace=T.SRGBColorSpace;t.anisotropy=8
 m.color.setHex(0xffffff);m.map=t
 m.emissiveMap=t;m.emissive.setHex(0x41403b)
 return m
}
export function elvisa({T,D,scene,ground,tex={},chunks=[],mats={}}){
 const info=prepareElvisa(D)
 if(info.api)return info.api
 const mask=new Set(Object.entries(mats).filter(([k])=>/^(stucco|cream|ivory|apricot|pink|blue|white|flat|metal|glass|wood|vitrine|sand|tile|rust|silver|trim|stone|firedBrick|orangeTile|joinery|charcoal|bark|foliage|canopy)/.test(k)).map(([,m])=>m))
 // The warehouse yard ends at v 17.42, the shell of 966828209 reaches further. The
 // four former houses are cleared by their own outlines as well.
 const shells=D.blocks.filter(([,id])=>former.has(id)).map(([p])=>p)
 const old=(x,z)=>shells.some(p=>{
  let hit=false
  for(let i=0,j=p.length-1;i<p.length;j=i++){
   const [a,b]=p[j],[e,f]=p[i],dx=e-a,dz=f-b
   const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)))
   if((a+t*dx-x)**2+(b+t*dz-z)**2<1.35**2)return true
   if((b>z)!==(f>z)&&x<a+dx*(z-b)/dz)hit=!hit
  }
  return hit
 })
 for(const [mesh,b] of chunks){
  if(!mask.has(mesh.material)||Math.hypot(b.center.x+561,b.center.z+1081)>b.radius+32)continue
  const pos=mesh.geometry.attributes.position,P=pos.array
  for(let i=0;i<P.length;i+=9){
   const X=(P[i]+P[i+3]+P[i+6])/3,Z=(P[i+2]+P[i+5]+P[i+8])/3,[u,v]=local(X,Z)
   if(u< -36||u>27||v< -24||v>32)continue
   if((u< -17||u>17.3||v< -15.2||v>17.42)&&!old(X,Z))continue
   P.copyWithin(i+3,i,i+3);P.copyWithin(i+6,i,i+3);pos.needsUpdate=true
  }
 }
 const root=new T.Group(),trim=new T.Group()
 root.name='ELVISA TREND · Dubravska'
 root.add(trim);scene.add(root)
 const bins=new Map(),cube=new T.BoxGeometry(),cylinder=new T.CylinderGeometry(.5,.5,1,18)
 const round=spray(T)
 const color=new T.Color(),tmp=new T.Object3D()
 const plaster=new T.MeshStandardMaterial({roughness:.89})
 const alloy=new T.MeshStandardMaterial({roughness:.43,metalness:.47,envMapIntensity:1.19})
 const glass=new T.MeshStandardMaterial({roughness:.167,metalness:.45,envMapIntensity:1.36})
 const linen=new T.MeshLambertMaterial()
 plaster.userData.cityFinish='masonry';glass.userData.cityFinish='shopGlass'
 const y0=ground(...point(-16,0)),wood=0x74341f,dark=0x39424a,white=0xdad7c9
 function add(mat,colour,u,y,v,w,h,d,angle=0,fine=false,geo=cube,pitch=0){
  const [x,z]=point(u,v)
  tmp.position.set(x,y0+y+h/2,z)
  tmp.rotation.set(pitch,-r-angle,0,'YXZ');tmp.scale.set(w,h,d);tmp.updateMatrix()
  const k=mat.id+'_'+geo.id+'_'+fine
  if(!bins.has(k))bins.set(k,{mat,geo,fine,items:[]})
  bins.get(k).items.push([tmp.matrix.clone(),colour])
 }
 const box=(...p)=>add(plaster,...p)
 const steel=(...p)=>add(alloy,...p)
 const pane=(...p)=>add(glass,...p)
 const base=(u,v)=>ground(...point(u,v))-y0
 // Three levels, pale window surrounds, timber portal, charcoal ribbed warehouse.
 box(dark,0,-.9,0,31.82,12.58,27.8)
 box(white,-10.98,.13,0,10.04,11.6,28)
 steel(0xa9a9a6,0,11.68,0,32.13,.21,28.15)
 for(let i=0;i<93;i++)steel(0x969698,-15.91+i*.346,11.89,0,.041,.049,27.89,0,true)
 for(const v of [-1,1]){
  steel(0xc9ccce,5,11.69,v*13.99,22.18,.62,.24)
  for(let i=0;i<93;i++)steel(v>0?0x465059:0x434c54,-5.8+i*.234,.19,v*13.937,.04,11.49,.059,0,true)
  if(v<0)for(let j=0;j<2;j++)for(let i=0;i<6;i++){
   if(i>1&&i<5)continue
   const u=-4.08+i*3.43
   steel(0x10141a,u,1.38+j*5,v*14.01,1.39,1.86,.18)
   pane(0x486071,u,1.48+j*5,v*14.119,1.18,1.65,.065)
  }
 }
 // Slit windows, doors and meter box on the side of Bingo.
 for(const u of [-4.7,-1.7,1.5,5.6,8.7,11.8])for(const [y,h] of [[2.28,1.55],[7.75,1.75]]){
  steel(0x161a1d,u,y,14.02,.98,h,.16);pane(0x222b31,u,y+.09,14.1,.8,h-.18,.05);steel(0xb9bdbf,u,y-.07,14.08,1.06,.06,.24)
 }
 for(const [u,w] of [[-3,1.05],[-1.93,1.05],[-.35,1.05]]){
  steel(0xe3e4e1,u,.17,14.04,w,2.02,.12);pane(0x2a3338,u,1.15,14.11,w-.34,.72,.03);steel(0x9ea2a2,u+w*.36,1.02,14.14,.04,.16,.05)
 }
 steel(0xeceded,-5.15,.17,14.12,.62,1.62,.36)
 function windowBay(side,a,b,y,h,n,cloth=true,tone=0x465964){
  const mesh=(mat,col,x,Y,f,w,H,d,fine=false)=>side?
    add(mat,col,x,Y,14+f,w,H,d,0,fine):add(mat,col,-16-f,Y,x,d,H,w,0,fine)
  mesh(alloy,0x252627,(a+b)/2,y,.014,b-a,h,.14)
  const w=(b-a)/n
  for(let i=0;i<n;i++){
   const x=a+(i+.5)*w
   mesh(glass,tone,x,y+.071,.102,w-.072,h-.137,.058)
   if(cloth)for(let t=0;t<7;t++){
    const drape=.15+.12*Math.sin(t*.65+i)
    mesh(linen,i%3?0xc7c3af:0x9b9484,x-w*.46+t*.08,y+.09,.14,.078,h*(.73+drape*.72),.033,true)
   }
   mesh(alloy,0x212932,x-w*.5,y,.158,.065,h,.049)
  }
  mesh(plaster,white,(a+b)/2,y-.093,.15,b-a,.085,.286)
 }
 for(const [y,h] of [[.31,3.08],[4.28,2.65],[8.03,2.22]]){
  windowBay(false,-12.56,-.72,y,h,5)
  windowBay(false,.59,13.91,y,h,5)
  if(y<8)windowBay(true,-15.05,-6.62,y,h,y<1?5:1,y<1,y<1?0x8fa6a3:0x27332f)
 }
 for(const v of [-9,-7.47])steel(0xd4d4ce,-16.26,.37,v,.084,2.78,.068)
 steel(dark,-16.294,.33,-8.23,.095,2.84,1.4)
 pane(0x3b4847,-16.37,.43,-8.23,.058,2.55,1.27)
 steel(0xe9e3d2,-16.44,1.09,-7.74,.06,.94,.058)
 box(wood,-16.55,.163,-13.4,1.39,11.87,1.23)
 box(wood,-16.56,11.05,.05,1.42,1.05,28.27)
 box(wood,-16.67,3.555,1.46,1.89,.532,25.95)
 box(wood,-16.62,.165,-.095,1.48,3.43,.87)
 box(wood,-10.98,3.56,14.34,10.04,.51,1.03)
 box(wood,-10.96,11.04,14.2,10.08,1.064,.47)
 box(wood,-6.16,.147,14.22,.87,11.97,.72)
 for(let k=0;k<76;k++)steel(0x6f3f2b,-17.278,11.05,-13.73+k*.368,.04,1.043,.018,0,true)
 function panel(u,v,y,w,h,angle,lines){
  const m=new T.Mesh(new T.PlaneGeometry(w,h),lettering(T,lines,h/w))
  const [x,z]=point(u,v);m.position.set(x,y0+y,z)
  m.rotation.y=-r+angle;root.add(m)
 }
 steel(0x23282d,-10.84,7.72,14.06,8.5,3.24,.1)
 panel(-10.84,14.168,9.34,8.4,3.1,0,['ELVISA TREND','ZAVJESE I PARAVANI','· ZEBRA  ZAVJESE ·','· KOMARNICI · ROLO ·'])
 // White cheek that slopes to the ground beside the shop window, screen on the corner of the roof.
 {
  const p=[[-18.3,0],[-16,0],[-16,3.35],[-16.35,3.35]],P=[],put=(q,v)=>{const [x,z]=point(q[0],v);P.push(x,y0+.1+q[1],z)}
  for(const [v,o] of [[14.3,[0,1,2,0,2,3]],[13.85,[0,2,1,0,3,2]]])for(const i of o)put(p[i],v)
  for(let i=0;i<4;i++){const a=p[i],b=p[(i+1)%4];put(a,13.85);put(b,13.85);put(b,14.3);put(a,13.85);put(b,14.3);put(a,14.3)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.computeVertexNormals()
  const m=new T.Mesh(g,new T.MeshStandardMaterial({color:white,roughness:.86,side:T.DoubleSide}));m.castShadow=m.receiveShadow=true;root.add(m)
 }
 box(white,-15.75,12.1,11.4,.3,1.25,4.6)
 // Low concrete kerb with posts and wires across the lawn.
 for(let i=0;i<13;i++){
  const u=-26.6+i*2.5,b=base(u,19.6)
  if(i<12)box(0xb4b1a8,u+1.25,Math.min(b,base(u+2.5,19.6))-.3,19.6,2.5,.62,.2)
  steel(0x7f8584,u,b+.2,19.6,.045,1.15,.045)
  if(i<12)for(const h of [.62,.95,1.28])steel(0x8d9392,u+1.25,(b+base(u+2.5,19.6))/2+h,19.6,2.5,.014,.014,0,true)
 }
 D.blocks.push([[[-26.7,19.5],[3.5,19.5],[3.5,19.7],[-26.7,19.7]].map(q=>point(...q)),'elvisa-ograda'])
 panel(-16.48,-8.23,2.03,1.29,.59,-PI/2,['ELVISA TREND','ZAVJESE'])
 const cars=[]
 function pad(a,b,l,t,h,color,gravel){
  const pos=[],uv=[],n=Math.ceil((b-a)/2),m=Math.ceil((t-l)/2)
  for(let i=0;i<n;i++)for(let j=0;j<m;j++)for(const [du,dv] of [[0,0],[1,1],[1,0],[0,0],[0,1],[1,1]]){
   const u=a+(b-a)*(i+du)/n,v=l+(t-l)*(j+dv)/m,[x,z]=point(u,v)
   pos.push(x,ground(x,z)+h,z);uv.push(u/3,v/3)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals()
  const mtl=new T.MeshStandardMaterial({color,roughness:.91,map:gravel?null:tex.asphalt_02||null})
  if(gravel){
   const n=128,bytes=new Uint8Array(n*n*4)
   let seed=41
   for(let j=0;j<bytes.length;j+=4){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    const tone=151+(seed>>>26)
    bytes.set([tone+12,tone+7,tone,255],j)
   }
   const grain=new T.DataTexture(bytes,n,n)
   grain.wrapS=grain.wrapT=T.RepeatWrapping
   grain.generateMipmaps=true;grain.minFilter=T.LinearMipmapLinearFilter;grain.magFilter=T.LinearFilter
   grain.repeat.set(1.6,1.6);grain.needsUpdate=true;mtl.map=grain
  }
  const mesh=new T.Mesh(g,mtl);mesh.receiveShadow=true;root.add(mesh)
 }
 pad(-28.14,16.4,-14,15.55,.195,0x999797,false)
 pad(-29.23,17,-20,-14,.179,0xd2caba,true)
 for(let i=0;i<8;i++){
  const v=-5.9+2.618*i
  for(let k=0;k<4;k++){
   const u=-25.52+1.18*k
   box(0xe7e7d9,u,base(u,v)+.207,v,1.18,.018,.092)
  }
  if([0,2,3,5].includes(i))cars.push([...point(-23.66,v+1.31),PI/2+r+(i%2?PI:0)])
 }
 for(const u of [-24.2,-21.44,-18.76,-15.98,-9.05,-6.25,2.3,5.39,12.27])
  cars.push([...point(u,-17.09),PI+r+(u>0?PI:0)])
 for(const [u,v,W,D] of [[-26.04,-10.01,1.14,7.33],[-26.05,10.86,1.1,8.89]]){
  const y=base(u,v)+.19
  box(0xb3ada3,u,y,v,W,.161,D)
  box(0x824a36,u,y+.161,v,W-.15,.024,D-.14)
  for(let i=0;i<4;i++)for(let k=0;k<4;k++)add(linen,k%2?0x38532d:0x46663a,u+(k%2?.13:-.12),y+.13+.05*(k%3),v-2.98+i*1.75+(k<2?.14:-.15),.56,.52,.56,k*1.7,true,round)
 }
 const y=base(-24.8,14.55)
 box(wood,-24.8,y+.19,14.55,.52,4.09,1.28)
 panel(-25.071,14.55,y+3.09,1.18,.57,-PI/2,['ELVISA','TREND'])
 const height=(x,z)=>{
  if(x< -587||x> -530||z> -1058||z< -1108)return 0
  const [u,v]=local(x,z)
  return yard(u,v)?v< -14?.179:.195:0
 }
 for(const {mat,geo,fine,items} of bins.values()){
  const m=new T.InstancedMesh(geo,mat,items.length)
  items.forEach(([matrix,col],j)=>{m.setMatrixAt(j,matrix);m.setColorAt(j,color.setHex(col))})
  m.receiveShadow=true;m.castShadow=mat!==glass&&!fine;m.computeBoundingSphere()
  m.userData.breakable=!fine
  ;(fine?trim:root).add(m);soften(T,m,{ground})
 }
 const target=point(-16,0),x=-587.46,z=-1075.2
 const places=[['Elvisa Trend · zavjese i zastori',x,z,Math.atan2(target[0]-x,z-target[1]),.146]]
 function tick(x,z,alt=0){
  const d=Math.hypot(x+560,z+1048)
  root.visible=d<362+alt*.75
  trim.visible=d<104&&alt<111
 }
 info.api={tick,cars,places,paved:(x,z)=>height(x,z)>0,height}
 return info.api
}
