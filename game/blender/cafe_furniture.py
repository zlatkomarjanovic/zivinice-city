"""Street-cafe furniture seen on the Bulevar terraces (Walk01 09:50 to 11:00):
dark synthetic-rattan armchairs on aluminium legs, white square tables,
bentwood and folding chairs, square parasols with heavy bases, planters.
Dimensions are typical commercial hospitality sizes. Shapes and colours are
visual estimates from the walk video and press photographs."""
import math, os, sys
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from shop_lib import *
from mathutils import Vector

RAT = 'plastic|#2a2a2c'
ALU = 'aluminium'
BLK = 'iron_black'
WOOD = 'wood_natural|#a8794a'
WOODD = 'wood_painted|#3b2a20'


def rattan_chair():
    P = fresh()
    # seat: woven top on a rattan frame
    P.box(RAT, (.5, .5, .04), (0, 0, .43), .012)
    for i in range(9):
        P.cyl(RAT, .011, .48, (0, -.2 + i * .05, .459), axis='x', seg=8)
    # front and back legs, aluminium tube, back legs sweep up to the back frame
    for sx in (-1, 1):
        P.cyl(ALU, .014, .43, (sx * .22, -.22, .215), seg=10)
        P.rod(ALU, (sx * .22, .21, .0), (sx * .22, .25, .45), .014)
        P.rod(ALU, (sx * .22, .25, .45), (sx * .22, .27, .88), .013)
        P.cyl(BLK, .016, .02, (sx * .22, -.22, .008), seg=10)
        P.cyl(BLK, .016, .02, (sx * .22, .21, .008), seg=10)
    P.box(ALU, (.46, .02, .02), (0, -.22, .12), .003)
    P.box(ALU, (.46, .02, .02), (0, .22, .12), .003)
    # back: curved woven rails
    for i in range(7):
        z = .5 + i * .055
        P.box(RAT, (.5, .034, .04), (0, .25 + .006 * i, z), .012, rot=(-.14, 0, 0))
    P.box(RAT, (.5, .05, .05), (0, .275, .9), .015, rot=(-.14, 0, 0))
    # arms
    for sx in (-1, 1):
        P.box(RAT, (.06, .46, .035), (sx * .27, -.01, .64), .01)
        P.rod(RAT, (sx * .27, -.2, .43), (sx * .27, -.2, .64), .015)
        P.box(RAT, (.045, .46, .03), (sx * .27, -.01, .5), .008)
    return P


def alu_chair():
    P = fresh()
    P.box(WOOD, (.42, .42, .03), (0, 0, .45), .008)
    for sx in (-1, 1):
        P.rod(BLK, (sx * .19, -.19, 0), (sx * .19, -.19, .45), .011)
        P.rod(BLK, (sx * .19, .19, 0), (sx * .2, .21, .45), .011)
        P.rod(BLK, (sx * .2, .21, .45), (sx * .2, .23, .86), .011)
    P.box(BLK, (.42, .02, .02), (0, -.19, .17), .003)
    P.box(BLK, (.42, .02, .02), (0, .2, .17), .003)
    P.box(WOOD, (.42, .02, .09), (0, .226, .74), .005)
    P.box(WOOD, (.42, .02, .09), (0, .224, .6), .005)
    return P


def wood_chair():
    P = fresh()
    P.box(WOOD, (.44, .43, .04), (0, 0, .45), .01)
    for sx in (-1, 1):
        for sy in (-1, 1):
            P.rod(WOODD, (sx * .19, sy * .19, 0), (sx * .2, sy * .2, .45), .018)
        P.rod(WOODD, (sx * .2, .2, .45), (sx * .19, .22, .9), .017)
    for z in (.18,):
        P.box(WOODD, (.4, .025, .025), (0, -.19, z), .005)
        P.box(WOODD, (.4, .025, .025), (0, .19, z), .005)
        P.box(WOODD, (.025, .36, .025), (-.19, 0, z), .005)
        P.box(WOODD, (.025, .36, .025), (.19, 0, z), .005)
    P.box(WOODD, (.4, .03, .06), (0, .215, .87), .008, rot=(-.06, 0, 0))
    for x in (-.12, 0, .12):
        P.box(WOODD, (.03, .02, .3), (x, .212, .7), .005)
    return P


