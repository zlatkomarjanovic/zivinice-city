"""Surface Gaussian proxy for close vehicle LODs. Local Blender coordinates, metres.
A deterministic mesh sampling pass, not a camera-trained 3DGS reconstruction.
Bake short-range splat visibility into GLB COLOR_0 for moving vehicles.
"""
from pathlib import Path
from mathutils.kdtree import KDTree
import numpy as np


def bake(body, name):
    mesh = body.data
    mesh.calc_loop_triangles()
    xyz = np.array([v.co[:] for v in mesh.vertices])
    tris = mesh.loop_triangles
    idx = np.array([t.vertices[:] for t in tris])
    areas = np.array([t.area for t in tris])
    rng = np.random.default_rng(202612)
    n = int(min(90000, areas.sum() * 1250))
    ids = rng.choice(len(tris), n, p=areas/areas.sum())
    points = (xyz[idx[ids]] * rng.dirichlet([1, 1, 1], n)[:, :, None]).sum(axis=1)
    normal = np.array([t.normal[:] for t in tris])[ids]
    palette = np.array([m.diffuse_color[:3] for m in mesh.materials])
    rgb = palette[np.array([t.material_index for t in tris])[ids]]
    # Rotate local Z to the face normal. Quaternions stored as wxyz.
    x, y, z = normal.T
    quat = np.stack([1+z, -y, x, np.zeros(n)], axis=1)
    quat[quat[:, 0] < 1e-7] = [0, 1, 0, 0]
    quat /= np.linalg.norm(quat, axis=1)[:, None]
    radius = .63 * np.sqrt(areas.sum()/n)
    data = np.column_stack([points, normal, (rgb**(1/2.2)-.5)/.28209479,
                            np.full(n, 2.), np.tile(np.log([radius,radius,.002]),(n,1)),quat])
    folder = Path(__file__).resolve().parents[2]/'Assets'/'FleetSplats'
    folder.mkdir(exist_ok=True)
    fields = 'x y z nx ny nz f_dc_0 f_dc_1 f_dc_2 opacity scale_0 scale_1 scale_2 rot_0 rot_1 rot_2 rot_3'
    with (folder/(name+'.ply')).open('wb') as f:
        f.write(('ply\nformat binary_little_endian 1.0\nelement vertex %d\n'%n +
                 ''.join('property float '+k+'\n' for k in fields.split())+'end_header\n').encode())
        data.astype('<f4').tofile(f)
    tree = KDTree(n)
    for i,p in enumerate(points):
        tree.insert(p,i)
    tree.balance()
    attr = mesh.color_attributes.new(name='occlusion',type='BYTE_COLOR',domain='POINT')
    mesh.color_attributes.active_color = attr
    for v,c in zip(mesh.vertices,attr.data):
        # Project splat coverage onto the outward hemisphere.
        total = 0.
        for p,i,d in tree.find_range(v.co,.085):
            h = (p-v.co).dot(v.normal)
            if h > .004:
                total += (h-.004)*radius**2/(d*d+radius**2)**1.5*(1-d/.085)
        a = .64+.36*np.exp(-total)
        c.color = (a,a,a,1)
