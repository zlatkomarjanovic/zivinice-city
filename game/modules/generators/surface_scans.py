"""CC0 scan import for the walker's view. Download verified originals and
transcode to GPU texture JPEGs. Existing Blender maps are untouched.
Run .venv/Scripts/python.exe surface_scans.py with ffmpeg on PATH.
"""
import hashlib
import json
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from subprocess import run
import requests

SOURCE = Path(__file__).resolve().parent
CACHE = SOURCE/'.venv'/'surface_scans'
OUT = SOURCE.parent/'Assets'/'Street'
HEADERS = {'User-Agent':'Mozilla/5.0 (compatible; asset-fetch)'}
SOURCES = {
    'concrete_pavement_02': 'zvSlabs',
    'clean_asphalt': 'zvTar',
    'white_stucco_02':'zvRender',
    'rough_concrete':'zvAggregate',
}
CHANNELS = {'Diffuse':'', 'nor_gl':'_nor', 'Rough':'_rough'}

def request(url):
    response = requests.get(url,headers=HEADERS,timeout=75)
    response.raise_for_status()
    return response

def acquire(asset):
    metadata = CACHE/(asset+'.json')
    if not metadata.is_file():
        metadata.write_bytes(request('https://api.polyhaven.com/files/'+asset).content)
    maps = json.loads(metadata.read_bytes())
    for channel in CHANNELS:
        item = maps[channel]['1k']['jpg']
        assert item['url'].startswith('https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/')
        path = CACHE/(asset+'_'+channel+'.jpg')
        data = path.read_bytes() if path.is_file() else request(item['url']).content
        if len(data)!=item['size'] or hashlib.md5(data).hexdigest()!=item['md5']:
            raise ValueError('Asset checksum mismatch '+path.name)
        if not path.is_file(): path.write_bytes(data)
        print(path.name,len(data),flush=True)

def encode(asset):
    for channel, suffix in CHANNELS.items():
        source = CACHE/(asset+'_'+channel+'.jpg')
        dest = OUT/(SOURCES[asset]+suffix+'.jpg')
        # Preserve XY slopes with full chroma. Roughness varies slowly and
        # never needs the same texel density as silhouettes or normal maps.
        w = 512 if suffix=='_rough' else 1024
        args = ['ffmpeg','-nostdin','-v','error','-threads','1','-i',str(source),
                '-vf',f'scale={w}:{w}:flags=lanczos:in_range=full:out_range=full',
                '-frames:v','1','-threads','1','-pix_fmt','yuvj444p' if suffix=='_nor' else 'yuvj420p',
                '-q:v','3' if suffix=='_nor' else '4','-y',str(dest)]
        run(args,check=True)
        print(dest.name,dest.stat().st_size)

if __name__=='__main__':
    CACHE.mkdir(parents=True,exist_ok=True)
    with ThreadPoolExecutor(3) as pool:
        list(pool.map(acquire,SOURCES))
        list(pool.map(encode,SOURCES))
