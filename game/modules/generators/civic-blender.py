"""Run node civic-export.mjs then Blender 4.5 -b -t 4 -P civic-blender.py.
Local units are metres. BKC axes (+u, -v, up) map to Blender XYZ.
The photo-derived entrances and amphitheatre use the same axes as the game.
"""
from pathlib import Path
from math import cos,sin,sqrt,atan2,pi
import bpy,json,base64
from mathutils import Vector,Matrix
from mathutils.bvhtree import BVHTree

src=Path(__file__).resolve().parent
dst=src.parent/'Assets'/'Civic'
d=json.loads((dst/'layout.json').read_text())
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.unit_settings.system='METRIC'
scene.render.engine='CYCLES'
scene.cycles.samples=12
scene.render.resolution_x=1400
scene.render.resolution_y=1000
scene.render.resolution_percentage=100
scene.world=bpy.data.worlds.new('Sky')
scene.world.color=(.52,.6,.73)
coords=[]
faces=[]
parts=[]
slots=['Mineral render','Metal','Glass','Stone','Timber','Lamp','Precast','Folded zinc','Mineral wall','Enamel panel','Clay pantiles','Entrance glazing']
def builder():
 return [[],[],[]]
def add_geo(b,v,f,col):
 n=len(b[0])
 b[0].extend(v)
 b[1].extend([tuple(n+i for i in p) for p in f])
 b[2].extend([col]*len(v))
def assemble(b,k,name):
 if not b[0]:return
 mesh=bpy.data.meshes.new(name)
 mesh.from_pydata([(x,-z,y) for x,y,z in b[0]],[],b[1])
 attr=mesh.color_attributes.new(name='Pigment',type='FLOAT_COLOR',domain='POINT')
 attr.data.foreach_set('color',[a for c in b[2] for a in (*c,1)])
 mat=bpy.data.materials.get(slots[k])
 if not mat:
  mat=bpy.data.materials.new(slots[k])
  mat.use_nodes=True
  nodes=mat.node_tree.nodes
  p=nodes.get('Principled BSDF')
  p.inputs['Roughness'].default_value=[.77,.39,.18,.83,.58,.47,.91,.46,.86,.49,.84,.095][k]
  p.inputs['Metallic'].default_value=[0,.61,0,0,0,0,0,.63,0,.09,0,0][k]
  if k==11:
   p.inputs['Transmission Weight'].default_value=.91
   p.inputs['IOR'].default_value=1.50
  node=nodes.new('ShaderNodeVertexColor')
  node.layer_name='Pigment'
  mat.node_tree.links.new(node.outputs['Color'],p.inputs['Base Color'])
 mesh.materials.append(mat)
 obj=bpy.data.objects.new(name,mesh)
 scene.collection.objects.link(obj)
 if k==11:return
 n=len(coords)
 coords.extend(b[0])
 faces.extend([tuple(n+i for i in f) for f in b[1]])
def rgb(h):
 return tuple((((int(h)>>i)&255)/255)**2.2 for i in (16,8,0))
def makebox(b,m,colour,cyl=False):
 if cyl:
  v=[(.5*cos(j*pi/5),y,.5*sin(j*pi/5)) for y in [-.5,.5] for j in range(10)]
  f=[(j,j+10,(j+1)%10+10,(j+1)%10) for j in range(10)]+[tuple(range(10)),tuple(reversed(range(10,20)))]
 else:
  v=[(x,y,z) for z in (-.5,.5) for y in (-.5,.5) for x in (-.5,.5)]
  f=[(0,2,3,1),(4,5,7,6),(0,4,6,2),(1,3,7,5),(0,1,5,4),(2,6,7,3)]
 add_geo(b,[tuple(m@Vector(t)) for t in v],f,rgb(colour))
def matrix(arr):
 return Matrix([arr[i::4] for i in range(4)])
for group in d['pack']:
 b=builder()
 for m,c in group['data']:makebox(b,matrix(m),c,group['round'])
 assemble(b,group['k'],slots[group['k']]+' '+str(group['id']))
for group in d['panels']:
 b=builder()
 for j in range(0,len(group['verts']),3):
  b[0].append(group['verts'][j:j+3])
  b[2].append(group['colors'][j:j+3])
 if 'indices' in group:
  idx=group['indices']
  b[1]=[tuple(idx[i:i+3]) for i in range(0,len(idx),3)]
 else:b[1]=[(i,i+1,i+2) for i in range(0,len(b[0]),3)]
 assemble(b,group['k'],'Envelope '+slots[group['k']])
def trim(x,y,z,w,h,l,a,col,k=1):
 m=Matrix.Translation((x,y,z))@Matrix.Rotation(-a,4,'Y')@Matrix.Diagonal((w,h,l,1))
 makebox(extras[k],m,col)
 parts.append([round(v,4) for v in (x,y,z,w,h,l,a)]+[col,k])
