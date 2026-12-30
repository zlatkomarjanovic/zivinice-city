// Records the brightness of many frames in a row on the page itself and names the
// frames that jump. The whole picture and a grid of 16x9 fields are read back right
// after the game has drawn, in the same frame, so nothing of the browser is in between.
//   node sky-flicker.mjs <label> "<preview>?<query>" [--cases=stand,turn,...] [--frames=240] [--size=1366x768] [--dpr=1.25]
// Results: .venv/flicker/<label>.json and a table. A jump is a frame whose field is
// away from BOTH neighbours in time (a flash) or a step that stays (a step).
import {mkdirSync,writeFileSync} from 'node:fs'
import {open} from './chrome.mjs'
const args=process.argv.slice(2),flags={},rest=[]
for(const a of args){const m=/^--([a-z]+)(?:=(.*))?$/.exec(a);if(m)flags[m[1]]=m[2]??'1';else rest.push(a)}
const [label,target]=rest,[width,height]=(flags.size||'1366x768').split('x').map(Number),dpr=+(flags.dpr||1),frames=+(flags.frames||240)
const url=/^https?:/.test(target)?target:'http://127.0.0.1:8770/'+target
const at=flags.at||'60,-330,2.6,0'
// Each case: what is set before and what happens in every frame. p is the pose, k the frame.
const all={
 stand:{},
 clouds:{before:`zv.city.weather.hold('cloud',.36)`},
 overcast:{before:`zv.city.weather.hold('cloud',.62)`},
 turn:{each:`p.yaw+=.012;zv.test.place(p)`},
 walk:{before:`zv.test.keys.add?.('KeyW');dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW',key:'w'}))`,after:`dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW',key:'w'}))`},
 glide:{each:`p.x-=.16*Math.sin(-p.yaw);p.z-=.16*Math.cos(p.yaw);zv.test.place(p)`},
 clock:{each:`if(k%24===0)zv.changeTime(+document.getElementById('daytime').value+1)`},
 scale:{each:`globalThis.zvScale=[1,.92,.84,.76,.68,.76,.84,.92][Math.floor(k/30)%8]`,after:`globalThis.zvScale=undefined`},
 slow:{each:`if(k%40===20){const t=performance.now();while(performance.now()-t<230);}`},
 focus:{each:`if(k%60===30){dispatchEvent(new Event('blur'));dispatchEvent(new Event('focus'));dispatchEvent(new Event('resize'))}`}
}
const wanted=(flags.cases||Object.keys(all).join(',')).split(',')
const page=await open({name:flags.name||'sky',width,height,warm:true,timeout:+(flags.timeout||900)})
const out={label,url,width,height,dpr,cases:{}}
try{
 await page.send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:dpr,mobile:false})
 await page.send('Page.navigate',{url})
 for(let i=0,ok=false;i<960&&!ok;i++){await page.sleep(250);try{ok=await page.run(`(()=>{const b=document.getElementById('boot');return !!b&&b.hidden&&!!window.zv})()`)}catch{}}
 await page.run(`(()=>{const [x,z,yaw,pitch]=[${at}];zv.moveTo(x,z,yaw,pitch)})()`);await page.sleep(+(flags.settle||20)*1000)
 await page.run(`(()=>{
  const src=document.getElementById('world'),W=160,H=90,c=Object.assign(document.createElement('canvas'),{width:W,height:H}),g=c.getContext('2d',{willReadFrequently:true})
  globalThis.zvRecord=(n,each)=>new Promise(done=>{
   const rows=[];let k=0;const p=zv.test.pose(),step=each?new Function('p','k',each):null;let last=performance.now()
   const go=()=>{
    g.drawImage(src,0,0,W,H);const d=g.getImageData(0,0,W,H).data,f=new Float64Array(144)
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=(y*W+x)*4;f[Math.floor(y/10)*16+Math.floor(x/10)]+=d[i]*.2126+d[i+1]*.7152+d[i+2]*.0722}
    const now=performance.now(),st=zv.test.view.status,sh=zv.scene.userData.shadowStats,u=zvRender
    rows.push({f:[...f].map(v=>+(v/100).toFixed(2)),dt:+(now-last).toFixed(1),r:+st.ratio.toFixed(3),b:sh?.builds?.join('/'),light:+u.light.value.toFixed(4),adapt:+u.adapt.value.toFixed(3),calls:zv.renderer.info.render.calls,tri:zv.renderer.info.render.triangles,sun:+(zv.scene.userData.lightState?.[9]??0).toFixed(4),busy:+st.busy.toFixed(2)})
    last=now;k++
    if(step)step(p,k)
    if(k<n)requestAnimationFrame(go);else done(rows)
   }
   requestAnimationFrame(go)
  })})()`)
 for(const name of wanted){
  const c=all[name];if(!c)continue
  if(c.before)await page.run(`(()=>{${c.before}})()`);await page.sleep(1500)
  const rows=await page.run(`zvRecord(${frames},${JSON.stringify(c.each||'')})`)
  if(c.after)await page.run(`(()=>{${c.after}})()`)
  const flashes=[],steps=[]
  const whole=rows.map(r=>r.f.reduce((a,b)=>a+b,0)/144)
  for(let i=2;i<rows.length-2;i++){
   let cells=0,worst=0,stay=0
   for(let j=0;j<144;j++){
    const a=rows[i-1].f[j],b=rows[i].f[j],n=rows[i+1].f[j],e=Math.min(Math.abs(b-a),Math.abs(b-n))
    if((b-a)*(b-n)>0&&e>2.5){cells++;worst=Math.max(worst,e)}
    const s=Math.abs((rows[i].f[j]+rows[i+1].f[j])-(rows[i-1].f[j]+rows[i-2].f[j]))/2;if(s>4)stay++
   }
   if(cells>1)flashes.push({i,cells,worst:+worst.toFixed(1),whole:+(whole[i]-whole[i-1]).toFixed(2),r:rows[i].r,dt:rows[i].dt,adapt:rows[i].adapt,b:rows[i-1].b===rows[i].b?'':rows[i].b,calls:[rows[i-1].calls,rows[i].calls,rows[i+1].calls]})
   if(Math.abs(whole[i]-whole[i-1])>.6)steps.push({i,d:+(whole[i]-whole[i-1]).toFixed(2),r:rows[i].r,dt:rows[i].dt,adapt:rows[i].adapt,light:rows[i].light,sun:rows[i].sun})
  }
  const diff=whole.slice(1).map((v,i)=>Math.abs(v-whole[i])),cell=rows.slice(1).flatMap((r,i)=>r.f.map((v,j)=>Math.abs(v-rows[i].f[j]))).sort((a,b)=>a-b)
  const ratios=[...new Set(rows.map(r=>r.r))]
  const line={frames:rows.length,ms:+(rows.reduce((a,r)=>a+r.dt,0)/rows.length).toFixed(1),mean:+(whole.reduce((a,b)=>a+b,0)/whole.length).toFixed(1),wholeMax:+Math.max(...diff).toFixed(2),cellP999:+cell[Math.floor(cell.length*.999)].toFixed(2),cellMax:+cell.at(-1).toFixed(2),flashes:flashes.length,steps:steps.length,ratios}
  console.log(name,JSON.stringify(line));for(const f of flashes.slice(0,6))console.log('  flash',JSON.stringify(f));for(const s of steps.slice(0,6))console.log('  step',JSON.stringify(s))
  out.cases[name]={line,flashes,steps,rows:flags.rows?rows:rows.map(({f,...r})=>r),whole}
 }
 if(page.messages.length)console.log(page.messages.slice(0,8).join('\n'))
}finally{mkdirSync('.venv/flicker',{recursive:true});writeFileSync('.venv/flicker/'+label+'.json',JSON.stringify(out));await page.close()}
