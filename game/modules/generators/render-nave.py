"""Render the preconfigured cameras of the parish model in background mode."""
import sys
from pathlib import Path
import bpy

args = sys.argv[sys.argv.index('--')+1:]
scene = bpy.context.scene
scene.cycles.samples = int(args[0])
scene.render.resolution_percentage = int(args[1])
folder = Path(__file__).resolve().parents[1] / 'Deliverables'
for name in args[2:]:
    advent = name == 'Bozic'
    bpy.data.collections['Božić'].hide_render = not advent
    bpy.data.collections['Božić'].hide_viewport = not advent
    scene.camera = bpy.data.objects['Lađa' if advent else name]
    scene.render.filepath = str(folder / ('Sv-Ivan-' + name + '.png'))
    bpy.ops.render.render(write_still=True)
