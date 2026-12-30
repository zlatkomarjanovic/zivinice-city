"""Render the actual textured glTF with Cycles on a neutral floor."""
import bpy, math, sys
from pathlib import Path
from mathutils import Vector
root = Path(__file__).resolve().parent.parent / 'Deliverables' / 'Sculta 100'
number = int(sys.argv[-1])
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(root / f'kuca-{number:03}.glb'))
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 14
scene.cycles.max_bounces = 4
scene.cycles.use_denoising = True
scene.render.resolution_x = 1320
scene.render.resolution_y = 880
scene.render.resolution_percentage = 100
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Medium High Contrast'
world = bpy.data.worlds.new("Afternoon")
scene.world = world
world.use_nodes = True
nodes=world.node_tree.nodes
sky=nodes.new('ShaderNodeTexSky')
sky.sky_type='NISHITA'
sky.sun_elevation=math.radians(28)
sky.sun_rotation=math.radians(210)
sky.sun_disc=False
nodes['Background'].inputs[1].default_value=.28
world.node_tree.links.new(sky.outputs[0],nodes['Background'].inputs[0])
bpy.ops.object.light_add(type='SUN',location=(10,-7,11))
sun=bpy.context.object
sun.data.energy=4.1
sun.data.angle=.036
sun.data.color=(1,.827,.63)
sun.rotation_euler=Vector((-.64,.57,-.68)).to_track_quat('-Z','Y').to_euler()
bpy.ops.mesh.primitive_plane_add(size=250,location=(0,0,-.005))
mat=bpy.data.materials.new('Podloga')
mat.diffuse_color=(.21,.225,.20,1)
bpy.context.object.data.materials.append(mat)
bpy.ops.object.camera_add(location=(13,-21,8.4 if number>50 else 6.9))
cam=bpy.context.object
cam.rotation_euler=(Vector((0,-.75,4.6 if number>50 else 2.9))-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.lens=37
scene.cycles.sample_clamp_indirect=2
scene.cycles.sample_clamp_direct=8
scene.camera=cam
scene.render.filepath=str(root / f'Cycles-{number:03}.png')
bpy.ops.render.render(write_still=True)
