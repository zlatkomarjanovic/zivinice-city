import osmium as osm, json,collections
from pathlib import Path
base=Path(__file__).resolve().parents[1]
ref=base/'Reference'
src=str(ref/'ba.osm.pbf')
X,Y=18.65,44.448
def xy(pt):return (round((pt.lon-X)*79598,2),round((Y-pt.lat)*111121,2))
def inside(pt):return abs(pt[0])<4100 and abs(pt[1])<3500
data=[]
keep='name ref highway building height building:levels roof:shape roof:colour building:colour lanes width natural waterway water landuse amenity leisure sport shop railway religion place tourism bridge surface junction access tunnel man_made barrier'.split()
def add(o,pts):
    t=dict(o.tags)
    data.append([o.id,{k:t[k] for k in keep if k in t},pts])
class City(osm.SimpleHandler):
    def node(self,o):
        if len(o.tags) and 44.41<o.location.lat<44.49 and 18.59<o.location.lon<18.71 and inside(pt:=xy(o.location)):
            if any(k in o.tags for k in keep):add(o,[pt])
    def way(self,o):
        if len(o.nodes)<2 or not len(o.tags):return
        pt=o.nodes[0].location
        if not pt.valid() or not (44.38<pt.lat<44.52 and 18.55<pt.lon<18.75):return
        pts=[xy(n.location) for n in o.nodes if n.location.valid()]
        if any(map(inside,pts)) and any(k in o.tags for k in keep):add(o,pts)
print(osm.io.Reader(src).header().get('osmosis_replication_timestamp'),flush=True)
City().apply_file(src,locations=True,idx='flex_mem')
(ref/'city.json').write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')),encoding='utf8')
print(len(data),collections.Counter(t.get('building') for _,t,p in data).most_common(20))
