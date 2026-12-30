// How the body looks while it jumps, rolls, vaults, hangs and climbs: whole pictures (body-moves.js)
// put together from what parkour-walk.js says, with hands and shoes held at their places in the
// town. Laid over the recordings of gait.js, faded in and out. No three and no DOM.
import {newPose,copyPose,blendPose,reach,fromMatrix,J,N,mix} from '../people/body-rig.js'
import {row,AT,WIDTH,STAND,solve} from '../people/body-moves.js'
const {sin,cos,abs,min,max,exp,PI,hypot,atan2}=Math
const clamp=(v,a,b)=>v<a?a:v>b?b:v,soft=t=>{t=clamp(t,0,1);return t*t*(3-2*t)},wrap=a=>atan2(sin(a),cos(a)),span=(t,a,b)=>soft((t-a)/(b-a))
const S=o=>row({...STAND,...o})
const P={
 dip:S({p:[0,.66,-.05],q:[.30,0,0],c:[.62,0,0],h:[.12,0,0],L:[.36,.72,-.34],R:[-.36,.72,-.34],l:[.5,.2,-1],r:[-.5,.2,-1],u:[.12,.12],v:[.12,-.12],f:[.5,.5]}),
 // Off the ground: arms pull up, one knee leads when there is speed.
 up:S({p:[0,.93,.03],q:[.02,-.08,0],c:[.02,.10,0],h:[-.16,0,0],L:[.27,1.56,.27],R:[-.30,1.44,.20],l:[1,-.4,-.2],r:[-1,-.4,-.2],A:[.10,.24,-.10],B:[-.10,.30,.06],u:[.95,.05],v:[.75,-.05],f:[.55,.55]}),
 leap:S({p:[0,.94,.04],q:[.12,-.16,0],c:[.16,.22,0],h:[-.05,-.1,0],L:[.30,.98,-.24],R:[-.28,1.36,.38],l:[.8,-.2,-1],r:[-1,-.6,0],A:[.10,.52,.34],B:[-.10,.30,-.44],a:[.1,.4,1],b:[-.05,-.2,1],u:[.1,.04],v:[1.15,-.05],f:[.6,.6]}),
 tuck:S({p:[0,.92,.0],q:[.22,0,0],c:[.42,0,0],h:[.12,0,0],L:[.40,1.08,.30],R:[-.40,1.10,.28],l:[1,-.5,-.3],r:[-1,-.5,-.3],A:[.13,.56,.16],B:[-.13,.50,.06],a:[.2,.4,1],b:[-.2,.4,1],u:[.35,.05],v:[.45,-.05],f:[.5,.5]}),
 // Down: the legs reach for the ground, the arms keep the balance.
 fall:S({p:[0,.91,-.01],q:[.10,0,0],c:[.20,0,0],h:[.26,0,0],L:[.60,1.26,.08],R:[-.60,1.22,.10],l:[.4,-.8,-.7],r:[-.4,-.8,-.7],A:[.14,.17,.13],B:[-.14,.26,-.09],a:[.2,0,1],b:[-.2,0,1],u:[.28,.1],v:[.45,-.1],f:[.25,.25]}),
 land:S({p:[0,.46,-.10],q:[.42,0,0],c:[.86,0,0],h:[.10,0,0],L:[.38,.52,.30],R:[-.30,.30,.40],l:[1,.2,-.4],r:[-1,.2,-.4],A:[.15,.102,.10],B:[-.15,.112,-.10],a:[.35,.1,1],b:[-.35,.1,1],u:[0,.2],v:[.22,-.2],f:[.3,.2]}),
 vaultIn:S({p:[0,.92,.02],q:[.24,-.1,0],c:[.55,-.1,0],h:[-.05,0,0],L:[.24,.8,.45],R:[-.42,1.2,-.05],l:[1,0,-.4],r:[-.8,-.2,-.8],A:[.10,.34,.02],B:[-.12,.42,-.40],a:[.1,.4,1],b:[-.2,.2,1],u:[.6,.05],v:[1.1,-.05],f:[.1,.5]}),
 vault:S({p:[-.10,.97,.0],q:[.10,-.15,.42],c:[.40,-.1,.22],h:[.05,0,0],L:[.24,.7,.1],R:[-.52,1.22,.18],l:[1,0,-.5],r:[-.9,-.3,-.5],A:[-.34,.72,.40],B:[-.44,.66,.20],a:[-.3,1,.6],b:[-.5,.9,.6],u:[.2,-.2],v:[.35,-.3],f:[.1,.4]}),
 vaultOut:S({p:[-.02,.92,.02],q:[.12,0,.1],c:[.28,0,.05],h:[.12,0,0],L:[.36,.92,-.2],R:[-.46,1.16,.24],l:[.9,0,-1],r:[-1,-.5,-.3],A:[.05,.22,.30],B:[-.14,.36,.02],a:[.1,.2,1],b:[-.2,.2,1],u:[-.1,.05],v:[.4,-.05],f:[.4,.4]}),
 hang:S({p:[0,.99,-.02],q:[.02,0,0],c:[-.03,0,0],h:[-.36,0,0],L:[.21,2,.3],R:[-.21,2,.3],l:[.75,-1,-.15],r:[-.75,-1,-.15],A:[.09,.13,-.02],B:[-.10,.11,-.08],a:[.15,.1,1],b:[-.15,.1,1],u:[.75,.08],v:[.85,-.08],f:[.62,.62]}),
 // With a wall for the shoes: knees out, soles flat against it, the body a little away.
 brace:S({p:[0,1.0,-.12],q:[.10,0,0],c:[.06,0,0],h:[-.42,0,0],L:[.21,2,.3],R:[-.21,2,.3],l:[.8,-1,-.2],r:[-.8,-1,-.2],A:[.15,.50,.24],B:[-.15,.36,.24],a:[.75,.5,1],b:[-.75,.5,1],u:[-.62,.25],v:[-.55,-.25],f:[.62,.62]}),
 reach:S({p:[0,.95,.02],q:[-.04,0,0],c:[-.06,0,0],h:[-.45,0,0],L:[.20,1.95,.28],R:[-.22,1.75,.26],l:[.7,-1,-.1],r:[-.7,-1,-.1],A:[.11,.56,.30],B:[-.11,.22,.06],a:[.2,.6,1],b:[-.15,.1,1],u:[-.35,.05],v:[.8,-.05],f:[.3,.3]}),
 press:S({p:[0,.86,-.04],q:[.55,0,0],c:[.80,0,0],h:[-.25,0,0],L:[.23,.6,.2],R:[-.23,.6,.2],l:[1,.3,-.6],r:[-1,.3,-.6],A:[.12,.30,.02],B:[-.16,.62,.22],a:[.2,.2,1],b:[-.6,.6,1],u:[.9,.05],v:[.1,-.15],f:[.12,.12]}),
 rise:S({p:[0,.78,-.02],q:[.30,0,0],c:[.55,0,0],h:[.0,0,0],L:[.32,.72,.24],R:[-.32,.74,.20],l:[.9,.1,-.7],r:[-.9,.1,-.7],A:[.12,.12,-.12],B:[-.13,.102,.16],u:[.3,.1],v:[0,-.12],f:[.3,.3]}),
 kneel:S({p:[0,.52,-.06],q:[.35,0,0],c:[.85,0,0],h:[-.05,0,0],L:[.25,.12,.32],R:[-.25,.12,.32],l:[1,.3,-.4],r:[-1,.3,-.4],A:[.14,.102,.06],B:[-.14,.115,-.14],a:[.4,.1,1],b:[-.4,.1,1],u:[.1,.15],v:[.35,-.15],f:[.1,.1]}),
 // Drawn together for the roll, the pelvis at the origin.
 ball:S({p:[0,0,0],q:[0,0,0],c:[.95,0,0],h:[1.5,0,0],L:[.26,.16,.42],R:[-.24,.20,.40],l:[1,-.2,0],r:[-1,-.2,0],A:[.13,-.24,.40],B:[-.13,-.20,.34],a:[.3,.8,1],b:[-.3,.8,1],u:[.35,.05],v:[.45,-.05],f:[.4,.4]})}
