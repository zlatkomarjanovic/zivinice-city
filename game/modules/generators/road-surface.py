"""Asphalt, painted lines, kerb returns, footways and the paving of the pedestrian centre, all cut
from the same rounded centrelines (road-lines.mjs). Offline, about a minute:

  node road-lines.mjs --town                  roads and footprints as the game has them
  .venv/Scripts/python road-surface.py        writes ../Assets/Street/sidewalks.json (footways plus
                                              the key "road") and ../Assets/Street/walk.json
  options: --dry (numbers only), --plan=file.json (shapes for a drawing)

It replaces the runs of promenade.py and sidewalks.py, their rules for where a footway exists are
kept. New here:
  - one street is one shape. The pieces of a bend share round joints, a change of width is a taper
  - every inner corner of a junction is a tangent arc. Radius by class: 8 m between two main roads,
    6 m from a main road into a housing street, 5 m between housing streets, 3 m for service lanes.
    Where a house stands close the radius shrinks step by step, at 0.8 m the corner stays square.
    The radii are design values, no kerb in town was measured
  - footways run round the same arc in their full depth and slope down where they end
  - grass strips under 0.9 m between a footway and a wall, or between two footways, are paved
  - beside a house that reaches over the edge the street draws in (key "nips")
  - edge paint stops at the arcs. Centre lines are 3 m dashes with 3 m gaps, one count per street
Mesh faces of the M-18 and of the bridges stay as they are in mesh.bin, everything else is replaced.
"""
import json,math,sys,time
from collections import defaultdict
from pathlib import Path
import numpy as np
import shapely as sh
from shapely.ops import substring

ROOT=Path(__file__).resolve().parents[1]
A=ROOT/'Assets';S=A/'Street'
clock=time.time()
def say(*a):print(f'{time.time()-clock:5.1f} s',*a,flush=True)
WORLD=json.loads((S/'world.json').read_text('utf8'))
TOWN=json.loads((Path(__file__).parent/'.venv'/'scratch'/'road-town.json').read_text('utf8'))
NAMES=('I ulica','II. ulica','Alije Izetbegovića','Maršala Tita','Oslobođenja','25. Novembar')
BINGO=(-581.84,-1028.9,50.45)
flat=dict(cap_style='flat',join_style='round',quad_segs=6)
dist=math.dist
key=lambda p:(round(p[0]*20),round(p[1]*20))

# ------------------------------------------------------------------ input
class Road:pass
roads=[]
for r in TOWN['roads']:
    if r['kind']!='road':continue
    q=Road();q.i=r['i'];q.src=r['from'];q.w=r['w'];q.h=r['w']/2;q.p=[tuple(p) for p in r['p']];q.name=r['name'];q.bridge=r['bridge'];q.m18=r['m18']
    q.lined=(q.w>=6.5 or r['painted']) and q.w>=5
    q.line=sh.LineString(q.p);q.L=q.line.length
    roads.append(q)
walls=[]
for oid,p in TOWN['solids']:
    g=sh.make_valid(sh.Polygon(p))
    # The arcade of passage.js is open below, as in roadedges.py.
    if oid==238953781:
        d=np.array([3.35,13.47]);n=np.array([d[1],-d[0]])/np.linalg.norm(d);o=np.array([114.85,-259.21])
        first=o+n*((np.array([113.2,-258.62])-o)@n+1.8);g=g.difference(sh.LineString([first-d,first+d*2]).buffer(1.8))
    walls.append(g)
houses=sh.STRtree(walls)
def near_walls(g,m=0):return [walls[j] for j in houses.query(g.buffer(m) if m else g,predicate='intersects')]

# ------------------------------------------------------------------ one shape per street
nodes=defaultdict(list)
for r in roads:
    if r.bridge:continue
    for k,p in enumerate(r.p):nodes[key(p)].append((r,k))
def out(r,k,first=2.):          # direction away from the node at the end k of road r
    p=r.p[k];q=r.line.interpolate(min(first,r.L)) if k==0 else r.line.interpolate(max(0,r.L-first))
    d=dist(p,(q.x,q.y)) or 1;return ((q.x-p[0])/d,(q.y-p[1])/d)
body={r.i:r.line.buffer(r.h,**flat) for r in roads if not r.bridge}
extra=[];tapers=0;joined=defaultdict(set)
junctions=[]
for n,arms in nodes.items():
    ends=[(r,k) for r,k in arms if k in (0,len(r.p)-1)]
    if len(arms)<2:continue
    p=arms[0][0].p[arms[0][1]]
    # The straightest pair is one street that runs on. Two arms alone always are.
    pairs=[]
    for a in range(len(ends)):
        for b in range(a+1,len(ends)):
            u,v=out(*ends[a]),out(*ends[b]);bend=math.degrees(math.acos(max(-1,min(1,-(u[0]*v[0]+u[1]*v[1])))))
            if ends[a][0] is not ends[b][0] and (len(arms)==2 or bend<50):pairs.append((bend+8*abs(ends[a][0].w-ends[b][0].w),a,b))
    used=set()
    for _,a,b in sorted(pairs):
        if a in used or b in used:continue
        used|={a,b};(r,k),(s,l)=ends[a],ends[b]
        joined[r.i].add((s.i,k,l));joined[s.i].add((r.i,l,k))
        h=min(r.h,s.h);extra.append(sh.Point(p).buffer(h,quad_segs=12))
        if abs(r.w-s.w)>.25:
            thin,at,wide=(r,k,s) if r.w<s.w else (s,l,r)
            # A change of width over 6 to 14 m, one metre along for every ten centimetres.
            run=min(14,max(6,10*(wide.w-thin.w)),.45*thin.L)
            line=substring(thin.line,0,run) if at==0 else substring(thin.line,thin.L-run,thin.L).reverse()
            steps=[line.interpolate(t/8,normalized=True) for t in range(9)];side=[[],[]]
            for t in range(9):
                a0,b0=steps[max(0,t-1)],steps[min(8,t+1)];d=a0.distance(b0) or 1;nx,nz=-(b0.y-a0.y)/d,(b0.x-a0.x)/d
                e=t/8;e=e*e*(3-2*e);w=wide.h+(thin.h-wide.h)*e
                for j,sg in enumerate((1,-1)):side[j].append((steps[t].x+nx*w*sg,steps[t].y+nz*w*sg))
            g=sh.make_valid(sh.Polygon(side[0]+side[1][::-1])).buffer(0)
            for b0 in near_walls(g):g=g.difference(b0.buffer(.3))
            extra.append(g);tapers+=1
    if len(arms)>2 or any(0<k<len(r.p)-1 for r,k in arms):junctions.append((p,arms))
