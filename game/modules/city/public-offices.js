// Street View, Oslobođenja (September 2024), Alije 16 (September 2025).
// Local axes run from left to right as seen from the pavement. Rear bays estimated.
import {kiosks} from './alije-1-data.js'
import {point} from './alije-data.js'

import {kit,turned,finishOf} from './school-kit.js'
import {clear} from './street-building.js'
import {post,POST} from './alije-posta.js'
import {bezistan,BAZAAR} from './alije-bezistan.js'
// The police station and the records office are built here, storey by storey. The base town has two
// plain blocks on the same outlines: they go, with the window frames and signs on their walls.
// The tiles of the first cook still hold both (engine/district-edits.js folds them away there).
// Called before sweep(city) of the street builder.
const sites=[238953629,238953630,944704844,POST,BAZAAR]
export function officeSites(city){
 if(city.oldTiles)return
 for(const id of sites){const lot=city.D.blocks.find(b=>b[1]===id);if(lot)clear(city,lot[0],{margin:.55,above:.1})}
}
export function publicOffices(city){
 const {T,scene,D}=city,root=new T.Group(),finish=finishOf(city)
 root.userData.street=true
 // The legacy decoder removes the generic office shell. Only its replacement
 // stays live there. A fresh cook owns the street geometry itself.
 if(city.oldTiles)root.userData.live=true
 root.name='Oslobođenja i Bezistan'
 scene.add(root)
 // Shallow service counters and return frames keep the through walk clear.
 for(const {m,off,w,d,h} of kiosks.slice(1)){
  const p=point(m,off),k=kit(city,turned(p.x,p.z,p.yaw-Math.PI/2))
  const f=local(k,k.g(0,0)),v=d/2+.093
  f.b('sill',0,.94,v+.084,w*.88,.061,.32)
  for(const dx of [-.409,0,.409])f.b('steel',dx*w,1.46,v,.043,1.08,.046)
  for(const y of [.96,1.989])f.b('steel',0,y,v,w*.84,.05,.056)
  for(const dx of [-.204,.204])f.b('glass',dx*w,1.47,v-.014,w*.39,.98,.016)
  f.b('fascia',0,h-.12,v,w,.46,.068)
  plaque(k,0,h-.12,v+.041,w*.65,.414,m===103?'NOVINE':'SLADOLED','#e9e7de','#622f25')
  k.finish(root,root,finish,'Općina · kiosk')
 }
 const office=kit(city,turned(-99.89,-196.02,Math.PI-.248))
 function local(k,h){
  const b=(mat,x,y,z,w,H,d)=>k.box(mat,x-w/2,h+y-H/2,z-d/2,x+w/2,h+y+H/2,z+d/2)
  function window(x,y,z,w,side=1){
   const front=z+side*.045
   b('room',x,y,z,w,1.54,.06)
   b('glass',x,y,front,w,1.52,.026)
   for(const dx of [-.5,0,.5])b('frame',x+dx*w,y,front+side*.025,.055,1.54,.065)
   for(const dy of [-.76,.76])b('frame',x,y+dy,front+side*.025,w,.06,.065)
   b('sill',x,y-.81,front,w+.18,.06,.29)
  }
  function flag(x,y,z){
   b('steel',x,y,z,.04,3.6,.04)
   b('flagBlue',x+.21,y+.49,z,.42,2.34,.037)
   for(let j=0;j<9;j++)b('flagYellow',x+.23+j*.019,y+.98-j*.094,z+.022,.37-j*.038,.099,.012)
  }
  return {b,window,flag}
 }
 function plaque(k,u,y,v,w,h,title,paper,ink){
  if(typeof document==='undefined')return
  const c=document.createElement('canvas')
  c.width=512;c.height=192
  const ctx=c.getContext('2d')
  ctx.fillStyle=paper;ctx.fillRect(0,0,512,192)
  ctx.fillStyle=ink;ctx.font='bold 88px Arial';ctx.textAlign='center'
  ctx.fillText(title,256,125,460)
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
  const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map,roughness:.56}))
  const [x,z]=k.at(u,v)
  m.position.set(x,k.g(u,v)+y,z);m.rotation.y=Math.atan2(k.f.s,k.f.c)
  root.add(m)
 }
 const H=office.g(12,0)
 const {b,window,flag}=local(office,H)
 {
  b('peachLow',12.43,3.04,-7.08,24.86,7.04,14.16)
  b('plinth',12.43,.19,-7.08,24.95,.44,14.25)
  b('infill',12.43,3.18,-7.08,24.94,.38,14.24)
  for(const side of [1,-1]){
   office.bar('shedSheet',[-.55,H+6.6,-7.08+side*7.74],[-.55,H+8.1,-7.08],.14,.14)
   const e=-7.08+side*7.74
   office.poly('shedSheet',[[-.59,H+6.59,e],[25.45,H+6.59,e],[25.45,H+8.12,-7.08],[-.59,H+8.12,-7.08]],[0,1,.2*side])
   office.tube('pipe',[[0,H+6.55,e],[24.86,H+6.55,e]],.096)
   for(let j=0;j<7;j++)for(const y of [1.67,4.88]){
    if(side>0&&j===3)continue
    window(2.05+j*3.46,y,side>0?.046:-14.206,1.47,side)
   }
  }
  for(const x of [0,24.86])office.poly('peachLow',[[x,H+6.5,0],[x,H+8.12,-7.08],[x,H+6.5,-14.16]],[x?1:-1,0,0])
  for(const x of [.29,9.86,21.2,24.5])b('pipe',x,3.36,.16,.098,6.5,.1)
  for(const x of [7.85,10.78,18.19,21.73]){
   b('frame',x,5.05,.27,.82,.52,.46)
   for(let j=0;j<7;j++)b('sillDark',x,4.88+.055*j,.509,.58,.021,.02)
  }
  for(let j=0;j<3;j++)b('step',12.43,.065+j*.108,.57-j*.15,3.62,.13,1.16-j*.3)
  b('brown',12.43,1.58,.09,3.18,2.56,.19)
  for(const dx of [-.71,.71]){
   b('room',12.43+dx,1.75,.2,1.31,1.92,.04)
   b('glass',12.43+dx,1.75,.24,1.29,1.91,.032)
   b('steel',12.43+dx*.24,1.42,.31,.044,.43,.055)
   b('yellow',12.43+dx*2.68,2.13,.13,.53,.36,.075)
  }
  b('flagBlue',11.71,1.92,.3,.33,.31,.04)
  b('room',12.43,4.73,.06,1.17,2.58,.14)
  b('glass',12.43,4.73,.14,1.1,2.55,.031)
  b('sillDark',12.43,3.32,.77,4.59,.21,1.66)
  for(let i=0;i<=20;i++)b('iron',10.23+i*.22,3.91,1.52,.027,1,.027)
  for(const y of [3.53,3.97,4.41])b('iron',12.43,y,1.52,4.48,.042,.04)
  for(const x of [10.19,14.67]){
   flag(x,5.11,1.48)
   b('iron',x,4.41,.76,.04,.04,1.52)
  }
  plaque(office,10.53,2.13,.194,.54,.36,'OSLOBOĐENJA','#ba9e60','#232931')
  office.finish(root,root,finish,'Oslobođenja · javna zgrada')
  // Neighbouring yellow records office, stone ground storey and two upper floors.
  const records=kit(city,turned(-76.47,-195.41,Math.PI-.0175))
  const r=local(records,records.g(9,0))
  r.b('yellowWall',8.88,6.13,-6.58,17.77,5.98,13.16)
  if(!city.oldTiles)r.b('yellowWall',8.88,1.4,-6.58,17.73,3.5,13.12)
  r.b('rock',8.88,1.45,.12,17.77,3.44,.29)
  r.b('fasciaBrown',8.88,9.12,-6.58,18.58,.29,14.1)
  for(const x of [2.35,5.55,8.91,12.14,15.42]){
   for(const y of [4.51,7.45])r.window(x,y,.1,2.1)
   if(x<15)r.window(x,1.8,.33,1.82)
  }
  for(const y of [4.11,7.04]){
   r.b('slab',3.96,y-.71,.8,6.89,.19,1.6)
   r.b('sillDark',3.96,y-.16,1.53,6.89,1.03,.12)
   for(let i=0;i<31;i++)r.b('iron',.66+i*.22,y-.16,1.61,.024,.95,.026)
  }
  r.b('frame',15.46,1.54,.38,1.97,2.91,.19)
  r.b('glass',15.46,1.9,.493,1.78,1.94,.04)
  r.b('steel',15.46,1.66,.54,.06,2.53,.05)
  plaque(records,15.4,3.17,.52,1.58,.45,'PISARNICA','#e8e9e6','#1c426d')
  records.finish(root,root,finish,'Oslobođenja · pisarnica')
 }
 // Houses of this street with their own modules. A fault in one must not take the others with it.
 for(const [name,build] of [['alije-posta',post],['alije-bezistan',bezistan]])
  try{build(city)}catch(e){console.error('['+name+'] '+(e?.stack||e))}
 return root
}
