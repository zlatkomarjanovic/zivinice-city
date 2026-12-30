import pickle,numpy as np,gzip,base64
rows=pickle.load(open('.venv/flat.pkl','rb'))
OWN={'civic-walk','promenade','monte-walk','boulevard-ground','boulevard','alije-ground','alije-roads','council','monte-parking','parking','park-layout','bingo-centre','konjuh-square','walk-start','walk-centre','walk-end','walk-school','walk-bulevar','school-kit','station-kit','elvisa','transport-finish','civic-surface','centre-square','brick-paving','council-paving','court-ground','fountain-paths','fuel','bingo-cross','culture','pijaca','markanova','church-parts','church','lily-park','mosque-mesh','landmark-sites','boulevard-terraces','monte-island','monte','school-lot','streets','road-infill','gater','portico','kugla','mosque-wing','station','campus-finish','avenue-beds'}
BAD=('grass','gravel','plaster','plastic','wood','roof','metal','glass','wall','travnj','trav','lawn','njiv','okućnice','krov')
X0,Z0,N=-1024,-1324,2048;acc=np.zeros((N*2,N*2),bool)
for (o,m,n),T in rows:
    if o not in OWN or any(b in (m+' '+n).lower() for b in BAD):continue
    P=(T[:,:,[0,2]]-[X0,Z0])*2
    for t in P:
        a=np.maximum(0,np.floor(t.min(0)).astype(int));b=np.minimum(2*N-1,np.ceil(t.max(0)).astype(int))
        if (b<a).any():continue
        xs,zs=np.meshgrid(np.arange(a[0],b[0]+1)+.5,np.arange(a[1],b[1]+1)+.5);f=lambda p,q:(q[0]-p[0])*(zs-p[1])-(q[1]-p[1])*(xs-p[0])
        e=[f(t[0],t[1]),f(t[1],t[2]),f(t[2],t[0])];k=((e[0]>=0)&(e[1]>=0)&(e[2]>=0))|((e[0]<=0)&(e[1]<=0)&(e[2]<=0))
        acc[a[1]:b[1]+1,a[0]:b[0]+1]|=k
# one metre in from every edge: a fence along the paving stays
for q in (1,):
    c=acc.copy();c[1:]|=acc[:-1];c[:-1]|=acc[1:];c[:,1:]|=acc[:,:-1];c[:,:-1]|=acc[:,1:];acc=c
for r in range(2):
    c=acc.copy();c[1:]&=acc[:-1];c[:-1]&=acc[1:];c[:,1:]&=acc[:,:-1];c[:,:-1]&=acc[:,1:];acc=c
M=acc[::2,::2]&acc[1::2,1::2]
f=M.ravel();ch=np.flatnonzero(np.diff(np.r_[0,f.astype(np.int8),0]));d=np.diff(np.r_[0,ch]);b36=lambda v:np.base_repr(v,36).lower()
z=' '.join(b36(int(v)) for v in d);print(M.sum(),'m2',len(z))
open('paved-mask.js','w',newline='\n').write("""// Squares, forecourts and car parks of the town, one bit per metre, half a metre in from their edge. No yard
// of a house, no hedge and no garden fence belongs on them. Made by paved.py from the last cook.
const X0=%d,Z0=%d,N=%d
const RUNS='%s'
let bits=null
export function onPaving(x,z){
 if(!bits){bits=new Uint8Array(N*N);let at=0,on=0;for(const r of RUNS.split(' ')){const n=parseInt(r,36);if(on)bits.fill(1,at,at+n);at+=n;on^=1}}
 const a=Math.floor(x-X0),b=Math.floor(z-Z0);return a>=0&&b>=0&&a<N&&b<N&&bits[b*N+a]===1
}
"""%(X0,Z0,N,z))
from struct import pack
import zlib
def png(f,a):
    h,w=a.shape;raw=b''.join(b'\0'+r.tobytes() for r in a);c=lambda t,d:pack('>I',len(d))+t+d+pack('>I',zlib.crc32(t+d));open(f,'wb').write(b'\x89PNG\r\n\x1a\n'+c(b'IHDR',pack('>IIBBBBB',w,h,8,0,0,0,0))+c(b'IDAT',zlib.compress(raw))+c(b'IEND',b''))
png('.venv/paved.png',(M*255).astype(np.uint8)[300:1700,300:1700])