say(len(roads),'roads,',len(junctions),'junctions,',tapers,'tapers')
raw=sh.union_all(list(body.values())+extra,grid_size=.001)

# ------------------------------------------------------------------ kerb returns
plan_old=json.loads((S/'walk.json').read_text('utf8'))
rails=[]
for k,w,p,n,b in WORLD['roads']:
    if k in('rail','river') and not b:rails.append(sh.LineString(p).buffer(w/2+.35,quad_segs=2))
decks=[]
for k,w,p,n,b in WORLD['roads']:
    if b and k!='rail':decks.append(sh.LineString(p).buffer(w/2+1.45,cap_style='flat'))
# Two plane trees of the walk film and the bin at the Monte corner, their pavement stays.
seen=[sh.Point(p).buffer(.9) for p in [(-16.26,-321.24),(55.08,-127.45),(6.33,-298.97)]]
block=sh.STRtree(rails+decks+seen);blockers=rails+decks+seen
bodies=sh.STRtree(list(body.values()));body_ids=list(body)
fills=[];arcs=[];monte=[];mouths=[];tally=defaultdict(int);square=[]
for p,arms in junctions:
    if dist(p,BINGO[:2])<BINGO[2]:continue
    here=sh.Point(p);rs={r.i:r for r,k in arms}
    hmax=max(r.h for r in rs.values());widths=sorted((r.w for r in rs.values()),reverse=True)
    if len(widths)==1:widths*=2
    a,b=widths[0],widths[1]
    r0=8 if b>=6.5 else 6 if a>=6.5 and b>=4.7 else 5 if b>=4.7 else 4 if a>=6.5 else 3
    reach=hmax+r0*2.4+4
    zone=here.buffer(reach);local=raw.intersection(here.buffer(reach+r0+2))
    done=sh.Polygon();rr=r0;had=set()
    while rr>=.8:
        closed=local.buffer(rr,quad_segs=24).buffer(-rr,quad_segs=24)
        for g in sh.get_parts(closed.difference(local.buffer(.0005))):
            if g.geom_type!='Polygon' or g.area<.02 or g.intersects(done) or not zone.contains(g):continue
            if g.distance(here)>hmax*3.2+1:continue
            if len(block.query(g,predicate='intersects')):continue
            # Room for a footway round the corner, at least a step to the wall.
            if near_walls(g,.75 if rr>1.6 else .3):continue
            # monte-plan.js bends this corner itself, with 6.4 m and its own asphalt below the arc.
            if g.centroid.distance(sh.Point(24,-247))<5:monte.append(g);continue
            fills.append((g,rr,p));arcs.append(sh.line_merge(g.boundary.difference(local.buffer(.004)))) ;done=done.union(g.buffer(.02));tally[round(rr,1)]+=1
        rr*=.84
    # Corners that stayed square, for the list.
    corner=local.buffer(1.2,quad_segs=8).buffer(-1.2,quad_segs=8).difference(local.buffer(.0005)).difference(done.buffer(.1))
    for g in sh.get_parts(corner):
        if g.area>.12 and g.distance(here)<hmax*3.2+1:square.append([round(g.centroid.x,1),round(g.centroid.y,1),'wall' if near_walls(g,.75) else 'rail or bridge' if len(block.query(g,predicate='intersects')) else 'other'])