const lay=(a,b,t,o)=>{for(let i=0;i<WIDTH;i++)o[i]=a[i]+(b[i]-a[i])*t;return o}
// One-handed speed vault. The supporting shoulder travels over the wrist
// while the hips and both feet pass to the free side. Lead with the knee,
// then unfold the landing foot before bringing the trailing knee through.
const plant=S({p:[-.12,.88,-.14],q:[.57,-.12,-.32],c:[1.12,.07,-.53],h:[.31,.06,-.16],
 L:[.24,.65,.18],R:[-.48,1.14,-.02],l:[1,.1,-.62],r:[-1,.2,-.94],
 A:[-.19,.83,.31],B:[-.44,.76,-.21],a:[-.35,1,.6],b:[-.78,1,.48],u:[.12,-.18],v:[.65,-.39],f:[0,.14]})
const clear=S({p:[-.15,.90,-.12],q:[.38,-.27,-.44],c:[1.04,.13,-.62],h:[.16,.02,-.16],
 L:[.19,.65,-.18],R:[-.4,1.29,.39],l:[1,.28,-.5],r:[-1,-.38,-.66],
 A:[-.29,.78,.52],B:[-.49,.82,.09],a:[-.43,.93,.46],b:[-.56,1,.41],u:[-.09,-.16],v:[.18,-.23],f:[0,.1]})
