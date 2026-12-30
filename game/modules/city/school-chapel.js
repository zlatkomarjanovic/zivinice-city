// Kapelica sv. Ante beside the school, after the frontal photograph and the street film of 2026.
// Cream corners and gable around a white recess, a pointed cream arch over a dark double door,
// red granite tablet, maroon plinth, clay tiles and a small square bell turret.
// Frame: s to the right when you face the door, t towards I ulica. Heights over the forecourt.
import {kit,finishOf,turned,place} from './school-kit.js'
const {PI,cos,sin,hypot,atan2}=Math
export const at=turned(-487.3,-752.6,-1.5428)
export const size={w:1.67,l:2.72,eave:3.4,apex:5.2,court:[-15.1,2.62]}
// Forecourt from the door to the pavement of I ulica, 5.2 m between the two thuja rows.
// Before December 2026 it was 3.64 m wide: z -754.185 to -750.548.
export const court=[[-505.16,-755.17],[-490.05,-755.17],[-490.05,-749.97],[-505.16,-749.97]],level=.207
export const thujas=[-1,1].flatMap(k=>Array.from({length:9},(_,j)=>[-491.3-j*1.55,-752.57+k*3.12,2.7+.5*((j*7+(k>0?3:0))%5)/5,'thuja']))
export function chapelBuild(city,body,detail){
 const {T}=city,K=kit(city,at),{g,fine,poly,box,bar,tube,wall,window,archLine,ringFaces,tiles,pave}=K
 const Y=g(0,3)+level,{w,l,eave:E,apex:A}=size,h=v=>Y+v,low=Y-.8
 const slope=(A-E)/w

 // Side walls with a white panel and three narrow arched windows each.
 for(const k of [-1,1]){
  const a=k<0?[-w,-l]:[w,l],b=k<0?[-w,l]:[w,-l],list=[-1.45,0,1.45].map(u=>({u:l+u-.2,U:l+u+.2,y:h(1.2),Y:h(2.62),arch:true}))
  const panel={u:.5,U:2*l-.5,y:h(.42),Y:h(3.02)}
  const F=wall('chapelCream',a,b,low,h(E),[panel],{skin:[[h(.27),'maroon'],[99,'chapelCream']]})
  ringFaces(F,'chapelCream',[[panel.u,panel.y],[panel.U,panel.y],[panel.U,panel.Y],[panel.u,panel.Y]],0,-.045)
  const d=(b[1]-a[1])/(2*l),R=wall('chapelWhite',[a[0]-k*.045,a[1]+d*.5],[a[0]-k*.045,b[1]-d*.5],h(.42),h(3.02),list.map(q=>({...q,u:q.u-.5,U:q.U-.5})))
  for(const q of list)window(R,{...q,u:q.u-.5,U:q.U-.5},{depth:.14,pattern:1,cross:.62,w:.035,frame:'door',sill:'chapelCream',room:.9})
 }
 // Front and rear: gable of cream render around the recess.
 const outline=(y0)=>[[-w,y0],[w,y0],[w,h(E)],[0,h(A)],[-w,h(E)]]
 const inner=[[-1.24,h(.3)],[1.24,h(.3)],[1.24,h(2.9)],[0,h(4.27)],[-1.24,h(2.9)]]
 const z=l,frontQ=(p,o)=>[p[0],p[1],z+o]
 poly('chapelCream',outline(low).map(p=>[p[0],p[1],-z]),[0,0,-1])
 {
  const O=outline(h(.3))
  O.forEach((p,i)=>{const j=(i+1)%5;poly('chapelCream',[frontQ(p,0),frontQ(O[j],0),frontQ(inner[j],0),frontQ(inner[i],0)],[0,0,1])})
  poly('maroon',[[-w,low,z],[w,low,z],[w,h(.3),z],[-w,h(.3),z]],[0,0,1])
  const F={W:(u,y,o=0)=>[u,y,z+o],d:[1,0],out:[0,0,1],key:'chapelCream'}
  ringFaces(F,'chapelCream',inner,0,-.05)
  // White field, cut out for the door.
  const D={u:-.51,U:.51,y:h(.3),Y:h(2.36)},R=.42,peak=h(3.24),spring=h(2.5)
  poly('chapelWhite',[[-1.24,D.y],[D.u,D.y],[D.u,D.Y],[-1.24,D.Y]].map(p=>frontQ(p,-.05)),[0,0,1]);poly('chapelWhite',[[D.U,D.y],[1.24,D.y],[1.24,D.Y],[D.U,D.Y]].map(p=>frontQ(p,-.05)),[0,0,1])
  poly('chapelWhite',[[-1.24,D.Y],[1.24,D.Y],[1.24,h(2.9)],[0,h(4.27)],[-1.24,h(2.9)]].map(p=>frontQ(p,-.05)),[0,0,1])
  // Door reveal, two leaves with glass behind wrought iron, panels below.
  const o=-.32
  ringFaces(F,'chapelWhite',[[D.u,D.y],[D.U,D.y],[D.U,D.Y],[D.u,D.Y]],-.05,o)
  // Dark board behind both leaves, so that the joint between them does not show daylight.
  poly('room',[[D.u,D.y,z+o-.065],[D.U,D.y,z+o-.065],[D.U,D.Y,z+o-.065],[D.u,D.Y,z+o-.065]],[0,0,1])
  for(const k of [-1,1]){
   const a=k<0?D.u:.008,b=k<0?-.008:D.U,q=(u,y,U,V,p)=>[[u,y],[U,y],[U,V],[u,V]].map(c=>[c[0],c[1],z+p])
   for(const [u,y,U,V] of [[a,D.y,a+.085,D.Y],[b-.085,D.y,b,D.Y],[a+.085,D.y,b-.085,h(.44)],[a+.085,h(1.06),b-.085,h(1.2)],[a+.085,D.Y-.1,b-.085,D.Y]])poly('door',q(u,y,U,V,o),[0,0,1])
   poly('door',q(a+.085,h(.44),b-.085,h(1.06),o-.025),[0,0,1]);poly('room',q(a+.085,h(1.2),b-.085,D.Y-.1,o-.06),[0,0,1])
   poly('glass',q(a+.085,h(1.2),b-.085,D.Y-.1,o-.035),[0,0,1])
   fine(()=>{
    box('door',a+.13,h(.5),z+o-.025,b-.13,h(.72),z+o-.005,'n');box('door',a+.13,h(.79),z+o-.025,b-.13,h(1),z+o-.005,'n')
    // Scroll work: two uprights, three rings and four volutes in each leaf.
    const m=(a+b)/2
    for(const u of [m-.1,m,m+.1])bar('iron',[u,h(1.2),z+o-.015],[u,D.Y-.1,z+o-.015],.011)
    const loop=(u,y,r,f=0,t=2*PI)=>{for(let i=0;i<12;i++){const c=f+(t-f)*i/12,e=f+(t-f)*(i+1)/12;bar('iron',[u+r*cos(c),y+r*sin(c),z+o-.012],[u+r*cos(e),y+r*sin(e),z+o-.012],.011,.011,false)}}
    for(const y of [1.34,1.73,2.12])loop(m,h(y),.055)
    for(const [y,f] of [[1.52,0],[1.93,PI]])for(const s of [-1,1])loop(m+s*.1,h(y),.075,f,f+PI)
   })
  }
  fine(()=>{tube('steel',[[.05,h(1.1),z+o],[.05,h(1.1),z+o+.06],[.15,h(1.1),z+o+.06]],.011,6);box('steel',.03,h(1.02),z+o,.07,h(1.17),z+o+.006,'n')})
  poly('maroon',[[D.u,D.y,z+.02],[D.U,D.y,z+.02],[D.U,D.y,z+o],[D.u,D.y,z+o]],[0,1,0])
  // Pointed arch, imposts and the short pilasters that end above mid height.
  const curve=(r,p,b)=>archLine({u:-r,U:r,y:0,Y:p,rise:p-b,point:true},0,16),out=curve(.74,h(3.5),spring),ins=curve(R+.05,peak+.03,spring),f=.055
  for(let i=0;i<16;i++){
   const q=[out[i],out[i+1],ins[i+1],ins[i]],m=[(out[i][0]+out[i+1][0])/2,(out[i][1]+out[i+1][1])/2-spring]
   poly('chapelCream',q.map(p=>frontQ(p,f)),[0,0,1]);poly('chapelCream',[frontQ(out[i],f),frontQ(out[i+1],f),frontQ(out[i+1],-.05),frontQ(out[i],-.05)],[m[0],m[1],0])
   poly('chapelCream',[frontQ(ins[i],f),frontQ(ins[i+1],f),frontQ(ins[i+1],-.05),frontQ(ins[i],-.05)],[-m[0],-m[1]-.01,0])
  }
  for(const k of [-1,1]){
   const s=(a,b)=>k<0?[-b,-a]:[a,b],[a,b]=s(.42,.78),[c,d]=s(.54,.73),[e,p]=s(.52,.75)
   box('chapelCream',a,spring-.13,z-.05,b,spring+.02,z+.075,'n');box('chapelCream',c,h(1.72),z-.05,d,spring-.13,z+.045,'nt');box('chapelCream',e,h(1.64),z-.05,p,h(1.72),z+.06,'n')
  }
  box('chapelCream',-.52,spring-.13,z-.05,.52,spring+.02,z+.03,'n')
  // Tablet under the arch.
  poly('granite',[[-R-.05,spring+.02],[R+.05,spring+.02],...ins.slice().reverse().filter(p=>p[1]>spring+.03)].map(p=>frontQ(p,.012)),[0,0,1])
  // Cross above the arch.
  box('chapelCream',-.045,h(3.6),z-.05,.045,h(4.08),z+.03,'n');for(const [a,b] of [[-.2,-.045],[.045,.2]])box('chapelCream',a,h(3.86),z-.05,b,h(3.94),z+.03,'n')
  // Threshold stone, chipped plinth face and the blue number plate.
  box('maroon',-.86,low,z,.92,h(.14),z+.27,'nb');box('maroon',-w-.03,low,z,w+.03,h(.27),z+.03,'nb')
  box('blue',1.36,h(1.73),z,1.53,h(1.92),z+.012,'n')
 }
 for(const k of [-1,1])box('maroon',k<0?-w-.03:w,low,-l,k<0?-w:w+.03,h(.27),l+.03,'b'+(k<0?'e':'w'))
 // Clay tiles in courses, pale sheet verge at both gables, ridge tiles and gutters.
 const over=.14,ex=w+.17,ey=h(E)-.17*slope+.07,ay=h(A)+.07
 for(const k of [-1,1]){
  tiles('tileChapel',[k*ex,ey,-l-over],[k*ex,ey,l+over],[0,ay,-l-over],[0,ay,l+over])
  poly('soffit',[[k*ex,ey-.05,-l-over],[k*ex,ey-.05,l+over],[0,ay-.05,l+over],[0,ay-.05,-l-over]],[k*.2,-1,0])
  for(const [t,e] of [[l+over,1],[-l-over,-1]]){
   const q=(s,y,d,o)=>[s,y+d,t+o*e]
   poly('verge',[q(k*(ex+.02),ey,-.13,.02),q(0,ay,-.13,.02),q(0,ay,.09,.02),q(k*(ex+.02),ey,.09,.02)],[0,0,e])
   poly('verge',[q(k*(ex+.02),ey,.09,.02),q(0,ay,.09,.02),q(0,ay,.09,-.13),q(k*(ex+.02),ey,.09,-.13)],[k*.4,1,0])
   poly('verge',[q(k*(ex+.02),ey,-.13,.02),q(0,ay,-.13,.02),q(0,ay,-.13,-.1),q(k*(ex+.02),ey,-.13,-.1)],[k*-.4,-1,0])
  }
  K.gutter('verge',[k*(ex+.05),ey-.02,-l-over],[k*(ex+.05),ey-.02,l+over],.05)
 }
 for(let i=0;i<16;i++){const t=-l-.1+i*(2*l+.2)/16,u=t+(2*l+.2)/16+.02;tube('tileChapel',[[0,ay+.005+.012*(i%2),t],[0,ay+.005+.012*(i%2),u]],.085,8,true)}
 // Bell turret: cream corners, white panels, arched openings, white pyramid and cross.
 {
  const c=2.02,r=.44,y0=h(A)-.62,y1=h(6.28),q={u:.29,U:.59,y:h(5.55),Y:h(6.08),arch:true}
  for(let i=0;i<4;i++){
   const [a,b]=[[[-r,c+r],[r,c+r]],[[r,c+r],[r,c-r]],[[r,c-r],[-r,c-r]],[[-r,c-r],[-r,c+r]]][i],hole={u:.13,U:.75,y:h(5.36),Y:h(6.18)}
   const F=wall('chapelCream',a,b,y0,y1,[hole]);ringFaces(F,'chapelCream',[[hole.u,hole.y],[hole.U,hole.y],[hole.U,hole.Y],[hole.u,hole.Y]],0,-.025)
   const n=F.out,e=v=>[v[0]-n[0]*.025+F.d[0]*(v===a?.13:-.13),v[1]-n[2]*.025+F.d[1]*(v===a?.13:-.13)],G=wall('chapelWhite',e(a),e(b),hole.y,hole.Y,[{...q,u:q.u-.13,U:q.U-.13}])
   ringFaces(G,'chapelWhite',[[q.u-.13,q.y],[q.U-.13,q.y],...archLine({...q,u:q.u-.13,U:q.U-.13}).reverse()],0,-.1)
  }
  poly('slabOld',[[-r+.1,h(5.5),c-r+.1],[r-.1,h(5.5),c-r+.1],[r-.1,h(5.5),c+r-.1],[-r+.1,h(5.5),c+r-.1]],[0,1,0])
  // Small bell on its bar.
  tube('iron',[[-.3,h(6.02),c],[.3,h(6.02),c]],.016,6);tube('iron',[[0,h(5.78),c],[0,h(5.94),c]],.09,10);tube('iron',[[0,h(5.72),c],[0,h(5.78),c]],.125,10)
  const R=.56,top=[0,h(6.84),c],p=[[-R,c+R],[R,c+R],[R,c-R],[-R,c-R]]
  p.forEach(([s,t],i)=>{const [u,v]=p[(i+1)%4];poly('whiteSheet',[[s,y1+.05,t],[u,y1+.05,v],top],[(s+u)/2,.6,(t+v)/2-c]);poly('verge',[[s,y1-.02,t],[u,y1-.02,v],[u,y1+.05,v],[s,y1+.05,t]],[(s+u)/2,0,(t+v)/2-c])})
  poly('soffit',p.map(([s,t])=>[s,y1-.02,t]),[0,-1,0])
  bar('verge',[0,h(6.8),c],[0,h(7.34),c],.05);bar('verge',[-.17,h(7.14),c],[.17,h(7.14),c],.05)
 }
 // Forecourt of large slabs with grown joints, two steps at the road and the rusty floor grate.
 {
  const [[x0,z0],,[x1,z1]]=court,nx=6,nz=2,P=(x,z)=>{const dx=x-at.x,dz=z-at.z;return [dx*at.c-dz*at.s,dx*at.s+dz*at.c]}
  pave('lawn',court.map(p=>P(...p)),level-.03,{step:3,skirt:'slabOld'})
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
   const a=x0+(x1-x0)*i/nx+.03,b=x0+(x1-x0)*(i+1)/nx-.03,c=z0+(z1-z0)*j/nz+.03,d=z0+(z1-z0)*(j+1)/nz-.03
   pave((i*3+j)%4===1?'slab':'slabOld',[[a,c],[b,c],[b,d],[a,d]].map(p=>P(...p)),level+.004*((i*5+j*3)%3-1),{skirt:'slabOld',step:9})
  }
  // Slabs run on beside the chapel on the school side.
  for(let i=0;i<3;i++){const a=-490+i*2;pave('slabOld',[[a,-750.9],[a+1.95,-750.9],[a+1.95,-749.97],[a,-749.97]].map(p=>P(...p)),level-.02,{skirt:'slabOld',step:9})}
  const [s,t]=P(-494.6,-750.75),y=g(s,t)+level
  box('rust',s-.24,y-.02,t-.34,s+.24,y+.012,t+.34,'b')
  fine(()=>{for(let i=-5;i<=5;i++)box('room',s-.18,y+.011,t+i*.055-.012,s+.18,y+.0135,t+i*.055+.012,'nsewb')})
 }
 const count=K.finish(body,detail,finishOf(city),'Kapelica')
 // Only the first two lines of the tablet can be read, the rest is left out.
 const cv=document.createElement('canvas');cv.width=512;cv.height=256
 const c=cv.getContext('2d')
 c.clearRect?.(0,0,512,256);c.fillStyle='#e0d6bd';c.textAlign='center';c.textBaseline='middle'
 c.font='bold 58px Georgia';c.fillText('KAPELA',256,96);c.fillText('SV. ANTE PAD.',256,166,470)
 const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 const sign=new T.Mesh(new T.PlaneGeometry(.62,.31),new T.MeshStandardMaterial({map,alphaTest:.45,roughness:.6}))
 const [x,q]=place(at,0,l+.016);sign.name='Kapelica · ploča';sign.position.set(x,h(2.79),q);sign.rotation.y=-1.5428;detail.add(sign)
 return count
}
