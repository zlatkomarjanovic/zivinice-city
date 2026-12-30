// Facade kits aligned with mapped outlines. Openings and frontage are estimates.
import {inTurns} from './engine/in-turns.js'
import {clearMasses} from './fuel.js'
// everything of the base mesh that lies on the ground stays when a building goes
const GROUND=/^(park|yard|pitch|square|plaza|road|path|rail|water|stripe|grass|forest|field)$/
import {openLevel,stripPlaces,REPLACED} from './m18-strip.js'
import {hallsSteps} from './halls.js'
export function corridor(city,data){return inTurns(city,corridorSteps(city,data))}
export function* corridorSteps(city,data){
 const {T,D,scene,ground,tex}=city
 // Keep paving queries, authored halls, fields and colliders in both paths.
 const inTiles=city.drawn?.('corridor')
 // The shops of m18-strip.js stand on these outlines. Their old walls leave the base mesh
 // before windows() reads it for frames.
 openLevel(D)
 if(city.chunks&&city.mats)clearMasses(D,city.chunks,city.mats,REPLACED,Object.keys(city.mats).filter(k=>!GROUND.test(k)))
 // 238690823 is Druga osnovna: second-school.js gives it its own front.
 const authored=new Set([...REPLACED,238690823])
 const facades=data.facades.filter(([i])=>!authored.has(D.blocks[i][1]))
 const cells=new Map(),masks=new Map(),signs=[]
 const box=new T.BoxGeometry(),dummy=new T.Object3D(),tint=new T.Color()
 const metal=new T.MeshStandardMaterial({roughness:.65,metalness:.16,envMapIntensity:.44})
 const glass=new T.MeshStandardMaterial({roughness:.18,metalness:0,envMapIntensity:.7})
 metal.userData.cityFinish='masonry'
 glass.userData.cityFinish='shopGlass'
 const loading=new T.MeshStandardMaterial({
   map:tex.asphalt_02||null,normalMap:tex.asphalt_02_nor||null,
   normalScale:new T.Vector2(.72,.72),roughnessMap:tex.asphalt_02_rough||null,
   roughness:.92,color:0xded5c8,vertexColors:true,side:T.DoubleSide})
 loading.userData.cityFinish='road'
 const concrete=new T.MeshStandardMaterial({
   map:tex.concrete_pavers_02||null,normalMap:tex.concrete_pavers_02_nor||null,
   roughnessMap:tex.concrete_pavers_02_rough||null,normalScale:new T.Vector2(.58,.58),
   color:0xd4cec4,roughness:.88,side:T.DoubleSide,envMapIntensity:.23})
 concrete.userData.cityFinish='paved'
 const orient=(a,b,x,z)=>(b[0]-a[0])*(z-a[1])-(b[1]-a[1])*(x-a[0])
 function paved(x,z){
   const set=masks.get(Math.floor(x/12)*2048+Math.floor(z/12))
   if(set)for(const [a,b,c] of set)
     if(orient(a,b,x,z)<.01&&orient(b,c,x,z)<.01&&orient(c,a,x,z)<.01)return true
   return false
 }
 const dark=0x293337,shadow=0x1a2024,light=0xe6e3d9,alloy=0x88969b
 const panes=[0x344853,0x43545c,0x3b515c,0x36474e,0x56636b,0x354956]
 for(const [idx,front,side,Y,H,kind,label,reach,tris] of facades){
   yield
   const [p,oid]=D.blocks[idx],seed=Math.abs(oid)%613
   const cellId=Math.floor(p[0][0]/224)*2048+Math.floor(p[0][1]/224)
   if(!cells.has(cellId))cells.set(cellId,{sets:[[],[],[]],apron:[],uv:[],yards:[],finish:[],yardUV:[]})
   const {sets,apron,uv,yards,finish,yardUV}=cells.get(cellId)
   const dock=kind==='hall'||kind==='factory'||kind==='garage'
   const A=p[front],B=p[(front+1)%p.length],width=Math.hypot(B[0]-A[0],B[1]-A[1])
   for(let j=0;j<tris.length;j+=3){
     let a=tris[j],b=tris[j+1],c=tris[j+2]
     if(orient(a,b,...c)>0)[b,c]=[c,b]
     if(!inTiles)for(const [x,z] of [a,b,c]){
       if(dock){
         const u=((B[0]-A[0])*(x-A[0])+(B[1]-A[1])*(z-A[1]))/width
         const v=((B[1]-A[1])*(x-A[0])-(B[0]-A[0])*(z-A[1]))/width
         const edge=Math.max(.46,Math.min(1,.48+.23*v))
         const weather=.91+.11*Math.sin(.36*u+.28*v)+.08*Math.cos(.91*v-.41*u)
         const tone=edge*weather
         yards.push(x,ground(x,z)+.173,z);yardUV.push(u/4.4,v/4.4)
         finish.push(tone,tone*.99,tone*.944)
       }else{
         apron.push(x,ground(x,z)+.171,z)
         uv.push(x/3.1,z/3.1)
       }
     }
     const u=[a[0],b[0],c[0]],v=[a[1],b[1],c[1]]
     for(let i=Math.floor(Math.min(...u)/12);i<=Math.floor(Math.max(...u)/12);i++)
       for(let k=Math.floor(Math.min(...v)/12);k<=Math.floor(Math.max(...v)/12);k++){
         const id=i*2048+k
         if(!masks.has(id))masks.set(id,[])
         masks.get(id).push([a,b,c])
       }
   }
   // halls, workshops and garages are whole buildings of halls.js, only the yard is laid here
   if(dock||inTiles)continue
   const retail=kind==='retail',school=kind==='school'
   const shed=['factory','hall','garage'].includes(kind)
   const body=school?0xdcccb1:[0xa9b0ad,0xdbd6c8,0xafb7bc,0x8b999e,0xc4c8c5,0xdddeda][seed%6]
   const accent=school?0x864f35:[0x305369,0x485961,0x8a322c,0x303e48,0x4d655b,0x6a3533,0x536271][seed%7]
   for(const e of [front,side]){
     if(e<0||e===side&&retail)continue
     const main=e===front,a=p[e],b=p[(e+1)%p.length]
     const L=Math.hypot(b[0]-a[0],b[1]-a[1])
     const dx=(b[0]-a[0])/L,dz=(b[1]-a[1])/L,yaw=-Math.atan2(dz,dx)
     const X=(u,v)=>a[0]+dx*u+dz*v,Z=(u,v)=>a[1]+dz*u-dx*v
     const floor=u=>ground(X(u,.31),Z(u,.31))-Y+.17
     const h=retail?Math.min(H,3.18):H
     // Dimensions in the wall's own coordinate frame, y measured from the sill.
     function part(u,y,v,w,height,depth,rgb,level=0){
       if(w<=.002||depth<=.002||height<=.002)return
       dummy.position.set(X(u,v),Y+y+height/2,Z(u,v))
       dummy.rotation.y=yaw
       dummy.scale.set(w,height,depth)
       dummy.updateMatrix()
       sets[level].push([dummy.matrix.clone(),rgb])
     }
     function glazing(u,y,w,hh,count,opening=false){
       if(hh<.39||w<.8)return
       part(u,y,.14,w,hh,.085,dark)
       const gw=(w-.082)/count
       for(let j=0;j<count;j++){
         const x=u+(j+.5-count/2)*gw
         part(x,y+.07,.188,gw-.047,hh-.14,.026,panes[(j+seed)%6],1)
         if(j)part(x-gw*.5,y,.219,.055,hh,.067,alloy,2)
       }
       if(hh>1.65)part(u,y+hh-.48,.218,w,.048,.055,alloy,2)
       part(u,y-.045,.22,w+.095,.084,.21,alloy)
       part(u,y+hh-.016,.212,w+.085,.071,.14,light,2)
       if(opening){
         for(const d of [-1,1]){
           part(u+d*.116,y+.76,.269,.031,.56,.049,light,2)
           part(u+d*.5,y+1.38,.218,.7,.055,.01,light,2)
         }
         part(u,y-.27,.254,w+.12,.285,.45,0x838688)
       }
     }
     function overhead(u,y,w,hh){
       // Zinc roller shutter, rubber seal, lift channels and inset vision panes.
       part(u,y-.17,.158,w+.27,hh+.31,.125,shadow)
       part(u,y,.233,w,hh,.069,body)
       part(u,y-.055,.264,w,.16,.115,dark)
       for(let t=.5;t<hh;t+=.47)part(u,y+t,.274,w,.022,.023,0x69777b,2)
       for(let j=-1;j<=1;j++){
         part(u+j*w*.275,y+hh*.58,.282,w*.228,.295,.028,dark)
         part(u+j*w*.275,y+hh*.58+.044,.31,w*.194,.193,.033,0x536a76,1)
       }
       part(u,y+hh,.28,w+.43,.255,.34,accent)
       for(const d of [-1,1]){
         const x=u+d*(w*.5+.093)
         part(x,y,.246,.159,hh,.188,alloy)
         if(reach>=1){
           part(x,y-.18,.775,.146,.995,.146,0xe5aa3d,2)
           for(const q of [.27,.59])part(x,y+q,.775,.148,.123,.148,dark,2)
         }
       }
     }
     part(L/2,-1.69,.051,L-.048,h+1.67,.114,body)
     part(L/2,-1.7,.116,L-.066,2.18,.066,0x777a76)
     part(L/2,h-.16,.14,L,.158,.28,alloy)
     part(L/2,h-.43,.115,L,.267,.145,accent)
     const bays=Math.max(1,Math.round(L/(shed?6.6:school?4.6:4.1)))
     const step=(L-.38)/bays
     const door=seed%bays
     for(let j=0;j<=bays;j++){
       const u=.19+j*step,y=floor(u)
       part(u,y-.32,.138,.168,h-.12-y,.195,school?accent:light)
       if(j===bays||j===0||j%5===0){
         part(u,y,.266,.103,h-.16-y,.111,alloy)
         for(let t=y+.45;t<h-.33;t+=1.9)part(u,t,.273,.124,.06,.131,dark,2)
       }
       if(j===bays)continue
       const x=u+step/2,bottom=floor(x)
       const entry=main&&door===j,roll=main&&shed&&(entry||kind==='garage'||(seed+j)%4===0)
       if(shed){
         const hh=Math.min(h-2.08-bottom,4.16)
         if(roll){
           overhead(x,bottom,Math.min(step-.82,4.25),hh)
           const hood=bottom+hh+.42
           // Shield above the bay lamp with an inset lens and two brackets.
           if(hood+.25<h-.43){
             part(x,hood,.294,1.13,.091,.388,dark,1)
             part(x,hood-.053,.367,.988,.057,.194,0xe5e3cf,1)
             for(const d of [-1,1])part(x+d*.36,hood-.17,.198,.041,.17,.135,alloy,2)
           }
         }
         if(!roll&&main&&(j===door+1||j===door-1&&door===bays-1))
           glazing(x,bottom+.045,1.38,2.24,2,true)
         if(!roll&&seed%3===1)glazing(x,bottom+1.31,step*.64,1.05,4)
         glazing(x,h-1.63,step-.72,.89,Math.max(3,Math.round(step/1.28)))
         for(let u2=.38;u2<step-.27;u2+=.43)
           part(u+u2,roll?bottom+hh+.32:bottom+.5,.119,.035,roll?h-.76-bottom-hh:h-.97-bottom,.032,alloy,2)
       }else{
         const base=entry?bottom+.075:Math.max(.48,bottom+(school?.86:.26))
         const width=entry?Math.min(step-.59,2.36):step-(school?.88:.52)
         const stop=retail?2.56:2.79
         glazing(x,base,width,Math.min(stop-base,entry?2.48:2.27),entry?2:3,entry)
         if(!retail)for(let y=4.09;y<h-1.65;y+=3.1)
           glazing(x,y,step-(school?1.05:.86),1.44,3)
         if(entry){
           const len=reach-.08
           part(x,stop+.11,len*.5+.15,step-.06,.142,len,accent)
           part(x,stop+.03,len*.5+.15,step-.08,.081,len,alloy)
           for(const q of [-1,1])part(x+q*step*.36,stop-.097,len*.5+.15,.092,.143,len*.91,dark,2)
         }
       }
     }
     if(main&&label){
       const w=Math.min(9.6,L-.44,Math.max(3.6,label.length*.49)),sh=retail?.49:Math.min(.93,h*.15)
       const sy=retail?2.695:h-sh-.29
       const x=Math.min(L-.22-w*.5,Math.max(.22+w*.5,.19+step*(door+.5)))
       part(x,sy,.29,w,sh,.215,dark)
       signs.push([X(x,.405),Y+sy+sh*.5,Z(x,.405),yaw+Math.PI,w-.055,sh-.053,label])
     }
   }
 }

 const works=yield* hallsSteps(city,facades,paved)
 yield
 if(city.chunks&&city.mats)clearMasses(D,city.chunks,city.mats,[...works.done],Object.keys(city.mats).filter(k=>!GROUND.test(k)))
 D.hallReport=works

 yield
 // Authored kit pieces in the yards (m18): floodlight masts, wrapped pallet stock,
 // gatehouses, sliding gates and pylon signs. Placed only on the mapped yard surface.
 try{
  const kit=city.kit,props={}
  if(kit)for(const [idx,front,,,,kind,label] of facades){
   if(front<0||works.done.has(D.blocks[idx][1]))continue
   const [p,oid]=D.blocks[idx],seed=Math.abs(oid)%613
   const a=p[front],b=p[(front+1)%p.length],L=Math.hypot(b[0]-a[0],b[1]-a[1])
   if(L<10)continue
   const dx=(b[0]-a[0])/L,dz=(b[1]-a[1])/L,yaw=Math.atan2(dz,-dx)
   const put=(name,u,v,yw=yaw,sc=1)=>{
    if(!kit.has(name))return false
    const x=a[0]+dx*u+dz*v,z=a[1]+dz*u-dx*v
    if(!paved(x,z))return false
    ;(props[name]||(props[name]=[])).push([x,ground(x,z),z,yw,sc])
    return true
   }
   const shed=['factory','hall','garage'].includes(kind)
   if(L>24&&seed%4===1&&!put('retail_billboard',L*.5,13,yaw))put('retail_billboard',L*.5,9,yaw)
   if(shed){
    put('industry_floodlight',L-1.4,2.6)
    if(L>34)put('industry_floodlight',1.4,2.6)
    if(seed%2===0)put('industry_pallets',L*.25+seed%9,5.4)
    if(seed%3===0&&L>26)put('industry_pallets',L*.62,6.2,yaw+Math.PI)
    if(kind==='factory'&&seed%2===1){
     if(!put('industry_gatehouse',L+5.5,9,yaw+Math.PI/2))put('industry_gatehouse',-5.5,9,yaw-Math.PI/2)
    }
    if(kind==='factory'&&L>40)put('industry_gate',L+10,12,yaw+Math.PI/2)
   }else if(kind==='retail'&&L>18){
    if(!put('retail_totem',L+3.2,7.5,yaw))put('retail_totem',-3.2,7.5,yaw)
   }
  }
  for(const [name,rows] of Object.entries(props)){
   const f=kit.field(name,rows,{near:[60,160],far:420,shadowFar:120})
   scene.add(f.group)
  }
 }catch(e){console.error('[m18]',e)}
 const visible=[]
 function attach(mesh,range,detail){
   mesh.castShadow=!!detail
   mesh.receiveShadow=true
   mesh.name='Živinice / M-18 and industrial sites'
   if(mesh.isInstancedMesh)mesh.computeBoundingSphere()
   else mesh.geometry.computeBoundingSphere()
   const {center,radius}=mesh.boundingSphere||mesh.geometry.boundingSphere
   scene.add(mesh)
   visible.push([mesh,center.x,center.z,(range+radius)**2])
 }
 const attrib=(g,k,data,n)=>g.setAttribute(k,new T.Float32BufferAttribute(data,n))
 for(const {sets,apron,uv,yards,finish,yardUV} of cells.values()){
  yield
   if(yards.length){
     const g=new T.BufferGeometry()
     attrib(g,'position',yards,3);attrib(g,'uv',yardUV,2);attrib(g,'color',finish,3)
     g.computeVertexNormals()
     attach(new T.Mesh(g,loading),720,false)
   }
   if(apron.length){
     const g=new T.BufferGeometry()
     attrib(g,'position',apron,3);attrib(g,'uv',uv,2)
     g.computeVertexNormals()
     attach(new T.Mesh(g,concrete),720,false)
   }
   sets.forEach((list,i)=>{
     if(!list.length)return
     const m=new T.InstancedMesh(box,i===1?glass:metal,list.length)
     list.forEach(([matrix,color],j)=>{
       m.setMatrixAt(j,matrix)
       m.setColorAt(j,tint.setHex(color))
     })
     attach(m,[420,298,99][i],i===0)
   })
 }
 // A single atlas for all labels, with the spelling kept from the map.
 if(signs.length){
   const canvas=document.createElement('canvas')
   canvas.width=512;canvas.height=signs.length*64
   const ctx=canvas.getContext('2d')
   ctx.fillStyle='#283137';ctx.fillRect(0,0,512,canvas.height)
   ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#f5f3e9'
   const pos=[],uv=[],index=[]
   signs.forEach(([x,y,z,yaw,w,h,label],j)=>{
     const dx=Math.cos(yaw)*w*.5,dz=-Math.sin(yaw)*w*.5
     ctx.font='bold 46px Arial, sans-serif'
     ctx.fillText(label,256,j*64+34,Math.min(484,w/h*59))
     const bottom=1-(j+.985)/signs.length,top=1-(j+.015)/signs.length
     pos.push(x-dx,y-h*.5,z-dz,x+dx,y-h*.5,z+dz,x+dx,y+h*.5,z+dz,x-dx,y+h*.5,z-dz)
     uv.push(0,bottom,1,bottom,1,top,0,top)
     const q=j*4
     index.push(q,q+1,q+2,q,q+2,q+3)
   })
   const g=new T.BufferGeometry(),map=new T.CanvasTexture(canvas)
   map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
   attrib(g,'position',pos,3);attrib(g,'uv',uv,2)
   g.setIndex(index);g.computeVertexNormals()
   const m=new T.Mesh(g,new T.MeshStandardMaterial({map,roughness:.61}))
   m.receiveShadow=true
   scene.add(m)
 }
 const tick=(x,z,alt=0)=>{
   works.tick(x,z,alt)
   for(const [obj,u,v,d] of visible)obj.visible=(x-u)**2+(z-v)**2+alt*alt<d
 }
 // The yards of m18-strip.js are laid later, on the graded ground of the bridges.
 return {paved:(x,z)=>paved(x,z)||!!D.m18Strip?.paved?.(x,z),tick,
  places:[...data.major.map(m=>[m.name,...m.view]),...stripPlaces(D)]}
}
