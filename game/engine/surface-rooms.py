# Renders the rooms that surface.js shows behind window glass. Everything is
# modelled here from boxes and cylinders, no foreign pictures are used.
#   blender -b -P engine/surface-rooms.py -- <out folder> [id,id,...] [samples]
# For every room: <n>-<id>.png (light of neutral white ceiling lamps, linear
# values stored as sRGB) and <n>-<id>-z.png (16 bit, distance from the window
# divided by the room depth). The camera stands one room width in front of the
# window, so the picture is exactly the opening and the shader can project any
# point of the room back into it.
import bpy,sys,math,random,json,os
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
OUT=args[0] if args else '.venv/surface/rooms'
ONLY=set(args[1].split(',')) if len(args)>1 and args[1]!='all' else None
SPP=int(args[2]) if len(args)>2 else 160
os.makedirs(OUT,exist_ok=True)
# id, width, height, depth in metres, use
ROOMS=[('living_sofa',4.6,2.6,4.4,'home'),('living_shelf',4.2,2.6,5.0,'home'),('living_dining',4.8,2.6,5.2,'home'),
 ('bedroom',3.8,2.6,4.0,'home'),('bedroom_kids',3.4,2.6,3.8,'home'),('kitchen',3.6,2.6,3.8,'home'),('kitchen_table',4.2,2.6,4.2,'home'),
 ('stairwell',3.0,3.0,4.6,'stair'),('office',5.0,2.8,5.5,'office'),('office_meeting',4.6,2.8,5.0,'office'),('classroom',6.4,3.1,7.0,'office'),
 ('cafe',6.0,3.2,8.0,'shop'),('bakery',5.0,3.2,6.0,'shop'),('pharmacy',5.5,3.2,6.5,'shop'),('grocery',6.0,3.2,9.0,'shop'),
 ('boutique',5.0,3.2,7.0,'shop'),('bank',6.0,3.2,7.0,'shop'),('workshop',6.0,3.6,8.0,'shop'),('hairdresser',5.0,3.0,6.0,'shop'),('empty',5.0,3.0,6.0,'shop')]
R=random.Random(1)
mats={}
def lin(h):
 c=[int(h[i:i+2],16)/255 for i in (0,2,4)]
 return [x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in c]
def mat(name,hexc='cccccc',rough=.6,kind=None,b=None,scale=1.,metal=0.,emit=0.):
 key=(name,hexc,rough,kind,b,scale,metal,emit)
 if key in mats:return mats[key]
 m=bpy.data.materials.new(name);m.use_nodes=True;n=m.node_tree.nodes;l=m.node_tree.links;p=n['Principled BSDF']
 p.inputs['Base Color'].default_value=[*lin(hexc),1];p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal
 if emit:
  p.inputs['Emission Color'].default_value=[*lin(hexc),1];p.inputs['Emission Strength'].default_value=emit
 if kind:
  co=n.new('ShaderNodeTexCoord');mp=n.new('ShaderNodeMapping');l.new(co.outputs['Object'],mp.inputs['Vector'])
  mp.inputs['Scale'].default_value=(scale,scale,scale)
  A=[*lin(hexc),1];B=[*lin(b or hexc),1]
  if kind in('planks','tiles','bricks'):
   t=n.new('ShaderNodeTexBrick');t.inputs['Color1'].default_value=A;t.inputs['Color2'].default_value=B
   t.inputs['Mortar'].default_value=[x*.35 for x in A[:3]]+[1] if kind!='tiles' else [.42,.41,.39,1]
   t.inputs['Scale'].default_value=1.
   w,h,g=dict(planks=(1.2,.13,.003),tiles=(.4,.4,.006),bricks=(.25,.075,.01))[kind]
   t.inputs['Brick Width'].default_value=w;t.inputs['Row Height'].default_value=h;t.inputs['Mortar Size'].default_value=g
   if kind=='tiles':t.offset=0.
   l.new(mp.outputs['Vector'],t.inputs['Vector']);out=t.outputs['Color']
  elif kind=='check':
   t=n.new('ShaderNodeTexChecker');t.inputs['Color1'].default_value=A;t.inputs['Color2'].default_value=B;t.inputs['Scale'].default_value=1.
   l.new(mp.outputs['Vector'],t.inputs['Vector']);out=t.outputs['Color']
  elif kind=='grain':
   t=n.new('ShaderNodeTexNoise');t.inputs['Scale'].default_value=3.;t.inputs['Detail'].default_value=6
   mp.inputs['Scale'].default_value=(scale*9,scale*9,scale*.7)
   r=n.new('ShaderNodeValToRGB');r.color_ramp.elements[0].color=A;r.color_ramp.elements[1].color=B
   r.color_ramp.elements[0].position=.32;r.color_ramp.elements[1].position=.68
   l.new(mp.outputs['Vector'],t.inputs['Vector']);l.new(t.outputs['Fac'],r.inputs['Fac']);out=r.outputs['Color']
  else: # pattern: rugs, wallpaper, curtains
   t=n.new('ShaderNodeTexVoronoi');t.feature='DISTANCE_TO_EDGE' if kind=='net' else 'F1';t.inputs['Scale'].default_value=4.
   r=n.new('ShaderNodeValToRGB');r.color_ramp.elements[0].color=A;r.color_ramp.elements[1].color=B
   r.color_ramp.elements[0].position=.18;r.color_ramp.elements[1].position=.4
   l.new(mp.outputs['Vector'],t.inputs['Vector']);l.new(t.outputs['Distance'],r.inputs['Fac']);out=r.outputs['Color']
  l.new(out,p.inputs['Base Color'])
 mats[key]=m;return m
def add(me,m):
 o=bpy.data.objects.new('o',me);bpy.context.collection.objects.link(o)
 if m:o.data.materials.append(m)
 return o
turn=0
def box(x0,y0,z0,x1,y1,z1,m,bevel=.0,rz=0.):
 # x to the right, y into the room, z up
 import bmesh
 bm=bmesh.new();bmesh.ops.create_cube(bm,size=1.)
 # Faces of two boxes that lie in one plane render black. Every box is a hair
 # larger than the one before, so one of them always wins.
 global turn;turn=(turn+7)%31;e=.00004+turn*.00004
 sx,sy,sz=x1-x0+e,y1-y0+e,z1-z0+e
 for v in bm.verts:v.co=(v.co.x*sx,v.co.y*sy,v.co.z*sz)
 if bevel>0:
  bmesh.ops.bevel(bm,geom=bm.edges[:]+bm.verts[:],offset=min(bevel,.45*min(abs(sx),abs(sy),abs(sz))),segments=3 if bevel>.02 else 1,profile=.6,affect='EDGES')
 me=bpy.data.meshes.new('b');bm.to_mesh(me);bm.free()
 if bevel>.02:
  for p in me.polygons:p.use_smooth=True
 o=add(me,m);o.location=((x0+x1)/2,(y0+y1)/2,(z0+z1)/2);o.rotation_euler=(0,0,rz);return o
