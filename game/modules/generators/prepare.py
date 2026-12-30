"""Compile local geodata to a compact metric scene recipe. x east, z south."""
from pathlib import Path
import json,gzip,math,random
from collections import Counter
import numpy as np,tifffile,shapely as sh
from scipy.ndimage import gaussian_filter,map_coordinates
from shapely.geometry import Polygon,Point,LineString,box
from shapely.strtree import STRtree
from shapely.ops import triangulate
from PIL import Image,ImageDraw
random.seed(758)
R=Path('../Reference')
A=Path('../Assets')
D=json.loads((R/'city.json').read_text(encoding='utf8'))
bounds=box(-4000,-3000,4000,3000)
dem=gaussian_filter(tifffile.imread(R/'dem.tif'),2)
# GLO-30 pixel centers on arc-second grid
def grid(span,step):
    z,x=np.mgrid[-span:span+1:step,-span:span+1:step]
    return (map_coordinates(dem,[(.552+z/111121)*3600,(.65+x/79598)*3600],order=1)-210).round(2).tolist()
grid16=grid(4200,20)
def inside(p):return abs(p[0])<4000 and abs(p[1])<3000
houses=[]; shapes=[]; roads=[]; streets=[]; zones=[]; trees=[]; markers=[]; wet=[]; area=[]; lines=[]; industrial=[]
def parts(g,typ):
    if g.geom_type==typ and not g.is_empty:yield g
    elif g.geom_type.startswith('Multi') or g.geom_type=='GeometryCollection':
        for x in g.geoms:yield from parts(x,typ)
def add(i,t,g):
    if g.area<9 or not inside(g.centroid.coords[0]):return
    shapes.append(g)
    houses.append([i,t,g])
def polygon(p):
    g=Polygon(p).buffer(0)
    return max(parts(g,'Polygon'),key=lambda x:x.area,default=None)
def zone(g,kind):
    for a in parts(g.intersection(bounds),'Polygon'):
        if a.area<1:continue
        if kind in ['park','forest']:area.append((a,kind))
        if kind=='water':wet.append(a)
        if kind=='yard':industrial.append(a)
        # Constrained triangulation preserves concave edges.
        tr=sh.constrained_delaunay_triangles(a.simplify(.3))
        zones.append([kind,[list(v.exterior.coords)[:3] for v in tr.geoms]])
for i,t,p in D:
    if len(p)<2:continue
    h=t.get('highway'); use=t.get('landuse')
    if p[0]==p[-1] and len(p)>3:
        g=polygon(p)
        if g is None:continue
        if 'building' in t:
            add(i,t,g);continue
        kind={'forest':'forest','industrial':'yard','commercial':'yard','meadow':'field','farmland':'field','grass':'park'}.get(use)
        if t.get('natural')=='water':kind='water'
        if t.get('leisure') in ['park','pitch']:kind=t['leisure']
        if t.get('amenity') in ['parking','marketplace','school']:kind='square'
        if h=='pedestrian':kind='plaza'
        if kind:zone(g,kind);continue
    if h in ('proposed','construction') or 'tunnel' in t:continue
    if t.get('railway')=='rail':k='rail';width=3.2
    elif t.get('waterway') in ['river','stream','canal']:k='river';width={'Spreča':13,'Gostelja':8,'Oskova':9}.get(t.get('name'),3.5)
    elif h:
        k='path' if h in ['path','footway','pedestrian','track'] else 'road'
        width={'primary':8,'secondary':7,'tertiary':6.6,'residential':5,'service':3.6,'track':2.7,'footway':1.8,'path':1.3}.get(h,5)
        if t.get('name') in ('Alije Izetbegovića','Oslobođenja','Maršala Tita'):width=7
    else:continue
    for L in parts(LineString(p).intersection(bounds),'LineString'):
        if L.length<.5:continue
        path=list(L.coords)
        roads.append([k,width,path,t.get('name',''),bool(t.get('bridge'))])
        lines.append(L.buffer(width/2+.45))
        if k=='river':wet.append(L.buffer(width/2))
        if k=='road' and t.get('name'):streets.append([t['name'],path])
print('OSM',len(houses),'roads',len(roads),flush=True)
osmIndex=STRtree([g.buffer(1.8) for g in shapes]+lines+wet)
hist=Counter()
with gzip.open(R/'ms.gz') as stream:
    for n,l in enumerate(stream):
        f=json.loads(l);p=f['geometry']['coordinates'][0]
        if abs(p[0][0]-18.65)>.052 or abs(p[0][1]-44.448)>.03:continue
        g=polygon([(round((x-18.65)*79598,2),round((44.448-y)*111121,2)) for x,y in p])
        if not g or g.area<24 or not inside(g.centroid.coords[0]):continue
        if len(osmIndex.query(g,predicate='intersects')):continue
        H=f['properties']['height']
        add(-n,{'building':'inferred',**({'height':round(H,1)} if 2.5<H<60 else {})},g)
        hist[H>0]+=1
