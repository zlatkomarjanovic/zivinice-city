"""Build a browser road overlay for all rendered streets and paths. Preserve the surveyed
footprints, align asphalt edges and interpolate grade and UV in each face.
Run after industrial.py from Source. Never modify the original Blender mesh.
"""
import json
from pathlib import Path
import numpy as np
import shapely as sh
from clearance import read_json, solids

A=Path('../Assets/Street')
D=read_json(A/'world.json')
M=np.memmap(A/'mesh.bin',dtype='<i4',mode='r').reshape(-1,4)
region=sh.box(-4000,-3000,4000,3000)
polys=[]
for i,oid,g in solids(D):
    if not isinstance(i,int) or not region.intersects(g) or g.is_empty:continue
    # Retain the undercroft opening implemented in passage.js.
    if oid==238953781:
        direction=np.array([3.35,13.47])
        normal=np.array([direction[1],-direction[0]])/np.linalg.norm(direction)
        origin=np.array([114.85,-259.21])
        offset=(np.array([113.2,-258.62])-origin)@normal+1.8
        first=origin+normal*offset
        alley=sh.LineString([first-direction,first+direction*2]).buffer(1.8)
        g=g.difference(alley)
    polys.append(g.buffer(.055,quad_segs=1))
tree=sh.STRtree(polys)
# Limit extra vertices to the flanks of the highway. A long, flat
# triangle across a convex slope previously put the verge above the road.
trunk=[0,320,67,66,65,64,229,230]
p0=[q for j,i in enumerate(trunk) for q in D['roads'][i][2][int(j>0):]]
highway=sh.LineString(p0)
outer=highway.buffer(27,quad_segs=2).difference(highway.buffer(4.2,quad_segs=2))
sh.prepare(outer)
axes=[];directions=[]
for a,b in zip(p0,p0[1:]):
    d=np.subtract(b,a)
    if np.linalg.norm(d)<.5:continue
    directions.append(d/np.linalg.norm(d))
    axes.append(sh.LineString([a,b]).buffer(3.96,quad_segs=2))
axis=sh.STRtree(axes)
def refine(rows,xy):
    out=[]
    stack=list(rows)
    while stack:
        r=stack.pop()
        p=r@xy
        length=((p-np.roll(p,-1,axis=0))**2).sum(1)
        i=length.argmax()
        if length[i]<2.25**2:
            out.append(r)
            continue
        a,b,c=r[i],r[(i+1)%3],r[(i+2)%3]
        m=(a+b)*.5
        stack.extend([np.array([a,m,c]),np.array([m,b,c])])
    return np.asarray(out).reshape(-1,3,3)
refined=0
paintCuts=0
footprintCuts=0
start=0
changes={}
removed=0
after=0
for k,n,t in D['parts']:
    offset=start
    start+=n
    if k not in ('road','stripe','path') or t:continue
    src=M[offset:start,:3:2].reshape(-1,3,2)/1000
    patches=[]
    shapes=sh.polygons(src)
    slopes=sh.intersects(outer,shapes)
    for j,poly in enumerate(shapes):
        if poly.area<1e-7:continue
        matches=tree.query(poly,predicate='intersects')
        masks=list(tree.geometries[matches])
        if masks and sh.union_all(masks).intersection(poly).area>.00001:footprintCuts+=1
        if k=='stripe':
            # Keep longitudinal M-18 markings. Trim painted side-road
            # edges that otherwise protrude across the through lanes.
            touching=axis.query(poly,predicate='intersects')
            if len(touching):
                sides=src[j]-np.roll(src[j],-1,axis=0)
                vectors=np.linalg.norm(sides,axis=1)
                direction=sides[vectors.argmax()]/max(vectors.max(),.001)
                crossed=[axes[q] for q in touching if abs(direction@directions[q])<.71]
                if crossed:
                    masks.extend(crossed)
                    paintCuts+=1
        if not masks and not slopes[j]:continue
        mask=sh.union_all(masks)
        area=poly.intersection(mask).area
        if area<.00001:
            if slopes[j]:
                grid=refine([np.eye(3)],src[j])
                if len(grid)>1:
                    refined+=1
                    patches.append([3*j,grid.reshape(-1,3)[:,:2].tolist()])
            continue
        removed+=area
        clipped=poly.difference(mask)
        pieces=sh.get_parts(sh.constrained_delaunay_triangles(clipped))
        pieces=pieces[sh.area(pieces)>1e-7]
        xy=src[j]
        tri=sh.get_coordinates(pieces).reshape(-1,4,2)[:,:3]
        base=np.column_stack((xy,np.ones(3)))
        values=np.column_stack((tri.reshape(-1,2),np.ones(len(tri)*3)))
        bary=(values@np.linalg.inv(base)).reshape(-1,3,3)
        flip=np.linalg.det(bary)<0
        bary[flip]=bary[flip][:,[0,2,1]]
        if slopes[j]:
            bary=refine(bary,xy)
            refined+=1
        bary=bary.round(8)
        if len(bary):
            actual=sh.polygons(bary@xy)
            assert abs(sh.area(actual).sum()-clipped.area)<.002
            after+=sh.area(sh.intersection(actual,mask)).sum()
        patches.append([3*j,bary.reshape(-1,3)[:,:2].tolist()])
    if patches:changes[offset]=patches
assert start==len(M) and changes and after<.005
print(footprintCuts,'footprint cuts,',refined,'graded faces,',paintCuts,'side stripes')
print(len(changes),'chunks,',sum(map(len,changes.values())),'road faces reshaped')
print('Trimmed triangular area incl. junction layers',round(removed,3),'m2, residual',round(after,6))
(A/'roadedges.json').write_text(json.dumps(changes,separators=(',',':')),'utf8')
