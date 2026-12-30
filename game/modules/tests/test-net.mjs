// Several real connections to a real room: first the server of this computer (host.mjs) in a
// process of its own, then the program for Cloudflare in its local runtime (wrangler dev).
//   node test-net.mjs            both
//   node test-net.mjs --local    only the first
import assert from 'node:assert/strict'
import {spawn,spawnSync} from 'node:child_process'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import WS from 'ws'
import {createNet,every} from './net-client.js'
import {createEvents} from './world-events.js'
import {track,fullTime} from './net-track.js'
import {tidy,pose,who,cleanName,ROOM,LIMITS} from './net-protocol.mjs'
const sleep=ms=>new Promise(done=>setTimeout(done,ms)),{hypot,abs,max,sin,cos}=Math
const until=async(what,f,ms=4000)=>{const end=Date.now()+ms;while(Date.now()<end){const v=f();if(v)return v;await sleep(10)}assert.fail('waited in vain: '+what)}

// ---- what is let through ----
assert.equal(cleanName('  <b>Mujo</b>\u0000  Š.  '),'bMujob Š.');assert.equal(cleanName('💥💥'),'');assert.equal(cleanName('x'.repeat(99)).length,20)
assert.equal(pose([0,0,0,0,0,0,101]),null);assert.equal(pose([NaN,0,0,0,0,0,1]),null);assert.equal(pose([5000,0,0,0,0,0,1]),null);assert(pose([1,2,3,9,5,1,100]))
assert.equal(who({name:'A',g:'x',c:'senad',o:0}),null);assert.equal(who({name:'A',g:'f',c:'../x',o:0}),null)
assert.equal(tidy({a:{b:{c:1}}}),null);assert.equal(tidy({a:'<img>'}),null);assert.equal(tidy(JSON.parse('{"__proto__":1}')),null);assert.deepEqual(tidy({x:1,l:[1,2],n:{k:'a'}}),{x:1,l:[1,2],n:{k:'a'}})

// ---- events alone, without anybody ----
{
 let t=1000;const ev=createEvents({clock:()=>t}),heard=[]
 ev.on('broken',(d,m)=>heard.push([d.id,m.own,m.late]))
 ev.emit('broken',{id:'pole-1',x:3,z:4},{keep:600});ev.emit('horn',{x:1,z:1})
 ev.on('broken',(d,m)=>heard.push(['again',m.own,m.late]))
 assert.deepEqual(heard,[['pole-1',true,false],['again',false,true]])
 assert.equal(ev.state('broken').length,1);assert.equal(ev.find('broken','pole-1').until,601000)
 t=700000;assert.equal(ev.state('broken').length,0)
}

// ---- the way between messages: no jitter, no jumps ----
{
 const tr=track();let seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647
 // A car on a wide bend at 14 m/s, messages every 110 to 160 ms, each 40 to 110 ms late.
 const path=t=>{const a=t*14/40;return [40*cos(a),0,40*sin(a),a+Math.PI,14,8,100]}
 const mail=[];for(let t=0;t<12;t+=.11+.05*rnd())mail.push([t*1000,t*1000+40+70*rnd()])
 let worst=0,last=null,jerk=0,n=0,off=0
 for(let now=0;now<11500;now+=1000/60){
  while(mail.length&&mail[0][1]<=now){const [t]=mail.shift();tr.push(5e6+t,path(t/1000),[0,0,0,0,0,.35],5e6+now)}
  const p=tr.read(5e6+now,1/60);if(now<1500)continue
  const v=[p.x,p.z];if(last){const step=hypot(v[0]-last[0],v[1]-last[1]);worst=max(worst,abs(step-14/60));jerk+=abs(step-14/60);n++}
  last=v;off=max(off,abs(hypot(p.x,p.z)-40))
 }
 assert(worst<.06,'a step is off by '+worst.toFixed(3)+' m');assert(off<.12,'off the bend by '+off.toFixed(3));assert(tr.delay<330,'delay '+tr.delay)
 console.log('PASS way: steps of 0.233 m are off by at most '+worst.toFixed(3)+' m, '+(jerk/n).toFixed(4)+' m on average, '+Math.round(tr.delay)+' ms behind on a line with 40 to 110 ms')
 // After a rest he starts now, and a jump on the map is a jump.
 const b=track();b.push(1000,[0,0,0,0,0,0,100],null,1050);b.push(9000,[.5,0,0,1.57,3,1,100],null,9050)
 assert(b.read(8800).x<.01);b.push(9130,[900,0,0,0,0,0,100],null,9180);assert(b.read(9240).x<2);let jumped=false
 for(let t=9250;t<9700;t+=16){const p=b.read(t);jumped||=p.jumped;assert(p.x<2||p.x>899)}assert(jumped)
 assert.equal(fullTime(5,1999999),2000005);assert.equal(fullTime(999990,2000004),1999990)
}