def table_square():
    P = fresh()
    P.box('plastic|#f4f3ee', (.7, .7, .028), (0, 0, .73), .006)
    P.box(ALU, (.714, .714, .014), (0, 0, .715), .003)
    P.cyl(ALU, .028, .7, (0, 0, .36), seg=14)
    P.cyl(ALU, .035, .015, (0, 0, .72), seg=14)
    P.box(BLK, (.5, .06, .025), (0, 0, .02), .006)
    P.box(BLK, (.06, .5, .025), (0, 0, .02), .006)
    P.cyl(BLK, .12, .02, (0, 0, .015), seg=18)
    # ashtray and napkin holder
    P.cyl('glass_dark', .055, .018, (.12, .1, .753), seg=14)
    P.box('plastic|#e8e2d2', (.07, .04, .1), (-.15, -.1, .792), .004)
    return P


def table_round_wood():
    P = fresh()
    P.cyl(WOOD, .4, .035, (0, 0, .73), seg=32, bevel=.006)
    P.cyl(BLK, .03, .7, (0, 0, .36), seg=12)
    P.cyl(BLK, .22, .03, (0, 0, .015), seg=24, bevel=.006)
    return P


def parasol(canopy, stripe):
    P = fresh()
    h, r, drop = 2.65, 1.5, .22
    # base plate with concrete weight
    P.box('concrete', (.55, .55, .09), (0, 0, .045), .018)
    P.box(BLK, (.58, .58, .012), (0, 0, .096), .004)
    P.cyl(ALU, .032, h, (0, 0, h / 2 + .09), seg=14)
    P.cyl(ALU, .05, .12, (0, 0, .15), seg=14)
    # canopy: pyramid in 8 triangular panels, tinted fabric, plus valance
    ap = (0, 0, h + .26)
    e = h
    corners = [(-r, -r, e), (r, -r, e), (r, r, e), (-r, r, e)]
    verts = [ap] + corners
    faces = [(0, 1, 2), (0, 2, 3), (0, 3, 4), (0, 4, 1)]
    # flip to face up/out
    P.mesh('fabric_awning|' + canopy, verts, [(0, 2, 1), (0, 3, 2), (0, 4, 3), (0, 1, 4)], .0)
    # valance
    for (a, b) in [((-r, -r), (r, -r)), ((r, -r), (r, r)), ((r, r), (-r, r)), ((-r, r), (-r, -r))]:
        P.mesh('fabric_awning|' + stripe, [(a[0], a[1], e), (b[0], b[1], e), (b[0], b[1], e - drop), (a[0], a[1], e - drop)],
               [(0, 1, 2, 3), (3, 2, 1, 0)])
    # ribs under the fabric, tip finial
    for (cx, cy) in [(-r, -r), (r, -r), (r, r), (-r, r)]:
        P.rod(ALU, (0, 0, h - .05), (cx * .96, cy * .96, e - .02), .009, seg=6)
    P.cyl(ALU, .02, .06, (0, 0, h + .29), seg=8, r2=.006)
    P.cyl(ALU, .045, .07, (0, 0, h - .03), seg=12)
    return P


def planter_trough(col):
    P = fresh()
    L, W, H = 1.2, .42, .46
    P.box('concrete|' + col, (L, W, H), (0, 0, H / 2), .02)
    P.box('concrete|' + col, (L + .06, W + .06, .05), (0, 0, H - .02), .015)
    P.box('soil_field|#3a2d22', (L - .12, W - .12, .02), (0, 0, H + .004), .0)
    return P


