// Live, survey-aligned repairs for the streamed city. Each set of small
// fittings shares a single instance buffer, culled with its own street.
const {PI,cos,sin,atan2,hypot}=Math
const zinc=0x767b80,dark=0x263033,ivory=0xe8e5dc,wood=0x9c6744,glass=0x364b56,gold=0xd5a250
function frame(x,z,a){
 const c=cos(a),s=sin(a)
 return {x,z,a,at:(u,v)=>[x+c*u-s*v,z+s*u+c*v]}
}
const along=(x,z,u,v)=>frame(x,z,atan2(v-z,u-x))
const origin=frame(-722.44,-1272.56,-.327)
const kiosk=along(200.71,143.86,196.18,137.21)
const shops=frame(183.49,106.1,atan2(60.66,39.8)+PI)
const market=along(36.34,-484,-29.12,-460.26)
function build(city,parent,cube,mat,name,f,y,fn){
 const {T,ground}=city
 const group=new T.Group(),color=new T.Color(),o=new T.Object3D()
 group.position.set(f.x,y,f.z);group.rotation.y=-f.a
 group.name=name;group.userData.live=true
 const parts=[],pos=[],cols=[],ix=[]
 const grade=(u,v)=>ground(...f.at(u,v))-y
 function box(u,h,v,w,H,d,tone,tilt=0,roll=0,yaw=0){
  o.position.set(u,h,v);o.rotation.set(tilt,yaw,roll);o.scale.set(w,H,d);o.updateMatrix()
  parts.push([o.matrix.clone(),tone])
 }
 function face(tone,...vs){
  color.setHex(tone);const i=pos.length/3
  for(const p of vs){pos.push(...p);cols.push(color.r,color.g,color.b)}
  for(let j=2;j<vs.length;j++)ix.push(i,i+j-1,i+j)
 }
 function sign(u,h,v,w,H,label,background,ink,font){
  if(typeof document==='undefined')return
  const c=document.createElement('canvas')
  c.width=1024;c.height=Math.round(c.width*H/w)
  const g=c.getContext('2d')
  if(!g)return
  g.fillStyle=background;g.fillRect(0,0,c.width,c.height)
  g.textAlign='center';g.textBaseline='middle';g.fillStyle=ink
  g.font='bold '+Math.round(c.height*.73)+'px '+font
  g.fillText(label,512,c.height*.53,955)
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  const item=new T.Mesh(new T.PlaneGeometry(w,H),new T.MeshStandardMaterial({map,roughness:.52}))
  item.position.set(u,h,v);item.name=label;group.add(item)
 }
 fn({box,face,grade,sign})
 if(parts.length){
  const m=new T.InstancedMesh(cube,mat,parts.length)
  parts.forEach(([q,c],i)=>{m.setMatrixAt(i,q);m.setColorAt(i,color.setHex(c))})
  m.name=name+' / stolarija';m.castShadow=m.receiveShadow=true;m.computeBoundingSphere();group.add(m)
 }
 if(pos.length){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(cols,3))
  g.setIndex(ix);g.computeVertexNormals();g.computeBoundingSphere()
  const m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.87}))
  m.name=name+' / plohe';m.receiveShadow=true;m.castShadow=true;group.add(m)
 }
 // Do not submit thousands of sub-pixel window fittings in aerial
 // views. Structural repairs stay visible at all distances.
 const far=fn===shopfronts?150:fn===terraces?240:f===apartments?196:0
 if(!far)parent.add(group)
 else{
  const lod=new T.LOD()
  lod.position.copy(group.position);group.position.set(0,0,0)
  lod.name=group.name;lod.userData.live=true
  lod.addLevel(group,0);lod.addLevel(new T.Group(),far,.12)
  parent.add(lod)
 }
}
export function streetRepairs(city){
 const {T,ground,scene}=city
 const root=new T.Group(),cube=new T.BoxGeometry(),mat=new T.MeshStandardMaterial({roughness:.69,metalness:.08})
 root.name='Živinice / ulični detalji';root.userData.live=true
 const add=(...args)=>build(city,root,cube,mat,...args)
 add('Župna kuća',origin,ground(origin.x,origin.z)+1.61,parish)
 add('Alije Izetbegovića / 944846959',kiosk,9.10,mozzart)
 add('Izlozi kod pijace',shops,ground(...shops.at(28,-8.57))+.294,shopfronts)
 add('Django i Intermezzo',market,6.99,terraces)
 apartmentDetails(city,root,cube,mat)
 scene.add(root)
 return root
}

