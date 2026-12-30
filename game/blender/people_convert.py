# Reads the skinned people and the recorded motions (FBX) for prepare-people.py.
#   blender -b --factory-startup -P blender/people_convert.py -- people <folder> <out> [name ...]
#   blender -b --factory-startup -P blender/people_convert.py -- motion <folder> <out>
# people: one .npz per person: bind matrices of the shared joints and three
#   meshes (as modelled, about 2500 and about 700 triangles) with corners split by
#   texture seam, material per triangle and four weights per corner.
# motion: one .npz per recording: world rotation of every shared joint and the
#   place of the pelvis, 30 pictures a second.
# Game axes everywhere: x right, y up, z towards the viewer the person looks at.
import bpy, sys, os, glob, re
import numpy as np
from mathutils import Matrix

SIDE = ['Clavicle', 'UpperArm', 'Forearm', 'Hand', 'Finger0', 'Finger01', 'Finger1', 'Finger11', 'Finger2', 'Finger21']
LEG = ['Thigh', 'Calf', 'Foot', 'Toe0']
JOINTS = ['Pelvis', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head'] + ['L ' + s for s in SIDE] + ['R ' + s for s in SIDE] + \
    ['L ' + s for s in LEG] + ['R ' + s for s in LEG] + ['MJaw', 'LEyeBlinkTop', 'REyeBlinkTop']
INDEX = {n: i for i, n in enumerate(JOINTS)}
FACE = {'MBottomLip': 'MJaw', 'MTongue': 'MJaw', 'LMouthBottom': 'MJaw', 'RMouthBottom': 'MJaw'}
for s in 'LR':
    for a, b in (('Finger02', 'Finger01'), ('Finger12', 'Finger11'), ('Finger22', 'Finger21'), ('Finger3', 'Finger2'), ('Finger31', 'Finger21'),
                 ('Finger32', 'Finger21'), ('Finger4', 'Finger2'), ('Finger41', 'Finger21'), ('Finger42', 'Finger21')):
        FACE[s + ' ' + a] = s + ' ' + b
AXES = Matrix(((1, 0, 0, 0), (0, 0, 1, 0), (0, -1, 0, 0), (0, 0, 0, 1)))


def plain(name):
    return re.sub(r'^Bip\d+ ', '', name)


def joint_of(bone):
    while bone:
        n = plain(bone.name)
        n = FACE.get(n, n)
        if n in INDEX:
            return INDEX[n]
        bone = bone.parent
    return 0


def rigid(m):
    q = np.array(AXES @ m)
    r = q[:3, :3] / np.linalg.norm(q[:3, :3], axis=0)
    q[:3, :3] = r
    return q


def load(path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.fbx(filepath=path, use_anim=True, automatic_bone_orientation=False)
    return next(o for o in bpy.data.objects if o.type == 'ARMATURE')


def corners(me, M, table):
    me.calc_loop_triangles()
    uv = me.uv_layers.active.data
    N3 = np.linalg.inv(M[:3, :3]).T
    cache, P, N, UV, J, W, I, mat = {}, [], [], [], [], [], [], []
    normals = me.corner_normals
    for t in me.loop_triangles:
        for li, vi in zip(t.loops, t.vertices):
            u, n = uv[li].uv, normals[li].vector
            key = (vi, round(u[0], 5), round(u[1], 5), t.material_index, round(n[0], 1), round(n[1], 1), round(n[2], 1))
            if key not in cache:
                v = me.vertices[vi]
                share = {}
                for g in v.groups:
                    j = table.get(g.group)
                    if j is not None and g.weight > 0:
                        share[j] = share.get(j, 0) + g.weight
                top = sorted(share.items(), key=lambda q: -q[1])[:4] or [(0, 1)]
                s = sum(w for _, w in top)
                top += [(0, 0)] * (4 - len(top))
                cache[key] = len(P)
                P.append(M[:3, :3] @ np.array(v.co) + M[:3, 3])
                d = N3 @ np.array(n)
                N.append(d / (np.linalg.norm(d) or 1))
                UV.append((u[0], 1 - u[1]))
                J.append([j for j, _ in top])
                W.append([w / s for _, w in top])
            I.append(cache[key])
        mat.append(t.material_index)
    return dict(p=np.array(P, 'f4'), n=np.array(N, 'f4'), uv=np.array(UV, 'f4'), j=np.array(J, 'u1'), w=np.array(W, 'f4'), i=np.array(I, 'u4'), m=np.array(mat, 'u1'))


def person(path, out):
    arm = load(path)
    arm.data.pose_position = 'REST'
    if arm.animation_data:
        arm.animation_data_clear()
    bpy.context.view_layer.update()
    meshes = [o for o in bpy.data.objects if o.type == 'MESH']
    print('PERSON', os.path.basename(path), [(o.name, len(o.data.vertices)) for o in meshes], flush=True)
    bones = {plain(b.name): b for b in arm.data.bones}
    bind = np.array([rigid(arm.matrix_world @ bones[n].matrix_local) for n in JOINTS], 'f4')
    ob = max(meshes, key=lambda o: len(o.data.vertices))
    table = {g.index: joint_of(arm.data.bones.get(g.name)) for g in ob.vertex_groups}
    for m in list(ob.modifiers):
        ob.modifiers.remove(m)
    M = np.array(AXES @ ob.matrix_world)
    result = {'bind': bind, 'materials': np.array([s.material.name if s.material else '' for s in ob.material_slots])}
    tris = sum(len(p.vertices) - 2 for p in ob.data.polygons)
    for k, target in enumerate((tris, 2500, 700)):
        if k:
            # The face keeps more of its shape than the clothes.
            mod = ob.modifiers.new('d', 'DECIMATE')
            mod.ratio = min(1, target / tris)
            mod.use_collapse_triangulate = True
            ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get())
            me = ev.to_mesh(preserve_all_data_layers=True, depsgraph=bpy.context.evaluated_depsgraph_get())
        else:
            me = ob.data
        for a, v in corners(me, M, table).items():
            result[a + str(k)] = v
        if k:
            ev.to_mesh_clear()
            ob.modifiers.remove(mod)
    np.savez_compressed(out, **result)
    print('  ', [len(result['i%d' % k]) // 3 for k in range(3)], result['materials'], flush=True)


def motion(path, out):
    arm = load(path)
    act = arm.animation_data and arm.animation_data.action or bpy.data.actions[0]
    a, b = (int(round(v)) for v in act.frame_range)
    bones = {plain(b_.name): b_ for b_ in arm.pose.bones}
    names = [n if n in bones else None for n in JOINTS]
    rot, at = [], []
    for f in range(a, b + 1):
        bpy.context.scene.frame_set(f)
        W = arm.matrix_world
        rot.append([rigid(W @ bones[n].matrix)[:3, :3] if n else np.eye(3) for n in names])
        at.append([rigid(W @ bones[n].matrix)[:3, 3] if n else np.zeros(3) for n in names])
    np.savez_compressed(out, rot=np.array(rot, 'f4'), at=np.array(at, 'f4'), has=np.array([bool(n) for n in names]))
    print('MOTION', os.path.basename(path), b - a + 1, [n for n in JOINTS if n not in bones], flush=True)


args = sys.argv[sys.argv.index('--') + 1:]
kind, folder, out, only = args[0], args[1], args[2], args[3:]
os.makedirs(out, exist_ok=True)
if kind == 'people':
    for d in sorted(os.listdir(folder)):
        f, q = os.path.join(folder, d, d + '.fbx'), os.path.join(out, d + '.npz')
        if os.path.exists(f) and (d in only if only else not os.path.exists(q)):
            person(f, q)
else:
    for f in sorted(glob.glob(os.path.join(folder, '*.fbx'))):
        n = os.path.basename(f)[:-4]
        q = os.path.join(out, n + '.npz')
        if n in only if only else not os.path.exists(q):
            motion(f, q)
