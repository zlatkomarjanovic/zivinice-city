"""Compile the local front walks and driveways for the browser. Run in Source.
Lengths are in metres. The map does not establish rights of access or ownership.
"""
import math, json, sys
from pathlib import Path
from collections import Counter
import numpy as np
import shapely as sh
import osmium as osm

A=Path('../Assets')
R=Path('../Reference')
D=json.loads((A/'world.json').read_text('utf8'))
B=json.loads((A/'recipe.json').read_text('utf8'))['buildings']
assert len(B)==len(D['blocks']) and all(b[0]==i for b,(p,i) in zip(B,D['blocks']))
osmdata=json.loads((R/'city.json').read_text('utf8'))
walls=np.array([sh.Polygon(p).buffer(0) for p,i in D['blocks']])
indices={b[0]:i for i,b in enumerate(B)}
lookup=sh.STRtree(walls)
area=sh.area(walls)
avoid=[]
exclude=set(D['openSites'])|{198669873,198669886,198669875,238958083,198670558,238953628,238959778,835820898,198669879,
    238953781,238964237,835820095,944704832,238952407,238956302,198669896,944704830,944704831,*range(944706658,944706665)}
tags={}
ways={}
gates=[]
for ident,t,p in osmdata:
    if 'building' in t:tags[ident]=t['building']
    if t.get('barrier')=='gate' and len(p)==1:gates.extend(p)
    if len(p)<2:continue
    if 'highway' in t:
        for a,b in zip(p,p[1:]):ways[(*a,*b)]=(ident,t)
    if 'barrier' in t:avoid.append(sh.LineString(p).buffer(.21))
    if len(p)<4 or p[0]!=p[-1]:continue
    if t.get('landuse') in ('industrial','religious','cemetery','commercial','quarry','forest') or t.get('natural')=='water' or t.get('leisure') in ('pitch','park') or t.get('amenity') in ('parking','marketplace','school'):
        avoid.append(sh.Polygon(p).buffer(.06))

# Recover the OSM service subtype discarded by the general scene export.
wayids={v[0] for v in ways.values()}
drives={o.id for o in osm.FileProcessor(str(R/'ba.osm.pbf'),osm.osm.WAY).with_filter(osm.filter.TagFilter(('service','driveway'))) if o.id in wayids}
roads=[];street=[];radii=[];modes=[];network=[];roadmask=[]
for k,w,pts,name,bridge in D['roads']:
    if len(pts)<2:continue
    g=sh.LineString(pts)
    if bridge or k not in ('road','path'):
        avoid.append(g.buffer(w/2+(.8 if k=='river' else 1.0)))
        continue
    roadmask.append(g.buffer(w/2+.17))
    ident,t=next((ways[(*a,*b)] for a,b in zip(pts,pts[1:]) if (*a,*b) in ways),(0,{}))
    if t.get('highway') in ('primary','primary_link','motorway','trunk') or t.get('access')=='no':
        avoid.append(g.buffer(w/2+1.0))
        continue
    for a,b in zip(pts,pts[1:]):
        if math.dist(a,b)<.1:continue
        roads.append(sh.LineString([a,b]));radii.append(w/2)
        street.append([*a,*b])
        modes.append(2 if ident in drives else 0 if k=='path' else 1)
        network.append(ident)
# Query exact mapped and detected geometry without retaining any address fields.
roadIndex=sh.STRtree(roads)
roads=np.array(roads);street=np.array(street);radii=np.array(radii);modes=np.array(modes);network=np.array(network)
bad=sh.STRtree(avoid);routes=sh.STRtree(roadmask)
def height(x,z):
    u=max(0,min(419.999,x/20+210));v=max(0,min(419.999,z/20+210))
    i=int(u);j=int(v);a=u-i;b=v-j;g=D['grid']
    return (g[j][i]*(1-a)+g[j][i+1]*a)*(1-b)+(g[j+1][i]*(1-a)+g[j+1][i+1]*a)*b

