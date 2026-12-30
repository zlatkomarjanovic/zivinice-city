"""Assemble a complete car (shell, glazing, lamps, grilles, arches, wheel marks)
from a spec at three levels of detail. Shared by car_traffic.py and car_m4.py."""
import bpy, bmesh, math, os, sys
from mathutils import Vector
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
import zvkit as K
import car_lib as C
import car_body as B
from car_lib import mix
from math import sin, cos, pi, sqrt

DARK = 'plastic|#17191b'
CABIN = 'plastic|#1b1d20'


def interior_plug(sp, depth=.11):
    sh, geo = B.make_shell(sp, 2)
    me = sh.data
    bm = bmesh.new()
    bm.from_mesh(me)
    bm.normal_update()
    for v in bm.verts:
        v.co -= v.normal * depth
    bmesh.ops.reverse_faces(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    me.materials.clear()
    me.materials.append(K.mat(CABIN))
    for p in me.polygons:
        p.material_index = 0
    # keep it only above the sills
    bm = bmesh.new()
    bm.from_mesh(me)
    low = sp['g'] + .35
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if all(v.co.z < low for v in f.verts)], context='FACES')
    bm.to_mesh(me)
    bm.free()
    sh.name = 'cabin'
    return sh


def arch_liners(sp, geo, hw, lod):
    out = []
    R, archR = sp['R'], geo['archR']
    track = sp['track']
    segs = 14 if lod == 0 else 8
    for ya in (geo['fy'], geo['ry']):
        for s in (-1, 1):
            xo = s * (hw * .99 - sp.get('liner_in', 0.))
            xi = s * (hw - .34)
            rows = []
            for k in range(segs + 1):
                a = pi * k / segs
                rows.append([(xo, ya + archR * (-cos(a)), R + archR * sin(a)), (xi, ya - archR * cos(a), R + archR * sin(a))])
            v, f = C.grid(rows)
            if s < 0:
                f = [q[::-1] for q in f]
            out.append(C.build('liner', v, f, None, [B.UNDER]))
            # inner wall
            wall = [(xi, ya - archR * cos(pi * k / segs), R + archR * sin(pi * k / segs)) for k in range(segs + 1)]
            wv = wall + [(xi, ya + archR, sp['g']), (xi, ya - archR, sp['g'])]
            out.append(C.build('wall', wv, [tuple(range(len(wv)))] if s > 0 else [tuple(range(len(wv)))[::-1]], None, [B.UNDER]))
    return out


def under(sp, geo):
    L, hw, g = sp['L'], geo['hw'], sp['g']
    z = g + .03
    y0, y1 = -L / 2 + .45, L / 2 - .45
    x = hw * .78
    return C.build('undertray', [(-x, y0, z), (x, y0, z), (x, y1, z), (-x, y1, z)], [(0, 3, 2, 1)], None, [B.UNDER])


def exhaust(sp, hw, count_x, z, y, r=.035, chrome=True):
    out = []
    for x in count_x:
        o = K.cylinder('tip', r, .09, (x, y, z), 'chrome' if chrome else 'steel', 14, (pi / 2, 0, 0), radius_top=r * .94)
        out.append(o)
    return out


def mirror(sp, geo, s, y, z, size=1.):
    hw = geo['hw']
    x = s * (hw + .02)
    if sp.get('mirror_stalk'):
        # stalk rising from the door, shaped housing with a flat face
        arm = K.box('marm', (.11, .028, .03), (x + s * .045, y + .02, z - .035), B.PAINT, (0, 0, s * .22))
        arm = K.finish(arm, bevel=.01, segments=2)
        m = K.box('mirror', (.15 * size, .1 * size, .085 * size), (x + s * .13, y - .03, z + .0), B.PAINT, (0, 0, s * -.12))
        m = K.finish(m, bevel=.036 * size, segments=4)
        gm = K.box('mglass', (.115 * size, .003, .062 * size), (x + s * .125, y - .084 * size, z + .002), 'chrome')
        return [arm, m, gm]
    arm = K.box('marm', (.06, .06, .045), (x + s * .02, y, z - .02), B.TRIM)
    m = K.box('mirror', (.13 * size, .08 * size, .1 * size), (x + s * .09, y - .015, z + .005), B.PAINT)
    m = K.finish(m, bevel=.03 * size, segments=2)
    gm = K.box('mglass', (.11 * size, .003, .075 * size), (x + s * .09, y - .056 * size, z + .005), 'chrome')
    return [K.finish(arm, bevel=.01, segments=1), m, gm]


