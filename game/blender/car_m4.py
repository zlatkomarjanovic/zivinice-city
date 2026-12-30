"""Player car: anthracite widebody sports coupe (BMW M4 Competition G82 class).
Independent estimate from public dimensions: 4.79 m long, 1.89 m wide plus flares,
1.39 m high, 2.857 m wheelbase. Body from lofted sections; carbon aero parts,
kidney grilles, quad exhausts and a real cabin (dashboard, wheel, seats) behind the
glass. Wheels are separate assets (car_wheel_m4f / car_wheel_m4r).
Run: blender -b --factory-startup --python-exit-code 1 -P blender/car_m4.py"""
import math, os, sys
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
import bpy
import zvkit as K
import car_lib as C
import car_body as B
import car_assemble as A
from car_lib import mix
from math import sin, cos, pi

L = 4.794
CARBON = 'car_carbon'
LEATHER = 'plastic|#16181a'
STITCH = 'plastic|#2f6bd0'
ALC = 'plastic|#2a2c30'

SP = dict(title='BMW M4 (procjena)', L=L, W=1.89, R=.339, g=.115, fo=.97, wb=2.857, track=1.617 + .12, arch_gap=.037, flare=.034, lift_end=.3,
          top=[(0, .86), (.07, .97), (.4, .995), (.8, 1.015), (1.15, 1.07), (1.5, 1.185), (1.9, 1.31), (2.3, 1.39), (2.7, 1.38), (3.0, 1.27),
               (3.45, 1.0), (3.7, .965), (4.1, .93), (4.45, .87), (4.68, .77), (L, .64)],
          belt=[(0, .85), (.5, .92), (1.5, .95), (3.0, .92), (3.6, .88), (4.2, .80), (L, .60)],
          width=[(0, .86), (.25, .955), (.7, 1.0), (L - .8, 1.0), (L - .25, .965), (L, .86)],
          wins=[(1.97, 3.12), (1.5, 1.86)], ws=(2.95, 3.45), bl=(1.1, 1.95), roof_carbon=(1.95, 2.95),
          trim=.06, tumble=.38, subdiv=1, mirror_stalk=True, liner_in=.07, lend=.6, pend=3.0, head2=True, ltail=True,
          head=dict(xi=.46, xo=.935, top=.07, h=.07), tail=dict(xi=.44, xo=.985, top=.015, h=.075),
          grille=dict(w=.01, top=.3, h=.01, chrome=False), no_grille=True, cowl=L - .97 - 1.0, door_w=1.08, rdoor_w=0.0, intake_h=.12, intake_w=.7,
          exhaust=None, no_plate=True, mirror_size=1.1, door_front=.0)


def coupe_section(y,w,base,b,h,lod):
    # G82-specific surfacing. Rear haunch rolls into a narrow greenhouse.
    # Two long character lines diverge from the front wheel arch to the sill.
    t=y+L/2
    def bell(mid,r):
        return math.exp(-((t-mid)/r)**2)
    rear=bell(.94,.661)
    front=bell(3.815,.487)
    door=bell(2.34,.897)
    arch=max(rear,front)
    shoulder=min(w+.014,.969)+.023*arch-.018*door
    skirt=min(base+.067,b-.026)
    span=b-skirt
    rows=[(0,base),(.72*w,base),(.942*w,base+.009),(.965*w,skirt)]
    cat=['u','u','t']
    for u,inset,scoop in [
        (.06,.035,.004),(.145,.023,.008),(.19,.019,.012),
        (.24,.021,.017),(.44,.015,.03),(.64,.009,.013),
        (.757,.004,.003),(.79,.002,.002),(.82,.003,.004),
        (.9,.004,.005),(.962,.012,.007),(1,.033,.014)]:
        z=skirt+span*(u+door*.036*sin(2*pi*u))
        rows.append((shoulder-inset-scoop*door+.014*arch*sin(pi*u),z))
        cat.append('s')
    h=max(h,b+.043)
    drop=min(.057,.35*(h-b))
    x0=rows[-1][0]
    roof=x0-min(.242,(h-b)*(.455+.098*rear))-.014*arch
    for i in range(1,7):
        u=i/6
        rows.append((mix(x0,roof,u)+.015*sin(pi*u),mix(b,h-drop,u)))
        cat.append('w')
    # Crown, rain channel and paired bonnet ridges taper into the nose.
    for u in (.974,.93,.867,.767,.654,.587,.519,.46,.348,.23,.13,0):
        hood=bell(4.105,.55)
        ridge=.022*hood*math.exp(-((u-.587)/.068)**2)
        channel=.006*door*math.exp(-((u-.93)/.021)**2)
        rows.append((roof*u,h-drop*u**3+ridge-channel))
        cat.append('c')
    return rows,cat