say(len(fills),'kerb returns, radius:',dict(sorted(tally.items())),len(square),'corners stay square')
fill=sh.union_all([g for g,_,_ in fills],grid_size=.001)
asphalt=sh.union_all([raw,fill.buffer(.003)],grid_size=.001)
# A strip of grass under 0.6 m between two carriageways is no verge.
gap=asphalt.buffer(.3,quad_segs=3).buffer(-.3,quad_segs=3).difference(asphalt)
gap=sh.union_all([g for g in sh.get_parts(gap) if g.area>.05])
asphalt=sh.union_all([asphalt,gap.buffer(.003)],grid_size=.001)
# The same between the streets and the Bingo forecourt, whose own asphalt ends 0.4 m outside the ring.
court=sh.Polygon(TOWN['yard']).buffer(0)
gap=sh.union_all([asphalt.intersection(court.buffer(6)),court]).buffer(.5,quad_segs=3).buffer(-.5,quad_segs=3).difference(court).difference(asphalt)
gap=sh.union_all([g for g in sh.get_parts(gap) if g.geom_type=='Polygon' and g.area>.05 and g.distance(court)<.1 and g.distance(asphalt)<.1])
asphalt=sh.union_all([asphalt,gap.buffer(.003)],grid_size=.001)
say('asphalt',round(asphalt.area),'m2, strips closed',round(gap.area))
# A house that reaches over the edge of a street. The street draws in there, about one metre in
# eight along, and leaves 0.5 m before the wall. At least 3.2 m of asphalt stay (2.6 m in a lane).
# Which side is wrong, the mapped house or the assumed width, is not known.
pinch={};nips=[]
for r in roads:
    if r.bridge or r.m18:continue
    need=[defaultdict(float),defaultdict(float)]
    for b in near_walls(body[r.i]):
        for g in sh.get_parts(b.intersection(body[r.i])):
            if g.area<.02:continue
            for q in sh.get_coordinates(g.segmentize(.4)):
                at=r.line.project(sh.Point(q));c=r.line.interpolate(at);a0,b0=r.line.interpolate(max(0,at-.2)),r.line.interpolate(min(r.L,at+.2))
                sg=0 if (b0.x-a0.x)*(q[1]-c.y)-(b0.y-a0.y)*(q[0]-c.x)>0 else 1;k=round(at*2)
                need[sg][k]=max(need[sg][k],r.h-dist((c.x,c.y),q)+.5)
    most=max(0,min(r.w-(3.2 if r.w>=4 else 2.6),r.h-.8));n=max(2,round(r.L*2))
    for sg in(0,1):
        if not need[sg] or most<.1 or max(need[sg].values())<.55:continue
        t=np.arange(n+1);d=np.zeros(n+1)
        for k,v in need[sg].items():d=np.maximum(d,min(v,most)-np.maximum(0,np.abs(t-k)*.5-.6)*.125)
        wide=np.convolve(np.pad(d,4,mode='edge'),np.ones(9)/9,'valid');d=np.where(d>=.9*d.max(),d,np.minimum(wide,most))
        pinch[r.i,sg]=d
        inner=[];outer=[]
        for k in range(n+1):
            at=r.L*k/n;c=r.line.interpolate(at);a0,b0=r.line.interpolate(max(0,at-.3)),r.line.interpolate(min(r.L,at+.3));l=a0.distance(b0) or 1
            nx,nz=-(b0.y-a0.y)/l*(1-2*sg),(b0.x-a0.x)/l*(1-2*sg)
            inner.append((c.x+nx*(r.h-d[k]),c.y+nz*(r.h-d[k])));outer.append((c.x+nx*(r.h+.02),c.y+nz*(r.h+.02)))
        g=sh.make_valid(sh.Polygon(inner+outer[::-1])).buffer(0);own_={r.i}|{i for i,_,_ in joined[r.i]}
        g=g.difference(sh.union_all([body[body_ids[j]].buffer(.01) for j in bodies.query(g,predicate='intersects') if body_ids[j] not in own_]))
        nips+=[(q,r.i,sg) for q in sh.get_parts(g) if q.geom_type=='Polygon' and q.area>.25 and near_walls(q,.55)]
nip=sh.union_all([g for g,_,_ in nips],grid_size=.001)
asphalt=asphalt.difference(nip)
# Where it meets a round corner: no wedge of grass between two pieces of asphalt, no thin tongue of asphalt.
again=[]
for g in sh.get_parts(sh.union_all([g for g,_,_ in nips]).buffer(3)):
    near=g.buffer(4).intersection(asphalt);keep=sh.union_all([b.buffer(.35) for b in near_walls(g,1)])
    done=near.buffer(1.2,quad_segs=12).buffer(-1.2,quad_segs=12).difference(keep).union(near.difference(keep.buffer(.01)))
    done=done.buffer(-1,quad_segs=12).buffer(1,quad_segs=12);again.append((g,done.intersection(g)))
asphalt=sh.union_all([asphalt.difference(sh.union_all([g for g,_ in again])),*[d.buffer(.002) for _,d in again]],grid_size=.001)
nips=[(q,i,sg) for g,i,sg in nips for q in sh.get_parts(g.difference(asphalt).buffer(-.02,join_style='mitre').buffer(.02,join_style='mitre')) if q.geom_type=='Polygon' and q.area>.1]
nip=sh.union_all([g for g,_,_ in nips],grid_size=.001)
asphalt=sh.union_all([g for g in sh.get_parts(asphalt) if g.geom_type=='Polygon' and g.area>.5])
say('streets drawn in beside houses:',len(nips),'places,',round(nip.area),'m2')

# The mouth of each side street: where a crossing and a stop line belong.
fill_tree=sh.STRtree([g for g,_,_ in fills]);fill_geo=[g for g,_,_ in fills]
for p,arms in junctions:
    rs={r.i for r,k in arms}
    for r,k in arms:
        if k not in(0,len(r.p)-1):continue
        if any(l==k for _,l,_ in joined[r.i]) and len({q.i for q,_ in arms})<3:continue
        u=out(r,k,6);ax=sh.LineString([p,(p[0]+u[0]*.01,p[1]+u[1]*.01)])
        t=0
        for j in fill_tree.query(sh.Point(p).buffer(22),predicate='intersects'):
            g=fill_geo[j]
            if dist(fills[j][2],p)>.1:continue
            c=sh.get_coordinates(g)-np.array(p);s=c@np.array(u);v=np.abs(c@np.array((-u[1],u[0])))
            on=np.abs(v-r.h)<.12
            if s.max()<=0:continue
            if on.any() and s[on].max()>0:t=max(t,float(s[on].max()))
        mouths.append([round(p[0],2),round(p[1],2),round(u[0],4),round(u[1],4),r.i,round(t,2)])

# ------------------------------------------------------------------ painted lines
def corners(line,o):
    g=line.offset_curve(o,quad_segs=8,join_style='round');return g if not g.is_empty else None
lines=[];metres=defaultdict(float)
def zone_of(r,gapw):
    """What crosses road r: every other street that is not its own continuation, and the arcs."""
    z=[];on={i for i,_,_ in joined[r.i]}
    for j in bodies.query(body[r.i].buffer(.5),predicate='intersects'):
        i=body_ids[j]
        if i==r.i or i in on:continue
        z.append(body[i].buffer(gapw if BY[i].w>=4.7 else .3,cap_style='flat',join_style='mitre'))
    return z
BY={r.i:r for r in roads}
yard=sh.Polygon(TOWN['yard']).buffer(0);mouth=sh.Polygon(TOWN['mouth']).buffer(.5)
centre_seen=set()
def ribbon(g,w,lift):
    for l in sh.get_parts(g):
        if l.geom_type!='LineString' or l.length<.3:continue
        l=l.simplify(.004).segmentize(2.4);c=np.array(l.coords)
        if len(c)<2:continue
        d=np.diff(c,axis=0);d/=np.maximum(np.hypot(*d.T),1e-9)[:,None]
        m=np.vstack([d[:1],d[:-1]+d[1:],d[-1:]]);m/=np.maximum(np.hypot(*m.T),1e-9)[:,None]
        n=np.column_stack([-m[:,1],m[:,0]])*w/2
        lines.append((c+n,c-n,lift));metres['edge' if lift==12 else 'centre']+=l.length
