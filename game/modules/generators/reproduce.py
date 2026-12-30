"""Reproduce the two estimated viewpoints and centre render in Blender."""
import bpy,json,math
from mathutils import Vector
from pathlib import Path
s=bpy.context.scene
root=Path(bpy.data.filepath).parents[1]
D=json.loads((root/'Assets'/'world.json').read_text('utf8'))
s.render.resolution_x=1080;s.render.resolution_y=608;s.cycles.samples=5
for t,x,z,h,yaw,pitch,fov in D['flight']:
    cam=s.camera
    cam.location=(x,-z,D['grid'][int(z/20+210)][int(x/20+210)]+h)
    cam.rotation_euler=Vector((math.sin(yaw)*math.cos(pitch),math.cos(yaw)*math.cos(pitch),math.sin(pitch))).to_track_quat('-Z','Y').to_euler()
    cam.data.lens=36*847.85/1080
    s.render.filepath=str(root/'Deliverables'/('Fit'+str(t)+'.png'))
    bpy.ops.render.render(write_still=True)