SP.update(section=coupe_section,crown_n=12)


def kidneys(car,geo,lod):
    # Loft the two intake surrounds against the actual swept nose.
    ztop=geo['top'](L/2)-.032
    low=.227
    for side in (-1,1):
        def panel(i,j,offset=.009):
            half=.143+.029*sin(pi*i)+.014*i
            x=side*(.027+half*2*j)
            return car.skin.front(x,mix(low,ztop,i),offset)
        car.add(B.proj_grid(car.skin,panel,9,10,B.UNDER,'kidney'))
        # Swept smoked headlight housings, two projectors and bent LED guides.
        def optical(u,v,depth):
            x=.389+.471*u
            z=.55+.083*u*u+.015*sin(pi*u)
            span=.056+.061*sin(pi*u)**.63
            return car.skin.front(side*x,z+span*v,depth)
        car.add(B.proj_grid(car.skin,lambda i,j: optical(j,i,.018),4,28,B.UNDER,'lamp_recess'))
        for offset in (.277,.705):
            def optic(i,j):
                a=j*2*pi
                return optical(offset+.079*i*cos(a),.55+.295*i*sin(a),.029)
            car.add(B.proj_grid(car.skin,optic,2,16 if not lod else 8,B.CHROME,'lens_ring'))
            def eye(i,j):
                a=j*2*pi
                return optical(offset+.061*i*cos(a),.55+.244*i*sin(a),.033)
            car.add(B.proj_grid(car.skin,eye,2,16 if not lod else 8,'plastic|#19262e','projector'))
            uv=[(-.173,.667),(-.106,.204),(.022,.153),(.122,.229),(.166,.661)]
            pts=[optical(offset+u,v,.038) for u,v in uv]
            if all(p is not None for p in pts):
                car.add(C.tube('halo',pts,.0075,B.HEAD,7))
        def duct(i,j):
            x=.405+.385*j+.045*i
            z=.205+.024*j+.195*i*(.84+.16*j)
            return car.skin.front(side*x,z,.012)
        car.add(B.proj_grid(car.skin,duct,5,14,B.UNDER,'brake_cooling'))
        if lod:continue
        for k in range(1,10):
            def slat(i,j):
                return panel((k+.25*i)/10,j,.021)
            car.add(B.proj_grid(car.skin,slat,1,10,CARBON,'louvre'))
        for edge in (0,1):
            pts=[panel(j/16,edge,.026) for j in range(17)]
            if all(p is not None for p in pts):
                car.add(C.tube('kidney_rim',pts,.011,B.TRIM,8))
        for k in range(5):
            a,b=sorted([side*.48,side*.76])
            car.front_plate(a,b,.27+.028*k,.286+.028*k,B.UNDER,'intake',.016,9,1)


def splitter(car, geo, lod):
    sk = car.skin
    g = SP['g']
    xs = [-.56 + 1.12 * i / 14 for i in range(15)]
    zz = g + .055
    rows = [[], []]
    for x in xs:
        p = sk.front(x, zz, 0.)
        if p is None:
            return
        rows[0].append((x, p[1] - .2 + abs(x) * .06, g + .045))
        rows[1].append((x, p[1] + .014, g + .045))
    v, f = C.grid(rows)
    o = C.build('splitter', v, f, None, [CARBON])
    K.modifier(o, 'SOLIDIFY', thickness=.022, offset=1.)
    car.add(o)


def aero(car, geo, lod):
    hw = geo['hw']
    g = SP['g']
    top = geo['top']
    splitter(car, geo, lod)
    for s in (-1, 1):
        car.add(K.finish(K.box('skirt', (.06, 1.9, .05), (s * (hw * .975), 0, g + .075), CARBON), bevel=.012, segments=2))
    car.rear_plate(-.8 * hw, .8 * hw, g + .01, g + .17, CARBON, 'diffuser', .02, 12 if lod == 0 else 3, 2)
    if lod == 0:
        for k in range(-3, 4):
            car.add(K.finish(K.box('fin', (.012, .12, .1), (k * .17, -L / 2 + .05, g + .075), CARBON), bevel=.003, segments=1))
        for x in (-.445, -.322, .322, .445):
            car.add(K.cylinder('tipc', .044, .1, (x, -L / 2 + .01, g + .12), 'chrome', 20, (pi / 2, 0, 0), radius_top=.043))
            car.add(K.cylinder('tipi', .035, .105, (x, -L / 2 + .005, g + .12), 'plastic|#050606', 16, (pi / 2, 0, 0)))
    zl = top(-L / 2 + .2) + .006
    car.add(K.finish(K.box('lip', (1.16, .1, .026), (0, -L / 2 + .27, zl + .01), CARBON, (-.18, 0, 0)), bevel=.01, segments=2))
    for s in (-1, 1):
        y0 = geo['fy'] - geo['archR'] - .24
        car.side_plate(y0, y0 + .22, .46, .52, B.UNDER, 'gill', .004, s, 5, 1)
        car.side_plate(y0, y0 + .22, .54, .545, CARBON, 'gillline', .006, s, 5, 1)


