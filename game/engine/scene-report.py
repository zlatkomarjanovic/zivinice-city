# python engine/scene-report.py [scene.json]: what the finished scene consists of.
import json,collections,re,sys
sys.stdout.reconfigure(encoding='utf-8')
d=json.load(open(sys.argv[1] if len(sys.argv)>1 else '.venv/perf/scene.json',encoding='utf-8'))
print(d['info'],d['heap']//1048576,'MB, geometries',d['geometries'])
R=d['roots'];S=lambda k:sum(r[k] for r in R)
print('roots',len(R),'meshes',S('meshes'),'instance sets',S('inst'),'instances',S('instCount'),'unique tris M',round(S('tris')/1e6,2),'instanced tris M',round(S('instTris')/1e6,2))
g=collections.defaultdict(lambda:[0]*6)
for r in R:
    k=re.sub(r'[-\d., ]+$','',r['name'] or '') or '('+r['type']+')'
    for i,v in enumerate([1,r['meshes'],r['inst'],r['instCount'],r['tris'],r['instTris']]):g[k][i]+=v
for k,a in sorted(g.items(),key=lambda t:-(t[1][4]+t[1][5]))[:48]:print(k[:36].ljust(36),'roots',a[0],'meshes',a[1],'sets',a[2],a[3],'ktris',round(a[4]/1e3),'+',round(a[5]/1e3))
M=d['mats'];print('materials',len(M),collections.Counter(m['type'] for m in M))
keys=collections.Counter(re.sub(r'\s+',' ',m['key'])[:70] for m in M);print('distinct cache keys',len(keys));[print('  ',n,k) for k,n in keys.most_common(60)]
maps={}
for m in M:
    if m['map']:
        a=maps.setdefault(m['map']['id'],[0,0,0,(m['map']['w'],m['map']['h'],m['map']['src'],m['map']['n'])]);a[0]+=1;a[1]+=m['tris'];a[2]+=m['objects']
print('distinct colour images',len(maps));print(collections.Counter(a[3][:3] for a in maps.values()).most_common(20))
no=[m for m in M if not m['map']];print('without colour map',len(no),'tris M',round(sum(m['tris'] for m in no)/1e6,2))
c=lambda f:sum(1 for m in M if f(m));print('vertexColors',c(lambda m:m['vc']),'transparent',c(lambda m:m['transparent']),'alphaTest',c(lambda m:m['alphaTest']),'emissiveMap',c(lambda m:m['em']),'double',c(lambda m:m['side']==2))
