# Sports pitches and water of the base map, 2 m cells, for open-lawns.js.
import sys,json,numpy as np
sys.path.insert(0,'.venv');from who import *
X0,Z0,N=-1024,-1324,1024;acc=np.zeros((N,N),bool)
for e in s['meshes']:
    if e['owner']!='app' or not isinstance(e.get('mat'),int):continue
    if s['materials'][e['mat']]['key'].split('#')[0] not in('pitch','water','square','plaza','path','road'):continue
    p=pos(e['geo']);ix=s['geos'][e['geo']].get('index')
    if ix:a,n,b=ix[:3];tt=np.frombuffer(B[a:a+n*b].tobytes(),dtype={2:np.uint16,4:np.uint32}[b]).astype(int)
    else:tt=np.arange(len(p))
    w=(np.c_[p,np.ones(len(p))]@np.array(e['m']).reshape(4,4))[:,:3][tt[:len(tt)//3*3]].reshape(-1,3,3)
    P=(w[:,:,[0,2]]-[X0,Z0])/2
    for t in P:
        a=np.maximum(0,np.floor(t.min(0)).astype(int));b=np.minimum(N-1,np.ceil(t.max(0)).astype(int))
        if (b<a).any():continue
        xs,zs=np.meshgrid(np.arange(a[0],b[0]+1)+.5,np.arange(a[1],b[1]+1)+.5);f=lambda p,q:(q[0]-p[0])*(zs-p[1])-(q[1]-p[1])*(xs-p[0])
        e3=[f(t[0],t[1]),f(t[1],t[2]),f(t[2],t[0])];acc[a[1]:b[1]+1,a[0]:b[0]+1]|=((e3[0]>=0)&(e3[1]>=0)&(e3[2]>=0))|((e3[0]<=0)&(e3[1]<=0)&(e3[2]<=0))
c=acc.copy();c[1:]|=acc[:-1];c[:-1]|=acc[1:];c[:,1:]|=acc[:,:-1];c[:,:-1]|=acc[:,1:]
f=c.ravel();ch=np.flatnonzero(np.diff(np.r_[0,f.astype(np.int8),0]));d=np.diff(np.r_[0,ch]);z=' '.join(np.base_repr(int(v),36).lower() for v in d)
print(c.sum()*4,'m2',len(z))
t=open('paved-mask.js',encoding='utf-8').read().replace('onPaving','onHard').replace('X0=%d,Z0=%d,N=%d'%(-1024,-1324,2048),'X0=-1024,Z0=-1324,N=1024').replace('(x-X0)','((x-X0)/2)').replace('(z-Z0)','((z-Z0)/2)')
i=t.index("const RUNS='");j=t.index("'\n",i+13)
t="// Pitches, water, roads and squares of the base map in cells of 2 m, one cell wider. Made by pitch-mask.py.\n"+t[t.index('const X0'):i]+"const RUNS='"+z+t[j:]
open('hard-mask.js','w',encoding='utf-8',newline='\n').write(t)
