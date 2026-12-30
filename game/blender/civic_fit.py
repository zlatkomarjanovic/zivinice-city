"""Blender 4.5 background. Fit drone Gaussians onto the collision-aligned district.
Do not place separate COLMAP coordinate systems at the same origin.
"""
from pathlib import Path
import bpy, json, math, struct
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

src=Path(__file__).resolve().parents[1]
root=src.parent/'Assets/Civic/Splat01'
bpy.ops.wm.open_mainfile(filepath=str(root/'BKC-Survey.blend'))
scene=bpy.context.scene
cloud=bpy.data.collections['Drone | 3DGS'].objects[0]
M=np.array(cloud.matrix_world)
records=np.fromfile(root/'result/drone/scene.splat',dtype=[('xyz','<f4',3),('scale','<f4',3),('rgba','u1',4),('rot','u1',4)])
assert len(records)==len(cloud.data.vertices)
xyz=records['xyz']@M[:3,:3].T+M[:3,3]
scale=np.linalg.norm(M[:3,0])
sizes=records['scale']*scale
good=np.isfinite(xyz).all(1)&(records['rgba'][:,3]>=75)&(sizes.max(1)<.82)&(sizes.max(1)>.024)
# Only opaque structural faces can receive splats. No transient vehicles,
# ground, glass, signage, rails, thin fascia edges or lower pedestrian space.
verts=[];faces=[];tints=[]
for ob in scene.objects:
    if ob.type!='MESH' or ob.hide_render or ob.name.startswith('Built details'):continue
    m=ob.data
    if not m.materials or m.materials[0].name not in ('Mineral render','Mineral wall','Enamel panel','Precast','Metal','Folded zinc','Clay pantiles'):continue
    if 'Pigment' not in m.color_attributes:continue
    cols=m.color_attributes['Pigment'].data
    start=len(verts)
    verts.extend([tuple(ob.matrix_world@v.co) for v in m.vertices])
    for poly in m.polygons:
        if poly.area<.08 or poly.center.z<.15:continue
        faces.append([i+start for i in poly.vertices])
        tints.append(cols[poly.vertices[0]].color[:3])
tree=BVHTree.FromPolygons(verts,faces)
# Each island uses independent local ties read from the drone orthographic
# point survey. These are estimates in metres. The game footprint stays fixed.
X,Y,H=xyz.T
def rect(x0,x1,y0,y1):return good&(X>x0)&(X<x1)&(Y>y0)&(Y<y1)
hu=23.55*math.cos(.585)-71.51*math.sin(.585)
hy=23.55*math.sin(.585)+71.51*math.cos(.585)
def hall(x,y):
    return hu+x*math.cos(.042)-y*math.sin(.042),hy+x*math.sin(.042)+y*math.cos(.042)
patches=[]
def patch(name,mask,x,y,z,radius):
    ids=np.flatnonzero(mask)
    patches.append((name,ids,np.stack((x[ids],y[ids],z[ids]),1),radius))
# The visible ridge and two eaves terminate at the same front gable.
hx,hy1=hall(25.5+(X-10.25)*1.05,2.21+(Y-75.0)*1.065)
patch('Hall',rect(-39,11.5,60.2,90.5)&(H>4.8),hx,hy1,H+2.70-.034*X,1.05)
patch('BKC',rect(-46,7,6,52)&(H>2.7),X+.38,Y-2.8,H+.15-.033*X,.81)
patch('Stage',rect(26,50,43,71)&(H>1.6),31.13+(X-27.6)*1.22,55.5+(Y-57.5)*1.18,H-.043*X+.03,.65)
patch('Flats',rect(24,67,81,106)&(H>4.),32.5+(X-26.5)*1.02,Y-1.0-.02*X,H-.043*X+3.32,.64)
patch('Shops',rect(-12,31,-40,-20)&(H>3),X,Y,H-.03*X,.42)
R=M[:3,:3]/scale
def principal_axes(ids):
    q=(records['rot'][ids].astype(float)-128)/128
    q/=np.maximum(1.e-8,np.linalg.norm(q,axis=1)[:,None])
    w,x,y,z=q.T
    rot=np.array([[1-2*(y*y+z*z),2*(x*y-w*z),2*(x*z+w*y)],
                  [2*(x*y+w*z),1-2*(x*x+z*z),2*(y*z-w*x)],
                  [2*(x*z-w*y),2*(y*z+w*x),1-2*(x*x+y*y)]]).transpose(2,0,1)
    B=R@rot*sizes[ids,None,:]
    return B@B.transpose(0,2,1)
