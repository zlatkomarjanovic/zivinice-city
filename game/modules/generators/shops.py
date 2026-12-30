"""Index OSM features and preserve coordinates without inventing a tenant or entrance."""
from pathlib import Path
import json,math
import shapely as sh
base=Path(__file__).resolve().parents[1]
assets=base/'Assets'
data=json.loads((base/'Reference'/'city.json').read_text('utf8'))
D=json.loads((assets/'world.json').read_text('utf8'))
foot=[sh.Polygon(p) for p,i in D['blocks'] if i not in D['openSites']]
bldg=sh.STRtree(foot)
roads=[sh.LineString(q) for typ,w,q,*_ in D['roads'] if typ in ('road','path')]
idx=sh.STRtree(roads)
points=[]
for oid,t,p in data:
    kind=t.get('shop') or (t.get('amenity') if t.get('amenity') in ('bank','cafe','restaurant','fast_food','pub','atm','fuel','nightclub','car_wash','clinic','veterinary','pharmacy','cinema') else None)
    if not kind:continue
    o=sh.Polygon(p).centroid if len(p)>2 else sh.Point(p[0])
    if abs(o.x)>3990 or abs(o.y)>2990:continue
    road=roads[idx.nearest(o)]
    eye=road.interpolate(road.project(o))
    if eye.distance(o)>70 or eye.distance(o)<2:eye=o
    if len(bldg.query(eye,predicate='dwithin',distance=.58)):
        for i in range(1,4000):
            x=eye.x+.69*math.sqrt(i)*math.cos(i*2.4)
            z=eye.y+.69*math.sqrt(i)*math.sin(i*2.4)
            if not len(bldg.query(sh.Point(x,z),predicate='dwithin',distance=.58)):
                eye=sh.Point(x,z);break
    points.append([t.get('name',''),kind,round(o.x,2),round(o.y,2),round(eye.x,2),round(eye.y,2),round(math.atan2(o.x-eye.x,eye.y-o.y),4),oid])
(assets/'shops.json').write_text(json.dumps(points,ensure_ascii=False),encoding='utf8')
print('Commercial map records',len(points),'named',sum(bool(v[0]) for v in points))
