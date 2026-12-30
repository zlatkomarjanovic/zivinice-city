"""Run Blender from Assets/Duhan with press.png, then train on the generated views.
Run again with -- fit after copying fit.npz back to this directory.
"""
import bpy as b, numpy as np, math, os, json
from mathutils import Vector
b.ops.wm.read_factory_settings(use_empty=True)
s=b.context.scene
def mat(name,col,metal=0,rough=.46):
 m=b.data.materials.new('duhan_'+name);m.use_nodes=True
 sh=m.node_tree.nodes.get('Principled BSDF')
 m.diffuse_color=(*col,1);sh.inputs['Base Color'].default_value=m.diffuse_color
 sh.inputs['Metallic'].default_value=metal;sh.inputs['Roughness'].default_value=rough
 return m
metal=mat('alloy',(.49,.52,.53),.65,.31)
blue=mat('enamel',(.014,.061,.28),.22,.29)
dark=mat('seal',(.018,.025,.036))
white=mat('letters',(.85,.83,.74))
glass=mat('cold',(.08,.16,.19),.45,.14)
paper=mat('press',(.52,.47,.39))
t=paper.node_tree
tex=t.nodes.new('ShaderNodeTexImage');tex.image=b.data.images.load(os.path.abspath('press.png'))
t.links.new(tex.outputs[0],t.nodes.get('Principled BSDF').inputs['Base Color'])
def box(m,x,d,z,w,h,l,uv=None):
 b.ops.mesh.primitive_cube_add(size=1,location=(x,-d,z))
 o=b.context.object;o.scale=(w,h,l);b.ops.object.transform_apply(location=False,rotation=False,scale=True)
 o.data.materials.append(m)
 if uv:
  for v in o.data.uv_layers.active.data:
   v.uv=(.002,.002)
  for f in o.data.polygons:
   if f.normal.y<-.9:
    for i in f.loop_indices:
     v=o.data.vertices[o.data.loops[i].vertex_index].co
     o.data.uv_layers.active.data[i].uv=(uv[0] if v.x<0 else uv[2],1-(uv[1] if v.z>0 else uv[3]))
 else:
  mod=o.modifiers.new('rolled edge','BEVEL');mod.width=min(.009,min(w,h,l)*.16);mod.segments=2
 return o
box(dark,0,0,1.23,3.25,2.42,2.46)
box(metal,0,0,.57,3.32,2.47,.96)
box(blue,0,0,2.63,3.58,2.74,.41)
for z in [2.41,2.87]:box(metal,0,0,z,3.64,2.8,.065)
for x in [-1.635,1.635]:
 for i in range(3):
  box(glass,x,(i-1)*.78,1.73,.055,.74,1.27)
 for i in range(4):box(metal,x,(i-1.5)*.78,1.73,.083,.036,1.38)
for x in [-1.62,-.737,.737,1.62]:box(metal,x,1.276,1.72,.046,.15,1.4)
for i in range(33):box(metal,(i-16)*.098,1.245,.555,.019,.025,.9)
box(glass,0,1.218,1.79,1.42,.026,1.15)
for i in range(8):box(metal,0,1.254,2.355-i*.035,1.43,.055,.031)
for side in [-1,1]:
 x=side*1.18
 for j,(lo,hi) in enumerate(zip([0,.254,.485,.67,.849],[.254,.485,.67,.849,1])):
  z=2.36-1.26*(lo+hi)/2
  for i in range(4):
   u=(i+(4 if side>0 else 0))/8
   box(paper,x+(i-1.5)*.213,1.285+.008*((i+j)%3),z,.213,.1,1.26*(hi-lo),(u,lo,u+.125,hi))
  box(metal,x,1.32,2.36-hi*1.26,.869,.121,.015)
box(metal,0,1.425,1.092,1.53,.42,.06)
box(blue,0,1.63,.473,1.48,.56,.875)
box(white,0,1.63,.916,1.55,.63,.085)
for x in [-.37,.37]:
 box(glass,x,1.63,.969,.709,.54,.026)
 box(dark,x,1.85,.996,.27,.032,.026)
