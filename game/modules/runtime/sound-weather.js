// Rain and thunder, computed. No recording and no loop of hiss: rain is what it is, very many
// single drops, each with its own strength, and what they fall on answers. The far ones melt into
// an even wash, the near ones are heard one by one.
//
// skyShop() is closed: its text goes to the worker of sound-synth.js, nothing from outside may be
// used in it. shower() is one surface in drizzle (heavy 0) or downpour (heavy 1), the scene mixes
// both by the rain of the weather and the surfaces by what is around the ears.
export function skyShop(){
 const {sin,cos,exp,PI,sqrt,floor,round,max,min,abs,pow,hypot,atan2}=Math
 const random=seed=>()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
 const level=(x,rms)=>{let s=0;for(const v of x)s+=v*v;const k=rms/sqrt(s/x.length+1e-12);for(let i=0;i<x.length;i++)x[i]*=k;return x}
 // Surfaces. drops: kinds of single drops, [per second in a downpour, lowest and highest pitch of
 // the answer, shortest and longest ring in ms, strength, how rare the strong ones are, modes].
 // The answer is a burst of noise through a broad resonance, never a clean tone.
 // wash: far drops, [low cut, high cut, strength]. bubbles: air caught under water, [per second,
 // lowest and highest pitch, strength]. light: how much of the wash is left in drizzle.
 const GROUND={
  asphalt:{drops:[[1500,1300,4200,.5,1.6,1,2.2],[260,520,1500,1.5,4.5,.8,2.4]],wash:[330,4300,1],bubbles:[7,850,2300,.1],light:.28},
  leaves:{drops:[[620,650,2500,1,3.4,1,1.9],[90,240,760,4,9,1.5,2],[240,2200,4300,.4,1.1,.4,2.2]],wash:[230,2700,.75],light:.2},
  roof:{drops:[[520,430,1700,2,6,1,2,[455,690,1040,1530,2150]],[260,1500,3300,.6,1.6,.55,2.2]],wash:[190,2100,.55],light:.16},
  car:{drops:[[260,380,1500,3,9,1.2,1.9,[410,730,1120,1580,2240]],[170,1500,3600,.5,1.5,.7,2.1]],wash:[260,2400,.22],light:.1},
  cabin:{drops:[[210,115,430,9,24,1.5,1.8,[128,187,262,345]],[330,600,1700,1,3,.5,2]],wash:[120,900,.42],light:.12},
  screen:{drops:[[190,900,2700,.7,2.4,1,1.8],[90,260,560,4,9,.6,2]],wash:[260,1700,.2],light:.1},
  window:{drops:[[130,1100,3100,.6,2,1,1.7],[70,190,430,5,12,.75,2]],wash:[140,900,.35],light:.12},
  inside:{drops:[[330,150,520,4,12,1,2.1],[120,500,1100,1.5,4,.4,2.2]],wash:[85,620,.95],light:.25},
  gutter:{drops:[[60,420,1300,2,5,.35,2]],wash:[260,1100,.3],bubbles:[70,390,1500,1],light:.45}
 }
 const SECONDS={asphalt:14.3,leaves:12.7,roof:11.9,car:9.7,cabin:10.9,screen:8.9,window:9.3,inside:10.1,gutter:7.7}
 // A band of noise that closes on itself: filters run twice around the ring.
 function band(n,rnd,lo,hi,sr){
  const x=new Float32Array(n),w=new Float32Array(n),a=1-exp(-2*PI*lo/sr),b=1-exp(-2*PI*hi/sr);for(let i=0;i<n;i++)w[i]=rnd()*2-1
  let p=0,q=0,r=0,c0=0,c1=0,c2=0
  for(let lap=0;lap<2;lap++)for(let i=0;i<n;i++){
   // Pink: every octave as strong as the next, as rain is up to four or five thousand Hz.
   const v=w[i];c0=.99765*c0+v*.099046;c1=.963*c1+v*.2965164;c2=.57*c2+v*1.0526913
   const k=c0+c1+c2+v*.1848;p+=a*(k-p);q+=b*(k-p-q);r+=b*(q-r);x[i]=r*.6+q*.4
  }
  return x
 }
 function shower(sr,surface='asphalt',heavy=1,seconds=0,seed=5){
  const G=GROUND[surface]||GROUND.asphalt,n=floor(sr*(seconds||SECONDS[surface]||11)),rnd=random(seed*31+surface.length*977+surface.charCodeAt(1)*13+(heavy?1:0)),x=new Float32Array(n),T=n/sr
  // A drizzle has few drops, and small ones.
  const many=heavy?1:.075,small=heavy?1:.62
  for(const [rate,lo,hi,short,long,force,rare,modes] of G.drops){
   const count=round(rate*many*T)
   for(let k=0;k<count;k++){
    // Drops come at any distance: twice as far is half as loud, and four times as many are there.
    const near=pow(rnd()+.004,-1/rare),g=force*small*min(9,near)*.05,size=rnd()
    const f=modes?modes[floor(rnd()*modes.length)]*(.88+.24*rnd()):lo*pow(hi/lo,1-size*.9)*(.9+.2*rnd()),len=(short+(long-short)*size)*sr/1000,at=floor(rnd()*n)
    const v=2*PI*min(f,sr*.45)/sr,r=exp(-1/len),A=2*r*cos(v),B=r*r,drive=max(2,.00035*sr+len*.35),amp=g*sin(v)*1.7
    let p=0,q=0
    for(let i=0,j=at;i<len*5;i++,j++){if(j>=n)j-=n;const o=(i<drive?(rnd()*2-1)*amp*(i?1:2):0)+A*p-B*q;q=p;p=o;x[j]+=o}
   }
  }
  if(G.bubbles){
   const [rate,lo,hi,force]=G.bubbles,count=round(rate*(heavy?1:.4)*T)
   for(let k=0;k<count;k++){
    const f=lo*pow(hi/lo,rnd()),len=(.006+.02*rnd())*sr*pow(lo/f,.4),g=force*(.1+.9*rnd()**3)*.5,at=floor(rnd()*n),up=1+.1*rnd();let ph=0
    for(let i=0,j=at;i<len*5;i++,j++){if(j>=n)j-=n;ph+=2*PI*f*(1+(up-1)*min(1,i/len/2))/sr;x[j]+=g*sin(ph)*exp(-i/len)*min(1,i/(.0012*sr))}
   }
  }
  const [lo,hi,strong]=G.wash,w=level(band(n,rnd,lo,hi,sr),1),before=rmsOf(x)
  // The wash is set against the drops, then the whole to one level.
  const k=(heavy?1:G.light)*strong*(heavy?before*1.15:before*.8)
  for(let i=0;i<n;i++)x[i]+=w[i]*k
  // Everything passes some air: nothing sharp is left at the very top.
  const top=1-exp(-2*PI*5600/sr);let a=0,b=0;for(let lap=0;lap<2;lap++)for(let i=0;i<n;i++){const v=x[i];a+=top*(v-a);b+=.004*(a-b);if(lap)x[i]=a-b}
  level(x,.052)
  for(let i=0;i<n;i++){const v=abs(x[i]);if(v>.34)x[i]=Math.sign(x[i])*(.34+.2*Math.tanh((v-.34)/.2))}
  return x
 }
 function rmsOf(x){let s=0;for(const v of x)s+=v*v;return sqrt(s/x.length)+1e-9}
 // One stroke of lightning as it is heard d metres away. The channel is a bent line of many short
 // pieces, some kilometres long. All of them bang at once, but the near piece is heard first and
 // the far ones follow for ten seconds and more: this is the rolling. Every piece is a short push
 // and pull of pressure. Air takes the high part on the way, houses and hills send it back.
 // ground: a bolt to the earth begins with a crack, one inside a cloud only rolls.
 function thunder(sr,d=2000,ground=1,seed=1,power=1){
  const rnd=random(seed*7919+3),C=343,parts=[],near=hypot(d,ground?0:2600)
  function line(x,y,z,dx,dy,dz,metres,force,depth){
   let left=metres
   while(left>0&&parts.length<2600){
    const l=7+rnd()*16;left-=l
    // Bent at every scale, but it keeps going its way.
    const bend=.75;let ax=dx+(rnd()-.5)*bend*2,ay=dy+(rnd()-.5)*bend*2,az=dz+(rnd()-.5)*bend*2;const m=hypot(ax,ay,az)||1;ax/=m;ay/=m;az/=m
    x+=ax*l;y+=ay*l;z+=az*l;if(y<20)y=20
    const r=hypot(x,y,z),along=abs(ax*x+ay*y+az*z)/r
    // A piece seen from the side is loud, one seen from its end is not.
    parts.push([r,l*force*(.12+.88*(1-along*along))*(.4+1.2*rnd()),x,z])
    if(depth<2&&rnd()<.012*(1.6-depth))line(x,y,z,ax+(rnd()-.5)*1.6,ay*.4-(ground?.35:0)+(rnd()-.5)*.8,az+(rnd()-.5)*1.6,metres*(.08+.22*rnd()),force*.45,depth+1)
   }
  }
  const side=rnd()*2*PI,way=.45+.8*rnd()
  if(ground)line(0,30,-d,cos(side)*.25,1,sin(side)*.25,2200+1500*rnd(),1,0)
  line(cos(side)*400,2300+900*rnd(),-d+sin(side)*400,cos(side)*way,.05,sin(side)*way,2500+3500*rnd(),ground?.75:1,0)
  let first=Infinity,last=0;for(const p of parts){first=min(first,p[0]);last=max(last,p[0])}
  const seconds=min(19,(last-first)/C+3.6+min(3,d/3000)),n=floor(seconds*sr),pair=[new Float32Array(n),new Float32Array(n)]
  // More strokes run down the same channel within half a second.
  const strokes=[[0,1]];let when=0;for(let k=1+floor(rnd()*3);k>0&&ground;k--){when+=.045+.09*rnd();strokes.push([when,.25+.5*rnd()])}
  for(const [r,force,x,z] of parts){
   const pan=.5+.42*sin(atan2(x,-z)),wide=(.0008+.0042*pow(rnd(),1.4)+.0017*min(2.4,r/2500))*sr,g=force/r
   for(const [late,w] of strokes){
    const at=(r-first)/C*sr+late*sr
    for(let c=0;c<2;c++){
     const a=g*w*(c?sqrt(pan):sqrt(1-pan)),s=at+(c?1-pan:pan)*.0006*sr,from=Math.ceil(s),y=pair[c]
     for(let i=from;i<s+wide&&i<n;i++){const t=(i-s)/wide;y[i]+=a*(1-2*t)*min(1,t*9,(1-t)*9)}
    }
   }
  }
  // Echo of town and hills, and the air: the later a sound comes the farther it went.
  for(let c=0;c<2;c++){
   const y=pair[c],taps=[];let t=.12+.2*rnd();for(let k=0;k<11&&t<5;k++){taps.push([floor(t*sr),.36*exp(-t*.62)*(rnd()<.5?-1:1)*(.6+.8*rnd())]);t+=.12+.62*rnd()}
   const dry=Float32Array.from(y);let e=0;const dull=1-exp(-2*PI*950/sr)
   for(let i=0;i<n;i++){let v=0;for(const [at,g] of taps)if(i>=at)v+=g*dry[i-at];e+=dull*(v-e);y[i]+=e}
   let a=0,b=0,h=0;const hp=1-exp(-2*PI*26/sr)
   for(let i=0;i<n;i++){
    const r=near+C*i/sr*.8,f=min(6400,max(210,4300*pow(600/r,.78))),k=1-exp(-2*PI*f/sr)
    a+=k*(y[i]-a);b+=k*(a-b);h+=hp*(b-h);y[i]=(b-h)*min(1,(n-1-i)/(.9*sr),i/(ground&&d<2500?.0006*sr:.05*sr)+.02)
   }
  }
  // As loud as its distance allows: the strongest half second counts.
  const w=floor(.4*sr);let sum=0,top=0;for(let i=0;i<n;i++){sum+=pair[0][i]**2+pair[1][i]**2;if(i>=w)sum-=pair[0][i-w]**2+pair[1][i-w]**2;top=max(top,sum/w/2)}
  const want=min(.27,.25*pow(700/max(350,d),.62))*(.75+.25*power)*(ground?1:.7),k=want/sqrt(top+1e-20)
  for(const y of pair)for(let i=0;i<n;i++){const v=y[i]*k,q=abs(v);y[i]=q>.55?Math.sign(v)*(.55+.4*Math.tanh((q-.55)/.4)):v}
  return pair
 }
 // What the tyres do to the road, at ten metres a second. The scene plays it faster and slower.
 //   asphalt  the hum of the tread and fine grain, highest part near 900 Hz
 //   paver    blocks: a joint every 20 cm, never quite regular
 //   gravel   small stones that crack, roll and hit the wheel arches
 //   grass    stalks and soft earth, snow: packed crystals, wet: water thrown up by the tread
 //   rustle   leaves in the wind, no hiss: every leaf for itself
 //   scrub    rubber that begins to slide and does not squeal yet
 const ROAD={
  asphalt:{wash:[210,1150,1],low:.5,grains:[90,700,1700,.8,.25]},
  paver:{wash:[170,900,.8],low:.8,beat:50,grains:[60,600,1500,1,.25]},
  gravel:{wash:[260,1700,.35],low:.35,grains:[1500,750,3900,.9,1]},
  grass:{wash:[120,900,.9],low:.6,grains:[420,500,2300,1,.3]},
  snow:{wash:[160,800,.7],low:.4,grains:[1900,450,2100,1.3,.8]},
  wet:{wash:[900,4300,1],low:0,grains:[1300,1500,4200,.5,.45]},
  rustle:{wash:[700,3000,.45],low:0,grains:[2300,1200,4300,.8,.8]},
  scrub:{wash:[230,980,1],low:.3,beat:74,grains:[260,420,1300,1.6,.6]}}
 function road(sr,kind='asphalt',seconds=7.3,seed=3){
  const R=ROAD[kind]||ROAD.asphalt,n=floor(sr*seconds),rnd=random(seed*53+kind.length*101+kind.charCodeAt(0)),x=level(band(n,rnd,R.wash[0],R.wash[1],sr),R.wash[2])
  if(R.low){const l=level(band(n,rnd,38,150,sr),R.low);for(let i=0;i<n;i++)x[i]+=l[i]}
  if(R.beat){
   // A joint after the other, for the front and then for the rear wheel.
   const beats=round(R.beat*seconds),e=new Float32Array(n);for(let k=0;k<beats;k++){const at=(k+(rnd()-.5)*.5)/beats*n,g=.5+rnd();for(let i=0;i<.012*sr;i++)e[((floor(at)+i)%n+n)%n]+=g*exp(-i/(.0035*sr))*min(1,i/(.0008*sr))}
   for(let i=0;i<n;i++)x[i]*=.55+.9*e[i]
  }
  const [rate,lo,hi,len,force]=R.grains,count=round(rate*seconds)
  for(let k=0;k<count;k++){
   const f=lo*pow(hi/lo,rnd()),l=len*(.5+rnd())*sr/1000,v=2*PI*f/sr,r=exp(-1/l),A=2*r*cos(v),B=r*r,g=force*min(8,pow(rnd()+.01,-.45))*sin(v)*2.4,at=floor(rnd()*n);let p=0,q=0
   for(let i=0,j=at;i<l*6;i++,j++){if(j>=n)j-=n;const o=(i<l*.6+2?(rnd()*2-1)*g:0)+A*p-B*q;q=p;p=o;x[j]+=o}
  }
  level(x,.07);for(let i=0;i<n;i++){const v=abs(x[i]);if(v>.4)x[i]=Math.sign(x[i])*(.4+.2*Math.tanh((v-.4)/.2))}
  let m=0;for(const v of x)m+=v/n;for(let i=0;i<n;i++)x[i]-=m
  return x
 }
 // A bubble's pitch rises as it collapses. Wrap the whole tail over the
 // boundary to keep both the jet and the surface ripple seamless.
 function water(sr,basin=false){
  const rnd=random(basin?811:991),seconds=basin?7.3:5.9,n=round(sr*seconds)
  const x=level(band(n,rnd,basin?300:570,basin?2450:3200,sr),basin?.035:.018)
  for(let i=0;i<n;i++)x[i]*=.82+.12*sin(6*PI*i/n)+.06*sin(22*PI*i/n)
  for(let k=0;k<seconds*(basin?730:245);k++){
   const at=floor(n*rnd()),size=rnd(),hz=(basin?370:670)*pow(5,1-size)
   const decay=sr*(.0017+.007*size*size),phase=2*PI*hz/sr
   const force=(.02+.12*rnd()**3)*(1-.5*size)
   for(let j=0;j<decay*5;j++){
    const t=j/decay
    x[(at+j)%n]+=force*min(1,t*9)*exp(-t)*sin(phase*j*(1+.045*t))
   }
  }
  return level(x,.066)
 }
 return {shower,thunder,road,water,GROUND,ROAD}
}
export const {shower,thunder,road,water,GROUND,ROAD}=skyShop()
export const SURFACES=Object.keys(GROUND)
