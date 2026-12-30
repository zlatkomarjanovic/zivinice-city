"""Index public POIs, the M-18, industrial land and eligible facades from Source.
Run the same build after updating the base map to keep footprint indices aligned.
"""
from pathlib import Path
import math, json, collections, sys
import numpy as np
import shapely as sh

A=Path('../Assets')
D=json.loads((A/'world.json').read_text('utf8'))
B=json.loads((A/'recipe.json').read_text('utf8'))['buildings']
C=json.loads((A.parent/'Reference'/'city.json').read_text('utf8'))
shops=json.loads((A/'shops.json').read_text('utf8'))
assert all(ident==rec[0] for rec,(_,ident) in zip(B,D['blocks']))
area=sh.box(-4000,-3000,4000,3000)
walls=np.array([sh.Polygon(p).buffer(0) for p,_ in D['blocks']])
lookup=sh.STRtree(walls)
indices={b[0]:i for i,b in enumerate(B)}
ways={i:t for i,t,p in C if 'building' in t}
ind=[(i,sh.Polygon(p).buffer(0)) for i,t,p in C if t.get('landuse')=='industrial' and len(p)>3 and p[0]==p[-1]]
zones=sh.STRtree([g for _,g in ind])
zmap=collections.defaultdict(list)
for idx,j in zip(*zones.query(walls,predicate='intersects')):zmap[int(idx)].append(ind[j][0])
# Include the clipped continuations at both map boundaries, not just downtown.
artery={i:sh.LineString(p).intersection(area) for i,t,p in C if t.get('ref')=='M-18' and t.get('highway')=='primary'}
hwy=sh.unary_union(list(artery.values()))
hdist=sh.distance(walls,hwy)
main=set(np.where(hdist<=35)[0].tolist());industrial=set(zmap)
roads=[];radii=[];surfaces=[]
for k,w,p,n,bridge in D['roads']:
    line=sh.LineString(p)
    surfaces.append(line.buffer(w/2,join_style='round'))
    if bridge or k!='road':continue
    roads.append(line);radii.append(w/2)
near=sh.STRtree(roads)
for i,t,p in C:
    if len(p)>3 and p[0]==p[-1] and (t.get('natural')=='water' or t.get('leisure') in ('park','pitch')):
        surfaces.append(sh.Polygon(p).buffer(0))
avoid=sh.STRtree(surfaces)
landmarks={198669875,198669873,198669886,238958083,198670558,238953628,238959778,835820898,198669879,
           238953781,238964237,944704830,238647713,944706704,944706705,944706706,944706707,944706708,
           944706712,944706714,944706717,944706719,944706720,944706721,-136348}
fuel={885024105,885025216,966830326,123452436,222765620}
kinds={'industrial','manufacture','warehouse','commercial','retail'}
private={'residential','house','terrace','garage','apartments','detached','farm_auxiliary'}
# POIs govern labels only where the mapped point lies in the footprint, or
# where an individual building way already has an explicit nonresidential tag.
named=collections.defaultdict(list)
for name,typ,x,z,*_,oid in shops:
    if typ in ('atm','fuel','cinema'):continue
    inside=lookup.query(sh.Point(x,z),predicate='within')
    if len(inside)==1:named[int(inside[0])].append((name,typ,oid))

def mid(a,b):return ((a[0]+b[0])/2,(a[1]+b[1])/2)
def dist(a,b):return math.hypot(a[0]-b[0],a[1]-b[1])
def moved(a,v,L):return (a[0]+v[0]*L,a[1]+v[1]*L)
def height(x,z):
    u=max(0,min(419.999,x/20+210));v=max(0,min(419.999,z/20+210))
    i=int(u);j=int(v);a=u-i;b=v-j;g=D['grid']
    return (g[j][i]*(1-a)+g[j][i+1]*a)*(1-b)+(g[j+1][i]*(1-a)+g[j+1][i+1]*a)*b
def allnear(geom,tree,source):
    return [source[j] for j in tree.query(geom,predicate='intersects')]
def eye(g):
    # Find a camera in front of the POI on a mapped, non-bridge carriageway.
    pt=g if g.geom_type=='Point' else g.centroid
    target=(pt.x,pt.y)
    road=roads[int(near.nearest(pt))]
    at=road.project(pt)
    for off in (0,4,-4,8,-8,15,-15,23,-23,34,-34,52,-52):
        q=road.interpolate(max(0,min(road.length,at+off)))
        if q.distance(pt)<3 or abs(q.x)>=3998 or abs(q.y)>=2998:continue
        if len(lookup.query(q,predicate='dwithin',distance=.64)):continue
        return [round(q.x,2),round(q.y,2),round(math.atan2(pt.x-q.x,q.y-pt.y),4)]
    return None

