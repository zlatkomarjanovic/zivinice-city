"""Unreal 5.8 editor commandlet. Generate a separate level, never save the base city."""
from pathlib import Path
import json, struct, gc, math
import unreal as u
P=Path(u.Paths.convert_relative_path_to_full(u.Paths.project_dir()))
D=P/'Saved'/'District'
data=json.loads((D/'manifest.json').read_text('utf8'))
E=u.EditorAssetLibrary
tools=u.AssetToolsHelpers.get_asset_tools()
ml=u.MaterialEditingLibrary
root='/Game/District'
materials=root+'/Materials'
def asset(path):
    return E.load_asset(path) if E.does_asset_exist(path) else None
def image(name,file):
    path=materials+'/'+name
    if old:=asset(path):return old
    task=u.AssetImportTask()
    for k,v in dict(filename=str(file),destination_path=materials,destination_name=name,automated=True,save=True,replace_existing=False).items():
        task.set_editor_property(k,v)
    tools.import_asset_tasks([task])
    result=asset(path)
    assert result,path
    return result

def pavement(key):
    name='M_Centre_'+key
    if old:=asset(materials+'/'+name):return old
    m=tools.create_asset(name,materials,u.Material,u.MaterialFactoryNew())
    m.set_editor_property('two_sided',True)
    def node(cls,x,y):return ml.create_material_expression(m,cls,x,y)
    def link(a,out,b,port):assert ml.connect_material_expressions(a,out,b,port)
    def output(a,out,key):assert ml.connect_material_property(a,out,getattr(u.MaterialProperty,'MP_'+key))
    pos=node(u.MaterialExpressionWorldPosition,-1280,200)
    axes=[]
    size=352 if key=='Slabs' else 455
    for i,(x,y) in enumerate([(.944,-.33),(.33,.944)]):
        axis=node(u.MaterialExpressionConstant3Vector,-1320,420+i*215)
        axis.set_editor_property('constant',u.LinearColor(x/size,y/size,0,1))
        dp=node(u.MaterialExpressionDotProduct,-1040,420+i*160)
        link(pos,'',dp,'A');link(axis,'',dp,'B')
        axes.append(dp)
    uv=node(u.MaterialExpressionAppendVector,-810,460)
    link(axes[0],'',uv,'A');link(axes[1],'',uv,'B')
    for i,suffix in enumerate(['','_nor','_rough']):
        file='zv'+key+suffix
        t=image('T_'+file,P.parents[1]/'Assets'/'Street'/(file+'.jpg'))
        sample=node(u.MaterialExpressionTextureSample,-600,-150+i*335)
        if i:
            t.set_editor_property('srgb',False)
            t.set_editor_property('compression_settings',u.TextureCompressionSettings.TC_NORMALMAP if i==1 else u.TextureCompressionSettings.TC_MASKS)
            if i==1:t.set_editor_property('flip_green_channel',True)
            assert E.save_loaded_asset(t,False)
            sample.set_editor_property('sampler_type',u.MaterialSamplerType.SAMPLERTYPE_NORMAL if i==1 else u.MaterialSamplerType.SAMPLERTYPE_MASKS)
        sample.set_editor_property('texture',t)
        link(uv,'',sample,'UVs')
        if i==0:
            mul=node(u.MaterialExpressionMultiply,-245,-100)
            shade=node(u.MaterialExpressionConstant3Vector,-600,-350)
            shade.set_editor_property('constant',u.LinearColor(*((1.21,1.38,1.57,1) if key=='Slabs' else (.89,.91,.95,1))))
            link(sample,'RGB',mul,'A');link(shade,'',mul,'B')
            output(mul,'','BASE_COLOR')
        else:output(sample,'RGB' if i==1 else 'R','NORMAL' if i==1 else 'ROUGHNESS')
    ml.recompile_material(m)
    assert E.save_loaded_asset(m,False)
    return m