const recover=S({p:[-.05,.91,-.01],q:[.32,-.17,-.1],c:[.59,.21,-.09],h:[.09,0,-.04],
 L:[.32,1.04,-.25],R:[-.17,1.31,.47],l:[.85,.1,-1],r:[-.6,-1,-.4],
 A:[-.04,.47,.53],B:[-.35,.73,-.08],a:[-.3,.75,1],b:[-.59,.6,1],u:[-.17,-.08],v:[.58,-.25],f:[.14,.2]})
const stride=S({p:[0,.87,0],q:[.29,-.09,0],c:[.44,.22,0],h:[.07,0,0],
 L:[.29,.92,-.19],R:[-.17,1.28,.49],l:[.46,.27,-1],r:[-.49,-1,-.56],
 A:[.089,.115,.18],B:[-.10,.56,-.35],a:[.12,.18,1],b:[-.16,.22,1],u:[.03,.05],v:[1.18,-.05],f:[.2,.18]})
// Keep velocity through the middle poses instead of pausing at every key.
const vaultFrames=[P.vaultIn,plant,clear,recover,stride]
function vaultCurve(t,dest){
 const x=clamp(t,0,1)*4,i=min(3,Math.floor(x)),u=x-i
 const a=vaultFrames[max(0,i-1)],b=vaultFrames[i],c=vaultFrames[i+1],d=vaultFrames[min(4,i+2)]
 const h=u*u*(3-2*u),m=.5*u*(1-u)*(1-u),n=.5*u*u*(u-1)
 for(let j=0;j<WIDTH;j++)dest[j]=b[j]+(c[j]-b[j])*h+(c[j]-a[j])*m+(d[j]-b[j])*n
}
// Bind-space palm frame to the horizontal top surface, fingers toward
// the far side of the rail. The wrist stays above it while fingers uncurl.
function palmDown(hand,side){
 const {f,t,n}=hand,sign=side?1:-1,q=new Float64Array(4)
 fromMatrix(sign*t[0],sign*t[1],sign*t[2],-n[0],-n[1],-n[2],f[0],f[1],f[2],q,0)
 return q
}
// Round the axis through the hips, by t forward.
const TURNED=['L','R','A','B','l','r','a','b']
function spun(v,t,y,o){
 const s=sin(t),c=cos(t);o.set(v)
 for(const k of TURNED){const i=AT[k]+1,p=v[i],q=v[i+1];o[i]=p*c-q*s;o[i+1]=p*s+q*c}
 for(const k of ['p','L','R','A','B'])o[AT[k]+1]+=y
 for(const k of ['q','c','h'])o[AT[k]]+=t
 for(const k of ['u','v'])o[AT[k]]+=t
 return o
}
export function parkourPose(s){
 const v=new Float64Array(WIDTH),w=new Float64Array(WIDTH),want=new Float64Array(WIDTH),pose=newPose(),base=newPose(),out={W:0,low:0,wide:0,x:0,y:0,z:0,turn:0,pose,kind:'',steps:0}
 const size=s.hip/.895
 const points=new Float64Array(3*N),palms=s.hands.map(palmDown)
 let kind='',clock=0,fresh=true,rolled=false,hold=0,runout=false,plantX=0,plantZ=0,ledge=null
 // A place in the town as the picture counts it.
 const local=(n,x,y,z,to,at)=>{const S=sin(n.turn),C=cos(n.turn),dx=x-n.x,dz=z-n.z;to[at]=(-C*dx-S*dz)/size;to[at+1]=(y-n.y)/size;to[at+2]=(S*dx-C*dz)/size}
 // side 0 left, 1 right: a hand on an edge, so far from its middle.
 const grip=(n,e,side,apart=.21,share=1,rise=0)=>{
  const X=e.nz,Z=-e.nx,q=side?apart:-apart,at=side?AT.R:AT.L,x0=v[at],y0=v[at+1],z0=v[at+2]
  local(n,e.x+X*q+e.nx*.045,e.y-.035+rise,e.z+Z*q+e.nz*.045,v,at);if(share<1){v[at]=x0+(v[at]-x0)*share;v[at+1]=y0+(v[at+1]-y0)*share;v[at+2]=z0+(v[at+2]-z0)*share}}
 // One hand on its way from edge to edge, off the wall in a small arc.
 function change(n,side,t){
  const a=n.old,b=n.edge,q=side?.21:-.21,at=side?AT.R:AT.L,u=soft(t),m=sin(PI*clamp(t,0,1))
  const X=a.nz+(b.nz-a.nz)*u,Z=-a.nx-(b.nx-a.nx)*u,nx=a.nx+(b.nx-a.nx)*u,nz=a.nz+(b.nz-a.nz)*u
  local(n,a.x+(b.x-a.x)*u+X*q+nx*(.045+.13*m),a.y+(b.y-a.y)*u-.035+.05*m,a.z+(b.z-a.z)*u+Z*q+nz*(.045+.13*m),v,at)
  v[AT.f+side]=.62-.45*m
 }
 // Follow the actual crossing, which varies with approach speed and distance.
 // Use a shorter reach on a narrow rail and a shallower dip on a high wall.
 function vault(n,t){
  const hit=n.contact??.42,e=n.edge
  const u=t<hit?.35*t/hit:.35+.65*(t-hit)/(1-hit)
  vaultCurve(u,want)
  const over=span(u,0,.22)*(1-span(u,.52,.83)),rise=clamp((e.y-n.y)/size-.6,-.32,.19)
  want[AT.p+1]+=over*rise
  want[AT.R+1]+=over*rise
  const edge=(n.x-e.x)*e.nx+(n.z-e.z)*e.nz,depth=e.depth??.18
  for(let side=0;side<2;side++){
   const at=side?AT.B:AT.A,d=edge-size*want[at+2]
   const cross=span(-d,-.50,-.10)*(1-span(-d,depth+.06,depth+.33))
   const floor=(e.y-n.y)/size+.195
   want[at+1]+=max(0,floor-want[at+1])*cross
  }
 }
 // Both the vault and a running leap land left foot first. Tell the gait
 // controller before sampling its next frame so it can acquire that plant.
 const landsRunning=n=>n?.kind==='land'&&(kind==='vault'||kind==='air'&&n.speed>2&&n.v<9.5)
 function update(dt,n){
  clock+=dt
  const k=n.kind,t=n.t,changed=k!==kind
  if(changed){
   runout=landsRunning(n)
   if(k!=='mantle'||kind!=='hang')ledge=null
   if(runout){plantX=n.x+sin(n.turn)*.18*size;plantZ=n.z-cos(n.turn)*.18*size}
   hold=0;kind=k
  }
  hold+=dt
  if(k==='hang')ledge=n.edge
  let goal=1,rate=20,exact=false,support=0
  if(k==='dip'){
   want.set(P.dip);rate=30
   // The gait already loads the driving leg. Preserve its arm swing
   // until takeoff rather than dragging both hands behind the hips.
   const running=span(n.speed||0,1.4,4)
   goal=1-.79*running
   lay(want,P.leap,.44*running*span(t,.23,1),want)
  }
  else if(k==='air'){
   const f=n.v,go=clamp(((n.speed||0)-1.4)/2,0,1)
   lay(P.up,P.leap,go,w);if(n.twice&&f>0)lay(w,P.tuck,.85*sin(PI*clamp(1-f/5.6,0,1)),w)
   const apex=clamp(1-f/3.4,0,1),down=clamp(-f/6.5,0,1)
   lay(w,P.tuck,apex*(1-down)*(.85-.45*go),want);lay(want,P.fall,soft(down),want)
   // In a moving jump keep the opposite arm driving through the apex.
   // Prepare one foot for contact while the trailing knee is still folded.
   const flight=go*span(f,-10,-6)
   lay(want,stride,flight*span(down,.07,.85),want)
   want[AT.c]+=.17*flight*(1-down)
   want[AT.L+2]-=.18*flight*(1-down)
   want[AT.R+2]+=.09*flight*(1-down)
   if(f<-9){const a=clock*6,m=span(-f,9,12);want[AT.L+1]+=.07*m*sin(a);want[AT.R+1]-=.07*m*sin(a)}
   rate=f>2?14:12+10*down
  }else if(runout){
   // Decelerate on one foot and swing the other through. Pulling both
   // feet straight to a standing pose here breaks the recovery stride.
   const elapsed=hold-dt
   const absorb=sin(PI*clamp(elapsed/.185,0,1)),pass=span(elapsed,.012,.215)
   want.set(stride)
   want[AT.p+1]-=(.045+.045*span(n.v,2,8))*absorb
   want[AT.c]+=.18*absorb
   want[AT.B+1]-=.23*pass
   want[AT.B+2]+=.58*pass
   want[AT.v]-=.95*pass
   want[AT.L+2]+=.57*pass
   want[AT.R+2]-=.59*pass
   goal=1-span(elapsed,0,.145);rate=21
  }else if(k==='land'){
   // Down into the knees within a tenth of a second and up again, the deeper the harder it was.
   const d=clamp((n.v-4)/9,.08,1),e=t<.09?sin(t/.09*PI/2):1-soft((t-.09)/(.2+.26*d))
   lay(P.rise,P.land,d*e,want);for(let i=0;i<WIDTH;i++)want[i]=STAND_[i]+(want[i]-STAND_[i])*max(e,.001)
   goal=(n.speed||0)>1.2?e*(.35+.5*d):e>.02?1:0;rate=34
  }else if(k==='roll'){
   exact=true
   const a=2*PI*soft(clamp(t*1.09,0,1)),inverted=span(t,.20,.36)*(1-span(t,.42,.56))
   // Lead with one shoulder, curling the chin off the centre line. Lift
   // the pelvis as the shoulders carry the roll and release into a squat.
   const y=.31+.45*(1-soft(t/.21))+.44*inverted+.38*soft((t-.71)/.29)
   const open=max(1-soft(t/.2),soft((t-.75)/.25));lay(P.ball,P.kneel,0,w)
   // Opens into a squat at both ends.
   w[AT.A+1]-=.22*open;w[AT.B+1]-=.24*open;w[AT.A+2]-=.3*open;w[AT.B+2]-=.42*open;w[AT.c]-=.35*open;w[AT.h]-=1*open
   spun(w,a>PI?a-2*PI:a,y,want)
   want[AT.c+2]-=.24*inverted;want[AT.h+1]+=.47*inverted
   want[AT.h]+=.28*inverted;want[AT.p]-=.084*inverted
   if(t>.74)lay(want,P.rise,span(t,.74,1),want)
   for(const q of [AT.A,AT.B])want[q+1]=max(.09,want[q+1]);for(const q of [AT.L,AT.R])want[q+1]=max(.05,want[q+1])
  }else if(k==='vault'){
   vault(n,t);exact=true
  }else if(k==='step'){
   // Plant the first shoe on the raised surface while the other pushes off.
   const top=clamp((n.edge.y-n.y)/size,0,.56),up=span(t,.03,.39)
   lay(P.rise,STAND_,span(t,.45,1),want)
   want[AT.A+1]+=(top+.115*sin(PI*up))*up
   want[AT.A+2]+=.36*span(t,0,.28)*(1-span(t,.34,.83))
   want[AT.B+1]+=.17*sin(PI*span(t,.26,.9))
   want[AT.B+2]-=.29*sin(PI*span(t,.07,.91))
   want[AT.R+2]+=.16*sin(PI*t);want[AT.L+2]-=.28*sin(PI*t)
   rate=29
  }
  else if(k==='catch'){
   if(n.run&&t<.5){lay(P.leap,P.reach,span(t,.1,.42),want);want[AT.A+1]=.35+.5*soft(t/.35);want[AT.A+2]=.33}
   else lay(P.reach,n.brace?P.brace:P.hang,span(t,.6,1),want)
   rate=26
  }else if(k==='hang'||k==='move'){
   want.set(n.brace?P.brace:P.hang)
   if(n.brace){want[AT.A+2]=want[AT.B+2]=n.brace/size-.105;want[AT.p+2]=min(-.05,n.brace/size-.5)}
   else{const a=sin(clock*2.1)*.035;want[AT.A+2]+=a;want[AT.B+2]+=a*1.3;want[AT.p+2]+=a*.4}
   if(k==='hang'){
    const sway=.025*sin(clock*2.15)*exp(-hold*1.6),breath=sin(clock*1.9)
    want[AT.p+1]+=.011*breath-.022*exp(-hold*4)
    want[AT.p]+=sway;want[AT.c+1]=.05*sin(clock*.7);want[AT.q+2]-=sway*1.3
    if(!n.brace){want[AT.A]+=sway;want[AT.B]-=sway}
   }
   if(k==='move'){
    const first=n.way?n.way>0?1:0:n.side>0?0:1,m=sin(PI*t)
    want[AT.p]+=(first?.05:-.05)*m;want[AT.c+2]+=(first?-.12:.12)*m;want[AT.q+2]+=(first?.10:-.10)*m
    // The shoe on the other side steps up first and carries him.
    const up=span(t,.03,.41),two=span(t,.4,.91),i=first?AT.A:AT.B,j=first?AT.B:AT.A,d=n.edge.y-n.old.y
    if(n.brace){want[i+1]+=d*(up-soft(t))*.9;want[j+1]+=d*(two-soft(t))*.9;want[i+2]-=.05*sin(PI*up);want[j+2]-=.05*sin(PI*two)}
   }
   rate=24
  }else if(k==='mantle'){
   const from=n.brace||n.height<1.5?P.brace:P.hang
   if(t<.43)lay(from,P.press,span(t,.035,.43),want);else if(t<.73)lay(P.press,P.kneel,span(t,.43,.73),want);else lay(P.kneel,P.rise,span(t,.73,1),want)
   const shift=sin(PI*span(t,.32,.92))
   want[AT.p]+=.048*shift;want[AT.c+2]-=.075*shift
   if(n.cross&&t>.5)lay(P.press,P.vaultOut,span(t,.5,.85),want)
   rate=26
  }else if(k==='lower'){if(t<.45)lay(P.rise,P.kneel,span(t,0,.35),want);else lay(P.kneel,P.hang,span(t,.45,.9),want);rate=26}
  else{goal=0;want.set(STAND_)}
  // ---- fade
  if(out.W<.02&&goal>0)fresh=true
  const speed=runout?18:k==='roll'?16:goal>out.W?(k==='air'?15:22):k?13:7
  out.W+=(goal-out.W)*(1-exp(-dt*speed));if(out.W<.01&&!goal){out.W=0;out.kind='';return out}
  if(fresh||exact)v.set(want);else{const f=1-exp(-dt*(rolled?14:rate));for(let i=0;i<WIDTH;i++)v[i]+=(want[i]-v[i])*f}
  if(!exact&&rolled&&hold>.2)rolled=false
  if(k==='roll')rolled=true;fresh=false
  // ---- hands and shoes at their places
  w.set(v);const e=n.edge
  if(runout){
   // Apply the planted target after the joint filter. Filtering the
   // world contact with the pose drags the shoe forward on touchdown.
   local(n,plantX,n.y+.105*size,plantZ,v,AT.A)
   v[AT.A]=.09;v[AT.A+2]=max(-.38,v[AT.A+2])
   const off=span(-v[AT.A+2],.19,.38)
   v[AT.A+1]+=.082*off;v[AT.u]=.025+.54*off
  }
  else if(k==='hang'){grip(n,e,0);grip(n,e,1)}
  else if(k==='move'){const first=n.way?n.way>0?1:0:n.side>0?0:1;change(n,first,span(t,.04,.52));change(n,1-first,span(t,.44,.96))}
  else if(k==='catch'){const q=span(t,n.run?.62:.4,.92);if(q>0){grip(n,e,0,.21,q);grip(n,e,1,.21,soft(q*q))}}
  else if(k==='lower'){const q=span(t,.22,.42);if(q>0){grip(n,e,0,.21,q);grip(n,e,1,.21,q)}}
  else if(k==='vault'){
   const hit=n.contact??.42,b=min(.12,(e.depth??.18)*.4)
   support=span(t,max(.01,hit-.28),hit-.10)*(1-span(t,hit+.065,hit+.235))
   if(support>0){
    const at=AT.L,x=v[at],y=v[at+1],z=v[at+2]
    local(n,e.x-.23*e.nz-b*e.nx,e.y+.043*size,e.z+.23*e.nx-b*e.nz,v,at)
    v[at]=x+(v[at]-x)*support;v[at+1]=y+(v[at+1]-y)*support;v[at+2]=z+(v[at+2]-z)*support
    v[AT.f]*=1-support
   }
  }
  else if(k==='mantle'){
   // A projecting eave can be behind the old hold. Bring each hand
   // around the lip on its own arc before weighting the new grip.
   const release=1-span(t,.70,.86)
   for(let side=0;side<2;side++){
    const delay=side?.045:0
    if(ledge&&t<.32){
     grip(n,ledge,side)
     const u=span(t,delay,.26+delay)
     grip(n,e,side,.23,u)
     v[(side?AT.R:AT.L)+2]-=.095*sin(PI*u)
     v[AT.f+side]=.59-.41*sin(PI*u)
    }else if(release>0){
     const reach=ledge?1:span(t,delay,.18+delay)
     grip(n,e,side,.23,reach*release,.06*span(t,.32,.5))
    }
   }
   if(!n.cross&&n.to){
    // One shoe up on the edge, then the other one beside it.
    const g=n.to,X=e.nz,Z=-e.nx
    for(const side of [1,0]){const q=side?span(t,.42,.6):span(t,.66,.86);if(q<=0)continue
     const at=side?AT.B:AT.A,x0=v[at],y0=v[at+1],z0=v[at+2],o=side?.13:-.13,b=side?.04:-.05;const u=side?span(t,.6,.8):1,gx=e.x-e.nx*.1,gz=e.z-e.nz*.1;local(n,gx+(g.x-gx)*u+X*o-e.nx*b,g.y+.102*size,gz+(g.z-gz)*u+Z*o-e.nz*b,v,at)
     v[at]=x0+(v[at]-x0)*q;v[at+1]=y0+(v[at+1]-y0)*q+.1*sin(PI*q);v[at+2]=z0+(v[at+2]-z0)*q}
   }
  }
  solve(s,v,pose)
  if(k==='roll'){
   reach(s,pose,points)
   pose.P[1]+=max(0,.14*size-points[3*J.head+1],.10*size-min(points[3*J.armL+1],points[3*J.armR+1]),
    .08*size-min(points[3*J.calfL+1],points[3*J.calfR+1]),.02*size-min(points[3*J.toeL+1],points[3*J.toeR+1]))
  }
  if(support>0){
   // Reach with the torso if necessary. IK alone clamps the arm to its
   // length and leaves a visible gap below the palm on oblique approaches.
   reach(s,pose,points)
   const a=J.handL*3
   for(let j=0;j<3;j++)pose.P[j]+=clamp(v[AT.L+j]*size-points[a+j],-.14,.14)*support
   mix(pose.Q,J.handL*4,palms[0],0,support,pose.Q,J.handL*4)
  }
  v.set(w)
  out.x=n.x;out.y=n.y;out.z=n.z;out.turn=n.turn;out.kind=k
  return out
 }
 // Over the picture of the recordings; bones: playerBones(), model: its root.
 function paint(model,bones,dt,n){
  update(dt,n);const W=out.W;if(W<=0)return false
  const f=soft(W);if(f<.995){bones.read(base);blendPose(base,pose,f,base)}else copyPose(pose,base)
  bones.write(base,f)
  const own=wrap(PI-model.rotation.y),turn=own+wrap(out.turn-own)*f,p=model.position
  p.x+=(out.x-p.x)*f;p.y+=(out.y-p.y)*f;p.z+=(out.z-p.z)*f;model.rotation.y=PI-turn;model.updateMatrixWorld(true)
  return true
 }
 return {update,paint,pose,out,landsRunning,reset(){out.W=clock=hold=0;out.kind=kind='';fresh=true;rolled=runout=false;ledge=null}}
}
const STAND_=row(STAND)
