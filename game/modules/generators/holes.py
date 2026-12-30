# Small leftovers of lawn between paving, road and wall: finds them in the last cook and writes ground-holes-data.js.
import sys,json,numpy as np,collections
sys.path.insert(0,'.venv');from who import *
d=json.load(open('../Assets/Street/world.json',encoding='utf-8'));G=np.array(d['grid'])
from importlib import import_module
OWN=eval(open('paved.py').read().split('OWN=')[1].split('\n')[0])
SOFT=('grass','lawn','travnj','trava','soil','earth','sadni','zemlj','bed','cvije','clipped','hedge','gravel','sand','ballast')
X0,Z0,N,Q=-900,-1100,1500,3
W=N*Q;hard=np.zeros((W,W),np.uint8);hy=np.full((W,W),np.nan,np.float32)
def paint(T,val,ys):
    P=(T[:,:,[0,2]]-[X0,Z0])*Q
    for n,t in enumerate(P):
        a=np.maximum(0,np.floor(t.min(0)-.5).astype(int));b=np.minimum(W-1,np.ceil(t.max(0)).astype(int))
        if (b<a).any():continue
        xs,zs=np.meshgrid(np.arange(a[0],b[0]+1)+.5,np.arange(a[1],b[1]+1)+.5);f=lambda p,q:(q[0]-p[0])*(zs-p[1])-(q[1]-p[1])*(xs-p[0])
        e=[f(t[0],t[1]),f(t[1],t[2]),f(t[2],t[0])];s_=.0
        k=((e[0]>=s_)&(e[1]>=s_)&(e[2]>=s_))|((e[0]<=-s_)&(e[1]<=-s_)&(e[2]<=-s_))
        w=hard[a[1]:b[1]+1,a[0]:b[0]+1];w[k]=np.maximum(w[k],val)
        if val in(2,3):h=hy[a[1]:b[1]+1,a[0]:b[0]+1];h[k]=np.fmax(h[k],ys[n])
K,X=boxes()
for q in np.where((X[:,0]<X0+N)&(X[:,3]>X0)&(X[:,2]<Z0+N)&(X[:,5]>Z0)&(K[:,0]==0))[0]:
    t,i,j=K[q];e=s['meshes'][i];m=s['materials'][e['mat']] if isinstance(e.get('mat'),int) else {'key':'','name':''};o=e['owner'];nm=(m['key'].split('#')[0]+' '+e['name']).lower()
    if o=='app':
        k=m['key'].split('#')[0]
        val=1 if k=='road' else 2 if k in('path','square') else 0
        if not val:continue
    elif any(w in nm for w in SOFT):val=4
    elif o in OWN or o=='sidewalks':val=3
    else:continue
    g=s['geos'][e['geo']];p=pos(e['geo']);ix=g.get('index')
    if ix:a,n,b=ix[:3];tt=np.frombuffer(B[a:a+n*b].tobytes(),dtype={2:np.uint16,4:np.uint32}[b]).astype(np.int64)
    else:tt=np.arange(len(p))
    T=((np.c_[p,np.ones(len(p),np.float32)]@np.array(e['m'],np.float32).reshape(4,4))[:,:3])[tt[:len(tt)//3*3]].reshape(-1,3,3)
    T=T[(T[:,:,0].max(1)>X0)&(T[:,:,0].min(1)<X0+N)&(T[:,:,2].max(1)>Z0)&(T[:,:,2].min(1)<Z0+N)]
    if not len(T):continue
    c=T.mean(1);h=G[np.clip(c[:,2]/20+210,0,419).astype(int),np.clip(c[:,0]/20+210,0,419).astype(int)]
    NN=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]);A=np.linalg.norm(NN,axis=1);ok=(A>1e-3)&(abs(NN[:,1])>.93*A)&(abs(c[:,1]-h)<1.4)
    paint(T[ok],val,c[ok,1])
