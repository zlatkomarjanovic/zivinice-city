import bpy,numpy as np
from pathlib import Path
scene=Path(__file__).resolve().parents[2]/'Assets/Civic'
bpy.ops.wm.open_mainfile(filepath=str(scene/'BKC.blend'))
xyz=[];rgb=[]
for ob in bpy.context.scene.objects:
    if ob.type!='MESH' or 'Pigment' not in ob.data.color_attributes: continue
    m=ob.data
    v=np.empty(3*len(m.vertices),'f')
    m.vertices.foreach_get('co',v)
    c=np.empty(4*len(m.vertices),'f')
    m.color_attributes['Pigment'].data.foreach_get('color',c)
    xyz.append(v.reshape(-1,3))
    rgb.append(c.reshape(-1,4)[:,:3]**(1/2.2))
p,idx=np.unique(np.vstack(xyz).round(3),axis=0,return_index=True)
np.savez_compressed(scene/'Splat01/synthetic/seeds.npz',xyz=p,rgb=np.vstack(rgb)[idx])