# An edge line belongs to an edge: where the asphalt widens into a mouth or a yard it stops.
rims=[]
for ring in sh.get_rings(sh.get_parts(asphalt)):
    c=sh.get_coordinates(ring);rims.append(np.stack([c[:-1],c[1:]],1))
rim=sh.STRtree(sh.linestrings(np.concatenate(rims)))
def along(l,reach=.55):
    n=max(2,math.ceil(l.length/.4));at=np.linspace(0,l.length,n+1)
    _,d=rim.query_nearest(sh.line_interpolate_point(l,at),return_distance=True,all_matches=False)
    ok=d<reach;out=[];q=0
    while q<=n:
        if not ok[q]:q+=1;continue
        e=q
        while e<n and ok[e+1]:e+=1
        if e>q:out.append(l if q==0 and e==n else substring(l,at[q],at[e]))
        q=e+1
    return out
for r in roads:
    if r.bridge or r.m18 or not r.lined:continue
    z=zone_of(r,1.);j=fill_tree.query(body[r.i].buffer(.2),predicate='intersects')
    z+=[fill_geo[q].buffer(.35) for q in j]+[mouth]+near_walls(body[r.i],.3)
    z=sh.union_all(z) if z else sh.Polygon()
    for sg in(1,-1):
        g=corners(r.line,sg*(r.h-.2));d=pinch.get((r.i,0 if sg>0 else 1))
        if d is not None:
            c=[];n=len(d)-1
            for k in range(n+1):
                at=r.L*k/n;q=r.line.interpolate(at);a0,b0=r.line.interpolate(max(0,at-.3)),r.line.interpolate(min(r.L,at+.3));l=a0.distance(b0) or 1;o=sg*(r.h-.2-d[k])
                c.append((q.x-(b0.y-a0.y)/l*o,q.y+(b0.x-a0.x)/l*o))
            g=sh.LineString(c)
        if g is None:continue
        g=g.difference(z)
        # Short pieces between two mouths looked like scraps.
        g=sh.union_all([q for l in sh.get_parts(sh.line_merge(g) if g.geom_type=='MultiLineString' else g) if l.length>1 for q in along(l) if q.length>6.5])
        ribbon(g,.12,12)
# One count of dashes per street, through all its pieces.
for r in roads:
    if r.i in centre_seen or r.bridge or r.m18 or r.w<6.5:continue
    chain=[(r,True)];centre_seen.add(r.i)
    for ahead in(True,False):
        cur,k=r,(len(r.p)-1 if ahead else 0)
        while True:
            nxt=[(i,l) for i,a,l in joined[cur.i] if a==k and i not in centre_seen and BY[i].w>=6.5 and not BY[i].m18 and not BY[i].bridge]
            if not nxt:break
            i,l=nxt[0];s=BY[i];centre_seen.add(i);fwd=(l==0)==ahead
            chain.append((s,fwd)) if ahead else chain.insert(0,(s,fwd))
            cur,k=s,(len(s.p)-1 if l==0 else 0)
    pts=[]
    for s,fwd in chain:pts+=(s.p if fwd else s.p[::-1])[1 if pts else 0:]
    c=sh.LineString(pts);ids={s.i for s,_ in chain};z=[mouth]
    for s,_ in chain:
        for j in bodies.query(body[s.i],predicate='intersects'):
            i=body_ids[j]
            # A yard entrance at the side does not break a centre line, a street does.
            if i in ids or BY[i].w<4.7:continue
            z.append(BY[i].line.buffer(BY[i].h+.6,cap_style='flat' if BY[i].w<s.w else 'round'))
    z=sh.union_all(z);n=int(c.length/6)+1
    for q in range(n):
        g=substring(c,q*6+1.5,min(c.length,q*6+4.5))
        if g.length<.8 or g.intersects(z):continue
        ribbon(g,.13,15)
say('paint',{k:round(v) for k,v in metres.items()},'m')

