// Finite local QA sequence. This runs only when requested by URL, advances
// from the game's animation loop and cancels on any real input. It never
// sends data, joins a room, writes a comment, or changes stored preferences.
export function measure(intervals){
 if(!intervals.length)return null
 const sorted=intervals.slice().sort((a,b)=>a-b)
 const pick=q=>+sorted[Math.floor((sorted.length-1)*q)].toFixed(2)
 return {frames:sorted.length,meanFPS:+(1000*sorted.length/sorted.reduce((a,b)=>a+b,0)).toFixed(1),
  medianMs:pick(.5),p95ms:pick(.95),p99ms:pick(.99),over100:sorted.filter(v=>v>100).length}
}
export function renderAudit({cycles,places,visit,orbit,clock,wet,renderer,dimensions,occupancy}){
 const plan=['Župni vrt','Crkva sv. Ivana · lađa','Iza crkve','Plava fontana','ŽIVINICE · Trg',
  'Prema Oskovi','Prolaz · Oslobođenja','HIFA OptiMax · M-18','Oskova · most','Oranice · istok']
  .map(name=>places.find(row=>row[0]===name)).filter(Boolean)
 const minutes=[390,766,1170,1330],seconds=12,rows=[]
 if(!plan.length||!cycles)return
 const out=document.createElement('output')
 out.style.cssText='position:fixed;z-index:3;left:50%;bottom:36px;transform:translateX(-50%);padding:6px 12px;background:#182330dc;color:white;border-radius:11px;font:12px Consolas,monospace;pointer-events:none'
 document.body.append(out)
 let start,prev,index=-1,intervals=[],seen=0,done=false,place,mode
 const count=cycles*minutes.length*plan.length
 const controls={forward:0,run:false,jump:0}
 function stop(){
  if(done)return
  done=true;out.remove()
  for(const action of ['keydown','pointerdown','wheel'])removeEventListener(action,stop,true)
  console.info('QA FINISH '+JSON.stringify({samples:rows.length,cycles,frames:seen}))
 }
 for(const action of ['keydown','pointerdown','wheel'])addEventListener(action,stop,true)
 function tick(now){
  if(done)return null
  if(prev!==undefined&&now-prev>1500){start=now;intervals=[];prev=now}
  if(index<0||now-start>=seconds*1000){
   if(index>=0){
    const metrics=measure(intervals)
    const row={index,version:__CITY_VERSION__,w:dimensions.width,h:dimensions.height,nearby:occupancy(),fixtures:dimensions.lights,site:place[0],minutes:minutes[index%4],mode,...metrics,tex:renderer.info.memory.textures,
      geometry:renderer.info.memory.geometries,programs:renderer.info.programs.length}
    rows.push(row);seen+=intervals.length
    console.info('QA SECTION '+JSON.stringify(row))
   }
   if(++index>=count){stop();return null}
   start=now;intervals=[]
   const cycle=Math.floor(index/(plan.length*4))
   place=plan[Math.floor(index/4)%plan.length]
   const indoor=place[0].includes('lađa')
   mode=indoor?'eye':['follow','flight','walk','eye'][cycle%4]
   visit(place,mode)
   clock(minutes[index%4])
   wet(cycle%2?.62:0)
   out.textContent=(index+1)+'/'+count+'  '+place[0]+'  '+mode
  }
  const t=(now-start)/1000
  if(t>1.5&&prev!==undefined)intervals.push(now-prev)
  prev=now
  const moving=mode==='walk'||mode==='follow'
  controls.forward=+(moving&&t>3.5&&t<8.1)
  controls.run=mode==='walk'&&t>4.9&&t<7.3
  controls.jump=+(controls.run&&t>5.6&&t<5.9)
  const pan=mode==='flight'?1.82:mode==='eye'?.49:.21
  orbit(place[3]+Math.sin(t*Math.PI/6)*pan,mode==='flight'?-.59+.16*Math.cos(t*.6):place[4]||0)
  return controls
 }
 return tick
}