rng=np.random.default_rng(57)
rows=[]
stats={}
for zone,(name,ids,ps,tol) in enumerate(patches):
    kept=[];centers=[];normals=[];colors=[];errors=[]
    # Bin redundant Gaussians before ray queries. Prefer opaque observations.
    occupied=set()
    for j in np.argsort(-records['rgba'][ids,3].astype(float)):
        i=ids[j];p=ps[j]
        if p[2]<.72:continue
        cell=tuple(np.floor(p/.095))
        if cell in occupied:continue
        hit,n,f,dist=tree.find_nearest(Vector(p),tol)
        if hit is None or hit.z<.85:continue
        if abs(n.z)>.65:
            if n.z<0:n=-n
            if hit.z<2.2 and zone!=2:continue
            # Avoid adding roof samples to a side wall by mistake.
            if abs(hit.x-p[0])+abs(hit.y-p[1])>.22:continue
        else:
            if abs(hit.z-p[2])>.12:continue
            if n.dot(Vector((-62,70,46))-hit)<0:n=-n
        if zone==2 and math.hypot(hit.x-37,hit.y-55.5)>19.95 and abs(n.z)<.4:continue
        rgb=records['rgba'][i,:3]/255.
        if rgb[1]>1.12*rgb[0] and rgb[1]>1.12*rgb[2]:continue
        if min(tints[f])<.012 or max(rgb)<.1:continue
        occupied.add(cell)
        kept.append(i);centers.append(tuple(hit));normals.append(tuple(n));colors.append(tints[f]);errors.append(dist)
    print(name,len(kept))
    if not kept:continue
    ids=np.array(kept)
    n=np.array(normals);p=np.array(centers)
    u=np.cross(n,np.where(abs(n[:,2:3])>.92,[0,1,0],[0,0,1]))
    u/=np.linalg.norm(u,axis=1)[:,None]
    uv=np.stack([u,np.cross(n,u)],axis=1)
    cov=uv@principal_axes(ids)@uv.transpose(0,2,1)
    eig,direction=np.linalg.eigh(cov)
    sig=np.clip(np.sqrt(np.maximum(eig,0)),.027,.196)
    axis=(uv.transpose(0,2,1)@direction)[:,:,1]
    # Suppress baked sun/shade. Retain local pigment variations against the
    # target material. All direct sun, environment and shadowing happen live.
    base=np.array(colors)**(1/2.2)
    rgb=records['rgba'][ids,:3]/255.
    strength=np.where(abs(n[:,2:3])>.75,.87,.79)
    shade=np.clip(rgb,base*.32,base*1.55+.12)
    pigment=base+(shade-base)*strength
    alpha=records['rgba'][ids,3]/255.*np.clip(1-np.array(errors)*.51/tol,.45,1.)
    # Limit both tangent spans near corners. Reject detached fragments.
    keep=[]
    for j in range(len(ids)):
        a=Vector(axis[j]);b=Vector(n[j]).cross(a)
        for k,t in [(1,a),(0,b)]:
            radius=sig[j,k]*2.25
            for sign in [-1,1]:
                h,nn,ff,d=tree.find_nearest(Vector(p[j])+t*float(sign*radius),.037)
                if h is None or abs(nn.dot(Vector(n[j])))<.88:
                    sig[j,k]*=.47
                    break
        if sig[j].min()>.014:keep.append(j)
    # Deterministic, spatially distributed subset for the compact renderer.
    rng.shuffle(keep)
    stats[name]=dict(samples=len(keep),median_snap_m=round(float(np.median(np.array(errors)[keep])),3))
    for j in keep:rows.append((p[j],n[j],axis[j],sig[j],pigment[j],alpha[j],zone,ids[j]))
