# Deep display recess clears older baked shop trim on the square.
for side in [-1,1]:
 box(metal,side*.736,1.387,1.706,.039,.286,1.405)
 box(dark,side*.697,1.391,1.697,.037,.248,1.349)
box(dark,0,1.392,1.73,1.39,.11,1.36)
box(paper,0,1.46,1.591,1.345,.024,.84,(0,.248,.615,.851))
for i in range(8):box(metal,0,1.47,2.36-i*.04,1.42,.086,.037)
for z in [2.04,1.15]:box(metal,0,1.495,z,1.45,.136,.054)
for x in [-1.18,1.18]:
 box(blue,x,1.326,.56,.865,.085,.89)
 for j in range(10):box(metal,x+(j-4.5)*.083,1.377,.56,.013,.023,.86)
for a in list(s.objects):
 b.context.view_layer.objects.active=a
 for mod in list(a.modifiers):b.ops.object.modifier_apply(modifier=mod.name)
b.ops.object.select_all(action='SELECT')
b.context.view_layer.objects.active=o
b.ops.object.join()
b.ops.file.pack_all()
# Transfer the fitted low-frequency shading onto the matching Blender shell.
# The panels keep their sharp atlas. Filter splats by confidence and distance.
from mathutils.kdtree import KDTree
d=dict(np.load('fit.npz'))
cloud=d['p']
tree=KDTree(len(cloud))
for i,pt in enumerate(cloud):tree.insert(pt,i)
tree.balance()
g=o.data
attr=g.color_attributes.new(name='soft_contact',type='BYTE_COLOR',domain='POINT')
g.color_attributes.active_color=attr
for v,output in zip(g.vertices,attr.data):
 weighted,count=0.,0.
 for p,i,r in tree.find_n(v.co,16):
  if r>.075:continue
  w=float(d['a'][i])**2/(1+(r/.027)**2)
  weighted+=w*float(d['c'][i].mean())
  count+=w
 brightness=weighted/max(count,1e-6)
 shade=1-min(count*.33,1)*max(0,.48-brightness)*.56
 output.color=(shade,shade,shade,1.)
b.ops.wm.save_as_mainfile(filepath=os.path.abspath('Duhan-fitted.blend'))
export()