// Return walls of the two recessed verandas, plus the dormer cheeks
// between the main roof valley and the projecting front of the bay.
function parish({box,face}){
 for(const [h,H,d] of [[-1.30,1.95,12.85],[2.27,4.5,10.6]]){
  box(18.72,(h+H)/2,(14.86+d)/2,.095,H-h+.03,14.86-d,0xe6e3da)
  box(17.48,(h+H)/2,d-.059,2.52,H-h+.04,.10,0xefece3)
  box(17.47,h+.065,d+.065,2.41,.13,.06,0x8b8a83)
  box(18.63,h+.065,(14.85+d)/2,.075,.13,14.85-d,0x8b8a83)
  for(const a of [16.58,17.06,17.53])box(a,h+1.425,d+.071,.048,1.12,.072,ivory)
  for(const a of [.89,1.96])box(17.05,h+a,d+.071,1.01,.05,.072,ivory)
  box(17.05,h+.86,d+.1,1.14,.05,.18,zinc)
  box(18.48,h+1.04,d+.08,.15,.035,.052,zinc)
 }
 for(const side of [-1,1]){
  const u=25.05+2*side
  box(u-side*.05,6.05,13.71,.108,2.53,2.865,0xe7e1e0)
  // Close the two triangular gaps next to the eaves.
  const a=[u,5.06,15.065],b=[u+.86*side,5.06,15.065],c=[u+.86*side,6.70,15.065],d=[u,7.28,15.065]
  face(0xece8e5,...(side===1?[a,b,c,d]:[b,a,d,c]))
 }
}
function windowBay(box,u,h,v,w,H,trim=ivory){
 box(u,h,v,w,H,.12,trim)
 box(u,h,v+.06,w-.12,H-.14,.04,glass)
 box(u,h,v+.105,.054,H-.11,.063,trim)
 box(u,h-H/2-.022,v+.072,w+.17,.068,.26,zinc)
 box(u,h+H/2-.1,v+.106,w-.055,.13,.069,trim)
}
function mozzart({face,box}){
 // In city-7 the kiosk cut the whole 8 m end out of the existing
 // two-storey house. Its 4 m shopfront stands a further 2.3 m out.
 const W=hypot(6.65,4.53),U=W/2
 box(U,3.18,-.098,W,6.67,.205,0xc58e70)
 face(0xbd876c,[0,6.495,.004],[W,6.495,.004],[U,9.61,.004])
 for(const u of [1.37,U,6.59])windowBay(box,u,4.74,.077,1.37,1.4)
 windowBay(box,U,7.49,.067,1.27,1.02)
 box(U,6.43,.064,W,.12,.19,0xd4a68a)
 box(U,3.32,.047,W,.13,.15,0xc59779)
 box(.17,3.16,.115,.103,6.5,.11,zinc)
 box(.81,1.37,.12,1.18,2.7,.16,0x948a79)
 for(let i=0;i<18;i++)box(.81,.22+.135*i,.21,1.09,.123,.055,0xd8d3c9)
 // Tie the fascia to the house, finish the sill and glazed entry.
 for(const x of [1.85,5.92]){
  box(x,1.82,1.17,.11,3.23,2.37,0x232329)
  box(x,1.74,2.37,.087,3.14,.08,0x37363a)
 }
 box(3.865,.165,2.36,4.33,.158,.64,0x68676a)
 box(3.865,3.51,1.19,4.28,.13,2.56,0x38373c)
 box(3.865,3.46,2.49,4.22,.043,.065,0xe0b32a)
 for(const u of [2.73,5.02]){
  box(u,.77,2.172,1.03,.73,.052,0x272829)
  for(let j=0;j<3;j++)box(u,.56+.18*j,2.21,.76-.16*j,.036,.025,0xe9aa27)
 }
 box(4.2,1.36,2.245,.04,.52,.05,zinc)
}
// Glazed display bays flank the existing 1 m doors. Do not lay a new
// opaque rectangle over a shop opening. Build the fittings in the recess.
function shopfronts({box}){
 const floor=-8.24
 const stalls=[[12.71,17.101,0x923441],[17.101,21.658,0x384e90],[21.658,26.191,0xc39851],[26.191,28.882,0xc33342],[28.882,34.931,0x266d97]]
 for(const [i,[l,r,tint]] of stalls.entries()){
  const u=(l+r)/2,w=r-l,edge=i===2?0x91713e:dark
  // Coping, recessed LED tray, threshold, fluted pilasters.
  box(u,2.876,floor+.16,w-.04,.084,.44,edge)
  box(u,2.827,floor+.29,w-.17,.026,.083,0xfff2cc)
  box(u,.036,floor+.124,w-.06,.065,.32,zinc)
  for(const s of [-1,1]){
   const a=u+s*(w*.5-.081)
   box(a,1.46,floor+.045,.133,2.84,.19,edge)
   for(const b of [-.04,0,.04])box(a+b,1.46,floor+.156,.018,2.81,.04,tint)
   box(a,.23,floor+.101,.147,.33,.13,zinc)
  }
  const door=u+(i===4?1.5:0)
  for(const s of [-1,1])box(door+s*.514,1.41,floor-.025,.041,2.52,.075,edge)
  box(door,2.42,floor+.004,1,.042,.063,edge)
  for(const a of (i===4?[-1.5,.5,2.5]:[-1,1])){
   const x=u+a,W=Math.abs(a)===1.5?2.61:.79
   box(x,.53,floor+.027,W,.62,.235,i===2?0x382f2d:tint)
   box(x,.82,floor+.065,W+.045,.039,.336,edge)
   box(x,.239,floor+.148,W-.058,.035,.021,ivory)
   for(const s of [-1,1])box(x+s*W*.5,1.483,floor+.165,.028,1.34,.028,edge)
   box(x,2.156,floor+.04,W+.02,.063,.30,edge)
   if(i===2){
    // Two tiers of necklace busts and earring stands.
    for(const h of [.88,1.44]){
     box(x,h-.025,floor+.025,W,.039,.284,0xeee2c8)
     for(const j of [-.175,.175]){
      const X=x+j
      box(X,h+.045,floor+.05,.254,.068,.173,0x251e1d)
      box(X,h+.233,floor+.03,.209,.315,.094,0x28272c,-.21)
      for(const s of [-1,1]){
       box(X+.059*s,h+.245,floor+.084,.01,.178,.012,gold,-.22,-.49*s)
       box(X+.094*s,h+.309,floor+.064,.02,.024,.019,gold)
      }
      box(X,h+.15,floor+.102,.051,.054,.018,gold,0,.79)
     }
    }
   }else if(i===3){
    for(let j=0;j<4;j++){
     const y=.996+.212*j
     box(x,y,floor+.012,.66,.204,.105,ivory)
     for(let k=-1;k<2;k++)box(x+.21*k,y,floor+.076,.19,.168,.048,[0xca3a3f,0x397486,0xe7bb49][(j+k+1)%3])
     box(x,y-.018,floor+.115,.69,.04,.023,ivory)
    }
   }else if(i===4){
    const wide=W>2
    for(const X of (wide?[x-.61,x+.61]:[x])){
     const w=wide?1.075:.61
     box(X,1.431,floor+.003,w,.58,.12,dark)
     box(X,1.432,floor+.069,w-.05,.512,.028,0x466377)
     box(X,1.015,floor+.024,.067,.26,.069,zinc)
     box(X,.889,floor+.013,.363,.046,.147,dark)
     box(X,1.234,floor+.086,w-.07,.048,.017,0x65b8c7)
    }
   }else{
    for(let j=0;j<3;j++){
     const y=.89+.37*j
     box(x,y,floor+.035,W,.029,.25,ivory)
     for(let k=-1;k<2;k++){
      const X=x+k*.22
      box(X,y+.126,floor+.079,.128,.207,.054,0x252e34,-.16)
      box(X,y+.13,floor+.108,.111,.178,.013,[0x9198ad,0x56969c,0xc28c75][(k+1+j)%3],-.16)
     }
    }
   }
  }
 }
}

