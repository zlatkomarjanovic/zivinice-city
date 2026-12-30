"""Reads the plan of road-plan.mjs (every surface of the town from above, 25 cm).

  .venv/Scripts/python road-plan.py                 leftovers of the whole town: grass that lies between
                                                    paved surfaces and is too small or too thin to be a verge
  .venv/Scripts/python road-plan.py x z size name   a drawing of one place, 8 px per metre
Writes .venv/scratch/plan/leftovers.json and drawings as .venv/scratch/plan/<name>.png
"""
import json,sys,re
from pathlib import Path
import numpy as np
from scipy import ndimage as nd
from PIL import Image,ImageDraw
P=Path(__file__).parent/'.venv'/'scratch'/'plan'
J=json.loads((P/'plan.json').read_text('utf8'));W,H,S,X0,Z0=J['w'],J['h'],J['s'],J['x'],J['z']
raw=np.memmap(P/'plan.bin',dtype=np.uint8,mode='r').reshape(H,W*3)
cls=np.ascontiguousarray(raw[:,:W*2]).view('<u2').reshape(H,W);top=raw[:,W*2:]
NONE,GREEN,LANE,WALK,HARD,PAINT,OTHER,WATER,RAIL,HOUSE=range(10)
def kind(n):
    l=n.lower()
    if not n:return NONE
    if l.startswith('mat:'):
        k=l[4:];return {'grass':GREEN,'park':GREEN,'forest':GREEN,'yard':GREEN,'road':LANE,'path':WALK,'square':WALK,'plaza':WALK,'paved':WALK,'pitch':HARD,'stripe':PAINT,'water':WATER,'rail':RAIL}.get(k,OTHER)
    if n=='|ffffff':return GREEN
    if 'obala' in l:return WATER
    if re.search(r'grass|gras$|travnjak|trava|embankment|meadow|njive|bankina|lawn',l):return GREEN
    if n.startswith('Kolovoz|') or 'bridge road' in l:return LANE
    if n.startswith('Kolovoz: stripe'):return PAINT
    if n.startswith('Footways') or 'spojevi plo' in l:return WALK
    if re.search(r'asph|road|asfalt|parking|lot\|',l):return HARD
    if re.search(r'pav|plo|hex|slab|conc|beton|behaton|opeka|opločnik|cobble|tile|grav|court|brick|drive|wood|stone',l):return HARD
    return OTHER
table=np.array([kind(n) for n in J['names']],np.uint8);g=table[cls]
def draw_house(img,fill,x0,z0,s,mode):
    d=ImageDraw.Draw(img)
    w,h=img.size
    for i,p in J['blocks']:
        q=[((a-x0)*s,(b-z0)*s) for a,b in p]
        if len(q)>2 and max(a for a,_ in q)>0 and min(a for a,_ in q)<w and max(b for _,b in q)>0 and min(b for _,b in q)<h:d.polygon(q,fill=fill,outline=mode)
img=Image.new('L',(W,H));draw_house(img,1,X0,Z0,1/S,1);house=np.asarray(img)>0
COL=np.array([[255,0,255],[104,140,72],[92,92,96],[190,186,176],[150,140,150],[250,250,250],[210,150,90],[70,110,190],[120,90,70],[60,30,30]],np.uint8)
if len(sys.argv)>3:
    import math
    x,z,size=map(float,sys.argv[1:4]);name=sys.argv[4] if len(sys.argv)>4 else 'place';k=float(sys.argv[5]) if len(sys.argv)>5 else 8
    i,j,n=int((x-size/2-X0)/S),int((z-size/2-Z0)/S),int(size/S)
    im=Image.fromarray(COL[g[j:j+n,i:i+n]]).resize((int(size*k),)*2,0);x0,z0=x-size/2,z-size/2
    draw_house(im,(120,60,50),x0,z0,k,(30,10,10));d=ImageDraw.Draw(im)
    for t in range(int(np.ceil(x0/10)),int((x0+size)/10)+1):d.text(((t*10-x0)*k,2),str(t*10),fill=(255,255,0))
    for t in range(int(np.ceil(z0/10)),int((z0+size)/10)+1):d.text((2,(t*10-z0)*k),str(t*10),fill=(255,255,0))
    for a,b,*_ in J['poles']:
        if x0<a<x0+size and z0<b<z0+size:q=((a-x0)*k,(b-z0)*k);d.ellipse([q[0]-3,q[1]-3,q[0]+3,q[1]+3],fill=(255,40,40))
    im.save(P/f'{name}.png');print(P/f'{name}.png');sys.exit()
# ---- leftovers: grass cells within 14 m of a street, cut off or too thin
free=(g==GREEN)&~house;lane=np.isin(g,(LANE,PAINT));paved=np.isin(g,(LANE,PAINT,WALK,HARD))
near=nd.distance_transform_edt(~lane)*S<14
r=5  # 1.25 m: what a disc of that size cannot enter is thinner than 2.5 m
disc=np.hypot(*np.mgrid[-r:r+1,-r:r+1])<=r+.3
body=nd.binary_opening(free,disc);thin=free&~body&near
lab,n=nd.label(thin,np.ones((3,3)));size=np.bincount(lab.ravel())*S*S;box=nd.find_objects(lab);rows=[]
whole,m=nd.label(free,np.ones((3,3)));full=np.bincount(whole.ravel())*S*S
ring=np.ones((3,3))
for i,b in enumerate(box):
    a=size[i+1]
    if a<.4:continue
    b=tuple(slice(max(0,q.start-2),q.stop+2) for q in b);me=lab[b]==i+1;rim=nd.binary_dilation(me,ring)&~me
    t=g[b][rim];hard=np.isin(t,(LANE,PAINT,WALK,HARD)).mean();wall=house[b][rim].mean();soft=((t==GREEN)&~house[b][rim]).mean()
    if hard<.35 or not np.isin(t,(LANE,PAINT)).any() and not (t==WALK).any():continue
    z,x=np.argwhere(me).mean(0);island=full[whole[b][me][0]]
    rows.append([round(X0+(b[1].start+x)*S,1),round(Z0+(b[0].start+z)*S,1),round(float(a),1),round(float(hard),2),round(float(wall),2),round(float(island),1),bool(np.isin(t,(LANE,PAINT)).mean()>.2)])
rows.sort(key=lambda q:-q[2])
(P/'leftovers.json').write_text(json.dumps(rows))
print(len(rows),'thin or cut off pieces of grass beside paved ground,',round(sum(q[2] for q in rows)),'m2; islands under 25 m2:',sum(q[5]<25 for q in rows),'; touching a carriageway:',sum(q[6] for q in rows))
for q in rows[:40]:print(q)