print('MS',hist,flush=True)
blocks=STRtree(shapes+lines+wet)
ind=STRtree(industrial)
def clear(x,y,d=1.6):return inside((x,y)) and not len(blocks.query(Point(x,y),predicate='dwithin',distance=d))
buildings=[]
for i,t,g in houses:
    x,z=g.centroid.coords[0]
    g=sh.orient_polygons(g.simplify(.26))
    if g.is_empty or g.geom_type!='Polygon':continue
    p=list(g.exterior.coords)[:-1]
    a=g.area; kind=t['building']; core=abs(x)<340 and -900<z<120
    shed=kind in ['industrial','commercial','manufacture','warehouse','greenhouse'] or (a>270 and len(ind.query(g,predicate='intersects'))>0) or a>1800
    levels=int(t.get('building:levels',1 if a<62 or kind=='garage' else (2 if shed else (random.choice([4,5,6]) if a>235 and core else 3 if a>250 else random.choice([1,2,2])))))
    if i==198669873:levels=4
    if kind=='mosque':levels=3
    if kind=='train_station':levels=2
    h=float(t.get('height',levels*3.1+.25))
    roof='flat' if shed or kind=='mosque' or levels>3 else 'tile'
    if len(p)==4 and g.area/g.minimum_rotated_rectangle.area>.89 and roof=='tile':roof='hip'
    tris=[] if roof=='hip' else [list(v.exterior.coords)[:3] for v in sh.constrained_delaunay_triangles(g).geoms]
    buildings.append([i,p,round(h,2),levels,roof,('hall' if i==198669873 else 'mosque' if kind=='mosque' else 'shed' if shed else 'block' if levels>=3 else 'house'),tris])
    if a>85 and random.random()<.56:
        ang=random.uniform(0,6.28);r=math.sqrt(a)*.62+3
        tx=x+r*math.sin(ang);ty=z+r*math.cos(ang)
        if clear(tx,ty,2):trees.append([tx,ty,random.uniform(4.2,9.5)])
for a,k in area:
    x,y,u,v=a.bounds
    for _ in range(min(2500,int((u-x)*(v-y)/(38 if k=='park' else 205)))):
        tx=random.uniform(x,u);ty=random.uniform(y,v)
        if a.contains(Point(tx,ty)) and clear(tx,ty):trees.append([tx,ty,random.uniform(4,9 if k=='park' else 13)])
props=[]
for k,w,path,name,bridge in roads:
    if k!='road' or w<4.8:continue
    line=LineString(path)
    for j in range(6,int(line.length)-3,16):
        pt=line.interpolate(j); nxt=line.interpolate(j+1)
        if abs(pt.x)>1300 or abs(pt.y+230)>1250:continue
        sign=1 if j%32==6 else -1
        x=pt.x+(nxt.y-pt.y)*sign*(w/2+1.9);y=pt.y-(nxt.x-pt.x)*sign*(w/2+1.9)
        if clear(x,y,1.25):
            if sign>0:props.append([x,y])
            else:trees.append([x,y,random.uniform(5,10)])
# Select safe starting points on real streets or plaza, with sight lines toward each site.
for name,x,z,tx,tz in [('Oslobođenja',47,-248,118,-278),('Gradska uprava',-11,-334,16,-321),('Gradski park',55,-303,105,-298),('Bezistan',61,-127,107,-111),('Autobuska stanica',-54,182,-59,224),('Gradska pijaca',116,14,118,93),('Sportska dvorana',-117,-702,-148,-753),('Ciljuge',774,909,803,941)]:
    near=min((LineString(q) for k,w,q,n,b in roads if k in ('road','path')),key=lambda L:L.distance(Point(x,z)))
    if name!='Gradski park':x,z=near.interpolate(near.project(Point(x,z))).coords[0]
    if any(g.distance(Point(x,z))<1.2 for g in shapes):
        x,z=min(((X,Z) for X in range(round(x)-16,round(x)+17,2) for Z in range(round(z)-16,round(z)+17,2) if clear(X,Z)),key=lambda q:math.dist(q,(x,z)))
    markers.append([name,round(x,2),round(z,2),round(math.atan2(tx-x,z-tz),4)])
print('starts',markers,'trees',len(trees),'lights',len(props),'buildings',len(buildings))
data=dict(buildings=buildings,roads=roads,zones=zones,trees=[[round(a,2) for a in row] for row in trees],props=props,places=markers,streets=streets,grid=grid16,hills=grid(14400,120),stats=[sum(b[0]>0 for b in buildings),sum(b[0]<0 for b in buildings),sum(1 for _,t,g in houses if 'building:levels' in t)])
(A/'recipe.json').write_text(json.dumps(data,separators=(',',':'),ensure_ascii=False),encoding='utf8')
# Spatial quality control sheet
im=Image.new('RGB',(1600,1200),'#e1e8d8');draw=ImageDraw.Draw(im)
for k,w,q,n,b in roads:draw.line([(800+x/5,600+y/5) for x,y in q],fill='#448ebf' if k=='river' else '#999489',width=max(1,int(w/4)))
for i,p,*_ in buildings:draw.polygon([(800+x/5,600+y/5) for x,y in p],fill='#34536c' if i>0 else '#c45d3e')
im.save(R/'coverage.png')