def cyl(x,y,z0,z1,r,m,r2=None,seg=20,tilt=None):
 import bmesh
 bm=bmesh.new();bmesh.ops.create_cone(bm,cap_ends=True,segments=seg,radius1=r,radius2=r if r2 is None else r2,depth=z1-z0)
 me=bpy.data.meshes.new('c');bm.to_mesh(me);bm.free()
 for p in me.polygons:p.use_smooth=len(p.vertices)==4
 o=add(me,m);o.location=(x,y,(z0+z1)/2)
 if tilt:o.rotation_euler=tilt
 return o
def ball(x,y,z,r,m,sz=1.):
 import bmesh
 bm=bmesh.new();bmesh.ops.create_icosphere(bm,subdivisions=2,radius=r)
 me=bpy.data.meshes.new('s');bm.to_mesh(me);bm.free()
 for p in me.polygons:p.use_smooth=True
 o=add(me,m);o.location=(x,y,z);o.scale=(1,1,sz);return o
def lamp(x,y,z,sx,sy,power,col=(1,1,1)):
 d=bpy.data.lights.new('l','AREA');d.shape='RECTANGLE';d.size=sx;d.size_y=sy;d.energy=power;d.color=col
 o=bpy.data.objects.new('l',d);bpy.context.collection.objects.link(o);o.location=(x,y,z);o.visible_camera=False;return o
def bulb(x,y,z,power,r=.09):
 d=bpy.data.lights.new('p','POINT');d.energy=power;d.shadow_soft_size=r
 o=bpy.data.objects.new('p',d);bpy.context.collection.objects.link(o);o.location=(x,y,z);o.visible_camera=False

PAPER=['e9e2d3','d9cfb8','cfd6cf','dcc9b6','e6e0d6','c9b79c','d3c3c0','b9c4b0']
CLOTH=['7a4b3a','5b6470','8a7a5c','6d2f2c','3f4b3c','a08f78','44506a','7d6f66']
GOODS=['c63a2f','e0a42c','2f6db3','3f8f4e','f0ece2','d9722b','7a3f8f','23272c','b9d0d8','e6cf4a','8c5a34','cfd3d6']
def shell(W,H,Z,wall,floor,ceil=None,skirt=True):
 w=wall if not isinstance(wall,str) else mat('wall',wall,.85)
 c=ceil or mat('ceil','efece5',.9)
 box(-.1,-.0,-.1,W+.1,Z+.1,0,floor);box(-.1,0,H,W+.1,Z+.1,H+.1,c)
 box(-.1,0,0,0,Z+.1,H,w);box(W,0,0,W+.1,Z+.1,H,w);box(0,Z,0,W,Z+.1,H,w)
 if skirt:
  s=mat('skirt','d8d0c2',.5);box(0,0,0,.018,Z,.08,s);box(W-.018,0,0,W,Z,.08,s);box(0,Z-.018,0,W,Z,.08,s)
def door(x,Z,w=.86,h=2.05,col='e6dfd0',glass=False):
 f=mat('frame',col,.45);box(x-.07,Z-.03,0,x,Z,h+.07,f);box(x+w,Z-.03,0,x+w+.07,Z,h+.07,f);box(x-.07,Z-.03,h,x+w+.07,Z,h+.07,f)
 box(x,Z-.02,.01,x+w,Z-.004,h,mat('door',col,.4))
 p=mat('door2',col,.5)
 if glass:box(x+.14,Z-.026,.9,x+w-.14,Z-.019,h-.16,mat('milk','c6cfcc',.25))
 else:
  for a,b in((.18,.85),(1.0,h-.18)):box(x+.13,Z-.028,a,x+w-.13,Z-.02,b,p,.004)
 box(x+w-.1,Z-.07,1.02,x+w-.03,Z-.02,1.045,mat('handle','b8b4a8',.3,metal=1.))
def picture(x,y,z,w,h,side='back',m=None):
 f=mat('frame2',R.choice(['5b4028','22211f','b9a26a']),.4);a=m or mat('art'+str(R.random()),R.choice(['6f8a94','a87d4d','7c8f5a','c9b58a']),.6,'pattern',R.choice(['d8cda9','2f4a58','9c4a33','e8e0cc']),R.uniform(.5,2))
 if side=='back':box(x,y-.03,z,x+w,y,z+h,f);box(x+.03,y-.034,z+.03,x+w-.03,y-.028,z+h-.03,a)
 elif side=='left':box(0,x,z,.03,x+w,z+h,f);box(.028,x+.03,z+.03,.034,x+w-.03,z+h-.03,a)
def books(x0,x1,y,z,h=.26,depth=.17,axis='x'):
 x=x0
 while x<x1-.02:
  if R.random()<.1:x+=R.uniform(.05,.16);continue
  w=R.uniform(.018,.05);k=h*R.uniform(.68,1.);m=mat('book',R.choice(GOODS+CLOTH),.6)
  if axis=='x':box(x,y,z,min(x+w,x1)-.002,y+depth*R.uniform(.8,1),z+k,m)
  else:box(y-depth*R.uniform(.8,1),x,z,y,min(x+w,x1)-.002,z+k,m)
  x+=w
def goods(x0,x1,y0,y1,z,h,axis='x',tall=1.):
 # One shelf of stock, faces to the window or to the aisle.
 a,b=x0,x1
 while a<b-.05:
  w=R.uniform(.07,.2);k=h*R.uniform(.55,.95)*tall;m=mat('pack',R.choice(GOODS),.35);n=R.choice([1,2,3]);cw=w/n*.94
  for j in range(n):
   s=a+j*w/n
   if s+cw>b:break
   round_=R.random()<.25
   if axis=='x':
    if round_:cyl(s+cw/2,y0+cw/2,z,z+k,cw/2*.95,m,seg=10)
    else:box(s,y0,z,s+cw,y1,z+k,m)
   else:
    if round_:cyl((y0 if y0>y1 else y0)+(-cw/2 if y0>y1 else cw/2),s+cw/2,z,z+k,cw/2*.95,m,seg=10)
    else:box(min(y0,y1),s,z,max(y0,y1),s+cw,z+k,m)
  a+=w+.012
