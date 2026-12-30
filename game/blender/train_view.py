"""Eevee pictures of one kit file: blender -b -P blender/train_view.py -- name out.png x,y,z tx,ty,tz lens [lod] ..."""
import bpy, sys, os, math
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
import zvkit as K
from mathutils import Vector
a = sys.argv[sys.argv.index('--') + 1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
s = bpy.context.scene
y = 0
for n in a[0].split('+'):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(K.KIT, n + '.glb'))
    new = set(bpy.data.objects) - before
    for o in new:
        if o.parent is None:
            o.location.x -= y
        lod = int(a[1])
        q = o
        while q.parent:
            q = q.parent
        if not q.name.startswith('LOD%d' % lod):
            o.hide_render = True
    y += {'train_661': 16.255}.get(n, 14.04)
w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True
w.node_tree.nodes['Background'].inputs[0].default_value = (.55, .68, .85, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .7
sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sun.data.energy = 3.6; sun.data.angle = .02; sun.rotation_euler = (.75, .25, -.5 if len(a) < 99 else 0)
s.collection.objects.link(sun)
g = K.box('g', (120, 40, .1), (0, 0, -.25), K.mat('ground', '#b9b2a4'))
for t in (-.72, .72):
    K.box('r', (120, .07, .17), (0, t, -.085), K.mat('rail', '#6b4a38'))
s.render.engine = 'BLENDER_EEVEE_NEXT'; s.eevee.taa_render_samples = 24; s.view_settings.view_transform = 'AgX'
s.render.resolution_x, s.render.resolution_y = 1500, 850
for i in range(2, len(a), 4):
    out, p, t, l = a[i:i + 4]
    c = bpy.data.objects.new('c', bpy.data.cameras.new('c')); s.collection.objects.link(c)
    c.location = [float(q) for q in p.split(',')]
    c.rotation_euler = (Vector([float(q) for q in t.split(',')]) - c.location).to_track_quat('-Z', 'Y').to_euler()
    c.data.lens = float(l); s.camera = c; s.render.filepath = out
    bpy.ops.render.render(write_still=True)
