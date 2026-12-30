// One page and one scripted player on the local rooms: pictures of the entry screen and of the
// other player walking, striking and driving. node pack.cjs --preview net --live, then this.
import {spawn} from 'node:child_process'
import {mkdirSync,writeFileSync} from 'node:fs'
import WS from 'ws'
import {open} from './chrome.mjs'
import {createNet} from './net-client.js'
const port=8800+Math.floor(Math.random()*90)*2+61,dir='.venv/shots/net/';mkdirSync(dir,{recursive:true})
const host=spawn(process.execPath,['host.mjs'],{env:{...process.env,ZIVINICE_PORT:String(port),ZIVINICE_PAGE:'../Deliverables/Preview/net.html'},stdio:['ignore','inherit','inherit']})
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),origin='http://127.0.0.1:'+port
let chrome,bot
try{
 await sleep(1500);if(host.exitCode!==null)throw Error('The port '+port+' is taken')
 chrome=await open({name:'net',width:1600,height:900,timeout:580,flags:['--disable-features=LocalNetworkAccessChecks']})
 const {run,send,messages}=chrome,shot=async n=>{const {data}=await send('Page.captureScreenshot',{format:'jpeg',quality:86});writeFileSync(dir+n+'.jpg',Buffer.from(data,'base64'));console.log('shot',n)}
 const until=async(what,js,s=60)=>{for(const end=Date.now()+s*1e3;Date.now()<end;await sleep(400))if(await run(js).catch(()=>false))return true;console.log('TIMEOUT '+what,await run('document.querySelector("#boot span")?.textContent').catch(()=>''));return false}
 const began=Date.now()
 await send('Page.navigate',{url:origin+'/?join=1&net=1'})
 await until('entry',`!!document.querySelector('#join.seen')`,90);console.log('person shown after',Date.now()-began,'ms');await sleep(900);await shot('entry-1')
 await run(`document.querySelector('[data-g="f"]').click()`);await sleep(1800)
 await run(`document.querySelector('[data-step="1"]').click()`);await sleep(1800)
 await run(`document.querySelectorAll('.dress button')[2]?.click();document.querySelector('#joinName').value='Selma'`);await sleep(500);await shot('entry-2')
 await until('town',`!!document.querySelector('#join.ready')`,300);console.log('town ready after',Date.now()-began,'ms');await sleep(1500);await shot('entry-3')
 await run(`document.querySelector('#join form').requestSubmit()`)
 await until('online',`zv.city.net.online`,20);console.log(await run(`JSON.stringify({c:zv.city.character,room:zv.city.net.room,n:zv.city.net.count,ping:zv.city.net.ping,offset:globalThis.ZV_CLOCK_OFFSET})`))
 await sleep(1500);await run(`zv.changeTime(780,true)`).catch(()=>{});await sleep(1500);await shot('town-alone')
 const at=JSON.parse(await run(`JSON.stringify(zv.test.pose())`).catch(()=>'null'))||null;console.log('pose',at)
 const me=JSON.parse(await run(`JSON.stringify((()=>{const s=zv.game.acts.me;return {x:s.x,y:s.y,z:s.z,yaw:s.yaw}})())`));console.log('me',me)
 // The scripted player.
 bot=createNet({host:'ws://127.0.0.1:'+port,secret:'b'.repeat(32),offset(){},make:u=>new WS(u,{origin})})
 const S=Math.sin(me.yaw),C=Math.cos(me.yaw),pt=(ahead,right)=>[me.x+S*ahead+C*right,me.z-C*ahead+S*right]
 let mode='walk',u=0,lastT=Date.now()
 const tick=()=>{
  const t=Date.now();u+=(t-lastT)/1000;lastT=t
  if(mode==='walk'){const r=-3+((u*1.35)%6),[x,z]=pt(4.2,r);bot.tick({x,y:-99,z,yaw:me.yaw+Math.PI/2,speed:1.35,state:'walk',health:100,ride:null})}
  else if(mode==='near'){const [x,z]=pt(1.15,0);bot.tick({x,y:-99,z,yaw:me.yaw+Math.PI,speed:0,state:'idle',health:72,ride:null})}
  else if(mode==='away'){const [x,z]=pt(4,4.4);bot.tick({x,y:-99,z,yaw:me.yaw+Math.PI,speed:0,state:'guard',health:72,ride:null})}
  else if(mode==='drive'){const r=-16+u*7,[x,z]=pt(8.5,Math.min(r,22));bot.tick({x,y:-99,z,yaw:me.yaw+Math.PI/2,speed:7,state:'drive',health:100,ride:[Math.sin(u)*.2,0,0,.1,2,0]})}
 }
 const loop=setInterval(tick,33);bot.world();bot.character({id:'tarik',gender:'m',name:'Tarik',outfit:2})
 await until('peer',`zv.city.net.peers.size>0`,20);await sleep(3500)
 for(let i=1;i<=3;i++){await shot('walk-'+i);await sleep(320)}
 // How even he walks on the page: 90 pictures in a row.
 console.log('steps',await run(`new Promise(r=>{const f=zv.city.friends,out=[];let l=null,t0=performance.now();const k=t=>{const a=[...f.all.values()][0]?.a;if(a){if(l)out.push([Math.hypot(a.x-l.x,a.z-l.z)/((t-l.t)/1000)]);l={x:a.x,z:a.z,t}}out.length<90?requestAnimationFrame(k):r(JSON.stringify({n:out.length,seconds:(performance.now()-t0)/1000,speeds:out.flat().map(v=>+v.toFixed(2)).sort((a,b)=>a-b).filter((v,i)=>i%9===0)}))};requestAnimationFrame(k)})`))
 mode='near';await sleep(1500);const before=await run(`zv.game.player.fighter.health`);bot.strike('cross',bot.peers.keys().next().value);await sleep(150);await shot('blow-1');await sleep(200);await shot('blow-2');await sleep(600)
 console.log('health',before,'->',await run(`zv.game.player.fighter.health`),'told to the other',[...bot.peers.values()].map(p=>p.hp))
 u=0;mode='drive';bot.claim({id:'tscript1',m:'golf5',l:[.32,.02,.02,.3,.1,.3]});await sleep(2300)
 for(let i=1;i<=3;i++){await shot('drive-'+i);await sleep(420)}
 await sleep(1500);const [lx,lz]=pt(3.6,0);bot.release([lx,-99,lz,me.yaw+Math.PI/2],.1);mode='away';await sleep(1500);await shot('left-car')
 console.log('left cars',await run(`JSON.stringify(zv.life.strangers())`),'players',await run(`JSON.stringify(zv.city.players())`))
 // The player of the page takes that car.
 await run(`zv.test.enter()`);await sleep(1500);console.log('the car of the page as the other sees it',JSON.stringify([...bot.peers.values()].map(p=>[p.name,p.car])),'left',await run(`JSON.stringify(zv.life.strangers())`));await shot('taken')
 await run(`document.querySelector('#room').showModal()`);await sleep(1200);await shot('window')
 clearInterval(loop)
 console.log(messages.filter(m=>!/THREE|deprecat/i.test(m)).slice(0,20).join('\n')||'no messages')
}catch(e){console.error(e)}finally{bot?.end();await chrome?.close();host.kill();process.exit(0)}