def _torus(R, r, u, v):
    verts, faces = [], []
    for i in range(u):
        a = 2 * pi * i / u
        for j in range(v):
            b = 2 * pi * j / v
            rad = R + r * cos(b)
            verts.append((rad * cos(a), r * sin(b), rad * sin(a)))
    for i in range(u):
        for j in range(v):
            a, b = i * v + j, i * v + (j + 1) % v
            c, d = ((i + 1) % u) * v + (j + 1) % v, ((i + 1) % u) * v + j
            faces.append((a, b, c, d))
    return verts, faces


def cabin(car, geo, lod):
    """Dashboard, steering wheel, seats, console and door cards (dark leather)."""
    if lod > 0:
        return
    parts = []
    ycow = 3.55 - L / 2
    parts.append(K.finish(K.box('dash', (1.42, .46, .2), (0, ycow - .35, .84), LEATHER), bevel=.04, segments=2))
    parts.append(K.finish(K.box('binnacle', (.42, .22, .16), (-.36, ycow - .52, .95), LEATHER), bevel=.04, segments=2))
    parts.append(K.finish(K.box('screen', (.36, .02, .12), (.05, ycow - .53, .97), 'plastic|#07090b', (.12, 0, 0)), bevel=.004, segments=1))
    parts.append(K.finish(K.box('gauges', (.3, .01, .09), (-.36, ycow - .6, .95), 'emissive_cool'), bevel=.002, segments=1))
    parts.append(K.finish(K.box('console', (.28, 1.1, .3), (0, ycow - 1.0, .45), LEATHER), bevel=.03, segments=2))
    v, f = _torus(.18, .017, 32, 10)
    wheel = K.mesh('wheel', v, f, LEATHER)
    wheel.rotation_euler = (math.radians(-62), 0, 0)
    wheel.location = (-.36, ycow - .78, .92)
    parts.append(wheel)
    parts.append(K.finish(K.cylinder('hub', .045, .04, (-.36, ycow - .8, .91), ALC, 18, (math.radians(-62), 0, 0)), bevel=.008, segments=1))
    parts.append(K.cylinder('column', .028, .36, (-.36, ycow - .6, .84), ALC, 10, (math.radians(-62), 0, 0)))
    for x in (-.36, .36):
        for o, bv in ((K.box('cushion', (.5, .52, .13), (x, ycow - 1.45, .38), LEATHER), .04),
                      (K.box('seatback', (.5, .13, .62), (x, ycow - 1.77, .7), LEATHER, (-.22, 0, 0)), .05),
                      (K.box('headrest', (.26, .1, .22), (x, ycow - 1.84, 1.12), LEATHER, (-.22, 0, 0)), .04)):
            parts.append(K.finish(o, bevel=bv, segments=2))
        for sx in (-1, 1):
            parts.append(K.finish(K.box('bolster', (.07, .14, .5), (x + sx * .22, ycow - 1.77, .68), LEATHER, (-.22, 0, 0)), bevel=.025, segments=1))
        parts.append(K.finish(K.box('stitch', (.03, .005, .5), (x, ycow - 1.7, .7), STITCH, (-.22, 0, 0)), bevel=0))
    parts.append(K.finish(K.box('rearseat', (1.3, .5, .12), (0, ycow - 2.5, .42), LEATHER), bevel=.04, segments=2))
    parts.append(K.finish(K.box('rearback', (1.3, .12, .5), (0, ycow - 2.78, .72), LEATHER, (-.3, 0, 0)), bevel=.04, segments=2))
    for s in (-1, 1):
        parts.append(K.finish(K.box('doorcard', (.039, 1.24, .436), (s * .752, .18, .603), ALC), bevel=.02, segments=1))
    for p in parts:
        car.add(p)


