// Numbers of a buffer that can be calculated again at any time: they leave the memory of the
// page as soon as they are on the graphics card. Whoever reads attribute.array afterwards gets
// them calculated once more. That happens after a lost graphics context, when the renderer
// fills its buffers again, and when a part of them is changed.
//   leanAttribute(attribute,make)    make() gives an array of the same kind and length
//   attribute.free()                 not on the card yet, but nobody needs them before that
//   attribute.renew()                make() would give something else now: upload it
export function leanAttribute(attribute,make){
 let data=attribute.array
 Object.defineProperty(attribute,'array',{configurable:true,enumerable:true,get:()=>data??=make(),set(v){data=v}})
 attribute.free=()=>{data=null}
 attribute.onUpload(()=>{data=null})
 attribute.renew=()=>{data=null;attribute.needsUpdate=true}
 attribute.lean=true
 return attribute
}