# Find exact existing modeled door centres by joinery UV row. Avoid placing
# duplicate porches on the previously detailed neighbourhood.py elevations.
buf=np.memmap(A/'mesh.bin',dtype='<i4',mode='r').reshape(-1,4)
custom={};offset=0
for mat,n,_ in D['parts']:
    if mat=='joinery':
        q=buf[offset:offset+n].reshape(-1,6,4)
        win=q.view('<i2')[:,:,7]
        for quad in q[win.min(axis=1)==0]:
            a,b=quad[0,[0,2]]*.001,quad[1,[0,2]]*.001
            if np.linalg.norm(a-b)>1.4:continue
            pt=sh.Point((a+b)/2)
            idx=int(lookup.nearest(pt))
            if walls[idx].distance(pt)<.25:custom[idx]=np.array(pt.coords[0])
    offset+=n
assert len(custom)>=350
fronts=[];own=[];specials=[]
for idx,(ident,p,h,n,roof,kind,_) in enumerate(B):
    known=tags.get(ident,'inferred')
    if kind!='house' or ident in exclude or known not in ('yes','inferred','house','residential','detached','terrace','garage'):continue
    if not (area[idx]>=40 or known in ('house','residential','garage') or idx in custom):continue
    if area[idx]>251:continue
    X,Z=(sum(v)/len(p) for v in zip(*p))
    Y=height(X,Z)
    for a,b in zip(p,p[1:]+p[:1]):
        w=math.dist(a,b)
        if w<3.36:continue
        ux,uz=(b[0]-a[0])/w,(b[1]-a[1])/w
        x,z=(a[0]+b[0])/2,(a[1]+b[1])/2
        if idx in custom:
            px,pz=custom[idx]
            if not .14<(px-x)*uz-(pz-z)*ux<.16 or abs((px-x)*ux+(pz-z)*uz)>w/2:continue
            x,z=px-uz*.149,pz+ux*.149
        elif not (abs(X)<420 and abs(Z+220)<610 and w>6):
            # Meet an actual existing UV bay so no adjacent opening is hidden.
            bays=max(1,round(w/3.35))
            if bays%2==0:
                shift=w/bays*.5*(-1 if ident%2 else 1)
                x+=ux*shift;z+=uz*shift
        if abs(height(x,z)-Y)>.74:continue
        own.append(idx);fronts.append([x,z,uz,-ux,w,Y,h])
        specials.append(idx in custom)

def length(a):return np.linalg.norm(a,axis=1)
def dot(a,b):return np.sum(a*b,axis=1)
F=np.array(fronts);own=np.array(own);specials=np.array(specials)
ii,jj=roadIndex.query(sh.points(F[:,:2]),predicate='dwithin',distance=44.)
P=F[ii,:2];Q=street[jj,:2];v=street[jj,2:]-Q
u=np.clip(dot(P-Q,v)/dot(v,v),0,1)
m=Q+v*u[:,None]-P
dist=np.maximum(.0001,length(m));dirs=m/dist[:,None]
clear=dist-radii[jj]
alignment=dot(F[ii,2:4],dirs)
keep=(clear>.49)&(clear<39)&(alignment>.585)
ii=ii[keep];jj=jj[keep];u=u[keep];dirs=dirs[keep];P=P[keep];clear=clear[keep];alignment=alignment[keep]
# Favor explicitly mapped driveway endpoints and front-facing routes.
cost=clear+16*(1-alignment)+np.choose(modes[jj],[1.4,0.,-4.5])+np.maximum(clear-24,0)*.5
order=np.argsort(cost+specials[ii]*-100.,kind='stable')
# Make the first metre perpendicular to the entrance, then bend toward the lane.
# Clip the final edge to the road boundary. The small overlap is below its top.
step=np.minimum(1.35,clear*.36)
E=P+F[ii,2:4]*step[:,None]
Rim=P+dirs*(clear+.065)[:,None]
paths=sh.linestrings(np.stack((P,E,Rim),axis=1))
# Reject whole candidates crossing a different footprint, water, tracks, closed
# boundaries, parks, industrial land or an intervening road. Retest wide strips.
ok=np.ones(len(paths),dtype=bool)
x,y=lookup.query(paths,predicate='dwithin',distance=.69)
ok[x[own[ii[x]]!=y]]=False
ok[bad.query(paths,predicate='dwithin',distance=.69)[0]]=False
cut=Rim-dirs*np.minimum(1.3,clear*.36)[:,None]
approach=sh.linestrings(np.stack((P,E,cut),axis=1))
ok[routes.query(approach,predicate='intersects')[0]]=False
# If a concave building wraps behind a road-facing wall, the path must not
# re-enter any part of its own outline after leaving the threshold.
depart=sh.linestrings(np.stack((P+.2*(E-P),E,Rim),axis=1))
ok[lookup.query(depart,predicate='intersects')[0]]=False
wide=ok.copy()
x,y=lookup.query(paths,predicate='dwithin',distance=1.58)
wide[x[own[ii[x]]!=y]]=False
wide[bad.query(paths,predicate='dwithin',distance=1.58)[0]]=False
used=set();footways=[];refs=[];links=[];counts=Counter();spatial={}
def cells(g):
    a,b,c,d=g.bounds
    return [(i,j) for i in range(math.floor(a/18),math.floor(c/18)+1) for j in range(math.floor(b/18),math.floor(d/18)+1)]

