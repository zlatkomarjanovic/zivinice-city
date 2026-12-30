"""Reopen the native level from disk in a separate UE 5.8 commandlet."""
import unreal as u
from collections import Counter
world=u.EditorLoadingAndSavingUtils.load_map('/Game/V04Garden/Maps/Zivinice')
assert world
actors=u.get_editor_subsystem(u.EditorActorSubsystem).get_all_level_actors()
classes=Counter(a.get_class().get_name() for a in actors)
print('CLASSES',classes)
meshes=[a.static_mesh_component.static_mesh for a in actors if isinstance(a,u.StaticMeshActor)]
assert len(meshes)>=100 and classes['CameraActor']>=3
assert all(classes[k] for k in ('PlayerStart','SkyAtmosphere','SkyLight','DirectionalLight','VolumetricCloud','CameraActor'))
for m in meshes:
    assert m and m.get_material(0) and m.get_num_triangles(0)>0
    assert str(m.get_material(0).get_path_name()).startswith('/Game/V04Garden/Surfaces/'),m.get_name()
    assert m.get_editor_property('body_setup').get_editor_property('collision_trace_flag')==u.CollisionTraceFlag.CTF_USE_COMPLEX_AS_SIMPLE,m.get_name()
assert all(any(k in m.get_name() for m in meshes) for k in ('tankRib','kiln','joinery','centreType','districtSign','bingoGreen','archGlass','oxidised','greenRoof'))
print('LEVEL VERIFIED',len(meshes),sum(m.get_num_triangles(0) for m in meshes))