def _blob(P, leaf, loc, scale, rot):
    # Folded branchlets over a small opaque core. Use a private stream so
    # varying tessellation does not change the distribution of the next plants.
    import random
    rng = random.Random(round(1e5 * (loc[0]+7*loc[1]+19*loc[2])))
    conifer = leaf.startswith('leaf_cypress')
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=1, radius=.74)
    for i in range(13):
        a = i*2.399963 + rng.random()*.4
        el = rng.uniform(-.63,.97)
        radial = Vector((math.cos(a)*math.cos(el),math.sin(a)*math.cos(el),math.sin(el)))
        width = Vector((-math.sin(a), math.cos(a), 0)) * (.146 if conifer else .21)
        start = radial*.43
        end = radial*rng.uniform(.93,1.22) + Vector((0,0,.51 if conifer else .23))
        mid = (start+end)*.5
        ridge = mid + Vector((0,0,.095))
        u,v,w,x,y = [bm.verts.new(z) for z in (start,mid-width,end,mid+width,ridge)]
        for f in [(u,v,y),(v,w,y),(w,x,y),(x,u,y)]:
            bm.faces.new(f)
    me = bpy.data.meshes.new('foliage')
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new('foliage', me)
    bpy.context.scene.collection.objects.link(o)
    mat=K.mat(leaf, leaf.split('|')[1], .84)
    mat.use_backface_culling=False
    o.data.materials.append(mat)
    o.scale = scale
    o.location = loc
    o.rotation_euler = rot
    P._add(o, leaf, 0)


def cypress():
    """Columnar cypress or juniper in a pot, as lining the terraces. Many small
    overlapping tufts give a soft feathered outline instead of a few big facets."""
    P = fresh()
    import random
    random.seed(7)
    P.cyl('concrete|#8c6a52', .22, .4, (0, 0, .2), seg=18, r2=.17, bevel=.015)
    P.cyl('concrete|#8c6a52', .245, .05, (0, 0, .4), seg=18, bevel=.01)
    P.cyl('soil_field|#3a2d22', .2, .02, (0, 0, .42), seg=14)
    P.cyl('bark_oak|#4a3a2a', .02, 1.0, (0, 0, .9), seg=6, bevel=0)
    leaf = 'leaf_cypress|#2f5a34'
    for i in range(170):
        t = random.random() ** .8
        z = .5 + t * 1.55
        prof = math.sin(math.pi * (.1 + .9 * (1 - t) ** .55)) * .27 + .035
        a = random.random() * 6.28
        d = prof * (.35 + .65 * random.random())
        s = (.07 + .05 * random.random()) * (1.1 - .45 * t)
        _blob(P, random.choice([leaf, 'leaf_cypress|#3f7141', 'leaf_cypress|#264a2c']), (math.cos(a) * d, math.sin(a) * d, z), (s * 1.2, s * 1.2, s * 1.9), (random.random() * .8, random.random() * .8, random.random() * 6))
    return P


def ball_shrub():
    P = fresh()
    import random
    random.seed(11)
    P.cyl('concrete|#b9b4a8', .3, .45, (0, 0, .225), seg=20, r2=.24, bevel=.02)
    leaf = 'leaf_buxus|#3d6a36'
    for i in range(120):
        a = random.random() * 6.28
        el = random.random() * 1.45
        r = .3 * (.55 + .45 * random.random())
        loc = (math.cos(a) * math.cos(el) * r, math.sin(a) * math.cos(el) * r, .72 + math.sin(el) * r * .9)
        s = .075 + .04 * random.random()
        _blob(P, random.choice([leaf, 'leaf_buxus|#4c7d3f', 'leaf_buxus|#2f5a30']), loc, (s, s, s * .9), (random.random(), random.random(), random.random() * 6))
    return P