def shelfunit(x0,x1,y0,y1,H,levels,m,fill,axis='x',back=True,z0=.12):
 t=.025
 if axis=='x':
  box(x0,y0,0,x0+t,y1,H,m);box(x1-t,y0,0,x1,y1,H,m)
  if back:box(x0,y1-.012,0,x1,y1,H,m)
 else:
  box(x0,y0,0,x1,y0+t,H,m);box(x0,y1-t,0,x1,y1,H,m)
 step=(H-z0)/levels
 for i in range(levels+1):
  z=z0+i*step
  box(x0,y0,z-t,x1,y1,z,m)
  if i<levels and fill:fill(z,step)
def sofa(x,y,w,d,m,face=-1,legs=True):
 c=mat('cush',R.choice(CLOTH+['c9b48e']),.85)
 if face==-1: # looks at the window
  box(x,y,.12,x+w,y+d,.42,m,.05);box(x,y+d-.24,.3,x+w,y+d,.86,m,.09);box(x-.02,y,.2,x+.2,y+d,.62,m,.07);box(x+w-.2,y,.2,x+w+.02,y+d,.62,m,.07)
  n=max(1,round((w-.4)/.65));s=(w-.4)/n
  for i in range(n):box(x+.2+i*s+.01,y-.02,.4,x+.2+(i+1)*s-.01,y+d-.2,.54,m,.05)
  box(x+.24,y+d-.42,.54,x+.66,y+d-.24,.88,c,.07,.08)
  box(x+w-.7,y+d-.42,.54,x+w-.3,y+d-.24,.86,c,.07,-.1)
 else: # stands along the left wall and looks right
  box(x,y,.12,x+d,y+w,.42,m,.05);box(x,y,.3,x+.24,y+w,.86,m,.09);box(x,y-.02,.2,x+d,y+.2,.62,m,.07);box(x,y+w-.2,.2,x+d,y+w+.02,.62,m,.07)
  n=max(1,round((w-.4)/.65));s=(w-.4)/n
  for i in range(n):box(x+.2,y+.2+i*s+.01,.4,x+d+.02,y+.2+(i+1)*s-.01,.54,m,.05)
  box(x+.2,y+.3,.54,x+.4,y+.72,.88,c,.07)
def table(x,y,w,d,h,m,leg=None,top=.035):
 leg=leg or m;box(x,y,h-top,x+w,y+d,h,m,.006)
 for a in(x+.05,x+w-.1):
  for b in(y+.05,y+d-.1):box(a,b,0,a+.05,b+.05,h-top,leg)
def chair(x,y,m,face=0,seat=None,h=.9):
 # face 0 looks away from the window, 1 to it, 2 right, 3 left
 s=.42;seat=seat or m;box(x,y,.42,x+s,y+s,.47,seat,.015)
 for a in(x+.01,x+s-.045):
  for b in(y+.01,y+s-.045):box(a,b,0,a+.035,b+.035,.43,m)
 if face==0:q=(x,y,x+s,y+.035)
 elif face==1:q=(x,y+s-.035,x+s,y+s)
 elif face==2:q=(x,y,x+.035,y+s)
 else:q=(x+s-.035,y,x+s,y+s)
 box(q[0],q[1],.62,q[2],q[3],h,seat,.01)
 if face<2:
  for a in(x+.01,x+s-.045):box(a,q[1],.45,a+.035,q[3],h-.03,m)
 else:
  for b in(y+.01,y+s-.045):box(q[0],b,.45,q[2],b+.035,h-.03,m)
def plant(x,y,z,s=1.,pot='a9623f'):
 cyl(x,y,z,z+.24*s,.1*s,mat('pot',pot,.7),.14*s);g=[mat('leaf'+c,c,.5) for c in('2f5a2a','47733a','223f22')]
 for i in range(int(60*s)+16):
  a=R.uniform(0,6.28);r=R.uniform(.02,.3)*s;k=z+.3*s+R.uniform(0,.75)*s*(1-r/(.5*s))
  o=ball(x+math.cos(a)*r,y+math.sin(a)*r,k,R.uniform(.03,.065)*s,R.choice(g),.3);o.rotation_euler=(R.uniform(-.8,.8),R.uniform(-.8,.8),0)
def pendant(x,y,H,drop=.55,power=60,col='efe3c8',r=.2):
 cyl(x,y,H-drop,H,.006,mat('cord','202020',.6),seg=6);cyl(x,y,H-drop-.18,H-drop,r,mat('shade',col,.6,emit=1.1),r*.55);bulb(x,y,H-drop-.28,power)
def dome(x,y,H,power,r=.2):
 ball(x,y,H-.02,r,mat('dome','fff6e6',.4,emit=2.2),.42);bulb(x,y,H-.3,power,.16)
def panel(x,y,H,w,d,power):
 box(x,y,H-.012,x+w,y+d,H-.002,mat('led','ffffff',.5,emit=3.));lamp(x+w/2,y+d/2,H-.03,w,d,power)
def tv(x,y,z,w=1.15):
 b=mat('black','0b0c0e',.18);box(x,y-.05,z,x+w,y,z+w*.57,b,.006);box(x+.02,y-.053,z+.03,x+w-.02,y-.049,z+w*.57-.02,mat('screen','1b2634',.08))
def bed(x,y,w,l,m,cover,face=1):
 box(x,y,.06,x+w,y+l,.3,m,.01);box(x+.02,y+.02,.28,x+w-.02,y+l-.02,.5,mat('mattress','e9e6de',.9),.05)
 box(x-.02,y-.02,.32,x+w+.02,y+l*.68,.56,cover,.05);box(x-.03,y+l-.04,0,x+w+.03,y+l+.02,1.02,m,.02)
 for i in range(2 if w>1.2 else 1):box(x+.12+i*w*.48,y+l-.5,.5,x+.12+i*w*.48+min(.62,w*.42),y+l-.1,.68,mat('pillow','eee9df',.9),.07)
def radiator(x,y0,y1,z0=.12,z1=.72):
 m=mat('rad','e8e6df',.4)
 k=y0
 while k<y1:box(x-.07,k,z0,x-.01,k+.045,z1,m,.01);k+=.055
