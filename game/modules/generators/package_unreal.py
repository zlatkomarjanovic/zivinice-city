"""Zip only the deliverable UE assets and documentation. No editor state, logs or caches."""
from pathlib import Path
import zipfile
s=Path(__file__).resolve().parent
u=s/'Unreal'
out=s.parent/'Deliverables'/'Zivinice-Unreal.zip'
with zipfile.ZipFile(out,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=5) as z:
    for f in [u/'Zivinice.uproject',u/'Config'/'DefaultEngine.ini',u/'Config'/'DefaultGame.ini']:
        assert not any(k in f.read_text(encoding='utf-8-sig').lower() for k in ['securitytoken','apikey','password='])
        z.write(f,f.relative_to(u))
    for f in sorted((u/'Source').rglob('*')):
        if f.suffix in {'.cpp','.h','.inl','.cs'}:z.write(f,f.relative_to(u))
    for n in ['Content/StreetData/Grid.dat','Binaries/Win64/UnrealEditor-Zivinice.dll','Binaries/Win64/UnrealEditor.modules']:
        z.write(u/n,n)
    for folder,pattern in [('Maps','Zivinice.umap'),('Blocks','SM_Z_*.uasset'),('Textures','T_*.uasset'),('Surfaces','M_Z_*.uasset')]:
        files=sorted((u/'Content'/'V04Garden'/folder).glob(pattern))
        assert files,folder
        for f in files:z.write(f,f.relative_to(u))
    for f in ['IGRA.md','frontages.md','west.md','CENTRE.md','FIELDWORK.md','konjuh.md','neighborhood.md','district.md','README.md','CDLA-Permissive-2.0.txt']:z.write(s/f,f)
with zipfile.ZipFile(out) as z:
    assert z.testzip()==None
    assert len([n for n in z.namelist() if n.startswith('Content/V04Garden/Blocks/')])>=100
    for member in ('Source/Zivinice/Streets.cpp','Source/Zivinice/Junction.inl','Source/Zivinice.Target.cs','Content/StreetData/Grid.dat'):
        assert member in z.namelist(),member
    print('UE archive',len(z.namelist()),'files',out.stat().st_size,'bytes')