for a in order[ok[order]]:
    k=ii[a];idx=int(own[k]);j=int(jj[a])
    if idx in used:continue
    ident=B[idx][0];seed=abs(ident)*1259%997
    x,z,nx,nz,w,Y,h=F[k]
    ex,ez=E[a];rx,rz=Rim[a];span=clear[a]
    if abs(height(rx,rz)-height(x,z))>span*.205:continue
    if idx in custom and alignment[a]<.87:continue
    # Use a pedestrian width unless there is room for a vehicle, a wide bay,
    # moderate slope and an appropriate road. Existing porches only get walks.
    vehicle=(wide[a] and idx not in custom and w>6.5 and span>3.8 and modes[j]>0 and alignment[a]>.88
        and abs(height(rx,rz)-height(x,z))<span*.12 and (modes[j]==2 or tags.get(ident)=='garage' or (area[idx]>87 and seed%9<3)))
    width=2.68 if vehicle else (.98+.07*(seed%4))
    route=paths[a]
    # Skip conflicting aprons.
    g=route.buffer(width*.5+.064,cap_style='flat')
    cells_here=cells(g)
    near={u for cell in cells_here for u in spatial.get(cell,[])}
    if any(g.intersects(footways[u]) for u in near):continue
    if walls[idx].intersection(g).area>.12:continue
    if len(bad.query(g,predicate='intersects')):continue
    if any(int(k2)!=idx for k2 in lookup.query(g,predicate='intersects')):continue
    # Keep gates and plants for a separate clearance pass.
    for cell in cells_here:spatial.setdefault(cell,[]).append(len(footways))
    footways.append(g);used.add(idx)
    flags=(1 if idx in custom else 0)|(2 if modes[j]==2 else 0)|(4 if vehicle else 0)
    row=[idx,round(x,3),round(z,3),round(math.atan2(nz,nx),5),round(step[a],3),
         round(rx,3),round(rz,3),round(width,2),round(Y,3),h,flags,0,0,0]
    links.append(row);refs.append((idx,g,nx,nz,span,seed))
    counts['custom']+=int(idx in custom);counts['vehicle']+=int(vehicle)
    counts['driveway']+=int(modes[j]==2);counts['pedestrian link to path']+=int(modes[j]==0)
    counts['outside central kilometre']+=int(math.hypot(x,z+200)>1000)

