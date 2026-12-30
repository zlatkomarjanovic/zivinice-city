// Where people can stand behind the houses, worked out from what the cooked town really has there:
// clotheslines, vegetable beds, sheds, tables, wood piles, fences (homes-dress.js, home-gardens.js).
// Writes folk-yard-data.js. Run it again after the town was cooked with other yards.
//   node folk-yards.mjs
import {readFileSync,openSync,readSync,writeFileSync} from 'node:fs'
import where from './engine/cook/where.cjs'
const RAW=where.raw,scene=JSON.parse(readFileSync(RAW+'scene.json')),fd=openSync(RAW+'geo.bin'),D=JSON.parse(readFileSync('../Assets/Street/world.json'))
const {floor,hypot,atan2,sin,cos,min,max,abs,round,PI}=Math
const bytes=(at,n)=>{const b=Buffer.alloc(n);readSync(fd,b,0,n,at);return b.buffer.slice(b.byteOffset,b.byteOffset+n)}
const floats=([at,n])=>new Float32Array(bytes(at,n*4))
// Everything solid as points in squares of one metre.
const solid=new Map(),K=(x,z)=>floor(x)*65536+floor(z)
const put=(x,z,r=0)=>{const k=K(x,z);let l=solid.get(k);if(!l)solid.set(k,l=[]);l.push(x,z,r)}
const clear=(x,z,r)=>{const n=Math.ceil(r+2.2);for(let i=-n;i<=n;i++)for(let k=-n;k<=n;k++){const l=solid.get((floor(x)+i)*65536+floor(z)+k);if(l)for(let q=0;q<l.length;q+=3)if(hypot(l[q]-x,l[q+1]-z)<r+l[q+2])return false}return true}
const line=(a,b,c,d,r=0)=>{const n=max(1,Math.ceil(hypot(c-a,d-b)/.35));for(let k=0;k<=n;k++)put(a+(c-a)*k/n,b+(d-b)*k/n,r)}
const SIZE={yard_shed:1.75,yard_pergola:2,yard_table_set:1.5,yard_clothesline:0,yard_bed_soil:.2,yard_firewood:.85,yard_barrel:.4,yard_pot:.3,yard_bin:.4},things={},had=new Set()
for(const s of scene.sets){
 const name=/^House part (yard_\w+)/.exec(s.name)?.[1];if(!name||had.has(name))continue;had.add(name)
 const m=new Float32Array(bytes(s.matrices,s.count*64)),l=things[name]=[]
 for(let k=0;k<s.count;k++){const o=k*16,x=m[o+12],z=m[o+14],L=hypot(m[o+8],m[o+10])||1,t={x,z,nx:m[o+8]/L,nz:m[o+10]/L};l.push(t)
  if(name==='yard_clothesline')line(x-t.nz*1.1,z+t.nx*1.1,x+t.nz*1.1,z-t.nx*1.1,.1);else put(x,z,SIZE[name]??.5)}
}
// Fences and beds. The soil of a bed is the only surface of that colour.
const beds=[],lin=v=>(v/=255)<=.04045?v/12.92:((v+.055)/1.055)**2.4,soil=[0x65,0x43,0x35].map(lin)
for(const m of scene.meshes)if(m.name==='Residential garden tile'){
 const g=scene.geos[m.geo],p=floats(g.pos),c=g.col?floats(g.col):null,n=p.length/3
 for(let q=0;q+3<n;q+=4){
  const P=[0,1,2,3].map(k=>[p[(q+k)*3]+m.m[12],p[(q+k)*3+2]+m.m[14]])
  for(let k=0;k<4;k++)line(...P[k],...P[(k+1)%4])
  if(c){const s=c.length/n,a=c[q*s+s*2]/soil[0],b=c[q*s+s*2+1]/soil[1],e=c[q*s+s*2+2]/soil[2];if(abs(a-b)<.03&&abs(b-e)<.03&&a>.8&&a<1.1)beds.push(P)}
 }
}
const houses=[],near=new Map(),N=(x,z)=>floor(x/24)*8192+floor(z/24)
D.blocks.forEach(([p],i)=>{if(!Array.isArray(p)||p.length<3)return;for(let k=0;k<p.length;k++)line(...p[k],...p[(k+1)%p.length])
 let a=0,x=0,z=0;for(let k=0;k<p.length;k++){const [u,v]=p[k],[q,w]=p[(k+1)%p.length];a+=u*w-q*v;x+=u;z+=v}
 const h={i,p,x:x/p.length,z:z/p.length,a:abs(a/2)};houses.push(h);const k=N(h.x,h.z);if(!near.has(k))near.set(k,[]);near.get(k).push(h)})
