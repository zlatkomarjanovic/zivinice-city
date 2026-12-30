# Decimates the merged street-cast meshes into lighter LODs, keeping UVs in
# the shared atlas and skin weights (as vertex groups). Called by
# prepare-walkers.mjs:  blender -b --factory-startup -P blender/human_lod.py -- <job.json>
# job.json: [{"in": dump.json, "out": lod.json, "targets": [7000, 1500]}]
import bpy, bmesh, json, sys
job = json.load(open(sys.argv[sys.argv.index('--') + 1]))
for item in job:
    d = json.load(open(item['in']))
    P, UV, J, W, I = d['p'], d['uv'], d['j'], d['w'], d['i']
    n = len(P) // 3
    result = {}
    for target in item['targets']:
        tris = len(I) // 3
        bpy.ops.wm.read_factory_settings(use_empty=True)
        me = bpy.data.meshes.new('m')
        me.from_pydata([(P[k*3], P[k*3+1], P[k*3+2]) for k in range(n)], [], [tuple(I[k*3:k*3+3]) for k in range(tris)])
        me.update()
        uv = me.uv_layers.new(name='uv')
        for loop in me.loops:
            v = loop.vertex_index
            uv.data[loop.index].uv = (UV[v*2], UV[v*2+1])
        ob = bpy.data.objects.new('m', me)
        bpy.context.scene.collection.objects.link(ob)
        groups = {}
        for v in range(n):
            for k in range(4):
                w = W[v*4+k]
                if w <= 0: continue
                j = J[v*4+k]
                g = groups.get(j) or groups.setdefault(j, ob.vertex_groups.new(name='j%d' % j))
                g.add([v], w, 'ADD')
        mod = ob.modifiers.new('d', 'DECIMATE')
        mod.decimate_type = 'COLLAPSE'
        mod.ratio = min(1.0, target / tris)
        mod.use_collapse_triangulate = True
        dg = bpy.context.evaluated_depsgraph_get()
        ev = ob.evaluated_get(dg)
        em = ev.to_mesh()
        em.calc_loop_triangles()
        uvl = em.uv_layers.active
        names = {g.index: int(g.name[1:]) for g in ob.vertex_groups}
        out = {'p': [], 'n': [], 'uv': [], 'j': [], 'w': [], 'i': []}
        cache = {}
        for t in em.loop_triangles:
            for li, vi in zip(t.loops, t.vertices):
                u = uvl.data[li].uv
                key = (vi, round(u[0], 5), round(u[1], 5))
                if key not in cache:
                    v = em.vertices[vi]
                    gs = sorted(((g.weight, names[g.group]) for g in v.groups), reverse=True)[:4]
                    s = sum(w for w, _ in gs) or 1.0
                    gs += [(0.0, 0)] * (4 - len(gs))
                    cache[key] = len(out['p']) // 3
                    out['p'] += [v.co.x, v.co.y, v.co.z]
                    out['n'] += [v.normal.x, v.normal.y, v.normal.z]
                    out['uv'] += [u[0], u[1]]
                    out['j'] += [j for _, j in gs]
                    out['w'] += [w / s for w, _ in gs]
                out['i'].append(cache[key])
        ev.to_mesh_clear()
        result[str(target)] = out
        print('LOD', item['in'], target, len(out['i']) // 3, 'tris', len(out['p']) // 3, 'verts')
    json.dump(result, open(item['out'], 'w'))