extras=[builder() for k in slots]
# Vestibule detailing: replaceable kick plates, bronze gaskets, etched
# safety bands, skirting returns and shadow joints under each canopy.
for i,(o,end,width) in enumerate(d['portals']):
 # Shared leaf frames, pulls and thresholds now come from the foyer.
 if i!=2:continue
 a=atan2(end[2]-o[2],end[0]-o[0])
 def piece(x,y,z,w,h,l,col,k=1):
  trim(o[0]+x*cos(a)-z*sin(a),o[1]+y,o[2]+x*sin(a)+z*cos(a),w,h,l,a,col,k)
 span=width+.79
 for j in range(19):
  x=(j-9)*span/19
  piece(x,3.16 if i==2 else 3.404,1.446,span/19-.012,.038,1.581,0x928373 if j%2 else 0x978979)
  if j%4==0:piece(x,3.128 if i==2 else 3.377,1.21,.194,.023,.169,0xffe3b5,5)
 for s in (-1,1):
  for y in (.42,1.9,3.07):
   piece(s*(4.837 if i==2 else width*.5-.15),y,2.183 if i==2 else 1.993,.396 if i==2 else .188,.032,.039,0x807e76)
# Upper colonnade coping with open joints, toe drainage and an external walk.
for j in range(52):
 a=(j-25.5)*1.352/52
 r=20.194
 if not .443<a<.684:
  trim(d['stageU']+r*cos(a),d['stage']+3.48,d['stageV']+r*sin(a),.433,.052,.514,a,0xd4cfc0,0)
 r=21.955
 trim(d['stageU']+r*cos(a),d['stage']+.193,d['stageV']+r*sin(a),.147,.016,.603,a,0x555454)
 for t in (-.2,-.1,0,.1,.2):
  angle=a+t/r
  trim(d['stageU']+r*cos(angle),d['stage']+.204,d['stageV']+r*sin(angle),.117,.009,.031,angle,0x343a39)
for k,b in enumerate(extras):assemble(b,k,'Built details '+slots[k])
# Sky visibility by actual intersections with the reconstructed district.
bvh=BVHTree.FromPolygons(coords,faces)
ao={}
samples=0
for group in d['pack']:
 values=bytearray()
 for arr,c in group['data']:
  m=matrix(arr)
  axes=[m.col[i].xyz for i in range(3)]
  pivot=m.translation
  if not (-51<pivot.x<131 and -107<pivot.z<28) or group['k'] in (3,5):
   values.append(255)
   continue
  # Prioritize the larger faces. Sampling opposite sides avoids assuming
  # every facade points in the same direction. Near hits have more weight.
  ax=min(range(3),key=lambda i:axes[i].length)
  amount=[]
  for sign in (-1,1):
   n=axes[ax].normalized()*sign
   x=axes[(ax+1)%3].normalized()
   z=n.cross(x)
   start=pivot+n*(axes[ax].length*.5+.023)
   shade=0.
   for i in range(18):
    r=sqrt((i+.5)/18)
    v=n*sqrt(1-r*r)+r*(x*cos(i*2.39996)+z*sin(i*2.39996))
    ray=bvh.ray_cast(start,v,5.5)
    samples+=1
    if ray[0] is not None:shade+=(1-ray[3]/5.5)**2
   amount.append(shade/18)
  values.append(round(255*(1-.37*min(amount)-.065*max(amount))))
 ao[group['id']]=base64.b64encode(values).decode()
# Contact occlusion for the actual panel mesh, including the amphitheatre.
# Coincident corners share samples so triangle diagonals cannot imprint a seam.
# Panels are double sided. Evaluate horizontal faces towards the sky, and
# take the more exposed side for vertical walls with unknown winding.
panel_ao={}
cache={}
rays=[]
for i in range(36):
 r=sqrt((i+.5)/36)
 rays.append((sqrt(1-r*r),r*cos(i*2.399963),r*sin(i*2.399963)))
def visibility(point,n,oriented=False):
 global samples
 if not oriented and n.y<0:n=-n
 if not oriented and abs(n.y)<.01 and (n.x if abs(n.x)>.5 else n.z)<0:n=-n
 key=(oriented,)+tuple(round(v,4) for v in point)+tuple(round(v,2) for v in n)
 if key in cache:return cache[key]
 tx=n.orthogonal().normalized()
 tz=n.cross(tx)
 scores=[]
 for side in ((1,) if oriented or n.y>.65 else (1,-1)):
  start=point+n*(side*.012)
  occ=0.
  for a,b,c in rays:
   direction=n*(side*a)+tx*b+tz*c
   hit=bvh.ray_cast(start,direction,2.1)
   samples+=1
   if hit[0] is not None:occ+=(1-hit[3]/2.1)**2
  scores.append(occ/len(rays))
 result=round(255*(1-.48*min(scores)-.045*max(scores)))
 cache[key]=result
 return result
