// The display and the menu: settings that last and never touch the world of others, the hints of
// the street as prompts, the model of the map, and that
// every page, icon and control of the menu is there. How it looks is checked by eye, interface.md.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createSettings,clean,address,DEFAULTS,PRESETS,KEY,gate} from './hud-settings.js'
import {readHint,signOf} from './street-hud.js'
import {ART,icon} from './hud-icons.js'
import {buildTown,numbered,heightOf,palette,lens} from './hud-map.js'
import {PAGES} from './hud-menu.js'
const text=f=>readFileSync(f,'utf8').replaceAll('\r\n','\n')
{
 const box=new Map(),storage={getItem:k=>box.get(k)??null,setItem:(k,v)=>box.set(k,v)}
 const location={search:'?at=1,2',pathname:'/',hash:'#room=abcdefgh'},seen=[],win={location,history:{state:null,replaceState(a,b,u){seen.push(u)}}}
 const a=createSettings({storage,win});assert.deepEqual(a.values,DEFAULTS);a.ahead();assert.match(seen.at(-1),/mirror=0/)
 assert.equal(DEFAULTS.preset,'srednje')
 for(const k in PRESETS.visoko)assert.equal(clean({preset:'visoko'})[k],PRESETS.visoko[k])
 a.set('scale',72);a.set('fov',99);a.set('fps',61);assert.deepEqual([a.values.scale,a.values.fov,a.values.fps],[72,20,0])
 assert.equal(a.values.preset,'svoje');assert(!a.waiting)
 a.set('preset','nisko');for(const k in PRESETS.nisko)assert.equal(a.values[k],PRESETS.nisko[k]);assert(a.waiting);assert.equal(a.values.fov,20)
 const b=createSettings({storage,win});assert.deepEqual(b.values,a.values);assert(!b.waiting)
 b.ahead();const q=new URLSearchParams(seen.at(-1).split('#')[0].split('?')[1]);assert.deepEqual([q.get('gpu'),q.get('cascades'),q.get('mirror'),q.get('taa'),q.get('at')],['light','0','0','1','1,2']);assert(seen.at(-1).endsWith('#room=abcdefgh'))
 b.tidy();assert.equal(seen.at(-1),'/?at=1,2#room=abcdefgh')
 assert.equal(new URLSearchParams(address('?taa=1',{...DEFAULTS,smooth:0})).get('taa'),'1','a typed address wins')
 box.set(KEY,'{"scale":"x","preset":"max","blur":7,"rain":1}');assert.deepEqual(createSettings({storage,win}).values,DEFAULTS);assert.deepEqual(clean(null),DEFAULTS)
 let open=0;const u={value:3};gate(u,()=>open);assert.equal(u.value,0);u.value=5;open=1;assert.equal(u.value,5)
}
// Time and weather are no settings.
for(const k of ['rain','clouds','weather','time','season'])assert(!(k in DEFAULTS))
{
 const h=readHint('E  ·  Za stolom\u2003\u2003W  ·  Ustani');assert.deepEqual(h.keys,[['E','Za stolom'],['W','Ustani']]);assert.equal(h.text,'')
 assert.deepEqual(readHint('C · Uđi u auto').keys,[['C','Uđi u auto']]);assert.equal(readHint('Radar  ·  72 / 50 km/h  ·  60 KM').keys.length,0);assert.equal(readHint(' ').text,'')
 assert.deepEqual(['Uđi u auto','Uđi u stan','Razgovor'].map(signOf),['car','door','talk'])
}
for(const k in ART)assert(icon(k).includes('<path'),k)
{
 const D=JSON.parse(readFileSync('../Assets/Street/world.json','utf8')),height=numbered(D.blocks),last=D.blocks.at(-1);assert.equal(height(last),heightOf(D.blocks.length-1));assert.equal(height([[],-987654321]),6)
 const make=buildTown({lanes:D.roads.slice(0,40),blocks:D.blocks.slice(0,300),height,triangulate:p=>p.slice(2).map((q,i)=>[0,i+1,i+2])});let r;do r=make.next();while(!r.done)
 const {data,index,count}=r.value;assert.equal(data.byteLength,count*16);let sum=0;for(const l of index)for(const [,n] of l.values())sum+=n;assert.equal(sum,count);assert.equal(count%3,0)
 for(const v of new Float32Array(data).filter((v,i)=>i%4===1))assert(v>=0&&v<20)
}
{
 // The player stands in the lower half of the disc and what lies ahead is above.
 const M=lens(130),at=(x,z)=>{const w=M[11]*z+M[15];return [(M[0]*x)/w,(M[9]*z+M[13])/w]};assert(Math.abs(at(0,0)[0])<1e-6&&at(0,0)[1]<-.35&&at(0,0)[1]>-.65);assert(at(0,130)[1]>.4)
 const light=c=>c.tone[2][0]+c.tone[8][0];assert(light(palette({night:1}))<light(palette({})));assert(light(palette({snow:1}))>light(palette({})))
}
const page=text('index.html'),css=text('hud.css'),app=text('app.js')
for(const p of PAGES)assert(page.includes('<button role="tab" data-page="'+p+'"')&&new RegExp('<section id="\\w+" data-page="'+p+'"').test(page),p)
// Nothing of the old bars stands on the picture any more: they are in the menu or in the hidden box.
const menu=page.slice(page.indexOf('<dialog id="gameMenu"'),page.indexOf('</dialog>',page.indexOf('<dialog id="gameMenu"'))),box=page.slice(page.indexOf('<div id="legacy" hidden>'),page.indexOf('<section id="routePanel"'))
for(const id of ['clockBar','walk','drive','fly','multi','rain','clouds','water','soundToggle','soundVolume','weatherSunny','weatherAuto','photo','full','models','cameraSettings','tourReturn','map','search'])assert(menu.includes('id="'+id+'"'),id+' is not in the menu')
for(const id of ['demolish','yardTop','yardBottom','fire','meArm','meHealth','meMoney','meRecord'])assert(!page.includes('id="'+id+'"'),id+' is gameplay only')
assert(!/Udari|borbi|oružja|sjedenje|kroše/i.test(menu))
assert(!/combat|wheel|reload|kick/.test(text('hud-touch.js')))
assert(!/id="(?:wheel|task|stars)"|world\.game/.test(text('street-hud.js')))
for(const id of ['az','mini','sector','pos','hints','weatherOpen','panelOpen'])assert(box.includes('id="'+id+'"'),id+' is not put away')
assert(/<fieldset data-world>[\s\S]*id="daytime"[\s\S]*id="rain"[\s\S]*<\/fieldset>/.test(menu),'time and weather belong to the shared world')
assert.equal(css.match(/@font-face\{font-family:Barlow/g).length,6);assert.equal(css.match(/@font-face\{font-family:Geist/g).length,2);assert(css.includes('font-family:"Playfair Display"'));assert(css.includes('SIL OPEN FONT LICENSE'),'the licence travels with the typeface');assert(!/fonts\.g|https?:\/\/(?!www\.w3)/.test(css.replace(/\/\*[\s\S]*?\*\//g,'')),'the typeface comes with the game')
for(const f of ['street-hud.js','hud-menu.js','hud-settings.js','hud-map.js','hud-route.js','hud-icons.js'])assert(!/\u2014/.test(text(f)),f)
// Escape frees the mouse and does not open the menu, and the game takes no key until the click.
const pause=app.slice(app.indexOf('function pauseGame('),app.indexOf("$('continueGame')"));assert(!/show(Modal)?\(/.test(pause)&&/hud\.free=/.test(pause));assert(app.includes('if(city.hud.free)return'))
assert(/\.hud\.pace\(shared\(\)\)/.test(app),'slow motion only alone')
console.log('PASS settings, prompts, symbols, map model, menu pages, Escape')
