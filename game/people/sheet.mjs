// Contact sheets of the motions without the game: every row a motion, every column a moment.
//   node people/sheet.mjs <picture.jpg> [--who=huso] [--n=8] [--yaw=.7] [--w=150] [--h=230] Walk Idle ...
// A small painter of triangles with a depth buffer. sheet() also takes palettes of matrices, for
// the tests of the live body (forge-person.js).
import {readFileSync,writeFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {rigs,load} from './files.mjs'
import {readMesh} from '../people-stock.js'
import {poseLibrary,JOINTS,UNIT} from '../people-pose.js'
import {wayAt,written} from '../forge-moves.js'
const TONE={0:[150,150,155],1:[96,120,158],2:[70,72,84],3:[170,120,130],4:[214,170,142],5:[70,52,40]}
export async function body(doc,id){
 const p=doc.people.find(q=>q.id===id),mesh=readMesh(await load(p.files[0]),0),v=new DataView(mesh.data.buffer)
 const n=mesh.corners,pos=new Float32Array(n*3),kind=new Uint8Array(n)
 for(let i=0;i<n;i++){for(let k=0;k<3;k++)pos[3*i+k]=v.getInt16(i*24+2*k,true)/15000;kind[i]=mesh.data[i*24+9]}
 return {...p,mesh,pos,kind}
}
export function palette(rig,row,out=new Float32Array(JOINTS*16)){
 const r=Math.floor(row),f=row-r,m=rig.matrices,a=r*rig.width,b=a+(f?rig.width:0)
 for(let j=0;j<JOINTS;j++)for(let k=0;k<12;k++)out[j*16+(k%4)*4+(k>>2)]=(m[a+j*12+k]*(1-f)+m[b+j*12+k]*f)/UNIT
 for(let j=0;j<JOINTS;j++)out[j*16+15]=1
 return out
}
// cells: [{who,bones,yaw,label,floor}] rows of the same length. boxes: things to draw as wire boxes [x0,y0,z0,x1,y1,z1].
export function sheet(rows,file,{w=150,h=230,tall=2.05,wide=null,sink=.12,cam=.7,pitch=.12}={}){
 const cols=Math.max(...rows.map(r=>r.length)),W=cols*w,H=rows.length*h,img=Buffer.alloc(W*H*3,236),depth=new Float32Array(W*H).fill(-1e9)
 const scale=h/tall
 rows.forEach((row,R)=>row.forEach((cell,C)=>{
  if(!cell)return
  const {who,bones,yaw=cam,shift=[0,0,0]}=cell,{pos,kind,mesh}=who,n=pos.length/3,P=new Float32Array(n*3),c=Math.cos(yaw),s=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch)
  const put=(x,y,z,o,i)=>{const u=x*c+z*s,v=-x*s+z*c;o[i]=C*w+w/2+u*scale;o[i+1]=R*h+h-(y*cp-v*sp+sink)*scale;o[i+2]=v*cp+y*sp}
  for(let i=0;i<n;i++){
   let x=0,y=0,z=0
   for(let k=0;k<4;k++){
    const wt=mesh.data[i*24+20+k]/255;if(!wt)continue
    const m=mesh.data[i*24+16+k]*16,a=pos[3*i],b=pos[3*i+1],d=pos[3*i+2]
    x+=wt*(bones[m]*a+bones[m+4]*b+bones[m+8]*d+bones[m+12]);y+=wt*(bones[m+1]*a+bones[m+5]*b+bones[m+9]*d+bones[m+13]);z+=wt*(bones[m+2]*a+bones[m+6]*b+bones[m+10]*d+bones[m+14])
   }
   put(x+shift[0],y+shift[1],z+shift[2],P,3*i)
  }
  const x0=C*w,x1=x0+w-1,y0=R*h,y1=y0+h-1
  const tri=(A,B,D,tone,flat)=>{
   const ax=A[0],ay=A[1],bx=B[0],by=B[1],dx=D[0],dy=D[1],area=(bx-ax)*(dy-ay)-(by-ay)*(dx-ax);if(Math.abs(area)<1e-6)return
   const ux=B[0]-A[0],uy=B[1]-A[1],uz=(B[2]-A[2])*scale,vx=D[0]-A[0],vy=D[1]-A[1],vz=(D[2]-A[2])*scale
   let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const l=Math.hypot(nx,ny,nz)||1;const light=flat?1:.42+.62*Math.abs((nx*.35-ny*.62+nz*.7)/l)*(1)
   for(let y=Math.max(y0,Math.floor(Math.min(ay,by,dy)));y<=Math.min(y1,Math.ceil(Math.max(ay,by,dy)));y++)for(let x=Math.max(x0,Math.floor(Math.min(ax,bx,dx)));x<=Math.min(x1,Math.ceil(Math.max(ax,bx,dx)));x++){
    const px=x+.5,py=y+.5,u=((bx-px)*(dy-py)-(by-py)*(dx-px))/area,v=((dx-px)*(ay-py)-(dy-py)*(ax-px))/area,t=1-u-v
    if(u<0||v<0||t<0)continue
    const z=u*A[2]+v*B[2]+t*D[2],i=y*W+x;if(z<=depth[i])continue
    depth[i]=z;for(let k=0;k<3;k++)img[3*i+k]=Math.min(255,tone[k]*light)
   }
  }
  const at=i=>[P[3*i],P[3*i+1],P[3*i+2]],q=[[],[],[],[]]
  // The floor, a square of a metre and a half.
  const floor=cell.floor||0,f=(x,z,o)=>{put(x,floor,z,o,0);return o};tri(f(-.6,-.75,q[0]),f(.6,-.75,q[1]),f(.6,.75,q[2]),[205,200,190],1);tri(f(-.6,-.75,q[0]),f(.6,.75,q[2]),f(-.6,.75,q[3]),[205,200,190],1)
  for(const [a,b,c0,d,e,g,tone=[190,170,140]] of cell.boxes||[]){
   const v=[[a,b,c0],[d,b,c0],[d,e,c0],[a,e,c0],[a,b,g],[d,b,g],[d,e,g],[a,e,g]].map(p=>{const o=[];put(...p,o,0);return o})
   for(const [i,j,k,l] of [[0,1,2,3],[4,5,6,7],[0,1,5,4],[3,2,6,7],[1,2,6,5],[0,3,7,4]]){tri(v[i],v[j],v[k],tone);tri(v[i],v[k],v[l],tone)}
  }
  for(let i=0;i<mesh.index.length;i+=3)tri(at(mesh.index[i]),at(mesh.index[i+1]),at(mesh.index[i+2]),TONE[kind[mesh.index[i]]]||TONE[0])
  for(let y=y0;y<=y1;y++){const i=3*(y*W+x1);img[i]=img[i+1]=img[i+2]=200}
 }))
 const raw=file+'.rgb';writeFileSync(raw,img)
 const labels=JSON.stringify(rows.map(r=>r[0]?.label||''))
 const r=spawnSync('.venv/Scripts/python.exe',['-c',`import sys,json,os\nfrom PIL import Image,ImageDraw\nw,h,f=int(sys.argv[2]),int(sys.argv[3]),sys.argv[1]\ni=Image.frombytes('RGB',(w,h),open(f+'.rgb','rb').read());d=ImageDraw.Draw(i)\nfor k,t in enumerate(json.loads(sys.argv[4])):d.text((4,k*${h}+3),t,fill=(20,20,30))\ni.save(f,quality=90);os.remove(f+'.rgb')`,file,W,H,labels],{encoding:'utf8'})
 if(r.status)throw Error(r.stderr)
}
// A car beside the person: floor, seat, wheel.
const car=k=>[[Math.min(k*.45,k*1.1),0,-.9,Math.max(k*.45,k*1.1),.2,1],[Math.min(k*.52,k*1.04),.2,-.42,Math.max(k*.52,k*1.04),.4,.1],[Math.min(k*.52,k*1.04),.4,-.42,Math.max(k*.52,k*1.04),.95,-.3]],LOOK={CarIn:car(-1),CarOutL:[[-.35,0,-.9,.3,.2,1],[-.26,.2,-.42,.26,.4,.1]],CarInL:car(1),CarOut:[[-.3,0,-.9,.35,.2,1],[-.26,.2,-.42,.26,.4,.1]]}
if(process.argv[1]?.endsWith('sheet.mjs')){
 const a=process.argv.slice(2),flag=(k,d)=>a.find(v=>v.startsWith('--'+k+'='))?.slice(k.length+3)??d,[file,...names]=a.filter(v=>!v.startsWith('--'))
 const [doc]=rigs(),lib=poseLibrary(doc),who=await body(doc,flag('who','senad')),rig=lib.rigs[who.set],n=+flag('n',8)
 const list=names.length?names:Object.keys(rig.clips)
 sheet(list.filter(k=>rig.clips[k]).map(name=>{const c=rig.clips[name];return Array.from({length:n},(_,i)=>({who,label:name+' '+c.duration.toFixed(1)+'s',
  // Motions with a way of their own are shown on their way, next to what they are for.
  ...written[name]&&{shift:(w=>[w[0],0,w[1]])(wayAt(name,c.duration*i/(n-1)))},...name==='Vault'&&{boxes:[[-.7,0,.44,.7,1.05,.62]]},...name==='Hop'&&{boxes:[[-.6,0,.5,.6,.3,.62]]},...LOOK[name]&&{boxes:LOOK[name]},bones:palette(rig,c.start+Math.min(c.count-.01,i/(c.once?n-1:n)*c.count))}))}),file,{w:+flag('w',130),h:+flag('h',200),cam:+flag('yaw',.7)})
 console.log(file)
}
