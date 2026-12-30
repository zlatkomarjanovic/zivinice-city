// The interface: page, style and ui.js fit together and the keyboard stays with
// the control that has it. Layout is checked by eye, see interface.md.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {belongs,createUI} from './ui.js'
const text=f=>readFileSync(f,'utf8').replaceAll('\r\n','\n')
const page=text('index.html')+text('arrival-screen.html'),css=text('hud.css')
const ids=[...page.matchAll(/\bid="([\w-]+)"/g)].map(m=>m[1]),known=new Set(ids)
assert.equal(ids.length,known.size,'double id: '+ids.filter((k,i)=>ids.indexOf(k)!==i))
for(const f of ['app.js','ui.js','review.js','walk-player.js','library.js','hud-menu.js'])for(const [,id] of text(f).matchAll(/\$\('([\w-]+)'\)/g))assert(known.has(id),f+' asks for #'+id)
for(const [,id] of page.matchAll(/<use(?: id="\w+")? href="#([\w-]+)"/g))assert(known.has(id),'missing icon '+id)
for(const [,a] of page.matchAll(/aria-(?:controls|labelledby)="([\w-]+)"/g))assert(known.has(a),'missing '+a)
// pack.cjs, production.cjs and the tour put their parts at these places.
for(const mark of ['<title>','/*HUD*/','<!--LICENSES-->','window.WORLD=__PAYLOAD__</script><script>__APP__</script>'])assert.equal(page.split(mark).length,2,mark)
// Every button says what it does.
for(const [,at,inside] of page.matchAll(/<button([^>]*)>([\s\S]*?)<\/button>/g))
 assert(/aria-label="[^"]+"/.test(at)||/title="[^"]+"/.test(at)||inside.replace(/<svg[\s\S]*?<\/svg>|<[^>]+>/g,'').trim(),'button without a name'+at)
for(const [tag] of page.matchAll(/<input[^>]*type="range"[^>]*>/g)){
 const id=/id="([\w-]+)"/.exec(tag)[1]
 assert(/aria-label=/.test(tag)||page.includes('for="'+id+'"')||new RegExp('<label[^>]*>(?:(?!</label>)[\\s\\S])*id="'+id+'"').test(page),'slider without a name '+id)
}
// The close button of a dialog closes its parent.
for(const [,inner] of page.matchAll(/<dialog[^>]*>\s*([\s\S]{0,60})/g))if(/class="close"/.test(inner))assert(inner.startsWith('<button'))
for(const label of ['Sunčano','Kiša','Magla','Zima','Pješice','Vožnja','Iz zraka','Posjetioci','Društvo','© OpenStreetMap contributors'])assert(page.includes('>'+label+'<'),label)
assert(!/\u2014/.test(page+css+text('ui.js')),'long dash')
assert(!/border-left|border-inline-start|#dcfa83|#ffc55e|#ffcb61/i.test(css),'coloured edge or an old colour')
for(const f of ['app.js','walk-player.js','review.js'])assert(!/#dcfa83|#ffc55e|#ffcb61|#ffcd65|#42eddc/i.test(text(f)),'old map colour in '+f)
for(const id of ['atlas','about'])assert(new RegExp('<section id="'+id+'" data-page=').test(page),id+' is a page of the menu')
assert(page.includes('<dialog id="gameMenu" tabindex="-1"'),'the menu takes the focus itself')
const app=text('app.js');assert(app.indexOf('if(big)journey?.trace(')>0&&app.indexOf('if(big)journey?.trace(')<app.indexOf('b.strokeText(name,i+12'),'the walked route covers the names on the city map')
assert(/@media\(min-width:2400px\) and \(min-height:1200px\)/.test(text('hud.css')),'no larger step for 1440p ultrawide')
console.log('PASS',ids.length,'ids, icons, names of buttons and sliders, build marks')

const el=(tagName,type)=>({tagName,type})
for(const code of ['ArrowLeft','PageUp','Home','KeyW','KeyD','Space'])assert(belongs(el('INPUT','range'),code),code)
for(const code of ['KeyM','KeyN','KeyH','Escape','Digit3'])assert(!belongs(el('INPUT','range'),code),code)
for(const tag of ['TEXTAREA','SELECT'])assert(belongs(el(tag),'KeyR')&&!belongs(el(tag),'Escape'))
assert(belongs(el('INPUT','search'),'KeyM'))
assert(belongs(el('BUTTON'),'Space')&&belongs(el('BUTTON'),'Enter')&&!belongs(el('BUTTON'),'KeyW'))
assert(!belongs(el('BODY'),'Space')&&!belongs(el('CANVAS'),'KeyW')&&!belongs(null,'KeyW'))

// A small stand-in for the page: enough for the mode buttons and the weather.
const nodes=new Map()
const node=id=>{
 if(nodes.has(id))return nodes.get(id)
 const attrs={},set=new Set(),n=Object.assign(new EventTarget(),{id,hidden:true,disabled:false,textContent:'',
  setAttribute(k,v){attrs[k]=v},getAttribute:k=>attrs[k],contains:()=>false,querySelector:()=>null,
  classList:{toggle:(k,v)=>v?set.add(k):set.delete(k),contains:k=>set.has(k)}})
 nodes.set(id,n);return n
}
const doc=Object.assign(new EventTarget(),{getElementById:node,querySelectorAll:()=>[],querySelector:()=>null,activeElement:null})
const ui=createUI(doc,new EventTarget())
for(const name of ['drive','fly','walk']){
 ui.mode(name)
 for(const id of ['walk','drive','fly'])assert.deepEqual([node(id).classList.contains('selected'),node(id).getAttribute('aria-pressed')],[id===name,String(id===name)])
}
const heard=[];let mode='auto',current='zima'
const w={list:[['suncano','Sunčano'],['kisa','Kiša'],['magla','Magla'],['zima','Zima']].map(([id,label])=>({id,label})),
 get mode(){return mode},get current(){return current},listen:f=>heard.push(f),
 set(id){current=id;mode='manual';heard.forEach(f=>f())},auto(){current='zima';mode='auto';heard.forEach(f=>f())}}
assert(node('weatherOpen').hidden)
ui.weather(w)
assert(!node('weatherOpen').hidden&&node('weatherName').textContent==='Zima'&&node('weatherAuto').getAttribute('aria-pressed')==='true')
node('weatherFog').onclick()
assert.equal(node('weatherName').textContent,'Magla');assert.equal(node('weatherNow').getAttribute('href'),'#i-fog')
assert.deepEqual(['weatherSunny','weatherRain','weatherFog','weatherWinter'].map(id=>node(id).getAttribute('aria-pressed')),['false','false','true','false'])
assert.equal(node('weatherAuto').getAttribute('aria-pressed'),'false')
node('weatherAuto').onclick();assert.equal(mode+current,'autozima')
node('weatherAuto').onclick();assert.equal(mode+current,'manualzima')
node('panelOpen').dispatchEvent(new Event('click'));assert(!node('panel').hidden&&ui.open)
node('weatherOpen').dispatchEvent(new Event('click'));assert(node('panel').hidden&&!node('weatherPanel').hidden)
assert(ui.close()&&!ui.open&&!ui.close())
console.log('PASS keys of a focused control, travel mode, four weather choices, one panel at a time')
