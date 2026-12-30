"""Build the playable building directory and an auditable local CSV for this map."""
from pathlib import Path
from collections import Counter
import json, csv, math
import numpy as np
import shapely as sh

A=Path('../Assets/Street')
out=Path('../Deliverables')
read=lambda k:json.loads((A/(k+'.json')).read_text(encoding='utf8'))
D=read('world')
data=read('corridor-graded')
homes=read('homes-graded')
high=set(data['highway'])
ind=set(data['industrial'])
fac={f[0]:f for f in data['facades']}
names={}
for m in data['major']:
    if m['building'] is not None and m['model']=='existing landmark':
        names.setdefault(m['building'],m['name'])
items={m['index']:m for m in data['inventory']}
for idx in names:
    p,oid=D['blocks'][idx]
    items.setdefault(idx,dict(index=idx,osm='way/'+str(oid),source='osm',model='existing landmark',
            zoning=[],footprint_m2=round(sh.Polygon(p).area,1),distance_m_to_M18=None))
poly=[sh.Polygon(p).buffer(0) for p,_ in D['blocks']]
blocks=sh.STRtree(poly)
trees=sh.STRtree([sh.Point(x,z) for x,z,h in D['trees']])
barriers=sh.STRtree([sh.LineString(p).buffer(w/2+.28) for k,w,p,n,b in D['roads'] if k in ('rail','river') or b])
road=sh.STRtree([sh.LineString(p) for k,w,p,n,b in D['roads'] if k=='road' and not b])
links={q[0] for q in homes['links']} - set(data['bg'])
entries={q[0] for q in homes['doors']} - set(data['bg'])
base=json.loads((A.parent/'recipe.json').read_text(encoding='utf8'))['buildings']
roles={'hall':'Hala','trade':'Poslovni objekat','market':'Prodavnica','retail':'Radnja','factory':'Pogon','school':'Škola','garage':'Servis'}
def view(idx):
    # Score candidate walk-up positions facing the facade, reject blocked rays
    # and keep street-side observers clear of trunks and at-grade railway.
    p=D['blocks'][idx][0]
    inside=poly[idx]
    def length(j):return math.dist(p[j],p[(j+1)%len(p)])
    chosen=fac[idx][1] if idx in fac else -1
    result=None
    for j in sorted(range(len(p)),key=lambda q:(q==chosen,length(q)),reverse=True):
        a,b=p[j],p[(j+1)%len(p)]
        L=length(j)
        if L<1:continue
        mid=np.mean([a,b],axis=0)
        normal=np.array([b[1]-a[1],a[0]-b[0]])/L
        if inside.covers(sh.Point(mid+.2*normal)):normal=-normal
        target=mid+.23*normal
        ideal=min(17 if idx in ind and chosen>=0 else 35,max(8,L*.85,base[idx][2]*1.35))
        for mult,side in [(1,.18),(1,-.18),(.82,0),(.53,0),(.36,.15),(.28,-.07),(.18,0)]:
            pos=mid+max(2.6,mult*ideal)*normal+min(L,21)*side*np.array([-normal[1],normal[0]])
            x,z=map(float,pos)
            if abs(x)>=3997 or abs(z)>=2997:continue
            pt=sh.Point(pos)
            if len(blocks.query(pt,predicate='dwithin',distance=1.1)) or len(trees.query(pt,predicate='dwithin',distance=.95)):continue
            ray=sh.LineString([pos,target])
            if len(blocks.query(ray,predicate='intersects')) or len(barriers.query(pt,predicate='intersects')):continue
            gap=pt.distance(road.geometries[road.nearest(pt)])
            score=(j==chosen)*95+min(23,L)+mult*15-min(25,gap)*.55-len(trees.query(ray,predicate='dwithin',distance=.51))*8
            dist=math.dist(mid,pos)
            tilt=max(.045,min(.40,math.atan2(base[idx][2]*.39-1.62,dist)))
            camera=[round(x,2),round(z,2),round(math.atan2(mid[0]-x,z-mid[1]),5),round(tilt,3)]
            if result is None or score>result[0]:result=(score,camera)
            if mult==1 and gap<2 and score>95:break
        if result and result[0]>90:break
    return result[1] if result else None

