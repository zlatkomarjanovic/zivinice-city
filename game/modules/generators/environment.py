"""Download and verify the Poly Haven environment resources. Requires FFmpeg."""
from pathlib import Path
import requests,hashlib,json,subprocess
A=Path('../Assets')
def asset(path,item):
    if not path.exists():
        req=requests.get(item['url'],headers={'User-Agent':'Mozilla/5.0 (compatible; asset-fetch)'},timeout=180)
        req.raise_for_status()
        path.write_bytes(req.content)
    with path.open('rb') as f:assert hashlib.file_digest(f,'md5').hexdigest()==item['md5'],path
def api(key):
    req=requests.get('https://api.polyhaven.com/files/'+key,headers={'User-Agent':'Mozilla/5.0 (compatible; asset-fetch)'},timeout=45)
    req.raise_for_status()
    return req.json()
oak=A/'oak'
(oak/'textures').mkdir(exist_ok=True,parents=True)
if not (oak/'files.json').exists():
    (oak/'files.json').write_text(json.dumps(api('tree_small_02')['gltf']['1k']['gltf']))
info=json.loads((oak/'files.json').read_text(encoding='utf-8-sig'))
asset(oak/'tree.gltf',info)
for file,info in info['include'].items():
    dst=(oak/file).resolve()
    assert dst.is_relative_to(oak.resolve())
    asset(dst,info)
asset(A/'puresky.jpg',dict(url='https://dl.polyhaven.org/file/ph-assets/HDRIs/extra/Tonemapped%20JPG/kloofendal_48d_partly_cloudy_puresky.jpg',md5='3f2b19fa9c14943b34e5d4f480ba13ba'))
if not (A/'sky.jpg').exists():subprocess.run(['ffmpeg','-v','error','-i',str(A/'puresky.jpg'),'-vf','scale=3072:1536','-q:v','3',str(A/'sky.jpg')],check=True)
print('Verified environment')
