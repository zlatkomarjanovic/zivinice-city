// Same metre frame as the camera. Only draw when the visitor opens the map.
const mapStops=route.filter(k=>Number.isInteger(k[0])).map(([,x,z,a,yaw,pitch])=>[x,z,yaw,pitch])
mapStops[0]=[-411.37,-452.67,0,0]
mapStops[2]=[-487.3,-752.6,1.546,.12]
mapStops[3]=[-722.44,-1272.56,-.327,.23]
mapStops[5]=[1,-415.91,.235,.21]
mapStops[8]=[125.19,-349.15,2.77,0]
mapStops[9]=[115.63,-305.72,2,.22]
let atlasPaper
window.drawTourMap=(canvas,i)=>{
 const ctx=canvas.getContext('2d'),point=([x,z])=>[340+(x+293)*.61,360+(z+766)*.61]
 if(!atlasPaper){
  atlasPaper=document.createElement('canvas')
  atlasPaper.width=680;atlasPaper.height=720
  const c=atlasPaper.getContext('2d')
  c.fillStyle='#182f33';c.fillRect(0,0,680,720)
  c.lineCap=c.lineJoin='round'
  for(const [pts] of D.blocks){
   if(!pts.length)continue
   const [x,y]=point(pts[0]);if(x< -80||x>760||y< -80||y>800)continue
   c.fillStyle='#354b4b';c.beginPath()
   for(const pt of pts)c.lineTo(...point(pt))
   c.fill()
  }
  for(const [kind,w,pts] of D.roads){
   if(!pts?.length)continue
   c.lineWidth=Math.max(1.1,w*.57)
   c.strokeStyle=kind==='river'?'#438b98':kind==='path'?'#415855':'#647571'
   c.beginPath();for(const pt of pts)c.lineTo(...point(pt))
   c.stroke()
  }
  c.strokeStyle='#f7d9a8';c.lineWidth=2;c.setLineDash([6,6]);c.beginPath()
  for(const [,x,z] of route)c.lineTo(...point([x,z]))
  c.stroke()
 }
 ctx.drawImage(atlasPaper,0,0)
 function pin(at,active){
  const [x,y]=point(at)
  ctx.beginPath();ctx.arc(x,y,active?13:6,0,Math.PI*2)
  ctx.fillStyle=active?'#ffc679':'#fff8e8';ctx.fill()
  ctx.strokeStyle='#132b2e';ctx.lineWidth=3;ctx.stroke()
 }
 for(const j of [0,1,2,3,5,6,7,8,9,11,12,13,14,15,16,17])pin(mapStops[j],false)
 pin(mapStops[i]||mapStops[0],true)
 if(visit==='play'){
  const [u,v]=point([x,z]);ctx.beginPath();ctx.arc(u,v,8,0,Math.PI*2)
  ctx.fillStyle='#69cfff';ctx.fill();ctx.strokeStyle='#fff';ctx.stroke()
 }
}
window.walkToStop=i=>{
 if(visit!=='play'||!mapStops[i])return
 const place=route.find(k=>k[0]===i)
 if(!place)return
 for(const k in keys)keys[k]=0
 mouse.release()
 moveTo(...(i===0?[-409,-432,-.11,.4]:[place[1],place[2],place[4],place[5]]))
 perspective(i!==4&&i!==10)
 dirty=true
}
