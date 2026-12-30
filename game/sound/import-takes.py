"""Process only specified new resident takes. Never re-encode another recording."""
import json, runpy, sys
from pathlib import Path
cut = runpy.run_path(str(Path(__file__).with_name("cut-voices.py")))
folder = Path(cut["SRC"])
takes = folder / "takes-residents.json"
rows = folder / "cuts.json"
read = lambda path: json.loads(path.read_text(encoding="utf8"))
recordings, clips = read(takes), read(rows)
changed = 0
for name in sys.argv[1:]:
    if not name.isalnum():
        raise ValueError(name)
    t = read(folder / (name+".take.json"))
    assert name == t["who"] and t["file"] == "r-"+name+".mp3"
    if any(r["who"]==name for r in recordings):
        print("Already recorded",name)
        continue
    names = {id+t.get("suffix","")+".m4a" for id in t["ids"]}
    assert not names.intersection(c["name"] for c in clips)
    _,parts,warnings = cut["one"](t)
    if len(parts)!=len(t["ids"]) or any(" for " in w and 'letters' not in w for w in warnings):
        raise ValueError(warnings)
    for w in warnings: print(w)
    assert {c["name"] for c in parts} == names
    recordings.append(t)
    clips.extend(parts)
    changed += len(parts)
if changed:
    for path,data in [(takes,recordings),(rows,clips)]:
        new=path.with_suffix(".tmp")
        new.write_text(json.dumps(data,ensure_ascii=False,indent=0),encoding="utf8")
        new.replace(path)
print("New lines",changed)
