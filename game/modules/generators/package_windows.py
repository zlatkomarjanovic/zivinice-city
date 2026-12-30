"""Pack the local Win64 game without transient player data and debug output."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

s=Path(__file__).resolve().parent
d=s.parent/'Deliverables'
folder=d/'Zivinice-Win64'/'Windows'
out=d/'Zivinice-Windows.zip'
exe='Zivinice/Binaries/Win64/Zivinice.exe'
assert (folder/'Zivinice.exe').is_file() and (folder/exe).is_file()
docs=['IGRA.md','README.md','CENTRE.md','frontages.md','west.md','konjuh.md','district.md',
      'neighborhood.md','FIELDWORK.md','CDLA-Permissive-2.0.txt']
with ZipFile(out.with_suffix('.partial'),'w',compression=ZIP_DEFLATED,compresslevel=2) as z:
    for root in [folder/'Engine',folder/'Zivinice']:
        for f in sorted(root.rglob('*')):
            rel=f.relative_to(folder)
            if any(p.lower() in {'saved','intermediate','logs','crashes','deriveddatacache'} for p in rel.parts):
                continue
            if f.suffix.lower() in {'.key','.pem','.pdb','.log','.dmp','.exp','.lib','.obj','.bak','.ilk'}:
                continue
            if f.is_file():z.write(f,rel)
    z.write(folder/'Zivinice.exe','Zivinice.exe')
    z.write(folder/'NOTICES.txt','NOTICES.txt')
    for n in docs:z.write(s/n,n)
with ZipFile(out.with_suffix('.partial')) as z:
    assert z.testzip() is None
    assert 'Zivinice.exe' in z.namelist() and exe in z.namelist()
    assert any(name.endswith('.ucas') for name in z.namelist())
    print(len(z.namelist()),'files checked')
out.with_suffix('.partial').replace(out)
print(out,out.stat().st_size,'bytes')
