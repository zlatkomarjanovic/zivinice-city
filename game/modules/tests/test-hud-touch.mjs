import assert from 'node:assert/strict'
import {touchPad} from './hud-touch.js'
const log=[],state={},doc=Object.assign(new EventTarget(),{defaultView:new EventTarget(),body:new EventTarget()})
globalThis.KeyboardEvent=class extends Event{constructor(type,opts){super(type,opts);this.code=opts.code}}
for(const kind of ['keydown','keyup'])doc.body.addEventListener(kind,e=>log.push([e.type,e.code]))
const buttons=['run','car','use','jump'].map(id=>({
 dataset:{do:id},closest(){return this},setPointerCapture(){},setAttribute(k,v){this[k]=v},classList:{add(){},remove(){}}
}))
const [run,car,use,jump]=buttons
doc.createElement=()=>({dataset:{},setAttribute(){},querySelectorAll:s=>s==='button'?buttons:[],querySelector:()=>run})
const pad=touchPad({root:{append(){}},doc,state:()=>state}),box=pad.box
const down=(target,pointerId)=>box.onpointerdown({target,pointerId,button:0,preventDefault(){},stopPropagation(){}})
const expect=(...keys)=>assert.deepEqual(log.splice(0),keys.map(k=>[k[0]==='+'?'keydown':'keyup',k.slice(1)]))
pad.tick()
down(jump,8);box.onpointerup({pointerId:8});expect('+Space','-Space')
down(use,1);down(use,2);box.onpointerup({pointerId:1});expect('+KeyE')
box.onlostpointercapture({pointerId:2});box.onpointercancel({pointerId:2});expect('-KeyE')
down(run,3);box.onpointerup({pointerId:3});assert.equal(run['aria-pressed'],'true')
down(car,4);state.driving=true;pad.tick();expect('+ShiftLeft','+KeyF','-KeyF','-ShiftLeft')
assert.equal(box.dataset.mode,'drive');assert.equal(car['aria-label'],'Izađi iz auta')
down(jump,45);down(run,44);box.onclick({target:use,detail:0});expect()
box.onclick({target:car,detail:0});expect('+KeyF','-KeyF')
state.driving=false;state.riding='other';pad.tick()
assert.equal(box.dataset.mode,'drive')
down(use,21);down(car,22);box.onpointerup({pointerId:22});expect('+KeyF','-KeyF')
state.riding=null;pad.tick();down(run,5);doc.defaultView.dispatchEvent(new Event('blur'))
expect('+ShiftLeft','-ShiftLeft')
down(use,6);doc.hidden=true;doc.dispatchEvent(new Event('visibilitychange'));expect('+KeyE','-KeyE')
doc.hidden=false;down(run,7);box.onpointercancel({pointerId:7})
assert.equal(run['aria-pressed'],'false');expect('+ShiftLeft','-ShiftLeft')
down(car,8);doc.defaultView.dispatchEvent(new Event('pagehide'));expect('+KeyF','-KeyF')
state.menu=true;down(car,9);pad.tick();assert.equal(box.dataset.mode,'none');expect()
state.menu=false;state.photo=true;pad.tick();assert.equal(box.dataset.mode,'none')
state.photo=false;pad.tick();assert.equal(box.dataset.mode,'foot')
for(const overlay of ['joining','cinema']){
 down(run,10);box.onpointerup({pointerId:10})
 doc.body.classList={contains:k=>k===overlay}
 pad.tick();expect('+ShiftLeft','-ShiftLeft');assert.equal(box.dataset.mode,'none')
 delete doc.body.classList;pad.tick()
}
console.log('PASS simultaneous touches, cancelled input, driving, assistive click and lost focus')