def assemble(name, sp, lod, title=None, extra=None):
    from coachwork import design
    sp=design(name,sp)
    B.init_materials()
    car = B.Car(sp, lod)
    geo = car.geo
    L = sp['L']
    hw = geo['hw']
    top, belt = geo['top'], geo['belt']
    parts = []
    shell = car.shell
    plug = interior_plug(sp) if lod == 1 else None
    if lod == 0 and name != 'm4':
        # Driver and passenger compartment fitted between window stations.
        nose = sp['ws'][1]-L/2
        y = min(nose-.73, L/2-.94)
        z = min(belt(y)-.38, top(y)-.75)
        w = hw*.405
        def pad(tag,dim,xyz,mat=CABIN,tilt=0):
            car.add(K.finish(K.box(tag, dim, xyz, mat,(tilt,0,0)),bevel=.027,segments=2))
        pad('dash',(hw*1.56,.35,.17),(0,nose-.16,belt(nose)-.105))
        pad('floor',(hw*1.64,2.18,.08),(0,y-.36,z-.16))
        pad('console',(.23,.81,.26),(0,y+.08,z))
        for side in (-1,1):
            x=w*side
            uphol='plastic|#433e39' if name in ('passat','x1','q5','merc') else 'plastic|#24282b'
            pad('seat',(w*1.24,.46,.12),(x,y,z),uphol)
            pad('back',(w*1.23,.12,.51),(x,y-.23,z+.265),uphol,.16)
            pad('rest',(.235,.123,.153),(x,y-.29,z+.578),uphol)
            for d in (-1,1):
                pad('bolster',(.046,.17,.4),(x+d*w*.51,y-.195,z+.255),CABIN,.16)
        if name not in ('huracan','italia','truck','van','bus') and y-1.21 > -L/2+.45:
            pad('rear bench',(hw*1.48,.18,.46),(0,y-1.11,z+.21),CABIN,.14)
        wheel=[(-w+.168*cos(k*pi/12),y+.34-.048*sin(k*pi/12),z+.41+.158*sin(k*pi/12)) for k in range(25)]
        car.add(C.tube('steering',wheel,.017,B.TRIM,6))
        pad('hub',(.19,.055,.073),(-w,y+.34,z+.41),B.TRIM)
    glass, skirt = B.split_glass(shell, .012 if lod == 0 else .008)
    # panels (seams only at LOD0)
    zt = top(L / 2 - .05)
    zr = top(-L / 2 + .05)
    nose_top = zt
    hd = sp['head']
    tl = sp['tail']
    gr = sp['grille']
    sk = car.skin
    if lod < 2:
        # grille and intakes
        gz1 = zt - gr['top']
        if sp.get('no_grille'):
            gr = dict(gr, w=0.)
        gz0 = gz1 - gr['h']
        car.front_plate(-gr['w'] * hw, gr['w'] * hw, gz0, gz1, B.TRIM, 'grille', .006, 8 if lod == 0 else 2, 3)
        if gr.get('chrome'):
            car.front_plate(-gr['w'] * hw, gr['w'] * hw, gz1 - .012, gz1 + .004, B.CHROME, 'grille_top', .009, 8 if lod == 0 else 2, 1)
            if lod == 0:
                for k in range(1, 4):
                    zz = mix(gz0, gz1, k / 4)
                    car.front_plate(-gr['w'] * hw * .94, gr['w'] * hw * .94, zz - .004, zz + .004, B.CHROME, 'bar', .008, 8, 1)
        if lod == 0 and name in ('golf2','golf4','golf6','golf7','police','passat','tiguan','astra','clio','merc','van'):
            span = gr['w'] * hw
            rows = 5 if name=='golf2' else 3
            for j in range(rows):
                at = mix(gz0,gz1,(j+.5)/rows)
                car.front_plate(-span,span,at-.003,at+.003,B.TRIM if name=='golf2' else B.CHROME,'blade',.012,9,1)
        elif lod == 0 and gr['w'] > 0:
            # Recessed grille fins fitted to the actual nose profile.
            span = gr['w'] * hw * .93
            count = max(3, int(span / (.038 if name in ('m4','x1','x6') else .063)))
            for j in range(-count, count+1):
                x = j*span/count
                car.front_plate(x-.004, x+.004, gz0+.009, gz1-.009, B.TRIM if gr.get('chrome') else DARK, 'fin', .011, 1, 2)
                car.front_plate(x-.004, x-.002, gz0+.009, gz1-.009, B.CHROME, 'fin_edge', .012, 1, 2)
        lz0 = sp['g'] + .04
        lz1 = lz0 + sp.get('intake_h', .13)
        iw = sp.get('intake_w', .55)
        car.front_plate(-iw * hw, iw * hw, lz0, lz1, B.UNDER, 'intake', .005, 8 if lod == 0 else 2, 2)
        # headlamps
        for s in (-1, 1):
            x0, x1 = sorted((s * hd['xi'] * hw, s * hd['xo'] * hw))
            z1 = zt - hd['top']
            z0 = z1 - hd['h']
            if name!='m4':
                car.front_plate(x0, x1, z0, z1, B.UNDER, 'headhouse', .004, 6 if lod == 0 else 2, 2)
                if name=='golf2':
                    cx,cz = s*hw*.735,zt-.118
                    for radius,mat,depth in ((.098,B.TRIM,.012),(.089,B.CHROME,.015),(.081,B.HEAD,.018),(.077,B.LENS,.021)):
                        def lamp(i,j):
                            a = 2*pi*j
                            return sk.front(cx+radius*(.001+.999*i)*cos(a),cz+radius*(.001+.999*i)*sin(a),depth)
                        car.add(B.proj_grid(sk,lamp,1,24 if lod==0 else 12,mat,'round_optic',depth))
                    car.front_plate(cx-.066,cx+.066,cz-.23,cz-.18,'plastic|#e38a24','indicator',.009,5,1)
                elif sp.get('head2'):
                    hh = (z1 - z0 - .03) * .36
                    car.front_plate(x0 + .018, x1 - .018, z1 - .015 - hh, z1 - .015, B.HEAD, 'head_a', .007, 6 if lod == 0 else 2, 1)
                    car.front_plate(x0 + .05 if s > 0 else x0 + .018, x1 - .018 if s > 0 else x1 - .05, z0 + .015, z0 + .015 + hh, B.HEAD, 'head_b', .007, 6 if lod == 0 else 2, 1)
                else:
                    car.front_plate(x0 + .018, x1 - .018, z0 + .018, z1 - .018, B.HEAD, 'head', .007, 6 if lod == 0 else 2, 2)
                if name != 'golf2':
                    car.front_plate(x0 + .01, x1 - .01, z0 + .008, z1 - .008, B.LENS, 'headlens', .011, 6 if lod == 0 else 2, 2)
                if lod == 0 and z1-z0 > .06 and name not in ('golf2','m4'):
                    # Optical dividers and a lower light guide inside the housing.
                    for j in range(1,4):
                        cx = mix(x0+.018,x1-.018,j/4)
                        car.front_plate(cx-.003,cx+.003,z0+.021,z1-.021,B.TRIM,'optic',.013,1,2)
                    car.front_plate(x0+.016,x1-.016,z0+.011,z0+.017,B.CHROME,'guide',.014,7,1)
            # Project the light signature onto each quarter. Never let
            # one missed ray at an outboard corner erase the entire lens.
            if name=='bus':
                a,b=sorted([s*hw*.63,s*hw*.84])
                car.front_plate(a,b,.69,.84,B.HEAD,'bus_light',.011,6,2)
        if name!='m4':
            from fleet_rear import rear
            rear(car,name,lod)
        elif lod:
            for sign in (-1,1):
                left,right=sorted((sign*.32,sign*.811))
                car.rear_plate(left,right,.751,.803,B.TAIL,'tail',.014,8,2)
        # plates
        pz = sp.get('plate_z', sp['g'] + .26)
        rz = dict(van=.734,bus=.683,truck=.641,italia=.36,huracan=.348,q8=.584).get(name,.574 if sp['g']>.16 else .548)
        if not sp.get('no_plate'):
            car.front_plate(-.26, .26, pz, pz + .11, B.PLATE, 'plate_f', .008, 4, 1)
            car.front_plate(-.26, -.2, pz, pz + .11, B.BLUE, 'plate_fb', .0095, 1, 1)
            car.rear_plate(-.26, .26, rz, rz + .11, B.PLATE, 'plate_r', .008, 4, 1)
            car.rear_plate(-.26, -.2, rz, rz + .11, B.BLUE, 'plate_rb', .0095, 1, 1)
        car.rear_plate(-(sp.get('rbump_w', .6)) * hw, sp.get('rbump_w', .6) * hw, sp['g'] + .03, sp['g'] + .13, B.UNDER, 'rbump', .005, 6 if lod == 0 else 2, 2)
        # shut lines
        if lod == 0:
            yf = geo['fy'] - geo['archR'] - .10
            back = geo['ry'] + geo['archR'] + .085
            ys = [yf, mix(yf,back,.525),back]
            if name=='m4':
                ys=[.817,-.456]
            elif name in ('italia','huracan','truck','van'):
                ys=[yf,yf-1.08]
            elif name=='bus':
                ys=[]
            for s in (-1,1):
                for y in ys:
                    car.seam(lambda t: sk.side(y,mix(sp['g']+.16,belt(y)-.005,t),.003,s),'seam',.007,mat=B.UNDER,n=10)
                for stop in ys[1:]:
                    hy=stop+.16
                    hz=belt(hy)-.09
                    pts=[sk.side(hy+j*.042,hz,.012,s) for j in (-2,-1,0,1,2)]
                    if all(p is not None for p in pts):
                        car.add(C.tube('handle',pts,.015,B.TRIM,8))
            # bonnet and boot lines
            yb = geo['top'](L / 2) and (L / 2 - .12)
            cowl = sp.get('cowl', L / 2 - sp['fo'] - 1.0)
            car.seam(lambda t: sk.top(mix(-hw * .72, hw * .72, t), cowl + .1, .002), 'hoodline', .007, mat=B.UNDER, n=10)
            car.seam(lambda t: sk.top(mix(-hw * .72, hw * .72, t), -L / 2 + .25, .002), 'bootline', .007, mat=B.UNDER, n=10)
    if lod == 0:
        for sign in (-1,1):
            yb = L/2-sp['fo']
            ya = yb - sp['wb']
            lo, hi = ya+.51, yb-.51
            if hi-lo > .35:
                z = sp['g']+.14
                car.side_plate(lo,hi,z,z+.024,B.TRIM,'sill',.005,sign,12,1)
                car.side_plate(lo,hi,z+.024,z+.029,B.CHROME,'sill_edge',.006,sign,12,1)
    # mirrors and roof furniture
    if lod < 2:
        my = sp['ws'][1] - L / 2 - .12 + sp.get('mirror_dy', 0)
        for s_ in (-1, 1):
            for o in mirror(sp, geo, s_, my, belt(my) + .1, sp.get('mirror_size', 1.)):
                car.add(o)
    if sp.get('rails') and lod < 2:
        for s in (-1, 1):
            pts = [(s * sp['rails'] * hw, y, top(y) + .02) for y in [mix(-L / 2 + .8, L / 2 - 1.55, k / 10) for k in range(11)]]
            pts = [(x, y, top(y) + .018) for x, y, _ in pts]
            car.add(C.tube('rail', pts, .017, B.CHROME if sp.get('rails_chrome', False) else B.TRIM, 6))
    if lod == 0 and sp.get('exhaust') is not None:
        for o in exhaust(sp, hw, [s * sp['exhaust'] for s in (-1, 1)], sp['g'] + .09, -L / 2 + .03):
            car.add(o)
    if sp.get('police') and lod < 2:
        for s_ in (-1, 1):
            ya, yb = -L / 2 + .75, L / 2 - 1.1
            car.add(C.ribbon('stripe', [sk.side(mix(ya, yb, k / 12), belt(mix(ya, yb, k / 12)) - .14, .004, s_) for k in range(13)], .13, 'plastic|#1b59e1', (0, 0, 1)))
            car.add(C.ribbon('stripe2', [sk.side(mix(ya, yb, k / 12), belt(mix(ya, yb, k / 12)) - .24, .004, s_) for k in range(13)], .035, 'plastic|#d0221b', (0, 0, 1)))
        rt = top(0.0) + .02
        car.add(K.finish(K.box('bar', (1.0, .24, .1), (0, -.1, rt + .05), B.TRIM), bevel=.02, segments=1))
        car.add(K.finish(K.box('barb', (.48, .22, .08), (-.26, -.1, rt + .12), 'plastic|#2f6bff'), bevel=.015, segments=1))
        car.add(K.finish(K.box('barr', (.48, .22, .08), (.26, -.1, rt + .12), 'plastic|#e8352a'), bevel=.015, segments=1))
    if lod==0:
        from vehicle_fittings import run
        run(car,name,glass)
    if extra:
        extra(car, geo, lod)
    # wheel arch liners and underbody
    parts += arch_liners(sp, geo, hw, lod)
    parts.append(under(sp, geo))
    if plug:
        parts.append(plug)
    parts += [shell, glass, skirt] + car.parts
    # prepare
    for o in parts:
        if o.type == 'MESH' and o.name.split('.')[0] in ('shell', 'glass', 'cabin'):
            C.shade(o, 38, recalc=False)
    for o in parts:
        if o.type == 'MESH' and o.name.split('.')[0] not in ('shell', 'glass', 'cabin'):
            C.shade(o, 45, weighted=False)
    body = K.join(parts, 'body')
    if lod == 0:
        from fleet_splats import bake
        bake(body, name)
    return body, geo


def markers(sp, geo):
    """Empties the game reads: wheel centres, lamp centres."""
    out = []
    hw = geo['hw']
    track = sp['track'] / 2
    for nm, y in (('F', geo['fy']), ('R', geo['ry'])):
        for sn, s in (('L', -1), ('R', 1)):
            e = bpy.data.objects.new('wheel_' + nm + sn, None)
            bpy.context.scene.collection.objects.link(e)
            e.location = (s * track, y, sp['R'])
            out.append(e)
    top = geo['top']
    L = sp['L']
    zt, zr = top(L / 2 - .05), top(-L / 2 + .05)
    for nm, y, zz, xx in (('head', L / 2 - .1, zt - sp['head']['top'] - sp['head']['h'] / 2, (sp['head']['xi'] + sp['head']['xo']) / 2),
                          ('tail', -L / 2 + .1, zr - sp['tail']['top'] - sp['tail']['h'] / 2, (sp['tail']['xi'] + sp['tail']['xo']) / 2)):
        for sn, s in (('L', -1), ('R', 1)):
            e = bpy.data.objects.new('lamp_' + nm + sn, None)
            bpy.context.scene.collection.objects.link(e)
            e.location = (s * xx * hw, y, zz)
            out.append(e)
    return out


