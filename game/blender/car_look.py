"""Pictures of the cooked street fleet, for judging a car without the game.

Unpacks ../Assets/Kit/car_fleet.glb the way fleet.js does and renders the
named models with materials by kind.
Usage: blender -b --factory-startup -P blender/car_look.py -- --out=folder [--level=0] [--views=front,rear,side,lamp,tail,wheel,cabin] [--file=path] model ...
"""
import bpy, json, math, os, struct, sys
import numpy as np
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
args = sys.argv[sys.argv.index('--') + 1:]
flag = lambda k, d=None: next((a.split('=', 1)[1] for a in args if a.startswith('--' + k + '=')), d)
names = [a for a in args if not a.startswith('--')]
level, out = int(flag('level', 0)), os.path.abspath(flag('out'))
views = flag('views', 'front,rear,side,lamp,tail,wheel').split(',')
path = flag('file', os.path.join(HERE, '..', '..', 'Assets', 'Kit', 'car_fleet.glb'))
os.makedirs(out, exist_ok=True)
raw = open(path, 'rb').read()
n = struct.unpack('<I', raw[12:16])[0]
G = json.loads(raw[20:20 + n])
BIN = 28 + n
KIND = {5120: 'i1', 5121: 'u1', 5122: '<i2', 5123: '<u2', 5125: '<u4', 5126: '<f4'}
WIDE = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}


def data(i):
    a = G['accessors'][i]
    v = G['bufferViews'][a['bufferView']]
    w = WIDE[a['type']]
    d = np.frombuffer(raw, KIND[a['componentType']], a['count'] * w, BIN + v['byteOffset'])
    return d.reshape(-1, w) if w > 1 else d


