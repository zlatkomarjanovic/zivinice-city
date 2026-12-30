"""Unreal Editor 5.8 commandlet. Build an editable native city from the Blender triangle stream."""
import unreal as u
import math,json,struct,time
from pathlib import Path
from collections import defaultdict
P=Path(u.Paths.convert_relative_path_to_full(u.Paths.project_dir()))
A=P.parents[1]/'Assets'
D=json.loads((A/'world.json').read_text('utf8'))
E=u.EditorAssetLibrary
tools=u.AssetToolsHelpers.get_asset_tools()
ml=u.MaterialEditingLibrary
origin=u.Vector(0,0,0)
def spawn(kind,label,loc=origin,pitch=0,yaw=0):
    actor=u.get_editor_subsystem(u.EditorActorSubsystem).spawn_actor_from_class(kind,loc,u.Rotator(roll=0,pitch=pitch,yaw=yaw))
    assert actor,label
    actor.set_actor_label(label)
    return actor
world=u.EditorLoadingAndSavingUtils.new_blank_map(False)
assert world
spawn(u.DirectionalLight,'Sun',u.Vector(0,0,17000),-48,-33)
spawn(u.SkyAtmosphere,'Atmosphere')
sky=spawn(u.SkyLight,'Skylight',u.Vector(0,0,14000))
sky.get_component_by_class(u.SkyLightComponent).set_editor_property('real_time_capture',True)
spawn(u.ExponentialHeightFog,'Valley haze')
spawn(u.VolumetricCloud,'Cloud layer')
spawn(u.PlayerStart,'Oslobodjenja',u.Vector(15200,-28500,1040),0,-154)
spawn(u.CameraActor,'Islamski centar',u.Vector(15200,-28500,1000),22,-154)
for t,x,z,h,yaw,pitch,fov in D['flight']:
    iz=int(210+z/20);ix=int(210+x/20)
    eye=spawn(u.CameraActor,'Drone '+str(t),u.Vector(x*100,z*100,(D['grid'][iz][ix]+h)*100),math.degrees(pitch),math.degrees(yaw)-90)
    eye.get_component_by_class(u.CameraComponent).set_editor_property('field_of_view',math.degrees(2*math.atan(16/9*math.tan(math.radians(fov/2)))))
print('READY SKY',world)
def material(key):
    color,im=D['materials'][key]
    name='M_Z_'+key
    path='/Game/V04Garden/Surfaces/'+name
    if E.does_asset_exist(path):return E.load_asset(path)
    m=tools.create_asset(name,'/Game/V04Garden/Surfaces',u.Material,u.MaterialFactoryNew())
    m.set_editor_property('two_sided',True)
    def expr(cls,x,y):return ml.create_material_expression(m,cls,x,y)
    base=expr(u.MaterialExpressionConstant3Vector,-740,0)
    base.set_editor_property('constant',u.LinearColor(*[(int(color[j:j+2],16)/255)**2.2 for j in [0,2,4]],1))
    if im:
        tpath='/Game/V04Garden/Textures/T_'+im
        if not E.does_asset_exist(tpath):
            task=u.AssetImportTask()
            for k,v in dict(filename=str(A/(im+'.jpg')),destination_path='/Game/V04Garden/Textures',destination_name='T_'+im,automated=True,save=True,replace_existing=False).items():
                task.set_editor_property(k,v)
            tools.import_asset_tasks([task])
            tpath=task.get_editor_property('imported_object_paths')[0]
        tex=expr(u.MaterialExpressionTextureSample,-750,220)
        tex.set_editor_property('texture',E.load_asset(tpath))
        mul=expr(u.MaterialExpressionMultiply,-350,0)
        assert ml.connect_material_expressions(tex,'RGB',mul,'A')
        assert ml.connect_material_expressions(base,'',mul,'B')
        base=mul
    assert ml.connect_material_property(base,'',u.MaterialProperty.MP_BASE_COLOR)
    gloss=expr(u.MaterialExpressionConstant,-350,300)
    gloss.set_editor_property('r',.22 if key in ['glass','blueglass','skyglass','archGlass','crownMetal'] else .72)
    ml.connect_material_property(gloss,'',u.MaterialProperty.MP_ROUGHNESS)
    ml.recompile_material(m)
    assert E.save_loaded_asset(m,False)
    return m
