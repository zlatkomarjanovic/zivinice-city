import {upperStoreys} from './passage.js'
import {soften} from './soft-box.js'
// Layered street elevations for the two mapped blocks opposite Islamski centar.
// Dimensions in metres, vertical origin follows the Blender building centroid.
export function south({T,scene,D,ground,drawn}) {
  if(drawn?.('south'))return ()=>{}
  let state=492138
  const rand=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296)
  const pick=list=>list[Math.floor(rand()*list.length)]
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=1536
  const ctx=canvas.getContext('2d'), edge=384
  const rect=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
  const gradient=(y,h,a,b)=>{
    const g=ctx.createLinearGradient(0,y,0,y+h)
    g.addColorStop(0,a);g.addColorStop(1,b);rect(0,y,edge,h,g)
  }
  const tile=(id,paint)=>{
    ctx.save()
    ctx.translate(id%4*edge,Math.floor(id/4)*edge)
    ctx.beginPath();ctx.rect(0,0,edge,edge);ctx.clip()
    paint();ctx.restore()
  }
  const cloth=['#dedbca','#636b85','#b48c70','#49665f','#ac3940','#353341','#6e7f96','#e2af5f']
  tile(0,()=>rect(0,0,edge,edge,'#ffffff'))
  // Stucco reveals under the roof, streaking and joints.
  tile(1,()=>{
    gradient(0,edge,'#a8a498','#fffef4')
    for(let j=0;j<180;j++)rect(rand()*edge,0,rand()*8,rand()*160,'#46281709')
    for(let j=0;j<36;j++)rect(rand()*edge,edge-34*rand(),rand()*6,34,'#352e2610')
  })
  tile(2,()=>{
    rect(0,0,edge,edge,'#ad8b77')
    for(let i=0;i<32;i++) for(let j=-1;j<10;j++){
      const x=j*40+(i%2)*20,y=i*12
      rect(x,y,39,11,pick(['#a14b34','#9a5037','#b3593d','#a44d36','#934632','#995336','#ad5437']))
      rect(x,y,39,1,'#ffdca747')
      rect(x,y+10,39,1,'#4b201a80')
    }
    gradient(0,98,'#28120f83','#28120f00')
  })
  tile(3,()=>{
    gradient(0,edge,'#cccac2','#fcf9ef')
    for(let y=0;y<edge;y+=9){
      rect(0,y,edge,2,'#5b605e80')
      rect(0,y+2,edge,1,'#fffefb')
    }
  })
  for(const i of [4,5])tile(i,()=>{
    gradient(0,edge,'#0f1620','#35414b')
    rect(9,6,366,28,'#111924')
    for(const x0 of [0,edge]){
      const width=26+rand()*(i===4?83:158)
      for(let x=0;x<width;x++){
        const l=Math.round(155+Math.sin(x*.29)*38+Math.sin(x*.51)*21)
        rect(x0===0?x:edge-1-x,12,1,367,'rgb('+l+','+l+','+(l-6)+')')
      }
    }
    gradient(0,100,'#151b26ad','#151b2600')
    rect(0,356,edge,30,'#181b2499')
  })
  tile(6,()=>{
    gradient(0,edge,'#717475','#a7a9aa')
    for(let x=0;x<edge;x+=48){
      rect(x,0,4,edge,'#31302f')
      rect(x+4,0,2,edge,'#c8cacd')
    }
  })
  // Recessed shop displays. All merchandise, canopies and dressing are illustrative.
  for(const i of [7,8,9,10])tile(i,()=>{
    gradient(0,edge,'#372e2a','#181e25')
    for(let j=0;j<4;j++){
      const x=25+j*93
      rect(x,34,45,5,'#ffefce')
      const spot=ctx.createRadialGradient(x+22,42,2,x+22,42,90)
      spot.addColorStop(0,'#ffda8766');spot.addColorStop(1,'#ffdaa100')
      rect(x-75,32,195,115,spot)
    }
    if(i%2){
      for(let y=116;y<360;y+=46){
        for(let x=8;x<375;x+=14){
          const h=14+rand()*19
          rect(x,y-h,12,h,pick(cloth));rect(x+1,y-h+4,10,5,'#fff8d47a')
        }
        rect(0,y,384,4,'#b09b7c');rect(0,y+4,384,8,'#110f0dc7')
      }
    }else{
      for(const y of [114,223]){
        rect(0,y,edge,4,'#b8a896')
        for(let x=9;x<edge-15;x+=12){
          rect(x+4,y,1,17,'#fdf4d9')
          rect(x,y+14,16,59+rand()*24,pick(cloth))
          rect(x,y+14,3,82,'#0a0e174f')
        }
      }
    }
    gradient(290,94,'#08091100','#0d0f14c7')
  })
  tile(11,()=>{
    rect(0,0,edge,edge,'#dddace')
    for(let i=0;i<7;i++)rect(280,100+i*12,73,6,'#545953')
    rect(282,223,60,19,'#708998')
    ctx.fillStyle='#41484a'
    ctx.beginPath();ctx.arc(148,192,121,0,Math.PI*2);ctx.fill()
    for(let x=0;x<6;x++){
      ctx.save();ctx.translate(148,192);ctx.rotate(x*Math.PI/3)
      ctx.fillStyle='#7a7d72';ctx.beginPath();ctx.ellipse(53,4,54,22,.21,0,Math.PI*2);ctx.fill();ctx.restore()
    }
    ctx.strokeStyle='#c7c6bb';ctx.lineWidth=2
    for(let r=12;r<126;r+=9){ctx.beginPath();ctx.arc(148,192,r,0,Math.PI*2);ctx.stroke()}
    rect(146,67,4,246,'#cbccc2');rect(25,190,246,4,'#cbccc2')
  })
  tile(12,()=>{
    gradient(0,edge,'#e4dfd2','#a79b8a')
    for(let j=0;j<400;j++)rect(rand()*edge,rand()*6,rand()*7,rand()*170,'#52342310')
    for(let y=0;y<edge;y+=94)rect(0,y,edge,2,'#40393132')
  })
  // Neutral ATM label only, independent of any current operator.
  tile(13,()=>{
    rect(0,0,edge,edge,'#18384c')
    ctx.fillStyle='#f7f3e8';ctx.font='bold 148px Arial';ctx.textAlign='center'
    ctx.fillText('ATM',192,240,340)
  })
  tile(14,()=>{
    rect(0,0,edge,edge,'#eee7d8')
    for(let x=0;x<edge;x+=65)rect(x,0,16,edge,'#a5a49f')
  })
  tile(15,()=>{
    gradient(0,edge,'#444443','#62615c')
    for(let y=0;y<edge;y+=27)rect(0,y,edge,3,'#28282875')
    for(let x=0;x<edge;x+=72)rect(x,0,3,edge,'#24232083')
  })
  const grain=ctx.getImageData(0,0,1536,1536),pixels=grain.data
  for(let j=0;j<pixels.length;j+=4){
    const n=(rand()+rand()-1)*23
    for(let c=0;c<3;c++)pixels[j+c]+=n
  }
  ctx.putImageData(grain,0,0)
  const atlas=new T.CanvasTexture(canvas)
  atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=4
  const surf=new T.MeshStandardMaterial({map:atlas,roughness:.76,envMapIntensity:.29})
  const glass=new T.MeshStandardMaterial({roughness:.135,metalness:.35,envMapIntensity:1.65,
    transparent:true,opacity:.36,depthWrite:false})
  // An opaque and a transparent batch per building. The atlas index lives on
  // the instance so every window, appliance and masonry bay shares one cube.
  surf.bumpMap=atlas;surf.bumpScale=.013
  glass.userData.cityFinish='shopGlass'
  surf.userData.cityFinish='masonry'
  surf.onBeforeCompile=shader=>{
    shader.vertexShader='attribute vec2 surfaceTile;\n'+shader.vertexShader.replace('#include <uv_vertex>',`
      #include <uv_vertex>
      vec2 cell=surfaceTile;
      if(abs(normal.z)<0.9 && (abs(normal.y)<0.9 || cell.y>0.1 || cell.x<1.9)) cell=vec2(0.,3.);
      vMapUv=(cell+0.025+0.95*uv)*0.25;
      #ifdef USE_BUMPMAP
        vBumpMapUv=vMapUv;
      #endif
    `)
  }
  surf.customProgramCacheKey=()=>'southAtlas1'
  const layers=[],matrix=new T.Matrix4(),quat=new T.Quaternion(),euler=new T.Euler()
  const pos=new T.Vector3(),size=new T.Vector3()
  const goods=cloth.map(a=>parseInt(a.slice(1),16))
  const ink=0x34373a,white=0xeeeae1,frame=0xe4e0d5,stone=0xbeb9ae,steel=0x565d5f
  const brick=0xffffff
  // Each elevation is keyed to its original edge. Indices follow the footprint clockwise.
  const layouts=[
    [238953781,5,[
      [0,0xd4c7ae,5,0x294450],[1,0xbdb19f,1,0x4a4947],
      [2,0xd4c3a3,2,0x794339],[3,0xc5bba4,0,ink],[4,0xd9d0ba,1,0x375247],
      [5,0xc6bea8,0,ink],[6,0xc6b89c,2,0x32454f],[7,0xd2c6af,1,0x755048],
      [8,0xbfae91,2,0x254747],[9,0xcdbda1,0,ink],
      [10,0xd6cab6,2,0x762d2d],[11,0xc6b393,0,ink],
      [12,0xdfd6c8,1,0x463e3b],[13,0xbeb6a5,0,ink],[14,0xd4cab6,0,ink],
      [15,0xd4c8af,0,ink],[16,0xd6c6a6,2,0x1e4a65],[17,0xc5b79f,1,0x74463a],
      [18,0xc6b69a,2,0x6c372d],[19,0xc2b39c,0,ink],[20,0xc9b99e,0,ink],
      [21,0xd9c6ac,1,0x233a4a]
    ]],
    [238964237,7,[[0,0xe3d099,3,0x6e4c3b],[1,0xe1ce91,5,0x363f43],[2,0xe2cf96,3,0x244749]]]
  ]
  for(const [way,levels,faces] of layouts){
    const upper=upperStoreys(D,way)
    const footprint=upper||D.blocks.find(q=>q[1]===way)?.[0]
    if(!footprint)continue
    const X=footprint.reduce((v,p)=>v+p[0],0)/footprint.length
    const Z=footprint.reduce((v,p)=>v+p[1],0)/footprint.length
    const base=ground(X,Z),top=levels*3.05,high=levels===7
    const groups=new Map()
    for(const [i,plaster,shops,brand] of faces){
      const [x,z]=footprint[i],[ex,ez]=footprint[(i+1)%footprint.length]
      const width=Math.hypot(ex-x,ez-z),c=(ex-x)/width,s=(ez-z)/width,rot=-Math.atan2(s,c)
      const put=(u,v,y,w,d,h,color,id=0,slope=0)=>{
        // Preserve random choices in the surrounding façades while omitting
        // only ground-floor plaster, glazing and trim on the mapped passage.
        if(upper&&i===14&&y<2.87)return
        if(!groups.has(id))groups.set(id,[])
        pos.set(x+u*c+v*s,base+y+h*.5,z+u*s-v*c)
        quat.setFromEuler(euler.set(slope,rot,0,'YXZ'))
        matrix.compose(pos,quat,size.set(w,h,d))
        groups.get(id).push([matrix.clone(),color])
      }
      const pane=(u,v,y,w,h,sections,metal)=>{
        put(u,v,y,w,.035,h,pick([0xbab9b2,0xcdd1ca,0xa9adb4]),pick([4,5]))
        put(u,v+.047,y,w,.012,h,pick([0x708694,0x536977,0x94a4aa]),-1)
        for(let j=0;j<=sections;j++)put(u+w*(j/sections-.5),v+.055,y,.062,.10,h,metal)
        for(const t of [0,h-.06])put(u,v+.045,y+t,w,.12,.064,metal)
      }
      // The existing five-storey masonry block has a continuous dark converted attic.
      const bays=width>8?Math.max(1,Math.round(width/11)):1,span=width/bays
      const hasDeck=width>8
      for(let n=0;n<bays;n++){
        const mid=(n+.5)*span
        const outside=hasDeck&&!high&&[0,2,8,10,16,18,21].includes(i)
        for(let k=1;k<levels;k++){
          const y=k*3.05+.15,attic=!high&&k===levels-1
          const count=Math.max(1,Math.round(span/3.25))
          const cell=span/count
          for(let j=0;j<count;j++){
            const u=mid+(j+.5-count*.5)*cell
            const isDoor=hasDeck&&Math.abs(u-mid)<2
            const isBrick=outside&&((n+i)%2?j===0:j===count-1)&&!attic
            const tile=attic?6:isBrick?2:1
            const colour=attic?0x6a4941:isBrick?brick:plaster
            const sill=isDoor?.22:.86,ww=Math.min(cell-.52,isDoor?2.07:1.56)
            const wh=2.42-sill
            // Masonry extends past the glazing to form physical window reveals.
            put(u,.078,y-.015,cell,.19,sill+.015,colour,tile)
            put(u,.078,y+2.42,cell,.19,.63,colour,tile)
            for(const t of [-1,1])put(u+t*(cell+ww)/4,.078,y+sill,(cell-ww)/2,.19,wh,colour,tile)
            put(u,.035,y+sill,ww,.06,wh,ink)
            pane(u,.080,y+sill+.034,ww-.09,wh-.10,ww>1?2:1,pick([white,frame,white,0x917765]))
            put(u,.15,y+sill-.016,ww+.14,.255,.074,stone)
            put(u,.172,y+2.395,ww+.082,.135,.09,frame)
            if(!isDoor&&rand()<.42){
              const drop=pick([.23,.42,.64,.83,1.29])
              put(u,.154,y+2.36-drop,ww-.1,.03,drop,pick([white,stone,0xd2d4d3]),3)
            }
          }
          if(hasDeck){
            const enclosed=(i+n*3+k*7)%5<=1
            const railing=enclosed?white:outside?0x54483e:steel
            put(mid,1.195,y,3.90,.102,.21,stone,12)
            put(mid,1.21,y+.22,3.825,.076,.758,enclosed?0xd9dad4:outside?brick:plaster,enclosed?0:outside?2:12)
            put(mid,1.25,y+.98,3.93,.105,.09,railing)
            if(enclosed){
              pane(mid,1.16,y+1.06,3.785,1.74,5,railing)
              for(const t of [-1,1]){
                put(mid+1.864*t,.63,y+1.05,.07,1.145,1.77,0x586776)
                for(const j of [.24,.71,1.18])put(mid+1.898*t,j,y+1.05,.043,.054,1.8,frame)
              }
              put(mid,.71,y+2.8,3.97,1.275,.13,0xada294)
            }else{
              for(let j=0;j<=7;j++)put(mid+(j/7-.5)*3.80,1.256,y+.205,.035,.052,1.08,railing)
              put(mid,1.26,y+1.24,3.92,.06,.054,railing)
              if(rand()<.48){
                const p=mid+rand()*1.95-.98
                put(p,1.31,y+.94,1.03,.203,.212,pick([0x9d4935,0x614333,0x60423b]))
                for(let j=0;j<8;j++){
                  const h=.06+rand()*.12
                  put(p+(j-3.5)*.121,1.32,y+1.14,.13,.19,h,pick([0x3e4b27,0x606528,0x495438]))
                  put(p+(j-3.5)*.121,1.35,y+1.12+h,.043,.086,.07,pick([0xbd3444,0xc15466,0xd6b4a0]))
                }
              }
            }
            if(k%2===1){
              // The imported AC brackets are centred 2.7 m beyond the deck centre.
              put(mid+2.7,.347,y+1.107,.859,.318,.611,white,11)
              put(mid+2.7,.38,y+1.035,.918,.29,.072,steel)
              put(mid+3.107,.231,y+.23,.035,.07,.84,stone)
            }
          }
        }
        put(mid,.16,top-.014,span,.27,.208,high?0x514b43:0x69483d)
        put(mid,.20,top+.18,span+.065,.49,.074,0x484446)
        put(mid,.112,3.024,span,.24,.14,stone)
        put(mid-span*.5+.085,.246,2.87,.089,.082,top-2.77,steel)
        for(let yy=4.35;yy<top;yy+=3.05)put(mid-span*.5+.085,.246,yy,.131,.13,.062,ink)
        if(!high&&outside){
          put(mid,-3.09,top+.19,.54,.75,1.61,0x655549,6)
          put(mid,-3.09,top+1.79,.69,.875,.12,0x363839)
          put(mid,-2.18,top+.19,.35,.36,1.032,0x827367)
        }
      }
      if(high&&i===1){
        const depth=Math.hypot(footprint[0][0]-x,footprint[0][1]-z)
        const roof=0x77726e,half=depth*.5+.25,rise=2.18
        // Cross-ridge sheet roof on the taller yellow block.
        for(let j=0;j<10;j++){
          const u=(j+.5)*width/10
          for(const side of [-1,1])put(u,-depth*.5+side*half*.5,top+.2+rise*.5,width/10+.02,
            Math.hypot(half,rise),.12,roof,15,-side*Math.atan2(rise,half))
          if(j===2||j===5||j===7){
            put(u,-depth*.42,top+1.31,.48,.72,2.11,0x615950,6)
            put(u,-depth*.42,top+3.42,.69,.85,.112,ink)
          }
        }
        put(width/2,-depth*.5,top+.19+rise,width+.22,.36,.21,steel)
        for(const v of [.12,width-.12])for(let j=0;j<28;j++)
          put(v,-depth*.5,top+.17+j*rise/28,.23,depth*(1-j/28),rise/28+.002,plaster)
      }
      // The shell is stepped along the street. Keep short returns, passages and
      // the side road clear instead of extending a continuous mall across them.
      if(!shops){
        put(width/2,.105,-.28,width,.21,3.35,plaster,1)
        put(width/2,.209,-.28,width,.063,.72,0x69615a,12)
        if(width>3.35){
          put(width*.5,.23,.17,1.63,.126,2.41,ink)
          pane(width*.5,.32,.29,1.31,2.16,2,steel)
          put(width*.5,.452,1.08,.035,.073,.52,frame)
          put(width*.5,.46,2.59,2.14,.83,.10,steel,-.10)
        }
        continue
      }
      const shopW=width/shops,deep=high?.424:.677
      for(let j=0;j<shops;j++){
        const u=(j+.5)*shopW,style=(i*5+j*3)%7
        const trim=pick([0xcfc7ba,0x3c4142,0xece5d5,0x72604b])
        const accent=j===0?brand:pick([0x1e4750,0x573632,0x325747,0x554a42,0x892e36,0x392f38])
        put(u,.081,-.2,shopW,.04,3.29,0x292525)
        const panes=Math.max(2,Math.round(shopW/1.4)),step=(shopW-.27)/panes
        const door=(i+j*2)%panes
        const y0=Math.max(.165,ground(x+u*c,z+u*s)-base+.16)
        put(u,deep/2,-.32,shopW,deep+.19,y0+.32,0x787369,12)
        for(let r=0;r<panes;r++){
          const px=u+(r+.5-panes*.5)*step,isDoor=r===door
          const bottom=y0+(isDoor?0:.154),height=2.426-bottom
          const front=deep-(isDoor?.122:0)
          put(px,.132,bottom,step,.048,height,isDoor?0x3a4044:0xf2eee5,isDoor?0:7+(style%4))
          put(px,(deep+.14)*.5,bottom-.04,step,deep-.09,.072,0x736757)
          if(isDoor){
            put(px,front-.012,bottom,step-.122,.095,.19,trim)
            put(px+step*.29,front+.075,.946,.041,.047,.65,white)
            for(const yy of [.999,1.54])put(px+step*.29,front+.04,yy,.046,.095,.044,steel)
            put(px,front+.017,1.689,.31,.033,.112,0xe6e1c9)
            put(px,front+.04,1.713,.243,.023,.065,accent)
          }else{
            put(px,front,y0,step,.077,.164,trim)
            for(let q=0;q<3;q++){
              const y=.445+q*.522
              const dep=.178+q*.019
              put(px,.195+dep*.5,y,step-.072,dep,.035,0x8f7e68)
              for(let m=0;m<4;m++){
                const w=step*.151,h=(.11+rand()*.24)
                put(px+(m-1.5)*step*.204,.248+q*.024,y+.036,w,.11,h,pick(goods))
              }
            }
            if(!high&&style%2===1)put(px,front+.018,1.104,step-.06,.019,.053,0xd5c7a8)
          }
          put(px,front,bottom,step-.018,.018,height,0x597381,-1)
          put(px-step*.5,deep-.04,y0,.073,.29,2.54-y0,trim)
          put(px,front+.016,2.106,step,.085,.061,trim)
          put(px,front,2.42,step,.135,.083,trim)
          put(px,front+.018,2.158,step-.08,.025,.233,0x4e5960)
          if(isDoor)put(px,front+.135,y0-.052,step,.41,.052,0x938c7d)
        }
        const hasAwning=style<4
        const extension=high?1.36:hasAwning?1.62:1.358
        for(const t of [-1,1]){
          const px=u+t*(shopW/2-.077)
          put(px,deep*.5,-.175,.15,deep+.172,2.857,plaster,12)
          put(px,deep-.008,.27,.173,.22,2.27,trim)
          put(px,.5,2.34,.065,.98,.054,ink,-.29)
        }
        put(u,.67,2.611,shopW-.019,1.288,.088,steel)
        put(u,.36,2.625,shopW-.019,.54,.34,accent)
        if(width>10||hasAwning){
          const slope=Math.atan(.35/(extension-.05))
          put(u,extension/2+.03,2.938,shopW-.017,Math.hypot(extension-.05,.35),.079,
              accent,hasAwning?14:0,-slope)
          put(u,extension,2.447,shopW-.018,.137,.387,accent)
          put(u,extension+.043,2.44,shopW-.018,.069,.037,0xd6c8ab)
          for(let r=0;r<5;r++)put(u+(r-2)*shopW*.208,extension+.073,2.764,.016,.019,.061,0xc8bc9d)
        }else put(u,deep+.078,2.435,shopW-.018,.314,.632,accent,6)
      }
      if(!high&&i===1){
        const u=.89
        put(u,.708,.187,1.11,.46,2.27,0x323944)
        put(u,.964,.289,.915,.14,1.874,0x898e8d)
        put(u,1.04,1.27,.615,.049,.478,0x213341)
        put(u,1.077,1.31,.521,.034,.394,0x487388)
        put(u,1.09,.92,.554,.229,.08,steel)
        put(u,1.042,.687,.435,.047,.085,ink)
        put(u,1.01,2.04,.995,.166,.483,0xffffff,13)
      }
    }
    const root=new T.Group()
    root.name='Oslobođenja '+way
    for(const panes of [false,true]){
      const batches=[...groups].filter(([id])=>(id===-1)===panes)
      const count=batches.reduce((sum,[,batch])=>sum+batch.length,0)
      if(!count)continue
      const geo=new T.BoxGeometry()
      const offsets=new Float32Array(count*2)
      const mesh=new T.InstancedMesh(geo,panes?glass:surf,count)
      const colour=new T.Color()
      let instance=0
      for(const [id,batch] of batches)for(const [transform,tone] of batch){
        mesh.setMatrixAt(instance,transform);mesh.setColorAt(instance,colour.setHex(tone))
        offsets[instance*2]=id%4;offsets[instance*2+1]=3-Math.floor(id/4)
        instance++
      }
      if(!panes)geo.setAttribute('surfaceTile',new T.InstancedBufferAttribute(offsets,2))
      mesh.castShadow=!panes;mesh.receiveShadow=true
      mesh.userData.breakable=true
      root.add(mesh)
    }
    scene.add(root);soften(T,root,{ground})
    layers.push([root,X,Z,high?215:282])
  }
  return (x,z)=>{
    for(const [root,X,Z,r] of layers)root.visible=(x-X)**2+(z-Z)**2<r*r
  }
}
