// How far the car turns when a direction is held, by the numbers: turning circle, time for a right
// angle, grip by ground and weather, trail braking, handbrake turns, a drift that can be held.
// Real cars reach 0.8 to 1.0 g and a kerb circle of 10 to 12 m. The game holds a sixth more at town
// speed and nothing extra on the open road: there a held key pushes over the limit of the tyres.
import assert from 'node:assert/strict'
import {createCar,groundGrip,bite} from './car-physics.js'
import {specOf} from './car-specs.js'
import {slide,go} from './driver-keys.mjs'
const {abs,PI}=Math,H=1/120
function circle(model,kmh,surface,assist=2){
 const c=createCar({spec:specOf(model),surface}),goal=kmh/3.6;c.assist=assist;c.u=c.speed=goal
 let turned=0,time=0,first=0,way=0,yaw=0,slip=0
 for(let i=0;i<600;i++){
  const y=c.yaw;c.step(H,Math.max(0,Math.min(1,(goal-c.speed)*.8+.1)),1);time+=H
  if(!first&&c.yaw>.35)first=time;if(!turned&&c.yaw>PI/2)turned=time
  if(i>240&&i<=480){way+=c.speed*H;yaw+=c.yaw-y;slip=Math.max(slip,abs(c.slip))}
 }
 return {radius:way/yaw,turned,first,slip,speed:c.speed*3.6}
}
//         radius in m from .. to, for a held key at 20, 40, 60, 90, 130 km/h
const WANT={e46:[[3.8,5.2],[9,12],[21,28],[50,66],[100,135]],golf4:[[3.8,5.2],[9.5,13],[24,31],[58,74],[112,145]],q7:[[3.8,5.2],[10,14],[25,33],[56,76],[112,148]],van:[[3.8,5.2],[9.4,16.5],[21,36],[62,82],[120,165]],bus:[[3.8,5.2],[13,18],[27,37],[66,92],[150,250]]}
for(const [model,ranges] of Object.entries(WANT)){
 const line=[];let last=0
 ;[20,40,60,90,130].forEach((v,k)=>{
  const q=circle(model,v);line.push(v+' km/h '+q.radius.toFixed(1)+' m')
  assert(q.radius>=ranges[k][0]&&q.radius<=ranges[k][1],model+' '+v+' km/h turns with '+q.radius.toFixed(1)+' m')
  assert(q.radius>last);last=q.radius
  if(v>=40)assert(q.slip<.2,model+' '+v+' stays under control, slip '+q.slip)
  if(v===40&&model!=='bus')assert(q.turned<2.4&&q.first<.72,model+' answers at once '+q.first+' '+q.turned)
 })
 console.log('       '+model.padEnd(6)+line.join('  '))
}
assert(bite(10)>1.15&&bite(10)<1.3&&bite(40)<1)
// Ground and weather: dry, wet and snowy asphalt, gravel, grass, each with less than the last.
{
 const on=(kind,wet=0,snow=0)=>circle('golf4',50,()=>groundGrip(kind,wet,snow),1).radius
 const dry=on('asphalt'),wet=on('asphalt',1),gravel=on('gravel'),grass=on('grass'),mud=on('grass',1),snow=on('asphalt',0,1)
 assert(dry<wet&&wet<gravel&&gravel<grass&&grass<mud&&dry*1.9<snow,[dry,wet,gravel,grass,mud,snow].map(v=>v.toFixed(1)).join(' '))
 const stop=(kind,w,s)=>{const c=createCar({spec:specOf('golf4'),surface:()=>groundGrip(kind,w,s)});c.u=c.speed=100/3.6;for(let i=0;i<2400&&c.speed>.05;i++)c.step(H,-1);return -c.z}
 const a=stop('asphalt',0,0),b=stop('asphalt',1,0),d=stop('asphalt',0,1);assert(b>a*1.2&&b<a*1.5&&d>a*1.75,'stops in '+[a,b,d])
 console.log('       50 km/h: dry '+dry.toFixed(0)+' m, wet '+wet.toFixed(0)+', gravel '+gravel.toFixed(0)+', grass '+grass.toFixed(0)+', wet grass '+mud.toFixed(0)+', snow '+snow.toFixed(0)+'. 100 to 0: '+a.toFixed(0)+', '+b.toFixed(0)+', '+d.toFixed(0)+' m')
}
// Braking into a bend: the car still turns in, slows down, and does not spin.
{
 const c=createCar({spec:specOf('e46')});c.u=c.speed=80/3.6;for(let i=0;i<120;i++)c.step(H,-.55,1)
 assert(c.yaw>.4&&c.speed<17&&abs(c.slip)<.55,'trail braking '+c.yaw+' '+c.speed+' '+c.slip)
}
// Handbrake at 50 km/h: more than a right angle within two seconds.
{
 const c=createCar({spec:specOf('golf4')});c.u=c.speed=50/3.6;for(let i=0;i<240;i++)c.step(H,0,1,i<130)
 assert(c.yaw>1.4,'handbrake turn '+c.yaw)
}
// A drift is held for four seconds, but only by a driver who watches the angle, steers against it
// and stays on the power. Without the wheel or without the power it is over.
{
 const enter=assist=>{const c=createCar({spec:specOf('e46')});c.assist=assist;c.u=c.speed=17;return go(c,.5,(c,t)=>[0,1,t>.1])}
 const c=enter(1);let low=9,high=0,against=0;go(c,4.8,slide(.42),(c,t)=>{if(t>1.3){low=Math.min(low,-c.slip);high=Math.max(high,-c.slip);if(c.steer<-.05)against+=H}})
 assert(low>.12&&high<.6&&c.speed>7&&against>2,'drift '+low+' '+high+' wheel against it '+against)
 const lift=go(enter(1),1.4,()=>[0,0]);assert(abs(lift.slip)<.08&&!lift.drifting,'power off: '+lift.slip)
 let most=0;go(enter(0),2.5,()=>[1,1],c=>{most=Math.max(most,abs(c.slip))});assert(most>1.1,'key held in without help ends in a spin: '+most)
 console.log('       drift in an E46: '+(low*57.3).toFixed(0)+' to '+(high*57.3).toFixed(0)+' degrees for 4 s at '+(c.speed*3.6).toFixed(0)+' km/h, wheel turned against it '+against.toFixed(1)+' s. No countersteer and no help: '+(most*57.3).toFixed(0)+' degrees')
}
// The view turns into the bend before the car points there.
{const c=createCar({spec:specOf('e46')});c.u=c.speed=16;for(let i=0;i<120;i++)c.step(H,.3,1);assert(c.cameraYaw>c.yaw-.12)}
console.log('PASS steering: held keys turn tighter than a road car at town speed, calm at 130, grip by ground and weather')