def kitchen_run(W,Z,front,top,tiles,x0=0.,x1=None,upper=True):
 x1=x1 or W;d=.6;y=Z-d;n=max(2,round((x1-x0)/.6));s=(x1-x0)/n;b=mat('splash','e3e0d8',.25,'tiles','d9d5ca',2.6);h=mat('grip','a7a59e',.3,metal=1.)
 box(x0,Z-.008,.9,x1,Z-.001,1.5,b);box(x0,y,.86,x1,Z,.9,top)
 for i in range(n):
  a=x0+i*s;box(a+.004,y+.02,.1,a+s-.004,Z,.855,front,.004);box(a+.08,y-.005,.78,a+s-.08,y+.01,.795,h)
  if upper and i!=n//2:box(a+.004,Z-.34,1.48,a+s-.004,Z,2.2,front,.004);box(a+.08,Z-.355,1.51,a+s-.08,Z-.34,1.525,h)
 k=n//2;a=x0+k*s;box(a+.02,y-.004,.14,a+s-.02,y+.02,.72,mat('oven','15171a',.15));box(a+.05,y+.06,.9,a+s-.05,Z-.06,.908,mat('hob','0c0d0f',.1))
 box(a+.05,Z-.45,1.55,a+s-.05,Z,1.68,mat('hood','b9bbbb',.35,metal=1.))
 cyl(a+s*.3,y+.2,.91,1.05,.1,mat('pan','8b1f1c',.3));cyl(x0+.35,Z-.2,.9,1.12,.05,mat('jar','d8c08a',.3));cyl(x0+.5,Z-.2,.9,1.06,.045,mat('jar2','5d7a4c',.3))
 box(x1-s*1.3,y+.1,.885,x1-s*.6,Z-.1,.903,mat('sink','c9cbcb',.25,metal=1.));cyl(x1-s*.95,Z-.1,.9,1.18,.013,mat('tap','c9cbcb',.15,metal=1.),seg=8)

