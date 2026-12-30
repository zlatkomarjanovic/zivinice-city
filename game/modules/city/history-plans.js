// Interpretations for the timeline only. No collisions, terrain edits, replacement
// of today's buildings, or additions to the streamed city. The public notices give
// locations and uses, not final architectural plans. Dimensions and finishes are
// illustrative. Stages reveal elements, they don't predict construction schedules.
const {cos,sin,atan2,hypot,PI}=Math
const stone=0xe9e2d3, trim=0xfff4dc, paving=0xd8d4c9, dark=0x485a61, glass=0x82a8b3, wood=0xb98e68

export function futurePlans({T,scene,D,ground,site}){
  if(site.until!==2030)return null
  const make=site.id==='grad'?park:site.id==='konjuh'?station:site.id==='gradska'?walk:null
  if(!make)return null
  const root=new T.Group(),batches=new Map(),shapes=new Map(),objects=[]
  root.name='Prijedlog · '+site.title
  const put=(stage,color,x,y,z,w,h,d,yaw=0,shape='box',slope=0)=>{
    const key=stage+shape
    if(!batches.has(key))batches.set(key,{stage,shape,rows:[]})
    batches.get(key).rows.push({color,x,y,z,w,h,d,yaw,slope})
  }
  const at=(x,h,z)=>[x,ground(x,z)+h,z]
  // Fit each short section to the survey. Overlap at the joints to close bends.
  function band(stage,a,b,width,lift,color){
    const [x,z]=a,[u,v]=b,y=ground(x,z),h=ground(u,v),L=hypot(u-x,v-z)
    if(L<.01)return
    const thickness=lift+.12
    put(stage,color,(x+u)/2,(y+h)/2+lift-thickness/2,(z+v)/2,width,thickness,hypot(L,h-y)+.16,
      atan2(u-x,v-z),'box',-atan2(h-y,L))
  }
  const pose=make({T,D,ground,at,put,band})
  if(!pose||!batches.size)return null
  const dummy=new T.Object3D(),ink=new T.Color()
  for(const {stage,shape,rows} of batches.values()){
    if(!shapes.has(shape))shapes.set(shape,shape==='tree'?new T.IcosahedronGeometry(.5,1):
      shape==='disc'?new T.CylinderGeometry(.5,.5,1,40):new T.BoxGeometry())
    const material=new T.MeshStandardMaterial({roughness:.73,metalness:.06,depthWrite:true,emissive:0x171c1e,polygonOffset:true,polygonOffsetFactor:-1})
    const mesh=new T.InstancedMesh(shapes.get(shape),material,rows.length)
    mesh.name=site.id+' / '+stage+' / '+shape
    rows.forEach(({x,y,z,w,h,d,yaw,slope,color},i)=>{
      dummy.position.set(x,y,z)
      dummy.rotation.set(slope,yaw,0,'YXZ')
      dummy.scale.set(w,h,d)
      dummy.updateMatrix()
      mesh.setMatrixAt(i,dummy.matrix)
      mesh.setColorAt(i,ink.setHex(color))
    })
    mesh.computeBoundingSphere()
    mesh.castShadow=mesh.receiveShadow=true
    mesh.renderOrder=1+Math.round(stage*100)
    objects.push({stage,mesh})
    root.add(mesh)
  }
  root.visible=false
  scene.add(root)
  let disposed=false
  return {...pose,root,
    set(progress){
      if(disposed)return
      root.visible=Number.isFinite(progress)&&progress>0
      if(!root.visible)return
      for(const {mesh,stage} of objects){
        const p=Math.min(1,Math.max(0,(progress-stage)/(site.id==='konjuh'?.048:.21)))
        mesh.visible=p>0
        mesh.count=Math.ceil(mesh.instanceMatrix.count*p)
      }
    },
    dispose(){
      if(disposed)return
      disposed=true
      scene.remove(root)
      for(const {mesh} of objects){mesh.material.dispose();mesh.dispose()}
      for(const geo of shapes.values())geo.dispose()
    }
  }
}