// Two terraces outside the long north arcade. Leave the two transverse
// park walks and the full through route under the existing awning open.
function terraces({box,grade,sign,face}){
 for(let i=0;i<22;i++){
  const u=1.583+3.165*i
  box(u,16.024,.028,1.67,.065,.187,zinc)
  if(i%4===1){
   box(u,15.95,.094,1.08,.25,.37,0xada696)
   for(let j=0;j<6;j++)box(u-.44+j*.18,15.95,.28,.135,.175,.025,zinc)
  }
 }
 for(const s of [2.30,67.23]){
  box(s,7.73,.09,.115,15.27,.131,zinc)
  for(let j=1;j<=5;j++)box(s,j*2.98,.104,.19,.084,.173,0x4a5255)
 }
 for(const [u,brand,tone,bg,ink] of [[24.25,'Django',0x364643,'#263835','#ffe2ab'],[54.61,'Intermezzo',0x765449,'#563831','#fff3db']]){
  const floor=grade(u,3.05)+.191
  box(u,2.565,1.327,9.05,.51,.14,tone)
  for(const j of [-1,1]){
   box(u+3.39*j,2.567,1.413,2.11,.048,.039,gold)
   box(u+4.49*j,1.26,.116,.18,2.44,.29,tone)
   for(let n=0;n<3;n++)box(u+(4.20-.37*n)*j,1.24,.194,.051,2.27,.072,wood)
  }
  sign(u,2.567,1.419,4.54,.467,brand,bg,ink,'Georgia')
  // Timber boards and edge strip, not a plane under the grass.
  box(u,floor-.194,4.92,9.41,.34,3.93,0x635243)
  for(let i=0;i<20;i++)box(u,floor-.022,3.061+i*.196,9.4,.05,.19,[0x9c7254,0xa57957,0x996c4e][i%3])
  const linen=brand==='Django'?0xe8dec4:0xede6da
  for(const j of [-1,1]){
   const U=u+2.29*j
   for(const side of [-1,1]){
    const x=U+2.05*side
    for(const z of [3.16,6.625]){
     box(x,floor+1.31,z,.061,2.62,.061,dark)
     box(x,floor+.06,z,.17,.11,.17,zinc)
    }
   }
   for(const z of [3.16,6.625])box(U,floor+2.50,z,4.31,.08,.08,dark)
   // Paired, pitched canvas shades with stitched end valances.
   for(const side of [-1,1]){
    box(U+side*1.11,floor+2.789,4.888,2.256,.054,3.773,linen,0,-.196*side)
    box(U+side*2.194,floor+2.484,4.888,.046,.183,3.77,tone)
    for(const z of [3.04,6.738])box(U+side*1.11,floor+2.74,z,2.256,.071,.066,zinc,0,-.196*side)
   }
   // Upholstered armchairs, wood tops and cast pedestal feet.
   for(const index of [-1,1]){
    const x=U+index*.962
    for(const z of [4.06,5.76]){
     box(x,floor+.739,z,.642,.062,.602,wood)
     box(x,floor+.384,z,.085,.729,.085,dark)
     box(x,floor+.045,z,.401,.09,.352,dark)
     for(const side of [-1,1]){
      const s=x+side*.579
      box(s,floor+.421,z,.473,.137,.497,0x898687)
      box(s+side*.213,floor+.637,z,.076,.443,.499,0x605e60,0,-side*.12)
      for(const d of [-1,1]){
       box(s,floor+.227,z+.19*d,.39,.413,.034,0x474342)
       box(s,floor+.527,z+.231*d,.426,.192,.048,0x605e60)
      }
     }
    }
   }
   for(const z of [3.809,5.95]){
    const x=u+j*4.5
    box(x,floor+.235,z,.407,.471,1.21,0x484441)
    box(x,floor+.485,z,.43,.041,1.25,zinc)
    for(let i=0;i<10;i++){
     const Z=z-.52+.11*i
     for(const side of [-1,1]){
      const j=.08*cos(i*5)
      face(i%2?0x4b6d44:0x638546,[x,floor+.473,Z-.116],[x,floor+.49,Z+.092],[x+side*.275,floor+.894+j,Z+.03])
      box(x+.108*side,floor+.585,Z,.073,.359+j,.124,0x5c7848,0,-.52*side)
     }
    }
   }
  }
 }
}
// The stepped apartment block and the market block share the original
// blue-panel UV layout. Use the actual openings on each wall, retaining
// the existing sills and centre mullions (window prototype 44).
const apartments=frame(32,-445,0)
function apartmentDetails(city,parent,cube,mat){
 const B=city.D?.blocks
 if(!B)return
 const first=B.find(([,id])=>id===198669903)?.[0],second=B.find(([,id])=>id===238952695)?.[0]
 if(first?.length!==12||second?.length!==4)return
 const f=apartments
 build(city,parent,cube,mat,'Pijaca / stambene lamele',f,0,({box})=>{
  function panel(P,k,N,base,H,floors){
   const [x,z]=P[(k+1)%P.length],[U,V]=P[k],a=atan2(V-z,U-x),L=hypot(V-z,U-x)
   const edge=frame(x,z,a),w=L/N,pane=w*246/512,h=H/floors
   function trim(u,y,v,W,T,d,c){
    const [X,Z]=edge.at(u,v)
    box(X-f.x,y,Z-f.z,W,T,d,c,0,0,-a)
   }
   // Original shop glass stops 7 cm in front of the wall. Finish
   // the arcade in dark anodised metal rather than repeating a decal.
   const posts=Math.round(L/1.99)
   trim(L/2,base+2.36,.113,L-.19,.092,.102,dark)
   trim(L/2,base+.16,.113,L-.19,.114,.131,zinc)
   for(let k=1;k<posts;k++)trim(k*L/posts,base+1.23,.109,.057,2.18,.061,0x435054)
   if(P===first){
    for(let i=1;i<floors;i++)trim(L/2,base+h*i,.048,L,.082,.121,0xcdcec7)
    trim(.13,base+H*.5,.113,.122,H,.13,zinc)
   }
   for(let j=0;j<N;j++)for(let k=1;k<floors;k++){
    const x=(j+.5)*w,y=base+h*(k+1-241.5/512),seed=(k*33+j*19+Math.floor(L))%31
    const bottom=y-h*.288,top=y+h*.28
    // Roller housing above the projecting frames. Some closed blinds
    // are intentionally left partially raised, clear of the centre bar.
    trim(x,top+.052,.116,pane+.18,.157,.25,0xe4e0d6)
    if(seed%5===2){
     const d=.22+seed*.022
     trim(x,top-d/2,.149,pane-.02,d,.053,0xccc6bc)
     trim(x,top-d,.158,pane,.048,.075,0x848681)
    }
    if(seed%7===3){
     // Side-wall condenser and two support cleats at sill height.
     const X=x+pane*.5+.50
     trim(X,bottom+.19,.205,.75,.52,.33,0xdedbd1)
     for(let i=0;i<4;i++)trim(X-.09,bottom+.055+i*.088,.387,.47,.03,.041,zinc)
     for(const u of [-.272,.272])trim(X+u,bottom-.105,.195,.048,.068,.441,0x4e5554)
    }else if(seed%8===1){
     const b=pane/2+.043
     trim(x,bottom+.028,.16,2*b+.06,.044,.312,0x676b6c)
     trim(x,bottom+.391,.282,2*b+.06,.045,.052,dark)
     for(const u of [-b,b]){
      trim(x+u,bottom+.21,.27,.032,.366,.044,dark)
      trim(x+u,bottom+.391,.148,.04,.044,.294,dark)
     }
     for(let i=1;i<8;i++)trim(x-b+i*b/4,bottom+.21,.282,.018,.344,.023,zinc)
    }
   }
  }
  ;[6,2,6,2,6,4,6,2,5,2,6,4].forEach((n,k)=>panel(first,k,n,6.97,18.71,6))
  ;[21,4,21,4].forEach((n,k)=>panel(second,k,n,6.99,15.61,5))
 })
}
