"""Estimated fruit trees, hedgerow groups and the wooded factory edge."""
from pathlib import Path
import json, math, random
from shapely import STRtree, Point, Polygon, LineString
A=Path(__file__).resolve().parents[1]/'Assets'
D=json.loads((A/'recipe.json').read_text('utf8'))
rng=random.Random(932)
obs=[Polygon(p).buffer(1.5) for _,p,*_ in D['buildings']]
obs.extend(LineString(p).buffer(w/2+1.5) for _,w,p,*_ in D['roads'] if len(p)>1)
obs.extend(Polygon(t).buffer(.6) for k,tt in D['zones'] if k not in ('forest','park','field') for t in tt)
index=STRtree(obs)
seen=set()
def mark(x,z):
    seen.add((round(x/3.7),round(z/3.7)))
for x,z,_ in D['trees']:mark(x,z)
pts=[]
def add(x,z,h):
    if (round(x/3.7),round(z/3.7)) in seen:return
    if len(index.query(Point(x,z),predicate='intersects')):return
    if math.hypot(x+411,z+453)<9 or math.hypot(x-115,z+303)<73:return
    mark(x,z)
    pts.append([round(x,2),round(z,2),round(h,2)])
# Tall cover between the row of homes and the old workshop roof in both frames.
for a,b,n in [((-412,-485),(-350,-396),85),((-424,-476),(-371,-401),46),((-351,-403),(-334,-419),26)]:
    for i in range(n):
        u=rng.random()
        add(a[0]+(b[0]-a[0])*u+rng.gauss(0,4),a[1]+(b[1]-a[1])*u+rng.gauss(0,4),rng.uniform(6,15.4))
for i,p,_,_,_,k,_ in D['buildings']:
    if k!='house':continue
    X,Z=Polygon(p).centroid.coords[0]
    if -276<X<188 and -410<Z<-110:continue
    near=math.hypot(X+380,Z+465)<380
    for j in range(6 if near else 2):
        a,b=rng.sample(p,2)
        x,z=rng.choice([a,b])
        s=1+rng.uniform(2.6,7.3)/max(1,math.hypot(x-X,z-Z))
        add(X+(x-X)*s,Z+(z-Z)*s,rng.triangular(3.3,13.8,8))
(A/'gardens.json').write_text(json.dumps(pts,separators=(',',':')),'utf8')
print('Garden trees',len(pts))
