// Writes effects in the binary form that the Effekseer runtime reads (".efk", format 1610), so
// that the effects of this game are text in this repository and need no editor. Only the parts
// that the game uses are here: sprites with a texture sheet, forces, fades and colours.
// The order of the fields follows the loader of Effekseer 1.80.8 (Effekseer.EffectNode.cpp, MIT).
//   efk({textures:['smoke.png'],nodes:[{...}]})   see sprite() for the fields of a node
// Units here: metres, seconds, radians. A range is [least,most], one number stands for both.
const NONE=0x7ffffffe,FOREVER=0x3fffffff,FPS=60
const range=v=>Array.isArray(v)?v:[v,v]
const three=v=>v?v.map(range):[[0,0],[0,0],[0,0]]
class Out{
 constructor(){this.parts=[]}
 int(...v){for(const x of v){const b=Buffer.alloc(4);b.writeInt32LE(x|0);this.parts.push(b)}return this}
 float(...v){for(const x of v){const b=Buffer.alloc(4);b.writeFloatLE(x);this.parts.push(b)}return this}
 bytes(...v){this.parts.push(Buffer.from(v.map(x=>Math.max(0,Math.min(255,Math.round(x))))));return this}
 // The file has the larger bound first, everywhere.
 span(v,k=1){const [a,b]=range(v);return this.float(Math.max(a,b)*k,Math.min(a,b)*k)}
 frames(v){const [a,b]=range(v);return this.int(Math.round(Math.max(a,b)*FPS),Math.round(Math.min(a,b)*FPS))}
 vectors(v,k=1){const r=three(v);return this.float(...r.map(q=>Math.max(...q)*k),...r.map(q=>Math.min(...q)*k))}
 text(s){this.int(s.length+1);this.parts.push(Buffer.from(s+'\0','utf16le'));return this}
 get data(){return Buffer.concat(this.parts)}
}
const EASE={linear:1,quad:11,cubic:21},BLEND={solid:0,mix:1,add:2},FACE={camera:0,upright:1,free:2,turning:3,along:4}
// pva: place, speed and acceleration, or angle, turn and change of turn.
function pva(o,at,speed,change){
 o.int(1,96,-1,-1,-1,-1,-1,-1).vectors(at).vectors(speed,1/FPS).vectors(change,1/FPS/FPS)
}
// count, life, every, wait     how many, how long each lives, time between two, delay of the first
// follow                       true: moves on with the source after it was born
// at, speed, pull              place, velocity, acceleration (x,y,z)
// sphere | ring                birth on a sphere of this radius, or on a flat ring
// drag, swirl:{power,scale}    air resistance per second, turbulence
// angle, turn                  around the view axis, or [x,y,z] for face:'free'
// size:[from,to], ease         edge length in metres at birth and at the end
// tex, cells, once             index of the texture, cells per side of a sheet, played once in a life
// blend, glow                  mix, add, solid; factor on the colour, above 1 for HDR
// colour                       [r,g,b,a] 0..255 or two of them for a random one in between
// fadeIn, fadeOut              seconds
// face, quad:[w,h]             see FACE, shape of the sprite before size
function sprite(o,n,order){
 const life=range(n.life),mid=(life[0]+life[1])/2
 o.int(2,1,order)
 const bind=n.follow?2:1
 o.int(80,-1,-1,-1,-1,-1,-1,-1,n.count??FOREVER,bind,1,1,1,0,0).frames(life).span(n.every??0,FPS).span(n.wait??0,FPS)
 pva(o,n.at,n.speed,n.pull)
 const fields=[]
 if(n.drag)fields.push(()=>o.int(7).float(n.drag,0,0,0,0,0,0).int(0))
 if(n.swirl)fields.push(()=>o.int(1).float(n.swirl.power,0,0,0,0,0,0).int(0,n.swirl.seed??1).float(n.swirl.scale).int(1,0))
 o.int(fields.length);for(const f of fields)f()
 const flat=v=>v===undefined?[0,0,0]:Array.isArray(v)&&v.length===3?v:[0,0,v]
 pva(o,flat(n.angle),flat(n.turn),null)
 const [from,to]=Array.isArray(n.size)?n.size:[n.size,n.size]
 o.int(4,48,-1,-1,-1,-1).span(from).span(to).int(0,EASE[n.ease||'quad'],0,0)
 o.int(0)
 if(n.sphere)o.int(1).span(n.sphere).span([-Math.PI,Math.PI]).span([-Math.PI,Math.PI])
 else if(n.ring)o.int(3,32).span(n.ring).span(0).span(Math.PI*2).int(0,1).span([-.1,.1])
 else o.int(0).vectors(null)
 // depth: towards the eye by n.near metres, so that a puff does not cut the wall it sits on
 o.float(n.near??0).int(0,0).float(1,3.4e38).int(n.blend==='add'?0:1,0).float(0)
 // surface
 o.int(0).float(n.glow??1).int(n.tex??-1,-1,-1,-1,-1,-1,-1).int(BLEND[n.blend||'mix'])
 for(let k=0;k<7;k++)o.int(1,1)
 o.int(1,0)
 for(const f of [n.fadeIn,n.fadeOut])if(f)o.int(1).float(f*FPS,0,0,1);else o.int(0)
 if(n.cells){
  const c=1/n.cells,total=n.cells*n.cells,each=n.once?Math.max(1,Math.round(mid*FPS/total)):n.each??2
  o.int(2).float(0,0,c,c).int(each,n.cells,n.cells,n.once?0:1,n.once?0:total-1,0,1)
 }else o.int(0)
 o.int(0,0).float(0).int(0,-1,0,0).float(0).int(0).float(0).int(0,0)
 o.int(0,0).float(0,0,0)
 // sprite
 o.int(2,0,FACE[n.face||'camera'])
 const c=n.colour||[255,255,255,255]
 if(Array.isArray(c[0]))o.int(1).bytes(0,0,...[0,1,2,3].map(k=>Math.max(c[0][k],c[1][k])),...[0,1,2,3].map(k=>Math.min(c[0][k],c[1][k])))
 else o.int(0).bytes(...c)
 const [w,h]=n.quad||[1,1]
 o.int(0,0).float(-w/2,-h/2,w/2,-h/2,-w/2,h/2,w/2,h/2)
 o.int(0,0)
}
export function efk({textures=[],nodes}){
 const o=new Out();o.parts.push(Buffer.from('SKFE'));o.int(1610)
 o.int(textures.length);for(const t of textures)o.text(t)
 // normal pictures, distortion, sounds, models, materials, curves, made models, inputs, equations
 o.int(0,0,0,0,0,0,0,0,0)
 o.int(nodes.length,0).float(1).int(-1,0)
 o.int(-1,nodes.length);nodes.forEach((n,k)=>sprite(o,n,k))
 return o.data
}