rng.shuffle(rows)
print(stats)
assert all(stats[k]['samples']>300 for k in ['BKC','Hall','Stage'])
# The PLY retains the two directional bands lost by the .splat converter.
# Match by the original float32 centres, as the converter sorts by opacity.
path=root/'result/drone/scene.ply'
with path.open('rb') as stream:
    header=stream.read(4096).split(b'end_header\n',1)
    assert len(header)==2 and header[0].count(b'property float ')==38
    offset=len(header[0])+len(b'end_header\n')
orig=np.memmap(path,dtype='<f4',offset=offset,mode='r').reshape(-1,38)
assert len(orig)==len(records)
selected=np.array([r[7] for r in rows])
def xyz_key(a):return np.ascontiguousarray(a).view('V12').ravel()
key=xyz_key(orig[:,:3])
order=np.argsort(key)
found=order[np.searchsorted(key[order],xyz_key(records['xyz'][selected]))]
assert np.array_equal(orig[found,:3],records['xyz'][selected])
coeff=orig[found,6:30]
assert np.isfinite(coeff).all() and np.any(coeff)
print('Directional SH magnitude, percentiles',np.percentile(abs(coeff),[50,90,99,99.9]))
normals=np.array([r[1] for r in rows])
dz=np.sqrt(np.maximum(0,np.einsum('bi,bij,bj->b',normals,principal_axes(selected),normals)))
dz=np.clip(np.minimum(dz,.55*np.array([r[3][0] for r in rows])),.002,.05)
directional=np.empty((len(rows),25),dtype='u1')
directional[:,0]=np.rint(dz*4000)
directional[:,1:]=np.clip(np.rint(coeff*512),-127,127).astype('i1').view('u1')
# Store only surface-attached samples, not the unbounded camera background.
def vec(v,factor):return np.rint(v*factor).astype(int).tolist()
def web(v):return np.array([v[0],v[2],-v[1]])
with open(src/'civic-surface.dat','wb') as out:
    out.write(struct.pack('<4sI',b'ZGS2',len(rows)))
    for p,n,axis,sig,pigment,alpha,zone,source in rows:
        out.write(struct.pack('<3h6b7B',*vec(web(p),250),*vec(web(n),127),*vec(web(axis),127),
                  *vec(sig,1000),*vec(np.clip(pigment,0,1),255),round(255*alpha),zone))
mesh=bpy.data.meshes.new('Registered surface centres')
mesh.from_pydata([p.tolist() for p,*_ in rows],[],[])
mesh.color_attributes.new(name='Pigment',type='FLOAT_COLOR',domain='POINT').data.foreach_set('color',np.array([[*(c**2.2),opacity] for p,n,a,s,c,opacity,z,source in rows],dtype='f').ravel())
for field,index in [('Surface normal',1),('Long axis',2)]:
    mesh.attributes.new(field,'FLOAT_VECTOR','POINT').data.foreach_set('vector',np.array([row[index] for row in rows],dtype='f').ravel())
for field,index in [('Radius U',1),('Radius V',0)]:
    mesh.attributes.new(field,'FLOAT','POINT').data.foreach_set('value',np.array([row[3][index] for row in rows],dtype='f'))
mesh.attributes.new('Depth sigma','FLOAT','POINT').data.foreach_set('value',dz.astype('f'))
obj=bpy.data.objects.new('Civic | clipped splats',mesh)
scene.collection.objects.link(obj)
obj.hide_render=True
obj.hide_set(True)
(root/'registration.json').write_text(json.dumps(stats,indent=2))

# Form folded metal caps and drip rails as swept profiles in the edit scene.
# Keep the same triangles in WebGL, including the narrow chamfers.
geometry=[];polys=[];metal=[]
def rail(start,end,width,height,tint,up=(0,0,1)):
    a,b=Vector(start),Vector(end)
    axis=(b-a).normalized()
    across=axis.cross(Vector(up)).normalized()
    rise=across.cross(axis)
    u,v=width/2,height/2
    r=min(.005,u*.44,v*.44)
    shape=[(-u,-v),(u,-v),(u,v-r),(u-r,v),(-u+r,v),(-u,v-r)]
    off=len(geometry)
    for point in (a,b):
        for x,z in shape:
            geometry.append(point+across*x+rise*z)
            metal.append(bytes.fromhex(tint))
    for i in range(6):
        j=(i+1)%6
        polys.append([off+i,off+i+6,off+j+6,off+j])
    polys.extend([[off+i for i in range(6)],[off+11-i for i in range(6)]])
