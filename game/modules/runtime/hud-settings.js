// The settings of one player, kept in this browser. Nothing in here changes the world of the
// others: time and weather are not settings, they live in the menu page "Okolina".
//
// Some switches of the engine are read once from the address while the town is built (lens.js,
// cascade.js, water-mirror.js). ahead() puts the saved choice there before that and tidy()
// takes it away again, so that a copied address stays clean. An address typed by hand wins.
export const KEY='zv-settings-v1'
const RANGE={scale:[50,100],plants:[30,100],traffic:[20,100],people:[20,100],fov:[-10,20],hud:[80,140],text:[90,140]}
const ONE={preset:['nisko','srednje','visoko','svoje'],distance:['low','standard','high'],fps:[0,30,45,60,90,120]}
export const PRESETS={
 nisko:{scale:65,distance:'low',shadows:0,mirror:0,smooth:1,detail:0,relief:0,fog:0,blur:0,plants:40},
 srednje:{scale:85,distance:'standard',shadows:1,mirror:0,smooth:1,detail:1,relief:1,fog:1,blur:0,plants:70},
 visoko:{scale:100,distance:'high',shadows:1,mirror:1,smooth:1,detail:1,relief:1,fog:1,blur:1,plants:100}
}
export const DEFAULTS={preset:'srednje',...PRESETS.srednje,auto:1,fov:0,fps:0,traffic:100,people:100,
 hud:100,text:100,calm:0,contrast:0,north:0,map:1}
// These need the town to be built again.
export const RELOAD=['shadows','mirror','smooth','detail']
export function clean(saved){
 const out={...DEFAULTS,...(Object.hasOwn(PRESETS,saved?.preset)?PRESETS[saved.preset]:{})}
 for(const k in DEFAULTS){
  const v=saved?.[k]
  if(RANGE[k]){if(Number.isFinite(v))out[k]=Math.min(RANGE[k][1],Math.max(RANGE[k][0],Math.round(v)))}
  else if(ONE[k]){if(ONE[k].includes(v))out[k]=v}
  else if(v===0||v===1||typeof v==='boolean')out[k]=+v
 }
 return out
}
export function address(search,s){
 const q=new URLSearchParams(search),more=[],put=(k,v)=>{if(!q.has(k))more.push(k+'='+v)}
 if(!s.smooth)put('taa','0')
 if(!s.shadows)put('cascades','0')
 if(!s.mirror)put('mirror','0')
 if(!s.detail){put('gpu','light');if(s.smooth)put('taa','1')}
 return more.length?(search?search+'&':'?')+more.join('&'):search||''
}
export function createSettings({storage,win=globalThis.window}={}){
 try{storage??=win?.localStorage}catch{storage=null}
 let s=clean();try{s=clean(JSON.parse(storage?.getItem(KEY)||'null'))}catch{}
 const built={...s},heard=new Set()
 const save=()=>{try{storage?.setItem(KEY,JSON.stringify(s))}catch{}}
 let before=null
 return {
  get values(){return s},
  get waiting(){return RELOAD.some(k=>s[k]!==built[k])},
  set(k,v){
   const next=clean({...s,...(k==='preset'?PRESETS[v]:{}),[k]:v})
   if(k!=='preset'&&k in PRESETS.visoko)next.preset=Object.keys(PRESETS).find(p=>Object.entries(PRESETS[p]).every(([a,b])=>next[a]===b))||'svoje'
   s=next;save();for(const f of heard)f(s,k)
  },
  reset(){s=clean();save();for(const f of heard)f(s,'preset')},
  listen(f){heard.add(f);f(s,'')},
  ahead(){
   const l=win?.location;if(!l)return
   const now=address(l.search,s);if(now===(l.search||''))return
   before=l.pathname+l.search+l.hash
   try{win.history.replaceState(win.history.state,'',l.pathname+now+l.hash)}catch{before=null}
  },
  tidy(){if(before){try{win.history.replaceState(win.history.state,'',before)}catch{}before=null}}
 }
}
export const settings=createSettings()
settings.ahead()
// Fog and motion blur are numbers that lens.js sets for every picture. A gate in front of the
// number leaves its rules alone and only holds the result at nothing.
export function gate(uniform,open){
 if(!uniform||uniform.gated)return
 let v=uniform.value;uniform.gated=true
 Object.defineProperty(uniform,'value',{get:()=>open()?v:0,set(n){v=n},enumerable:true,configurable:true})
}