// Službeni glasnik 11/2026, pp. 163-165. Two mixed-use buildings, P+8 and
// P+6, between I ulica, Željeznička and the bus station. Orient to the actual
// corner of the streets. Keep the existing station and public roads clear.
function station({at,ground,put}){
  const yaw=atan2(51.14,79.44),c=cos(yaw),s=sin(yaw)
  function building(u,v,w,d,levels){
    const x=68.26-u*c-v*s,z=152.7+u*s-v*c,floor=ground(x,z)+.26
    const add=(stage,color,a,y,b,W,H,D,r=0)=>put(stage,color,x+a*c+b*s,floor+y,z-a*s+b*c,W,H,D,yaw+r)
    add(0,paving,0,-.41,0,w+1,.82,d+1)
    for(let i=0;i<=levels;i++){
      const base=i?3.9+(i-1)*3.1:0,h=i?3.1:3.9,stage=.05+.69*i/levels
      add(stage,i?stone:dark,0,base+h/2,0,w-.24,h,d-.24)
      add(stage,trim,0,base+h-.12,0,w+.18,.24,d+.18)
      for(let side=0;side<4;side++){
        const angle=side*PI/2,U=cos(angle),V=sin(angle)
        const length=side%2?d:w,depth=(side%2?w:d)/2,n=Math.floor(length/3)
        const face=(color,t,y,b,W,H,D)=>add(stage,color,t*U+b*V,y,-t*V+b*U,W,H,D,angle)
        for(let j=0;j<n;j++){
          const t=length*((j+.5)/n-.5),span=length/n
          const balcony=i>0 && (side===0||side===2) && (j===1||j===n-2)
          const wh=i&&!balcony?1.57:h-.65,ww=i?span*.65:span*.88
          face(j%3===0?0x617f8c:glass,t,base+h-.43-wh/2,depth-.06,ww,wh,.16)
          face(trim,t,base+h-.43-wh/2,depth+.04,.07,wh,.07)
          if(balcony){
            face(trim,t,base+.08,depth+.43,span,.16,1.23)
            face(dark,t,base+1.1,depth+1,span,.06,.07)
            face(glass,t,base+.6,depth+1,span,.94,.04)
          }
        }
      }
    }
    add(.81,dark,0,3.92+levels*3.1,0,w-.6,.12,d-.6)
    add(.81,stone,0,5.08+levels*3.1,-1.3,4.6,2.3,3.4)
  }
  building(62,40.4,14.6,13.6,8)
  building(89.8,34,9.6,17,6)
  return {focus:at(-15,10,166),eye:at(46,51,207)}
}