# BKC, clipped to each side of the two hips. Both eaves have a hem,
# and each channel ends short of the ridge cap.
for y0 in (14.104,43.628):
    for i in range(48):
        x=-32.25+i*.566
        f=min(1,(x+32.506)/4.583,(-5.391-x)/5.028)
        if f<.032:continue
        rail((x,y0+(29.122-y0)*.012,13.584),(x,y0+(29.122-y0)*(f-.008),13.574+.877*(f-.008)),.035,.043,'777471')
    rail((-32.57,y0,13.708),(-5.32,y0,13.708),.365,.046,'8c8580')
# Hall crest and folded metal under the two eaves.
def hp(x,y,z):return (*hall(x,y),z-.4632862125)
for side in (-1,1):
    y=2.21+side*14.64
    rail(hp(-28.05,y,11.36),hp(25.56,y,11.36),.22,.11,'584c48')
    for i in range(22):
        x=-27.79+2.45*i
        rail(hp(x,y-.14,11.425),hp(x,y+.14,11.425),.061,.038,'8e8580')
# Door soffit, red return caps and a double weather seal at the canopy.
# Derive its axes from the actual exported portal to avoid a second yaw.
portal=json.loads((root.parent/'layout.json').read_text())['portals'][2]
o,q,width=portal
def gate(x,y,z):
    c=q[0]-o[0];s=q[2]-o[2]
    return (o[0]+x*c-y*s,-o[2]-x*s-y*c,o[1]+z)
for y,h,d in [(2.32,3.22,.076),(2.56,3.235,.035),(2.586,4.519,.04)]:
    rail(gate(-6.21,y,h),gate(6.21,y,h),d,.037,'663932' if h<4 else 'a39c91')
for side in [-1,1]:
    for dx in (.225,.284):
        x=side*4.837+dx*side
        rail(gate(x,2.126,.526),gate(x,2.126,3.12),.042,.055,'863e36',(0,1,0))
    rail(gate(side*6.182,.18,4.56),gate(side*6.182,2.53,4.56),.104,.051,'827c73')
for i in range(17):
    x=(i-8)*.737
    rail(gate(x,.59,3.124),gate(x,2.205,3.124),.031,.037,'60514b')
# Stage perimeter follows the curved steel fascia. Cap the return over the door.
for i in range(32):
    def front(j):
        d=j/16.-1.
        z=3.106-1.062*d*d
        return (37+z+.018,55.5-5.024*d,4.847-.245*d*d+.007*z-.421401-.151)
    rail(front(i),front(i+1),.076,.048,'55616c')
rail((31.034,53.57,4.154),(31.034,57.43,4.154),.106,.125,'49565e')
trim=bpy.data.meshes.new('Measured metalwork')
trim.from_pydata(geometry,[],polys)
trim.update()
trim.calc_loop_triangles()
attr=trim.color_attributes.new(name='Pigment',type='FLOAT_COLOR',domain='POINT')
attr.data.foreach_set('color',np.array([[*((np.array(list(t))/255.)**2.2),1] for t in metal],dtype='f').ravel())
trim.materials.append(bpy.data.materials['Metal'])
scene.collection.objects.link(bpy.data.objects.new('BKC | folded metalwork',trim))
with open(src/'civic-surface.dat','ab') as out:
    out.write(struct.pack('<II',len(geometry),len(trim.loop_triangles)))
    for v,t in zip(geometry,metal):out.write(struct.pack('<3i3s',*vec(web(v),10000),t))
    for tri in trim.loop_triangles:out.write(struct.pack('<3H',*tri.vertices))
    out.write(np.asarray(R.T@[[1,0,0],[0,0,-1],[0,1,0]],dtype='<f4').tobytes())
    out.write(directional.tobytes())
print('Trim vertices, triangles',len(geometry),len(trim.loop_triangles))
scene['Registration']='BKC local metric frame. See registration.json for residuals to supporting faces.'
bpy.ops.wm.save_as_mainfile(filepath=str(root/'BKC-World.blend'),compress=True)
