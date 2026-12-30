"""Build the editable Blender scene from node export-church.mjs."""
from pathlib import Path
import bpy
from mathutils import Vector

project = Path(__file__).resolve().parents[1]
target = project / "Assets" / "Church"
target.mkdir(exist_ok=True, parents=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(project / "Deliverables" / "Sv-Ivan.glb"),
                          merge_vertices=False, import_pack_images=True)
bpy.ops.import_scene.gltf(filepath=str(project / "Deliverables" / "Sv-Ivan-Vrt.glb"),
                          merge_vertices=False, import_pack_images=True)
scene = bpy.context.scene
scene.unit_settings.system = "METRIC"
scene.render.engine = "CYCLES"
scene.cycles.samples = 48
scene.cycles.use_denoising = True
scene.render.resolution_x = 1600
scene.render.resolution_y = 1200
scene.render.resolution_percentage = 100
scene.world = bpy.data.worlds.new("Dan")
scene.world.use_nodes = True
bg = scene.world.node_tree.nodes.get("Background")
bg.inputs[0].default_value = (.58, .72, .96, 1)
bg.inputs[1].default_value = .63
# Keep the main assembly, doors and seasonal layers independently editable.
for obj in list(scene.objects):
    if obj.type != 'EMPTY' or obj.parent is None:
        continue
    group = bpy.data.collections.new(obj.name)
    parent = bpy.data.collections.get(obj.parent.name)
    (parent or scene.collection).children.link(group)
    for child in [obj] + [c for c in obj.children_recursive if c.type == 'MESH' and c.parent == obj]:
        for old in list(child.users_collection):
            old.objects.unlink(child)
        group.objects.link(child)
rig = bpy.data.collections.new("Studio")
scene.collection.children.link(rig)
def orient(name, data, position, aim):
    obj = bpy.data.objects.new(name, data)
    rig.objects.link(obj)
    obj.location = position
    obj.rotation_euler = (Vector(aim) - Vector(position)).to_track_quat('-Z', 'Y').to_euler()
    return obj

sun = bpy.data.lights.new("Sunce", 'SUN')
sun.energy = 3.3
sun.angle = .16
sun.color = (1, .89, .72)
orient("Sunce", sun, (-25, -36, 44), (0, 0, 0))
scene.camera = orient("Pročelje", bpy.data.cameras.new("Pročelje"), (-26, -61, 9), (-1, 0, 14.9))
scene.camera.data.lens = 36
def camera(name, p, aim, lens):
    view = orient(name, bpy.data.cameras.new(name), p, aim)
    view.data.lens = lens
    return view

camera("Vrt", (-2.95, -28.62, 1.87), (-6.3, -12, 3.78), 23)
camera("Iza crkve", (-14.48, 17.66, 1.72), (0, 9, 3.54), 21)

def softbox(name, xyz, target, watts, width, height, tint):
    light = bpy.data.lights.new(name, 'AREA')
    light.shape = 'RECTANGLE'
    light.energy = watts
    light.size = width
    light.size_y = height
    light.color = tint
    orient(name, light, xyz, target).visible_glossy = False

camera("Lađa", (0, -6.56, 3.34), (0, 7, 3.89), 25)
camera("Klupe", (.41, 3.415, 3.025), (2.78, .48, 2.61), 39)
camera("Detalj", (-.63, 3.31, 3.09), (-2.11, 2.28, 2.684), 54)
softbox("Kor", (0, -8.29, 6), (0, 1, 1.6), 184, 6, 3.5, (1, .94, .85))
softbox("Nad oltarom", (0, 4.21, 7.61), (0, 6, 1.93), 174, 4, 3, (1, .875, .72))
softbox("Odsjaj", (0, 8.53, 5.9), (0, 2, 1.91), 125, 3, 3, (.75, .86, 1))
for side in [-1, 1]:
    softbox("Bočni prozor", (side * 8.32, 0, 5.64), (0, 0, 1.86),
            610 if side == 1 else 240, 5.4, 3, (.93, .955, 1))
scene.view_settings.look = 'AgX - Medium High Contrast'
scene.view_settings.exposure = -.38

