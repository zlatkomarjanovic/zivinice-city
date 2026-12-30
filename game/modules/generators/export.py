"""Export Blender base meshes, tiled by material. Run after city.py or on the saved blend."""
import bpy,numpy as np,json
from pathlib import Path
root=Path(bpy.data.filepath).parents[1]
A=root/'Assets'
if 'D' not in globals():
    D=json.loads((A/'recipe.json').read_text(encoding='utf8'))
    last=json.loads((A/'world.json').read_text(encoding='utf8'))
    for key in ['places','trees','props']:D[key]=last[key]
if 'spec' not in globals():spec=json.loads((A/'materials.json').read_text())
(A/'materials.json').write_text(json.dumps(spec))
parts=[]
with (A/'mesh.bin').open('wb') as f:
    for obj in bpy.context.scene.objects:
        if 'layer' not in obj:continue
        m=obj.data
        nv=len(m.vertices);nl=len(m.loops);m.calc_loop_triangles();nf=len(m.loop_triangles)
        co=np.empty(nv*3,'f');m.vertices.foreach_get('co',co)
        uv=np.empty(nl*2,'f');m.uv_layers.active.data.foreach_get('uv',uv)
        vi=np.empty(nl,'i');m.loops.foreach_get('vertex_index',vi)
        tri=np.empty(nf*3,'i');m.loop_triangles.foreach_get('loops',tri)
        idx=np.empty(nf,'i');m.loop_triangles.foreach_get('material_index',idx)
        for j,mat in enumerate(m.materials):
            loop=tri.reshape(-1,3)[idx==j].ravel()
            if not len(loop):continue
            ps=co.reshape(-1,3)[vi[loop]][:,[0,2,1]];ps[:,2]*=-1
            tex=uv.reshape(-1,2)[loop].reshape(-1,3,2)
            tex-=np.floor(tex[:,0:1,:])
            data=np.empty((len(loop),4),np.int32)
            data[:,:3]=np.rint(ps*1000)
            data.view(np.int16)[:,6:]=np.rint(tex.reshape(-1,2)*256)
            parts.append([mat.name,len(loop),obj.name if obj['layer']=='Templates' else ''])
            data.tofile(f)
D['blocks']=[[b[1],b[0]] for b in D['buildings']]
D['parts']=parts;D['materials']=spec
for k in ['zones','hills','buildings']:del D[k]
(A/'world.json').write_text(json.dumps(D,ensure_ascii=False,separators=(',',':')),encoding='utf8')
print('Web triangles',sum(p[1] for p in parts)//3,'parts',len(parts))