def material(name, rgb, rough, metal, coat=0, alpha=1, attr=False, glow=0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*rgb, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    b.inputs['Coat Weight'].default_value = coat
    b.inputs['Alpha'].default_value = alpha
    if alpha < 1:
        m.surface_render_method = 'BLENDED'
    if attr:
        c = m.node_tree.nodes.new('ShaderNodeVertexColor')
        c.layer_name = 'tone'
        m.node_tree.links.new(c.outputs[0], b.inputs['Base Color'])
    return m


bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene
# In the order of the kinds: 0 paint .. 7 plate, 8 upholstery, 12 polished plastic,
# 13 brake disc, 14 clear lens, 15 red lens.
MATS = [material('paint', (.05, .075, .12), .3, .55, 1), material('glass', (.02, .025, .03), .05, .2, 0, .5), material('trim', (.1, .1, .1), .55, 0, 0, 1, True),
        material('metal', (.6, .62, .64), .2, 1, 0, 1, True), material('head', (.75, .8, .85), .1, 1, 0, 1, True), material('tail', (.35, .005, .008), .15, .5, 0, 1, True), material('rubber', (.02, .02, .022), .8, 0),
        material('plate', (.8, .8, .75), .5, 0), material('cloth', (.05, .05, .055), .95, 0, 0, 1, True)] + [material('x%d' % i, (1, 0, 1), .5, 0) for i in (9, 10, 11)] + [
        material('gloss', (.01, .01, .012), .12, 0, 1, 1, True), material('disc', (.5, .5, .5), .3, 1), material('lens', (.9, .95, 1), .02, 0, 0, .1), material('red', (.3, .004, .006), .05, 0, 1, .5, True)]


def car(name):
    node = next(x for x in G['nodes'] if x['name'] == '%s_%d' % (name, level))
    q = G['meshes'][node['mesh']]['primitives'][0]
    A = q['attributes']
    P, C, I = data(A['_AT']), data(A['_TONE']), data(q['indices'])
    O = data(A['_OCT']).astype('f') / 32767
    xy = O.copy()
    z = 1 - np.abs(O).sum(1)
    f = z < 0
    xy[f, 0] = (1 - np.abs(O[f, 1])) * np.where(O[f, 0] < 0, -1, 1)
    xy[f, 1] = (1 - np.abs(O[f, 0])) * np.where(O[f, 1] < 0, -1, 1)
    N = np.c_[xy, z]
    N /= np.linalg.norm(N, axis=1, keepdims=True)
    V = P[:, :3] / 4096.
    turn = lambda a: np.c_[a[:, 0], -a[:, 2], a[:, 1]]
    F = I.reshape(-1, 3)
    # Corners that share a place after packing make faces without an area.
    K = P[:, :3].astype('i8') + 40000
    K = (K[:, 0] * 80000 + K[:, 1]) * 80000 + K[:, 2]
    F = F[(K[F[:, 0]] != K[F[:, 1]]) & (K[F[:, 1]] != K[F[:, 2]]) & (K[F[:, 0]] != K[F[:, 2]])]
    kind = (P[F[:, 0], 3] & 15).astype(int)
    me = bpy.data.meshes.new(name)
    me.from_pydata(turn(V).tolist(), [], F.tolist())
    o = bpy.data.objects.new(name, me)
    S.collection.objects.link(o)
    for m in MATS:
        me.materials.append(m)
    me.polygons.foreach_set('material_index', kind.astype('i'))
    me.polygons.foreach_set('use_smooth', np.ones(len(F), bool))
    a = me.color_attributes.new(name='tone', type='FLOAT_COLOR', domain='POINT')
    c = (C[:, :3] / 255.) ** 2 * (C[:, 3:4] / 255.)
    a.data.foreach_set('color', np.c_[c, np.ones(len(c))].astype('f').ravel())
    # Blender drops double faces, then no corner list is out of step.
    me.validate(clean_customdata=False)
    me.update()
    me.normals_split_custom_set_from_vertices(np.nan_to_num(turn(N)).tolist())
    return o


w = bpy.data.worlds.new('w')
S.world = w
w.use_nodes = True
nt = w.node_tree
env = nt.nodes.new('ShaderNodeTexEnvironment')
env.image = bpy.data.images.load(os.path.join(HERE, '..', '..', 'Assets', 'kloofendal_1k.hdr'))
nt.links.new(env.outputs[0], nt.nodes['Background'].inputs[0])
nt.nodes['Background'].inputs[1].default_value = .8
bpy.ops.mesh.primitive_plane_add(size=80)
road = bpy.context.object
road.data.materials.append(material('road', (.12, .12, .12), .9, 0))
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
S.collection.objects.link(cam)
S.camera = cam
S.render.engine = 'BLENDER_EEVEE_NEXT'
S.eevee.taa_render_samples = 24
S.render.resolution_x, S.render.resolution_y = [int(v) for v in flag('size', '800x450').split('x')]
S.render.image_settings.file_format = 'JPEG'
S.view_settings.view_transform = 'AgX'
for name in names:
    o = car(name)
    bpy.context.view_layer.update()
    v = np.array([p.co[:] for p in o.data.vertices])
    lo, hi = v.min(0), v.max(0)
    L, W, H = hi - lo
    L, W = hi[1] - lo[1], hi[0] - lo[0]
    front, back = hi[1], lo[1]
    # y of the front axle from the tyres
    T = {'front': ((0, 0, H * .42), (32, 8), L * 1.32, 45), 'rear': ((0, 0, H * .42), (212, 9), L * 1.32, 45), 'side': ((0, 0, H * .45), (90, 1.5), L * 1.35, 42),
         'lamp': ((W * .33, front - .12, .66), (24, 10), 1.55, 50), 'tail': ((W * .33, back + .12, .82), (156, 10), 1.55, 50),
         'wheel': ((W * .47, front - L * .19, .33), (68, 6), 1.5, 50), 'cabin': ((0, .1, H * .62), (62, 24), 2.3, 40), 'under': ((0, back, .3), (180, 2), 2.4, 50),
         'open': ((0, .1, H * .55), (58, 34), 2.6, 42), 'belly': ((0, 0, .3), (200, -28), L * 1.1, 45),
         'seat': ((-.1, .5, H * .5), (90, 0), .1, 18), 'dash': ((-.05, 1.2, H * .5), (180, 0), .1, 22)}
    for k in views:
        at, (az, el), d, lens = T[k]
        a, e = math.radians(az), math.radians(el)
        c = Vector(at)
        if k == 'seat':
            p = Vector((-.36, -.22, H * .76))
            c = Vector((-.2, 1.2, H * .62))
        elif k == 'dash':
            p = Vector((.1, -.55, H * .8))
            c = Vector((-.12, .6, H * .55))
        else:
            p = c + Vector((math.cos(e) * math.sin(a), math.cos(e) * math.cos(a), math.sin(e))) * d
        # Without the panes and the road for a look inside and from below.
        MATS[1].node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value = 0 if k in ('open', 'seat', 'dash') else .5
        road.hide_render = k == 'belly'
        cam.data.lens = lens
        cam.data.clip_start = .02
        cam.location = p
        cam.rotation_euler = (c - p).to_track_quat('-Z', 'Y').to_euler()
        S.render.filepath = os.path.join(out, '%s-%s.jpg' % (name, k))
        bpy.ops.render.render(write_still=True)
    bpy.data.objects.remove(o)
print('LOOK done')