# ------------------------------------------------------------------ paving of the pedestrian centre (promenade.py)
extent=sh.box(-229,-380,239,-169)
old=[(sh.LineString(p),w,n) for k,w,p,n,b in WORLD['roads'] if k=='road' and sh.LineString(p).intersects(extent)]
fine=[(r.line,r.w,r.name) for r in roads if r.line.intersects(extent)]
def centre_plan():
    route=sh.line_merge(sh.MultiLineString([l for l,w,n in fine if n=='Oslobođenja']))
    tar=sh.union_all([asphalt.intersection(extent.buffer(30)),*[r.line.buffer(r.h,cap_style='flat',join_style='mitre') for r in roads if r.bridge and r.line.intersects(extent)]],grid_size=.001)
    walk=sh.union_all([route.buffer(6.7),route.buffer(10.6).intersection(sh.box(-189,-247,33,-181)),
        route.buffer(18.5).intersection(sh.box(28,-305,184,-203)),
        sh.Polygon([(143,-285),(155,-280),(173,-290),(170,-324),(142,-314)]),
        sh.Polygon([(-12,-257),(10,-264),(18,-239),(-6,-228)]),
        *[l.buffer(w/2+2.6,join_style='round') for l,w,n in fine if n in ('Alije Izetbegovića','Maršala Tita','I ulica')]])
    # The return carries the paving round the corner in its old depth.
    walk=sh.union_all([walk]+[a.buffer(2.2,cap_style='flat') for g,a in zip(fill_geo,arcs) if g.intersects(walk) and walk.intersection(g).area>.25*g.area]).intersection(extent)
    edge=tar.boundary.intersection(walk.buffer(-.45)).intersection(extent.buffer(-1))
    edge=sh.line_merge(edge) if edge.geom_type=='MultiLineString' else edge
    ring=tar.buffer(.48,quad_segs=8).difference(tar);paving=sh.set_precision(walk.difference(tar),.001);curb=[]
    for l in sh.get_parts(edge):
        if l.geom_type!='LineString' or l.length<.12:continue
        # Stones about 0.94 m long run on through the points of the line. On an arc they are shorter.
        l=l.simplify(.004);c=list(l.coords)
        cuts=[0];acc=0
        for a,b,d in zip(c,c[1:],c[2:]+[None]):
            acc+=dist(a,b)
            if d:
                t=abs((math.atan2(d[1]-b[1],d[0]-b[0])-math.atan2(b[1]-a[1],b[0]-a[0])+math.pi)%(2*math.pi)-math.pi)
                if t>.35:cuts.append(acc)
        cuts.append(l.length)
        for s0,s1 in zip(cuts,cuts[1:]):
            if s1-s0<.12:continue
            part=substring(l,s0,s1);bow=sum(abs((math.atan2(z[1]-y[1],z[0]-y[0])-math.atan2(y[1]-x[1],y[0]-x[0])+math.pi)%(2*math.pi)-math.pi) for x,y,z in zip(list(part.coords),list(part.coords)[1:],list(part.coords)[2:]))/max(.1,s1-s0)
            count=max(1,round((s1-s0)/(.94 if bow<.06 else .5)))
            for j in range(count):
                a,b=l.interpolate(s0+(s1-s0)*j/count),l.interpolate(s0+(s1-s0)*(j+1)/count);d=a.distance(b)
                if d<.1:continue
                x,z,u,v=(a.x+b.x)/2,(a.y+b.y)/2,(b.x-a.x)/d,(b.y-a.y)/d
                sign=-1 if tar.contains(sh.Point(x-.07*v,z+.07*u)) else 1
                curb.append([x,z,math.atan2(v,u)+(math.pi if sign<0 else 0),d-.012])
    def tris(g):
        ret=[]
        for p in sh.get_parts(g):
            if p.area<.005 or p.geom_type!='Polygon':continue
            for f in sh.get_parts(sh.constrained_delaunay_triangles(p.simplify(.003).segmentize(2.3))):
                if f.area>=.00001:ret.extend(list(f.exterior.coords)[:3])
        return ret
    drains=[]
    for s in range(14,int(route.length)-4,23):
        a,b=route.interpolate(s-.01),route.interpolate(s+.01);r=math.atan2(b.y-a.y,b.x-a.x);p=route.interpolate(s)
        for j in(-1,1):
            x,z=p.x-3.13*j*math.sin(r),p.y+3.13*j*math.cos(r)
            if tar.boundary.distance(sh.Point(x,z))<.43:drains.append([x,z,r])
    return dict(tile=tris(paving.difference(ring)),edge=tris(ring.intersection(paving)),curb=curb,drain=drains),paving
plan,paving=centre_plan()
plan={k:[[round(q,5) for q in v] for v in arr] for k,arr in plan.items()}
say('centre',{k:f'{len(plan_old[k])} -> {len(plan[k])}' for k in plan})
town=sh.union_all(sh.polygons(np.array(plan['tile']+plan['edge'])[:,:2].reshape(-1,3,2)),grid_size=.001)

# ------------------------------------------------------------------ footways (rules of sidewalks.py)
import osmium as osm
rawmap=json.loads((ROOT/'Reference'/'city.json').read_text('utf8'));pbf=str(ROOT/'Reference'/'ba.osm.pbf')
ids=[i for i,t,p in rawmap if len(p)>1 and 'highway' in t]
tags={way.id:dict(way.tags) for way in osm.FileProcessor(pbf,osm.osm.WAY).with_filter(osm.filter.IdFilter(ids)) if 'highway' in way.tags}
start=defaultdict(list)
for i,t,p in rawmap:
    if i in tags and len(p)>1:start[tuple(p[0])].append((p[1],tags[i]))
say('map tags',len(tags))
urban=sh.box(-1060,-1460,920,1140);inner=sh.box(-550,-900,525,525)
final=defaultdict(list)
for r in TOWN['roads']:final[r['from']].append((r['w'],[tuple(p) for p in r['p']]))
candidates=[];openings=[];limits=[];dedicated=[];depth_of={}
for n0,(k,w,p,n,bridge) in enumerate(WORLD['roads']):
    t=next((data for q,data in start.get(tuple(p[0]),[]) if data and q==p[1]),{})
    L=sh.LineString(p)
    if k in('river','rail') and not bridge:limits.append(L.buffer(w/2+.35,quad_segs=2))
    if bridge:
        if k!='rail':
            limits.append(L.buffer(w/2+1.45,cap_style='flat'))
            for origin in(p[0],p[-1]):
                run=17 if k=='road' else 14
                for x,z,r in [(-137.58,-825.21,57.5),(-150.23,-833,35),(331.87,-343.21,54.1),(320.36,-360.23,84)]:
                    if dist(origin,(x,z))<.05:run=r
                for kk,ww,q,nn,b in WORLD['roads']:
                    if b or kk!=k or abs(w-ww)>.8 or origin not in(q[0],q[-1]):continue
                    limits.append(substring(sh.LineString(q if origin==q[0] else q[::-1]),0,run).buffer(w/2+1.45,cap_style='flat'));break
        continue
    if k=='road' and w<4.7:
        for ww,q in final[n0]:openings.append(sh.LineString(q).buffer(ww/2+.12,cap_style='round',quad_segs=3))
        continue
    if t.get('sidewalk')=='no' or t.get('surface') in('ground','dirt','unpaved','gravel'):continue
    if k=='path':
        if t.get('highway')=='footway' and(t.get('footway')=='sidewalk' or(L.intersects(urban) and L.length<520)):dedicated.append(L.buffer(w/2,cap_style='flat',join_style='round',quad_segs=4))
        continue
    if k!='road':continue
    for ww,q in final[n0]:
        l=sh.LineString(q)
        if t.get('sidewalk') in('yes','both'):candidates.append((l.buffer(ww/2+1.8,**flat),1.8));continue
        if not l.intersects(urban) or t.get('highway') not in('residential','primary','secondary','tertiary'):continue
        if not n and w<6.5 and not l.intersects(inner):continue
        depth=2.08 if n in NAMES else 1.67 if n or w>6 else 1.43
        for run in sh.get_parts(l.intersection(urban if n or w>6 else inner)):
            if run.geom_type!='LineString' or run.length<3:continue
            count=max(1,math.ceil(run.length/34))
            probes=sh.line_interpolate_point(run,(np.arange(count)+.5)/count,normalized=True)
            density=np.bincount(houses.query(probes,predicate='dwithin',distance=41)[0],minlength=count)
            valid=density>=(1 if n in NAMES else 3 if n or w>6 else 7)
            for j in range(1,count-1):
                if valid[j-1] and valid[j+1]:valid[j]=True
            for j,h in np.flatnonzero(np.diff(np.r_[False,valid,False])).reshape(-1,2):
                candidates.append((substring(run,j/count,h/count,normalized=True).buffer(ww/2+depth,**flat),depth))