for idx,r in items.items():
    p,oid=D['blocks'][idx]
    r['centre']=list(map(lambda q:round(q,2),poly[idx].representative_point().coords[0]))
    # Keep individually composed approaches where the footprint centre is
    # behind a garage, a courtyard or the projecting station canopy.
    presets={50:[152,-285,-1.12,.368],48:[-18.4,-326.7,1.113,.228],
             77:[-721,-1231,-.04,.24],53:[-183,-663,.64,.115],
             185:[-54.2,178.25,-2.092,.194],101:[11,-236,-.604,.12],
             163:[-127.77,-707.86,-.2,.16],208:[59,-101,1.43,.12]}
    r['view']=presets.get(idx) or view(idx)
    r['name']=names.get(idx) or r.get('name') or ''
    r['role']=roles[fac[idx][5]] if idx in fac else 'Objekat'
    if oid in D['openSites']:
        r['model']='open site'
        r['role']='Otvoreni prostor'
    elif r['model']=='base footprint':
        if idx in links:r['model']='entry path'
        elif idx in entries:r['model']='door'
    if r['model']=='fuel scene':r['role']='Pumpa'
    if idx in ind and any(i in (123201810,222192624) for i in r['zoning']) and not r['name']:
        r['name']='Konjuh · '+r['role'].lower()
    if not r['view']:
        # A public road is a fallback viewing position, never the building centre.
        pt=poly[idx].representative_point()
        line=road.geometries[road.nearest(pt)]
        q=line.interpolate(line.project(pt))
        if not len(blocks.query(q,predicate='dwithin',distance=.64)):
            r['view']=[round(q.x,2),round(q.y,2),round(math.atan2(pt.x-q.x,q.y-pt.y),5),.09]
        r['fallback']=True

def rank(i):
    r=items[i]
    return (i in names,bool(r['name']),i in high,i in ind,r['footprint_m2'])
priority=sorted([i for i in set(fac)|set(names) if items[i]['view'] and items[i]['model']!='open site'],key=rank,reverse=True)[:100]
assert len(priority)==100 and len(set(priority))==100
ids=list(dict.fromkeys(priority+sorted(items,key=lambda i:(items[i]['centre'][1],items[i]['centre'][0]))))
labels={'existing landmark':'Poseban model','open site':'Otvoreni prostor','base footprint':'Osnovni model',
        'door':'Procijenjena vrata','entry path':'Procijenjen prilaz','fuel scene':'Model pumpe'}
catalog=[]
rows=[]
for i in ids:
    r=items[i]
    quality=labels.get(r['model'],'Procijenjena fasada')
    code=f'{ids.index(i)+1:03d}'
    tag=r['name'] or r['role']
    url='http://127.0.0.1:8765/?building='+str(i) if r['view'] else ''
    source='https://www.openstreetmap.org/'+r['osm'] if r['osm'] else r['source']
    if tag.startswith(('=','+','-','@')):tag="'"+tag
    rows.append([code,'Da' if i in priority else '',tag,quality,'Da' if i in high else '',
                 'Da' if i in ind else '',r.get('distance_m_to_M18'),r['footprint_m2'],r.get('padOffset',0),r.get('simulatedGap',''),
                 source,url,'Visina, izgled i namjena nisu terenski potvrđeni'])
    catalog.append([i,tag,r['model'],r['view'],r['centre'],int(i in high)+2*int(i in ind)])
assert len({tuple(items[i]['view'][:2]) for i in priority})==100
assert all(items[i]['view'] for i in ids)
assert len(high|ind)==485 and len(high)==359 and len(ind)==139
assert not any(len(blocks.query(sh.Point(*q[3][:2]),predicate='dwithin',distance=.48)) for q in catalog)
(A/'directory.json').write_text(json.dumps(catalog,separators=(',',':'),allow_nan=False),encoding='utf8')
with (out/'Zivinice-objekti.csv').open('w',encoding='utf-8-sig',newline='') as f:
    dest=csv.writer(f,delimiter=';')
    dest.writerow(['Broj','Glavni 100','Naziv ili procjena tipa','Prikaz','M-18 do 35 m','Industrijska zona',
                   'Udaljenost do M-18 (m)','Tlocrt (m2)','Pomak u simulaciji (m)','Korigovani odmak od M-18 (m)','Izvor','Otvori u igri','Ograničenja'])
    dest.writerows(rows)
print('Buildings and sites',len(catalog),'priority names',len(names),'fallbacks',sum(bool(r.get('fallback')) for r in items.values()))
for group in (priority,high,ind,high|ind):print(len(group),Counter(labels.get(items[i]['model'],'facade') for i in group))
print('Priority views',[(q[0],q[1]) for q in catalog[:16]])