def build(id,W,H,Z):
 oak=mat('oak','8a5c36',.4,'grain','a9774a');dark=mat('dark','3b2618',.4,'grain','54361f');white=mat('white','e9e7e1',.35);beech=mat('beech','c39a68',.45,'grain','d3ae7c')
 steel=mat('steel','b4b6b6',.35,metal=1.);black=mat('blk','17181a',.4)
 if id=='living_sofa':
  shell(W,H,Z,mat('wp','dccfb4',.85),mat('fl','8f6a45',.35,'planks','a37b52'))
  door(W-1.15,Z,glass=True);sofa(.35,Z-1.02,2.5,.95,mat('sofa','6e4a36',.9));picture(.9,Z,1.45,1.2,.7)
  box(.3,1.5,.003,3.2,Z-.9,.015,mat('rug','7d2f2a',.95,'pattern','c9a565',1.4));table(1.1,Z-2.0,1.05,.6,.44,dark);cyl(1.5,Z-1.7,.44,.56,.06,mat('vase','4d7f93',.3))
  shelfunit(W-.42,W,.5,2.3,1.95,4,dark,lambda z,s:books(.55,2.25,W-.03,z,s*.75,.24,'y'),'y');plant(.35,.7,0,1.1);dome(W/2,Z/2,H,260)
 elif id=='living_shelf':
  shell(W,H,Z,mat('wp','c7d0c4',.85),mat('fl','b28d5f',.35,'planks','c29c6c'))
  shelfunit(.25,2.75,Z-.4,Z,2.15,5,beech,lambda z,s:books(.3,2.7,Z-.38,z,s*.8,.24),'x');box(.95,Z-.44,.62,2.15,Z-.41,1.36,black);tv(1.0,Z-.42,.64,1.1)
  sofa(.05,1.0,2.3,.95,mat('sofa','7f8a94',.9),1);box(1.2,1.2,.003,3.6,3.5,.014,mat('rug','d8cdb6',.95,'net','8c7f6d',1.2));table(1.75,1.7,.7,1.1,.42,beech)
  door(W-1.1,Z);plant(W-.45,1.1,0,1.2,'e2ded4');pendant(W/2,Z*.48,H,.5,300,'f2ead6',.26);picture(1.3,0,1.35,.9,.6,'left')
 elif id=='living_dining':
  shell(W,H,Z,mat('wp','e4d6bd',.85),mat('fl','9a734c',.35,'planks','8a6440'))
  table(1.5,1.3,1.6,.9,.76,oak)
  for a in(1.7,2.5):chair(a,.8,oak,0);chair(a,2.3,oak,1)
  chair(1.0,1.5,oak,2);chair(3.2,1.5,oak,3);cyl(2.3,1.75,.76,.98,.07,mat('vase','c95a3a',.3),.1);plant(2.3,1.75,.9,.35)
  pendant(2.3,1.75,H,.7,210,'c9572f',.24);dome(W/2,Z-1.2,H,130)
  box(.0,Z-2.9,0,.48,Z-1.0,.85,dark,.01);cyl(.25,Z-2.4,.85,1.2,.04,steel);ball(.25,Z-2.4,1.28,.14,mat('sh','f4e3c0',.6,emit=1.5));tv(.0,Z,1.0,.01)
  sofa(1.2,Z-1.0,2.4,.92,mat('sofa','8c8168',.9));picture(1.7,Z,1.4,.6,.75);picture(2.5,Z,1.4,.6,.75);door(W-.98,Z,.8,2.05,'7a5434')
 elif id=='bedroom':
  shell(W,H,Z,mat('wp','d8c6b8',.85),mat('fl','a37e56',.4,'planks','b08a60'))
  bed(.75,Z-2.1,1.7,2.05,dark,mat('cover','6b7f8f',.9,'net','8fa1ad',1.6))
  for a in(.22,2.52):box(a,Z-.45,0,a+.46,Z-.03,.5,dark,.01);cyl(a+.23,Z-.24,.5,.68,.03,steel);cyl(a+.23,Z-.24,.68,.9,.13,mat('sh2','f3dfb8',.6,emit=2.),.09);bulb(a+.23,Z-.4,.95,16)
  picture(1.15,Z,1.5,.95,.6);box(W-.6,.5,0,W,2.3,2.2,white,.006)
  for k in(1.1,1.7):box(W-.606,k-.002,.05,W-.598,k+.002,2.15,black)
  dome(W/2-.2,Z/2,H,190);box(.5,.8,.003,2.9,2.0,.02,mat('rug','b8a88f',.95,'pattern','e3d9c4',1.2))
 elif id=='bedroom_kids':
  shell(W,H,Z,mat('wp','b9d0d6',.85),mat('fl','c19a68',.4,'planks','b18a58'))
  bed(.06,Z-2.1,.95,2.0,white,mat('cover','d9574a',.9,'check','f0e2c4',4.));table(W-1.35,Z-.65,1.3,.6,.74,beech);chair(W-1.0,Z-1.2,mat('ch','3f7fb0',.5),0)
  shelfunit(W-1.35,W-.05,Z-.27,Z,.9,2,white,lambda z,s:books(W-1.3,W-.1,Z-.25,z,s*.75),'x',z0=0) if False else None
  box(W-1.35,Z-.25,1.4,W-.05,Z,1.43,white);books(W-1.3,W-.1,Z-.24,1.43,.25);box(W-.95,Z-.4,.74,W-.45,Z-.36,1.08,black)
  for i in range(9):ball(R.uniform(1.2,2.6),R.uniform(.9,2.4),.08,R.uniform(.05,.1),mat('toy',R.choice(GOODS),.5))
  box(1.05,.9,.003,2.7,2.5,.02,mat('rug','5a8f6a',.95,'check','7fae86',2.5));picture(.3,Z,1.4,.5,.7);picture(1.0,Z,1.5,.45,.45);box(0,.4,0,.5,1.5,1.9,white,.006);dome(W/2,Z/2,H,200)
 elif id=='kitchen':
  shell(W,H,Z,mat('wp','e8dfc8',.8),mat('fl','cfc8ba',.3,'tiles','c0b8a8'))
  kitchen_run(W,Z,mat('front','d9d2c2',.35),mat('top','4a443d',.3),None,0,W-.7);box(W-.68,Z-.66,0,W-.04,Z,1.85,mat('fridge','e6e7e6',.25),.02);box(W-.64,Z-.68,1.2,W-.61,Z-.65,1.6,steel)
  table(.3,1.0,1.1,.75,.75,beech);chair(.5,.5,beech,0);chair(1.45,1.15,beech,3);chair(.5,1.8,beech,1);cyl(.85,1.4,.75,.82,.14,mat('bowl','d7d2c4',.3),.18)
  for i in range(4):ball(.8+.06*i,1.38+.04*(i%2),.86,.045,mat('apple','b8322a',.35))
  dome(W/2,Z/2,H,230)
 elif id=='kitchen_table':
  shell(W,H,Z,mat('wp','d3d9c6',.8),mat('fl','a8916f',.35,'tiles','9b8462'))
  kitchen_run(W,Z,mat('front','6d7f63',.4),mat('top','b48a5a',.4,'grain','c89d6b'),None,0,W-1.2);door(W-1.0,Z,.85,2.05,'e9e4d8',True)
  table(1.2,1.3,1.5,.85,.75,oak);[chair(a,.8,oak,0,mat('seat','a3352e',.8)) for a in(1.4,2.1)];[chair(a,2.25,oak,1,mat('seat','a3352e',.8)) for a in(1.4,2.1)]
  pendant(1.95,1.72,H,.65,230,'e9e2cf',.24);dome(W/2,Z-1.0,H,90);box(0,.7,0,.42,1.9,.9,white,.01);cyl(.2,1.3,.9,1.2,.07,mat('j','6f8f9a',.3))
 elif id=='stairwell':
  shell(W,H,Z,mat('wp','d6d2c4',.8),mat('fl','8f8c86',.45,'net','a5a29b',7.),skirt=False)
  t=mat('step','a09d96',.5,'net','8d8a84',8.);n=9
  for i in range(n):box(.1,1.2+i*.29,i*.167,1.4,1.2+(i+1)*.29,(i+1)*.167,t);
  for i in range(n):box(1.42,1.3+i*.29,(i+1)*.167,1.445,1.325+i*.29,(i+1)*.167+.86,black)
  o=box(1.41,1.25,0,1.46,1.25+math.hypot(n*.29,n*.167),.05,mat('rail','6a3f22',.4));o.location=(1.435,1.25+n*.29/2,n*.167/2+.98);o.rotation_euler=(math.atan2(.167,.29),0,0)
  for i in range(n):box(1.55,1.2+(n-1-i)*.29,1.5+i*.167,2.9,1.2+(n-i)*.29,1.5+(i+1)*.167,t)
  box(0,1.2+n*.29,1.38,W,Z,1.503,t);box(0,0,.0,.012,Z,1.35,mat('dado','7f8f86',.45));box(W-.012,0,0,W,Z,1.35,mat('dado','7f8f86',.45))
  for i in range(8):box(W-.09,.35+(i%4)*.2,1.1+(i//4)*.32,W-.013,.53+(i%4)*.2,1.4+(i//4)*.32,mat('mail','9aa3a6',.4,metal=.0),.004)
  dome(W/2,.8,H,150);dome(W/2,Z-.6,H,120)
 elif id=='office':
  shell(W,H,Z,mat('wp','dfe0dc',.8),mat('fl','6d7378',.9,'pattern','5f656b',9.),mat('cl','e9e9e6',.9,'tiles','e2e2de',.66))
  for x in(.3,2.7):
   for y in(1.2,3.1):
    table(x,y,1.6,.75,.74,white,steel);box(x+.5,y+.2,.78,x+1.1,y+.24,1.16,black,.005);box(x+.72,y+.24,.74,x+.88,y+.32,.9,black);box(x+.55,y+.42,.74,x+1.05,y+.56,.76,black)
    chair(x+.55,y+.85,black,1,mat('seat','2f4a66',.9),1.05);box(x+1.25,y+.1,.74,x+1.47,y+.4,.76+R.uniform(.02,.12),mat('paper','eeece6',.8))
  shelfunit(.1,2.4,Z-.42,Z,2.0,5,white,lambda z,s:books(.15,2.35,Z-.4,z,s*.85,.28),'x');door(W-1.3,Z,.9,2.1,'c8c3b6')
  for x in(.8,3.0):
   for y in(1.0,3.4):panel(x,y,H,1.2,.3,60)
  plant(W-.4,Z-1.6,0,1.3,'d9d9d6')
 elif id=='office_meeting':
  shell(W,H,Z,mat('wp','d5dbdf',.8),mat('fl','8b7f70',.9,'pattern','7d7264',8.))
  box(1.0,1.2,.71,3.5,2.9,.75,oak,.01);box(1.9,1.8,0,2.6,2.3,.71,dark);m=mat('seat','23282d',.8)
  for a in(1.1,1.85,2.6):chair(a,.65,steel,0,m,1.);chair(a,3.05,steel,1,m,1.)
  tv(1.4,Z,1.0,1.7);box(.0,1.0,.9,.02,3.4,1.9,mat('board','f2f3f3',.15));shelfunit(W-.4,W,2.8,4.6,1.1,2,oak,lambda z,s:books(2.85,4.55,W-.03,z,s*.75,.26,'y'),'y')
  panel(.8,1.7,H,3.,.25,150);panel(.8,3.4,H,3.,.25,110);plant(.4,Z-.5,0,1.4)
 elif id=='classroom':
  shell(W,H,Z,mat('wp','dcd9c4',.8),mat('fl','8a6d4a',.45,'planks','97784f'));box(0,0,0,.014,Z,1.3,mat('dado','9db09a',.5));box(W-.014,0,0,W,Z,1.3,mat('dado','9db09a',.5))
  box(1.5,Z-.04,.95,4.9,Z,2.15,mat('chalk','234a3a',.6));box(1.44,Z-.05,.9,4.96,Z-.02,.95,oak);box(2.4,Z-.045,1.55,3.6,Z-.041,1.57,mat('ch','c9d4cc',.9));box(2.4,Z-.045,1.75,3.2,Z-.041,1.77,mat('ch','c9d4cc',.9))
  for x in(.5,2.5,4.5):
   for y in(1.0,2.5,4.0):table(x,y,1.25,.5,.72,beech,mat('leg','4a6f5c',.5));chair(x+.12,y-.5,mat('leg','4a6f5c',.5),0,beech,.8);chair(x+.72,y-.5,mat('leg','4a6f5c',.5),0,beech,.8)
  table(W-2.0,Z-1.3,1.4,.6,.76,oak);picture(W-1.3,Z,1.4,.9,.7);picture(.2,Z,1.3,.9,1.1)
  for x in(1.4,4.2):
   for y in(1.2,4.4):panel(x,y,H,.25,1.4,120)
 elif id=='cafe':
  shell(W,H,Z,mat('wp','a9835c',.8),mat('fl','6b4a30',.4,'planks','5c3e27'),mat('cl','cfc4b2',.9));w=mat('dark2','35241a',.5,'grain','4a3322')
  box(.3,Z-1.6,0,4.2,Z-1.05,1.1,w,.01);box(.25,Z-1.65,1.1,4.25,Z-1.0,1.15,mat('bar','c7b9a4',.2))
  shelfunit(.3,4.2,Z-.35,Z,2.4,5,w,lambda z,s:goods(.35,4.15,Z-.3,Z-.12,z,s*.8),'x',z0=.95)
  box(1.2,Z-1.5,1.15,1.95,Z-1.1,1.6,steel,.02);cyl(2.6,Z-1.35,1.15,1.4,.09,mat('gl','b9c4c4',.1))
  for x,y in((.6,1.0),(2.6,1.1),(4.5,1.0),(.6,3.2),(2.7,3.5),(4.6,3.3)):
   cyl(x+.35,y+.35,0,.72,.03,black);cyl(x+.35,y+.35,.72,.75,.36,oak,seg=32);cyl(x+.35,y+.35,0,.02,.22,black);cyl(x+.3,y+.4,.75,.83,.04,white,.05)
   chair(x+.14,y-.42,black,0,mat('st','8a3b2c',.7),.85);chair(x+.14,y+.72,black,1,mat('st','8a3b2c',.7),.85)
  for x in(1.0,3.0,5.0):
   for y in(1.6,3.9):pendant(x,y,H,.8,95,'2a2623',.17)
  for i in range(4):bulb(.8+i*.95,Z-1.5,2.4,22)
  picture(W-1.4,Z,1.2,1.1,.8);door(W-1.2,Z,.9,2.05,'5a3a24') if False else None
 elif id=='bakery':
  shell(W,H,Z,mat('wp','ead9b6',.8),mat('fl','bda98a',.35,'tiles','ad9878'))
  g=mat('glass','cfe0df',.05);bread=[mat('br'+c,c,.7) for c in('b9763a','a4612c','cf9550','8f5226')]
  box(.4,Z-2.5,0,3.8,Z-1.9,.8,mat('base','8a5a34',.4,'grain','a16c40'));box(.4,Z-2.5,.8,3.8,Z-1.9,.83,white);box(.4,Z-2.45,1.28,3.8,Z-1.9,1.3,steel)
  for i in range(26):
   a=.5+R.uniform(0,3.2);b=Z-2.4+R.uniform(0,.35);o=box(a,b,.84,a+.16,b+.09,.92,R.choice(bread),.04,R.uniform(-.4,.4))
  shelfunit(.4,3.9,Z-.45,Z,2.35,4,beech,lambda z,s:[box(.5+i*.24,Z-.42,z,.5+i*.24+.2,Z-.1,z+.14,R.choice(bread),.05) for i in range(14)],'x',z0=.7)
  box(3.4,Z-2.3,.83,3.7,Z-2.0,1.15,black);box(0,1.0,0,.55,2.4,1.9,mat('cool','dfe6e8',.3),.01);goods(1.05,2.35,.56,.5,.4,.3,'y') if False else None
  for x in(1.0,2.4,3.8):pendant(x,Z-2.2,H,.75,110,'f0c25a',.16)
  panel(.8,1.2,H,3.2,.2,130);box(1.0,Z-.02,2.55,3.3,Z-.0,2.95,mat('sg','8f2f24',.5));picture(4.1,Z,1.3,.7,1.0)
 elif id=='pharmacy':
  shell(W,H,Z,mat('wp','eef0ec',.7),mat('fl','d8dad6',.2,'tiles','ccd0cc'),mat('cl','f0f0ee',.9))
  box(1.0,Z-2.2,0,4.6,Z-1.6,1.0,white,.02);box(1.0,Z-2.21,.3,4.6,Z-2.2,.42,mat('gr','2f8f5a',.4));box(2.0,Z-2.0,1.0,2.4,Z-1.95,1.35,black);box(3.5,Z-2.0,1.0,3.9,Z-1.95,1.35,black)
  shelfunit(.2,5.3,Z-.35,Z,2.5,7,white,lambda z,s:goods(.25,5.25,Z-.32,Z-.12,z,s*.72),'x',z0=.5)
  shelfunit(0,.35,.8,3.6,2.1,6,white,lambda z,s:goods(.85,3.55,.05,.33,z,s*.75,'y'),'y');shelfunit(W-.35,W,.8,3.6,2.1,6,white,lambda z,s:goods(.85,3.55,W-.33,W-.05,z,s*.75,'y'),'y')
  for x in(.7,2.4,4.1):
   for y in(1.0,3.4):panel(x,y,H,.7,.7,90)
  box(2.2,Z-.02,2.62,3.3,Z,3.0,mat('sg','2f9f62',.5,emit=.6))
 elif id=='grocery':
  shell(W,H,Z,mat('wp','e6e4da',.75),mat('fl','c9c6bc',.25,'tiles','bdbab0'),mat('cl','dcdcd8',.9));g=mat('gond','cfd2d3',.4)
  for x in(1.55,3.75):shelfunit(x,x+.7,2.0,7.0,1.65,5,g,None,'y');[goods(2.05,6.95,x+.02,x+.32,.12+i*.306,.24,'y') or goods(2.05,6.95,x+.38,x+.68,.12+i*.306,.24,'y') for i in range(5)];goods(x+.03,x+.67,1.86,1.98,.3,.3) if False else None
  for x in(1.55,3.75):shelfunit(x,x+.7,1.6,2.0,1.65,5,g,lambda z,s,x=x:goods(x+.03,x+.67,1.63,1.9,z,s*.75),'x')
  shelfunit(0,.42,1.0,8.0,2.1,6,g,lambda z,s:goods(1.05,7.95,.05,.4,z,s*.78,'y'),'y');box(W-.75,1.2,0,W,8.,2.0,mat('fr','d5dde0',.3),.01)
  for i in range(6):box(W-.76,1.3+i*1.1,.25,W-.75,2.3+i*1.1,1.8,mat('fg','2b3a40',.08));goods(1.32+i*1.1,2.28+i*1.1,W-.775,W-.765,.4,.35,'y');goods(1.32+i*1.1,2.28+i*1.1,W-.775,W-.765,.9,.35,'y');goods(1.32+i*1.1,2.28+i*1.1,W-.775,W-.765,1.35,.35,'y')
  shelfunit(.6,5.0,Z-.4,Z,2.2,5,g,lambda z,s:goods(.65,4.95,Z-.37,Z-.1,z,s*.8),'x')
  for x in(1.0,2.95,4.9):
   for y in(1.0,3.4,5.8):panel(x-.06,y,H,.12,1.8,75)
 elif id=='boutique':
  shell(W,H,Z,mat('wp','ddd3c6',.8),mat('fl','a58a68',.3,'planks','b39773'),mat('cl','e9e5dd',.9))
  def rack(x0,x1,y0,y1,axis):
   n=22
   for i in range(n):
    t=i/n;c=mat('cl',R.choice(CLOTH+GOODS+['e8dccb','222428','cdb9a3']),.9);l=R.uniform(.55,.95)
    if axis=='y':b=y0+(y1-y0)*t;box(x0,b,1.62-l,x1,b+.045,1.62,c,.012)
    else:b=x0+(x1-x0)*t;box(b,y0,1.62-l,b+.045,y1,1.62,c,.012)
   if axis=='y':cyl((x0+x1)/2,(y0+y1)/2,1.65-(y1-y0)/2,1.65+(y1-y0)/2,.012,steel,tilt=(math.pi/2,0,0),seg=8)
   else:cyl((x0+x1)/2,(y0+y1)/2,1.65-(x1-x0)/2,1.65+(x1-x0)/2,.012,steel,tilt=(0,math.pi/2,0),seg=8)
  rack(.08,.5,1.2,3.4,'y');rack(.08,.5,3.8,6.2,'y');rack(W-.5,W-.08,1.2,3.4,'y');rack(W-.5,W-.08,3.8,6.2,'y');rack(1.2,3.6,Z-.55,Z-.15,'x')
  for z in(1.9,2.25):box(0,1.1,z,.4,6.3,z+.03,white);box(W-.4,1.1,z,W,6.3,z+.03,white)
  table(1.8,2.6,1.4,.8,.8,beech);[box(1.9+i*.3,2.75+.3*(j%2),.8,2.14+i*.3,3.0+.3*(j%2),.8+R.uniform(.05,.16),mat('fold',R.choice(CLOTH+GOODS),.9),.015) for i in range(4) for j in range(2)]
  for x in(1.1,3.7):
   s=mat('skin','d8c4b0',.5);c=mat('dress',R.choice(['a83a4a','2f4a6f','d9c7a0','3b3b3d']),.85);cyl(x,1.0,.0,.02,.18,steel);cyl(x,1.0,.02,.85,.012,steel,seg=8);cyl(x,1.0,.45,1.1,.24,c,.13);cyl(x,1.0,1.1,1.45,.13,c,.17);cyl(x,1.0,1.45,1.56,.05,s);ball(x,1.0,1.66,.1,s,1.25)
  for x in(.9,2.5,4.1):
   for y in(1.3,3.3,5.3):cyl(x,y,H-.12,H,.05,black);bulb(x,y,H-.2,42,.04)
 elif id=='bank':
  shell(W,H,Z,mat('wp','d9dde0',.7),mat('fl','a8a59f',.18,'tiles','9d9a94',.6),mat('cl','ececea',.9,'tiles','e4e4e1',.66));bl=mat('corp','1f4f8a',.4)
  box(.6,Z-2.0,0,5.2,Z-1.4,1.1,white,.01);box(.6,Z-2.02,.0,5.2,Z-2.0,1.02,bl);box(0,Z-.02,2.3,W,Z,3.0,bl)
  for x in(1.7,3.3,4.9):box(x,Z-2.0,1.1,x+.02,Z-1.4,1.9,mat('gl','c4d4d6',.1))
  for x in(.9,2.4,4.0):box(x,Z-1.75,1.1,x+.45,Z-1.7,1.45,black);chair(x,Z-1.2,black,1,bl,1.1)
  for i in range(4):chair(.1,1.2+i*.5,steel,2,bl,.85)
  table(W-1.9,1.4,1.4,.8,.75,white,steel);chair(W-1.5,.9,steel,0,bl);chair(W-1.4,2.3,steel,1,bl);box(W-.5,3.6,0,W-.02,4.3,1.8,bl,.02);box(W-.505,3.7,1.0,W-.5,4.2,1.45,mat('scr','9fc4e0',.2,emit=.8));plant(.4,Z-2.6,0,1.4,'e8e8e6')
  for x in(.9,2.7,4.5):
   for y in(.9,3.0,5.1):panel(x,y,H,.6,.6,75)
 elif id=='workshop':
  shell(W,H,Z,mat('wp','bdb9ae',.9),mat('fl','77736c',.6,'pattern','68645d',1.5),mat('cl','a8a69f',.9),skirt=False);red=mat('tool','a32a22',.35)
  shelfunit(.1,2.6,Z-.5,Z,2.4,4,mat('rack','5a6a78',.5),lambda z,s:goods(.15,2.55,Z-.45,Z-.1,z,s*.7),'x');box(3.0,Z-.7,.85,5.8,Z,.92,oak);[box(a,Z-.65,0,a+.08,Z-.05,.85,steel) for a in(3.05,5.7)]
  box(3.0,Z-.03,1.2,5.8,Z,2.2,mat('peg','8f8a7c',.8));[box(3.15+i*.2,Z-.06,1.35+R.uniform(0,.3),3.19+i*.2,Z-.03,1.9,mat('t',R.choice(['c63a2f','23272c','b9bbbb','e0a42c']),.4)) for i in range(13)]
  box(.2,2.2,0,1.0,2.8,1.0,red,.02);[box(.19,2.205+0,.15+i*.2,.2,2.795,.17+i*.2,black) for i in range(4)]
  for i in range(5):cyl(W-.5,1.3+i*.02,i*.2,.19+i*.2,.31,black,seg=28)
  for i in range(4):cyl(W-.5,2.2,i*.2,.19+i*.2,.31,black,seg=28)
  box(2.2,2.6,.35,3.9,5.8,.95,mat('car','8c9aa3',.25),.18);box(2.35,3.2,.9,3.75,5.2,1.42,mat('cw','20262b',.1),.22)
  for a in(2.2,3.7):
   for b in(3.2,5.2):cyl(a+.1,b,-.09,.11,.31,black,seg=24,tilt=(0,math.pi/2,0)).location.z=.31
  for x in(1.5,4.5):
   for y in(1.5,4.6):panel(x-.07,y,H,.14,1.5,170)
 elif id=='hairdresser':
  shell(W,H,Z,mat('wp','e2d2cc',.8),mat('fl','4b4a4c',.25,'tiles','57565a'));mi=mat('mirror','dfe6e6',.03,metal=1.)
  for i in range(3):
   y=1.2+i*1.5;box(.0,y,.85,.35,y+1.0,.89,white);box(.0,y+.1,1.0,.02,y+.9,2.0,mi);box(0,y+.06,2.0,.05,y+.94,2.06,mat('ml','fff3dd',.5,emit=2.5));cyl(1.05,y+.5,0,.45,.05,steel);cyl(1.05,y+.5,0,.03,.26,steel);box(.8,y+.25,.45,1.3,y+.75,.58,black,.05);box(1.24,y+.25,.55,1.34,y+.75,1.1,black,.04);goods(y+.1,y+.9,.05,.16,.89,.2,'y');bulb(.4,y+.5,2.1,26)
  sofa(2.2,Z-.9,1.8,.8,mat('so','7a2f45',.8));picture(2.5,Z,1.4,1.1,.8);shelfunit(W-.3,W,1.4,3.4,2.0,6,white,lambda z,s:goods(1.45,3.35,W-.28,W-.08,z,s*.7,'y'),'y');table(3.6,.9,.9,.5,.9,white);plant(W-.5,Z-.5,0,1.2)
  for x in(1.6,3.4):
   for y in(1.0,3.4):panel(x,y,H,.6,.6,85)
 elif id=='empty':
  shell(W,H,Z,mat('wp','cfc9bd',.9),mat('fl','8f8a80',.7,'pattern','827d73',1.2));door(W-1.5,Z);box(.4,Z-1.2,0,1.5,Z-.4,.7,mat('cb','a88a62',.9),.0,.2);box(.6,Z-1.1,.7,1.3,Z-.5,1.1,mat('cb','b0926a',.9),.0,-.1);cyl(2.4,Z-.4,0,1.6,.02,oak,tilt=(.25,0,0),seg=8)
  box(2.0,2.0,0,2.6,2.6,.42,mat('cb','a88a62',.9),0,.5);cyl(W/2,Z/2,H-.4,H,.005,black,seg=6);ball(W/2,Z/2,H-.45,.05,mat('bu','fff0d8',.4,emit=8.));bulb(W/2,Z/2,H-.6,260,.05)

scene=bpy.context.scene
def clear():
 bpy.ops.wm.read_factory_settings(use_empty=True);mats.clear()
def setup(W,H,Z):
 s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=SPP;s.cycles.use_denoising=True;s.cycles.max_bounces=7;s.cycles.diffuse_bounces=5
 s.render.threads_mode='FIXED';s.render.threads=6;s.render.use_persistent_data=False
 w=bpy.data.worlds.new('w');s.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(0,0,0,1)
 c=bpy.data.cameras.new('c');o=bpy.data.objects.new('c',c);bpy.context.collection.objects.link(o);s.camera=o
 D=W;o.location=(W/2,-D,H/2);o.rotation_euler=(math.pi/2,0,0);c.sensor_fit='HORIZONTAL';c.angle=2*math.atan(.5*W/D);c.clip_start=.05;c.clip_end=60
 s.render.resolution_x=768;s.render.resolution_y=round(768*H/W);s.render.resolution_percentage=100
 s.render.image_settings.file_format='PNG'
table_=[]
for n,(id,W,H,Z,use) in enumerate(ROOMS):
 table_.append(dict(id=id,w=W,h=H,z=Z,use=use))
 if ONLY and id not in ONLY:continue
 clear();R.seed(n*77+5);build(id,W,H,Z);setup(W,H,Z);s=bpy.context.scene
 s.view_settings.view_transform='Standard';s.view_settings.look='None';s.view_settings.exposure=-1.7;s.render.image_settings.color_depth='16';s.render.image_settings.color_mode='RGB'
 s.render.filepath=os.path.abspath(f'{OUT}/{n:02d}-{id}.png');bpy.ops.render.render(write_still=True)
 # Second pass: every surface shows its distance from the window.
 m=bpy.data.materials.new('z');m.use_nodes=True;nt=m.node_tree;nt.nodes.clear();g=nt.nodes.new('ShaderNodeNewGeometry');sp=nt.nodes.new('ShaderNodeSeparateXYZ');d=nt.nodes.new('ShaderNodeMath');d.operation='DIVIDE';d.inputs[1].default_value=Z
 e=nt.nodes.new('ShaderNodeEmission');o=nt.nodes.new('ShaderNodeOutputMaterial');nt.links.new(g.outputs['Position'],sp.inputs[0]);nt.links.new(sp.outputs['Y'],d.inputs[0]);nt.links.new(d.outputs[0],e.inputs['Strength']);nt.links.new(e.outputs[0],o.inputs['Surface'])
 bpy.context.view_layer.material_override=m;s.view_settings.view_transform='Raw';s.view_settings.exposure=0;s.cycles.samples=1;s.cycles.use_denoising=False;s.cycles.pixel_filter_type='BOX';s.cycles.filter_width=.01
 for l in bpy.data.lights:l.energy=0
 s.render.image_settings.color_mode='BW';s.render.filepath=os.path.abspath(f'{OUT}/{n:02d}-{id}-z.png');bpy.ops.render.render(write_still=True)
 print('ROOM',n,id,flush=True)
json.dump(table_,open(f'{OUT}/rooms.json','w'),indent=1)