# Beside the M-18 lies a grass shoulder. sidewalks.js cut the footways there at full height, now they
# end before it (its limit is width/2+1.8) and slope down.
for r in roads:
    if r.m18 and not r.bridge:limits.append(r.line.buffer(r.h+1.83,cap_style='flat'))
trunk_at={key(p) for r in roads if r.m18 for p in r.p}
for x,z,ux,uz,i,arc in mouths:
    if BY[i].m18 or key((x,z)) not in trunk_at or arc<=0:continue
    # Along the side street they end where its corner begins, straight across.
    limits.append(sh.LineString([(x,z),(x+ux*(arc+.3),z+uz*(arc+.3))]).buffer(BY[i].h+2.6,cap_style='flat'))
bands=sh.STRtree([g for g,_ in candidates]);turned=0;rounds=[]
for q0,(g,rr,p) in enumerate(fills):
    # Both ends of the arc need a footway, then it runs round the corner in the smaller depth.
    line=sh.get_coordinates(arcs[q0])
    if len(line)<2:continue
    d=((line[:,None]-line[None])**2).sum(2);i,j=np.unravel_index(d.argmax(),d.shape)
    hits=[bands.query(sh.Point(line[q]).buffer(.6),predicate='intersects') for q in(i,j)]
    if len(hits[0]) and len(hits[1]):
        depth=min(max(candidates[q][1] for q in h) for h in hits);rounds.append(arcs[q0].buffer(depth,cap_style='flat',quad_segs=10));turned+=1
        # A dropped kerb where people cross, in the last metre and a half of the arc.
# The half metre before such a house is paved.
join=sh.union_all([g for g,_ in candidates]+rounds+dedicated+[g for g,_,_ in nips],grid_size=.005)
decked=sh.union_all([r.line.buffer(r.h,**flat) for r in roads if r.bridge],grid_size=.005)
def carve(g):
    g=g.difference(asphalt).difference(decked).difference(town.buffer(.012,quad_segs=2))
    g=g.difference(sh.union_all([l for l in limits if l.intersects(g)],grid_size=.005))
    return g.difference(sh.union_all([walls[j] for j in np.unique(houses.query(g,predicate='intersects'))],grid_size=.005))
paths=carve(join)
# Grass strips under 0.9 m between footway and wall, or between two footways.
hug=sh.union_all([paths]+[walls[j] for j in np.unique(houses.query(paths.buffer(1),predicate='intersects'))],grid_size=.005)
strips=carve(hug.buffer(.45,quad_segs=3,join_style='mitre').buffer(-.45,quad_segs=3,join_style='mitre').difference(hug))
strips=[g for g in sh.get_parts(strips) if g.area>.15 and g.geom_type=='Polygon' and paths.intersection(g.buffer(.03)).area>.02*g.length*.2]
say('footways',round(paths.area),'m2,',turned,'of',len(fills),'returns with a footway, grass strips paved',len(strips),round(sum(g.area for g in strips)),'m2')
paths=sh.union_all([paths]+[g.buffer(.006,join_style='mitre') for g in strips],grid_size=.005)
paths=carve(paths)
# Nothing narrower than 0.44 m is left over as a tongue.
paths=sh.set_precision(paths.buffer(-.22,quad_segs=4).buffer(.22,quad_segs=4).intersection(paths).simplify(.015),.01)
# A piece that joins nothing is only kept when it is long enough to walk on.
polys=[p for p in sh.get_parts(paths) if p.geom_type=='Polygon' and p.area>(1.6 if p.distance(town)<.1 else 9)]
vert=[];idx={};top=[];rim=[]
def index(q):
    k=round(q[0]*100),round(q[1]*100)
    if k not in idx:idx[k]=len(vert);vert.append(k)
    return idx[k]
for p in polys:
    p=p.segmentize(2.2)
    for tri in sh.get_parts(sh.constrained_delaunay_triangles(p)):
        if tri.area>.0001:top.extend(index(v) for v in list(tri.exterior.coords)[:3])
    for ring in sh.get_rings(sh.orient_polygons(p)):
        c=[index(q) for q in ring.coords];rim.extend((a,b) for a,b in zip(c,c[1:]) if a!=b)
v=np.array(vert)*.01;rim=np.array(rim)
def pieces_of(g,n=24):
    r=[]
    for p in sh.get_parts(g):
        for ring in sh.get_rings(p):
            c=sh.get_coordinates(ring);r+=[sh.LineString(c[q:q+n+1]) for q in range(0,len(c)-1,n)]
    return r
