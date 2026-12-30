from pathlib import Path
import re,html,requests,hashlib,concurrent.futures,json
root=Path(__file__).resolve().parents[1]
ref=root/'Reference'
assets=root/'Assets'
def get(url):
    r=requests.get(url,headers={'User-Agent':'Mozilla/5.0 (compatible; asset-fetch)'},timeout=150)
    r.raise_for_status()
    return r
def fetch(key):
    if key.startswith('aerial'):
        i=int(key[-1])
        name=f'%C5%BDivinice_%E2%80%93_Aerial_{i}.jpg'

        (ref/(key+'.html')).write_bytes(get('https://commons.wikimedia.org/wiki/File:'+name).content)
        markup=(ref/(key+'.html')).read_text(encoding='utf8')
        url=html.unescape(re.search(r'src="(https://thumb.wikimedia.org/[^"]+960px-[^"]+)"',markup).group(1))
        (ref/('preview'+str(i)+'.jpg')).write_bytes(get(url).content)
        return url
    info=get('https://api.polyhaven.com/files/'+key).json()
    im=info['Diffuse']['1k']['jpg']
    data=get(im['url']).content
    assert hashlib.md5(data).hexdigest()==im['md5']
    (assets/(key+'.jpg')).write_bytes(data)
    (ref/(key+'.json')).write_text(json.dumps(im))
    return key
with concurrent.futures.ThreadPoolExecutor(4) as pool:
    jobs=[pool.submit(fetch,k) for k in 'aerial1 aerial2 asphalt_02 grass_ground concrete_pavers_02 clay_roof_tiles white_plaster_02 brick_pavement_02'.split()]
    for f in jobs:
        print(f.exception() or f.result(),flush=True)
