"""Fetch pinned public geodata. Keep an existing local snapshot intact."""
from pathlib import Path
import hashlib,requests
base=Path(__file__).resolve().parents[1]
ref=base/'Reference'
for d in [ref,base/'Assets',base/'Deliverables']:d.mkdir(exist_ok=True)
files=[
 ('ba.osm.pbf','https://download.geofabrik.de/europe/bosnia-herzegovina/bosnia-herzegovina-261216.osm.pbf','8CA7C390C3B09639862D7409CF104578A2689BEEC74A833F1D152FAADB30AAD3'),
 ('ms.gz','https://minedbuildings.z5.web.core.windows.net/global-buildings/2026-02-03/global-buildings.geojsonl/RegionName=BosniaandHerzegovina/quadkey=120233012/part-00086-4feead82-d499-422b-94cb-c036c212127a.c000.csv.gz','270DA7E50B8782E4F1DACD51F4A2752C9DB2573D01A5AD4A31E9FFE3EF0FFD2F'),
 ('dem.tif','https://copernicus-dem-30m.s3.amazonaws.com/Copernicus_DSM_COG_10_N44_00_E018_00_DEM/Copernicus_DSM_COG_10_N44_00_E018_00_DEM.tif','62259B554A67CADB6EC5A723612C288B3DAAFB3FB734FFA89081FE0ED006D4B8')]
for name,url,expected in files:
    dst=ref/name
    candidate=dst if dst.exists() else ref/(name+'.part')
    if candidate!=dst:
        with requests.get(url,stream=True,timeout=240) as r:
            r.raise_for_status()
            with candidate.open('wb') as f:
                for part in r.iter_content(1024*256):f.write(part)
    with candidate.open('rb') as f:
        if hashlib.file_digest(f,'sha256').hexdigest().upper()!=expected:
            raise ValueError(name+' differs from pinned snapshot')
    if candidate!=dst:candidate.rename(dst)
    print(name,'verified')