kerb=sh.STRtree(pieces_of(asphalt))
mid=v[rim].mean(axis=1)
_,off=kerb.query_nearest(sh.points(mid),all_matches=False,return_distance=True)
# A cross end of a footway: a short edge that leaves the kerb and touches no wall and no paving.
size=np.hypot(*(v[rim[:,0]]-v[rim[:,1]]).T);side=(v[rim[:,1]]-v[rim[:,0]])/np.maximum(size,1e-9)[:,None]
outside=mid+np.column_stack([side[:,1],-side[:,0]])*.35
solid=sh.STRtree(list(sh.get_parts(town))+[t for g in polys for t in sh.get_parts(sh.constrained_delaunay_triangles(g))])
_,where=kerb.query_nearest(sh.points(v[rim].reshape(-1,2)),all_matches=False,return_distance=True);where=where.reshape(-1,2)
side_roads=[r for r in roads if not r.m18];lineof=sh.STRtree([r.line for r in side_roads]);lid,ldist=lineof.query_nearest(sh.points(mid),all_matches=False,return_distance=True)
ends=[]
for q in np.flatnonzero((off>.095)&(where.min(1)<.6)&(where.max(1)>.6)&(size>.3)):
    r=side_roads[lid[1][q]];s=r.line.project(sh.Point(mid[q]));a0,b0=r.line.interpolate(max(0,s-.5)),r.line.interpolate(s+.5);d=a0.distance(b0) or 1
    if abs(side[q]@np.array([(b0.x-a0.x)/d,(b0.y-a0.y)/d]))>.5:continue
    if len(solid.query(sh.Point(outside[q]),predicate='intersects')) or len(houses.query(sh.Point(outside[q]),predicate='intersects')):continue
    ends.append(sh.LineString(v[rim[q]]))
