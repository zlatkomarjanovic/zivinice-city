"""Apply a local, estimated industrial grade to the browser copy of the Blender mesh."""
from pathlib import Path
import json
import numpy as np
import shapely as sh
from shapely.ops import nearest_points

A=Path('../Assets')
out=A/'Street'
load=lambda p: json.loads(p.read_text(encoding='utf8'))
D=load(A/'world.json')
C=load(A.parent/'Reference'/'city.json')
corridor=load(out/'corridor.json')
homes=load(out/'homes.json')
# Industrial areas alongside the road and the two mapped Konjuh parcels.
# Target offsets in metres. These are not surveyed elevations.
depth={123201810:.42,222192624:.55,944714990:.74,606171443:.51}
zones={i:sh.Polygon(p).buffer(0) for i,t,p in C if i in depth and t.get('landuse')=='industrial'}
assert zones.keys()==depth.keys()
artery=sh.union_all([sh.LineString(p) for i,t,p in C if i in corridor['routeWays'] and t.get('ref')=='M-18'])
# The eastern approach cuts the forward wall of way 238964241 in the
# source data. Hold the rear wall and entrances in place. Recess only the
# highway-facing bay to clear the wall, glazing and rail in the simulation.
lot=next(i for i,(_,oid) in enumerate(D['blocks']) if oid==238964241)
poly=np.array(D['blocks'][lot][0])
original=sh.Polygon(poly)
front=original.distance(artery)
assert 3.4<front<3.6 and len(poly)==8
a,b=nearest_points(original,artery)
away=(np.array(a.coords[0])-np.array(b.coords[0]))/front
def recess(xz):
    d=(xz-np.array(b.coords[0]))@away
    fraction=np.clip((13.6-d)/(13.6-front),0,1)
    return xz+(fraction*(6.25-front))[:,None]*away
changed=recess(poly).round(3)
assert sh.Polygon(changed).is_valid and sh.Polygon(changed).distance(artery)>6.24
D['blocks'][lot][0]=changed.tolist()
for r in corridor['inventory']:
    if r['index']==lot:
        r['simulatedSetback']=True
        r['simulatedGap']=6.25
clear=sh.distance([sh.Polygon(p) for p,_ in D['blocks']],artery)
assert min(clear)>5.42
print('Min M-18 wall clearance to centreline',round(min(clear),3),'m')
def ramp(t):
    t=np.clip(t,0.,1.)
    return t*t*(3.-2.*t)

Z,X=np.mgrid[-4200:4201:20,-4200:4201:20]
region=(X>-840)&(X<960)&(Z>-1000)&(Z<2500)
pts=sh.points(X[region],Z[region])
lower=np.zeros(len(pts))
for i,g in zones.items():
    signed=sh.distance(g.boundary,pts)*np.where(sh.covers(g,pts),1.,-1.)
    lower=np.maximum(lower,depth[i]*ramp((signed+55)/75))
# Retain the arterial surface, its ramps and shoulders. Feather out at the centre.
lower*=ramp((sh.distance(pts,artery)-55)/76)
lower*=ramp((sh.distance(pts,sh.box(-123,-430,256,-126))-27)/80)
water=sh.union_all([sh.LineString(p) for k,w,p,_,_ in D['roads'] if k=='river'])
if not water.is_empty:
    lower*=ramp((sh.distance(pts,water)-30)/54)
delta=np.zeros_like(X,dtype=np.float64)
delta[region]=-np.round(lower,3)
assert -.741<=delta.min()<-.50 and delta.max()==0
assert max(abs(np.diff(delta,axis=k)).max() for k in (0,1))<.43
D['grid']=np.round(np.array(D['grid'])+delta,5).tolist()
def sample(x,z):
    u=np.clip(x/20+210,0,419.999)
    v=np.clip(z/20+210,0,419.999)
    i=u.astype(int);j=v.astype(int)
    a=u-i;b=v-j
    return ((1-a)*delta[j,i]+a*delta[j,i+1])*(1-b)+((1-a)*delta[j+1,i]+a*delta[j+1,i+1])*b

# Foundations and windows on the same building must move as one rigid structure.
centres=np.array([np.mean(p,axis=0) for p,_ in D['blocks']])
offset=sample(*centres.T).round(3)
near=np.flatnonzero((centres[:,0]>-940)&(centres[:,0]<1060)&(centres[:,1]>-1100)&(centres[:,1]<2600))
walls=sh.STRtree([sh.Polygon(D['blocks'][i][0]).buffer(0) for i in near])
for key,at in (('links',8),('doors',4)):
    for rec in homes[key]:rec[at]=round(rec[at]+offset[rec[0]],3)
for rec in corridor['facades']:rec[3]=round(rec[3]+offset[rec[0]],3)
for rec in corridor['inventory']:rec['padOffset']=float(offset[rec['index']])
flat={'park','yard','pitch','square','plaza','road','path','rail','water','stripe','grass','forest','field'}
geo=np.memmap(A/'mesh.bin',mode='r',dtype='<i4').reshape(-1,4)
start=0
with (out/'mesh.bin').open('wb') as f:
    for k,n,kind in D['parts']:
        part=geo[start:start+n]
        start+=n
        x,z=part[:,0],part[:,2]
        if kind or x.max()<-840000 or x.min()>960000 or z.max()<-1000000 or z.min()>2500000:
            f.write(part)
            continue
        h=sample(x*.001,z*.001)
        if k not in flat:
            # Keep roof, facade and trim triangles level, including long spans.
            mid=part[:,::2].reshape(-1,3,2).mean(axis=1)*.001
            active=np.flatnonzero((mid[:,0]>-840)&(mid[:,0]<960)&(mid[:,1]>-1000)&(mid[:,1]<2500))
            if len(active):
                q=sh.points(mid[active])
                at=walls.nearest(q)
                ok=sh.dwithin(q,walls.geometries[at],3.5)
                h.reshape(-1,3)[active[ok]]=offset[near[at[ok]],None]
        if k in {'flat','metal','wood','glass','tile','apricot'}:
            nearLot=np.flatnonzero((x>326000)&(x<351000)&(z>-316000)&(z<-295000))
            if len(nearLot):
                xz=part[nearLot,::2]*.001
                mask=sh.dwithin(sh.points(xz),original,.36)
                if mask.any():
                    part=part.copy()
                    part[nearLot[mask],::2]=np.rint(recess(xz[mask])*1000).astype(np.int32)
        if h.any():
            part=part.copy()
            part[:,1]+=np.rint(h*1000).astype(np.int32)
        f.write(part)
assert start==len(geo)
for k,d in (('world',D),('homes-graded',homes),('corridor-graded',corridor)):
    (out/(k+'.json')).write_text(json.dumps(d,separators=(',',':'),allow_nan=False),encoding='utf8')
print('Industrial pads',len(zones),'Grid cells',np.count_nonzero(delta),'Max lowering',-delta.min(),
      'Shifted foundations',np.count_nonzero(offset),'Shifted industrial buildings',np.count_nonzero(offset[corridor['industrial']]))
