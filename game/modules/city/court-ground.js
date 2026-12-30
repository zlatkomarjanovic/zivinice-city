// What stands on the floor of the square: the cast plinth of the tulip
// fountain and the raised bed in front of the Sebilj with its catalpa, two
// lamps, bin and stand. Measured in Walk01 597 to 622 s.
import {builder,court} from './centre-build.js'
import {addFixture,addPost} from './fixture-lights.js'
const {sin,cos,sqrt,PI}=Math
export const plinth={s:93.15,v:-3.12,w:6.42,d:9.19,step:.52,rise:.215,top:1.113}
export const bed={s0:59.6,s1:65.6,v0:-26,v1:-15.1,bow:1.5}
export function courtGround(city){
 const b=builder(city,'Bulevar · postolje i žardinjera'),{T,D}=city
 const {poly,beam,pipe,front,point,base}=b
 let crowns=null
 let seed=7717
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 // Raw cast concrete: a low step, then one block with a level joint. Water
 // runs over the edge and dries in streaks, so every strip has its own tone.
 {
  const {s,v,w,d,step,rise,top}=plinth,y=base(s,v),grey=0xaba6a2,pale=0x9a9896
  const ring=(e,h0,h1,run,col)=>{
   const W=w/2+e,V=d/2+e
   for(const [S0,V0,ns,nv,l] of [[s+W,v-V,1,0,2*V],[s+W,v+V,0,1,2*W],[s-W,v+V,-1,0,2*V],[s-W,v-V,0,-1,2*W]]){
    const F=front(S0,V0,ns,nv,y)
    if(!run){F.rect('stone',0,l,h0,h1,0,col);continue}
    for(let u=0;u<l-.001;){
     const q=Math.min(l,u+.025+rnd()*.06),dark=rnd()<.6?.45+.3*rnd():.85+.15*rnd(),m=h1-(h1-h0)*(.25+.7*rnd())
     F.rect('stone',u,q,m,h1,0,col,{tint:p=>p[1]-y>m+.001?dark:.97})
     F.rect('stone',u,q,h0,m,0,col,{tint:p=>p[1]-y<h0+.001?.86:.97})
     u=q
    }
   }
  }
  const deck=(e,h,col,hole)=>{
   const at=k=>[[1,-1],[1,1],[-1,1],[-1,-1]].map(([i,j])=>point(s+i*(w/2+k),v+j*(d/2+k),y+h))
   poly('stone',at(e),col,hole===undefined?{}:{holes:[at(hole)]})
  }
  // The step has a rounded lip over a recessed foot.
  ring(step-.05,-.2,rise-.1,false,0x8c8378);ring(step,rise-.1,rise-.02,false,0xa79c90)
  deck(step-.02,rise,0xb0a89d,-.05)
  // Three pours: two stained ones and a clean one on top.
  ring(.012,rise,.56,true,grey);deck(.012,.56,0x8f8578,-.05)
  ring(0,.56,.8,true,grey);ring(-.008,.8,.808,false,0x6f675e)
  ring(0,.808,top-.02,false,0xb5b0aa)
  // A small broken arris catches the light along the top.
  const a=[[1,-1],[1,1],[-1,1],[-1,-1]],at=([i,j],e,h)=>point(s+i*(w/2+e),v+j*(d/2+e),y+h)
  a.forEach((p,i)=>{
   const q=a[(i+1)%4]
   poly('stone',[at(p,step,rise-.02),at(q,step,rise-.02),at(q,step-.02,rise),at(p,step-.02,rise)],0xbdb2a3)
   poly('stone',[at(p,step-.05,rise-.1),at(q,step-.05,rise-.1),at(q,step,rise-.1),at(p,step,rise-.1)],0x6f675e)
   poly('stone',[at(p,0,top-.02),at(q,0,top-.02),at(q,-.02,top),at(p,-.02,top)],pale)
  })
  deck(-.02,top,pale)
 }
 // Raised bed: two steps of dark stone, the north corner bowed out.
 {
  const {s0,s1,v0,v1,bow}=bed,y=Math.min(base(s1,v1),base(s0,v1),base(s1,v0),base(s0,v0))
  const line=e=>{
   const l=[[s1-e,v0+e],[s1-e,v1-e]]
   for(let i=0;i<=10;i++){const t=i/10;l.push([s1-.5-t*(s1-.5-s0-e)-e*(1-t),v1-e+bow*sin(t*PI)*.9])}
   l.push([s0+e,v0+e]);return l
  }
  const wall=(e,h0,h1,col)=>{const l=line(e);l.forEach((p,i)=>{const q=l[(i+1)%l.length];poly('stone',[point(...p,y+h0),point(...q,y+h0),point(...q,y+h1),point(...p,y+h1)],col)})}
  const lid=(e,h,col,hole)=>poly('stone',line(e).map(p=>point(...p,y+h)),col,hole?{holes:[line(hole).map(p=>point(...p,y+h))]}:{})
  const stone=0x7d7c78,edge=0x8d8c86
  wall(0,-.35,.36,stone);lid(0,.36,edge,.5)
  wall(.5,.36,.62,stone);lid(.5,.62,edge,.86)
  poly('stone',line(.86).map(p=>point(...p,y+.57)),0x3f3226)
  const inner=line(.86);inner.forEach((p,i)=>{const q=inner[(i+1)%inner.length];poly('stone',[point(...q,y+.57),point(...p,y+.57),point(...p,y+.62),point(...q,y+.62)],stone)})
  // Round stops like every other low bed on the square.
  for(const s of [60.55,62.6,64.65])for(let v=v0+.95;v<v1-.3;v+=1.42)D.circles.push([...court(s,v),1])
  D.circles.push([...court(62.6,v1+.35),.95])
  // Dark evergreens at both ends, grown by court-garden.js.
  for(const [s,v,k] of [[61.2,-16.2,1.35],[63.3,-16.4,1.15],[64.3,-17.6,1],[61.2,-24.6,1.2],[62.8,-24.9,1.35],[64.2,-24.4,1.15],[60.9,-20.8,.9]]){
   const [x,z]=court(s,v);D.courtBeds?.push([x,y+.57,z,k])
  }
  // Catalpas: short leaning trunk, a flat dome of big hanging leaves. The
  // second one stands behind the Sebilj, smaller. Both share one crown.
  const stands=[[63.2,-20,y+.55,1],[61.1,-53.4,base(61.1,-53.4)-.05,.86]]
  for(const [cs,cv,root,k] of stands){
   const wood=0x6b5d4e,at=(s,v,h)=>point(cs+s*k,cv+v*k,root+h*k)
   pipe('wood',[at(-.15,.1,-.1),at(-.05,.05,.5),at(.12,-.05,.95)],.13*k,wood,9)
   for(let i=0;i<7;i++){
    const a=i*2*PI/7+.3,r=1.35+.4*rnd()
    pipe('wood',[at(.1,-.04,.9),at(cos(a)*r*.45,sin(a)*r*.45,1.35),at(cos(a)*r,sin(a)*r,1.75+.35*rnd())],.05*k,wood,6)
   }
  }
  D.circles.push([...court(61.1,-53.4),.3])
  const p=[],c=[],ix=[],n=[],tone=new T.Color(),greens=[0x54701f,0x6a8527,0x7d962f,0x42601c,0x8ba238]
  const leaves=1700
  for(let j=0;j<leaves;j++){
   // Taken in a scattered order, so the first third is a whole thin crown.
   const i=j*1013%leaves
   // Leaves on the shell of the dome and a few inside, tips hanging down.
   const m=(i+.5)/leaves,a=i*2.39996+rnd()*.3,q=.2+.8*sqrt(m),shell=.86+.18*rnd()
   const x=cos(a)*2.3*q*shell,z=sin(a)*2.35*q*shell
   const h=1+2.35*sqrt(Math.max(0,1-(q*.985)**2))*shell*(.93+.07*sin(5*a))-(i%3===0?.5*rnd():0)
   const l=.19+.12*rnd(),w=l*.52,dx=cos(a),dz=sin(a),k=p.length/3,drop=.05+.1*q
   const mid=[x+dx*l*.5,h+.015,z+dz*l*.5],end=[x+dx*l,h-drop,z+dz*l]
   const quad=[[x,h,z],[mid[0]-dz*w,mid[1]-.045,mid[2]+dx*w],mid,[mid[0]+dz*w,mid[1]-.045,mid[2]-dx*w],end]
   tone.setHex(greens[Math.floor(rnd()*5)]);const shade=(.55+.5*Math.min(1,(h-.8)/2.2))*(.8+.35*rnd())
   for(const v of quad){p.push(...point(v[0],v[2],v[1]));c.push(tone.r*shade,tone.g*shade,tone.b*shade);n.push(dx*q*.7,.75,-dz*q*.7)}
   ix.push(k,k+1,k+2,k,k+2,k+3,k+1,k+4,k+2,k+2,k+4,k+3)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(ix);crowns=g
  const leaf=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.75,metalness:0,envMapIntensity:.45})
  for(const [cs,cv,root,k] of stands){
   const crown=new T.Mesh(g,leaf)
   crown.position.set(...point(cs,cv,root));crown.scale.setScalar(k);crown.rotation.y=k===1?0:2.1
   crown.name='Bulevar · katalpa';crown.castShadow=crown.receiveShadow=true;b.root.add(crown)
  }
  // Turned bodies: globes, bins.
  const turn=(mat,s,v,profile,col,k=14)=>{
   for(let i=1;i<profile.length;i++)for(let j=0;j<k;j++){
    const [r,h]=profile[i-1],[R,H]=profile[i],a=j*2*PI/k,e=(j+1)*2*PI/k
    const at=(q,w,y)=>point(s+cos(w)*q,v+sin(w)*q,y)
    if(r>.001&&R>.001)poly(mat,[at(r,a,h),at(r,e,h),at(R,e,H),at(R,a,H)],col)
    else if(r>.001)poly(mat,[at(r,a,h),at(r,e,h),at(0,0,H)],col)
    else poly(mat,[at(0,0,h),at(R,e,H),at(R,a,H)],col)
   }
  }
  for(const [s,v] of [[62.2,-16.1],[63,-22.7]]){
   pipe('metal',[point(s,v,y+.55),point(s,v,y+1.2)],.055,0x1d1f20)
   pipe('metal',[point(s,v,y+1.2),point(s,v,y+3.35)],.036,0x1d1f20)
   for(const k of [-1,1]){
    pipe('metal',[point(s,v,y+3.05),point(s+k*.17,v,y+2.98),point(s+k*.27,v,y+3.12),point(s+k*.27,v,y+3.28)],.018,0x1d1f20,6)
    const ball=[];for(let i=0;i<=8;i++)ball.push([.2*sin(i*PI/8),y+3.47-.2*cos(i*PI/8)])
    turn('globe',s+k*.27,v,ball,0xf3f1ea)
    const [x,z]=court(s+k*.27,v);addFixture(city.scene,{x,y:y+3.4,z},0xffe3bd,7,2.1);if(k>0)addPost(city.scene,{x,y:y+3.4,z})
   }
  }
  // Round cast bin at the corner of the bed.
  const f=base(65.27,-14.75)
  turn('stone',65.27,-14.75,[[.215,f-.05],[.225,f+.08],[.205,f+.7],[.17,f+.7],[.17,f+.6],[0,f+.6]],0xb9b4aa)
  D.circles.push([...court(65.27,-14.75),.24])
  // White wicker chairs and a low table beside the corner door of the boutique.
  for(const [s,v,t] of [[72.75,-17.9,0],[72.75,-19.6,PI]]){
   const h=base(s,v),e=front(s,v,sin(t+PI/2),cos(t+PI/2),h),W=0xe6e5e0
   e.box('plaster',-.3,.3,.22,.42,-.3,.3,W);e.box('plaster',-.3,.3,.42,.8,-.32,-.24,W)
   for(const k of [-1,1]){e.box('plaster',k*.3-.04,k*.3+.04,0,.6,-.3,.3,W)}
   D.circles.push([...court(s,v),.36])
  }
  {const h=base(72.75,-18.75),e=front(72.75,-18.75,1,0,h);e.box('plaster',-.35,.35,.38,.42,-.35,.35,0xe6e5e0);for(const k of [-.28,.28])e.box('plaster',k-.03,k+.03,0,.38,-.28,.28,0xd4d3ce)}
  // The stand carried a poster of an election year. It stays without a text.
  const q=base(65.4,-13.3),F=front(65.45,-13.71,1,0,q)
  F.box('metal',0,.035,0,1.72,-.02,.02,0xb9bcbd);F.box('metal',.785,.82,0,1.72,-.02,.02,0xb9bcbd)
  F.box('metal',.035,.785,.3,1.68,-.008,.008,0xd6dbd6)
  D.circles.push([...court(65.45,-13.3),.42])
 }
 b.finish()
 // Beyond 70 m a third of the leaves carries the same outline.
 b.tick=(x,z)=>crowns?.setDrawRange(0,Math.hypot(x-95,z+371)>70?12*567:Infinity)
 return b
}