def faceplan(idx):
    i,p,h,n,roof,kind,_=B[idx]
    t=ways.get(i,{})
    if i in landmarks|fuel or t.get('building') in private:return
    role=t.get('building')
    label=t.get('name','')
    shop=t.get('shop','')
    info=None
    if t.get('amenity')=='school' or role=='school':
        info='school'
    elif role in kinds:
        info='trade' if role=='commercial' else 'factory'
    elif shop or (label=='Prodavnica Franko'):
        info='retail'
    elif named[idx]:
        label,shop,_=next((q for q in named[idx] if q[0]),named[idx][0])
        info='retail'
    elif idx in industrial and kind=='shed' and walls[idx].area>270 and role in (None,'yes'):
        info='hall'
    elif idx in main and kind=='shed' and walls[idx].area>600 and role in (None,'yes'):
        info='hall'
    if not info:return
    if t.get('amenity') and t.get('amenity')!='school':return
    if shop in ('car_repair','car_parts','trade','car_wash'):info='garage'
    if shop in ('car','supermarket','mall','furniture'):info='market'
    if info=='market' and h<5.5:info='retail'
    if info=='retail' and walls[idx].area<53:return
    X,Z=(sum(v)/len(p) for v in zip(*p));Y=height(X,Z)
    # Screen all full facade strips against the original wall and neighbors.
    faces=[]
    for e,(a,b) in enumerate(zip(p,p[1:]+p[:1])):
        w=dist(a,b)
        if w<5.2:continue
        m=mid(a,b);v=((b[1]-a[1])/w,(a[0]-b[0])/w)
        pa=sh.Point(m)
        if abs(height(*m)-Y)>1.4:continue
        step=sh.LineString([moved(q,v,.32) for q in (a,b)]).buffer(.19,cap_style='flat')
        if len(lookup.query(step,predicate='intersects')) or len(avoid.query(step,predicate='intersects')):continue
        j=int(near.nearest(pa));L=roads[j]
        q=L.interpolate(L.project(pa));x,z=q.x,q.y
        d=pa.distance(q)
        if d<.1:continue
        facing=((x-m[0])*v[0]+(z-m[1])*v[1])/d
        clearance=max(.55,d-radii[j])
        score=facing*17+min(w,42)*.49-min(92,clearance)*.305
        depth=min(34 if idx in industrial and info in ('factory','hall') else 17,max(1.55,clearance+.18))
        faces.append((score,e,w,m,v,depth))
    if not faces:return
    faces.sort(reverse=True)
    _,e,w,m,v,depth=faces[0]
    side=next((j for _,j,w2,m2,v2,d2 in faces[1:] if w2>=10 and v[0]*v2[0]+v[1]*v2[1]<.72),-1)
    a,b=p[e],p[(e+1)%len(p)]
    # Irregular aprons end at existing hardscape or at the first actual obstacle.
    yard=sh.Polygon([a,b,moved(b,v,depth),moved(a,v,depth)])
    if depth>17:
        # Keep extended loading courts inside mapped industrial land.
        bounds=sh.union_all([g for z,g in ind if z in zmap[idx]])
        yard=yard.intersection(bounds)
        if yard.is_empty:yard=sh.Polygon([a,b,moved(b,v,17),moved(a,v,17)])
    blockers=allnear(yard,avoid,surfaces)+allnear(yard,lookup,walls)+allnear(yard,parking,old)
    clean=yard.difference(sh.union_all(blockers))
    anchor=sh.Point(moved(m,v,.3))
    candidates=[g for g in sh.get_parts(clean) if g.area>3 and g.distance(anchor)<.5]
    pad=max(candidates,key=lambda g:g.area,default=None)
    tris=[];reach=.46
    if pad is not None:
        old.append(pad)
        for tri in sh.get_parts(sh.constrained_delaunay_triangles(pad.segmentize(3.5))):
            if tri.area>.001:tris.extend([[round(u,3),round(z,3)] for u,z in list(tri.exterior.coords)[:3]])
        for k in (1.8,1.4,1,.68):
            stripe=sh.Polygon([moved(q,v,t) for q,t in ((a,.02),(b,.02),(b,k),(a,k))])
            if pad.buffer(.02).covers(stripe):
                reach=k;break
    return [idx,e,side,round(Y,3),h,info,label,reach,tris]
old=[];facades={};visible={}
for idx in range(len(B)):
    if idx not in main|industrial and idx not in named and not ways.get(B[idx][0],{}).get('building') in kinds|{'school'}:continue
    parking=sh.STRtree(old)
    f=faceplan(idx)
    if f:facades[idx]=f

# Regions, public institutions, recognizable shop units and facilities. Select
# distinct records and deduplicate already represented sites where applicable.
features=[]
titles={1334645144:'Stara policijska stanica',1334645140:'Apoteka Adonis',1374576771:'Biblioteka',
         4786179738:'Bingo Petrol · M-18',8230214371:'IN VIVO · Željeznička',842390977:'IN VIVO · M-18',
         4755125572:'Pumpa · M-18 i M-17.1',2317021142:'Pumpa · Istočni prilaz',
         944846880:'Željeznička stanica Živinice',123201810:'Konjuh · sjever',222192624:'Konjuh · hale'}
