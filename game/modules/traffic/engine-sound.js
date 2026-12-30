// The sound of car engines, computed from what makes it: every cylinder lets its gas out once in
// two turns of the shaft, and that pulse runs through header, pipe and silencer. No recording.
//
// motorShop() is closed: its text goes to the audio thread (sound-live.js) and to the worker of
// sound-synth.js, so nothing from outside may be used in it. motor() is an engine that runs at the
// true speed and load. The player's car and the nearest others are such engines. Where the browser
// has no audio thread, and for cars farther away, engine() cooks loops of it at five to seven
// speeds, under load and on the overrun, and the voice below fades between their neighbours.
export function motorShop(){
 const {sin,cos,exp,PI,sqrt,floor,round,max,min,abs,pow,tanh}=Math
 const random=seed=>()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
 // fire: when a cylinder fires, as a part of the two turns, bank: which pipe it goes into.
 // uneven: how different the cylinders are (this makes the half orders). pulse: rise and fall of
 // the gas that leaves, ms. duct: metres and width of header, front silencer, pipe, rear silencer
 // and tail. mute: where the wool of both silencers closes, Hz. rasp: how steep loud pressure gets
 // on its way. jet: rushing gas. shell: what goes through the walls of the pipe. air: intake, box:
 // its two resonances. knock: diesel combustion. ring: tones of the block. valves: ticking.
 // shake: how much the engine rocks at idle. fan: air cooling. norm: levels measured by
 // sound/measure-motor.mjs --norm, so that every engine is as loud as the next.
 const even=n=>Array.from({length:n},(_,i)=>i/n)
 const KIND={
  i2:{fire:even(2),bank:[0,0],uneven:.14,pulse:[.42,1.5],duct:[[.7,1],[.3,3.4],[.5,1],[.2,4],[.25,1]],mute:[1950,1690],rasp:0,jet:.45,shell:.57,air:.7,box:[125,410],knock:.05,ring:[520,1050,1750,2500,3400],valves:1.3,shake:1,fan:.8,idle:900,red:5400,turbo:0,norm:[[-40,-37,-36,-34,-31,-36,-24,-21,-20,-19,-15,-19],[-41,-37,-33,-31,-30,-28,-26,-21,-18,-16,-16,-15]]},
  i3:{fire:even(3),bank:[0,0,0],uneven:.13,pulse:[.34,1.25],duct:[[1.1,1],[.34,4],[1.3,1],[.42,6],[.3,1.1]],mute:[1880,1620],rasp:0,jet:.45,shell:.30,air:.8,box:[108,350],knock:.05,ring:[350,860,1550,2400,3300],valves:.55,shake:.9,fan:0,idle:850,red:6300,turbo:.25,norm:[[-43,-41,-34,-38,-37,-41,-28,-25,-20,-22,-21,-24],[-42,-36,-34,-31,-31,-31,-23,-17,-15,-11,-13,-14]]},
  i4:{fire:even(4),bank:[0,0,0,0],uneven:.1,pulse:[.32,1.15],duct:[[1.55,1],[.34,4],[1.25,1],[.42,6],[.32,1.1]],mute:[1950,1620],rasp:0,jet:.45,shell:.30,air:.6,box:[92,330],knock:.05,ring:[330,820,1500,2350,3300],valves:.5,shake:.5,fan:0,idle:800,red:6500,turbo:0,norm:[[-40,-39,-35,-41,-42,-36,-25,-24,-20,-23,-24,-19],[-42,-37,-34,-37,-35,-33,-24,-18,-15,-20,-19,-17]]},
  i4old:{fire:even(4),bank:[0,0,0,0],uneven:.15,pulse:[.28,1.1],duct:[[1.2,1],[.28,3],[1.05,1],[.32,4],[.28,1.1]],mute:[2470,2080],rasp:.3,jet:.55,shell:.57,air:.9,box:[104,380],knock:.08,ring:[380,900,1650,2500,3300],valves:1.2,shake:.7,fan:0,idle:850,red:6300,turbo:0,norm:[[-38,-36,-29,-30,-36,-36,-23,-20,-15,-15,-19,-18],[-38,-33,-29,-29,-28,-27,-21,-16,-11,-15,-16,-14]]},
  i4t:{fire:even(4),bank:[0,0,0,0],uneven:.08,pulse:[.36,1.25],duct:[[1.7,1],[.3,3.5],[1.4,1],[.36,5],[.32,1.2]],mute:[2210,1950],rasp:.5,jet:.5,shell:.34,air:.45,box:[100,360],knock:.06,ring:[350,860,1600,2450,3400],valves:.4,shake:.4,fan:0,idle:800,red:6500,turbo:.5,norm:[[-39,-40,-32,-42,-36,-39,-24,-24,-17,-25,-20,-22],[-45,-40,-37,-39,-37,-36,-28,-22,-18,-23,-22,-21]]},
  tdi:{fire:even(4),bank:[0,0,0,0],uneven:.13,pulse:[.55,1.7],duct:[[1.4,1],[.42,5],[1.5,1],[.45,7],[.3,1.1]],mute:[1170,1040],rasp:0,jet:.35,shell:.23,air:.35,box:[80,260],knock:1,ring:[420,980,1650,2300,3100],valves:.4,shake:.7,fan:0,idle:850,red:4800,turbo:.6,norm:[[-44,-43,-40,-40,-47,-42,-29,-27,-25,-24,-30,-24],[-26,-28,-28,-28,-28,-29,-21,-20,-19,-20,-20,-21]]},
  i6:{fire:even(6),bank:[0,1,0,1,0,1],uneven:.1,pulse:[.24,.95],duct:[[1.3,1],[.32,3.2],[1.45,1],[.4,4.5],[.34,1.2]],mute:[3250,2730],rasp:1.1,jet:.55,shell:.46,air:1,box:[118,390],knock:.03,ring:[360,900,1700,2600,3500],valves:.6,shake:.1,fan:0,idle:800,red:8000,turbo:0,norm:[[-37,-34,-33,-32,-31,-32,-22,-18,-17,-16,-13,-15],[-39,-31,-34,-33,-31,-29,-20,-11,-17,-16,-11,-8]]},
  i6t:{fire:even(6),bank:[0,1,0,1,0,1],uneven:.12,pulse:[.26,1],duct:[[1.05,1],[.26,2.8],[1.3,1],[.36,3.6],[.32,1.3]],mute:[3640,3120],rasp:1.6,jet:.7,shell:.49,air:.55,box:[110,420],knock:.05,ring:[370,930,1750,2650,3500],valves:.45,shake:.1,fan:0,idle:800,red:7200,turbo:.7,norm:[[-38,-31,-35,-33,-31,-34,-23,-17,-19,-17,-15,-16],[-43,-36,-38,-36,-35,-33,-26,-17,-23,-24,-20,-15]]},
  i6d:{fire:even(6),bank:[0,0,0,0,0,0],uneven:.12,pulse:[.5,1.6],duct:[[1.5,1],[.42,4.6],[1.6,1],[.48,6.5],[.34,1.2]],mute:[1300,1100],rasp:.2,jet:.4,shell:.23,air:.35,box:[78,250],knock:.7,ring:[380,900,1500,2150,2900],valves:.4,shake:.1,fan:0,idle:720,red:4900,turbo:.6,norm:[[-43,-41,-45,-41,-43,-45,-28,-25,-27,-24,-25,-26],[-27,-30,-28,-29,-29,-31,-22,-20,-21,-22,-21,-19]]},
  v6d:{fire:even(6),bank:[0,1,0,1,0,1],uneven:.16,pulse:[.5,1.6],duct:[[1.2,1],[.4,4.4],[1.5,1],[.46,6],[.32,1.2]],mute:[1360,1170],rasp:.2,jet:.4,shell:.25,air:.35,box:[84,270],knock:.75,ring:[400,940,1560,2250,3000],valves:.45,shake:.25,fan:0,idle:740,red:4700,turbo:.6,norm:[[-42,-38,-39,-40,-43,-40,-27,-23,-23,-24,-25,-22],[-28,-29,-29,-29,-28,-30,-22,-20,-21,-21,-21,-20]]},
  v8:{fire:even(8),bank:[0,1,0,1,0,1,0,1],uneven:.09,pulse:[.16,.7],duct:[[.8,1],[.2,2.2],[.5,1],[.32,3.4],[.3,1.3]],mute:[5460,4420],rasp:2.2,jet:.7,shell:.38,air:1,box:[150,520],knock:.03,ring:[420,1100,2000,3000,3900],valves:.6,shake:.05,fan:0,idle:950,red:9000,turbo:0,norm:[[-34,-31,-28,-30,-27,-30,-19,-16,-13,-14,-10,-13],[-39,-33,-34,-32,-30,-28,-21,-14,-19,-16,-11,-11]]},
  v10:{fire:even(10),bank:[0,1,0,1,0,1,0,1,0,1],uneven:.12,pulse:[.17,.75],duct:[[.85,1],[.22,2.2],[.6,1],[.32,3.2],[.3,1.3]],mute:[5200,4160],rasp:2,jet:.7,shell:.38,air:1,box:[140,480],knock:.03,ring:[400,1050,1900,2900,3800],valves:.6,shake:.05,fan:0,idle:950,red:8500,turbo:0,norm:[[-35,-30,-32,-29,-30,-27,-19,-15,-15,-12,-13,-11],[-39,-35,-33,-31,-29,-27,-20,-20,-20,-13,-13,-16]]},
  hd:{fire:even(6),bank:[0,0,0,0,0,0],uneven:.14,pulse:[.85,2.6],duct:[[2.2,1],[.7,4.6],[1.4,1],[.2,1.6],[.7,1.2]],mute:[1100,1430],rasp:.3,jet:.55,shell:.27,air:.6,box:[58,190],knock:1.1,ring:[290,680,1150,1750,2500],valves:.8,shake:.3,fan:.5,idle:600,red:2700,turbo:.9,norm:[[-41,-39,-35,-32,-40,-38,-24,-22,-19,-15,-22,-20],[-25,-27,-27,-27,-27,-27,-17,-16,-17,-18,-18,-17]]}
 }
 // Speeds at which an engine is cooked: from idle to the red line in steps of about one and a half.
 function anchors(kind){
  const {idle,red}=KIND[kind]||KIND.i4,n=max(4,Math.ceil(Math.log(red/idle)/Math.log(1.52))+1)
  return Array.from({length:n},(_,i)=>round(idle*pow(red*.97/idle,i/(n-1))))
 }
 const level=(x,rms)=>{let s=0;for(const v of x)s+=v*v;const k=rms/sqrt(s/x.length+1e-12);for(let i=0;i<x.length;i++)x[i]*=k;return x}
 // Filters run twice around the loop, so that its end fits its start.
 function low(x,f,sr){const k=1-exp(-2*PI*f/sr);let a=0;for(let l=0;l<2;l++)for(let i=0;i<x.length;i++){a+=k*(x[i]-a);if(l)x[i]=a}return x}
 function high(x,f,sr){const k=1-exp(-2*PI*f/sr);let a=0;for(let l=0;l<2;l++)for(let i=0;i<x.length;i++){a+=k*(x[i]-a);if(l)x[i]-=a}return x}
 function band(x,f,q,sr){
  const w=2*PI*f/sr,al=sin(w)/(2*q),b=al/(1+al),a1=-2*cos(w)/(1+al),a2=(1-al)/(1+al),y=new Float32Array(x.length);let p=0,r=0,u=0,v=0
  for(let l=0;l<2;l++)for(let i=0;i<x.length;i++){const o=b*(x[i]-r)-a1*u-a2*v;r=p;p=x[i];v=u;u=o;y[i]=o}
  return y
 }
 const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v
 // The way of the gas: five pieces of pipe of different width. Wherever the width changes a part
 // of every pulse goes back, at the open end almost all of it, upside down.
 function duct(sr,seg,mute,rasp,back,scale){
  const c=[560,500,470,430,410],L=seg.map(([m],i)=>max(2,round(m*scale/c[i]*sr))),S=seg.map(v=>v[1]),M=2047
  const [F0,F1,F2,F3,F4]=seg.map(()=>new Float32Array(M+1)),[B0,B1,B2,B3,B4]=seg.map(()=>new Float32Array(M+1)),[l0,l1,l2,l3,l4]=L
  const [k0,k1,k2,k3]=[0,1,2,3].map(i=>(S[i]-S[i+1])/(S[i]+S[i+1])),pole=f=>1-exp(-2*PI*f/sr)
  const q1=pole(mute[0]),q3=pole(mute[1]),qe=pole(1800),qt=pole(2600)
  let w=0,m1=0,m3=0,n1=0,n3=0,e=0,t=0
  return x=>{
   w=w+1&M
   // Loud pressure runs faster than faint pressure, so that its fronts get steep: the rasp.
   let f0=F0[w-l0&M]
   if(rasp){const d=l0-clamp(f0*rasp,-3,3),i=floor(d),h=d-i;f0=F0[w-i&M]*(1-h)+F0[w-i-1&M]*h}
   const f2=F2[w-l2&M],f4=F4[w-l4&M],b0=B0[w-l0&M],b2=B2[w-l2&M],b4=B4[w-l4&M]
   const f1=m1+=q1*(F1[w-l1&M]-m1),f3=m3+=q3*(F3[w-l3&M]-m3),b1=n1+=q1*(B1[w-l1&M]-n1),b3=n3+=q3*(B3[w-l3&M]-n3)
   e+=qe*(b0-e);t+=qt*(f4-t)
   F0[w]=x+back*e
   B0[w]=.97*(k0*f0+(1-k0)*b1);F1[w]=.97*((1+k0)*f0-k0*b1)
   B1[w]=.985*(k1*f1+(1-k1)*b2);F2[w]=.985*((1+k1)*f1-k1*b2)
   B2[w]=.975*(k2*f2+(1-k2)*b3);F3[w]=.975*((1+k2)*f2-k2*b3)
   B3[w]=.985*(k3*f3+(1-k3)*b4);F4[w]=.985*((1+k3)*f3-k3*b4)
   B4[w]=-.93*t
   return f4+.93*t
  }
 }
 // An engine that runs. No loop and no recording: the shaft turns at the true speed and every
 // event of every cylinder is made when its time comes, never twice the same. run() fills two
 // tracks, ex: what leaves the tail pipe, en: what the engine bay gives off (intake, block,
 // valves). The same code runs live in the audio thread (sound-live.js) and cooks the loops.
 // tune: 1 for the type, a little more or less for another car with the same type.
 function motor(sr,kind='i4',seed=7,tune=1,calm=0){
  const K=KIND[kind]||KIND.i4,N=K.fire.length,ms=sr/1000,M=2047
  let s=Math.imul(seed+11,2654435761)|1
  const rnd=()=>{s^=s<<13;s^=s>>>17;s^=s<<5;return s*2.3283064365386963e-10},gauss=()=>(rnd()+rnd()+rnd())*1.15
  // What makes a cylinder different stays with it at every speed.
  const own=(q,k)=>{const v=sin((q+1)*12.9898+k*78.233+kind.length*3.7+tune*9)*43758.5453;return (v-floor(v))*2-1}
  const size=K.fire.map((_,q)=>1+K.uneven*own(q,1)*1.6),far=K.fire.map((_,q)=>(.5+.5*own(q,2))*(.12+K.uneven*1.7)*ms)
  const [R0,R1,RI,RK,RT,RP]=Array.from({length:6},()=>new Float32Array(M+1))
  const two=K.bank.includes(1),d0=duct(sr,K.duct,K.mute,K.rasp,.78,tune),d1=two?duct(sr,K.duct,K.mute,K.rasp,.78,tune*1.06):null
  // 0 combustion, 1 the outlet valve opens, 2 the cylinder draws air, 3 a valve closes.
  const list=[];for(let q=0;q<N;q++)for(const [t,at] of [[0,.012],[1,.185+own(q,3)*.004],[2,.56],[3,.52],[3,.8]])list.push([(K.fire[q]+at)%1,t,q])
  list.sort((a,b)=>a[0]-b[0]);const E=list.length,eAt=Float64Array.from(list,e=>e[0]),eT=Int8Array.from(list,e=>e[1]),eQ=Int8Array.from(list,e=>e[2])
  let ph=0,next=0,w=0,rpm=K.idle,load=0,wander=0,ge=1,gn=1
  let a0=0,b0=0,a1=0,b1=0,h0=0,h1=0,jl=0,jh=0,js=0,i1=0,i2=0,iDC=0,nl=0,p1=0,p2=0,sl=0,s1=0,s2=0,fl=0,fh=0,pops=0
  const modes=K.ring.map((f,i)=>{const len=[3,2,1.2,.8,.5][i]*ms,r=exp(-1/len),v=2*PI*f/sr;return {A:2*r*cos(v),B:r*r,g:sin(v)*[1.5,1.1,.75,.5,.32][i],y1:0,y2:0}})
  const peak=(f,Q)=>{const v=2*PI*f/sr,al=sin(v)/(2*Q);return {b:al/(1+al),c:2*cos(v)/(1+al),d:(1-al)/(1+al),x1:0,x2:0,y1:0,y2:0}}
  const box=peak(K.box[0]*tune,2),pipe=peak(K.box[1]*tune,2.2),neck=peak(K.box[1]*2.7*tune,1.6)
  const bi=(r,x)=>{const y=r.b*(x-r.x2)+r.c*r.y1-r.d*r.y2;r.x2=r.x1;r.x1=x;r.y2=r.y1;r.y1=y;return y}
  const put=(R,d,a)=>{if(d<1)d=1;const i=floor(d),f=d-i;R[w+i&M]+=a*(1-f);R[w+i+1&M]+=a*f}
  // Level that was measured for this speed and load, and how much of it is taken back. With the
  // throttle shut 3 dB less remain, the rest of the difference is made by the mix (loud in drive).
  const steps=K.norm?K.norm[0].length/2:0
  const norm=(c,rev,l)=>{if(!steps)return 1;const T=K.norm[c],x=clamp((rev-K.idle/K.red)/(1-K.idle/K.red))*(steps-1),i=min(steps-2,floor(x)),f=x-i,v=(1-l)*(T[i]*(1-f)+T[i+1]*f)+l*(T[steps+i]*(1-f)+T[steps+i+1]*f);return pow(10,((-20-v)*.86-3*(1-l))/20)}
  // n samples. Speed and load go evenly to rpm1 and load1. pop: unburnt gas that goes off in the pipe.
  function run(ex,en,n,rpm1,load1,pop=0){
   const rpm0=rpm,from0=load
   for(let from=0;from<n;from+=32){
    const m=min(32,n-from);rpm=rpm0+(rpm1-rpm0)*(from+m)/n;load=from0+(load1-from0)*(from+m)/n
    const rev=clamp(rpm/K.red,0,1.1),idle=clamp(1-(rpm-K.idle)/(K.idle*.9)),dph=max(40,rpm)/120/sr*(1+(calm?0:wander*(.3+idle))),cyc=1/dph
    const t1=K.pulse[0]*(1.7-.7*load)*ms,t2=K.pulse[1]*(1.35-.35*load)*ms,k1=1-exp(-1/t1),k2=1-exp(-1/t2),u=t2*.9
    const ti=clamp(cyc*.045,.7*ms,6*ms),ki=1-exp(-1/ti),kn=1-exp(-2*PI*(1000+1700*load)/sr),hp=1-exp(-2*PI*270/sr),hs=1-exp(-2*PI*620/sr),hc=1-exp(-2*PI*3000/sr)
    const kjl=1-exp(-2*PI*(1200+800*rev)/sr),kjh=1-exp(-2*PI*330/sr),ks=1-exp(-2*PI*60/sr),kf=1-exp(-2*PI*(500+900*rev)/sr)
    const open=.1+.9*load,ce=norm(0,rev,load),cn=norm(1,rev,load),ge0=ge,gn0=gn;if(!h1){ge=ce;gn=cn;h1=1}
    for(let j=0;j<m;j++){
     w=w+1&M;ph+=dph;ge+=(ce-ge)*.03;gn+=(cn-gn)*.03
     while(ph>=eAt[next]){
      const t=eT[next],q=eQ[next],lag=(ph-eAt[next])/dph
      if(++next===E){next=0;ph-=1;wander+=-.25*wander+.01*gauss()}
      const jit=1+max(0,1-lag)+(rnd()+.5)*(.05+.35*idle)*ms
      if(t===1){
       // Combustion is never twice the same, least of all at idle and with the throttle shut.
       const g=size[q]*(1+(.045+.17*idle+.13*(1-load)*(1-idle))*gauss())
       put(K.bank[q]?R1:R0,jit+far[q],g*(.17+.83*pow(load,.85)))
       if(pop>0&&rnd()+.5<pop*.3)pops=max(pops,1+floor((rnd()+.5)*2.6))
       if(pops>0&&rnd()>-.15){pops--;put(RP,jit+(rnd()+.5)*.12*min(cyc,12000),1.1+2.6*(rnd()+.5)**2)}
      }else if(t===0)put(RK,jit,(.35+.9*pow(rnd()+.5,1.6))*(.5+.5*load+.35*idle))
      else if(t===2)put(RI,jit,size[q]*(1+.08*gauss()))
      else put(RT,jit,(.5+rnd())*(rnd()>0?1:-1))
     }
     const x0=R0[w],x1=R1[w],xi=RI[w],xk=RK[w],xt=RT[w],xp=RP[w];R0[w]=R1[w]=RI[w]=RK[w]=RT[w]=RP[w]=0
     const nz=rnd()*2;nl+=kn*(nz-nl)
     a0+=k1*(x0*u-a0);b0+=k2*(a0-b0);p1+=.3*(xp*3-p1);p2+=.12*(p1-p2)
     const g0=b0*(1+K.jet*1.5*nl)+p2;let y=d0(g0),flow=abs(b0),skin=g0
     if(two){a1+=k1*(x1*u-a1);b1+=k2*(a1-b1);const g1=b1*(1+K.jet*1.5*nl);y+=d1(g1);flow+=abs(b1);skin+=g1}
     h0+=hp*(y-h0);y-=h0;s1+=hc*(skin-s1);s2+=hc*(s1-s2);sl+=hs*(s2-sl);y+=(s2-sl)*K.shell*1.25
     // Gas that rushes out of the tail: noise that swells with every pulse.
     js+=ks*(flow-js);jl+=kjl*(nz-jl);jh+=kjh*(jl-jh);const wind=jl-jh
     y+=wind*K.jet*(.25*flow+.5*js)*(.12+.88*load)*(.4+.6*rev)
     // Air box and runners.
     i1+=ki*(xi*ti-i1);i2+=ki*(i1-i2);iDC+=.0006*(i2-iDC)
     const gulp=(i2-iDC)*open,air=gulp+wind*i2*open*.35
     let z=K.air*(bi(box,air)*1.5+bi(pipe,air)*(.7+1.6*rev*load)+bi(neck,air)*.7*load*rev+.18*gulp)*1.6
     // The block: combustion, valves, second order, and the fan of an air cooled engine.
     const kx=xk*K.knock*.16*(1-.6*min(1,rev))+xt*K.valves*.022*(.6+.8*rev);let r=0
     for(let q=0;q<5;q++){const o=modes[q],v=kx*o.g+o.A*o.y1-o.B*o.y2;o.y2=o.y1;o.y1=v;r+=v}
     z+=r*2+K.shake*.02*rev*rev*sin(4*PI*2*ph)
     if(K.fan){fl+=kf*(nz-fl);fh+=.05*(fl-fh);z+=(fl-fh)*K.fan*.05*rev*rev}
     ex[from+j]=y*ge;en[from+j]=z*gn
    }
   }
  }
  return {run,K,set(r,l){rpm=r;load=l},get rpm(){return rpm},get phase(){return ph}}
 }
 // One loop for a car far away, or for a browser that cannot run the engine live. load 1: full
 // throttle, 0: throttle shut in gear. The engine turns a whole number of cycles and its end
 // runs over into its start.
 function engine(sr,kind='i4',rpm=2000,load=1,seconds=3.4,seed=7){
  const cycles=max(8,round(seconds*rpm/120)),n=round(cycles*120*sr/rpm),true1=cycles*120*sr/n,over=min(n>>1,floor(.22*sr)),warm=round(ceil2(.5*true1/120)*120*sr/true1)
  function ceil2(v){return max(2,Math.ceil(v))}
  const m=motor(sr,kind,seed,1,1),all=warm+n+over,a=new Float32Array(all),b=new Float32Array(all);m.set(true1,load);m.run(a,b,all,true1,load)
  const out=new Float32Array(n);for(let i=0;i<n;i++)out[i]=a[warm+i]*.85+b[warm+i]*.5
  for(let i=0;i<over;i++){const t=i/over;out[i]=out[i]*t+(a[warm+n+i]*.85+b[warm+n+i]*.5)*(1-t)}
  let mean=0;for(const v of out)mean+=v/n;for(let i=0;i<n;i++)out[i]-=mean
  level(out,.1);for(let i=0;i<n;i++){const v=abs(out[i]);if(v>.38)out[i]=Math.sign(out[i])*(.38+.19*tanh((v-.38)/.19))}
  return out
 }
 // The electric starter turns the engine over until it catches.
 function starter(sr,heavy=0,seconds=.95){
  const n=floor(sr*seconds),x=new Float32Array(n),rnd=random(5+heavy),rate=heavy?7.5:10.5;let ph=0,g=0,l=0
  for(let i=0;i<n;i++){
   const t=i/sr,turn=(t*rate)%1,strain=.5-.5*cos(2*PI*turn),speed=min(1,t/.07)*(1-.2*strain)*(heavy?.8:1);ph+=2*PI*430*speed/sr;g+=2*PI*1330*speed/sr
   const w=rnd()*2-1;l+=.24*(w-l)
   const e=min(1,t/.012)*min(1,(seconds-t)/.09)
   x[i]=e*((.36*sin(ph)+.2*sin(2*ph+.4)+.13*sin(3.02*ph)+.1*sin(g))*(.55+.45*strain)+l*(.45+.5*strain)+.5*sin(2*PI*62*t)*strain*strain*(1-strain*.3))
  }
  const y=high(low(x,3400,sr),70,sr);return level(y,.075)
 }
 // Unburnt gas goes off in the hot pipe when the throttle shuts.
 function crackle(sr,seed=3,seconds=.7){
  const n=floor(sr*seconds),x=new Float32Array(n),rnd=random(seed),pops=4+floor(rnd()*5);let t=.01
  for(let k=0;k<pops&&t<seconds-.09;k++){
   const at=floor(t*sr),g=.35+.65*rnd(),len=.004+.006*rnd()
   for(let i=0;i<.085*sr&&at+i<n;i++){const s=i/sr;x[at+i]+=g*((rnd()*2-1)*exp(-s/len)*min(1,s/.0004)+.8*sin(2*PI*(118+40*rnd()*0)*s)*exp(-s/.018)+.35*sin(2*PI*310*s)*exp(-s/.008))}
   t+=.028+rnd()*rnd()*.16
  }
  const y=low(x,4200,sr);for(let i=0;i<n;i++)y[i]*=min(1,(n-i)/(.03*sr))
  let peak=0;for(const v of y)peak=max(peak,abs(v));for(let i=0;i<n;i++)y[i]*=.8/peak
  return y
 }
 // The boost leaves through its valve.
 function blowoff(sr,seconds=.42){
  const n=floor(sr*seconds),x=new Float32Array(n),rnd=random(9);let a=0,b=0
  for(let i=0;i<n;i++){const t=i/sr,f=5200*exp(-t*5)+900,k=1-exp(-2*PI*f/sr),w=rnd()*2-1;a+=k*(w-a);b+=.09*(a-b);x[i]=(a-b)*min(1,t/.012)*exp(-t*8)*(1+.35*sin(2*PI*31*t))}
  return level(x,.09)
 }
 // The wheel of the turbocharger: a stream of air with a soft tone in it, never a whistle.
 function whistle(sr,seconds=4.3){
  const n=floor(sr*seconds),rnd=random(21),x=new Float32Array(n);for(let i=0;i<n;i++)x[i]=rnd()*2-1
  const a=band(x,2350,5,sr),b=band(x,1250,.9,sr);for(let i=0;i<n;i++)x[i]=a[i]*.9+b[i]*.75
  return level(low(x,3600,sr),.07)
 }
 // Sheet metal along a wall.
 function grind(sr,seconds=2.1){
  const n=floor(sr*seconds),rnd=random(33),x=new Float32Array(n),e=new Float32Array(n);for(let i=0;i<n;i++){x[i]=rnd()*2-1;e[i]=rnd()<.004?rnd()*30:0}
  low(e,45,sr);for(let i=0;i<n;i++)x[i]*=.25+min(2.4,e[i]*4)
  const out=high(low(Float32Array.from(x),900,sr),120,sr);for(const [f,q,g] of [[640,9,1.6],[1130,14,1.7],[1970,18,1.5],[3150,20,1.3],[4700,16,.8]]){const y=band(x,f,q,sr);for(let i=0;i<n;i++)out[i]+=y[i]*g}
  return level(out,.09)
 }
 // Bent metal, struck glass and small parts that fall after it.
 function crash(sr,hard=1,seed=1,seconds=1.5){
  const n=floor(sr*seconds),x=new Float32Array(n),rnd=random(seed*17+round(hard*10));
  // The thud of the bodies.
  for(let i=0;i<.22*sr;i++){const s=i/sr;x[i]+=(.9*sin(2*PI*(68-60*s)*s)*exp(-s/.055)+.5*sin(2*PI*132*s)*exp(-s/.03))*min(1,s/.0015)}
  // Sheet metal: many short, inharmonic rings while it folds.
  const folds=floor(26+60*hard),span=.05+.13*hard
  for(let k=0;k<folds;k++){
   const at=floor(rnd()**1.7*span*sr),f=170*pow(22,rnd()),len=.006+.05*rnd()*rnd()*(f<900?1.6:.7),g=(.1+.3*rnd()**2)*pow(300/f+.12,.35),w=2*PI*f/sr,d=exp(-1/(len*sr)),A=2*d*cos(w),B=d*d;let p=0,q=g*d*sin(w)
   for(let i=1;i<len*sr*6&&at+i<n;i++){x[at+i]+=q;const v=A*q-B*p;p=q;q=v}
  }
  let l=0;for(let i=0;i<.32*sr;i++){const s=i/sr;l+=.42*((rnd()*2-1)-l);x[i]+=l*1.5*exp(-s/(.03+.045*hard))*min(1,s/.001)}
  // Glass and splinters on the asphalt.
  const bits=floor(70*hard*hard);for(let k=0;k<bits;k++){
   const at=floor((.03+rnd()**1.5*(seconds-.3))*sr),f=2300+rnd()*5200,len=.003+.011*rnd(),g=.07*rnd()*rnd()*exp(-at/sr*1.7),w=2*PI*f/sr,d=exp(-1/(len*sr)),A=2*d*cos(w),B=d*d;let p=0,q=g*d*sin(w)
   for(let i=1;i<len*sr*5&&at+i<n;i++){x[at+i]+=q;const v=A*q-B*p;p=q;q=v}
  }
  let peak=0;for(let i=0;i<n;i++){x[i]=tanh(x[i]*1.4)*min(1,(n-i)/(.05*sr));peak=max(peak,abs(x[i]))}
  for(let i=0;i<n;i++)x[i]*=.85/peak
  return x
 }
 // A wheel meets a kerb or the ground again: the tyre slaps, the axle answers dully.
 function thump(sr,hard=1,seed=3,seconds=.34){
  const n=floor(sr*seconds),x=new Float32Array(n),rnd=random(seed*91);let l=0
  for(let i=0;i<n;i++){const t=i/sr;l+=.16*((rnd()*2-1)-l);x[i]=(.9*sin(2*PI*(74-40*t)*t)*exp(-t/.05)+.45*sin(2*PI*158*t)*exp(-t/.022)+l*2.6*exp(-t/(.012+.01*hard))+(hard>1?.12*sin(2*PI*640*t)*exp(-t/.02):0))*min(1,t/.0015)*min(1,(seconds-t)/.04)}
  return level(x,.12)
 }
 // The gear lever and the play in the drive train: two dull knocks close together.
 function clunk(sr,seed=1,seconds=.2){
  const n=floor(sr*seconds),x=new Float32Array(n),rnd=random(seed*37)
  for(const [at,g] of [[0,.6],[.034+.02*rnd(),1]])for(let i=floor(at*sr);i<n;i++){const t=i/sr-at;x[i]+=g*(.8*sin(2*PI*205*t)*exp(-t/.012)+.4*sin(2*PI*520*t)*exp(-t/.007)+.25*(rnd()*2-1)*exp(-t/.004))*min(1,t/.0008)}
  const y=low(x,2100,sr);for(let i=0;i<n;i++)y[i]*=min(1,(n-1-i)/(.02*sr));return level(y,.06)
 }
 return {motor,engine,starter,crackle,blowoff,whistle,grind,crash,thump,clunk,anchors,KIND}
}
export const {motor,engine,starter,crackle,blowoff,whistle,grind,crash,thump,clunk,anchors,KIND}=motorShop()
const {min,max,abs,sin,PI,sqrt,log,cos}=Math
const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v
// The two cooked speeds around the present one and how much of each is heard.
export function between(list,rpm){
 let i=0;while(i<list.length-2&&rpm>list[i+1])i++
 const t=clamp(log(rpm/list[i])/log(list[i+1]/list[i]))
 return {i,a:cos(t*PI/2),b:sin(t*PI/2)}
}
// Until its own loops are cooked an engine borrows those of a similar one.
const LIKE={i2:'i3',i3:'i4',i4old:'i4',i4t:'i4',i6t:'i6',i6d:'tdi',v6d:'tdi',v8:'i6',v10:'i6',hd:'tdi'}
// The recipe of 'engine/i6/3/1': kind, number of the speed, load. Null for any other name.
export function engineRecipe(name){
 const [w,kind,i,load]=name.split('/')
 return w==='engine'&&KIND[kind]?['engine',kind,anchors(kind)[+i],+load]:null
}
// Which engine a car has. The two cylinders of the little Fiat are heard, and so is every third
// small car without data of its own (a three cylinder, as they are common here). tune: two cars
// with the same engine still have another pipe behind it. id: any number of the car.
const TWIN=new Set(['fiat126']),hash=s=>{let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return h>>>0}
export function engineOf(model='',spec=null,id=0,heavy=false){
 const own=hash(String(model)+'/'+id%23),tune=.93+.14*(own%1000)/1000
 if(TWIN.has(model))return {kind:'i2',tune,seed:own%997}
 const kind=spec?.sound&&KIND[spec.sound]?spec.sound:heavy?'hd':['tdi','i4','i3','tdi','i4old','i4t'][own%6]
 return {kind,tune:kind==='hd'?.96+.08*(own%100)/100:tune,seed:own%997}
}
// A loop for a car that is far off or only drives by: one clip, played faster and slower.
export const PASSING=2,passing=kind=>'engine/'+kind+'/'+PASSING+'/.6',passingRate=(kind,rpm)=>rpm/anchorsOf(kind)[PASSING]
const lists={},anchorsOf=kind=>lists[kind]??=anchors(kind)
// The player's engine. It follows speed and load in every frame: live in the audio thread when
// live() gives one (sound-live.js), else from loops. sound(name) gives a cooked buffer or null.
//   seat 1: the listener sits inside. The body keeps the treble out, the exhaust is a hum from
//   behind, the engine bay is near. seat 0: the camera behind the car hears mostly the exhaust.
export function engineVoice(ctx,sound,to,live=()=>null){
 const mix=ctx.createGain(),lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=5000;lp.Q.value=.4;mix.gain.value=0;mix.connect(lp);lp.connect(to)
 // Per kind: the loops [load,overrun] of every speed and the players that run now.
 const store={},on=[];let level=0,now='',run=null,ending=[]
 const set=(p,v,tau)=>p.setTargetAtTime(v,ctx.currentTime,tau)
 // Asks for every loop at once, so that the next gear is there in time.
 function loops(kind){
  const e=store[kind]??={ready:false,pairs:anchorsOf(kind).map(()=>[null,null])}
  if(!e.ready){
   e.ready=true
   for(let i=0;i<e.pairs.length;i++)for(let l=0;l<2;l++)if(!(e.pairs[i][l]??=sound('engine/'+kind+'/'+i+'/'+(1-l))))e.ready=false
  }
  return e.ready?e.pairs:null
 }
 function start(kind,i,pair,rpm){
  // Load and overrun start together at the same place, so their pulses meet.
  const v={kind,i,rpm:anchorsOf(kind)[i],quiet:0,parts:[]},at=ctx.currentTime+.005,from=Math.random()*min(pair[0].duration,pair[1].duration)
  for(const buffer of pair){const s=ctx.createBufferSource(),g=ctx.createGain();g.gain.value=0;s.buffer=buffer;s.loop=true;s.playbackRate.value=rpm/v.rpm;s.connect(g);g.connect(mix);s.start(at,from);v.parts.push({s,g})}
  on.push(v);return v
 }
 function free(q){for(const {s,g} of on[q].parts){s.stop();s.disconnect();g.disconnect()}on.splice(q,1)}
 function voice(kind,i,w,rpm,full,shut,pair){
  let v=null;for(const o of on)if(o.kind===kind&&o.i===i)v=o
  if(w<.02){return}
  v??=start(kind,i,pair,rpm);v.quiet=0;v.heard=true
  set(v.parts[0].g.gain,w*full,.025);set(v.parts[1].g.gain,w*shut,.025)
  for(const p of v.parts)set(p.s.playbackRate,rpm/v.rpm,.02)
 }
 // The live engine with its own two filters: tail pipe and engine bay.
 function ignite(kind,tune,seed,rpm){
  const m=live()?.motor(kind,{tune,seed,rpm});if(!m)return null
  const pipe=ctx.createBiquadFilter(),bay=ctx.createBiquadFilter(),boom=ctx.createBiquadFilter(),sum=ctx.createGain()
  for(const f of [pipe,bay]){f.type='lowpass';f.Q.value=.4;f.frequency.value=2000}
  // The air in the cabin answers at some hundred Hz.
  boom.type='peaking';boom.frequency.value=96;boom.Q.value=.9;boom.gain.value=0
  m.ex.gain.value=m.en.gain.value=0;sum.gain.value=0
  m.ex.connect(pipe);m.en.connect(bay);pipe.connect(boom);bay.connect(boom);boom.connect(sum);sum.connect(to)
  return {m,kind,tune,pipe,bay,boom,sum,end(){m.free();for(const n of [pipe,bay,boom,sum])n.disconnect()}}
 }
 function clean(){ending=ending.filter(e=>{if(ctx.currentTime<e.at)return true;e.r.end();return false})}
 // rpm, load 0..1, level, cut: the lid of the low pass in Hz.
 function play(kind,rpm,load,loud,cut=6000,{seat=0,tune=1,seed=7,pop=0}={}){
  if(!KIND[kind])kind='i4'
  clean()
  if(run&&(run.kind!==kind||run.tune!==tune))end(.1)
  if(live()&&!run)run=ignite(kind,tune,seed,rpm)
  if(run){
   now=kind;level=loud;hush()
   run.m.set(rpm,load,pop);set(run.sum.gain,loud,.03)
   set(run.m.ex.gain,seat?.5:.95,.12);set(run.m.en.gain,seat?.72:.42,.12)
   set(run.pipe.frequency,seat?300+340*load:cut,.05);set(run.bay.frequency,seat?min(1750,cut*.42):min(4200,cut),.05);set(run.boom.gain,seat?5:0,.12)
   return true
  }
  let use=kind,pairs=loops(kind)
  if(!pairs&&LIKE[kind]){use=LIKE[kind];pairs=loops(use)}
  now=pairs?use:'';level=pairs?loud:0
  if(!pairs){stop();return false}
  for(const v of on)v.heard=false
  const {i,a,b}=between(anchorsOf(use),rpm),full=sqrt(clamp(load)),shut=sqrt(1-clamp(load))
  voice(use,i,a,rpm,full,shut,pairs[i]);voice(use,i+1,b,rpm,full,shut,pairs[i+1])
  for(let q=on.length-1;q>=0;q--){
   const v=on[q];if(v.heard)continue
   if(!v.quiet){v.quiet=ctx.currentTime||1e-9;for(const p of v.parts)set(p.g.gain,0,.03)}else if(ctx.currentTime-v.quiet>.4)free(q)
  }
  set(mix.gain,loud,.03);set(lp.frequency,seat?cut*.4:cut,.04)
  return true
 }
 // The loops step back: at the end, or because the live engine has come.
 function hush(tau=.09){
  if(!on.length)return
  set(mix.gain,0,tau)
  for(let q=on.length-1;q>=0;q--){const v=on[q];if(!v.quiet)v.quiet=ctx.currentTime||1e-9;else if(ctx.currentTime-v.quiet>.6)free(q)}
 }
 // The key is turned: the shaft runs down within half a second, it does not vanish.
 function end(tau=.2){if(!run)return;run.m.set(120,0,0,tau);set(run.sum.gain,0,tau*1.1);ending.push({r:run,at:ctx.currentTime+tau*7});run=null}
 function stop(){level=0;now='';end();hush();clean()}
 return {play,stop,get playing(){return now},get sources(){return on.length*2+(run?1:0)+ending.length},get level(){return level},get live(){return !!run}}
}
