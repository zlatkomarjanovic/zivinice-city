"""Build the driving network, tagged signs and electricity corridors.
Run after industrial.py with the same Geofabrik Bosnia PBF as the mesh.
"""
import csv, json, math, sys
import shapely as sh
import osmium as osm
from pathlib import Path
p=Path(__file__).resolve().parents[1]
R=p/'Reference'
src=str(R/'ba.osm.pbf')
def xy(pt):return (round((pt.lon-18.65)*79598,2),round((44.448-pt.lat)*111121,2))
def inside(x,z):return abs(x)<4010 and abs(z)<3010
features=[];road=[];lines=[]
class City(osm.SimpleHandler):
 def node(self,o):
    if len(o.tags) and 44.41<o.location.lat<44.49 and 18.59<o.location.lon<18.71:
        pt=xy(o.location)
        if inside(*pt) and (o.tags.get('power') or o.tags.get('highway') or o.tags.get('traffic_sign')):
            features.append([o.id,dict(o.tags),*pt])
 def way(self,o):
    if len(o.nodes)<2 or not len(o.tags):return
    pt=o.nodes[0].location
    if not pt.valid() or not (44.28<pt.lat<44.61 and 18.45<pt.lon<18.85):return
    if not ('power' in o.tags or 'highway' in o.tags):return
    pts=[xy(n.location) for n in o.nodes if n.location.valid()]
    if not any(inside(*p) for p in pts) and (len(pts)<2 or not sh.LineString(pts).intersects(sh.box(-4000,-3000,4000,3000))):return
    if 'power' in o.tags:lines.append([o.id,dict(o.tags),pts])
    else:road.append([o.id,dict(o.tags),pts])
if '--cached' in sys.argv:
    features,lines,road=json.loads(Path(sys.argv[sys.argv.index('--cached')+1]).read_text('utf8'))
else:
    City().apply_file(src,locations=True,idx='flex_mem')
A=p/'Assets'/'Street'
D=json.loads((A/'world.json').read_text('utf8'))
bbox=sh.box(-4000,-3000,4000,3000)
def key(path):
    return tuple((round(x,2),round(z,2)) for x,z in path)
lookup={}
for i,t,path in road:
    if len(path)<2:continue
    for g in sh.get_parts(sh.LineString(path).intersection(bbox)):
        if g.geom_type!='LineString':continue
        k=key(g.coords)
        lookup[k]=(i,t,1)
        if k!=k[::-1]:lookup[k[::-1]]=(i,t,-1)
rules={};rows=[];splits={};marks=[]
for j,(k,w,path,n,bridge) in enumerate(D['roads']):
    if k!='road':continue
    i,t,order=lookup.get(key(path),(0,{},1))
    v=t.get('oneway','')
    d= -1 if v=='-1' else 1 if v in ['yes','true','1'] or (not v and t.get('junction')=='roundabout') else 0
    sign=t.get('maxspeed','')
    limit=int(sign) if sign.isdigit() else 30 if w<4 or t.get('highway')=='living_street' else 50
    how='OSM' if v or t.get('junction')=='roundabout' else 'pretpostavka igre'
    # Council decision, 27 January 2022, effective 12 February.
    # https://gradzivinice.ba/2022/02/page/2/
    opts=[(0,len(path)-1,d*order,how)]
    if i==30986678:
        a,b=sorted(key(path).index(q) for q in [(183.49,106.1),(20.27,-238.54)])
        opts=[(0,a,order,how),(a,b,0,'Grad Živinice 2022'),(b,len(path)-1,order,how)]
        splits[j]=[[s,e,direction] for s,e,direction,_ in opts]
    if i==30673915:
        opts=[(0,len(path)-1,0,'OSM i odluka 2022 na dijelu I do II ulice')]
    if i==30673919:
        # Local feedback applies only from the Alije junction to the M-18.
        # The exported polyline starts at M-18. Derive direction from the
        # intersection so reversing upstream node order remains harmless.
        ends=key(path)
        assert (183.49,106.1) in (ends[0],ends[-1])
        opts=[(0,len(path)-1,1 if ends[0]==(183.49,106.1) else -1,'Lokalna napomena prema M-18, procjena igre')]
    rules[j]=dict(dir=opts[0][2],limit=limit,tagged=bool(sign),way=i)
    for s,e,direction,src in opts:
        rows.append([j,i,n or t.get('ref',''),*path[s],*path[e],w,['dvosmjerno','jednosmjerno','obrnuto'][direction],src,limit,'OSM' if sign else 'igra'])
    for _,tags,x,z in features:
        if tags.get('highway') not in ('stop','give_way') or (x,z) not in key(path):continue
        a=key(path).index((x,z))
        if a!=0 and a!=len(path)-1 and not tags.get('direction'):continue
        prev=a+(1 if a==0 or tags.get('direction')=='backward' else -1)
        if 0<=prev<len(path):
            marks.append([x,z,*path[prev],w,'STOP' if tags['highway']=='stop' else 'yield'])
towers={(x,z) for _,t,x,z in features if t.get('power')=='tower'}
power=[];poses={}
for i,t,path in lines:
    if t['power']!='line':continue
    for a,b in zip(path,path[1:]):
        if not (inside(*a) or inside(*b)):continue
        dx=b[0]-a[0];dz=b[1]-a[1]
        if math.hypot(dx,dz)<2:continue
        size=1.17 if t.get('voltage')=='400000' else 1
        for q in (a,b):
            if tuple(q) in towers:poses[tuple(q)]=[*q,round(math.atan2(dx,-dz),5),size]
        power.append([*a,*b,size])
for q in towers-poses.keys():poses[q]=[*q,0,1]
out=dict(rules=rules,splits=splits,towers=list(poses.values()),wires=power,signs=marks)
assert len(splits)==1 and all(row[1] for row in rows if row[8]=='jednosmjerno')
print(len(rows),'links,',sum(r[8]=='jednosmjerno' for r in rows),'one way,',sum(not r[1] for r in rows),'unmatched,',len(poses),'towers',len(power),'spans')
(A/'network.json').write_text(json.dumps(out,separators=(',',':')),'utf8')
with open(p/'Deliverables'/'Zivinice-smjerovi.csv','w',encoding='utf-8-sig',newline='') as f:
    writer=csv.writer(f,delimiter=';')
    writer.writerow(['indeks','OSM way','ulica','od istok m','od jug m','do istok m','do jug m','širina igre m','smjer','izvor smjera','km/h u igri','izvor brzine'])
    writer.writerows(rows)
