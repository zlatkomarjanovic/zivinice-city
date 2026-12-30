"""Bake an orthographic tree for runtime instancing from Poly Haven's CC0 tree_small_02."""
from pathlib import Path
import bpy
from mathutils import Vector
A=Path(__file__).resolve().parents[1]/'Assets'
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
bpy.ops.import_scene.gltf(filepath=str(A/'oak/tree.gltf'))
tree=next(o for o in sc.objects if o.type=='MESH')
bounds=[tree.matrix_world@Vector(v) for v in tree.bound_box]
c=sum(bounds,Vector((0,0,0)))/8
print('Tree',c,tree.dimensions,flush=True)
sc.world=bpy.data.worlds.new('Sky');sc.world.use_nodes=True
sc.world.node_tree.nodes['Background'].inputs[0].default_value=(.85,.94,1,1)
sc.world.node_tree.nodes['Background'].inputs[1].default_value=1.5
bpy.ops.object.light_add(type='SUN',rotation=(.67,-.61,.05))
bpy.context.object.data.energy=3.6
bpy.ops.object.camera_add(location=(0,-25,c.z))
cam=sc.camera=bpy.context.object
cam.rotation_euler=(Vector((0,0,c.z))-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.type='ORTHO';cam.data.ortho_scale=1.02*max(tree.dimensions.x+abs(c.x)*2,tree.dimensions.z)
sc.render.engine='CYCLES';sc.cycles.samples=5;sc.cycles.max_bounces=2;sc.cycles.transparent_max_bounces=8
sc.render.film_transparent=True;sc.render.image_settings.color_mode='RGBA'
sc.render.resolution_x=sc.render.resolution_y=1024;sc.render.resolution_percentage=100
sc.render.filepath=str(A/'tree.png')
bpy.ops.render.render(write_still=True)