for group in d['panels']:
 verts=group['verts']
 values=bytearray()
 if 'indices' in group:
  pts=[Vector(verts[i:i+3]) for i in range(0,len(verts),3)]
  norms=[None]*len(pts)
  idx=group['indices']
  for i in range(0,len(idx),3):
   a,b,c=idx[i:i+3]
   n=(pts[b]-pts[a]).cross(pts[c]-pts[a]).normalized()
   norms[a]=norms[b]=norms[c]=n
  for v,n in zip(pts,norms):values.append(visibility(v,n,True))
 else:
  for i in range(0,len(verts),9):
   a,b,c=[Vector(verts[j:j+3]) for j in (i,i+3,i+6)]
   n=(b-a).cross(c-a)
   if n.length<1.e-8:
    values.extend([255]*3)
    continue
   n.normalize()
   values.extend(visibility(v,n) for v in (a,b,c))
 panel_ao[group['signature']]=base64.b64encode(values).decode()
print('Panel corners',len(cache),'groups',len(panel_ao))
# Bake diffuse grounding independently of time of day. Visibility at a
# horizontal receiver is cosine-weighted, with short range falloff. Exclude
# the first few centimetres to avoid self-shading the tapered stage apron.
site=d['site']
levels=site.pop('levels')
sky=bytearray()
directions=[Vector(v) for v in rays]
for i,y in enumerate(levels):
 row,col=divmod(i,site['nx'])
 edge=min(row,col,site['nx']-1-col,site['nz']-1-row)
 if edge==0:
  sky.append(255)
  continue
 origin=Vector((site['u']+(col+.5)/site['density'],y/1000+.079,site['v']+(row+.5)/site['density']))
 occ=0
 for dx,dy,dz in directions:
  hit=bvh.ray_cast(origin,Vector((dy,dx,dz)),4.75)
  if hit[0] is not None:occ+=(1-hit[3]/4.75)**1.6
 samples+=len(directions)
 sky.append(round(255-205*min(1,edge/8)*occ/len(directions)))
# Flat runs in open ground need no new network requests or JPEG blocks.
packed=bytearray()
i=0
while i<len(sky):
 j=i+1
 while j<len(sky) and sky[i]==sky[j] and j-i<255:j+=1
 if j-i>2 or sky[i]==255:
  packed.extend((255,j-i,sky[i]))
 else:packed.extend(sky[i:j])
 i=j
site['data']=base64.b64encode(packed).decode()
print('Ground receivers',len(sky),'packed bytes',len(packed))
# Preserve the photographed memorial in the editable lighting scene.
corners=[(i/120,j/16) for j in range(17) for i in range(121)]
mesh=bpy.data.meshes.new('Dzeno curved plaster')
def plaster(x,y):
 a=.684-1.368*x
 return (d['stageU']+20.312*cos(a),-d['stageV']-20.312*sin(a),d['stage']+3.461-3.328*y)
mesh.from_pydata([plaster(x,y) for x,y in corners],[],[(i,i+121,i+122,i+1) for i in range(121*16) if i%121!=120])
uv=mesh.uv_layers.new()
for loop in mesh.loops:
 x,y=corners[loop.vertex_index]
 x=min(.908,x*1.368/.256)
 w=1-.064*x-.021*y
 uv.data[loop.index].uv=((11+(668*.936-11)*x+(3*.979-11)*y)/(680*w),1-(50+(26*.936-50)*x+(427*.979-50)*y)/(452*w))
art=bpy.data.materials.new('KUD Zivinice 1166760542160941')
art.use_nodes=True
tex=art.node_tree.nodes.new('ShaderNodeTexImage')
tex.image=bpy.data.images.load(str(src/'dzeno-kud.webp'))
tex.image.pack()
art.node_tree.links.new(tex.outputs[0],art.node_tree.nodes.get('Principled BSDF').inputs[0])
mesh.materials.append(art)
scene.collection.objects.link(bpy.data.objects.new('Dzeno under left bridge',mesh))
bpy.ops.object.light_add(type='SUN',location=(0,0,80))
bpy.context.object.rotation_euler=(.83,-.35,1.1)
bpy.context.object.data.energy=2.5
bpy.ops.object.camera_add(location=(111,-21,73))
cam=bpy.context.object
cam.rotation_euler=(Vector((8,40,1))-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.type='ORTHO'
cam.data.ortho_scale=153
scene.camera=cam
scene.render.filepath=str(dst/'Civic.png')
bpy.ops.wm.save_as_mainfile(filepath=str(dst/'BKC.blend'),compress=True)
(src/'civic-bake.js').write_text('// Generated by civic-blender.py. Metres and linear sky visibility.\nexport const civicBake='+json.dumps(dict(parts=parts,ao=ao,panels=panel_ao,site=site),separators=(',',':'))+'\n')
print('Civic pieces',len(parts),'rays',samples,'polygons',len(faces))
