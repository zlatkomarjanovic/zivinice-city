// Lead only. Reserves game slots for a person looking at the game in their own
// browser. Three copies of the game are the most this GPU holds, so while
// someone plays a preview the captures of shot.mjs must leave room for it.
//   node hold.mjs [minutes, default 30] [slots, default 1]
// Stop it (or let the time run out) to give the slots back.
import {mkdirSync,writeFileSync,readFileSync,readdirSync,statSync,unlinkSync,utimesSync} from 'node:fs'
const minutes=+(process.argv[2]||30),want=Math.min(2,+(process.argv[3]||1)),name='viewer'
const slots='.venv/slots/',queue=slots+'queue/';mkdirSync(queue,{recursive:true})
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
const mine=[]
const take=()=>{
 for(let i=0;i<3;i++){
  if(mine.includes(i))continue
  const f=slots+i;let held=null
  try{held=Date.now()-statSync(f).mtimeMs}catch{}
  if(held!==null&&held<9*60e3)continue
  if(held!==null)try{unlinkSync(f)}catch{}
  try{writeFileSync(f,name,{flag:'wx'});return i}catch{}
 }
 return -1
}
const release=()=>{for(const i of mine)try{if(readFileSync(slots+i,'utf8')===name)unlinkSync(slots+i)}catch{}}
for(const signal of ['SIGINT','SIGTERM','SIGBREAK'])process.on(signal,()=>{release();process.exit(0)})
process.on('exit',release)
// The ticket sorts ahead of every workstream, like the lead's own captures.
const ticket=queue+'0-'+name+'-'+process.pid
const fresh=f=>{try{return Date.now()-statSync(queue+f).mtimeMs<20e3}catch{return false}}
const first=()=>readdirSync(queue).filter(fresh).sort()[0]===ticket.slice(queue.length)
writeFileSync(ticket,'')
const beat=()=>{for(const i of mine)try{utimesSync(slots+i,new Date(),new Date())}catch{}}
while(mine.length<want){
 utimesSync(ticket,new Date(),new Date());beat()
 if(first()){const i=take();if(i>=0){mine.push(i);console.log('Slot '+i+' reserved ('+mine.length+' of '+want+')');continue}}
 await sleep(2000)
}
try{unlinkSync(ticket)}catch{}
console.log('Holding '+mine.length+' slot(s) for '+minutes+' minutes')
const until=Date.now()+minutes*60e3
while(Date.now()<until){beat();await sleep(15e3)}
release();console.log('Released')
