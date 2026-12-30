import bpy,math as m,os
from pathlib import Path
bpy.ops.wm.read_factory_settings(use_empty=True)
root=Path(__file__).resolve().parent
def material(name,color,rough=.78,img=None):
 a=bpy.data.materials.new(name);a.use_nodes=True
 nodes=a.node_tree.nodes;link=a.node_tree.links.new;p=nodes.get('Principled BSDF')
 p.inputs['Base Color'].default_value=(*color,1);p.inputs['Roughness'].default_value=rough
 if img:
  t=nodes.new('ShaderNodeTexImage');t.image=bpy.data.images.load(str(root/'../../Zivinice 3D/Assets'/img));t.projection='BOX';t.projection_blend=.15
  tc=nodes.new('ShaderNodeTexCoord');sc=nodes.new('ShaderNodeVectorMath');sc.operation='SCALE';sc.inputs[3].default_value=.38
  link(tc.outputs['Object'],sc.inputs[0]);link(sc.outputs[0],t.inputs[0])
  mix=nodes.new('ShaderNodeMixRGB');mix.blend_type='MULTIPLY';mix.inputs[0].default_value=.77;mix.inputs[1].default_value=(*color,1)
  link(t.outputs[0],mix.inputs[2]);link(mix.outputs[0],p.inputs[0])
  b=nodes.new('ShaderNodeBump');b.inputs['Strength'].default_value=.26;b.inputs['Distance'].default_value=.055
  link(t.outputs[0],b.inputs['Height']);link(b.outputs[0],p.inputs['Normal'])
 return a
wall=material('Ochre plaster',(.95,.65,.35),img='white_plaster_02.jpg')
trim=material('Sandstone',(.92,.8,.57),img='centre_concrete.jpg')
base=material('Footing',(.42,.36,.28),img='centre_concrete.jpg')
tile=material('Clay',(.77,.49,.32),img='clay_roof_tiles.jpg' if (root/'../../Zivinice 3D/Assets/clay_roof_tiles.jpg').exists() else 'clay_roof_tiles_nor.jpg')
glass=material('Glazing',(.033,.057,.072),.16)
oak=material('Oak',(.17,.08,.038));green=material('Canvas',(.07,.18,.093));white=material('Paint',(.9,.86,.78))
def obj(name,v,f,a):
 g=bpy.data.meshes.new(name);g.from_pydata(v,[],f);g.materials.append(a)
 o=bpy.data.objects.new(name,g);bpy.context.collection.objects.link(o)
 mod=o.modifiers.new('Rounded edges','BEVEL');mod.width=.008;mod.segments=2
 return o
def block(a,x,y,z,w,d,h,r=0):
 v=[(i*w/2,j*d/2,k*h/2) for k in (-1,1) for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]]
 o=obj(a.name,v,[(3,2,1,0),(4,5,6,7)]+[(i,(i+1)%4,(i+1)%4+4,i+4) for i in range(4)],a)
 o.location=(x,y,z);o.rotation_euler.y=r
 return o
block(wall,0,0,4,14,8,8)
for z,w,h,a in [(.26,.09,.52,base),(3.97,.16,.12,trim),(4.1,.08,.09,trim),(7.73,.1,.18,trim),(7.93,.24,.14,trim)]:block(a,0,0,z,14+w,8+w,h)
obj('Hipped roof',[(-7.35,-4.34,8),(7.35,-4.34,8),(7.35,4.34,8),(-7.35,4.34,8),(-3,0,10.1),(3,0,10.1)],[(0,1,5,4),(1,2,5),(2,3,4,5),(3,0,4)],tile)
block(base,1,.3,9.94,.57,.67,1.18)
for s in [-1,1]:
 for x in [-5.4,-2.7,0,2.7,5.4]:
  block(glass,x,s*4.04,5.97,1.24,.11,2.01)
  for dx in [-.62,0,.62]:block(white,x+dx,s*4.13,5.97,.06,.08,2.07)
  for z in [4.95,6.35,6.98]:block(white,x,s*4.14,z,1.29,.08,.07)
  for dx in [-.741,.741]:block(trim,x+dx,s*4.09,5.97,.164,.18,2.09)
  block(trim,x,s*4.15,4.89,1.74,.29,.12)
  for j in range(-5,6):block(trim,x+j*.15,s*4.1,7.24-.007*j*j,.146,.21,.23,.095*j)
 for x in [-6.82,-4.04,4.04,6.82]:block(trim,x,s*4.03,5.93,.32,.09,3.57)
 for z in [2,5.94]:
  block(glass,s*7.03,1,z,.09,1.13,2)
  for y in [.42,1,1.58]:block(white,s*7.1,y,z,.08,.06,2)
  for zz in [-1,.35,1]:block(white,s*7.1,1,z+zz,.08,1.2,.08)
block(oak,-5.31,-4.08,1.6,1.48,.17,3.2)
block(glass,0,-4.08,1.46,6.8,.18,2.87)
for x in [-3.4,-1,1,3.4]:block(oak,x,-4.19,1.46,.14,.14,2.9)
block(trim,0,-4.12,3.46,6.88,.22,.73)
block(green,0,-4.66,2.94,7.05,1.34,.09).rotation_euler.x=.22
for x in [-2.98,-1.81,1.81,2.98]:
 for z in [.16,.38,.60]:block(oak,x,-4.66,z,1.1,.76,.2)
fruit=[material('Fruit',c) for c in [(.72,.07,.03),(.92,.36,.06),(.45,.65,.09)]]
for i,x in enumerate([-3,-1.8,1.8,3]):
 for j in range(12):
  bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=.102,location=(x+(j%4-1.5)*.23,-4.66+(j//4-1)*.22,.74))
  bpy.context.object.data.materials.append(fruit[i%3])
bpy.ops.object.text_add(location=(0,-4.25,3.46),rotation=(m.pi/2,0,0))
t=bpy.context.object.data;t.body='TR  CENTAR';t.align_x='CENTER';t.align_y='CENTER';t.size=.54;t.extrude=.017;t.materials.append(oak)
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=str(root/'../Assets/Zvonkovica-concept.blend'))