box(paper,0,1.926,.5,1.34,.02,.48,(.5,.49,1,.67))
b.ops.object.text_add(location=(0,-1.397,2.61),rotation=(math.pi/2,0,0))
o=b.context.object;o.data.body='D U H A N';o.data.align_x='CENTER';o.data.align_y='CENTER';o.data.size=.34;o.data.extrude=.012;o.data.materials.append(white)
b.ops.object.convert(target='MESH')
b.ops.object.select_all(action='SELECT')
b.context.view_layer.objects.active=o
for a in list(s.objects):
 b.context.view_layer.objects.active=a
 for mod in list(a.modifiers):b.ops.object.modifier_apply(modifier=mod.name)
b.ops.object.join()
o=b.context.object
b.ops.object.transform_apply(location=True,rotation=True,scale=True)
mod=o.modifiers.new('tri','TRIANGULATE');b.ops.object.modifier_apply(modifier=mod.name)
s['title']='DUHAN | Bulevar';s['group']='Bulevar';s['status']='estimated'
def export():
 b.ops.export_scene.gltf(filepath=os.path.abspath('duhan.glb'),export_vertex_color='ACTIVE',export_extras=True)
import sys,runpy
if 'fit' in sys.argv:
 runpy.run_path(os.path.join(os.path.dirname(__file__),'duhan_fit.py'),init_globals=globals())
 raise SystemExit(0)
export()

s.world=b.data.worlds.new('sky');s.world.color=(.58,.67,.79)
b.ops.object.light_add(type='SUN',rotation=(.65,-.58,0))
b.context.object.data.energy=3.3;b.context.object.data.angle=.09
b.ops.object.camera_add();s.camera=b.context.object;s.camera.data.lens=35
s.render.engine='CYCLES';s.cycles.samples=3;s.render.film_transparent=True;s.render.use_persistent_data=True
s.render.resolution_x=640;s.render.resolution_y=640;s.render.resolution_percentage=100
s.render.image_settings.color_mode='RGBA'
pos=[];rgb=[];rng=np.random.default_rng(23)
for o in s.objects:
 if o.type!='MESH':continue
 g=o.data
 p=np.array([tuple(o.matrix_world@v.co) for v in g.vertices])
 t=np.array([list(f.vertices) for f in g.polygons])
 if not len(t):continue
 c=np.array([tuple(o.data.materials[f.material_index].diffuse_color[:3]) for f in g.polygons])
 a,h,d=p[t].transpose(1,0,2)
 n=np.linalg.norm(np.cross(h-a,d-a),axis=1)
 if n.sum()<.01:continue
 ids=rng.choice(len(n),int(n.sum()*560),p=n/n.sum())
 w=rng.dirichlet([1]*3,len(ids))[:,:,None]
 pos.append((p[t[ids]]*w).sum(1));rgb.append(c[ids])
np.savez('seed.npz',p=np.vstack(pos).astype('f'),c=np.vstack(rgb).astype('f'))
os.makedirs('views',exist_ok=True)
frames=[]
for i in range(48):
 a=-math.pi/2+i*math.pi/12+.095*(i//24)
 s.camera.location=(6.45*math.cos(a),6.45*math.sin(a),[1.75,4.8][i//24])
 s.camera.rotation_euler=(Vector((0,0,1.42))-s.camera.location).to_track_quat('-Z','Y').to_euler()
 if i==0:b.ops.wm.save_as_mainfile(filepath=os.path.abspath('Duhan.blend'))
 s.render.filepath=os.path.abspath('views/%03d.png'%i)
 b.ops.render.render(write_still=True)
 frames.append(dict(file_path='views/%03d.png'%i,transform_matrix=[list(x) for x in s.camera.matrix_world]))
json.dump(dict(camera_angle_x=s.camera.data.angle_x,frames=frames),open('transforms.json','w'))
