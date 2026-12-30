// Three surfaces of the square, seen in Walk01 581 to 622 s: flags laid in
// staggered courses, small square setts south of the fountain and the red
// brick of the Sebilj court. Drawn here as plain maps, one unit is one tile.
// The vertex colours carry the measured tone, the maps have a mean near one.
export const flagTile=2.4,settTile=.88,brickTile=.8
// Colours are finished surfaces, matched to each other in sunlit frames:
// brick is .7 of the flags in green and blue, the lane two thirds of them.
export const tones={flag:0x98968c,lane:0x7f7c76,edge:0x62615c,sett:0x9d9995,brick:0xb8957f,band:0x86837d}
// tile in millimetres, one course (deep), one piece (wide), shift per course
const layouts={
 flag:{size:512,tile:2400,deep:400,wide:600,shift:.5,joint:7,vary:.17,grain:.09,bevel:9},
 sett:{size:256,tile:880,deep:110,wide:110,shift:0,joint:17,vary:.2,grain:.1,bevel:11},
 brick:{size:256,tile:800,deep:100,wide:200,shift:.5,joint:5,vary:.24,grain:.1,bevel:5}
}
const cache=new WeakMap()
export function courtStone(T,key){
 const made=cache.get(T)||{};cache.set(T,made)
 if(made[key])return made[key]
 const {size,tile,deep,wide,shift,joint,vary,grain,bevel}=layouts[key]
 let seed=9157+size+deep
 const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const mm=tile/size,rows=tile/deep,cols=tile/wide
 const tone=Array.from({length:rows*cols},()=>[1-vary*rnd(),rnd()-.5])
 const colour=new Uint8Array(size*size*4),relief=new Uint8Array(size*size*4),height=new Float32Array(size*size)
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){
  const u=(i+.5)*mm,row=Math.floor((i+.5)*mm/deep)
  const across=((j+.5)*mm+(row%2)*shift*wide)%tile,col=Math.floor(across/wide)
  const a=u-row*deep,b=across-col*wide,gap=Math.min(a,deep-a,b,wide-b)
  // Half a joint belongs to each piece. Its corners are a little rounded.
  const stone=Math.min(1,Math.max(0,(gap-joint/2)/mm+.5)),rise=Math.min(1,Math.max(0,(gap-joint/2)/bevel))
  const [k,warm]=tone[row*cols+col],cloud=Math.sin(i*.049*3+Math.cos(j*.12))*Math.sin(j*.049*2+i*.03)
  const l=.93*(k*(1+.03*cloud+grain*(rnd()-.5)-(rnd()>.985?.16:0)))*stone+.27*(1-stone)
  const n=(j*size+i)*4,srgb=v=>Math.round(255*Math.min(1,Math.max(0,1.055*Math.max(v,.003)**(1/2.4)-.055)))
  colour[n]=srgb(l*(1+.05*warm));colour[n+1]=srgb(l);colour[n+2]=srgb(l*(1-.07*warm));colour[n+3]=255
  height[j*size+i]=Math.sqrt(rise)*4+rnd()*.35
 }
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){
  const at=(x,y)=>height[((y+size)%size)*size+(x+size)%size],n=(j*size+i)*4
  const dx=(at(i-1,j)-at(i+1,j))/(2*mm),dy=(at(i,j-1)-at(i,j+1))/(2*mm),l=Math.hypot(dx,dy,1)
  relief[n]=128+127*dx/l;relief[n+1]=128+127*dy/l;relief[n+2]=128+127/l;relief[n+3]=255
 }
 const map=(data,srgb)=>{
  const t=new T.DataTexture(data,size,size)
  t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter
  t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;if(srgb)t.colorSpace=T.SRGBColorSpace
  t.needsUpdate=true;return t
 }
 const m=new T.MeshStandardMaterial({map:map(colour,true),normalMap:map(relief,false),normalScale:new T.Vector2(1,1),
  vertexColors:true,roughness:.88,metalness:0,envMapIntensity:.6})
 m.name='court-'+key
 return made[key]=m
}