free=sh.STRtree(openings+[e.buffer(.01) for e in ends])
_,distance=free.query_nearest(sh.points(v),all_matches=False,return_distance=True)
h=np.round(16+12*np.clip((distance-.12)/1.5,0,1)).astype(int)
edge=[int(i) for (a,b),d in zip(rim,off) for i in(a,b if d>.095 else -b-1)]
say('Sidewalks',len(polys),'islands',round(sum(p.area for p in polys)),'m2',len(vert),'points',len(top)//3,'triangles,',len(ends),'ends slope down')

# ------------------------------------------------------------------ the mesh faces that go
src=np.memmap(S/'mesh.bin',dtype='<i4',mode='r').reshape(-1,4)
own={'road':{},'edge':{},'centre':{}}
mm=lambda x,z:(round(x*1000),round(z*1000))
keepers={r.src for r in roads if r.bridge or r.m18}
def city_strips():
    for r,(k,w,path,n,bridge) in enumerate(WORLD['roads']):
        if k!='road' or r in keepers:continue
        dense=[path[0]]
        for a,b in zip(path,path[1:]):
            N=math.ceil(dist(a,b)/9);dense.extend((a[0]+(b[0]-a[0])*j/N,a[1]+(b[1]-a[1])*j/N) for j in range(1,N+1))
        dirs=[]
        for a,b in zip(dense,dense[1:]):
            l=max(.001,dist(a,b));dirs.append((-(b[1]-a[1])/l,(b[0]-a[0])/l))
        def offset(j,s):
            p=dense[j];u=dirs[max(0,j-1)];q=dirs[min(len(dirs)-1,j)];m=((u[0]+q[0])/2,(u[1]+q[1])/2);f=s/max(.47,m[0]**2+m[1]**2)
            return (p[0]+m[0]*f,p[1]+m[1]*f)
        for j in range(len(dense)):
            for s in(-w/2,w/2):own['road'].setdefault(mm(*offset(j,s)),set()).add((r,j))
            if w>=5:
                for s in(-w/2-.067,-w/2+.067,w/2-.067,w/2+.067):own['edge'].setdefault(mm(*offset(j,s)),set()).add((r,j))
            if w>=6.5 and j+1<len(dense):
                for s in(-.075,.075):
                    a,b=offset(j,s),offset(j+1,s)
                    for t in(.22,.7):own['centre'].setdefault(mm(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t),set()).add((r,j))
city_strips()
def face(table,tri):
    sets=[]
    for x,z in tri:
        s=set()
        for a in(-1,0,1):
            for b in(-1,0,1):s|=table.get((x+a,z+b),set())
        if not s:return False
        sets.append(s)
    return any(all(any(r==q and abs(j-l)<2 for q,l in t) for t in sets[1:]) for r,j in sets[0])
at=0;parts={'road':[],'stripe':[]};gone={};kept=0
for no,(k,n,t) in enumerate(WORLD['parts']):
    a=at;at+=n
    if k not in parts or t:continue
    xz=np.asarray(src[a:at,:3:2]).reshape(-1,3,2);drop=[]
    for q,tri in enumerate(xz.tolist()):
        if any(face(own[m],tri) for m in(('road',) if k=='road' else('edge','centre'))):drop.append(q)
        else:kept+=1
    gone[no]=drop;c=xz.reshape(-1,3,2).mean(1)/1000
    parts[k].append((no,c.min(0),c.max(0),n//3,np.median(np.floor(c/700),axis=0)))
say('mesh faces replaced',sum(map(len,gone.values())),'kept',kept)
# The largest part of a tile takes its streets. A landmark brings a scrap of road of its own (part 2614
# with 8 triangles), and what is put into that one goes when the landmark is hidden.
tiles={k:{tuple(int(x) for x in m):no for no,_,_,_,m in sorted(rows,key=lambda r:r[3])} for k,rows in parts.items()}
def part_for(k,x,z):
    t=(math.floor(x/700),math.floor(z/700))
    if t in tiles[k]:return tiles[k][t]
    return tiles[k][min(tiles[k],key=lambda q:(q[0]-t[0])**2+(q[1]-t[1])**2)]

# ------------------------------------------------------------------ asphalt as triangles
grid=np.array(WORLD['grid'])
trunk=[r.line for r in roads if r.m18 and not r.bridge]
cover=asphalt.difference(sh.union_all([l.buffer(3.9,cap_style='flat',join_style='mitre') for l in trunk]))
touch=np.unique(houses.query(cover,predicate='intersects'))
cover=cover.difference(sh.union_all([walls[j].buffer(.04,join_style='mitre') for j in touch],grid_size=.001))
cover=sh.set_precision(cover.simplify(.01),.01)
bank=sh.union_all([l.buffer(27,quad_segs=2) for l in trunk]);sh.prepare(bank)
points=[];pid={};faces=defaultdict(list)
def pt(q):
    k=(round(q[0]*100),round(q[1]*100))
    if k not in pid:pid[k]=len(points);points.append(k)
    return pid[k]
marked=sh.STRtree([body[r.i] for r in roads if r.i in body and r.lined])
# The ground is bilinear in cells of 20 m, so along the lines of a grid it is straight. Cells are
# split until the triangles stay within 4.5 mm of it (every 5 m on the curved bank of the Oskova, oskova() in mobility.js), within 2 cm where there is neither a house nor a painted line.
def cell(g,x,z,s,twist,most):
    if g.is_empty:return
    small=abs(twist)*s*s/4>most and s>2.4 or s>2.6 and bank.intersects(sh.box(x,z,x+s,z+s)) or s>5.1 and x<-364 and x+s>-663 and z<-548 and z+s>-820
    if small:
        s/=2
        for a in(0,1):
            for b in(0,1):cell(g.intersection(sh.box(x+a*s,z+b*s,x+a*s+s,z+b*s+s)),x+a*s,z+b*s,s,twist,most)
        return
    for p in sh.get_parts(g):
        if p.geom_type!='Polygon' or p.area<.0004:continue
        for t in sh.get_parts(sh.constrained_delaunay_triangles(p)):
            if t.area<.0002:continue
            c=[pt(q) for q in list(t.exterior.coords)[:3]]
            if len(set(c))==3:faces[part_for('road',t.centroid.x,t.centroid.y)].append(c)
pieces=sh.get_parts(cover);tree=sh.STRtree(pieces)
x0,z0,x1,z1=cover.bounds
for i in range(math.floor(x0/20),math.floor(x1/20)+1):
    column=sh.box(i*20,z0-1,i*20+20,z1+1);hit=tree.query(column,predicate='intersects')
    if not len(hit):continue
    strip=sh.union_all([pieces[j].intersection(column) for j in hit])
    parts_=sh.get_parts(strip);sub=sh.STRtree(parts_)
    for j in range(math.floor(z0/20),math.floor(z1/20)+1):
        b=sh.box(i*20,j*20,i*20+20,j*20+20);q=sub.query(b,predicate='intersects')
        if not len(q):continue
        u,w=min(419,max(0,i+210)),min(419,max(0,j+210));tw=0
        if u<grid.shape[1]-1 and w<grid.shape[0]-1:tw=(grid[w][u]+grid[w+1][u+1]-grid[w+1][u]-grid[w][u+1])/400
        most=.0045 if len(houses.query(b.buffer(70))) or len(marked.query(b)) else .02
        for m in q:cell(parts_[m].intersection(b),i*20,j*20,20,tw,most)
total=sum(map(len,faces.values()));area=0
P=np.array(points)*.01
for rows in faces.values():
    t=P[np.array(rows)];area+=abs((t[:,1,0]-t[:,0,0])*(t[:,2,1]-t[:,0,1])-(t[:,1,1]-t[:,0,1])*(t[:,2,0]-t[:,0,0])).sum()/2
assert abs(area-cover.area)<cover.area*.0005+2,(area,cover.area)
say('asphalt',total,'triangles',len(points),'points',round(area),'m2')
# Paint keeps clear of walls through its own zones above and follows the ground every 2.4 m.
paint=defaultdict(list)
for a,b,lift in lines:
    for q in range(1,len(a)):
        m=(a[q]+b[q-1])/2;paint[part_for('stripe',*m)].append([lift]+[int(round(x*100)) for y in(a[q-1],a[q],b[q],b[q-1]) for x in y])
def runs(l):
    r=[]
    for q in l:
        if r and r[-1]+r[-2]==q:r[-1]+=1
        else:r+=[q,1]
    return r
if len(TOWN['roads'])<1000:raise SystemExit('road-town.json is not the whole town')
roads_out=dict(note='Written by road-surface.py. points: cm. parts: per part of world.json the faces of mesh.bin that go, as runs, and the new ones. paint: [lift mm, four corners cm].',
    count=len(TOWN['roads']),points=[int(x) for q in points for x in q],
    drop={str(k):runs(v) for k,v in gone.items() if v},faces={str(k):[int(x) for t in v for x in t] for k,v in faces.items()},
    paint={str(k):[x for q in v for x in q] for k,v in paint.items()},
    fills=[[round(rr,2)]+[int(round(x*100)) for q in list(g.simplify(.02).exterior.coords)[:-1] for x in q] for g,rr in [(g,rr) for g,rr,_ in fills]+[(monte[0],6.4)]],mouths=mouths,square=square,yard=[int(round(x*100)) for q in TOWN['apron'] for x in q],
    nips=[[i,sg]+[int(round(x*100)) for q in list(g.simplify(.02).exterior.coords)[:-1] for x in q] for g,i,sg in nips])
result=dict(points=np.column_stack([vert,h]).ravel().tolist(),tri=[int(x) for x in top],edge=edge,cross=[],final=True,road=roads_out)
for a in sys.argv:
    if a.startswith('--plan='):
        Path(a[7:]).write_text(json.dumps(dict(asphalt=[[list(map(list,ring.coords)) for ring in sh.get_rings(p)] for p in sh.get_parts(cover)],paths=[[list(map(list,ring.coords)) for ring in sh.get_rings(p)] for p in polys],town=[[list(map(list,ring.coords)) for ring in sh.get_rings(p)] for p in sh.get_parts(town)],paint=[[a.tolist(),b.tolist()] for a,b,_ in lines],square=square,ends=[list(map(list,e.coords)) for e in ends])))
if '--dry' not in sys.argv:
    text=json.dumps(result,separators=(',',':'));(S/'sidewalks.json').write_text(text,encoding='utf8')
    (S/'walk.json').write_text(json.dumps(plan,separators=(',',':')),encoding='utf8')
    say('written',round(len(text)/1e6,2),'MB')