def build(key,idx,rows):
    mat=material(key)
    name='SM_Z_'+key+'_'+str(idx)
    path='/Game/V04Garden/Blocks/'+name
    if E.does_asset_exist(path):
        mesh=E.load_asset(path)
        assert mesh and mesh.get_num_triangles(0)==len(rows)//3, 'Move previous generated Content to an archive and rerun'
        actor=spawn(u.StaticMeshActor,name)
        actor.static_mesh_component.set_static_mesh(mesh)
        return mesh
    buf=u.GeometryScriptSimpleMeshBuffers()
    buf.vertices=[u.Vector(x*.1,z*.1,y*.1) for x,y,z,a,b in rows]
    buf.uv0=[u.Vector2D(a/256,1-b/256) for x,y,z,a,b in rows]
    buf.triangles=[u.IntVector(i,i+1,i+2) for i in range(0,len(rows),3)]
    dyn=u.DynamicMesh()
    dyn.append_buffers_to_mesh(buf)
    dyn.set_per_face_normals()
    opt=u.GeometryScriptCreateNewStaticMeshAssetOptions()
    opt.enable_recompute_normals=False
    opt.enable_recompute_tangents=True
    opt.enable_collision=True
    opt.collision_mode=u.CollisionTraceFlag.CTF_USE_COMPLEX_AS_SIMPLE
    mesh,status=u.GeometryScript_NewAssetUtils.create_new_static_mesh_asset_from_mesh(dyn,path,opt)
    assert mesh,(key,status)
    mesh.set_material(0,mat)
    assert E.save_loaded_asset(mesh,False)
    actor=spawn(u.StaticMeshActor,name)
    c=actor.static_mesh_component
    c.set_static_mesh(mesh)
    assert c.static_mesh==mesh
    print('BLOCK',name,len(rows)//3)
    return mesh

# Keep each native asset small and group by Blender material.
parts=defaultdict(list)
templates=defaultdict(list)
offset=0
for key,count,template in D['parts']:
    (templates[template,key] if template else parts[key]).append((offset,count))
    offset+=count*16
assert (A/'mesh.bin').stat().st_size==offset
def height(x,z):
    u,v=x/20+210,z/20+210
    i,j=int(u),int(v)
    g=D['grid']
    return sum(g[j+b][i+a]*(1-abs(i+a-u))*(1-abs(j+b-v)) for a in range(2) for b in range(2))
def stream(f,entries):
    for start,n in entries:
        f.seek(start)
        yield from struct.iter_unpack('<iiihh',f.read(n*16))
def pack(key,rows):
    chunk=[]
    index=0
    for row in rows:
        chunk.append(row)
        if len(chunk)==90000:
            build(key,index,chunk)
            index+=1
            chunk=[]
    if chunk:build(key,index,chunk)
def scatter(f,name,entries):
    mesh=list(stream(f,entries))
    # Use the Blender canopy and street light templates close to the centre.
    for p in (D['trees'] if name.endswith('Tree') else D['props']):
        x,z=p[:2]
        if min(math.hypot(x-110,z+295),math.hypot(x+410,z+450),math.hypot(x+722,z+1272))>225:continue
        h=height(x,z)
        s=p[2] if len(p)>2 else 1
        for X,Y,Z,U,V in mesh:yield (1000*x+X*s,1000*h+Y*s,1000*z+Z*s,U,V)
with (A/'mesh.bin').open('rb') as f:
    for key,entries in parts.items():
        pack(key,stream(f,entries))
    for (name,key),entries in templates.items():
        if key in parts:
            alias='Prop'+key
            D['materials'][alias]=D['materials'][key]
        else:alias=key
        pack(alias,scatter(f,name,entries))
assert u.EditorLoadingAndSavingUtils.save_map(world,'/Game/V04Garden/Maps/Zivinice')
print('LEVEL SAVED')
