"""Verified Poly Haven CC0 surface maps. Preserve the Blender material library."""
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import requests, hashlib,json
a=Path(__file__).resolve().parents[1]/'Assets'/'Street'
a.mkdir(exist_ok=True)
headers={'User-Agent':'Mozilla/5.0 (compatible; asset-fetch)'}
def fetch(n):
    mats=requests.get('https://api.polyhaven.com/files/'+n,headers=headers,timeout=25).json()
    size='2k' if n=='asphalt_02' else '1k'
    for mode,res,name in [('Diffuse',size,n),('nor_gl',size,n+'_nor'),('Rough','1k',n+'_rough')]:
        if n in ('concrete_pavers_02','brick_pavement_02','white_plaster_02') and mode!='Rough':continue
        ref=mats[mode][res]['jpg']
        out=a/(name+'.jpg')
        data=out.read_bytes() if out.is_file() else requests.get(ref['url'],headers=headers,timeout=70).content
        assert hashlib.md5(data).hexdigest()==ref['md5'],name
        out.write_bytes(data)
        print(name,len(data),flush=True)
        out.with_suffix('.json').write_text(json.dumps(ref))
with ThreadPoolExecutor(5) as pool:
    list(pool.map(fetch,['asphalt_02','concrete_pavers_02','brick_pavement_02','white_plaster_02','cobblestone_pavement']))