def extra(car, geo, lod):
    kidneys(car, geo, lod)
    if lod == 0:
        car.add(K.finish(K.box('front_lip',(1.48,.125,.039),(0,L/2-.071,.177),CARBON),bevel=.015,segments=3))
    aero(car, geo, lod)
    cabin(car, geo, lod)
    if lod==0:
        car.add(K.box('footwell',(1.54,2.55,.07),(0,-.28,.25),LEATHER))
        for side in (-1,1):
            for z,mat in [(.76,ALC),(.79,STITCH),(.69,LEATHER)]:
                car.add(K.finish(K.box('door_trim',(.066,.92,.019 if z!=.69 else .075),(side*.729,.14,z),mat),bevel=.007,segments=2))
            car.add(K.finish(K.box('door_pull',(.04,.16,.028),(side*.697,.315,.75),B.CHROME),bevel=.008,segments=2))
            for j in range(1):
                x=side*.715
                car.rear_plate(x-.011,x+.011,.262,.394,B.TAIL,'reflector',.026,2,3)
        car.rear_plate(-.69,.69,.33,.36,CARBON,'bumper_lip',.017,17,2)
        car.rear_plate(-.314,.314,.605,.758,B.UNDER,'plate_surround',.013,17,3)
        for side in (-1,1):
            def ribbon(i,u):
                z=.765+.024*cos(2*pi*u)+.028*u+.019*u**9
                return car.skin.rear(side*(.294+.52*u),z+.022*(i-.5),.029)
            car.add(B.proj_grid(car.skin,ribbon,2,34,B.TAIL,'continuous_tail'))
            def surround(i,u):
                z=.765+.024*cos(2*pi*u)+.028*u+.019*u**9
                return car.skin.rear(side*(.288+.529*u),z+(.054+.022*u)*(i-.5),.018)
            car.add(B.proj_grid(car.skin,surround,3,34,B.UNDER,'smoked_housing'))
            car.rear_plate(side*.55-.095,side*.55+.095,.403,.42,CARBON,'vent',.017,7,1)
        car.rear_plate(-.72,.72,.378,.397,CARBON,'trimline',.021,17,2)
        for r,delta,mat in [(.044,.012,B.CHROME),(.039,.016,B.UNDER)]:
            car.add(K.cylinder('boot_roundel',r,.007,(0,-L/2-delta,.814),mat,32,(pi/2,0,0)))
        for index,material in enumerate(('plastic|#55a4ce','plastic|#143589','plastic|#c42b26')):
            car.add(K.box('motorsport_stripe',(.016,.012,.034),(.416+index*.019,-L/2+.007,.851),material,(0,.32,0)))
        for j in range(-2,3):
            car.add(K.finish(K.box('diffuser_fin',(.017,.245,.105),(j*.128,-L/2+.105,.181),CARBON),bevel=.005,segments=2))





def split_doors(body):
    # Separate the sheet metal, door cards and frameless glass together.
    import bmesh
    bm=bmesh.new()
    bm.from_mesh(body.data)
    for axis,value in [(0,-.625),(0,.625),(1,-.456),(1,.817),(2,.256),(2,1.311)]:
        co=[0.,0.,0.]
        normal=co.copy()
        co[axis]=value
        normal[axis]=1.
        bmesh.ops.bisect_plane(bm,geom=list(bm.verts)+list(bm.edges)+list(bm.faces),dist=.00001,plane_co=co,plane_no=normal)
    def region(f):
        x,y,z=f.calc_center_median()
        if -.456<y<.817 and .256<z<1.311 and abs(x)>.625:
            return 1 if x>0 else -1
        return 0
    doors=[]
    for k,label in [(-1,'DriverLeaf'),(1,'PassengerLeaf'),(0,'body')]:
        data=bm.copy()
        bmesh.ops.delete(data,geom=[f for f in data.faces if region(f)!=k],context='FACES')
        if k:
            door=body.copy()
            door.data=body.data.copy()
            door.name=label
            bpy.context.scene.collection.objects.link(door)
            doors.append(door)
        else:
            door=body
        data.to_mesh(door.data)
        data.free()
    bm.free()
    return doors


def build():
    K.reset()
    out = []
    for lod in range(2):
        body, geo = A.assemble('m4', SP, lod, extra=extra)
        body.name = 'body'
        objs = [body]
        if lod == 0:
            objs += split_doors(body)
            objs += A.markers(SP, geo)
            sk = C.Skin(body)
            top = geo['top']
            pf = sk.front(0, SP['g'] + .33, 0) or (0, L / 2, SP['g'] + .33)
            pr = sk.rear(0, .681, .023) or (0, -L / 2, .8)
            for nm, p in (('plate_F', pf), ('plate_R', pr)):
                e = bpy.data.objects.new(nm, None)
                bpy.context.scene.collection.objects.link(e)
                e.location = (0, p[1], p[2])
                objs.append(e)
        out.append(objs)
    for m in bpy.data.materials:
        m.use_backface_culling = False
    K.lods(out)
    K.export('car_m4', title='BMW M4 (procjena)', group='Vozila', status='estimated')


build()
