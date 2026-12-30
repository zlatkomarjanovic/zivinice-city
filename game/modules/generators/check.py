"""Geometry and delivery smoke test, run from Source."""
import json,math,re
from pathlib import Path
from collections import Counter
import numpy as np
import shapely as sh
A=Path('../Assets')
D=json.loads((A/'world.json').read_text('utf8'))
geo=np.memmap(A/'mesh.bin',dtype='int32',mode='r').reshape(-1,4)
assert sum(n for key,n,t in D['parts'])==len(geo)
assert all(k in D['materials'] and n%3==0 for k,n,t in D['parts'])
assert all(len(line)==421 for line in D['grid']) and len(D['grid'])==421
for i in range(0,len(geo),200000):
    assert np.abs(geo[i:i+200000,:3]).max()<=14500000
buildings=[sh.Polygon(p) for p,i in D['blocks']]
assert len(buildings)==sum(D['stats'][:2])
idx=sh.STRtree(buildings)
for name,x,z,a in D['places']+[['Station viewpoint',-54.2,178.25,-2.092]]:
    p=sh.Point(x,z)
    assert abs(x)<4000 and abs(z)<3000 and math.isfinite(a)
    assert not len(idx.query(p,predicate='dwithin',distance=.48)),name
    assert all(math.hypot(x-u,z-v)>.6 for u,v,h in D['trees']),name
print('Validated',len(geo)//3,'triangles,',len(buildings),'footprints,',len(D['places']),'starts,',len(D['trees']),'trees')
print('Road and path lengths by class (km)',{k:round(sum(sh.LineString(p).length for t,w,p,n,b in D['roads'] if t==k)/1000,2) for k in ('road','path','rail','river')})
print('Named streets',len(set(n for n,p in D['streets'])))
page=Path('../Deliverables/Zivinice.html').read_text('utf8')
assert all(k not in page for k in ['__APP__','__PAYLOAD__','<script src=','<img src='])
assert (A/'Zivinice.blend').stat().st_size>1000000
assert 'Data and software licenses' in page and 'The MIT License' in page
print('Offline packaging OK')
