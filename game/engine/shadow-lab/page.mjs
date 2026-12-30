// Opens one preview in the private headless Chrome, waits until it is playable
// and hands the page to a callback. Shared by the shadow measuring scripts.
import {open} from '../../chrome.mjs'
export async function visit({name,url,width=1280,height=720,timeout=560,inject=''},work){
 if(!/^https?:/.test(url))url='http://127.0.0.1:8770/'+url
 const page=await open({name,width,height,inject,lead:false,warm:true,timeout})
 try{
  // Chrome words WebGL errors in its own log, not through console calls.
  page.on('Log.entryAdded',({entry:e})=>{if(/WebGL|GL_|INVALID/.test(e.text))page.messages.push(e.level+': '+e.text.slice(0,300))})
  await page.send('Log.enable')
  await page.send('Page.navigate',{url})
  const t0=Date.now();let ready=false
  while(Date.now()-t0<240e3&&!ready){await page.sleep(500);try{ready=await page.run(`(()=>{const b=document.getElementById('boot');return !!b&&b.hidden})()`)}catch{}}
  if(!ready)throw Error('not playable after 240 s: '+page.messages.slice(0,5).join('\n'))
  await page.sleep(1500)
  const out=await work(page)
  const messages=[...new Set(page.messages)].slice(0,20)
  if(messages.length)console.log('messages',messages)
  return out
 }catch(error){console.error(error,[...new Set(page.messages)].slice(0,20));process.exitCode=1}
 finally{await page.close()}
}
