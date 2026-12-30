// Takes the first picture of the opening, shown while the graphics programs are made.
//   node heavy.mjs node web-tour/picture-tower.mjs .venv/tour-perf/new      (a folder of web-tour/local.cjs)
import {createServer} from 'node:http'
import {readFileSync,existsSync,writeFileSync} from 'node:fs'
import {join,resolve,extname} from 'node:path'
import {open} from '../chrome.mjs'
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css'},base=resolve(process.argv[2])
createServer((q,r)=>{const u=q.url.split('?')[0],f=join(base,u==='/'?'index.html':u);if(u.includes('..')||u==='/city.html'||!existsSync(f)){r.writeHead(404);r.end();return}r.writeHead(200,{'Content-Type':types[extname(f)]||'application/octet-stream'});r.end(readFileSync(f))}).listen(8815,'127.0.0.1')
const page=await open({name:'tour-tower',width:2160,height:900,inject:"Object.defineProperty(window,'sceneTime',{get:()=>()=>1,set(){}})",timeout:200})
for(const [name,width,height] of [['wide',2160,900],['tall',592,1280]]){
 await page.send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false})
 await page.send('Page.navigate',{url:'http://127.0.0.1:8815/'});await page.sleep(9000)
 await page.run("document.head.insertAdjacentHTML('beforeend','<style>#stage>:not(#intro),#stage::after{display:none!important}#stage{background:#f0f!important}</style>')")
 await page.sleep(500)
 const {data}=await page.send('Page.captureScreenshot',{format:'webp',quality:84}),b=Buffer.from(data,'base64')
 writeFileSync('web-tour/tower-'+name+'.webp',b);console.log(name,b.length)
}
console.log(page.messages.slice(0,5).join('\n'));await page.close();process.exit()
