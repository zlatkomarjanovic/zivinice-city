"""Clip fields and wood lots to mapped uses, roads and buildings for the web client."""
import json, math
from pathlib import Path
import shapely as sh
import numpy as np
A=Path('../Assets/Street')
D=json.loads((A/'world.json').read_text('utf8'))
C=json.loads(Path('../Reference/city.json').read_text('utf8'))
region=sh.box(-3998,-2998,3998,2998)
lots=[];woods=[];keep=[]
for i,t,p in C:
    if len(p)<4 or p[-1]!=p[0]:continue
    g=sh.Polygon(p).buffer(0).intersection(region)
    if g.is_empty:continue
    if t.get('natural')=='wood' or t.get('landuse')=='forest':woods.append(g)
    elif t.get('landuse')=='farmland' and not t.get('name'):lots.append((i,g))
    elif (t.get('landuse') in ('industrial','residential','farmyard','cemetery','commercial','grass','quarry')
          or t.get('natural')=='water' or t.get('leisure') or t.get('amenity') or 'building' in t):keep.append(g)
for k,w,p,name,b in D['roads']:
    margin=21 if k=='road' and w==8 else 5 if k=='road' else 3 if k=='rail' else 2
    keep.append(sh.LineString(p).buffer(w/2+margin,quad_segs=2))
keep.extend(sh.Polygon(p).buffer(4,quad_segs=1) for p,_ in D['blocks'])
for i,t,p in C:
    if t.get('amenity')=='fuel' and len(p)==1:keep.append(sh.Point(*p[0]).buffer(46))
avoid=sh.STRtree(keep)
def clear(g,margin=0):
    blockers=avoid.geometries[avoid.query(g,predicate='intersects')]
    if len(blockers):g=g.difference(sh.union_all(blockers))
    return g.buffer(-margin) if margin else g
wood=sh.union_all(woods)
rng=np.random.default_rng(1189)
trees=[]
for g in sh.get_parts(wood):
    if g.area<30:continue
    area=clear(g,1)
    x,y,u,v=g.bounds
    X,Y=np.meshgrid(np.arange(x,u,9.),np.arange(y,v,9.))
    q=np.column_stack([X.ravel(),Y.ravel()])+rng.uniform(-3.9,3.9,(X.size,2))
    q=q[sh.contains_xy(area,*q.T)]
    trees.extend([[round(x,1),round(z,1),int(rng.integers(8,18))] for x,z in q])
fields=[];planted=0
# Cut at the 20 m terrain grid. Each convex corner retains a consistent
# shared height even on the curved approaches and sloped forest edge.
for i,g in lots:
    farmland=clear(g.difference(wood))
    if farmland.area<60:continue
    x,z,u,v=farmland.bounds
    X,Z=np.meshgrid(np.arange(math.floor(x/20)*20,u,20),np.arange(math.floor(z/20)*20,v,20))
    x,z=X.ravel(),Z.ravel()
    cells=sh.box(x,z,x+20,z+20)
    sh.prepare(farmland)
    inside=sh.covers(farmland,cells)
    edge=(~inside)&sh.intersects(farmland,cells)
    triangles=[]
    if inside.any():
        p=sh.get_coordinates(cells[inside]).reshape(-1,5,2)
        triangles.extend(p[:,[0,1,2,0,2,3]].reshape(-1,2).tolist())
        planted+=400*int(inside.sum())
    for cell in sh.intersection(cells[edge],farmland):
        if cell.area<.8:continue
        q=sh.get_parts(sh.constrained_delaunay_triangles(cell))
        q=q[sh.area(q)>.035]
        if not len(q):continue
        p=sh.get_coordinates(q).reshape(-1,4,2)[:,:3]
        triangles.extend(p.round(2).reshape(-1,2).tolist())
        planted+=cell.area
    if triangles:
        fields.append(dict(id=i,angle=round((i%7)*.29,2),kind=0 if i==183800703 else int(i%4),tri=triangles))
assert planted>100000 and trees
print('Cultivated square kilometres',round(planted/1e6,3),'Lots',len(fields),'triangles',sum(len(x['tri'])//3 for x in fields),'woods',len(trees))
# Beyond the playable bounds, sample the same Copernicus tile used for the
# city. Retain high ridges without carrying detailed streets into the distance.
import tifffile
from scipy.ndimage import gaussian_filter, map_coordinates
dem=gaussian_filter(tifffile.imread('../Reference/dem.tif'),.9)
step=80
x,z=np.meshgrid(np.arange(-12000,12001,step),np.arange(-12000,12001,step))
height=map_coordinates(dem,[(45-44.448+z/111121)*3600,(.65+x/79598)*3600],order=1)-210
assert height.shape==(301,301) and np.isfinite(height).all()
far=dict(step=step,size=len(x),meters=height.round().astype(int).ravel().tolist())
(A/'landscape.json').write_text(json.dumps(dict(fields=fields,woods=trees,far=far),separators=(',',':')),'utf8')
