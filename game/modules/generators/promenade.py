"""Tessellate a corridor of paving, roadside joints, planting beds and granite edging."""
from pathlib import Path
import json,math
import shapely as sh
A=Path(__file__).resolve().parents[1]/'Assets'
D=json.loads((A/'world.json').read_text('utf8'))
out=A/'Street'
out.mkdir(exist_ok=True)
extent=sh.box(-229,-380,239,-169)
roads=[(sh.LineString(p),w,n) for k,w,p,n,b in D['roads'] if k=='road' and sh.LineString(p).intersects(extent)]
route=sh.line_merge(sh.MultiLineString([l for l,w,n in roads if n=='Oslobođenja']))
asphalt=sh.union_all([l.buffer(w/2,cap_style='flat',join_style='mitre') for l,w,n in roads])
# The long apartment setback, civic corner and western row have substantially different forecourts.
walk=sh.union_all([route.buffer(6.7),route.buffer(10.6).intersection(sh.box(-189,-247,33,-181)),
    route.buffer(18.5).intersection(sh.box(28,-305,184,-203)),
    sh.Polygon([(143,-285),(155,-280),(173,-290),(170,-324),(142,-314)]),
    sh.Polygon([(-12,-257),(10,-264),(18,-239),(-6,-228)]),
    *[l.buffer(w/2+2.6,join_style='round') for l,w,n in roads if n in ('Alije Izetbegovića','Maršala Tita','I ulica')]])
walk=walk.intersection(extent)
edge=asphalt.boundary.intersection(walk.buffer(-.45)).intersection(extent.buffer(-1))
ribbon=asphalt.buffer(.48,quad_segs=3).difference(asphalt)
paving=sh.set_precision(walk.difference(asphalt),.001)
curb=[]
for l in sh.get_parts(edge):
    if l.geom_type!='LineString':continue
    for a,b in zip(l.coords,list(l.coords)[1:]):
        dist=math.dist(a,b)
        if dist<.12:continue
        count=max(1,round(dist/.94))
        for j in range(count):
            x=a[0]+(b[0]-a[0])*(j+.5)/count
            z=a[1]+(b[1]-a[1])*(j+.5)/count
            u=(b[0]-a[0])/dist
            v=(b[1]-a[1])/dist
            sign=-1 if asphalt.contains(sh.Point(x-.07*v,z+.07*u)) else 1
            curb.append([x,z,math.atan2(v,u)+(math.pi if sign<0 else 0),dist/count-.012])
def tris(poly):
    ret=[]
    for p in sh.get_parts(poly):
        if p.area<.005:continue
        for f in sh.get_parts(sh.constrained_delaunay_triangles(p.segmentize(2.3))):
            if f.area<.00001:continue
            ret.extend(list(f.exterior.coords)[:3])
    return ret
drains=[]
for s in range(14,int(route.length)-4,23):
    a,b=route.interpolate(s-.01),route.interpolate(s+.01)
    r=math.atan2(b.y-a.y,b.x-a.x)
    p=route.interpolate(s)
    for j in [-1,1]:
        x,z=p.x-3.13*j*math.sin(r),p.y+3.13*j*math.cos(r)
        if asphalt.boundary.distance(sh.Point(x,z))<.43:drains.append([x,z,r])
# Separate street-level contact shading is projected over the UV-mapped paving.
pieces=dict(tile=tris(paving.difference(ribbon)),edge=tris(ribbon.intersection(paving)),curb=curb,drain=drains)
for name,arr in pieces.items():
    print(name,len(arr))
    pieces[name]=[[round(q,5) for q in v] for v in arr]
(out/'walk.json').write_text(json.dumps(pieces,separators=(',',':')))
