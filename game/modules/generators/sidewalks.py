"""Offline preparation. Run after promenade.py against the same map and Blender export."""
import json, math, sys
from pathlib import Path
import numpy as np
import osmium as osm
import shapely as sh
from shapely.ops import substring

def generate(root):
    street = root/'Assets'/'Street'
    d = json.loads((root/'Assets'/'world.json').read_text('utf8'))
    center = json.loads((street/'walk.json').read_text('utf8'))
    raw = json.loads((root/'Reference'/'city.json').read_text('utf8'))
    pbf = str(root/'Reference'/'ba.osm.pbf')
    ids = [i for i,t,p in raw if len(p)>1 and 'highway' in t]
    tags = {way.id:dict(way.tags) for way in osm.FileProcessor(pbf,osm.osm.WAY)
            .with_filter(osm.filter.IdFilter(ids)) if 'highway' in way.tags}
    by_start = {tuple(p[0]):[] for i,t,p in raw if i in tags and len(p)>1}
    for i,t,p in raw:
        if i in tags and len(p)>1:by_start[tuple(p[0])].append((p[1],tags[i]))
    crossings=[]
    for n in osm.FileProcessor(pbf,osm.osm.NODE).with_filter(osm.filter.TagFilter(('highway','crossing'))):
        x,z=(n.location.lon-18.65)*79598,(44.448-n.location.lat)*111121
        if abs(x)<4000 and abs(z)<3000:crossings.append(sh.Point(x,z))
    buildings=sh.STRtree([sh.Polygon(p).buffer(0) for p,i in d['blocks'] if i not in d['openSites']])
    urban=sh.box(-1060,-1460,920,1140)
    inner=sh.box(-550,-900,525,525)
    # Use the actual clipped triangles, including the shop forecourts and edge band.
    triangles=np.array(center['tile']+center['edge'])[:,:2].reshape(-1,3,2)
    town=sh.union_all(sh.polygons(triangles),grid_size=.001)
    roads=[]; candidates=[]; openings=[]; limits=[]; ways=[]; extras=[]; dedicated=[]
    names=('I ulica','II. ulica','Alije Izetbegovića','Maršala Tita','Oslobođenja','25. Novembar')
    for k,w,p,n,bridge in d['roads']:
        L=sh.LineString(p)
        t=next((data for q,data in by_start.get(tuple(p[0]),[]) if data and q==p[1]),{})
        if k=='road' and not bridge:
            roads.append(L.buffer(w/2,cap_style='flat',join_style='mitre',mitre_limit=2))
            if w<4.7:
                openings.append(L.buffer(w/2+.12,cap_style='round',quad_segs=3))
                continue
        if k in ('river','rail') and not bridge:
            limits.append(L.buffer(w/2+.35,quad_segs=2))
        if bridge:
            # Existing decks and ramp parapets have their own surface.
            if k!='rail':
                limits.append(L.buffer(w/2+1.45,cap_style='flat'))
            for origin in (p[0],p[-1]):
                run=17 if k=='road' else 14
                for x,z,r in [(-137.58,-825.21,57.5),(-150.23,-833,35),
                              (331.87,-343.21,54.1),(320.36,-360.23,84)]:
                    if math.dist(origin,(x,z))<.05:run=r
                for kk,ww,q,nn,b in d['roads']:
                    if b or kk!=k or abs(w-ww)>.8 or origin not in (q[0],q[-1]):continue
                    line=sh.LineString(q if origin==q[0] else q[::-1])
                    limits.append(substring(line,0,run).buffer(w/2+1.45,cap_style='flat'))
                    break
            continue
        if t.get('sidewalk')=='no' or t.get('surface') in ('ground','dirt','unpaved','gravel'):continue
        if k=='path':
            if t.get('highway')=='footway' and (t.get('footway')=='sidewalk' or (L.intersects(urban) and L.length<520)):
                dedicated.append(L.buffer(w/2,cap_style='flat',join_style='mitre',mitre_limit=1.6))
            continue
        if k!='road':continue
        ways.append((L,w))
        explicit=t.get('sidewalk') in ('yes','both')
        if explicit:
            candidates.append(L.buffer(w/2+1.8,cap_style='flat',join_style='mitre'))
            continue
        if not L.intersects(urban) or t.get('highway') not in ('residential','primary','secondary','tertiary'):continue
        # Fill gaps only along urban frontages. An unlabelled rural residential
        # centreline is not sufficient evidence for continuous paving.
        if not n and w<6.5 and not L.intersects(inner):continue
        depth=2.08 if n in names else 1.67 if n or w>6 else 1.43
        for run in sh.get_parts(L.intersection(urban if n or w>6 else inner)):
            if run.geom_type!='LineString' or run.length<3:continue
            count=max(1,math.ceil(run.length/34))
            probes=sh.line_interpolate_point(run,(np.arange(count)+.5)/count,normalized=True)
            hits=buildings.query(probes,predicate='dwithin',distance=41)[0]
            density=np.bincount(hits,minlength=count)
            valid=density>=(1 if n in names else 3 if n or w>6 else 7)
            for j in range(1,count-1):
                if valid[j-1] and valid[j+1]:valid[j]=True
            cuts=np.flatnonzero(np.diff(np.r_[False,valid,False])).reshape(-1,2)
            for j,h in cuts:
                part=substring(run,j/count,h/count,normalized=True)
                candidates.append(part.buffer(w/2+depth,cap_style='flat',join_style='mitre',mitre_limit=1.8))
    # Keep transitions at actual service-road mouths and marked crossings.
    for crossing in crossings:
        line,w=min(ways,key=lambda a:a[0].distance(crossing))
        if line.distance(crossing)>.6:continue
        s=line.project(crossing)
        a,b=line.interpolate(max(0,s-.5)),line.interpolate(s+.5)
        angle=math.atan2(b.y-a.y,b.x-a.x)
        u,v=-math.sin(angle),math.cos(angle)
        openings.append(sh.LineString([(crossing.x+j*u,crossing.y+j*v) for j in (-w*.5-1.75,w*.5+1.75)]).buffer(1.12,cap_style='flat'))
        if not town.intersects(crossing.buffer(w/2+.4)):extras.append([round(crossing.x,2),round(crossing.y,2),round(angle,4),w])
    # Remove roads first, then clip the resulting thin ribbons to buildings.
    combined=sh.union_all(candidates+dedicated,grid_size=.005)
    car=sh.union_all([r for r in roads if r.intersects(combined)],grid_size=.005)
    paths=combined.difference(car).difference(town.buffer(.012,quad_segs=2))
    paths=paths.difference(sh.union_all([l for l in limits if l.intersects(paths)],grid_size=.005))
    touching=buildings.query(paths,predicate='intersects')
    paths=paths.difference(sh.union_all(buildings.geometries[touching],grid_size=.005))
    paths=sh.set_precision(paths.buffer(-.12,quad_segs=2).buffer(.12,quad_segs=2).simplify(.035),.01)
    polys=[p for p in sh.get_parts(paths) if p.area>1.2]
    # Build a contiguous indexed top skin, plus edge endpoints for the side wall.
    vert=[]; idx={}; top=[]; rim=[]
    def index(q):
        key=round(q[0]*100),round(q[1]*100)
        if key not in idx:
            idx[key]=len(vert);vert.append(key)
        return idx[key]
    for p in polys:
        p=p.segmentize(2.2)
        for tri in sh.get_parts(sh.constrained_delaunay_triangles(p)):
            if tri.area>.0001:top.extend(index(v) for v in list(tri.exterior.coords)[:3])
        for ring in sh.get_rings(sh.orient_polygons(p)):
            ids=[index(q) for q in ring.coords]
            rim.extend((a,b) for a,b in zip(ids,ids[1:]) if a!=b)
    v=np.array(vert)*.01
    mouths=sh.STRtree(openings)
    _,distance=mouths.query_nearest(sh.points(v),all_matches=False,return_distance=True)
    h=np.round(16+12*np.clip((distance-.12)/1.5,0,1)).astype(int)
    # Kerbstones only where the outside touches the asphalt.
    mid=v[np.array(rim)].mean(axis=1)
    boundary=sh.STRtree([ring for p in sh.get_parts(car) for ring in sh.get_rings(p)])
    _,dist=boundary.query_nearest(sh.points(mid),all_matches=False,return_distance=True)
    edge=[i for (a,b),d0 in zip(rim,dist) for i in (a,b if d0>.095 else -b-1)]
    print('Sidewalks',len(polys),'islands',round(sum(p.area for p in polys)),'m2',len(vert),'points',len(top)//3,'triangles',
          len(extras),'crossings',len(dedicated),'mapped footways',sum(h<28),'ramp points',file=sys.stderr)
    return dict(points=np.column_stack([vert,h]).ravel().tolist(),tri=top,edge=edge,cross=extras)

if __name__=='__main__':
    root=Path(__file__).resolve().parents[1]
    if len(sys.argv)>1:root=Path(sys.argv[1])
    result=generate(root)
    dest=root/'Assets'/'Street'/'sidewalks.json'
    if '--check' not in sys.argv:dest.write_text(json.dumps(result,separators=(',',':')),encoding='utf8')