def finish(kind,tex):
    label='M_District_'+kind+('_'+tex if tex else '')
    folder=root+'/People' if kind=='skin' else materials
    if old:=asset(folder+'/'+label):return old
    m=tools.create_asset(label,folder,u.Material,u.MaterialFactoryNew())
    m.set_editor_property('two_sided',True)
    def node(cls,x,y):return ml.create_material_expression(m,cls,x,y)
    def connect(a,port,b,socket):assert ml.connect_material_expressions(a,port,b,socket),(port,socket)
    def output(a,port,key):assert ml.connect_material_property(a,port,getattr(u.MaterialProperty,'MP_'+key)),key
    def number(r,x,y):
        a=node(u.MaterialExpressionConstant,x,y)
        a.set_editor_property('r',r)
        return a
    def multiply(a,b,x,y,port=''):
        n=node(u.MaterialExpressionMultiply,x,y)
        connect(a,port,n,'A')
        connect(b,'',n,'B')
        return n
    vertex=node(u.MaterialExpressionVertexColor,-1170,-120)
    color=vertex
    if tex:
        sample=node(u.MaterialExpressionTextureSample,-1110,-470)
        sample.set_editor_property('texture',image(tex,D/(tex+'.png')))
        color=multiply(sample,vertex,-720,-200,'RGB')
    if kind=='stone':
        # Project in world centimetres across differently oriented wall planes.
        pos=node(u.MaterialExpressionWorldPosition,-1650,430)
        axes=[]
        for j,xyz in enumerate([(.0023,-.0017,.0004),(.0006,.0011,.0027)]):
            axis=node(u.MaterialExpressionConstant3Vector,-1660,670+j*230)
            axis.set_editor_property('constant',u.LinearColor(*xyz,1))
            dp=node(u.MaterialExpressionDotProduct,-1360,520+j*210)
            connect(pos,'',dp,'A');connect(axis,'',dp,'B')
            axes.append(dp)
        pair=node(u.MaterialExpressionAppendVector,-1100,560)
        connect(axes[0],'',pair,'A');connect(axes[1],'',pair,'B')
        fine=node(u.MaterialExpressionTextureSample,-880,530)
        fine.set_editor_property('texture',image('T_CentreRender',P.parents[1]/'Assets'/'Street'/'zvRender.jpg'))
        connect(pair,'',fine,'UVs')
        wash=node(u.MaterialExpressionLinearInterpolate,-530,400)
        connect(number(1,-830,380),'',wash,'A')
        connect(fine,'RGB',wash,'B')
        wash.set_editor_property('const_alpha',.22)
        color=multiply(color,wash,-290,-90)
    output(color,'','BASE_COLOR')
    output(vertex,'A','ROUGHNESS')
    uv=node(u.MaterialExpressionTextureCoordinate,-700,170)
    uv.set_editor_property('coordinate_index',1)
    metal=node(u.MaterialExpressionComponentMask,-350,160)
    metal.set_editor_property('r',True)
    metal.set_editor_property('g',False)
    connect(uv,'',metal,'')
    output(metal,'','METALLIC')
    if kind=='leaf':
        m.set_editor_property('blend_mode',u.BlendMode.BLEND_MASKED)
        output(sample,'A','OPACITY_MASK')
    if kind=='glass':
        m.set_editor_property('blend_mode',u.BlendMode.BLEND_TRANSLUCENT)
        m.set_editor_property('translucency_lighting_mode',u.TranslucencyLightingMode.TLM_SURFACE_PER_PIXEL_LIGHTING)
        output(number(.32,-240,600),'','OPACITY')
    if kind=='sign':
        output(multiply(color,number(.18,-500,-420),-210,-400),'','EMISSIVE_COLOR')
    ml.recompile_material(m)
    assert E.save_loaded_asset(m,False)
    return m

def create(path,buf,mat,legacy,nanite):
    dyn=u.DynamicMesh()
    dyn.append_buffers_to_mesh(buf)
    if legacy:dyn.set_per_face_normals()
    opt=u.GeometryScriptCreateNewStaticMeshAssetOptions()
    opt.enable_recompute_normals=False
    opt.enable_recompute_tangents=True
    opt.enable_collision=False
    opt.enable_nanite=nanite
    mesh,status=u.GeometryScript_NewAssetUtils.create_new_static_mesh_asset_from_mesh(dyn,path,opt)
    assert mesh,(path,status)
    mesh.set_material(0,mat)
    assert E.save_loaded_asset(mesh,False)
    return mesh

def current(part):
    vehicle=part['group'].startswith(('Car_','Wheel_'))
    path=root+('/Fleet/' if vehicle else '/Model/')+part['name']
    if old:=asset(path):return old
    mat=finish(part['kind'],part['tex'])
    n=part['n']
    raw=(D/(part['name']+'.bin')).read_bytes()
    rows=list(struct.iter_unpack('<14f',raw[:n*56]))
    buf=u.GeometryScriptSimpleMeshBuffers()
    buf.vertices=[u.Vector(*r[:3]) for r in rows]
    buf.normals=[u.Vector(*r[3:6]) for r in rows]
    buf.uv0=[u.Vector2D(*r[6:8]) for r in rows]
    buf.uv1=[u.Vector2D(*r[12:14]) for r in rows]
    buf.vertex_colors=[u.LinearColor(*r[8:12]) for r in rows]
    buf.triangles=[u.IntVector(*t) for t in struct.iter_unpack('<3I',raw[n*56:])]
    return create(path,buf,mat,False,not vehicle and part['kind']=='stone' and part['f']>=6000)

def original(p):
    path=root+'/Perimeter/'+p['name']
    if old:=asset(path):return old
    mat=asset('/Game/V04Garden/Surfaces/M_Z_'+p['key'])
    assert mat,p
    rows=list(struct.iter_unpack('<iiihh',(D/(p['name']+'.bin')).read_bytes()))
    buf=u.GeometryScriptSimpleMeshBuffers()
    buf.vertices=[u.Vector(x*.1,z*.1,y*.1) for x,y,z,a,b in rows]
    buf.uv0=[u.Vector2D(a/256,1-b/256) for x,y,z,a,b in rows]
    buf.triangles=[u.IntVector(i,i+1,i+2) for i in range(0,len(rows),3)]
    return create(path,buf,mat,True,False)