const inside=(p,x,z)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++)if((p[i][1]>z)!==(p[j][1]>z)&&x<(p[j][0]-p[i][0])*(z-p[i][1])/(p[j][1]-p[i][1])+p[i][0])c=!c;return c}
const around=(x,z,r=1)=>{const o=[];for(let i=-r;i<=r;i++)for(let k=-r;k<=r;k++)o.push(...near.get((floor(x/24)+i)*8192+floor(z/24)+k)||[]);return o}
const indoors=(x,z)=>around(x,z,2).some(h=>inside(h.p,x,z)),owner=(x,z)=>{let b=null,l=1e9;for(const h of around(x,z))for(const [u,v] of h.p){const d=hypot(u-x,v-z);if(d<l){l=d;b=h}}return b}
for(const [,w,p] of D.roads)for(let k=1;k<p.length;k++)line(p[k-1][0],p[k-1][1],p[k][0],p[k][1],min(2.1,w/2+.8))
const spots=[],taken=[],free=(x,z,r)=>!indoors(x,z)&&clear(x,z,r)&&!taken.some(t=>abs(t[0]-x)<3&&hypot(t[0]-x,t[1]-z)<3)
// kind: 0 room for one with his things, 1 room to play, 2 a real clothesline, 3 a real bed
const add=(x,z,yaw,kind)=>{spots.push([x,z,yaw,kind]);taken.push([x,z]);if(taken.length>60)taken.shift()}
for(const t of things.yard_clothesline||[])for(const s of [-1,1]){const x=t.x+t.nx*s*.62,z=t.z+t.nz*s*.62;if(free(x,z,.36)){add(x,z,atan2(-t.nx*s,t.nz*s),2);break}}
// The rows of the yard plan: whoever digs stands beside one.
for(const t of things.yard_bed_soil||[])for(const e of [-1,1]){const x=t.x+t.nx*e*.75,z=t.z+t.nz*e*.75;if(free(x,z,.3)){add(x,z,atan2(-t.nx*e,t.nz*e),3);break}}
for(const P of beds){const x=(P[0][0]+P[2][0])/2,z=(P[0][1]+P[2][1])/2
 out:for(let k=0;k<4;k++){const mx=(P[k][0]+P[(k+1)%4][0])/2,mz=(P[k][1]+P[(k+1)%4][1])/2,l=hypot(mx-x,mz-z);if(l>1.6)continue;const nx=(mx-x)/l,nz=(mz-z)/l,X=mx+nx*.42,Z=mz+nz*.42;if(free(X,Z,.33)){add(X,Z,atan2(-nx,nz),3);break out}}}
for(const h of houses){
 if(h.a<58||h.a>215)continue
 let done=0;for(const r of [2.2,1.35]){if(done)break
  for(let q=0;q<24&&!done;q++){const v=sin((h.i*24+q)*43.773+861)*19518.453,w=v-floor(v),[a,b]=h.p[(q*7+h.i)%h.p.length],[c,d]=h.p[(q*7+h.i+1)%h.p.length],L=hypot(c-a,d-b);if(L<3)continue
   for(const side of [-1,1]){const out=r+.35+w*2.4,x=a+(c-a)*(.15+.7*w)+(d-b)/L*side*out,z=b+(d-b)*(.15+.7*w)-(c-a)/L*side*out;if(owner(x,z)===h&&free(x,z,r)){add(x,z,atan2((d-b)/L*side,(c-a)/L*side)+(w-.5),r>2?1:0);done=1;break}}}}
}
const X0=min(...spots.map(s=>s[0]))-1,Z0=min(...spots.map(s=>s[1]))-1,out=new Uint8Array(spots.length*6)
spots.sort((a,b)=>N(a[0],a[1])-N(b[0],b[1])).forEach(([x,z,yaw,kind],i)=>{const u=round((x-X0)*5),v=round((z-Z0)*5);if(u>65535||v>65535)throw Error('too far');out.set([u&255,u>>8,v&255,v>>8,round((yaw/(2*PI)-floor(yaw/(2*PI)))*255),kind],i*6)})
writeFileSync('folk-yard-data.js','// Written by folk-yards.mjs from the cooked town: x, z, yaw, kind of every place behind a house.\nexport const X0='+X0.toFixed(2)+',Z0='+Z0.toFixed(2)+',YARDS=\''+Buffer.from(out).toString('base64')+'\'\n')
const n=[0,0,0,0];for(const s of spots)n[s[3]]++;console.log(Object.entries(things).map(([k,l])=>k+' '+l.length).join(', ')+'\nbeds '+beds.length+'\nplaces: small '+n[0]+', to play '+n[1]+', clothesline '+n[2]+', bed '+n[3]+', '+out.length+' bytes')
