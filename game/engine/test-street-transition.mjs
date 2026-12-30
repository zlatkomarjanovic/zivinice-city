import assert from 'node:assert/strict'
import {streetTransition} from './first-view.js'

// The final street frame must be copied synchronously, before the WebGL
// drawing buffer becomes invalid. Use the compositor to finish the fade.
function fixture({hidden=false,joining=false,reduced=false,blocked=false,empty=false}={}){
 const calls=[],win=new EventTarget(),doc=new EventTarget()
 const canvas=Object.assign(new EventTarget(),{ownerDocument:doc,width:3840,height:2160})
 let animation
 const still={style:{},setAttribute(k,v){this[k]=v},
  getContext(type,options){
   assert.equal(type,'2d');assert.equal(options.willReadFrequently,false)
   return {drawImage(source){
    assert.equal(source,canvas)
    calls.push('copy')
    if(blocked)throw Error('Surface unavailable')
   }}
  },
  animate(frames,options){
   calls.push('fade')
   assert.deepEqual(frames,[{opacity:1},{opacity:0}])
   return animation={...options,cancel(){calls.push('cancel')}}
  },
  remove(){calls.push('free')}
 }
 win.matchMedia=()=>({matches:reduced})
 Object.assign(doc,{defaultView:win,hidden,body:{classList:{contains:()=>joining}},createElement:()=>still})
 canvas.after=node=>{assert.equal(node,still);calls.push('show')}
 const handoff=streetTransition(canvas,()=>{calls.push('paint');return !empty})
 return {canvas,still,calls,doc,win,handoff,get animation(){return animation}}
}
for(const flags of [{hidden:true},{joining:true},{reduced:true}]){
 const f=fixture(flags)
 assert.equal(f.handoff,null);assert.deepEqual(f.calls,[])
}
for(const flags of [{blocked:true},{empty:true}]){
 const f=fixture(flags)
 assert.equal(f.handoff,null);assert.equal(f.calls.at(-1),'free')
 assert.ok(!f.calls.includes('show'))
}
for(const why of ['finish','cancel','resize','hidden','lost','close']){
 const f=fixture(),{handoff,still,calls}=f
 assert.deepEqual(calls,['paint','copy','show'])
 assert.deepEqual([still.width,still.height],[1920,1080])
 assert.equal(still['aria-hidden'],'true')
 assert.match(still.style.cssText,/pointer-events:none/)
 const moving=why==='finish'
 handoff.fade(moving);handoff.fade(moving)
 assert.equal(f.animation.duration,moving?145:330)
 if(why==='finish')f.animation.onfinish()
 if(why==='cancel')f.animation.oncancel()
 if(why==='resize')f.win.dispatchEvent(new Event('resize'))
 if(why==='hidden')f.doc.dispatchEvent(new Event('visibilitychange'))
 if(why==='lost')f.canvas.dispatchEvent(new Event('webglcontextlost'))
 if(why==='close')handoff.dispose()
 assert.deepEqual([still.width,still.height],[0,0])
 handoff.dispose();handoff.fade(false)
 assert.deepEqual(calls,['paint','copy','show','fade','cancel','free'])
}
console.log('Street fade uses one bounded snapshot and releases it on completion or interruption.')
