// Writes yard-spots-data.js: the places for people in the gardens and the cars on the drives, worked out
// from the same plan that draws the yards (yard-plan.js). Run again after houses, streets or the plan change:
//   node yard-spots.mjs
import {writeFileSync} from 'node:fs'
import {full,SOURCE} from './geo-state.mjs'
import {join} from 'node:path'
const world=await full(),D=world.D||world.city?.D,plan=D.yardPlan
if(!plan)throw Error('yard-spots: no plan, dressHomes did not run')
const ACTS=['hang','dig','chop','grill','sweep','sit','washcar','play'],r1=v=>Math.round(v*10)/10,out=[],cars=[],beds=[],vines=[],count={}
for(const i of plan.sites){
 const y=plan.yard(i)
 for(const s of y.spots){const a=ACTS.indexOf(s.act);if(a<0)throw Error('yard-spots: '+s.act);count[s.act]=(count[s.act]||0)+1;out.push([s.x,s.z,s.yaw,a])}
 for(const c of y.cars)cars.push(c)
 beds.push(...y.beds);vines.push(...y.vines)
}
// Six bytes each: x and z in steps of 0.2 m from -4000,-3000, yaw in 255 steps, the act.
const b=new Uint8Array(out.length*6)
out.forEach(([x,z,yaw,a],i)=>{const X=Math.round((x+4000)*5),Z=Math.round((z+3000)*5);b.set([X&255,X>>8,Z&255,Z>>8,Math.round(((yaw/2/Math.PI)%1+1)%1*255),a],i*6)})
// Real cars cost time, so only the drives nearest to the centre get one.
cars.sort((a,b)=>Math.hypot(a[0],a[1]+250)-Math.hypot(b[0],b[1]+250))
// What grows: place in steps of 1/8 m, turn in 2 bytes, columns and rows, three bits for the crop of each row.
const at=(o,i,x,z,yaw)=>{const X=Math.round((x+4000)*8),Z=Math.round((z+3000)*8),t=Math.round(((yaw/2/Math.PI)%1+1)%1*65535);o.set([X&255,X>>8,Z&255,Z>>8,t&255,t>>8],i)}
const g=new Uint8Array(beds.length*10),v=new Uint8Array(vines.length*6)
beds.forEach((q,i)=>{at(g,i*10,q.x,q.z,q.yaw);const c=q.rows.reduce((a,k,n)=>a|k<<n*3,0);g.set([q.m<<4|q.rows.length,c&255,c>>8&255,c>>16],i*10+6)})
vines.forEach((q,i)=>at(v,i*6,...q))
writeFileSync(join(SOURCE,'yard-spots-data.js'),`// Written by yard-spots.mjs, do not edit.
const ACTS=${JSON.stringify(ACTS)},DATA='${Buffer.from(b).toString('base64')}'
export function yardSpots(){const b=Uint8Array.from(atob(DATA),c=>c.charCodeAt(0)),out=[];for(let i=0;i<b.length;i+=6)out.push({x:(b[i]|b[i+1]<<8)/5-4000,z:(b[i+2]|b[i+3]<<8)/5-3000,yaw:b[i+4]/255*2*Math.PI,act:ACTS[b[i+5]]});return out}
export const yardBeds='${Buffer.from(g).toString('base64')}',yardVines='${Buffer.from(v).toString('base64')}'
export const yardCars=${JSON.stringify(cars.slice(0,180).map(c=>[r1(c[0]),r1(c[1]),Math.round(c[2]*1000)/1000]))}
`)
console.log(beds.length,'gardens',vines.length,'vines',out.length,'places',JSON.stringify(count),cars.length,'cars on drives,',Math.min(180,cars.length),'written')
process.exit(0)