for b in d['blocks']:
    p=np.array(b[0],np.float32)
    if p[:,0].max()<X0 or p[:,0].min()>X0+N or p[:,1].max()<Z0 or p[:,1].min()>Z0+N:continue
    a=np.maximum(0,((p.min(0)-[X0,Z0])*Q).astype(int));e=np.minimum(W-1,((p.max(0)-[X0,Z0])*Q).astype(int)+1)
    xs,zs=np.meshgrid((np.arange(a[0],e[0]+1)+.5)/Q+X0,(np.arange(a[1],e[1]+1)+.5)/Q+Z0);c=np.zeros(xs.shape,bool)
    for i in range(len(p)):
        u,v=p[i-1];r,t=p[i];c^=((v>zs)!=(t>zs))&(xs<(u-r)*(zs-t)/((v-t) or 1e-9)+r)
    w=hard[a[1]:e[1]+1,a[0]:e[0]+1];w[c]=np.maximum(w[c],5)
free=(hard==0)
# runs of each row, joined to the row above: areas without a pixel loop
par=[]
def find(i):
    while par[i]!=i:par[i]=par[par[i]];i=par[i]
    return i
runs=[];prev=[]
for z in range(W):
    e=np.flatnonzero(np.diff(np.r_[0,free[z].astype(np.int8),0]));cur=[]
    for a,b in zip(e[::2],e[1::2]):
        i=len(par);par.append(i);runs.append((z,a,b));cur.append((a,b,i))
    k=0
    for a,b,i in cur:
        while k<len(prev) and prev[k][1]<=a:k+=1
        m=k
        while m<len(prev) and prev[m][0]<b:par[find(i)]=find(prev[m][2]);m+=1
    prev=cur
gr=collections.defaultdict(list)
for i,r in enumerate(runs):gr[find(i)].append(r)
out=[];tot=0
for rs in gr.values():
    n=sum(b-a for z,a,b in rs)
    if n<6 or n>70*Q*Q:continue
    z0,z1=min(r[0] for r in rs)-2,max(r[0] for r in rs)+3;a0,a1=min(r[1] for r in rs)-2,max(r[2] for r in rs)+2
    if z0<0 or a0<0 or z1>=W or a1>=W:continue
    M=np.zeros((z1-z0,a1-a0),bool)
    for z,a,b in rs:M[z-z0,a-a0:b-a0]=1
    D=M.copy();D[1:]|=M[:-1];D[:-1]|=M[1:];D[:,1:]|=M[:,:-1];D[:,:-1]|=M[:,1:]
    near=hard[z0:z1,a0:a1][D&~M];y=hy[z0:z1,a0:a1][D&~M];pav=((near==2)|(near==3)).mean();soft=(near==4).mean()
    if pav<.55 or soft>.02 or not np.isfinite(y).any():continue
    k=2 if (near==2).sum()>(near==3).sum() else 3
    out.append((round((a0+a1)/2/Q+X0,1),round((z0+z1)/2/Q+Z0,1),n/Q/Q,k));tot+=n/Q/Q
    # grown under its neighbours, in as few boxes as it takes
    rects=[];open_={}
    H=float(np.nanmedian(y))
    for z in range(D.shape[0]+1):
        now={}
        if z<D.shape[0]:
            e=np.flatnonzero(np.diff(np.r_[0,D[z].astype(np.int8),0]))
            for a,b in zip(e[::2],e[1::2]):now[(a,b)]=open_.pop((a,b),z)
        for (a,b),st in open_.items():rects.append([round((a+a0)*100/Q+X0*100),round((st+z0)*100/Q+Z0*100),round((b-a)*100/Q),round((z-st)*100/Q)])
        open_=now
    out[-1]+=(rects,H)
rows=[[round(o[5]*1000)]+[v for r in o[4] for v in r] for o in out]
txt=json.dumps(rows,separators=(',',':'))
open('ground-holes-data.js','w',newline='\n').write('// Made by holes.py. Each row: height of the paving around it in mm, then x, z, width, depth in cm per box.\nexport default '+txt+'\n')
print(len(out),round(tot),'m2',len(txt));print([o[:4] for o in sorted(out,key=lambda o:-o[2])[:60]])
