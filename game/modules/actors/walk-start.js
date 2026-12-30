import {ball,spray} from './round-kit.js'
import {soften} from './soft-box.js'
import {boulevardStone,stoneUV} from './paving.js'
import {shopKit} from './shopkit.js'
// Alije Izetbegovića from the Paše Gogića crossing. Set out from the
// mapped centre line. Street details interpreted from the 00:09 to 01:30
// walk, rear elevations and recesses estimated. No video pixels are used.
const {abs,PI,sin,cos,atan2,hypot,min,max}=Math
const a=atan2(60.66,39.8),c=cos(a),s=sin(a),state=new WeakMap()
const world=(u,v)=>[183.49+c*u-s*v,106.1+s*u+c*v]
const local=(x,z)=>[c*(x-183.49)+s*(z-106.1),c*(z-106.1)-s*(x-183.49)]
// Use a common frontage across each row. Left shops move back clear
// of the kerb. Original IDs remain stable for the collision and map indices.
const spec=[
 [944715046,-24.6,-4.48,-19.31,-9.37],
 [944715049,-44.62,-24.62,-23.95,-10.04],
 [944715051,-65,-46.75,-14.71,-8.23],
 [238961852,-76.97,-66.77,-23.89,-11.07],
 [238961858,-12.69,-4.47,9.02,19.81],
 [238961859,-46.63,-12.71,8.57,17.86],
 [238961860,-73.73,-51.19,7.48,12.41]
]
function near(u,v,ring,d){
 let inside=false
 for(let i=0,j=ring.length-1;i<ring.length;j=i++){
  const [x,z]=ring[j],[p,q]=ring[i],dx=p-x,dz=q-z
  if((z>v)!==(q>v)&&u<x+dx*(v-z)/dz)inside=!inside
  const t=max(0,min(1,((u-x)*dx+(v-z)*dz)/(dx*dx+dz*dz||1)))
  if((x+dx*t-u)**2+(z+dz*t-v)**2<d*d)return true
 }
 return inside
}
export function prepareWalkStart(D,homes,corridor){
 if(state.has(D))return state.get(D)
 const records=[],index=new Set()
 for(const [id,l,r,b,f] of spec){
  const k=D.blocks.findIndex(([,oid])=>oid===id)
  if(k<0)continue
  const ring=D.blocks[k][0].map(q=>local(...q))
  const range=ring.map(q=>q[0]),depth=ring.map(q=>q[1])
  records.push({id,ring,x0:min(...range)-1.4,x1:max(...range)+1.4,z0:min(...depth)-1.4,z1:max(...depth)+1.4})
  index.add(k)
  D.blocks[k]=[[world(l,b),world(r,b),world(r,f),world(l,f)],id]
 }
 for(const [obj,k] of [[homes,'doors'],[homes,'links'],[corridor,'facades']]){
  if(obj?.[k])obj[k]=obj[k].filter(row=>!index.has(row[0]))
 }
 // Real lamp positions appear at the bank, speed plate and market.
 if(D.props)for(const u of [-23.836,-52.428,-74.174]){
  const [x,z]=world(u,-4.371)
  if(!D.props.some(([X,Z])=>hypot(x-X,z-Z)<4))D.props.push([x,z])
 }
 // Posts and planters of the pastry shop terrace (alpine below) are solid.
 if(D.circles){for(let i=0;i<5;i++)D.circles.push([...world(-77.07+i*2.6,-6.97),.24]);for(const u of [-67.97,-70.77])for(const k of [-.4,.4])D.circles.push([...world(u+k,-6.3),.26])}
 const info={records,index}
 state.set(D,info)
 return info
}
const layers='cream ivory apricot pink blue white flat metal glass wood vitrine sand tile rust silver trim stone firedBrick orangeTile joinery charcoal bark foliage canopy'.split(' ')
function cutShell({mats={},chunks=[]},records){
 const allowed=new Set(Object.keys(mats).filter(k=>layers.includes(k)||k.startsWith('stucco')).map(k=>mats[k]))
 let cuts=0
 for(const [m,b] of chunks){
  if(!allowed.has(m.material)||hypot(b.center.x-157,b.center.z-72)>b.radius+57)continue
  const attr=m.geometry.attributes.position,P=attr.array
  let changed=false
  for(let i=0;i<P.length;i+=9){
   const x=(P[i]+P[i+3]+P[i+6])/3,z=(P[i+2]+P[i+5]+P[i+8])/3
   if(x<116||x>213||z<19||z>129)continue
   const [u,v]=local(x,z)
   // The former bungalow has separate baked timber balustrades and hedge panels.
   if(v> -6.96&&v< -5.03&&u> -21.51&&u< -4.466&&(m.material===mats.foliage||m.material===mats.canopy)){
    P.copyWithin(i+3,i,i+3);P.copyWithin(i+6,i,i+3);changed=true;cuts++;continue
   }
   for(const rec of records){
    if(u<rec.x0||u>rec.x1||v<rec.z0||v>rec.z1||!near(u,v,rec.ring,rec.id===944715046?1.39:1.31))continue
    P.copyWithin(i+3,i,i+3);P.copyWithin(i+6,i,i+3)
    changed=true;cuts++;break
   }
  }
  if(changed)attr.needsUpdate=true
 }
 return cuts
}
export function walkStart(city){
 const {T,scene,D,ground,tex={}}=city,info=prepareWalkStart(D)
 if(info.api)return info.api
 const hidden=cutShell(city,info.records)
 let sk={ready:()=>false}
 try{sk=shopKit(city)}catch(e){console.error('[centre]',e)}
 const root=new T.Group(),fine=new T.Group()
 root.name='Paše Gogića · Alije Izetbegovića'
 root.add(fine);scene.add(root)
 const mat=(key,p)=>{
  const m=new T.MeshStandardMaterial(p)
  m.userData.cityFinish=key
  return m
 }
 const render=mat('masonry',{roughness:.93})
 const alloy=mat('paintedSteel',{roughness:.49,metalness:.33})
 const glass=mat('shopGlass',{metalness:.41,roughness:.16,envMapIntensity:1.38})
 const linen=new T.MeshLambertMaterial()
 const white=0xf3f0e7,ochre=0xe8c9ac,peach=0xe3bba2,warm=0xf5dfc9,iron=0x393735,
  graphite=0x32383b,black=0x22232a,grey=0xbdbbb2,tile=0x95503c,rose=0xab7467,brick=0x89463b
 const tint=[0x384446,0x617475,0x444e4c,0x475967,0x394745,0x758484]
 const cube=new T.BoxGeometry(),cyl=new T.CylinderGeometry(.5,.5,1,18)
 const globe=ball(T),green=spray(T)
 const cap=new T.CylinderGeometry(.084,.5,1,16)
 const bins=new Map(),tmp=new T.Object3D(),col=new T.Color()
 let side=1,level=0
 function elevation(u,v){return ground(...world(side*u,side*v))}
 function setSide(k,u,v){side=k;level=elevation(u,v)}
 function piece(material,color,u,y,v,w,h,d,detail=false,pitch=0,roll=0,geo=cube){
  const [x,z]=world(side*u,side*v)
  tmp.position.set(x,level+y+h*.5,z)
  tmp.rotation.set(pitch,-a+(side<0?PI:0),roll,'YXZ')
  tmp.scale.set(w,h,d);tmp.updateMatrix()
  const key=material.id+'-'+geo.id+'-'+detail
  if(!bins.has(key))bins.set(key,{material,detail,geo,list:[]})
  bins.get(key).list.push([tmp.matrix.clone(),color])
 }
 const box=(...p)=>piece(render,...p),metal=(...p)=>piece(alloy,...p),pane=(...p)=>piece(glass,...p)
 const bar=(...p)=>metal(...p,true)
 const post=(color,u,y,v,d,h)=>piece(alloy,color,u,y,v,d,h,d,true,0,0,cyl)
 // Letters and prices use a single local vector atlas for all facades.
 const boards=[],labels=[]
 function sign(name,x,y,z,w,h,bg,fg,font='Arial',weight=700){
  const idx=boards.length
  labels.push({name,x:world(side*x,side*z)})
  boards.push({name,x,y:level+y,z,w,h,bg,fg,font,weight,side,idx})
  metal(iron,x,y,z-.052,w+.042,h+.042,.096)
 }
 function paintSigns(){
  if(typeof document==='undefined')return
  const canvas=document.createElement('canvas')
  canvas.width=2048;canvas.height=2048
  const ctx=canvas.getContext('2d'),verts=[],uv=[]
  for(const {name,x,y,z,w,h,bg,fg,font,weight,side:k,idx} of boards){
   const cx=idx%3*680,cy=Math.floor(idx/3)*172
   ctx.fillStyle=bg;ctx.fillRect(cx,cy,680,172)
   ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=fg
   ctx.save();ctx.translate(cx+340,cy+88);ctx.scale(680*h/(172*w),1)
   ctx.font=weight+' 125px '+font
   ctx.fillText(name,0,2,156*w/h);ctx.restore()
   for(const [u,v] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
    const [X,Z]=world(k*(x+w*(u-.5)),k*z)
    verts.push(X,y+h*v,Z);uv.push((cx+5+u*670)/2048,1-(cy+5+(1-v)*162)/2048)
   }
  }
  const tex=new T.CanvasTexture(canvas)
  tex.anisotropy=8;tex.colorSpace=T.SRGBColorSpace
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.computeVertexNormals()
  const mesh=new T.Mesh(g,new T.MeshStandardMaterial({map:tex,emissiveMap:tex,emissive:0x575654}))
  mesh.name='Izlozi · natpisi';mesh.receiveShadow=true;root.add(mesh)
 }
 function mass(l,r,f,d,h,color){
  const x=(l+r)/2,w=r-l
  box(0x847e78,x,-.58,f-d/2,w,.96,d)
  box(color,x,.38,f-d/2,w,h-.38,d)
  metal(grey,x,h,f-d/2,w+.146,.151,d+.134)
  metal(0x725d52,l+.09,.22,f+.028,.092,h-.08,.13)
 }
 function glazing(x,y,z,w,h,i,shade=false){
  box(0x665f58,x,y-.06,z+.047,w+.23,h+.152,.105)
  pane(tint[i%6],x,y,z+.111,w,h,.048)
  for(const d of [-.5,.5]){
   metal(white,x+w*d,y-.01,z+.161,.076,h+.08,.111)
   metal(white,x,y+h*(d+.5),z+.159,w+.076,.078,.14)
  }
  metal(0xe2e1dc,x,y-.107,z+.151,w+.248,.082,.332)
  bar(white,x,y,z+.167,.046,h,.08)
  bar(white,x,y+h*.745,z+.166,w,.046,.08)
  if(shade){
   const len=h*(.28+.17*(i%4))
   box(0xc2bbb2,x,y+h-len,z+.146,w-.061,len,.018)
   for(let j=1;j<7;j++)bar(0x999791,x,y+h-len*j/7,z+.158,w-.079,.014,.017)
  }
 }
 // 552 to 572 m, east: the house with the steep dark roof, gable to the street, and the pastry shop
 // under it. Film of 28 September 2024, 0:58 to 1:06: two balconies with grey rails, green sloping
 // terrace roof on white posts, pink letters SLASTIČARNA between two yellow gables, the board of the
 // ćevabdžinica above it, an ice cream figure, chequered floor, dark tables, red bar stools, cream
 // planters, a white board on the pavement. Sizes estimated. Street View of 2025 shows APOTEKA
 // DULOVIĆ here and no terrace; the game keeps the state of the film.
 function alpine(q){
  const l=-76.97,r=-66.77,mid=(l+r)/2,d=12.82,eave=6.2,top=10.35,half=(r-l)/2,out=.95,slope=atan2(top-eave,half)
  const dark=0x3a2e28,timber=0x5a3d2a
  for(const v of [q,q-d]){
   fill(l,eave,v,r,eave,v,mid,top,v,0xe6ddc6)
   fill(mid-1.5,top-1.2,v+(v===q?.05:-.05),mid+1.5,top-1.2,v+(v===q?.05:-.05),mid,top,v+(v===q?.05:-.05),timber)
  }
  const run=half+out,fall=run*Math.tan(slope),len=hypot(run,fall)
  for(const k of [-1,1]){
   const u=mid+k*run/2,y=top+.16-fall/2
   box(dark,u,y,q-d/2+.35,len,.2,d+2.3,false,0,-k*slope)
   box(timber,u,y-.07,q-d/2+.35,len-.1,.06,d+2.2,false,0,-k*slope)
   for(const v of [q+1.47,q-d-.8])box(timber,u,y-.14,v,len,.34,.09,false,0,-k*slope)
   for(let i=0;i<5;i++)box(timber,mid+k*(half*(i+.6)/5),top-.36-(half*(i+.6)/5)*Math.tan(slope),q+.7,.14,.18,1.5,true)
   metal(iron,mid+k*(run+.04),top-fall+.1,q-d/2+.35,.13,.12,d+2.3)
  }
  metal(iron,mid,top+.3,q-d/2+.35,.32,.1,d+2.34)
  // attic loggia door in timber, its narrow balcony under the gable
  box(timber,mid,6.42,q+.06,4.3,2.25,.13)
  for(const u of [-1.4,0,1.4])glazing(mid+u,6.5,q+.09,1.18,2,2+u|0)
  box(warm,mid,6.02,q+.72,7.4,.19,1.45);railing(mid,6.22,q+1.38,7.3)
  // the shop: dark glazing with the bill of fare
  shop(mid,q,10.136,'','#2b2420','#ffffff',iron)
  sign('SLADOLED    KOLAČI    BUREK',mid-1.9,2.02,q+.62,4.3,.36,'#1d1a18','#e9e3d6')
  sign('ĆEVAPI',mid+3.2,2.02,q+.62,1.7,.38,'#1d1a18','#e9e3d6')
  // terrace
  const e=q+4.15,L=l-.3,R=r+.3,W=R-L,rise=.82,y0=2.62,green=0x4b5a33
  const pitch=atan2(rise,4.25)
  box(green,mid,y0+rise/2+.12,q+2.12,W+.3,.1,hypot(4.35,rise)+.1,false,pitch)
  box(0x6b5a45,mid,y0+rise/2+.05,q+2.12,W+.2,.06,hypot(4.3,rise),false,pitch)
  box(0xe9e5da,mid,y0-.14,e-.05,W+.1,.28,.18)
  for(const u of [L+.14,R-.14])box(0xe9e5da,u,y0+.02,q+2.1,.16,.26,4.2,false,pitch)
  for(let i=0;i<5;i++){
   const u=L+.2+i*(W-.4)/4
   box(0xe6e2d6,u,.3,e-.05,.42,.34,.42);box(0xefece2,u,.62,e-.05,.27,2,.27)
   for(const k of [-1,1])if(u+k*.6>L&&u+k*.6<R)box(0xefece2,u+k*.34,2.18,e-.05,.72,.13,.15,false,0,k*.72)
  }
  // chequered floor, half a metre a tile
  for(let i=0;i<22;i++)for(let j=0;j<8;j++){const u=L+.25+i*.5,v=q+.45+j*.5;if(u<R)bar((i+j)%2?0xb9b4a8:0x4a4843,u,elevation(u,v)-level+.318,v,.495,.012,.495)}
  // letters between two yellow gables, the white board above, the ice cream figure
  const s=l+2.35
  sign('SLASTIČARNA',s,y0+.14,e+.09,3.3,.62,'#f7efe9','#d6246c','Arial Black',900)
  sign('ĆEVABDŽINICA "ZDRAVLJAK"',s+.1,y0+.86,e+.02,2.5,.46,'#f4f2ea','#6f6a66')
  for(const k of [-1.95,2.05]){fill(s+k-.62,y0+.1,e+.12,s+k+.62,y0+.1,e+.12,s+k,y0+.98,e+.12,0xf0bf1f);fill(s+k-.62,y0+.1,e-.02,s+k+.62,y0+.1,e-.02,s+k,y0+.98,e-.02,0xc99a18)}
  {
   const u=s+3.5,v=e-.05
   piece(alloy,0xe0b25a,u,y0+.12,v,.36,.62,.36,true,PI,0,cap)
   for(const [a1,b1,c1] of [[-.2,.72,0xc8332e],[.2,.72,0x2d7fc4],[0,.98,0x3fa24a],[-.12,1.22,0xf1c02c],[.16,1.2,0xe2762b]])piece(alloy,c1,u+a1,y0+b1,v,.4,.4,.4,true,0,0,globe)
  }
  // tables, chairs, stools, planters, board
  const at=(u,v)=>elevation(u,v)-level+.32
  for(const [u,v] of [[l+1.6,q+1.7],[l+4.1,q+2.9],[l+6.2,q+1.7],[l+8.1,q+3]]){
   const y=at(u,v);post(iron,u,y,v,.07,.72);piece(alloy,0x3b3029,u,y+.72,v,.92,.04,.92,true,0,0,cyl)
   for(const k of [0,1,2]){const t=k*2.1+u,x=u+.78*cos(t),z=v+.78*sin(t);box(0x2f2a27,x,y+.43,z,.42,.05,.42,true);box(0x2f2a27,x+.19*cos(t),y+.46,z+.19*sin(t),.36,.5,.05,true);for(const i of [-1,1])for(const j of [-1,1])post(iron,x+.17*i,y,z+.17*j,.03,.44)}
  }
  {
   const u=r-.7,v=q+1.35,y=at(u,v);post(iron,u,y,v,.09,1.05);piece(alloy,0xb08a5a,u,y+1.05,v,.72,.05,.72,true,0,0,cyl)
   for(const [a1,b1] of [[-.7,.1],[.1,.75],[-.55,-.65]]){post(iron,u+a1,y,v+b1,.05,.74);piece(alloy,0xb3202a,u+a1,y+.74,v+b1,.38,.07,.38,true,0,0,cyl);bar(0xb3202a,u+a1,y+.8,v+b1-.18,.34,.26,.03)}
  }
  for(const u of [r-1.2,r-4]){
   const v=e+.62,y=at(u,v);box(0xe5cf8e,u,y,v,.5,.1,.3);box(0xe5cf8e,u,y+.1,v,.2,.16,.2);box(0xe5cf8e,u,y+.24,v,1.3,.28,.42);box(0x4a3c2c,u,y+.5,v,1.2,.04,.34)
   for(let i=0;i<7;i++)piece(linen,[0xb58a2e,0x6b7a35,0xc49a3a][i%3],u-.54+i*.18,y+.48,v+(i%2-.5)*.1,.26,.2,.28,true,0,0,globe)
  }
  {const u=r-5.6,v=e+.7,y=at(u,v);for(const k of [-1,1])metal(0xeceae4,u,y,v+.2*k,.66,1.08,.04,true,.2*k);sign('ĆEVAPI',u,y+.6,v+.33,.5,.16,'#eceae4','#4a4744')}
 }
 let shopIndex=0
 const KINDS=['grocery','clothes','boutique','market','office','electro']
 function kindOf(name,i){
  if(/APOTEKA/i.test(name))return 'pharmacy'
  if(/TEHNO|OPTIKA|MOBITELI|MOBI SHOP|SKYTEC/i.test(name))return 'electro'
  if(/BUTIK|BOUTIQUE|SAMMY/i.test(name))return 'boutique'
  if(/KOLA|BUREK|CAF/i.test(name))return 'cafe'
  if(/EVROPA/i.test(name))return 'market'
  return KINDS[i%KINDS.length]
 }
 function kitShop(x,z,w,name,bg,fg,canopy){
  const i=shopIndex++,kind=kindOf(name,i*5+3)
  const [wx,wz]=world(side*x,side*(z+.33))
  const accent=name&&bg&&/^#[0-9a-f]{6}$/i.test(bg)&&bg.toLowerCase()!=='#ffffff'&&bg.toLowerCase()!=='#fff'?parseInt(bg.slice(1),16):[0x35474a,0x5a3d33,0x2d4a63,0x4a4a3a][i%4]
  const label=name?name.replace(/ {2,}/g,'  '):'' /* alije3: no invented placeholder names, a sign only where Street View was read */
  const light=accent>0xc0c0c0&&(accent&255)>0xb0?'#222':'#f6f0e7'
  return sk.frontage({x:wx,y:level+.294,z:wz,yaw:-a+(side<0?PI:0),w,kind,title:label,accent,text:/^#/.test(fg||'')&&name&&parseInt((bg||'#000').slice(1,3),16)<0xb0?fg:light,
   awning:canopy?{reach:1.7}:null,awningColors:[accent,0xf0ead8],blade:i%3===0&&w>4,ac:i%2===0})
 }
 function shop(x,z,w,name,bg,fg,frame=white,style='Arial',canopy=false){
  if(sk.ready()&&kitShop(x,z,w,name,bg,fg,canopy))return
  box(0x252a2c,x,.27,z+.056,w-.053,2.945,.16)
  const n=max(2,Math.round(w/1.39))
  for(let j=0;j<n;j++){
   const u=x+w*((j+.5)/n-.5)
   pane([0x425353,0x324446,0x465453,0x293d40][j%4],u,.302,z+.148,w/n-.062,2.467,.055)
   metal(frame,u-w/(2*n),.27,z+.187,.071,2.69,.129)
   if(j===1){
    bar(grey,u+.31,.952,z+.246,.037,.741,.058)
    bar(grey,u,.284,z+.247,w/n-.122,.073,.071)
   }else{
    bar(frame,u,.432,z+.211,w/n-.06,.154,.059)
    for(let k=0;k<3;k++)bar(0xa29e91,u,.774+k*.605,z+.199,w/n-.1,.022,.028)
   }
  }
  metal(frame,x,2.375,z+.197,w-.02,.064,.088)
  metal(frame,x+w*.5,.27,z+.187,.071,2.69,.129)
  if(name)sign(name,x,2.85,z+.315,w-.054,.712,bg,fg,style)
  if(canopy){
   piece(linen,canopy,x,2.944,z+1.033,w-.087,.094,1.904,false,.31)
   piece(linen,canopy,x,2.548,z+1.928,w-.087,.156,.08)
   for(const k of [-1,1])bar(iron,x+k*(w*.5-.144),2.6,z+1,.039,.043,1.73)
  }
 }
 const gablePositions=[],gableColors=[]
 function fill(u1,y1,v1,u2,y2,v2,u3,y3,v3,color){
  col.setHex(color)
  for(const [u,y,v] of [[u1,y1,v1],[u2,y2,v2],[u3,y3,v3]]){
   const [x,z]=world(side*u,side*v)
   gablePositions.push(x,level+y,z)
   gableColors.push(col.r,col.g,col.b)
  }
 }
 function roof(l,r,f,d,y,h,color){
  const mid=(l+r)/2,run=d/2+.28,slope=atan2(h,run)
  const cheek=color===tile?ochre:0x62514b
  for(const u of [l+.022,r-.022])fill(u,y-.02,f-d,u,y+h-.08,f-d/2,u,y-.02,f,cheek)
  for(const k of [-1,1]){
   box(color,mid,y+h*.5-.103,f-d*.5+k*run*.5,r-l+.36,.21,hypot(run,h),false,slope*k)
   for(let j=0;j<12;j++)
    metal(iron,mid,y+h*j/12,f-d*.5+k*run*(1-j/12),r-l+.39,.052,.071,true)
  }
  metal(iron,mid,y+h,f-d*.5,r-l+.46,.125,.188)
 }
 function railing(x,y,z,w){
  metal(grey,x,y,z,w,.081,.075)
  metal(grey,x,y+.862,z,w,.059,.073)
  for(let j=0;j<=8;j++)bar(0x858683,x+w*(j/8-.5),y,z,.024,.882,.024)
 }
 // The dormer cheeks enclose a recessed loggia and a pentagonal opening.
 function dormer(x,z,y,w,h,wall,open){
  const half=w*.5,run=.998,ang=atan2(run,half)
  for(const k of [-1,1]){
   box(wall,x+k*(half-.194),y-.15,z+.468,.393,h+.252,.963)
   box(wall,x+k*half*.5,y+h+.271,z+.467,hypot(half,run)+.118,.433,.978,false,0,-k*ang)
   metal(iron,x+k*half*.5,y+h+.513,z+.358,hypot(half,run)+.23,.063,1.37,false,0,-k*ang)
  }
  box(0x675849,x,y,z-.954,w-.41,h+.24,2.28)
  fill(x-w*.5,y+h+.14,z+.18,x,y+h+1.126,z+.18,x+w*.5,y+h+.14,z+.18,0x635249)
  if(open){
   glazing(x,y+.094,z+.18,w*.407,h*.84,1,true)
   box(warm,x,y-.18,z+.645,w,.21,1.126)
   railing(x,y+.01,z+.856,w-.69)
  }else glazing(x,y,z+.24,w-.943,h-.063,4)
 }

 function AC(u,y,v){
  box(0xbab7ac,u,y,v+.202,.948,.626,.422,true)
  piece(alloy,0x545250,u-.088,y+.225,v+.426,.493,.041,.493,true,PI*.5,0,cyl)
  for(let j=0;j<7;j++)bar(grey,u-.085,y+.097+j*.073,v+.454,.449,.021,.021)
  for(const k of [-1,1])bar(iron,u+k*.31,y-.048,v+.242,.058,.051,.475)
 }
 function rack(x,z,w,top=1.885){
  const y=elevation(x,z)-level+.294
  for(const k of [-1,1])post(iron,x+k*(w*.5-.076),y,z,.034,top)
  bar(iron,x,y+top,z,w,.038,.044)
  const colors=[0x3d413d,0xfaf8e4,0x9c3643,0xe1b8a0,0x439475,0x605c77,0xb6b6ad,0x224672]
  const N=Math.round(w/.176)
  for(let i=0;i<N;i++){
   const u=x+w*((i+.5)/N-.5)
   const h=.792+(i*17%5)*.093
   piece(linen,colors[i%8],u,y+top-h-.104,z,.183,h,.407,true,0,(i%3-1)*.045)
   piece(linen,colors[i%8],u,y+top-.338,z,.177,.186,.583,true,(i%2-.5)*.26)
  }
 }
 // First crossing, looking east past the yellow and white kerb.
 setSide(1,-14,-9.37)
 mass(-24.6,-4.48,-9.37,9.94,8.73,peach)
 const z=-9.37
 roof(-24.6,-4.48,z,9.94,8.74,2.1,tile)
 box(warm,-14.54,3.572,z+.136,20.124,.383,.39)
 box(ochre,-14.54,6.25,z+.063,20.14,.093,.141)
 box(warm,-14.54,8.576,z+.094,20.21,.227,.281)
 for(const u of [-22.31,-13.079]){
  box(warm,u,3.893,z+.197,3.702,2.825,.491)
  glazing(u,4.24,z+.438,2.065,1.993,2,true)
  dormer(u,z,6.754,3.762,2.121,warm,true)
 }
 for(const [u,w] of [[-18.13,1.59],[-8.421,1.965],[-5.864,1.544]]){
  glazing(u,4.266,z,w,1.681,5,true)
  glazing(u,6.892,z,w,1.279,4,false)
 }
 AC(-10.46,5.29,z)
 box(0x9cb53e,-17.476,.314,z+.162,3.241,3.217,.525)
 shop(-21.745,z,5.62,'TEHNO SHOP','#c73843','#fffdf8')
 shop(-17.438,z+.283,2.912,'OPTIKA','#636849','#f4efd9')
 for(let j=0;j<12;j++)bar(grey,-18.784+.245*j,.351,z+.624,.029,2.3,.042)
 shop(-13.32,z,5.22,'','#ddd','#444',black,'Arial',0xdac5ae)
 rack(-13.87,z+1.016,2.72)
 shop(-8.839,z,3.644,'','','',white)
 sign('VOĆE   POVRĆE',-8.704,.363,z+.354,3.292,.317,'#f9ecde','#90382b')
 box(warm,-8.839,2.639,z+.183,3.765,.921,.333)
 for(let i=0;i<18;i++){
  const u=-10.408+i*.183
  for(let j=0;j<2;j++){
   const top=.648+j*.172+.084*cos(i*1.19)
   piece(linen,[0xa95026,0xac4535,0xa09d4e,0xb38845][(i+j)%4],u,top,z+.262,.229,.222,.111,true,0,0,globe)
  }
 }
 for(let k=0;k<8;k++){
  const u=-10.246+k*.692
  piece(linen,[0x48632d,0x69713e,0x39462c][k%3],u,3.815,z+.219,.822,.369+(k%3)*.122,.529,true,0,0,green)
 }
 box(brick,-10.342,9.289,z-2.62,.539,1.75,.628)
 metal(iron,-10.342,11.028,z-2.62,.637,.121,.733)
 for(let k=0;k<3;k++){
  box(0x806a54,-22.917+k*.622,6.803,z+.591,.505,.261,.346,true)
  piece(linen,0x4f5d34,-22.917+k*.622,7.039,z+.591,.615,.266,.416,true,0,0,globe)
 }
 box(0xdfcfbc,-5.596,.289,z+.276,2.45,3.461,.56)
 box(0x8a8984,-5.596,.336,z+.578,2.151,2.574,.042)
 for(let i=0;i<22;i++)bar(0xbebcb2,-5.596,.371+.112*i,z+.605,2.136,.043,.022)
 sign('Begto',-5.806,3.195,z+.65,1.757,.519,'#e6cfba','#987630','Georgia')
 sign('GOLD',-5.111,2.965,z+.65,1.129,.258,'#e6cfba','#806224')
 for(let row=0;row<3;row++){
  for(let i=0;i<7;i++){
   const u=-23.899+i*.572,v=z+.767-.15*row,y=.302+row*.417
   box([0xf4e7d5,0xd6d9d6,0x869ba0][(row+i)%3],u,y,v,.548,.391,.438,true)
   bar(i%2?0xa73d41:0x265788,u,y+.239,v+.223,.421,.081,.012)
   bar(0x817567,u,y+.051,v+.224,.183,.059,.014)
  }
 }
 // Joined mansard block with two tall stair bays and wraparound fascia.
 setSide(1,-35,-10.04)
 const b=-10.04
 mass(-44.62,-24.62,b,13.91,8.952,ochre)
 box(0x343032,-34.62,8.947,b-7.01,19.98,2.974,10.446)
 box(graphite,-34.62,10.316,b-1.07,20.18,.281,3.843,false,1.019)
 metal(iron,-34.62,8.711,b-.032,20.204,.149,.268)
 box(iron,-34.62,3.569,b+.168,19.98,.802,.372)
 for(const u of [-34.073,-27.55]){
  dormer(u,b,8.445,3.763,2.671,warm,false)
  box(warm,u,3.676,b+.211,3.781,4.907,.939)
  glazing(u,3.952,b+.684,2.411,4.411,1)
  metal(black,u,5.828,b+.863,2.404,.183,.131)
  metal(black,u,7.889,b+.859,2.401,.134,.137)
 }
 for(const u of [-42.17,-38.69,-30.895]){
  for(let i=0;i<2;i++)glazing(u,4.168+i*2.366,b,1.576,1.665,i+2,i===0)
  box(iron,u,8.884,b-.272,2.057,2.009,1.15)
  glazing(u,9.053,b+.302,1.553,1.568,2,true)
 }
 AC(-36.87,7.146,b)
 shop(-30.146,b,10.971,'','','')
 shop(-40.115,b,8.904,'','','')
 sign('OPTIKA   OKO',-40.115,2.135,b+.299,8.81,.631,'#e9e6df','#4a4a4a')
 box(0x888d8b,-34.63,3.55,b+.593,20.13,.376,1.282)
 sign('ASA BANKA',-30.146,2.903,b+1.258,10.971,.824,'#174998','#fffefb')
 // alije3: the pharmacy moved to the Alpine house at 558 m
 sign('',-40.115,2.903,b+1.258,8.963,.824,'#2c3134','#ffffff')
 for(const u of [-44.471,-35.617,-24.816])metal(0x919190,u,.25,b+.433,.284,3.43,.836)
 for(const u of [-39.63,-38.64,-37.47]){
  for(let i=0;i<5;i++)bar([0xb7be91,0xc2d3bb,0xc0d9ca][i%3],u,.625+i*.252,b+.251,.89,.186,.03)
 }
 // Raised shopfronts with exterior blinds, balcony and a side terrace.
 setSide(1,-55,-8.23)
 const t=-8.23
 mass(-65,-46.75,t,6.48,6.348,0xdf9977)
 roof(-65,-46.75,t,6.48,6.367,2.493,tile)
 for(const u of [-62.61,-58.26,-53.33,-49.126]){
  glazing(u,4.079,t,1.819,1.581,2,true)
  box(0xc57f5f,u,3.518,t+.521,3.35,.726,1.136)
  metal(iron,u,4.212,t+1.102,3.397,.085,.084)
 }
 shop(-60.358,t,9.129,'BUTIK  Eha','#312721','#faeada',iron,'Georgia',0xddd0bc)
 shop(-51.295,t,8.921,'','#efeae2','#172435',white,'Arial',0xeeeae2)
 rack(-60.788,t+1.148,2.213)
 rack(-57.413,t+1.074,1.811)
 setSide(1,-72,-11.07)
 const q=-11.07
 mass(-76.97,-66.77,q,12.82,6.2,0xe6ddc6)
 for(let row=0;row<2;row++){
  const y=3.682+row*2.561
  for(let j=0;j<4;j++)glazing(-75.693+j*2.546,y+.216,q,1.376,1.806,2+j)
  box(warm,-71.88,y-.102,q+.721,10.204,.187,1.742)
  for(let j=0;j<4;j++)railing(-75.693+j*2.546,y+.087,q+1.516,2.556)
 }
 alpine(q)
 // alije3: the cevabdzinica terrace, the awnings and the crates of the former bakery are gone in Street View 2025 (forecourt with parked cars)
 // Opposite retail units. The varying eave heights and small roof ridges
 // distinguish the market row from a single continuous retail building.
 setSide(-1,8,-9.02)
 mass(4.47,12.69,-9.02,10.79,3.676,0x695046)
 roof(4.47,12.69,-9.02,10.79,3.64,1.477,0x68584d)
 shop(8.582,-9.02,8.047,'EVROPA','#f1ece1','#b62b30',black)
 setSide(-1,28,-8.57)
 const booths=[
  [12.71,17.101,'MOBITELI','#7b2f39','#fff3e2'],
  [17.101,21.658,'SVM MOBI SHOP','#2d3b8f','#f4f4f4'],
  [21.658,26.191,'ZLATARNA ŠABANOVIĆ','#f2e6ce','#2a201a'],
  [26.191,28.882,'LUTRIJA','#b9243b','#ffffff'],
  [28.882,34.931,'SKYTEC','#e9edf0','#37689e'],
  [34.931,41.03,'','#2b2422','#f4e4bf'],
  [41.03,46.63,'BUTIK','#ebddd6','#a5363f']
 ]
 for(const [j,[l,r,name,bg,fg]] of booths.entries()){
  const h=3.669+j%3*.104,x=(l+r)*.5,w=r-l
  mass(l,r,-8.57,9.29,h,0x54413b)
  roof(l,r,-8.57,9.29,h,1.918+j%3*.175,j%2?0x65514a:0x4e4136)
  shop(x,-8.57,w,name,bg,fg,j<4?white:iron,j===2?'Georgia':'Arial')
  if(j===1||j===4)AC(x+1.23,3.706,-8.701)
  if(j===3||j===4||j===0){
   const v=-6.8,y=elevation(x,v)-level+.301
   for(const k of [-1,1])metal(white,x,y,v+.21*k,.637,1.051,.049,true,.226*k)
   sign(name,x,y+.439,v+.417,.621,.337,bg,fg)
  }
 }
 rack(36.821,-7.446,2.608);rack(40.173,-7.328,2.744)
 rack(43.438,-7.512,2.91,2.176)
 setSide(-1,61,-7.48)
 mass(51.19,73.73,-7.48,4.93,3.57,0x60403b)
 roof(51.19,73.73,-7.48,4.93,3.586,1.861,0x494443)
 for(let i=0;i<4;i++)shop(54.025+i*5.615,-7.48,5.576,'','','',iron)
 for(let j=0;j<2;j++){
  const x=56.7+j*7.914,v=-5.914,y=elevation(x,v)-level+.306
  post(iron,x,y,v,.059,2.667)
  piece(linen,j?0x9b2735:0x453e38,x,y+2.219,v,3.501,.629,3.501,false,0,0,cap)
  box(iron,x,y,v,.702,.169,.702,true)
 }
 // The striped awnings and copper-red bands of the apartment opposite
 // the covered market are retained on the actual receding footprint.
 const apt=D.blocks.find(([,id])=>id===238961861)
 if(apt){
  setSide(-1,85,-13.1)
  for(const [x,v] of [[81.74,-13.2],[89.97,-11.94]]){
   shop(x,v,5.887,x>85?'SAMMY CO':'','#f4ebe1','#8c313c',white,'Georgia',x>85?false:0xab4654)
   for(let j=0;j<4;j++)box(rose,x,3.759+3.033*j,v+.164,6.246,.288,.488)
   rack(x-.3,v+1.13,3.145)
  }
 }

 // 01:29 to 01:52. The clothing shop continues all the way to the
 // paved delivery cut. Maintain the bend of Alije Izetbegovića at the curb.
 const curb=u=>u< -108.65?-1.22+.09088*(u+108.65):.0337*(u+72.55)
 setSide(-1,97,-11)
 shop(95.19,-11.57,4.51,'BOUTIQUE   SAMMY','#e5ded2','#9b5355',white,'Georgia')
 shop(102.22,-10.79,7.87,'','#fff','#333',graphite)
 shop(111.54,-9.77,6.61,'APOTEKA','#dbdfdb','#243d87',white)
 for(let i=0;i<13;i++){
  const u=92.64+i*.413,v=-10.54+.043*i,y=elevation(u,v)-level+.305
  const shirt=[0xeee3cd,0x8d7862,0x665141,0x958672,0xe1ddcd,0x333741,0x448967][i%7]
  const jeans=[0x58667b,0x374b68,0x495568,0x242329][i%4]
  const short=i>8
  for(const k of [-.09,.09]){
   if(!short)piece(linen,jeans,u+k,y+.06,v,.162,.86,.196,true,0,-k*.27,cyl)
   piece(linen,0xb99875,u+k,y,v+.02,.115,.11,.243,true,0,0,globe)
  }
  piece(linen,shirt,u,y+(short?.17:.871),v,.387,.62,.222,true,0,0,cyl)
  piece(linen,0xd2b79c,u,y+(short?.77:1.49),v,.123,.081,.118,true,0,0,cyl)
 }
 for(const u of [98.57,105.81]){
  box(graphite,u,.292,-7.61,.31,3.44,.35)
  box(black,u,.29,-7.61,.487,.115,.477)
 }
 box(black,102.19,3.324,-9.232,7.88,.282,3.78)
 sign('FASHION',102.19,3.04,-7.32,2.04,.454,'#d6d7cb','#342e2b')
 for(const u of [99.6,104.73])for(const v of [-3.19,-5.208]){
  post(iron,u,elevation(u,v)-level+.301,v,.1,.375)
 }
 setSide(1,-105,-11)
 // Glazed tile fascia with a row of masonry arches over the market.
 for(let i=0;i<0;i++){ // alije3: arcade now drawn by alije-3.js at 473 to 509 m
  const x=-88.2-i*3.15,z=-8.57-.116*i,y=elevation(x,z)-level
  const gold=i===5||i===6?0xe7cbba:0xcfa634
  box(gold,x,y+3.34,z,3.137,1.19,.368)
  for(let j=0;j<6;j++)bar(0x957a39,x-1.563+j*.524,y+3.348,z+.188,.013,1.18,.017)
  bar(0x957a39,x,y+3.922,z+.188,3.14,.017,.016)
  metal(iron,x,y+4.52,z,3.156,.08,.482)
  post(0xf3e7cb,x-1.575,y+.283,z,.189,2.28)
  box(0xe1d3bc,x-1.575,y+.295,z,.297,.293,.3)
  for(let j=0;j<14;j++){
   const a=PI*(j+.5)/14
   piece(render,0xe7dac7,x+1.57*cos(a),y+2.181+sin(a),z,.371,.119,.205,false,0,Math.atan2(cos(a),-1.57*sin(a)))
  }
  pane(0x4c5858,x,y+.317,z-1.63,3.134,3.26,.117)
  box(0xa9987d,x,y+3.264,z-1.011,3.152,.17,2.14)
  if(i===2||i===5)sign(i===2?'HAME':'ZLATARA',x,y+3.5,z+.227,2.632,.72,i===2?'#245238':'#9c7751','#efe6d8')
 }
 for(let j=0;j<0;j++){ // alije3: no zebra at 531 m
  const v=-4.32+j*.858
  piece(linen,0xe3e1d8,-101.762,elevation(-101.762,v)-level+.162,v,2.962,.013,.388)
 }
 // Forecourt slabs follow measured ground instead of extending a flat
 // floor through the shop row. Triangulation leaves both junctions open.
 setSide(1,0,0)
 const pads=[
  [-24.61,-3.63,-9.47,-3.62],[-45.69,-24.61,-10.12,-3.62],
  [-66,-45.69,-8.34,-3.62],[-77.14,-66,-11.17,-3.91],
  [-47.05,-3.79,3.62,9.22],[-51.1,-47.05,3.62,9.46],[-73.92,-51.1,3.62,7.57],
  [-87,-73.92,3.62,14.25],[-98,-87,3.62,13.35],[-121,-98,3.62,12.55],
  [-92.1,-86.25,-10.94,-3.62],[-111,-92.1,-12.6,-3.62],[-121,-111,-14.1,-3.62]
 ]
 function height(x,z){
  if(x<99||x>197||z< -9||z>114)return 0
  const [u,v]=local(x,z)
  for(const [l,r,b,f] of pads)if(u>=l&&u<=r&&v>=(b===3.62&&l<= -87?b+curb(u):b)&&v<=(f===-3.62&&l<= -87?f+curb(u):f))return .303
  return 0
 }
 const coord=[],uv=[],colors=[]
 for(const [l,r,b,f] of pads){
  const n=Math.ceil((r-l)/2.45),m=Math.ceil((f-b)/1.312)
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){
   col.setHex((j===1||j===m-2)?0x8f8f8c:0x9b9b97)
   for(const [a,b1] of [[0,0],[1,1],[1,0],[0,0],[0,1],[1,1]]){
    const u=l+(r-l)*(i+a)/n
    const left=b===3.62&&l<= -87?b+curb(u):b,right=f===-3.62&&l<= -87?f+curb(u):f
    const [x,z]=world(u,left+(right-left)*(j+b1)/m)
    coord.push(x,ground(x,z)+.303,z);uv.push(...stoneUV(x,z))
    colors.push(col.r,col.g,col.b)
   }
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(coord,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.computeVertexNormals()
 const slab=new T.Mesh(g,new T.MeshStandardMaterial({...boulevardStone(T,city.mats||{}),vertexColors:true}))
 slab.receiveShadow=true;slab.name='Pješački plato';root.add(slab)
 for(const v of [-3.664,3.664]){
  for(let i=0;i<75;i++){
   const x=-4.197-i*.921
   box(i%2?0xc6a550:0xdad6c9,x,elevation(x,v)-level+.132,v,.883,.203,.209,true)
  }
 }
 // Crossing paint is laid at the grade of each stripe.
 for(let j=0;j<8;j++){
  const v=-3.084+.881*j
  piece(linen,0xe4ddc9,-7.238,elevation(-7.238,v)-level+.168,v,3.098,.011,.411)
 }
 // Enameled no-parking and speed plates. Poles sit behind the kerb.
 function plate(x,v,isSpeed){
  const y=elevation(x,v)-level+.303
  post(0x787b77,x,y,v,.073,2.81)
  for(const [d,col,off] of [[.699,0xe2ddd3,0],[.658,0xb52e34,.046],[.521,isSpeed?0xf1eada:0x304c81,.073]]){
   piece(alloy,col,x,y+2.372,v+off,d,.039,d,true,PI*.5,0,cyl)
  }
  if(isSpeed)sign('40',x,y+2.221,v+.136,.341,.304,'#f1eada','#181e21')
  else for(const d of [-1,1])piece(alloy,0xbb3633,x,y+2.373,v+.104,.531,.055,.021,true,0,d*PI/4)
 }
 // Shallow-wire catenaries run between service poles on this corner.
 for(const [u,v] of [[-3.386,-16.169],[-8.574,20.154]]){
  post(0x624c3f,u,elevation(u,v)-level,v,.185,8.792)
 }
 const wires=[]
 function wire(u,v,x,z,h,drop){
  for(let j=0;j<9;j++)for(const t of [j/9,(j+1)/9]){
   const [X,Z]=world(u+(x-u)*t,v+(z-v)*t)
   wires.push(X,ground(X,Z)+h-4*drop*t*(1-t),Z)
  }
 }
 for(let i=0;i<1;i++){ // alije3: one wire pair, Street View shows thin wires only at the junction
  wire(-3.386,-16.169,-8.574,20.154,8.329-i*.343,.636+i*.301)
  wire(-3.386,-16.169,-6.18,-9.44,8.107-i*.316,.628+i*.104)
 }
 const lines=new T.BufferGeometry()
 lines.setAttribute('position',new T.Float32BufferAttribute(wires,3))
 fine.add(new T.LineSegments(lines,new T.LineBasicMaterial({color:0x363631,transparent:true,opacity:.63})))
 plate(-18.931,-4.224,false)
 plate(-51.369,-4.058,true)
 if(gablePositions.length){
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(gablePositions,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(gableColors,3));geo.computeVertexNormals()
  const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.885}))
  mesh.receiveShadow=mesh.castShadow=true;root.add(mesh)
 }
 paintSigns()
 let count=0
 for(const {material,geo,list,detail} of bins.values()){
  const m=new T.InstancedMesh(geo,material,list.length)
  list.forEach(([matrix,color],i)=>{m.setMatrixAt(i,matrix);m.setColorAt(i,col.setHex(color))})
  count+=list.length
  m.receiveShadow=true
  m.castShadow=!detail&&material!==glass
  m.computeBoundingSphere()
  ;(detail?fine:root).add(m)
 }
 soften(T,root,{ground})
 const places=[['Alije Izetbegovića · Paše Gogića',174.65,101.25,.94,.178],
  ['Alije Izetbegovića · izlozi',168.239,91.58,-.53,.032]]
 function tick(x,z,alt=0){
  const d=hypot(x-161,z-72)
  root.visible=d<361+alt*.96
  fine.visible=d<165&&alt<100
 }
 try{sk.flush&&sk.flush()}catch(e){console.error("[centre]",e)}
 info.api={tick,places,paved:(x,z)=>height(x,z)>0,height,hidden,count,labels}
 return info.api
}
