"""Write compact little endian city data for the standalone UE pawn. Units are metres east and south."""
from pathlib import Path
import math,json,struct
s=Path(__file__).resolve().parent
a=s.parent/'Assets'
out=s/'Unreal/Content/StreetData'
out.mkdir(exist_ok=True)
d=json.loads((a/'world.json').read_text('utf8'))
shops=json.loads((a/'shops.json').read_text('utf8'))
roads=[(p,w,k,n) for k,w,p,n,b in d['roads'] if k in ('road','path')]
blocks=[p for p,i in d['blocks'] if i not in d['openSites']]
for x,y,r in d['circles']:
    blocks.append([[x+r*math.cos(i*math.pi/8),y+r*math.sin(i*math.pi/8)] for i in range(16)])
blocks.append([[136.6+u*.674+v*1.081,-300.1-u*1.46+v*.498] for u,v in ((1,1),(1,-1),(-1,-1),(-1,1))])
places=[list(v) for v in d['places']]
places[4][1:]=[-54.2,178.25,-2.092]
for name,k,_,_,x,y,yaw,oid in shops:
    if oid==1334645140:name='Apoteka Adonis'
    if oid==12481801443:name,x,y,yaw='HT ERONET Centar',5.45,-239.30,-.353
    places.append([name or k,x,y,yaw])
seen=set()
for n,p in d['streets']:
    if not n or n in seen:continue
    seen.add(n)
    x,y=p[len(p)//2]
    places.append([n,x,y,0])
with (out/'Grid.dat').open('wb') as f:
    def write(fmt,*v):f.write(struct.pack('<'+fmt,*v))
    def label(n):
        raw=n.encode('utf8')
        write('i',len(raw))
        f.write(raw)
    def line(p):
        write('i',len(p))
        for x,y in p:write('ff',x,y)
    write('iiiii',502,len(blocks),len(roads),len(places),len(d['flight']))
    for row in d['grid']:write('421f',*row)
    for p in blocks:line(p)
    for p,w,k,n in roads:
        label(n)
        write('f',w*.5 if k=='road' else -w*.5)
        line(p)
    for name,x,y,yaw in places:
        label(name)
        write('fff',x,y,yaw-math.pi*.5)
    for t,x,y,h,yaw,pitch,fov in d['flight']:write('6f',x,y,h,yaw-math.pi*.5,pitch,fov)
print('Native navigation',len(blocks),len(roads),len(places))