def woodgrain(mat, bsdf):
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    base = bsdf.inputs['Base Color']
    if not base.is_linked:
        return
    col = base.links[0].from_socket
    coords = nodes.new('ShaderNodeTexCoord')
    coords.location = (-1100, -350)
    stretch = nodes.new('ShaderNodeVectorMath')
    stretch.operation = 'MULTIPLY'
    stretch.inputs[1].default_value = (.65, 9, 17)
    stretch.location = (-890, -350)
    links.new(coords.outputs['Object'], stretch.inputs[0])
    grain = nodes.new('ShaderNodeTexNoise')
    grain.location = (-700, -350)
    grain.inputs['Scale'].default_value = 6.3
    grain.inputs['Detail'].default_value = 3.5
    grain.inputs['Distortion'].default_value = .24
    links.new(stretch.outputs[0], grain.inputs[0])
    tint = nodes.new('ShaderNodeValToRGB')
    tint.location = (-480, -350)
    low, high = tint.color_ramp.elements
    low.position, low.color = .29, (.39, .28, .21, 1)
    high.position, high.color = .71, (1.23, 1.19, 1.12, 1)
    links.new(grain.outputs['Fac'], tint.inputs[0])
    mix = nodes.new('ShaderNodeMixRGB')
    mix.location = (-180, -350)
    mix.blend_type = 'MULTIPLY'
    mix.inputs[0].default_value = .84
    links.new(col, mix.inputs[1])
    links.new(tint.outputs['Color'], mix.inputs[2])
    links.new(mix.outputs[0], base)
    bsdf.inputs['Roughness'].default_value = .39

for obj in scene.objects:
    if obj.type != 'MESH':
        continue
    mat = obj.active_material
    if not mat or not mat.use_nodes:
        continue
    bsdf = next((n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
    if not bsdf:
        continue
    if obj.name.startswith('Travnjak'):
        bsdf.inputs['Roughness'].default_value = .94
    if 'vitraž' in obj.name.lower() or obj.name.startswith('Krštenje na'):
        if not bsdf.inputs['Emission Strength'].is_linked:
            path = mat.node_tree.nodes.new('ShaderNodeLightPath')
            path.location = (-970, -580)
            radiance = mat.node_tree.nodes.new('ShaderNodeMath')
            radiance.location = (-700, -590)
            radiance.operation = 'MULTIPLY_ADD'
            radiance.inputs[1].default_value = 2.2
            radiance.inputs[2].default_value = 1.55
            mat.node_tree.links.new(path.outputs['Is Glossy Ray'], radiance.inputs[0])
            mat.node_tree.links.new(radiance.outputs[0], bsdf.inputs['Emission Strength'])
    if obj.name.startswith('floor'):
        bsdf.inputs['Roughness'].default_value = .072
        bsdf.inputs['IOR'].default_value = 2.12
        bsdf.inputs['Coat Weight'].default_value = .5
    if obj.name.startswith('oak'):
        woodgrain(mat, bsdf)
        bevel = obj.modifiers.new('Profil', 'BEVEL')
        bevel.width, bevel.segments = .004, 2
        bevel.harden_normals = True
bpy.data.collections['Božić'].hide_render = True
bpy.data.collections['Božić'].hide_viewport = True
# Optional neutral studio floor for contact shadows, outside the export assembly.
bpy.ops.mesh.primitive_plane_add(size=1200, location=(0, 0, -.17))
plane = bpy.context.object
plane.name = 'Pod studija'
for old in list(plane.users_collection):
    old.objects.unlink(plane)
rig.objects.link(plane)
surface = bpy.data.materials.new('Porculan')
surface.diffuse_color = (.56, .59, .61, 1)
plane.data.materials.append(surface)
bpy.context.preferences.filepaths.save_version = 0
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type == 'VIEW_3D':
            view = area.spaces.active
            view.region_3d.view_distance = 47
            view.region_3d.view_location = (0, 0, 11)
            view.region_3d.view_perspective = 'CAMERA'
            view.shading.color_type = 'VERTEX'
            view.overlay.show_overlays = False
bpy.ops.object.select_all(action='DESELECT')
bpy.ops.file.pack_all()
assert bpy.data.collections.get('Župno dvorište') and bpy.data.objects.get('Travnjak')
assert len(bpy.data.meshes) > 20 and bpy.data.collections.get("Zvonik")
assert sum(bool(i.packed_file) for i in bpy.data.images) >= 12
bpy.ops.wm.save_as_mainfile(filepath=str(target / "Sv-Ivan.blend"), compress=True)