// The city's December 2026 concept includes a loop, fountain square and
// recreation along the left bank. Use the open bank beside the footbridge.
// https://www.bh-index.com/zivinice-osigurale-gotovo-100-000-km-za-prve-radove-na-gradskom-parku-uz-oskovu/
function park({D,ground,put,band,at}){
  const channel=D.roads.find(([kind,,path,name])=>kind==='river'&&name==='Oskova'&&
    path.some(([x,z])=>Math.abs(x+89)<3&&Math.abs(z-408)<3))
  if(!channel)return null
  const [,,path]=channel
  const bank=z=>{
    for(let i=1;i<path.length;i++){
      const [a,b]=path[i-1],[c,d]=path[i]
      if((z-b)*(z-d)<=0&&b!==d)return a+(c-a)*(z-b)/(d-b)
    }
  }
  const cx=bank(412)-32,cz=412
  if(!Number.isFinite(cx))return null
  const point=(i,r=15)=>[cx+r*cos(i*PI/36)+11*sin(i*PI/36),cz+60*sin(i*PI/36)]
  for(let i=0;i<72;i++){
    const a=point(i),b=point(i+1)
    band(0,a,b,3.6,.17,paving)
    band(.15,point(i,13.8),point(i+1,13.8),1.1,.186,wood)
    if(i%4===1){
      const [x,z]=point(i,20),y=ground(x,z),h=4.1+i%3
      put(.51,wood,x,y+1.3,z,.22,2.7,.22)
      for(let j=0;j<9;j++){
        const a=i+j*2.4,r=sin(j*PI/9)
        put(.52,j%2?0x729568:0x69895d,x+r*cos(a),y+h*(.48+j*.05),z+r*sin(a),2.06,h*.42,1.92,a,'tree')
      }
    }
  }
  band(.1,[-142.63,417.43],[cx,cz],3,.2,paving)
  band(.1,[cx,cz],point(0),3,.2,paving)
  band(.1,[-146.64,323.07],point(54),3,.17,paving)
  const y=ground(cx,cz)
  for(const [stage,col,w,h,t] of [[.2,paving,19,.10,.69],[.32,stone,7.8,.51,.34],[.42,0x74b9c5,7.2,.55,.14],[.62,0xc3eff4,.38,2,3.1]]){
    put(stage,col,cx,y+h,cz,w,t,w,0,'disc')
  }
  for(let i=0;i<12;i++){
    const a=i*PI/6
    put(.64,0xc3eff4,cx+2.35*cos(a),y+1.2,cz+2.35*sin(a),.14,1.25,.14,0,'disc')
    if(i%6!==0)put(.72,wood,cx+8.1*cos(a),y+.66,cz+8.1*sin(a),2,.42,.51,PI/2-a)
  }
  // Recreation court with markings, connected to the loop.
  const X=cx-6,Z=cz-30,Y=ground(X,Z)
  put(.36,0x658c89,X,Y-.04,Z,10,.52,17)
  for(const side of [-1,1]){
    put(.61,trim,X+4.7*side,Y+.23,Z,.1,.035,16.3)
    put(.61,trim,X,Y+.23,Z+8.12*side,9.5,.035,.1)
  }
  put(.61,trim,X,Y+.23,Z,9.5,.035,.1)
  band(.36,[X,Z],[X+15,Z],2,.15,paving)
  return {focus:at(cx,1.3,408),eye:at(cx+102,121,450)}
}

// Parallel to the east kerb on Alije Izetbegovića, leaving openings at the
// two mapped side streets. The 2027 draft names the endpoints only.
function walk({D,ground,put,band,at}){
  const street=D.roads.find(([kind,,p,name])=>kind==='road'&&name==='Alije Izetbegovića'&&
    p.some(([x,z])=>Math.abs(x+59.3)<.1&&Math.abs(z+472.48)<.1))
  if(!street)return null
  const [,w,path]=street,points=path.filter(([,z])=>z<=-310&&z>=-473).sort((a,b)=>a[1]-b[1])
  if(points.length<3)return null
  for(let j=1;j<points.length;j++){
    const [x,z]=points[j-1],[u,v]=points[j],L=hypot(u-x,v-z),n=Math.ceil(L/2)
    if(L<.01)continue
    const c=(v-z)/L,s=(u-x)/L,yaw=atan2(s,c)
    const p=(k,d)=>[x+(u-x)*k/n+c*d,z+(v-z)*k/n-s*d]
    for(let i=0;i<n;i++){
      const [,b]=p(i+.5,0)
      if([-472.48,-434.78,-364.4].some(Z=>Math.abs(b-Z)<5.5))continue
      band(0,p(i,w/2+1.95),p(i+1,w/2+1.95),3.05,.367,paving)
      for(const d of [.61,3.25])band(.22,p(i,w/2+d),p(i+1,w/2+d),.15,.384,wood)
      if(i%9===4&&b< -372){
        const [X,Z]=p(i+.5,w/2+3.18),Y=ground(X,Z)
        put(.55,dark,X,Y+2.28,Z,.11,4.0,.11)
        put(.72,trim,X,Y+4.27,Z,.24,.15,.95,yaw)
      }
    }
  }
  return {focus:at(-32,1,-407),eye:at(-67,49,-480)}
}
