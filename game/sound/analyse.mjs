// What the ear would complain about, in numbers. For the tests and measuring scripts of the sound.
const {PI,sin,cos,log10,sqrt,abs,max,min,floor,round}=Math
export const rms=(x,a=0,b=x.length)=>{let s=0;for(let i=a;i<b;i++)s+=x[i]*x[i];return sqrt(s/(b-a)+1e-20)}
export const dB=v=>20*log10(v+1e-12)
export function fft(re,im){
 const n=re.length
 for(let i=1,j=0;i<n;i++){let b=n>>1;for(;j&b;b>>=1)j^=b;j^=b;if(i<j){[re[i],re[j]]=[re[j],re[i]];[im[i],im[j]]=[im[j],im[i]]}}
 for(let len=2;len<=n;len<<=1){
  const h=len>>1,wr=cos(-2*PI/len),wi=sin(-2*PI/len)
  for(let i=0;i<n;i+=len){let c=1,s=0;for(let k=0;k<h;k++){const p=i+k,q=p+h,a=re[q]*c-im[q]*s,b=re[q]*s+im[q]*c;re[q]=re[p]-a;im[q]=im[p]-b;re[p]+=a;im[p]+=b;const t=c*wr-s*wi;s=c*wi+s*wr;c=t}}
 }
}
// Mean power spectrum (Welch, Hann). p[i] is the power in the line at i*step Hz.
export function spectrum(x,sr,size=8192){
 const p=new Float64Array(size/2),w=Float64Array.from({length:size},(_,i)=>.5-.5*cos(2*PI*i/size));let k=0
 for(let at=0;at+size<=x.length;at+=size>>1){const re=new Float64Array(size),im=new Float64Array(size);for(let i=0;i<size;i++)re[i]=x[at+i]*w[i];fft(re,im);for(let i=0;i<size/2;i++)p[i]+=re[i]**2+im[i]**2;k++}
 const c=1/(k||1)/(size*size*.375)*2;for(let i=0;i<size/2;i++)p[i]*=c
 return {p,step:sr/size}
}
export const BANDS=[31.5,40,50,63,80,100,125,160,200,250,315,400,500,630,800,1000,1250,1600,2000,2500,3150,4000,5000,6300,8000,10000,12500]
export const power=({p,step},lo,hi)=>{let s=0;for(let i=max(1,Math.ceil(lo/step));i<p.length&&i*step<hi;i++)s+=p[i];return s}
// Third octaves in dB, against the whole.
export function thirds(x,sr){const s=spectrum(x,sr),all=power(s,20,sr/2);return BANDS.filter(f=>f*1.13<sr/2).map(f=>10*log10(power(s,f*.8909,f*1.1225)/all+1e-12))}
// Middle of the spectrum by energy: how bright it is.
export function centre(x,sr){const s=spectrum(x,sr);let a=0,b=0;for(let i=1;i<s.p.length;i++){a+=s.p[i]*i*s.step;b+=s.p[i]}return a/b}
// The strongest single tone above lo Hz: dB over its surroundings (a third octave each side), and
// dB against the whole sound. A tone that sticks out by much and is loud enough is shrill.
export function shrill(x,sr,lo=6000){
 const s=spectrum(x,sr,4096),all=power(s,20,sr/2);let best={over:-99,level:-99,at:0}
 for(let i=Math.ceil(lo/s.step);i<s.p.length-4;i++){
  const peak=s.p[i]+s.p[i-1]+s.p[i+1],w=round(i*.12);let around=0,n=0
  for(let j=max(1,i-w);j<min(s.p.length,i+w);j++)if(abs(j-i)>3){around+=s.p[j];n++}
  const over=10*log10(peak/3/(around/n+1e-20)+1e-12),level=10*log10(peak/all+1e-12);if(over>best.over)best={over,level,at:i*s.step}
 }
 return best
}
// A loop that clicks: the step from its end to its start against the usual steps, and the level
// of what is above 2 kHz in the 6 ms around the seam against the rest.
export function seam(x,sr){
 let sum=0;for(let i=1;i<x.length;i++)sum+=(x[i]-x[i-1])**2
 const usual=sqrt(sum/x.length),step=abs(x[0]-x.at(-1))/usual,n=round(.003*sr),y=new Float32Array(x.length);let l=0
 for(let i=0;i<x.length;i++){l+=.33*(x[i]-l);y[i]=x[i]-l}
 let s=0;for(let i=-n;i<n;i++)s+=((i<0?x.at(i)-x.at(i-1):i?x[i]-x[i-1]:x[0]-x.at(-1)))**2
 return {step,burst:sqrt(s/(2*n))/usual}
}
// How much the loudness swells slowly (periods of 2 to 20 s), dB from the 10th to the 90th
// part of it. Surf breathes by 8 dB and more.
export function swell(x,sr,win=1){const n=floor(sr*win*.5),v=[];for(let i=0;i+2*n<=x.length;i+=n)v.push(dB(rms(x,i,i+2*n)));v.sort((a,b)=>a-b);return v[floor(v.length*.9)]-v[floor(v.length*.1)]}
// Strength of one frequency (Goertzel), as rms.
export function tone(x,f,sr){const w=2*PI*f/sr,c=2*cos(w);let a=0,b=0;for(const v of x){const t=v+c*a-b;b=a;a=t}return sqrt(max(0,a*a+b*b-c*a*b))/x.length*sqrt(2)}
// Peak against mean in short windows: separate drops give a high value, hiss about 3.5.
export function crest(x,sr,win=.05){const n=floor(sr*win),v=[];for(let i=0;i+n<=x.length;i+=n){let p=0;for(let j=i;j<i+n;j++)p=max(p,abs(x[j]));v.push(p/rms(x,i,i+n))}v.sort((a,b)=>a-b);return v[v.length>>1]}
export function wav(file,chans,sr,fs){const n=chans[0].length,c=chans.length,b=Buffer.alloc(44+n*c*2);b.write('RIFF',0);b.writeUInt32LE(36+n*c*2,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(c,22);b.writeUInt32LE(sr,24);b.writeUInt32LE(sr*c*2,28);b.writeUInt16LE(c*2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n*c*2,40);for(let i=0;i<n;i++)for(let k=0;k<c;k++)b.writeInt16LE(round(max(-1,min(1,chans[k][i]))*32767),44+(i*c+k)*2);fs.writeFileSync(file,b)}