// ---- a room with real players ----
const secret=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('')
async function rooms(label,host,origin){
 const open=[],make=url=>{const s=new WS(url,{origin});open.push(s);return s}
 const raw=async(room,hello)=>{
  const s=make(host+'/meet/'+room+'?v=2');s.got=[];s.closed=0
  s.on('message',m=>{if(''+m!==',')s.got.push(JSON.parse(m))});s.on('close',c=>s.closed=c||1);s.on('error',()=>{s.closed||=1})
  await until('open',()=>s.readyState===1||s.closed)
  if(hello)s.send(JSON.stringify({k:'hi',v:2,key:secret(),name:'Gost',g:'m',c:'senad',o:0,...hello}));return s
 }
 const player=(name,extra={})=>{
  const events=createEvents(),net=createNet({host,make,events,offset(){},secret:secret(),...extra})
  net.events=events;net.log=[];for(const k of ['refused','joined','left','car','changed'])net.on(k,d=>net.log.push([k,d]))
  net.at={x:10,y:.15,z:-20,yaw:0,speed:0,state:'idle',health:100,ride:null}
  net.beat=setInterval(()=>net.tick(net.at),16)
  net.saw=k=>net.log.filter(r=>r[0]===k).map(r=>r[1])
  net.character({id:'senad',gender:'m',name,outfit:2});return net
 }
 const code='test'+secret().slice(0,12)
 const all=[],enter=(...a)=>{const p=player(...a);all.push(p);p.friends(code);return p}
 const a=enter('Azra'),b=enter('Mirza')
 await until('both in',()=>a.peers.size===1&&b.peers.size===1)
 const seen=[...b.peers.values()][0];assert.equal(seen.name,'Azra');assert.equal(seen.outfit,2);assert.equal(a.peers.get(b.id).name,'Mirza')
 assert.equal(a.count,2);assert(abs(a.now()-Date.now())<60,'shared clock '+(a.now()-Date.now()));assert.equal(a.seed,b.seed)
 // Azra walks east at 3 m/s: Mirza sees the same way.
 const t0=Date.now(),x0=a.at.x;Object.assign(a.at,{speed:3,state:'run',yaw:Math.PI/2})
 let lastX=0,back=0,big=0,n=0
 while(Date.now()-t0<1500){a.at.x=x0+3*(Date.now()-t0)/1000;const p=seen.track.read(b.now());if(p.ready){if(lastX&&p.x<lastX-.002)back++;if(lastX)big=max(big,p.x-lastX);lastX=p.x;n++}await sleep(15)}
 const lag=(a.at.x-seen.track.read(b.now()).x)/3;assert(lag>.05&&lag<.6,'shown '+lag.toFixed(3)+' s behind');assert.equal(back,0,'went backwards');assert(big<.35,'jump of '+big)
 Object.assign(a.at,{speed:0,state:'idle'});await until('arrives',()=>abs(seen.track.read(b.now()).x-a.at.x)<.03)
 // Cars: one owner.
 a.claim({id:'p12_-40',m:'golf4',l:[.1,.2,.3,.4,.1,.5]},[12,-40]);await until('car',()=>b.peers.get(a.id).car)
 assert.equal(b.peers.get(a.id).car.m,'golf4');assert.equal(b.events.state('car-taken').length,1)
 b.claim({id:'p12_-40',m:'golf4',l:null});await until('refused',()=>b.saw('refused').length);assert.equal(b.car,null);assert.equal(b.saw('refused')[0].by.id,a.id)
 Object.assign(a.at,{state:'drive',speed:12,ride:[.2,0,.05,.3,1,.1]});await until('drives',()=>{const p=seen.track.read(b.now());return p.state===8&&p.lamps===1&&abs(p.harm-.3)<.01})
 a.at.ride=null;a.at.state='idle';a.at.speed=0;a.release([15,.1,-40,1],.3);await until('left standing',()=>b.events.find('car-left','p12_-40'));assert.equal(b.events.find('car-left','p12_-40').data.dmg,.3)
 // A car that stands there can be taken by the other one now.
 b.claim({id:'p12_-40',m:'golf4',l:null});await until('taken over',()=>a.peers.get(b.id).car&&!a.events.find('car-left','p12_-40'));b.release([16,.1,-40,1],.3)
 // A weapon, a blow and a wound of an older page do nothing any more.
 open[0].send(JSON.stringify({k:'w',w:'pistol'}));open[0].send(JSON.stringify({k:'s',m:'hook',to:b.id}));open[1].send(JSON.stringify({k:'h',by:a.id,d:90}))
 await sleep(200);assert(a.online&&b.online);assert.equal(seen.track.last().hp,100)
 // Events, and somebody who comes late.
 let bang=0;b.events.on('station',(d,m)=>{if(!m.late)bang++})
 a.events.emit('station',{id:'petrol-1',x:20,z:-20},{keep:1200});a.events.emit('horn',{x:12,z:-20});a.events.emit('broken',{id:'far',x:3000,z:-20},{keep:60})
 await until('event',()=>bang===1)
 a.claim({id:'t77',m:'passat',l:null})
 const c=enter('Kasno');await until('late one',()=>c.peers.size===2)
 const st=c.events.find('station','petrol-1');assert(st&&st.until-c.now()>1190e3&&st.until-c.now()<1201e3,'station for 20 minutes');assert(!c.events.find('broken','far'),'broken at the other end of the town');assert.equal(c.events.state('horn').length,0)
 assert.equal(c.peers.get(a.id).car.id,'t77');assert(c.peers.get(a.id).track.last(),'late one does not see who stands still')
 // A broken connection: the same player comes back, no second one, the car is still his.
 const id=a.id;open[0].terminate();await until('away',()=>!a.online);await until('back',()=>a.online,9000)
 assert.equal(a.id,id);await until('one of each',()=>b.peers.size===2&&b.peers.get(id)?.car?.id==='t77');assert.equal(a.events.state('station').length,1);assert.equal(a.peers.size,2)
 // Leaving.
 c.end();await until('left',()=>b.peers.size===1);assert.equal(b.saw('left').at(-1).name,'Kasno')
 // ---- abuse ----
 const bad=async(what,text,hello={})=>{const s=await raw(code,hello);if(hello)await until('hi',()=>s.got.some(m=>m.k==='hi'));for(const q of [].concat(text))s.send(q);await until(what,()=>s.closed,3000);assert.equal(s.closed,1008,what)}
 await bad('no JSON','nonsense');await bad('too long','x'.repeat(LIMITS.size+5));await bad('without hi',JSON.stringify({k:'p',t:1,p:[0,0,0,0,0,0,100]}),null)
 await bad('false hi',JSON.stringify({k:'hi',v:2,key:'short',name:'x',g:'m',c:'a',o:0}),null)
 await bad('nonsense poses',Array(14).fill(JSON.stringify({k:'p',t:1,p:[1e9,0,0,0,0,0,100]})))
 await bad('flood',Array(160).fill(JSON.stringify({k:'p',t:1,p:[0,0,0,0,0,0,100]})))
 const forger=await raw(code,{});await until('hi',()=>forger.got.length);forger.send(JSON.stringify({k:'e',kind:'car-taken',d:{id:'x',x:1,z:1},keep:900}));forger.send(JSON.stringify({k:'x',kind:'station',key:'petrol-1'}));await sleep(200)
 assert(!b.events.find('car-taken','x'),'a player spoke for the room');assert(b.events.find('station','petrol-1'),'somebody else ended an event');forger.close()
 await until('bad ones gone',()=>b.peers.size===1);assert(b.online)
 // ---- the old page ----
 const old=[],before=make(host+'/meet/'+code);before.on('message',m=>old.push(JSON.parse(m)));await until('old open',()=>before.readyState===1)
 before.send(JSON.stringify({name:'Stari',x:100,z:-50,yaw:1,drive:false}));await until('new sees old',()=>[...b.peers.values()].some(p=>p.name==='Stari'&&p.track.last()))
 b.at.x+=2;await until('old sees new',()=>old.some(m=>m.name==='Mirza'&&Number.isFinite(m.x)&&'drive' in m))
 before.close();await until('old gone',()=>b.peers.size===1)
 // ---- full world ----
 const crowd=[];for(let i=0;i<ROOM-2;i++)crowd.push(await raw(code,{name:'G'+i}))
 await until('crowd',()=>b.peers.size===ROOM-1,8000)
 const over=await raw(code,{});await until('no room',()=>over.got.some(m=>m.k==='full'))
 for(const s of crowd)s.close()
 // The default world: whoever opens the game is together with the others.
 const d=player('Dino'),e=player('Ema');all.push(d,e);d.world();e.world();await until('world',()=>d.peers.size&&e.peers.size);assert.equal(d.room,e.room);assert.equal(d.number,1)
 d.solo();await until('alone',()=>!e.peers.size);assert.equal(d.count,1)
 // Nobody answers: no throw, no stop.
 for(const p of all){clearInterval(p.beat);p.end()}for(const s of open)s.terminate()
 console.log('PASS '+label+': two see each other, '+(lag*1000|0)+' ms behind, one owner per car, blows, late arrival, reconnect, abuse, old page, full room, world')
}
{
 const lonely=createNet({host:'ws://127.0.0.1:9',make:u=>new WS(u,{origin:'http://x'}),offset(){},secret:secret()});let calls=0;lonely.on('status',()=>calls++)
 lonely.character({id:'senad',gender:'m',name:'Sam'});lonely.world();await until('gives up quietly',()=>calls>1);lonely.tick({x:0,y:0,z:0,yaw:0});assert.equal(lonely.online,false);lonely.end()
}
// What twenty players cost: free plan 100,000 requests a day, 20 messages count as one.
{
 const per=(near,d)=>1000/every(near,d),busy=8*per(30,false)+4*per(30,true)+8*per(500,true),worst=20*per(30,true)
 console.log('COST 20 players, busy town '+Math.round(busy)+' messages/s = '+Math.round(busy*180)+' requests/h ('+(1e5/(busy*180)).toFixed(1)+' h a day), all twenty driving side by side '+Math.round(worst)+'/s ('+(1e5/(worst*180)).toFixed(1)+' h a day)')
}
const port=8791+Math.floor(Math.random()*90),child=spawn(process.execPath,['host.mjs'],{env:{...process.env,ZIVINICE_PORT:port},stdio:['ignore','pipe','inherit']})
try{
 await new Promise(done=>child.stdout.once('data',done))
 await rooms('local rooms','ws://127.0.0.1:'+port,'http://127.0.0.1:'+port)
}finally{child.kill()}
if(!process.argv.includes('--local')){
 // The real program with its real settings, in the local runtime of Cloudflare.
 const near=port+100,at=mkdtempSync(join(tmpdir(),'zv-rooms-')),dev=spawn(process.execPath,['node_modules/wrangler/bin/wrangler.js','dev','-c','wrangler.rooms.jsonc','--local','--ip','127.0.0.1','--port',String(near),'--inspector-port',String(near+1000),'--persist-to',at,'--var','PER_ADDRESS:99','--show-interactive-dev-session=false'],{env:{...process.env,WRANGLER_SEND_METRICS:'false',CI:'1'},stdio:['ignore','pipe','pipe']})
 let said='';dev.stdout.on('data',d=>said+=d);dev.stderr.on('data',d=>said+=d)
 try{
  await until('wrangler dev',()=>/Ready on/.test(said)||dev.exitCode!==null,60000);assert(/Ready on/.test(said),said)
  await rooms('worker','ws://127.0.0.1:'+near,'https://zivinice-3d.vercel.app')
  const s=new WS('ws://127.0.0.1:'+near+'/meet/zivinicegrad1?v=2',{origin:'https://example.org'});let code=0;s.on('unexpected-response',(q,r)=>code=r.statusCode);s.on('error',()=>{});await until('foreign page',()=>code);assert.equal(code,403)
 }catch(e){console.error(said.slice(-1500));throw e}
 finally{if(process.platform==='win32')spawnSync('taskkill',['/pid',String(dev.pid),'/t','/f'],{stdio:'ignore'});else dev.kill();await sleep(400);try{rmSync(at,{recursive:true,force:true})}catch{ /* Windows still holds it. */ }}
}
process.exit(0)
