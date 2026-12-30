"""Blender 4.5, run with --background --factory-startup --python gater-blender.py.
Reconstruction from the proportions in RTV Zivinice photo 20220614_113459.
The back, fasteners and machinery within the frame are inferred details.
Model coordinates in metres, +Y up, +Z front. C maps them to Blender Z up.
"""
from pathlib import Path
from math import pi, cos, sin
from mathutils import Vector, Matrix
import bpy, bmesh, json

root=Path(__file__).resolve().parent
assets=root.parent/'Assets'/'Gater'
assets.mkdir(exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
C=Matrix.Rotation(pi/2,4,'X')
templates=[]
instances=[]
def template(name,mesh):
    mesh.calc_loop_triangles()
    arrays=([round(c*10000) for v in mesh.vertices for c in v.co],
            [k for t in mesh.loop_triangles for k in t.vertices])
    templates.append(arrays)
    mesh.name=name
    return mesh,len(templates)-1

def primitive(sides=0,rim=0):
    bm=bmesh.new()
    if sides:
        bmesh.ops.create_cone(bm,cap_ends=True,cap_tris=False,segments=sides,radius1=.5,radius2=.5,depth=1)
    else:
        bmesh.ops.create_cube(bm,size=1)
    if rim:
        borders=[e for e in bm.edges if abs((e.verts[0].co-e.verts[1].co).z)<.01 or not sides]
        bmesh.ops.bevel(bm,geom=borders,offset=rim,segments=1,affect='EDGES')
    mesh=bpy.data.meshes.new('Casting')
    bm.to_mesh(mesh)
    bm.free()
    return template('Casting',mesh)

def wheel(name,profile,n=48):
    verts=[]
    faces=[]
    for i in range(n):
        a=2*pi*i/n
        for j,(u,r) in enumerate(profile):
            verts.append((u,r*cos(a),r*sin(a)))
            m=len(profile)
            k=i*m+j
            h=i*m+(j+1)%m
            faces.append([k,(k+m)%(n*m),(h+m)%(n*m),h])
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(verts,[],faces)
    mesh.update()
    return template(name,mesh)

cube=primitive()
cast=primitive(0,.035)
axle=primitive(20,.042)
pin=primitive(10)
nut=primitive(6)
rim=wheel('Turned flywheel', [(-.116,.672),(-.116,.741),(-.103,.755),(.103,.755),(.116,.741),(.116,.672),(.082,.651),(.047,.651),(.038,.622),(-.038,.622),(-.047,.651),(-.082,.651)])
flange=wheel('Rim lip',[(-.005,.738),(-.005,.747),(.005,.747),(.005,.738)])
handle=wheel('Feed wheel',[(-.019,.244),(-.019,.275),(.019,.275),(.019,.244)],32)

def support():
    # The iron feet sweep in toward the vertical rails, an I section with
    # two flanges and a recessed web, mirrored in pairs about the shaft.
    vertices=[]
    faces=[]
    section=[(-.13,-.105),(.13,-.105),(.13,-.072),(.045,-.072),(.045,.072),(.13,.072),(.13,.105),(-.13,.105),(-.13,.072),(-.045,.072),(-.045,-.072),(-.13,-.072)]
    for i in range(11):
        t=i/10
        y=1.51+1.465*t
        z=.68-.415*(3*t*t-2*t*t*t)
        for j,(dx,dz) in enumerate(section):
            k=len(vertices)
            vertices.append((dx*(1+.24*(1-t)**4),y,z+dz))
            if i:
                h=i*12+(j+1)%12
                faces.append((k-12,k,h,h-12))
    faces.append(list(range(12)))
    faces.append(list(range(131,119,-1)))
    mesh=bpy.data.meshes.new('Sweep')
    mesh.from_pydata(vertices,[],faces)
    mesh.update()
    return template('Arched feet',mesh)
foot=support()
def material(name,color,metallic=.56,rough=.52):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    m.diffuse_color=tuple(((color>>i & 255)/255)**2.2 for i in (16,8,0))+(1,)
    nodes=m.node_tree.nodes
    links=m.node_tree.links
    b=nodes.get('Principled BSDF')
    b.inputs['Base Color'].default_value=m.diffuse_color
    b.inputs['Metallic'].default_value=metallic
    b.inputs['Roughness'].default_value=rough
    coord=nodes.new('ShaderNodeTexCoord')
    coord.location=(-780,0)
    n=nodes.new('ShaderNodeTexNoise')
    n.location=(-580,0)
    n.inputs['Scale'].default_value=38
    n.inputs['Detail'].default_value=6
    links.new(coord.outputs['Object'],n.inputs['Vector'])
    bump=nodes.new('ShaderNodeBump')
    bump.location=(-300,0)
    bump.inputs['Distance'].default_value=.003
    bump.inputs['Strength'].default_value=.28
    links.new(n.outputs['Fac'],bump.inputs['Height'])
    links.new(bump.outputs['Normal'],b.inputs['Normal'])
    return m,color

dark=material('Black iron',0x393c40)
grey=material('Weathered castings',0x54595c)
trim=material('Edge wear',0x878481,.69,.38)
oil=material('Oiled journals',0x272527,.61,.32)
steel=material('Machined steel',0x93928d,.78,.34)
rust=material('Oxidized bolt',0x765848,.24,.7)
concrete=material('White concrete',0xd6d3ca,0,.89)
pale=material('White treads',0xe9e6dd,0,.91)
grout=material('Joint',0x696661,0,.97)
def part(mesh,m,pos,scale,rotation=None,fine=False):
    obj=bpy.data.objects.new(section,mesh[0])
    layer.objects.link(obj)
    if not obj.data.materials: obj.data.materials.append(m[0])
    obj.material_slots[0].link='OBJECT'
    obj.material_slots[0].material=m[0]
    rot=rotation or Matrix.Identity(4)
    obj.matrix_world=C@Matrix.Translation(Vector(pos))@rot@Matrix.Diagonal((*scale,1))
    q=rot.to_quaternion()
    instances.append([mesh[1],m[1],2 if m in (pale,grout,concrete) else int(fine),*[round(v*10000) for v in (*pos,*scale,q.x,q.y,q.z,q.w)]])
def group(s):
    global layer,section
    section=s
    layer=bpy.data.collections.new(s)
    bpy.context.scene.collection.children.link(layer)
def box(m,x,y,z,w,h,d,fine=False,ang=0):
    part(cast if min(w,h,d)>.045 else cube,m,(x,y,z),(w,h,d),Matrix.Rotation(ang,4,'Z'),fine)
def bar(m,a,b,w,shape=pin,fine=False):
    a,b=Vector(a),Vector(b)
    v=b-a
    part(shape,m,(a+b)*.5,(w,w,v.length),v.to_track_quat('Z','Y').to_matrix().to_4x4(),fine)

group('01. Concrete dais')
for j in range(3):
    # Drone 419 s against the surveyed fence: the lowest step is 7.2 m square.
    w,d=7.2-.88*j,7.2-.94*j
    box(concrete,0,.0735+j*.147,0,w-.054,.145,d-.054)
    box(pale,0,.139+j*.147,0,w,.049,d)
    for s in (-1,1):
        for k in range(-2,3):
            box(grout,k*w*.19,.14+j*.147,s*(d/2-.107),.007,.05,.214)
            box(grout,s*(w/2-.107),.14+j*.147,k*d*.19,.214,.05,.007)
box(concrete,0,.802,0,2.79,.74,1.97)
box(grout,0,1.146,0,2.811,.035,1.982)
box(pale,0,1.197,0,2.86,.083,2.03)
box(dark,0,1.254,0,2.51,.044,1.829)
group('02. Flywheels, bearing blocks and shaft')
def pt(x,r,a,y=1.989):return (x,y+r*cos(a),r*sin(a))
bar(steel,(-1.55,1.989,0),(1.55,1.989,0),.18,axle)
for s in (-1,1):
    x=s*1.122
    part(rim,grey,(x,1.989,0),(1,1,1))
    for edge in (-.112,.112):
        part(flange,trim,(x+edge,1.989,0),(1,1,1),fine=True)
    for j in range(6):
        a=2*pi*j/6
        bar(grey,pt(x,.12,a),pt(x,.67,a),.097,cast)
        bar(trim,pt(x+s*.05,.135,a),pt(x+s*.05,.63,a),.024,cube,True)
        bar(rust,pt(x+s*.159,.135,a),pt(x+s*.193,.135,a),.048,nut,True)
    bar(grey,pt(x-.167,0,0),pt(x+.167,0,0),.358,axle)
    bar(trim,pt(x+s*.17,0,0),pt(x+s*.211,0,0),.223,axle)
    bar(oil,pt(x+s*.216,0,0),pt(x+s*.297,0,0),.146,nut)
    for direction in (-1,1):
        z=.68*direction
        box(dark,s*.719,1.38,z,.432,.222,.415)
        box(grey,s*.719,1.5,z,.491,.068,.468)
        for i in (-1,1):
            xx=s*.719+i*.163
            bar(trim,(xx,1.526,z),(xx,1.574,z),.068,nut,True)
        part(foot,grey,(s*.719,0,0),(1,1,1),Matrix.Rotation(0 if direction>0 else pi,4,'Y'))
    box(grey,s*.72,1.981,0,.32,.521,.68)
    bar(oil,(s*.55,1.989,0),(s*.904,1.989,0),.408,axle)
    bar(trim,(s*.4,1.935,.11),(s*.4,3.82,.09),.091,axle)
    for y in (1.957,3.784):
        bar(dark,(s*.321,y,.11),(s*.489,y,.11),.241,axle)

group('03. Cast uprights and crossheads')
for s in (-1,1):
    x=.721*s
    box(grey,x,4.316,0,.232,3.38,.69)
    for side in (-1,1):
        box(dark,x,4.316,side*.361,.318,3.392,.073)
        box(trim,x-s*.122,4.47,side*.323,.025,2.933,.038,True)
        for k in range(11):
            y=2.816+.292*k
            bar(trim,(x,y,side*.397),(x,y,side*.428),.057,nut,True)
        bar(grey,(s*.585,2.844,side*.323),(-s*.585,3.31,side*.323),.082,cast)
    for z in (-.231,.231):
        bar(trim,(s*.9,3.39,z),(s*.9,5.637,z),.041,pin,True)
        for y in (3.434,4.71,5.632):box(dark,s*.893,y,z,.152,.103,.113)
    box(dark,x,5.979,0,.382,.119,.837)
for y in (2.734,3.105,3.458,4.438,5.426,5.934):
    box(grey,0,y,0,1.497,.152,.592)
    for s in (-1,1):box(trim,0,y+.064,s*.305,1.241,.022,.036,True)
group('04. Gang of saws and feed rolls')
for y in (3.668,4.677,5.603):
    bar(dark,(-1.02,y,0),(1.02,y,0),.21,axle)
    for j in range(-7,8):
        bar(trim if j%2 else grey,(j*.071-.026,y,0),(j*.071+.026,y,0),.249,pin,True)
for i in range(-5,6):
    x=i*.087
    box(steel,x,4.47,.16,.011,1.603,.092)
    for y in (3.828,5.152):box(grey,x,y,.158,.04,.109,.143,True)
    for j in range(14):box(trim,x,3.924+j*.084,.209,.013,.038,.028,True)
for s in [-1,1]:
    y=4.677
    x=s*1.05
    part(handle,dark,(x,y,0),(1,1,1))
    for j in range(5):
        a=j*pi*.4
        bar(grey,pt(x,0,a,y),pt(x,.25,a,y),.04,pin,True)
    bar(grey,(x,y,0),(x+s*.075,y,0),.123,axle)
    bar(trim,(x,y,.25),(x+s*.163,y,.25),.048,pin,True)
    # Feed chain races attached to upper side guides.
    for offset in (-.13,.13):
        bar(oil,(s*.973,3.668,offset),(s*.973,5.603,offset),.023,pin,True)
        for i in range(20):
            y=3.72+i*.095
            box(trim,s*.974,y,offset,.024,.042,.038,True)

scene=bpy.context.scene
scene.unit_settings.system='METRIC'
scene.world=bpy.data.worlds.new('Sky')
scene.world.color=(.33,.36,.44)
bpy.ops.object.camera_add(location=(4.1,-9.46,2.32))
cam=scene.camera=bpy.context.object
cam.rotation_euler=(Vector((0,0,2.983))-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.lens=46
for p,energy,size in [((4,-4,8),965,5),((-3,2,7),1470,4)]:
    bpy.ops.object.light_add(type='AREA',location=p)
    light=bpy.context.object
    light.rotation_euler=(Vector((0,0,3))-light.location).to_track_quat('-Z','Y').to_euler()
    light.data.energy=energy
    light.data.shape='DISK'
    light.data.size=size
scene.render.engine='CYCLES'
scene.cycles.samples=5
scene.render.resolution_percentage=100
scene.render.resolution_x=512
scene.render.resolution_y=600
scene.render.filepath=str(assets/'Gater.png')
bpy.ops.wm.save_as_mainfile(filepath=str(assets/'Gater.blend'))
with (root/'gater-parts.js').open('w',encoding='utf8',newline='\n') as out:
    out.write('// Generated by gater-blender.py. Mesh prototypes and metric transforms, 1:10000.\n')
    for key,rows in [('forms',templates),('placements',instances)]:
        out.write('export const '+key+'=[\n')
        for row in rows:out.write(json.dumps(row,separators=(',',':'))+',\n')
        out.write(']\n')
print('Exported',len(instances),'pieces')
bpy.ops.render.render(write_still=True)
