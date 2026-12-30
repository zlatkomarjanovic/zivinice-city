// The automatic door of a shop, made from noise and a hum. No recording.
// All of it lives in one closed function, because its text goes to the worker of
// sound-synth.js. Nothing from outside may be used in it.
export function breakShop(){
 const {sin,exp,PI,min,max}=Math
 const noise=seed=>{let h=seed*2654435761|0||1;return ()=>{h^=h<<13;h^=h>>>17;h^=h<<5;return (h>>>0)/2147483648-1}}
 // The automatic door of a shop: the belt runs up, the leaves glide, the stop at the end.
 function slide(rate,open=1,seed=5){
  const n=Math.round(1.15*rate),out=new Float32Array(n),r=noise(seed);let a=0,b=0,p=0
  for(let i=0;i<n;i++){
   const t=i/rate,run=min(1,t/.12)*min(1,max(0,(.98-t)/.14)),w=r()
   a+=(w-a)*.22;b+=(a-b)*.05;p+=2*PI*(open?96+38*min(1,t/.25):128-30*min(1,t/.8))/rate
   out[i]=run*((a-b)*.5+.1*sin(p)+.045*sin(p*3.02)+.02*sin(p*7.1))+(t>.96?w*.5*exp(-(t-.96)*90)+.35*sin(2*PI*88*(t-.96))*exp(-(t-.96)*42):0)
  }
  return out
 }
 return {slide}
}
export const {slide}=breakShop()
