"""Run inside Blender after civic-blender and civic_align. Render synthetic turntables separately."""
import bpy,sys,json,math
from mathutils import Matrix,Vector
from pathlib import Path
import numpy as np
dst=Path(__file__).resolve().parents[2]/'Assets/Civic'
root=dst/'Splat01'
folder=root/'result/drone'
bpy.ops.wm.open_mainfile(filepath=str(dst/'BKC.blend'))
sc=bpy.context.scene
A=Matrix(json.loads((folder/'alignment.json').read_text())['colmap_to_blender'])
cams=json.loads((folder/'cams.json').read_text())
def add_cloud(name,xyz,rgb):
    group=bpy.data.collections.new(name)
    sc.collection.children.link(group)
    group.hide_render=True
    mesh=bpy.data.meshes.new(name)
    mesh.vertices.add(len(xyz))
    mesh.vertices.foreach_set('co',xyz.astype(np.float32).ravel())
    attr=mesh.color_attributes.new(name='Pigment',type='FLOAT_COLOR',domain='POINT')
    attr.data.foreach_set('color',np.c_[rgb**2.2,np.ones(len(rgb))].astype(np.float32).ravel())
    mesh.update()
    obj=bpy.data.objects.new(name,mesh)
    group.objects.link(obj)
    obj.matrix_world=A
    obj.hide_render=True
    obj.hide_set(True)
    return mesh
# These are editable measurements and Gaussian centres, not opaque surfaces.
cloud=np.load(folder/'cloud.npz')
add_cloud('Drone | SfM',cloud['xyz'],cloud['rgb'])
splat=folder/'scene.splat'
if splat.exists():
    records=np.fromfile(splat,dtype=[('xyz','<f4',3),('scale','<f4',3),('rgba','u1',4),('rot','u1',4)])
    mesh=add_cloud('Drone | 3DGS',records['xyz'],records['rgba'][:,:3]/255.)
    mesh.attributes.new('sigma','FLOAT_VECTOR','POINT').data.foreach_set('vector',records['scale'].copy().ravel())
    for i,n in enumerate(['qw','qx','qy','qz']):
        mesh.attributes.new(n,'FLOAT','POINT').data.foreach_set('value',((records['rot'][:,i].astype('f')-128)/128).copy())
    mesh.attributes.new('opacity','FLOAT','POINT').data.foreach_set('value',(records['rgba'][:,3]/255.).astype('f'))
bpy.ops.object.camera_add()
cam=bpy.context.object
cam.name='Calibrated drone | undistorted'
cam.data.lens=36*cams['K'][0][0]/cams['width']
cam.data.clip_end=2000
cam.rotation_mode='QUATERNION'
sc.camera=cam
prev=None
for fid,m in zip(cams['ids'],cams['world_to_camera']):
    pose=A@Matrix(m).inverted()@Matrix.Diagonal((1,-1,-1,1))
    cam.location=pose.translation
    q=pose.to_quaternion()
    if prev:q.make_compatible(prev)
    prev=q.copy()
    cam.rotation_quaternion=q
    for prop in ('location','rotation_quaternion'):
        cam.keyframe_insert(data_path=prop,frame=1+15*(fid-cams['ids'][0]))
sc.frame_end=1+15*(cams['ids'][-1]-cams['ids'][0])
sc.render.fps=30
sc.frame_set(121)
sc.render.resolution_x=1920
sc.render.resolution_y=1080
sc.render.filepath='//edit/drone-'
sc['Registration']='Approximate only. See result/drone/alignment.json. Toggle hidden survey collections to edit.'
bpy.ops.wm.save_as_mainfile(filepath=str(root/'BKC-Survey.blend'),compress=True)
if '--synthetic' not in sys.argv:sys.exit(0)
# Fixed metric geometry and intrinsics for gap inspection. No fabricated SfM observations.
bpy.ops.object.camera_add()
cam=bpy.context.object
sc.camera=cam
sc.render.resolution_x=960
sc.render.resolution_y=540
sc.cycles.samples=5
sc.cycles.use_denoising=True
sc.cycles.max_bounces=3
sc.render.use_persistent_data=True
cp=bpy.context.preferences.addons['cycles'].preferences
try:
    cp.compute_device_type='OPTIX'
    cp.get_devices()
    for dev in cp.devices:dev.use=dev.type=='OPTIX'
    if any(dev.use for dev in cp.devices):sc.cycles.device='GPU'
except TypeError:pass
sc.render.image_settings.file_format='JPEG'
sc.render.image_settings.quality=95
sc.world.use_nodes=True
sky=sc.world.node_tree.nodes['Background']
sky.inputs[0].default_value=(.59,.74,.94,1)
sky.inputs[1].default_value=.62
bpy.ops.mesh.primitive_plane_add(size=420,location=(0,0,-1.37))
mat=bpy.data.materials.new('Neutral survey floor')
mat.diffuse_color=(.32,.34,.31,1)
bpy.context.object.data.materials.append(mat)
cam.data.lens=32
views=[]
for site,target,r in [('Dvorana',(-19,73,6),57),('BKC',(-21,24,6),53),('Scena',(38,55,2),27),('II-ulica',(12,-34,4),49),('Stanovi',(52,92,11),50)]:
    out=root/'synthetic'/site
    out.mkdir(exist_ok=True,parents=True)
    for j in range(24):
        a=math.tau*(j/24)
        z=r*(.42+.22*math.cos(3*a))
        cam.location=Vector(target)+Vector((r*math.cos(a),r*math.sin(a),z))
        cam.rotation_euler=(Vector(target)-cam.location).to_track_quat('-Z','Y').to_euler()
        bpy.context.view_layer.update()
        path=out/f'{j:02d}.jpg'
        views.append(dict(file=path.relative_to(root).as_posix(),synthetic=True,lens_mm=32,sensor_width_mm=36,camera_to_blender=[list(row) for row in cam.matrix_world]))
        if path.exists():continue
        sc.render.filepath=str(path)
        bpy.ops.render.render(write_still=True)
(root/'synthetic/cameras.json').write_text(json.dumps(views,indent=1))
