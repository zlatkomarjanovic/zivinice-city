// What the town does at which hour: traffic, parking, people at the busy places, and at Bingo
// shoppers by day and the car meet after dark. One table for traffic, meet, people and sound,
// so that never two of them have another idea of the evening. Pure numbers, no three.
//
// All curves are estimates of an ordinary weekday, nobody counted. Known: the opening hours that
// BTC Živinice and its market show the public end in the evening, and the car meet on this lot
// is the owner's wish for the time after dark.
import {crowdPlaces} from './parking.js'
const {max,min,abs,floor}=Math
const smooth=(a,b,x)=>{const t=max(0,min(1,(x-a)/(b-a)));return t*t*(3-2*t)}
// Straight lines between [hour,value], around midnight as well.
export const curve=points=>h=>{
 h=((h%24)+24)%24
 let a=points.at(-1),b=points[0],from=a[0]-24,to=b[0]
 for(let i=0;i<points.length;i++)if(points[i][0]<=h){a=points[i];b=points[(i+1)%points.length];from=a[0];to=b[0]+(i+1===points.length?24:0)}
 return a[1]+(b[1]-a[1])*(to>from?(h-from)/(to-from):0)
}
// Cars on the streets, 1 is an ordinary hour of the day.
export const flow=curve([[0,.22],[2,.12],[4.5,.12],[6,.6],[7.2,1.3],[8.5,1.1],[11,1],[14.5,1.15],[15.6,1.4],[17,1.2],[19.5,.9],[21.5,.55],[23,.32]])
// Taken share of the bays and how often somebody comes to park, by lot.
const parkedShare={
 bingo:curve([[0,.12],[6,.05],[8,.35],[10,.8],[13,.75],[16,1],[19,.95],[21,.5],[22,.3]]),
 square:curve([[0,.15],[6,.15],[7.5,.7],[9,1],[14,1],[16.5,.7],[20,.6],[22.5,.3]]),
 omega:curve([[0,.9],[6.5,.85],[8.5,.45],[14,.45],[17,.8],[21,.95]]),
 school:curve([[0,0],[6.6,0],[7.2,1],[8.3,.7],[10,.25],[12,.8],[13.6,1],[15,.5],[18,.5],[19.2,0]])
}
export const parkingRate=(place,h)=>(parkedShare[place]||flow)(h)
// Groups of shoppers on the lot of Bingo, 0 to 1. They stop when the car meet begins.
export const shoppers=curve([[0,0],[7.4,0],[8.5,.4],[10.5,.85],[13,.7],[16,1],[18.5,1],[20.5,.5],[22,.06],[22.3,0]])
// The meet: when it is dark and the evening is not over. night: 0 day to 1 night, from the sun.
export const MEET={cars:5,spectators:30,last:1.5,from:.55,to:.8}
export function meet(h,night){
 h=((h%24)+24)%24
 const late=h<12?1-smooth(MEET.last-.4,MEET.last,h):smooth(18,19.5,h)
 return smooth(MEET.from,MEET.to,night)*late
}
// Density of people by place and hour, 0 to 1, for the sound of a crowd and for team people.
const places={
 bingo:(h,n)=>max(shoppers(h)*.7,meet(h,n)),
 school:curve([[0,0],[7,.1],[7.7,1],[8.3,.3],[10,.7],[10.4,.3],[13,1],[14,.4],[17,.3],[19.2,.1],[20,0]]),
 square:curve([[0,.08],[5,.02],[7.5,.35],[10,.7],[13,.6],[17,.8],[20,1],[22.5,.45]]),
 market:curve([[0,0],[5.5,.05],[7.5,.7],[10,1],[13,.7],[15.5,.15],[16,0]]),
 park:curve([[0,.03],[6,.03],[9,.35],[13,.45],[18,.9],[20.5,.7],[23,.12]])
}
export const crowdNames=Object.keys(places)
export const crowd=(place,h,night=h<6||h>20?1:0)=>places[place]?places[place](h,night):0
export {crowdPlaces}

// Something that is there or not, for each of n members in turn. A member changes only while
// nobody sees it, or together with the sky when the clock of the game is moved by hand.
// Nobody is ever twice there: a member has one state and one place.
export function presence(n,{order=i=>i,first=.06}={}){
 const on=new Uint8Array(n);let hour=null,moved=0,wait=0
 return {on,
  count:()=>on.reduce((a,b)=>a+b,0),
  // share 0 to 1, seen(i) whether the place of member i is in the picture.
  step(dt,h,share,seen=()=>false,change=()=>{}){
   if(hour===null)moved=9
   else{const d=abs(h-hour)%24;if(min(d,24-d)>.12)moved=4}
   const start=hour===null
   hour=h;moved=max(0,moved-dt);wait-=dt
   for(let i=0;i<n;i++){
    const want=share>first&&(order(i)+.5)/n<=share?1:0
    if(want===on[i])continue
    if(!start&&!(moved>0)&&seen(i))continue
    // One after the other, not all in one picture.
    if(!start&&wait>0)break
    on[i]=want;change(i,!!want);wait=moved>0?.07:.6
   }
  }}
}
