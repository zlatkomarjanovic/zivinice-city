// The radio in the car. R turns to the next station, Shift+R back, the wheel chooses while the
// list is open, 0 is off, comma and full stop change the volume. Real stations, live
// (radio-stations.js). Between two stations it hisses, after getting out it is heard dull through
// the doors for a few steps and then goes off.
//   const r=carRadio({storage,state,air,notice})   air: city.sound.radio, the mixer of the game
//     state()     {driving,x,z,paused,car}
//   r.key(e)  r.scroll(dy)  r.tick(dt)  r.station()  r.list  r.pick(id)  r.volume
import {STATIONS} from './radio-stations.js'
const {min,max,hypot}=Math,KEY='zv-radio'
export const PATIENCE=11
export function carRadio({storage=null,state,air=()=>null,notice=()=>{},stations=STATIONS,doc=globalThis.document}){
 const list=[{id:'off',name:'Radio isključen',place:''},...stations]
 let at=0,volume=.6,box=null,rows=[],open=0,ctx=null,out=null,tone=null,hiss=null,whistle=null,element=null,node=null,mode='off',wait=0,since=0,left=null,wasIn=false,told=false,serial=0,signal=0
 try{const s=JSON.parse(storage?.getItem(KEY)||'{}'),k=list.findIndex(q=>q.id===s.id);if(k>=0)at=k;if(Number.isFinite(s.volume))volume=min(1,max(0,s.volume))}catch{}
 const keep=()=>{try{storage?.setItem(KEY,JSON.stringify({id:list[at].id,volume}))}catch{}}
 function start(){
  const a=air();if(!a)return null
  if(ctx)return a
  ctx=a.ctx;out=ctx.createGain();out.gain.value=0
  // The speakers in the doors of an ordinary car: no deep bass, no brilliance.
  const low=ctx.createBiquadFilter(),box=ctx.createBiquadFilter();low.type='highpass';low.frequency.value=70;box.type='peaking';box.frequency.value=180;box.Q.value=.9;box.gain.value=3
  tone=ctx.createBiquadFilter();tone.type='lowpass';tone.frequency.value=11000;tone.Q.value=.5
  tone.connect(low);low.connect(box);box.connect(out);out.connect(a.to)
  const n=ctx.sampleRate*2|0,b=ctx.createBuffer(1,n,ctx.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*(.6+.4*Math.sin(i/n*6.283*5))
  const src=ctx.createBufferSource(),f=ctx.createBiquadFilter();src.buffer=b;src.loop=true;f.type='bandpass';f.frequency.value=2600;f.Q.value=.45;hiss=ctx.createGain();hiss.gain.value=0;src.connect(f);f.connect(hiss);hiss.connect(tone);src.start()
  const o=ctx.createOscillator();o.type='sine';o.frequency.value=900;whistle=ctx.createGain();whistle.gain.value=0;o.connect(whistle);whistle.connect(tone);o.start();whistle.osc=o
  return a
 }
 const slide=(p,v,t=.08)=>p.setTargetAtTime(v,ctx.currentTime,t)
 function silence(){
  serial++;if(element){element.pause();element.removeAttribute?.('src');element.load?.();element=null}
  node?.disconnect();node=null
 }
 function tune(){
  silence();since=0;told=false
  if(!at||!state().driving){mode='off';if(ctx){slide(hiss.gain,0);slide(whistle.gain,0)}return}
  const a=start();if(!a){mode='still';return}
  mode='tuning';wait=0;const my=serial,s=list[at]
  if(ctx){slide(hiss.gain,.16,.03);whistle.osc.frequency.setValueAtTime(500+at*140,ctx.currentTime);whistle.osc.frequency.exponentialRampToValueAtTime(2300-at*90,ctx.currentTime+.5);whistle.gain.setTargetAtTime(.012,ctx.currentTime,.05);whistle.gain.setTargetAtTime(0,ctx.currentTime+.4,.08)}
  element=a.element();element.crossOrigin='anonymous';element.preload='none';element.src=s.url
  signal=ctx?.createGain?.();if(signal){signal.gain.value=0;node=ctx.createMediaElementSource(element);node.connect(signal);signal.connect(tone)}
  const fail=()=>{if(my===serial&&mode!=='dead'){mode='dead';if(!told){told=true;notice(s.name+' se trenutno ne javlja.')}}}
  element.addEventListener('playing',()=>{if(my!==serial)return;mode='playing';if(ctx){slide(hiss.gain,0,.18);if(signal)slide(signal.gain,1,.22)}})
  element.addEventListener('error',fail);element.addEventListener('ended',fail)
  element.play()?.catch?.(e=>{if(e?.name!=='AbortError')fail()})
 }
 function pick(k){
  if(typeof k==='string')k=list.findIndex(s=>s.id===k)
  if(!(k>=0&&k<list.length))return false
  at=k;keep();tune();show();return true
 }
 const turn=n=>pick((at+n+list.length)%list.length)
 function setVolume(v){volume=min(1,max(0,Math.round(v*20)/20));keep();show()}
 // ---- the list ----
 function build(){
  if(box||!doc?.body)return
  const css=doc.createElement('style');css.textContent=`#carRadio{position:fixed;left:50%;bottom:112px;transform:translate(-50%,8px);z-index:6;width:min(290px,86vw);padding:10px;border-radius:14px;background:rgba(15,18,20,.8);box-shadow:0 10px 34px rgba(5,8,10,.34),inset 0 0 0 1px rgba(255,255,255,.1);backdrop-filter:blur(14px);color:#f2f4f4;opacity:0;visibility:hidden;transition:opacity .16s,transform .16s,visibility .16s;pointer-events:none}
#carRadio.on{opacity:1;visibility:visible;transform:translate(-50%,0);pointer-events:auto}#carRadio button{display:flex;width:100%;height:30px;padding:0 10px;justify-content:space-between;gap:12px;border-radius:8px;font:500 14px/1 var(--font,sans-serif);color:#c5cbce;background:none}
#carRadio button.now{background:#eff1f1;color:#191c1e}#carRadio small{font-size:12px;opacity:.72}#carRadio footer{display:flex;align-items:center;gap:10px;margin:8px 10px 2px;font-size:12px;color:#c5cbce}#carRadio i{flex:1;height:4px;border-radius:2px;background:rgba(255,255,255,.16);overflow:hidden}#carRadio i b{display:block;height:100%;background:#eff1f1}
@media(max-height:560px){#carRadio{bottom:12px}#carRadio button{height:25px}}`
  doc.head.append(css);box=doc.createElement('div');box.id='carRadio';box.setAttribute('role','group');box.setAttribute('aria-label','Radio u autu')
  rows=list.map((s,k)=>{const b=doc.createElement('button');b.type='button';b.innerHTML='<span></span><small></small>';b.children[0].textContent=s.name;b.children[1].textContent=s.place;b.onclick=()=>pick(k);box.append(b);return b})
  const f=doc.createElement('footer');f.innerHTML='<span>Glasnoća</span><i><b></b></i><span></span>';box.append(f);box.foot=f;doc.body.append(box)
 }
 function show(){
  build();open=3.2;if(!box)return
  rows.forEach((b,k)=>b.classList.toggle('now',k===at));box.foot.querySelector('b').style.width=volume*100+'%';box.foot.lastChild.textContent=mode==='dead'?'ne javlja se':', i .'
  box.classList.add('on')
 }
 function hide(){open=0;box?.classList.remove('on')}
 function key(e){
  if(!state().driving)return false
  if(e.code==='KeyR'){if(!e.repeat)open>0||!at?turn(e.shiftKey?-1:1):show();return true}
  if(e.code==='Comma'||e.code==='Period'){setVolume(volume+(e.code==='Comma'?-.05:.05));return true}
  if(/^Digit\d$/.test(e.code)&&!e.repeat){const k=+e.code.at(-1);if(k<list.length)pick(k);return true}
  return false
 }
 function scroll(dy){if(!(open>0)||!state().driving)return false;turn(dy>0?1:-1);return true}
 function tick(dt){
  const s=state()
  if(open>0){open-=dt;if(open<=0||!s.driving)hide()}
  if(s.driving!==wasIn){
   wasIn=s.driving
   if(s.driving){left=null;if(mode==='off'||mode==='dead')tune()}else{left={x:s.x,z:s.z,t:0};hide()}
  }
  if(mode==='off'){return}
  // The sound of the game is off: the radio waits for it.
  if(mode==='still'){if(s.driving&&air())tune();return}
  // Heard from outside: dull, quieter with every step, off after a few seconds.
  let near=1,dull=false
  if(left){left.t+=dt;const d=hypot(s.x-left.x,s.z-left.z);near=.42*max(0,1-d/14)*max(0,1-left.t/7);dull=true;if(near<=.004){left=null;silence();mode='off';if(ctx){slide(hiss.gain,0);slide(out.gain,0)}return}}
  if(mode==='tuning'&&(wait+=dt)>PATIENCE){mode='dead';silence();if(!told){told=true;notice(list[at].name+' se trenutno ne javlja.')}}
  if(mode==='dead'&&(since+=dt)>25){tune();return}
  if(!ctx)return
  slide(out.gain,s.paused?0:volume*volume*1.15*near,.09);slide(tone.frequency,dull?520:11000,.12)
  if(mode==='dead')slide(hiss.gain,since<2.5?.12:.018,.3)
 }
 // Nobody hears a tab in the background.
 doc?.addEventListener?.('visibilitychange',()=>{if(!ctx)return;if(doc.hidden)element?.pause?.();else if(mode==='playing')tune()})
 return {key,scroll,tick,pick,turn,show,hide,list,station:()=>at&&state().driving?{name:list[at].name}:null,
  get current(){return at?list[at]:null},get mode(){return mode},get volume(){return volume},set volume(v){setVolume(v)},get open(){return open>0},dispose(){silence();out?.disconnect();box?.remove()}}
}
