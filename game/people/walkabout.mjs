// A person of the street alone on a floor, for tests and pictures: the real expression.js and
// forge-person.js at 60 pictures a second, without the game.
//   const w=await stage();const p=w.actor(id,'azra');w.run(p,seconds,(p,t,dt)=>{move p},(p,t)=>{look})
import * as T from 'three'
import {rigs} from './files.mjs'
import {poseLibrary,JOINTS,heightOf,breadthOf,standing,striding,advance,swap,strideRow,restRow,UNIT} from '../people-pose.js'
import {expression} from '../expression.js'
const LEG=[[28,29],[32,33]]
export function stage({floorAt=null}={}){
 const [doc]=rigs(),lib=poseLibrary(doc),scene=new T.Scene(),group=new T.Group();scene.add(group);scene.userData.floorAt=floorAt
 function actor(id,who='senad',more={}){
  const body=doc.people.find(p=>p.id===who)
  const a={id,x:0,y:0,z:0,turn:0,pace:0,gait:0,speed:1.3,distanceWalked:0,headAngle:0,known:'x',manner:'',activity:'',female:'fg'.includes(body.set),elder:body.age==='elder',child:body.role==='child',body,...more}
  const mesh=new T.Object3D();group.add(mesh)
  return {a,rig:lib.rigs[body.set],item:{mesh,skeleton:{boneMatrices:new Float32Array(JOINTS*16+16)},spec:{...body,lib:lib.rigs[body.set]},scale:heightOf(a),amount:0,talk:0,hear:0,gaze:0,bank:0,fresh:true,x:a.x,z:a.z},feet:[{},{}]}
 }
 // Same order of steps as street-people.js.
 function draw(p,t,dt,cx=40,cz=40){
  const {a,item,rig}=p,d=Math.hypot(a.x-item.x,a.z-item.z);item.x=a.x;item.z=a.z;a.distanceWalked+=d
  const way=advance(a,rig,item.scale,t)
  swap(a,'stepClip',way,t);swap(a,'restClip',standing(a,t),t)
  a.pace=a.gait=Math.min(1,d/dt/.6);item.amount=a.pace
  expression(item,a,t,dt,cx,cz);item.fresh=false
  return item.skeleton.boneMatrices
 }
 // The same person the way it was drawn until 26 December: baked rows only.
 function baked(p,t){
  const {a,rig}=p,row=a.gait>.5?strideRow(a,rig.clips,a.stepClip.now):restRow(a,rig.clips,a.restClip.now,t),r=Math.floor(row),f=row-r,m=rig.matrices,o=p.old||=new Float32Array(JOINTS*16)
  for(let j=0;j<JOINTS;j++)for(let k=0;k<12;k++)o[16*j+(k%4)*4+(k>>2)]=(m[r*rig.width+12*j+k]*(1-f)+m[(r+1)*rig.width+12*j+k]*f)/UNIT
  return o
 }
 // A place on a bone in the town.
 function spot(p,M,j,x,y,z){
  const m=16*j,{a,item}=p,X=(M[m]*x+M[m+4]*y+M[m+8]*z+M[m+12])*item.scale*breadthOf(a),Y=(M[m+1]*x+M[m+5]*y+M[m+9]*z+M[m+13])*item.scale,Z=(M[m+2]*x+M[m+6]*y+M[m+10]*z+M[m+14])*item.scale
  const s=Math.sin(a.turn),c=Math.cos(a.turn);return [a.x-X*c+Z*s,(a.y||0)+.008+Y,a.z-X*s-Z*c]
 }
 // Heel and ball of both shoes: [left heel, left ball, right heel, right ball].
 const soles=(p,M)=>LEG.flatMap(([f,t])=>{const b=p.rig.bind;return [spot(p,M,f,b[f][4],0,b[f][6]-.05),spot(p,M,t,b[t][4],0,b[t][6])]})
 function run(p,seconds,move,look=()=>{},dt=1/60){
  p.t??=100;for(let i=0;i<seconds/dt;i++){p.t+=dt;move?.(p.a,p.t,dt,i);const M=draw(p,p.t,dt);look(p,p.t,M,dt,i)}
 }
 return {doc,lib,actor,draw,baked,spot,soles,run}
}
export const ahead=(a,v,dt)=>{a.speed=v||a.speed;a.x+=Math.sin(a.turn)*v*dt;a.z-=Math.cos(a.turn)*v*dt}
// Slide of the carrying shoe: the lowest of heel and ball of each foot, as long as it lies on the ground.
export function slide(){
 const last=[null,null],way=[0,0],list=[];let was=[false,false]
 return {list,add(points,floor=()=>0){
  const low=[0,1].map(f=>{const h=points[2*f],b=points[2*f+1];return h[1]-floor(h[0],h[2])<b[1]-floor(b[0],b[2])?{k:0,p:h}:{k:1,p:b}}).map(v=>({...v,y:v.p[1]-floor(v.p[0],v.p[2])}))
  const ground=Math.min(low[0].y,low[1].y)
  low.forEach((v,f)=>{
   const on=v.y<.0175&&v.y<ground+.008
   // The same point in both pictures.
   if(on&&last[f]){const q=last[f][2*f+v.k];way[f]+=Math.hypot(v.p[0]-q[0],v.p[2]-q[2])}
   if(!on&&was[f]){list.push(way[f]);way[f]=0}
   was[f]=on;last[f]=on?points:null
  })
 }}
}