skin=finish('skin',data['cast'])
stream=P/'Content'/'StreetData'
(stream/'Cast.bin').write_bytes((D/'Cast.bin').read_bytes())
(stream/'Cast.txt').write_text(skin.get_path_name(),encoding='ascii')
cars={}
for i,p in enumerate(data['parts']):
    print('DISTRICT IMPORT',i,p['group'],p['f'])
    mesh=current(p)
    if p['group'].startswith(('Car_','Wheel_')):
        assert p['group'] not in cars,p
        cars[p['group']]=mesh.get_path_name()
    if i%8==0:
        gc.collect()
        u.SystemLibrary.collect_garbage()
print('DISTRICT PERIMETER')
for p in data['retired']:
    if p['f']:original(p)
world=u.EditorLoadingAndSavingUtils.load_map('/Game/V04Garden/Maps/Zivinice')
assert world
actors=u.get_editor_subsystem(u.EditorActorSubsystem)
old={p['block']:p for p in data['retired']}
for a in actors.get_all_level_actors():
    if not isinstance(a,u.StaticMeshActor):continue
    name=a.static_mesh_component.static_mesh.get_name()
    key=name[5:].rsplit('_',1)[0]
    # Ground sheets span the city and flood virtual shadow page marking.
    # Keep them as receivers, letting buildings, trees and props cast instead.
    if key in ('grass','road','plaza','square','path','stripe','park','water'):
        a.static_mesh_component.set_cast_shadow(False)
    if key in ('road','plaza','square','path'):
        a.static_mesh_component.set_material(0,pavement('Tar' if key=='road' else 'Slabs'))
    if key in ('Propcanopy','Propbark','leaves'):
        actors.destroy_actor(a)
        continue
    if name in old:
        p=old.pop(name)
        if not p['f']:actors.destroy_actor(a)
        else:
            a.static_mesh_component.set_static_mesh(original(p))
            a.set_actor_label(p['name'])
assert not old,old
for p in data['parts']:
    if p['group'].startswith('Plant_'):
        for x,y,z,yaw,scale in data['fields'][p['group'][6:]]:
            a=actors.spawn_actor_from_class(u.StaticMeshActor,u.Vector(x*100,z*100,y*100),u.Rotator(roll=0,pitch=0,yaw=-math.degrees(yaw)))
            a.set_actor_label(p['group'])
            a.static_mesh_component.set_static_mesh(current(p))
            a.set_actor_scale3d(u.Vector(scale,scale,scale))
    if p['group'].startswith('District'):
        a=actors.spawn_actor_from_class(u.StaticMeshActor,u.Vector(0,0,0))
        a.set_actor_label(p['group']+'_'+p['name'])
        c=a.static_mesh_component
        c.set_static_mesh(current(p))
        if p['kind']=='glass':c.set_cast_shadow(False)
tree_parts={}
for p in data['parts']:
    if p['group'].startswith('Plant_tree_'):
        tree_mesh=current(p)
        tree_mat=tree_mesh.get_material(0)
        ml.set_base_material_usage(tree_mat,u.MaterialUsage.MATUSAGE_INSTANCED_STATIC_MESHES)
        assert E.save_loaded_asset(tree_mat,False)
        tree_parts.setdefault(p['group'][6:],[]).append(tree_mesh.get_path_name())
with (stream/'Trees.txt').open('w',encoding='ascii') as f:
    for species,x,y,z,yaw,scale in data['treeRows']:
        for ref in tree_parts[species]:
            print(ref,x,z,y,-math.degrees(yaw),scale,file=f)
lamp=actors.spawn_actor_from_class(u.PointLight,u.Vector(11563,-30572,1610))
lamp.set_actor_label('Harem pendant')
l=lamp.get_component_by_class(u.PointLightComponent)
l.set_mobility(u.ComponentMobility.MOVABLE)
l.set_light_color(u.LinearColor(1,.785,.535))
l.set_intensity(265)
l.set_attenuation_radius(850)
l.set_source_radius(80)
l.set_cast_shadows(False)
assert u.EditorLoadingAndSavingUtils.save_map(world,root+'/Maps/Centre')
lines=[]
for name,points in data['cars'].items():
    wheel=lambda x:cars['Wheel_'+('std' if name!='m4' else 'm4f' if x>0 else 'm4r')]
    lines.append(' '.join([name,cars['Car_'+name]]+['%s %.6f %.6f %.6f'%(wheel(x),x,y,z) for x,y,z in points]))
(P/'Content'/'StreetData'/'District.txt').write_text('\n'.join(lines)+'\n',encoding='ascii')
print('DISTRICT SAVED',len(data['parts']),len(lines))
