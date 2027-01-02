import {breakShop,slide} from './sound-break.js'
import {engine,starter,crackle,blowoff,whistle,grind,crash,thump,clunk,motorShop} from './engine-sound.js'
import {shower,thunder,road,water,skyShop} from './sound-weather.js'
// Sounds that are computed instead of recorded: wind, steps, horn, siren, crossing bell and
// the echo of rooms, and with the shops of other files engines, rain, thunder, tyres and doors. Every function returns plain
// Float32Arrays. Loops close on themselves because all writing wraps around.
//
// All of it lives in one closed function: the game sends its text to a worker, so that
// the picture does not stop while a sound is computed (cook below). Nothing from
// outside may be used in it.
export function kitchen(){
 const random=seed=>()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
 const {sin,exp,PI,sqrt,floor,max,abs}=Math
 const level=(x,rms)=>{let s=0;for(const v of x)s+=v*v;const k=rms/sqrt(s/x.length+1e-12);for(let i=0;i<x.length;i++)x[i]*=k;return x}
 // One pole filters run twice over the ring, so the end fits the start.
 function ring(x,f){for(let lap=0;lap<2;lap++)for(let i=0;i<x.length;i++)x[i]=f(x[i],i,lap);return x}
 function noise(sr,seconds,seed,colour='white'){
  const n=floor(sr*seconds),rnd=random(seed),src=new Float32Array(n),out=new Float32Array(n)
  for(let i=0;i<n;i++)src[i]=rnd()*2-1
  let a=0,b=0,c=0
  for(let lap=0;lap<2;lap++)for(let i=0;i<n;i++){
   const w=src[i]
   if(colour==='white')out[i]=w
   else if(colour==='pink'){a=.99765*a+w*.099046;b=.963*b+w*.2965164;c=.57*c+w*1.0526913;out[i]=a+b+c+w*.1848}
   else{a=a*.9965+w*.06;out[i]=a}
  }
  return level(out,.07)
 }
 // Steps of a sports shoe, one after the other in slots of SLOT seconds, no two alike.
 // What a foot does: the heel or the ball lands (a short push into the ground that the
 // sole and the ground answer dully), the rubber taps, the rest of the sole follows, and
 // the toes push off with a light scrape. On loose ground every bit of it is made of many
 // small grains that give way, as many as the weight at that moment presses.
 //   body   strength of the dull part and its two pitches
 //   tap    noise of the sole: strength, lowest and highest pitch, seconds it lasts
 //   grit   grains per second under full weight, their pitch range, strength, length
 //   hush   strength and pitch range of the even rustle (snow, grass, water)
 const GROUND={
  stone:{body:[1,92,215],tap:[.62,260,1500,.0095],grit:[380,2100,6800,.032,.0011],hush:[.035,1300,5000]},
  wet:{body:[.85,88,205],tap:[.62,260,1700,.012],grit:[420,1300,5600,.04,.0024],hush:[.085,1100,5200]},
  wood:{body:[1.35,118,262],tap:[.45,240,1100,.013],grit:[60,1800,4200,.03,.0012],hush:[.02,900,3000]},
  grass:{body:[.62,74,150],tap:[.24,160,700,.014],grit:[300,1300,4800,.024,.0016],hush:[.1,700,3600]},
  gravel:{body:[.5,84,180],tap:[.16,400,2000,.01],grit:[1900,800,5200,.12,.0021],hush:[.06,800,4200]},
  snow:{body:[.42,70,140],tap:[.05,250,900,.02],grit:[2600,700,4200,.1,.0026],hush:[.26,500,3600]}}
 function steps(sr,ground='stone',run=0,count=10,seed=41,SLOT=.5){
  const g=GROUND[ground]||GROUND.stone,rnd=random(seed+(run?500:0)+ground.length*7),n=floor(sr*SLOT),x=new Float32Array(n*count),vary=k=>1+(rnd()*2-1)*k
  // A band of noise: one pole up, one pole down, twice each.
  const band=(src,lo,hi)=>{const a=1-exp(-2*PI*lo/sr),b=1-exp(-2*PI*hi/sr);let p=0,q=0,r=0,t=0;return src.map(v=>{p+=a*(v-p);v-=p;q+=a*(v-q);v-=q;r+=b*(v-r);t+=b*(r-t);return t})}
  // The answer of the ground to a push: two broad, quickly dying tones.
  // What is heard is how fast the push changes, not the push itself.
  const answer=(push,f,ring,force)=>{const k=exp(-1/(ring*sr)),a=2*k*Math.cos(2*PI*f/sr),b=k*k;let p=0,q=0,o=0,top=1e-9;const y=push.map(v=>{const y=v-o+a*p-b*q;o=v;q=p;p=y;top=max(top,abs(y));return y});for(let i=0;i<n;i++)y[i]*=force/top;return y}
  for(let s=0;s<count;s++){
   const y=new Float32Array(n),load=new Float32Array(n)
   // Contacts: when, how hard, how long the push lasts. Then the toes leave the ground.
   const hits=run?[[.004,1,.013*vary(.16)],[.004+.03*vary(.3),.42*vary(.3),.019]]
    :[[.004,.8*vary(.12),.017*vary(.18)],[.004+.112*vary(.16),.36*vary(.25),.026]]
   const off=run?.19*vary(.12):.33*vary(.1),stand=off+.03,lean=vary(.09)
   for(let i=0;i<n;i++){const t=i/sr;if(t<stand)load[i]=run?sin(PI*Math.min(1,t/stand))**.8*.9:(.55+.45*Math.cos(4*PI*t/stand+PI)*-1)*sin(PI*t/stand)**.4*.62}
   for(const [when,force,width] of hits){
    const at=floor(when*sr),m=floor(width*sr),push=new Float32Array(n)
    for(let i=0;i<m&&at+i<n;i++){push[at+i]=force*sin(PI*i/m)**2;load[at+i]+=force*1.7*sin(PI*i/m)}
    for(let i=0;i<m*3&&at+m+i<n;i++)load[at+m+i]+=force*.5*exp(-i/m)
    const low=answer(push,g.body[1]*lean*vary(.05),run?.013:.016,force),high=answer(push,g.body[2]*lean*vary(.08),run?.0052:.0068,force)
    // Nobody hears the lowest part of it out of doors.
    const dull=band(low.map((v,i)=>v*.4+high[i]*.55),run?125:140,900)
    const long=g.tap[3]*vary(.25)*(run?1:1.25),raw=new Float32Array(n)
    for(let i=0;at+i<n&&i<long*sr*7;i++)raw[at+i]=(rnd()*2-1)*exp(-i/(long*sr))*Math.min(1,i/(.0016*sr))
    const tap=band(raw,g.tap[1]*vary(.12),g.tap[2]*vary(.14))
    for(let i=0;i<n;i++)y[i]+=g.body[0]*dull[i]+tap[i]*force*g.tap[0]*2.3
   }
   // The scrape of the toes: short, bright, much softer than the landing.
   const from=floor((off-.045)*sr),len=floor(.075*sr)
   for(let i=0;i<len&&from+i<n;i++)load[from+i]+=(run?.24:.2)*sin(PI*i/len)
   const [many,lo,hi,strong,ring]=g.grit
   // Steps of a grain follow each other at random, more of them under more weight.
   for(let i=0;i<n-8;i++)if(rnd()<many*load[i]/sr){
    const f=lo*(hi/lo)**rnd(),a=strong*(.12+rnd()**4*2.4)*Math.min(1.2,.35+load[i]),w=2*PI*f/sr,k=exp(-1/(ring*vary(.5)*sr)),c=2*k*Math.cos(w),d=k*k
    let p=0,q=a*k*sin(w);for(let j=i+1;j<n&&j<i+ring*sr*6;j++){y[j]+=q;const v=c*q-d*p;p=q;q=v}
   }
   const [soft,l2,h2]=g.hush
   let follow=0;const raw=new Float32Array(n);for(let i=0;i<n;i++){follow+=(load[i]-follow)*(1-exp(-1/(.006*sr)));raw[i]=(rnd()*2-1)*follow}
   const rustle=band(raw,l2,h2);for(let i=0;i<n;i++)y[i]+=rustle[i]*soft*1.5
   // Equal strength for all but a little, soft ends.
   let e=0;const w=floor(.05*sr);for(let i=0,sum=0;i<n;i++){sum+=y[i]*y[i];if(i>=w)sum-=y[i-w]*y[i-w];e=max(e,sum/w)}
   const k=.16*vary(.13)/sqrt(e+1e-12),fade=floor(.03*sr)
   for(let i=0;i<n;i++)x[s*n+i]=y[i]*k*Math.min(1,(n-1-i)/fade)
  }
  let top=0;for(const v of x)top=max(top,abs(v));if(top>.95)for(let i=0;i<x.length;i++)x[i]*=.95/top
  return x
 }
 // Two disc horns a third apart, as on most cars.
 function horn(sr,seconds=.7,low=415,high=512){
  const n=floor(sr*seconds),x=new Float32Array(n)
  for(let i=0;i<n;i++){
   const t=i/sr,e=Math.min(1,t/.018,(seconds-t)/.05);let v=0
   for(const f of [low,high])for(let h=1;h<=11;h++)v+=sin(2*PI*f*h*t+h*h*.7)*(h===1?.55:h<=5?.9:2.6/h)*exp(-h*.13)
   x[i]=v*e
  }
  return level(x,.16)
 }
 // Rising and falling siren, one turn is one loop.
 function siren(sr,turn=4.2){
  const n=floor(sr*turn),x=new Float32Array(n);let ph=0
  const f=t=>{const u=t/turn;return 640+780*(u<.42?1-exp(-u*7.5):exp(-(u-.42)*4.6)*.957)}
  let sum=0;for(let i=0;i<n;i++)sum+=f(i/sr)/sr
  const fit=Math.round(sum)/sum
  for(let i=0;i<n;i++){ph+=2*PI*f(i/sr)*fit/sr;x[i]=sin(ph)+.42*sin(2*ph)+.33*sin(3*ph)+.12*sin(5*ph)}
  return level(x,.13)
 }
 function bell(sr){
  const n=floor(sr*.5),x=new Float32Array(n)
  for(let i=0;i<n;i++){const t=i/sr;x[i]=(sin(2*PI*1180*t)+.6*sin(2*PI*2710*t)+.35*sin(2*PI*4130*t))*exp(-t*13)*Math.min(1,t/.001)*Math.min(1,(.5-t)/.02)}
  return level(x,.07)
 }
 // Echo of a room as a stereo pair: some early walls, then a tail that darkens.
 const SPACE={street:[.55,.35,[.021,.037,.058]],passage:[.75,.55,[.007,.011,.016,.024]],garage:[1.7,.4,[.011,.019,.027,.041]],hall:[1.5,.22,[.019,.031,.046]],church:[2.3,.32,[.017,.029,.044,.061]]}
 function echo(sr,room,seed=17){
  const [time,bright,walls]=SPACE[room],n=floor(sr*time),pair=[]
  for(let ch=0;ch<2;ch++){
   const rnd=random(seed+ch*101+room.length),x=new Float32Array(n);let low=0
   for(let i=0;i<n;i++){const t=i/n,k=max(.03,bright*(1-t*.85));low+=k*((rnd()*2-1)-low);x[i]=low*exp(-6.9*t)*Math.min(1,i/(sr*.012))/sqrt(k)}
   for(const [j,w] of walls.entries()){const at=floor(sr*w*(1+.07*ch*(j%2?1:-1)));if(at<n)x[at]+=.9/(j+1)}
   let e=0;for(const v of x)e+=v*v;const k=1/sqrt(e);for(let i=0;i<n;i++)x[i]*=k
   pair.push(x)
  }
  return pair
 }
 return {noise,steps,horn,siren,bell,echo}
}
export const {noise,steps,horn,siren,bell,echo}=kitchen()
// Engines and crashes, the weather and doors have shops of their own.
export {engine,starter,crackle,blowoff,whistle,grind,crash,thump,clunk,motorShop,shower,thunder,road,water,skyShop,slide}
// cook('shower',[32000,'leaves',1]) answers with the samples, computed beside the page. Null when the
// browser gives no worker: then the engine computes on the page as before.
export function worker(){
 let w=null,ids=0;const open=new Map()
 try{
  const url=URL.createObjectURL(new Blob([`const s={...(${kitchen})(),...(${motorShop})(),...(${skyShop})(),...(${breakShop})()};onmessage=({data:[id,name,args]})=>{const r=s[name](...args);postMessage([id,r],[].concat(r).map(x=>x.buffer))}`],{type:'text/javascript'}))
  w=new Worker(url);URL.revokeObjectURL(url)
 }catch{return null}
 const cook=(name,args)=>new Promise((ok,no)=>{if(!w)return no(Error('no worker'));open.set(++ids,[ok,no]);w.postMessage([ids,name,args])})
 w.onmessage=({data:[id,r]})=>{open.get(id)?.[0](r);open.delete(id)}
 w.onerror=e=>{e.preventDefault?.();w.terminate();w=null;for(const [,no] of open.values())no(Error('worker'));open.clear()}
 cook.close=()=>{w?.terminate();w=null}
 return cook
}