anonymous={'school':'Škola','kindergarten':'Vrtić','library':'Biblioteka','soccer':'Nogometno igralište',
           'fire_station':'Vatrogasni dom','hostel':'Hostel','charging_station':'Punjač za vozila',
           'fountain':'Fontana','bus_station':'Autobuska stanica','car_repair':'Autoservis',
           'car_wash':'Autopraonica','furniture':'Namještaj','fuel':'Pumpa','police':'Policija',
           'restaurant':'Restoran','bank':'Banka','cafe':'Kafić','bakery':'Pekara',
           'car':'Autosalon','greengrocer':'Voćara','kiosk':'Kiosk','hairdresser':'Frizerski salon'}
for i,t,p in C:
    if not p or 'highway' in t or t.get('building') in private:continue
    if t.get('landuse') and t['landuse'] not in ('industrial','commercial'):continue
    if i in (1334636684,1497208115,14212622188,222656218,606171443,1602273852):continue
    typ=t.get('amenity') or t.get('shop') or t.get('tourism') or t.get('sport') or t.get('leisure') or t.get('landuse') or t.get('building')
    if not typ or typ in ('atm','telephone','post_box','taxi'):continue
    if i in indices:geom=walls[indices[i]]
    elif len(p)==1:geom=sh.Point(p[0])
    elif len(p)>3 and p[0]==p[-1]:geom=sh.Polygon(p).buffer(0)
    else:continue
    if not area.covers(geom.centroid):continue
    name=titles.get(i,t.get('name',''))
    rank=0 if i in indices or i in titles else 1
    if not name:
        if typ not in anonymous:continue
        name=anonymous[typ]
        rank=2 if typ in ('kindergarten','library','school','fire_station','hostel','charging_station','fountain','bus_station','soccer') else 3
    idx=indices.get(i)
    if idx is None and len(p)==1:
        inside=lookup.query(geom,predicate='within')
        if len(inside)==1:idx=int(inside[0])
    if i==1374579656:idx=indices.get(238958083)
    if i==2480236012:idx=indices.get(198669879)
    if i==1334645140:idx=indices.get(238647713)
    if i==1106806659:idx=indices.get(238690823)
    if i==198669884:idx=None
    pt=eye(geom)
    if pt is None:continue
    if i in indices and rank==0 and idx in facades:
        e=facades[idx][1]
        poly=B[idx][1]
        m=mid(poly[e],poly[(e+1)%len(poly)])
        pt=eye(sh.Point(m)) or pt
    features.append((rank,i,name,typ,idx,pt,'node' if len(p)==1 else 'way'))
features.sort()
assert len(features)>=100
important=[];seen=collections.Counter()
for rank,i,name,typ,idx,pt,source in features[:100]:
    seen[name]+=1
    if seen[name]>1:name+=' · '+str(seen[name])
    if typ=='fuel':mode='fuel scene'
    elif idx in facades:mode='estimated street facade'
    elif idx is not None and B[idx][0] in landmarks:mode='existing landmark'
    elif idx is not None:mode='base footprint'
    elif i in (123201810,222192624):mode='existing Konjuh models'
    else:mode='map destination only'
    important.append(dict(osm=source+'/'+str(i),name=name,kind=typ,building=idx,view=pt,model=mode,
                          unconfirmed='current use, facade proportions, entrance position'))

inventory=[]
for idx in sorted(main|industrial|set(facades)):
    oid=B[idx][0]
    f=facades.get(idx)
    mode=('existing landmark' if oid in landmarks else 'fuel scene' if oid in fuel else
          'estimated '+f[5]+' facade' if f else 'base footprint')
    inventory.append(dict(index=idx,osm='way/'+str(oid) if oid>0 else None,
        source='osm' if oid>0 else 'ms:'+str(-oid),zoning=sorted(zmap.get(idx,[])),
        distance_m_to_M18=round(hdist[idx],1),footprint_m2=round(walls[idx].area,1),
        model=mode,name=f[6] if f else '',unconfirmed='height, finish, bay locations and use'))
omit=sorted(set(sh.STRtree(old).query(sh.points(np.asarray(D['trees'])[:,:2]),predicate='dwithin',distance=.24)[0].tolist()))
out=dict(major=important,highway=sorted(main),industrial=sorted(industrial),inventory=inventory,
         facades=list(facades.values()),routeWays=sorted(artery),roadLengthM=round(hwy.length,1),
         bg=sorted(set(facades)|{indices[i] for i in landmarks|fuel if i in indices}),omit=omit)
s=json.dumps(out,separators=(',',':'),allow_nan=False)
if '--stdout' in sys.argv:print(s)
else:
    print('M-18, industrial, union, inventory, facades, paved areas, trees omitted, bytes',len(main),len(industrial),len(main|industrial),len(inventory),len(facades),len(old),len(omit),len(s))
    print('Major',collections.Counter(m['model'] for m in important))
    print('Facades',collections.Counter(f[5] for f in facades.values()))
    if '--check' not in sys.argv:
        (A/'Street').mkdir(parents=True, exist_ok=True)
        (A/'Street'/'corridor.json').write_text(s,encoding='utf8')
