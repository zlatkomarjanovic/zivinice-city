from pathlib import Path
import json
import numpy as np
from tree_species import SPECIES
from tree_grow import write_glb

root = Path('.venv/treegen')
for name,(spec,seed) in SPECIES.items():
    levels = []
    for level in json.loads((root/f'tree_{name}.json').read_bytes()):
        p,n,uv,c,w,i = [np.asarray(a).reshape(-1,d) for a,d in zip(level,[3,3,2,4,4,1])]
        levels.append((p,n,uv,c/127,w/255,i.ravel()))
    write_glb(root/f'tree_{name}.glb',spec['title'],name,levels,(spec['R'],spec['H']))