# Place gateposts and low fence returns only when the entire occupied strip
# clears all roads, buildings, other approaches, lamp posts and mapped obstacles.
frontsIndex=sh.STRtree(footways)
poles=sh.STRtree(sh.points(D['props']))
gatebars=[];fencegrid={}
for row,ref in zip(links,refs):
    idx,g,nx,nz,span,seed=ref
    if span<6.25 or idx in custom or seed%5 not in (0,1,2):continue
    _,x,z,angle,step,rx,rz,width,*_=row
    ex,ez=x+step*nx,z+step*nz
    vx,vz=rx-ex,rz-ez
    norm=math.hypot(vx,vz);vx/=norm;vz/=norm
    dist=min(norm-1.4,2.05+(seed%8)*.25)
    gx,gz=rx-vx*dist,rz-vz*dist
    for side in (-1,1):
        a=width/2+.32
        for run in (1.57+seed%9*.188,.82):
            line=sh.LineString([(gx+side*vz*u,gz-side*vx*u) for u in (a,a+run)])
            if abs(height(*line.coords[0])-height(*line.coords[-1]))>.38:continue
            if any(len(tree.query(line,predicate='dwithin',distance=d)) for tree,d in ((frontsIndex,.163),(routes,.61),(lookup,.42),(bad,.45),(poles,.67))):continue
            if any(line.distance(gatebars[u])<.62 for cell in cells(line.buffer(.65)) for u in fencegrid.get(cell,[])):continue
            for cell in cells(line):fencegrid.setdefault(cell,[]).append(len(gatebars))
            row[11]=round(dist,3);row[12 if side<0 else 13]=round(run,2)
            gatebars.append(line);break

# Keep entries on isolated houses without drawing speculative through routes.
# Compact estimates retain the original model height and existing window bays.
door_only=[];tried=set()
for i,j in zip(ii[order],jj[order]):
    idx=int(own[i])
    if idx in used or idx in custom or i in tried:continue
    tried.add(i)
    x,z,nx,nz,w,Y,h=F[i]
    if w<4.16 or (abs(x)<420 and abs(z+220)<610):continue
    line=sh.LineString([(x+nx*.17,z+nz*.17),(x+nx*1.04,z+nz*1.04)])
    if any(len(tree.query(line,predicate='dwithin',distance=1.0)) for tree in (frontsIndex,routes,bad)):continue
    if any(int(other)!=idx for other in lookup.query(line,predicate='dwithin',distance=1.13)):continue
    if walls[idx].intersects(line):continue
    door_only.append([idx,round(x,3),round(z,3),round(math.atan2(nz,nx),5),round(Y,3),h])
    used.add(idx)

# Retain the four mapped gate markers if the track provides a direction.
# No ownership, identity, lot or private access information is included.
mapped=[]
for x,z in gates:
    j=int(roadIndex.nearest(sh.Point(x,z)))
    a,b,c,d=street[j]
    if roads[j].distance(sh.Point(x,z))<1.65:
        mapped.append([x,z,round(math.atan2(d-b,c-a),5),radii[j]])
points=sh.points(np.array(D['trees'])[:,:2])
drop=set(frontsIndex.query(points,predicate='dwithin',distance=.38)[0].tolist())
drop.update(sh.STRtree(gatebars).query(points,predicate='dwithin',distance=.44)[0].tolist())
forbidden=bad.query(footways,predicate='intersects')[0]
other,obstacle=lookup.query(footways,predicate='intersects')
assert len(forbidden)==0 and all(links[j][0]==block for j,block in zip(other,obstacle))
print('Walks and drives',len(links),'of',len(set(own)),'eligible shells',dict(counts),flush=True)
print('Door only',len(door_only),'garden returns',len(gatebars),'mapped gate positions',len(mapped),'roadside tree corrections',len(drop),flush=True)
data=json.dumps(dict(links=links,doors=door_only,omit=sorted(drop),gates=mapped),separators=(',',':'))
if '--stdout' in sys.argv:print(data)
elif '--check' not in sys.argv:
    out=A/'Street'/'homes.json'
    out.parent.mkdir(exist_ok=True)
    out.write_text(data,encoding='utf8')
    print(out,len(data),'bytes')
