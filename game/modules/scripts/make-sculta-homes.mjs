// Family houses for the city. Placement and fit are verified separately by fit-homes.mjs.
// node make-sculta-homes.mjs .venv/sculta-v051/sculta.exe
import {execFileSync} from 'node:child_process'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {freemem} from 'node:os'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import {Matrix4,Vector3,Quaternion} from 'three'
import {createHash} from 'node:crypto'
const exe=process.argv[2]||'sculta',dir='../Deliverables/Sculta 100',mats=JSON.parse(readFileSync('../Assets/PBR/index.json','utf8'))
mkdirSync(dir,{recursive:true})
const {sin,cos,atan,hypot,PI,floor,ceil}=Math,num=v=>Number(v.toFixed(5)),args=(...a)=>a.map(num).join(',')
const material={roof:'roof_tile_red',wood:'wood_natural',wall:'plaster_white',foundation:'concrete',brick:'brick_red',slate:'roof_tile_aged',iron:'metal_painted'}
const colors={curtain:[.76,.719,.662],leaf:[.078,.184,.062],roof:[.58,.14,.052],slate:[.21,.13,.105],wood:[.39,.21,.11],brick:[.55,.24,.14],iron:[.14,.17,.19],foundation:[.51,.46,.4],glass:[.42,.53,.57],sill:[.91,.86,.76],dark:[.054,.069,.067],honey:[.98,.68,.36]}
const walls=[[.97,.91,.76],[.96,.74,.5],[.84,.77,.61],[.88,.91,.84],[.93,.68,.54]]
function house(id){
 const style=id%10,group=floor(id/10)%5,n=id<50?1:2,form=n-1,family=(style+group)%5
 const w=7.5+(style%5)*.73+group*.21,d=7.7+((id*7+floor(id/10))%9)*.52,porch=1.04+.12*(style%4)
 const col={...colors,wall:walls[family]},pitch=[.53,.68,.79,.49,.62][group]+(style%3)*.035,ridge=[.5,.435,.5,.581,.5][group],top=n*2.95+.45,entry=[-.268,0,.251,-.033,.146,.022,.27,0,-.28,.038][style]*w
 const rows=[],clad=family===4||style===3||group===3?'slate':'roof'
 const part=(name,op,mat)=>rows.push(name+'_'+rows.length+' = '+op+' | mat("'+mat+'",color=('+col[mat].join(',')+'),metallic='+(mat==='iron'?.65:0)+',roughness='+(mat==='glass'?.09:mat==='iron'?.34:.81)+')')
 const box=(name,m,x,y,z,a,b,c,rx=0,ry=0,edge=0)=>part(name,'box('+args(a,b,c)+')'+(edge?' | bevel(all,'+edge+',1)':'')+(rx||ry?' | rot('+args(rx,ry,0)+')':'')+' | move('+args(x,y,z)+')',m)
 const prism=(name,m,points,a,b)=>part(name,'extrude2d(['+points.map(q=>'('+args(...q)+')').join(',')+'],'+args(a,b)+',plane="xz")',m)
 function roof(x,y,W,D,H,rise,ratio=.5){
  const left=x-W/2,right=x+W/2,crest=left+W*ratio
  prism('gable',family===2?'wood':'wall',[[left,H],[right,H],[crest,H+rise]],y-D/2,y+D/2)
  for(const [edge,sign] of [[left,-1],[right,1]]){
   const angle=atan(rise/Math.abs(edge-crest)),l=hypot(edge-crest,rise)+.48
   const midX=crest+sign*l*.5*cos(angle),midZ=H+rise+.071-l*.5*sin(angle)
   box('tiles',clad,midX,y,midZ,l,D+.85,.136,0,sign*angle*180/PI)
   for(const end of [-1,1])box('bargeboard','wood',midX,y+end*(D/2+.425),midZ-.052,l,.073,.199,0,sign*angle*180/PI)
   for(let j=1;j<=floor(l/.32);j++){
    const a=j*.32
    box('course',clad,crest+sign*a*cos(angle),y,H+rise+.14-a*sin(angle),.046,D+.84,.022,0,sign*angle*180/PI)
   }
   const gx=crest+sign*l*cos(angle),gz=H+rise-l*sin(angle)
   box('gutter','iron',gx,y,gz,.102,D+.86,.118)
   if(W>4)box('soffit','wood',edge+sign*.152,y,gz-.012,.415,D+.66,.062,0,sign*angle*180/PI)
   if(W>5){
    for(const t of [-1,1]){
     const tube=edge+sign*.065,dz=y+t*(D*.5-.11)
     part('drain','cyl(0.052,'+num(gz)+',segs=10) | move('+args(tube,dz,gz*.5)+')','iron')
     box('outlet','iron',(gx+tube)*.5,dz,gz-.04,Math.abs(gx-tube)+.08,.107,.088)
     for(let v=.46;v<gz-.16;v+=1.44)box('clip','iron',tube,dz,v,.131,.137,.048)
    }
    const count=ceil(D/.62)
    for(let j=0;j<count;j++)box('tail','wood',edge+sign*.14,y-D/2+(j+.5)*D/count,gz-.035,.43,.083,.115,0,sign*angle*180/PI)
    if(group===3||group===1&&style%2){
     for(let a=.58;a<l-.41;a+=.82)for(let j=-2;j<=2;j++){
      const at=a+.379
      if(sign<0&&at<1.95&&j>=0)continue
      const x=crest+sign*at*cos(angle),z=H+rise+.21-at*sin(angle)
      box('collector','dark',x,y+j*1.053,z,.803,1.032,.048,0,sign*angle*180/PI)
      for(let h=-1;h<2;h++)box('bus','iron',x+sign*.029*sin(angle),y+j*1.053+h*.315,z+.029*cos(angle),.79,.008,.009,0,sign*angle*180/PI)
     }
    }
   }
  }
  part('ridge','cyl(0.12,'+num(D+.94)+',segs=12,axis=y) | move('+args(crest,y,H+rise+.116)+')',clad)
 }
 box('foot','foundation',0,0,.225,w+.06,d+.06,.45)
 for(const a of [-1,1])for(const b of [-1,1]){
  if(group===0||group===4){
   for(let k=0;k<floor((top-.52)/.35);k++){
    const W=k%2?.28:.43
    box('quoin',group===4?'brick':'sill',a*(w/2-W/2+.034),b*(d/2-.109),.636+.35*k,W,.284,.321)
   }
  }else box('reveal',group===2?'brick':'sill',a*(w/2-.126),b*(d/2-.063),top*.5+.19,.298,.191,top-.41)
 }
 box('masonry','wall',0,0,(top+.45)/2,w,d,top-.45)
 roof(0,0,w,d,top,w*pitch*.5,ridge)
 if(group===0||group===4){
  // Paired gabled dormers. Their cheeks extend below the tile surface.
  const angle=atan(pitch),R=top+w*pitch*.5
  const X=w*.285,H=R-X*pitch+.965
  for(const v of group===0?[0]:[-d*.218,d*.218]){
   const W=1.51,L=1.49
   box('dormer',group===4?'wood':'wall',X,v,H-.78,L,W,1.56)
   for(const side of [-1,1]){
    box('dormer_roof',clad,X,v+side*.425,H+.27,L+.38,1.012,.104,-side*29)
    box('dormer_fascia','wood',X+L*.5+.179,v+side*.425,H+.214,.061,1.02,.109,-side*29)
   }
   box('dormer_cap','wood',X,v,H+.149,L,W*.57,.308)
   box('dormer_pane','glass',X+L*.5+.021,v,H-.548,.056,W*.73,.813)
   for(const k of [-1,0,1])box('dormer_jamb','sill',X+L*.5+.062,v+k*W*.367,H-.548,.049,.067,.888)
   for(const k of [-1,1])box('dormer_sash','sill',X+L*.5+.059,v,H-.548+k*.426,.121,W*.81,.072)
  }
 }
 const chim=w*(ridge-.5)-.78,z=top+w*pitch*.5
 box('stack','brick',chim,.17*d,z-.38,.58,.59,2.4)
 box('coping','foundation',chim,.17*d,z+.88,.73,.74,.13,0,0,.015)
 part('flue','cyl(0.125,0.29,segs=14) | move('+args(chim,.17*d,z+1.09)+')','iron')
 for(const sign of [-1,1])for(let q=0;q<n;q++){
  const Y=.45+q*2.95
  if(q)box('course','sill',0,sign*(d/2+.04),Y,w,.085,.088)
  for(const side of [false,true]){
   const width=side?d:w,cols=width>9.2?4:3
   for(let k=0;k<cols;k++){
    const u=((k+.5)/cols-.5)*width
    if(!side&&sign<0&&Math.abs(u-entry)<(family===2||family===0?2.28:1.98))continue
    if(side&&Math.abs(u)>width/2-1)continue
    const sash=(name,m,h,v,l,a,b,c)=>side?box(name,m,sign*(w/2+l),u+h,Y+v,b,a,c):box(name,m,u+h,sign*(d/2+l),Y+v,a,b,c)
    const size=side?1.12:family===2?1.65:1.38,frame=family%2?'wood':'sill'
    sash('lining','dark',0,1.57,.038,size+.11,.095,1.48)
    sash('pane','glass',0,1.57,.112,size,.018,1.37)
    const fall=(k+family+q+style+(side?2:0)+(sign<0?1:0))%5
    if(fall!==2)for(const j of [-1,1])for(let r=0;r<=fall+1;r++){
     const x=j*(size*.5-.083-r*.062)
     sash('fold','curtain',x,1.57,.092-(r%2)*.006,.069,.012,1.314)
    }
    for(const m of [-1,1]){
     sash('jamb',frame,m*size*.5,1.57,.139,.068,.074,1.46)
     sash('sash',frame,0,1.57+m*.697,.14,size+.091,.082,.067)
    }
    sash('mullion',frame,-.08,1.57,.137,.05,.06,1.365)
    sash('sill','foundation',0,.803,.121,size+.24,.31,.078)
    sash('transom_bar',frame,0,1.924,.149,size,.062,.047)
    for(const t of [-1,1]){
     sash('weatherstrip','dark',t*(size*.5-.045),1.57,.128,.015,.036,1.325)
     sash('latch','iron',t*.059-.08,1.51,.186,.025,.041,.136)
    }
    if(group===2||style===4){
     const r=(id+q+k+(sign<0?3:0))%8
     for(let t=0;t<r;t++)sash('slat','sill',0,2.2-t*.081,.205,size+.018,.043,.074)
    }
    if(family===1||family===3)sash('roller','sill',0,2.34,.13,size+.18,.24,.178)
    if(family===0||family===2)for(const t of [-1,1]){
     sash('shutter','wood',t*(size*.5+.207),1.57,.068,.285,.105,1.418)
     for(const v of [1.13,1.97])sash('hinge','iron',t*(size*.5+.207),v,.136,.235,.052,.044)
    }
   }
  }
 }
 const f=-d*.5
 box('door','wood',entry,f-.045,1.51,1.12,.105,2.12)
 for(const a of [-1,1])box('jamb','sill',entry+a*.599,f-.1,1.53,.08,.22,2.16)
 box('transom','glass',entry,f-.118,2.37,1,.052,.28)
 for(let i=0;i<4;i++)box('door_panel','wood',entry,f-.107,.755+i*.39,.898,.077,.32,0,0,.014)
 box('handle','iron',entry+.424,f-.173,1.42,.163,.058,.043)
 const pw=style===1?2.88:2.12+.11*(group%3)
 for(const v of [.79,1.25,1.69,2.11])box('hinge','iron',entry-.524,f-.177,v,.046,.042,.113)
 box('lamp_base','iron',entry+.805,f-.109,2.084,.21,.211,.378)
 box('porchlight','honey',entry+.805,f-.225,2.09,.124,.043,.275)
 box('letter','iron',entry-.813,f-.108,1.49,.304,.19,.257)
 box('letter_slot','dark',entry-.813,f-.208,1.52,.22,.02,.034)
 box('landing','foundation',entry,f-porch*.5,.22,pw,porch,.44)
 for(let j=1;j<3;j++)box('step','foundation',entry,f-porch-.3*(j-.5),.22-.074*j,pw+.1,.31,.44-.148*j,0,0,.011)
 for(const a of [-1,1]){
  const xx=entry+a*(pw*.5-.15)
  box('post','wood',xx,f-porch+.2,1.75,.177,.177,2.62,0,0,.009)
  box('post_base','brick',xx,f-porch+.2,.77,.31,.31,.66)
  box('handrail','wood',xx,f-porch*.5,1.26,.085,porch-.2,.089)
  for(let j=0;j<6;j++)box('spindle','iron',xx,f-.16-j*(porch-.56)/5,.851,.032,.032,.813)
 }
 if(form===0||form===2){
  box('soffit','wood',entry,f-porch*.5,3.04,pw+.28,porch+.12,.18)
  roof(entry,f-porch*.5,pw+.28,porch+.12,3.13,.51)
 }else{
  box('door','glass',entry,f-.066,4.43,1.22,.134,2.18)
  for(const dx of [-.61,0,.61])box('jamb','sill',entry+dx,f-.15,4.43,.071,.08,2.18)
  for(const v of [3.34,5.52])box('sash','sill',entry,f-.15,v,1.29,.08,.07)
  box('balcony','foundation',entry,f-porch*.5,3.17,pw+.24,porch+.14,.26)
  box('rail','iron',entry,f-porch,4.221,pw+.18,.07,.07)
  for(let j=0;j<=15;j++)box('spindle','iron',entry+(j/15-.5)*pw,f-porch,3.75,.04,.04,.93)
  for(const a of [-1,1]){
   box('rail','iron',entry+a*pw*.5,f-porch*.5,4.22,.07,porch,.07)
   for(let j=1;j<11;j++)box('spindle','iron',entry+a*pw*.5,f-porch*j/11,3.75,.04,.04,.93)
  }
 }
 if(group===2&&style%2===0){
  // The back terrace stays within the two side walls.
  const Y=d/2+.50
  box('canopy','wood',0,Y,2.89,w*.54,1.02,.083)
  for(const a of [-1,1])box('bracket','iron',a*w*.227,Y-.1,2.662,.079,.83,.088,24)
 }
 if(group===4||group===1){
  for(const a of [-1,1]){
   const X=w/2+.34
   box('canopy','iron',a*X,0,2.994,.83,d*.66,.048,0,a*9)
   for(let j=0;j<=12;j++)box('rib','wood',a*X,(j/12-.5)*d*.66,3.036,.85,.038,.044,0,a*9)
  }
 }
 if(group===0||group===3){
  const x=w*(ridge-.5)
  box('attic','dark',x,d/2+.039,top+.84,.87,.094,.952)
  box('attic_glass','glass',x,d/2+.102,top+.84,.764,.059,.845)
  box('attic_bar','sill',x,d/2+.143,top+.84,.038,.036,.878)
  box('attic_bar','sill',x,d/2+.143,top+.84,.809,.036,.038)
 }
 if(n===2){
  const y=f-porch-.132
  for(const q of [-1,1]){
   const x=entry+q*pw*.283
   box('trough','brick',x,y,3.98,pw*.37,.245,.225)
   box('humus','dark',x,y,4.098,pw*.35,.208,.025)
   for(const k of [-1,1])box('hook','iron',x+k*pw*.125,y,3.852,.043,.345,.034)
   for(let j=0;j<6;j++)box('flower','leaf',x+(j-2.5)*.116,y,4.16+.044*sin(j+style),.136,.153,.152,11,12,.03)
  }
 }
 const a=w*(ridge-.5)
 for(let k=0;k<5;k++)box('louvre','wood',a,f-.055,top+.32+k*.098,.58,.12,.062,-14)
 specs.push({w,d,n,entry,porch,top})
 rows.push('assert grounded(foot_0)')
 return rows.join('\n')
}
// Apply existing CC0 scans in physical metres. Match the dominant face plane
// on sharp edges and run roof courses parallel to each ridge.
function texture(path){
 const original=readFileSync(path),offset=20+original.readUInt32LE(12)
 const j=JSON.parse(original.subarray(20,offset)),raw=original.subarray(offset+8)
 const chunks=[raw];let length=raw.length
 function add(buf,target){
  const id=j.bufferViews.push({buffer:0,byteOffset:length,byteLength:buf.length,target})-1
  const padding=Buffer.alloc((4-buf.length%4)%4)
  chunks.push(buf,padding);length+=buf.length+padding.length
  return id
 }
 function read(idx){
  const a=j.accessors[idx],v=j.bufferViews[a.bufferView]
  assert(a.componentType===5126&&a.type==='VEC3'&&!v.byteStride)
  return new Float32Array(raw.buffer,raw.byteOffset+(v.byteOffset||0)+(a.byteOffset||0),3*a.count)
 }
 j.images=[];j.textures=[]
 for(const mat of j.materials){
  if(mat.name==='glass'){
   mat.alphaMode='BLEND';mat.doubleSided=false
   mat.pbrMetallicRoughness.baseColorFactor=[.23,.34,.4,.36]
   mat.pbrMetallicRoughness.metallicFactor=.56
  }
  const code=material[mat.name];if(!code)continue
  const info=mats[code];assert.equal(info.license,'CC0')
  const tex=suffix=>{
   const bufferView=add(readFileSync('../Assets/PBR/'+code+'_'+suffix+'.jpg'))
   const source=j.images.push({name:code+'_'+suffix,bufferView,mimeType:'image/jpeg',extras:{source:info.source,license:info.license}})-1
   return {index:j.textures.push({source})-1}
  }
  const p=mat.pbrMetallicRoughness
  p.baseColorTexture=tex('col')
  p.baseColorFactor=p.baseColorFactor.map((x,i)=>i===3?1:Math.min(1,x/info.mean[i]))
  if(code==='roof_tile_red')p.baseColorFactor=[.7,.66,.57,1]
  p.metallicRoughnessTexture=tex('arm');p.roughnessFactor=1
  mat.occlusionTexture={...p.metallicRoughnessTexture,strength:.57}
  mat.normalTexture={...tex('nor'),scale:.75}
 }
 // SCULTA reuses an arbitrarily scaled box even for differently rotated roof
 // elements. Derive the UVs after applying each node, not at prototype scale.
 const originals=j.meshes
 j.meshes=[]
 for(const node of j.nodes){
  const mesh=originals[node.mesh]
  node.mesh=j.meshes.push({...mesh,primitives:mesh.primitives.map(p=>({...p,attributes:{...p.attributes}}))})-1
  const transform=new Matrix4().compose(new Vector3(...(node.translation||[0,0,0])),new Quaternion(...(node.rotation||[0,0,0,1])),new Vector3(...(node.scale||[1,1,1])))
  const norm=transform.clone().invert().transpose()
  for(const prim of j.meshes[node.mesh].primitives){
  const q=prim.attributes,verts=read(q.POSITION),normal=read(q.NORMAL)
  const code=material[j.materials[prim.material].name];if(!code)continue
  const size=mats[code].size,uv=new Float32Array(verts.length/3*2)
  for(let i=0,k=0;i<verts.length;i+=3){
   const {x,y,z}=new Vector3().fromArray(verts,i).applyMatrix4(transform)
   const {x:nx,y:ny,z:nz}=new Vector3().fromArray(normal,i).transformDirection(norm)
   if(code.startsWith('roof')&&Math.abs(ny)>.35){
    uv[k++]=(Math.abs(nz)>Math.abs(nx)?x:z)/size
    uv[k++]=-y/(Math.sqrt(nx*nx+nz*nz)||1)/size
   }else{
    uv[k++]=(Math.abs(nx)>Math.abs(nz)?z:x)/size
    uv[k++]=(Math.abs(ny)>.78?z:-y)/size
   }
  }
  assert(uv.every(Number.isFinite))
  q.TEXCOORD_0=j.accessors.push({bufferView:add(Buffer.from(uv.buffer),34962),componentType:5126,count:uv.length/2,type:'VEC2'})-1
 }
 }
 j.buffers[0].byteLength=length
 const json=Buffer.from(JSON.stringify(j)),padding=Buffer.alloc((4-json.length%4)%4,32)
 const top=Buffer.from(original.subarray(0,20)),bin=Buffer.from(original.subarray(offset,offset+8))
 top.writeUInt32LE(28+json.length+padding.length+length,8);top.writeUInt32LE(json.length+padding.length,12);bin.writeUInt32LE(length,0)
 writeFileSync(path,Buffer.concat([top,json,padding,bin,...chunks]))
}
const thumbs=[],ids=new Set(),specs=[]
for(let id=0;id<Number(process.argv[3]||100);id++){
 if(freemem()<4.25*2**30)throw Error('Waiting for more free RAM')
 const source=house(id),stem=dir+'/kuca-'+String(id+1).padStart(3,'0')
 writeFileSync(stem+'.sculta',source)
 const result=execFileSync(exe,['eval','--scene','--strict','--unit','m','--no-fs','--out',stem+'.glb','--render',stem+'.png','--view','iso','--size','360','-'],{input:source,encoding:'utf8',maxBuffer:2e6})
 assert.equal(result.match(/WT=ok NM=0/g)?.length,source.split('\n').length-1)
 texture(stem+'.glb')
 ids.add(createHash('sha256').update(readFileSync(stem+'.glb')).digest('hex'))
 thumbs.push({input:stem+'.png',left:(id%10)*360,top:floor(id/10)*360})
 console.log(stem,source.split('\n').length,'parts')
}
assert.equal(ids.size,thumbs.length)
writeFileSync(dir+'/models.json',JSON.stringify(specs))
await sharp({create:{width:3600,height:3600,channels:3,background:'white'}}).composite(thumbs).png().toFile(dir+'/pregled.png')
