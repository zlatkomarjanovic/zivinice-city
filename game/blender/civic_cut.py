"""Build a silent, editable review of the reconstructed camera paths."""
from pathlib import Path
import bpy
root=Path(__file__).resolve().parents[2]/'Assets/Civic/Splat01'
bpy.ops.wm.read_factory_settings(use_empty=True)
s=bpy.context.scene
s.name='BKC | 3DGS'
r=s.render
r.resolution_x=1280
r.resolution_y=720
r.resolution_percentage=100
r.fps=30
r.use_sequencer=True
r.image_settings.file_format='FFMPEG'
r.ffmpeg.format='MPEG4'
r.ffmpeg.codec='H264'
r.ffmpeg.constant_rate_factor='HIGH'
r.ffmpeg.audio_codec='NONE'
r.filepath=str(root/'BKC-3DGS.mp4')
s.view_settings.view_transform='Standard'
ed=s.sequence_editor_create()
t=1
for key,title,n in [('drone','BKC i Ljetna scena',240),('walk','II ulica',240),('flats','Stambeni blok',120)]:
    frames=sorted((root/'result'/key/'render').glob('*.jpg'))
    assert len(frames)==240
    if n<240:frames=frames[::2]
    s.timeline_markers.new(title,frame=t)
    strip=ed.strips.new_image(title,str(frames[0]),1,t)
    for f in frames[1:]:strip.elements.append(f.name)
    strip.frame_final_duration=n
    t+=n
s.frame_start=1
s.frame_end=t-1
s.frame_set(1)
for screen in bpy.data.screens:
    if screen.name=='Layout':
        for a in screen.areas:
            if a.type=='VIEW_3D':
                a.type='SEQUENCE_EDITOR'
                a.spaces.active.view_type='SEQUENCER_PREVIEW'
bpy.ops.wm.save_as_mainfile(filepath=str(root/'BKC-Edit.blend'))
bpy.ops.render.render(animation=True)
