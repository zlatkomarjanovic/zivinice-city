# The man the player controls: body, head and recordings with every bone of the
# library, five fingers included. The street people make do with 37 joints
# (people_convert.py), the player is looked at all day.
#   blender -b --factory-startup -P blender/player_convert.py -- body <file.fbx> <out.npz>
#   blender -b --factory-startup -P blender/player_convert.py -- motion <out folder> <file.fbx> ...
import bpy, sys, os
import numpy as np
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.argv, keep = sys.argv[:1] + ['--', 'none', '.', os.environ.get('TEMP', '.')], sys.argv
import people_convert as base
from people_convert import plain, rigid, load, AXES
args = keep[keep.index('--') + 1:]
FINGERS = ['Finger%d%s' % (f, k) for f in range(5) for k in ('', '1', '2')]
NAMES = ['Pelvis', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head', 'MJaw', 'LEye', 'REye', 'LEyeBlinkTop', 'REyeBlinkTop', 'LEyeBlinkBottom', 'REyeBlinkBottom'] + \
    [s + ' ' + n for s in 'LR' for n in ['Clavicle', 'UpperArm', 'Forearm', 'Hand'] + FINGERS + ['Thigh', 'Calf', 'Foot', 'Toe0']]


def body(path, out):
    arm = load(path)
    arm.data.pose_position = 'REST'
    bpy.context.view_layer.update()
    bones = {plain(b.name): b for b in arm.data.bones}
    names = [n for n in NAMES if n in bones]
    print('missing', [n for n in NAMES if n not in bones], 'other', [n for n in bones if n not in names])
    index = {n: i for i, n in enumerate(names)}

    def up(b):
        while b:
            if plain(b.name) in index:
                return index[plain(b.name)]
            b = b.parent
        return -1
    ob = max((o for o in bpy.data.objects if o.type == 'MESH'), key=lambda o: len(o.data.vertices))
    # Lips and tongue go with the jaw, twist helpers with their parent.
    jaw = {'MBottomLip', 'MTongue', 'LMouthBottom', 'RMouthBottom'}
    table = {g.index: index['MJaw'] if plain(g.name) in jaw else max(0, up(arm.data.bones.get(g.name))) for g in ob.vertex_groups}
    for m in list(ob.modifiers):
        ob.modifiers.remove(m)
    r = base.corners(ob.data, np.array(AXES @ ob.matrix_world), table)
    bind = np.array([rigid(arm.matrix_world @ bones[n].matrix_local) for n in names], 'f8')
    parent = [up(bones[n].parent) for n in names]
    np.savez_compressed(out, names=names, parent=parent, bind=bind, materials=np.array([s.material.name for s in ob.material_slots]), **r)
    print('BODY', len(r['i']) // 3, 'triangles', len(r['p']), 'corners', len(names), 'bones')


def motion(path, out):
    arm = load(path)
    act = arm.animation_data and arm.animation_data.action or bpy.data.actions[0]
    a, b = (int(round(v)) for v in act.frame_range)
    bones = {plain(q.name): q for q in arm.pose.bones}
    rot, at = [], []
    for f in range(a, b + 1):
        bpy.context.scene.frame_set(f)
        W = arm.matrix_world
        M = [rigid(W @ bones[n].matrix) if n in bones else np.eye(4) for n in NAMES]
        rot.append([m[:3, :3] for m in M])
        at.append([m[:3, 3] for m in M])
    np.savez_compressed(out, names=NAMES, rot=np.array(rot, 'f4'), at=np.array(at, 'f4'), has=[n in bones for n in NAMES], fps=bpy.context.scene.render.fps)
    print('MOTION', os.path.basename(path), b - a + 1, 'pictures', bpy.context.scene.render.fps, 'a second, missing', [n for n in NAMES if n not in bones], flush=True)


if args[0] == 'body':
    body(args[1], args[2])
elif args[0] == 'motion':
    os.makedirs(args[1], exist_ok=True)
    for f in args[2:]:
        motion(f, os.path.join(args[1], os.path.basename(f).replace('.max', '')[:-4] + '.npz'))
