"""Add CC0 surface normals to the existing Poly Haven material set."""
from pathlib import Path
import requests, hashlib, concurrent.futures,json
def normal(k):
    name=Path('../Assets')/(k+'_nor.jpg')
    h={'User-Agent':'Mozilla/5.0 (compatible; asset-fetch)'}
    m=requests.get('https://api.polyhaven.com/files/'+k,headers=h,timeout=45).json()
    meta=m['nor_gl']['1k']['jpg']
    data=name.read_bytes() if name.exists() else requests.get(meta['url'],headers=h,timeout=120).content
    assert hashlib.md5(data).hexdigest()==meta['md5']
    name.write_bytes(data)
    (Path('../Reference')/(k+'_nor.json')).write_text(json.dumps(meta))
    print(k,len(data))
with concurrent.futures.ThreadPoolExecutor(4) as p:
    list(p.map(normal,'concrete_pavers_02 asphalt_02 brick_pavement_02 clay_roof_tiles grass_ground white_plaster_02'.split()))