def menu_board():
    P = fresh()
    for sx in (-1, 1):
        P.rod(WOODD, (sx * .22, -.28, .0), (sx * .2, 0, .98), .014)
        P.rod(WOODD, (sx * .22, .28, .0), (sx * .2, 0, .98), .014)
    P.box(WOODD, (.5, .03, .72), (0, -.02, .64), .006, rot=(.12, 0, 0))
    P.box('plastic|#1d2a22', (.44, .01, .62), (0, -.043, .64), .003, rot=(.12, 0, 0))
    P.rod(WOODD, (-.2, .0, .98), (.2, 0, .98), .02)
    P.box('plastic|#e8e6dc', (.3, .008, .03), (0, -.05, .88), .002, rot=(.12, 0, 0))
    for i in range(5):
        P.box('plastic|#d7d3c6', (.26 - .03 * (i % 2), .008, .014), (0, -.05, .76 - i * .09), .002, rot=(.12, 0, 0))
    return P


def icecream_freezer():
    P = fresh()
    W, D, H = 1.3, .72, .98
    P.box('paint_gloss|#f2f2ee', (W, D, .62), (0, 0, .42 + .0), .02)
    P.box(ALU, (W + .02, D + .02, .04), (0, 0, .1), .008)
    # sliding glass lid
    P.box('glass', (W - .08, D - .08, .02), (0, 0, .76), .003)
    P.box(ALU, (W, .035, .06), (0, -D / 2 + .01, .76), .006)
    P.box(ALU, (W, .035, .06), (0, D / 2 - .01, .76), .006)
    P.box('emissive_cool', (W - .1, .01, .1), (0, -D / 2 - .002, .55), .0)
    for i in range(6):
        P.box('paint|#d8532e' if i % 2 else 'paint|#3d8fc4', (.16, .16, .18), (-.5 + i * .2, 0, .64), .01)
    # canopy sign on a pole
    P.cyl(ALU, .02, 1.2, (-.58, D / 2 - .05, 1.1), seg=8)
    P.cyl('paint_gloss|#f2c44a', .2, .5, (-.58, D / 2 - .05, 1.85), seg=16, r2=.02)
    for sx in (-1, 1):
        P.cyl('rubber', .06, .035, (sx * .5, -.3, .06), axis='x', seg=14)
    return P


# -- exports ---------------------------------------------------------------
G = 'Terase'
if '--plants-only' not in sys.argv:
    export('cafe_chair_rattan', rattan_chair(), 'Fotelja od ratana, terasa', G, 'estimated', lod_ratio=.3)
    export('cafe_chair_alu', alu_chair(), 'Bistro stolica, aluminij i drvo', G, 'estimated')
    export('cafe_chair_wood', wood_chair(), 'Drvena stolica', G, 'estimated', lod_ratio=.4)
    export('cafe_table_square', table_square(), 'Kvadratni stol, bijela ploca', G, 'estimated')
    export('cafe_table_round', table_round_wood(), 'Okrugli drveni stol', G, 'estimated')
    export('cafe_parasol_green', parasol('#1f6b3f', '#f1efe4'), 'Suncobran 3x3, zeleni', G, 'estimated')
    export('cafe_parasol_red', parasol('#a8262c', '#f1efe4'), 'Suncobran 3x3, crveni', G, 'estimated')
    export('cafe_parasol_cream', parasol('#e8dec4', '#8b6f4e'), 'Suncobran 3x3, krem', G, 'estimated')
    export('cafe_planter_trough', planter_trough('#b3a99a'), 'Betonska zardinjera', G, 'estimated')
    export('cafe_menu_board', menu_board(), 'Tabla s jelovnikom', G, 'estimated')
    export('cafe_icecream_freezer', icecream_freezer(), 'Škrinja za sladoled', G, 'estimated')
export('centre_cypress_pot', cypress(), 'Čempres u posudi', 'Zelenilo', 'procedural', lod_ratio=.25)
export('centre_shrub_ball', ball_shrub(), 'Šimšir kugla u posudi', 'Zelenilo', 'procedural', lod_ratio=.3)
