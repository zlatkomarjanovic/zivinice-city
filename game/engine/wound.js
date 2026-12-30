// What a cut leaves of a tile, as plain data: used by scars.js on the page (from the graphics card),
// for the doorways and rooms of room-enter.js and room-live.js.
//   wound(src,here)      {e,was,parts,taken}: triangles to switch off (first index number and the three
//                        numbers that stood there), what is left of them, what was cut out
import {carve,pack,meet} from './tile-cut.js'
const within=(p,x,z)=>{let r=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const [a,b]=p[i],[c,d]=p[j];if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)r=!r}return r}
// Distance to a polygon's outline.
function outline(p,x,z){let best=1e9;for(let i=0;i<p.length;i++){const [a,b]=p[i],[c,d]=p[(i+1)%p.length],u=c-a,v=d-b,t=Math.min(1,Math.max(0,((x-a)*u+(z-b)*v)/(u*u+v*v||1)));best=Math.min(best,Math.hypot(x-a-t*u,z-b-t*v))}return best}

export const keyOf=(level,i,j)=>level+'/'+i+'/'+j
// The shell of a house as plain numbers: {box,poly,y,wall,roof}.
export const shell=l=>l.test?l:{...l,test:(x,Y,z)=>Y>l.y+.4&&(within(l.poly,x,z)||outline(l.poly,x,z)<.75)}

export function wound(src,here){
 const {base,step,stepY,cells,level}=src,e=[],was=[],parts=[],taken=new Map()
 for(const r of src.ranges){
  // Paving and ground throw no shadow. They stay, the car drives over them into the hole.
  // The dressed skin of a house (homes-dress.js) throws none either and has to go, so of
  // such a range only what lies flat is kept.
  const {cls,cell,two,cast}=r,keep=cls===0&&!cast,list=here.filter(c=>meet(c.reach,cells.subarray(cell*6,cell*6+6),.5));if(!list.length)continue
  const data=r.read?r.read():r,left=pack(base,step,stepY),lines=[],vols=[]
  for(const c of list){
   if(c.line)lines.push(shell(c.line))
   let out;if(c.take&&level===0&&cls<3){const own=taken.get(c.id)||taken.set(c.id,new Map()).get(c.id);out=own.get(cls);if(!out)own.set(cls,out=pack(base,step,stepY))}
   for(const v of c.vols)vols.push(out?{...v,out}:v)
  }
  const dead=carve({vertex:data.vertex,index:data.index,first:data.first,base,step,stepY,cls,two,flat:keep},vols,left,cls===0&&!two&&cast?lines:[])
  for(const d of dead){e.push(r.a+(r.tri?r.tri[d]:d)*3);const o=r.was||data.index;was.push(o[d*3],o[d*3+1],o[d*3+2])}
  if(left.n)parts.push({cls,cell,small:0,two,cast,bytes:left.bytes,n:left.n})
 }
 return {ids:here.map(c=>c.id),e:Uint32Array.from(e),was:Uint32Array.from(was),parts,taken:[...taken].map(([id,m])=>[id,[...m].filter(([,p])=>p.n).map(([cls,p])=>[cls,{n:p.n,bytes:p.bytes}])]).filter(([,l])=>l.length)}
}
