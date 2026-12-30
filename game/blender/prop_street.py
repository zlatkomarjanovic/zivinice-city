"""Street furniture kit for Zivinice (prefix prop_). Run headless:
    blender -b --factory-startup --python-exit-code 1 -P blender/prop_street.py
Writes one GLB per asset into ../Assets/Kit. Dimensions follow common Bosnian and
EU practice (EN 12899 sign sizes, 9 m distribution poles, EN 1317 W-beam rail).
All shapes are judged by eye from reference, so status is 'estimated'.
Wire attachment points of the utility poles are documented in roadkit.js."""
import math, os, sys
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh
from mathutils import Vector
import zvkit as K

GALV = 'metal_galvanized|#9aa09f'
PAINT_GREY = 'metal_painted|#7d8480'
STEEL = 'steel'
IRON = 'iron_black'
CONC = 'concrete_weathered|#aaa8a1'
TIMBER = 'wood_natural|#5e4b3a'
CERAMIC = 'plastic|#6b5a4c'
GLASS = 'glass'
RUBBER = 'rubber'
WHITE = 'metal_painted|#f1f0e8'
RED = 'metal_painted|#c3262b'
BLUE = 'metal_painted|#1b5ba6'
YELLOW = 'metal_painted|#f2b705'
BLACK = 'metal_painted|#16181b'


def recalc(o):
    bm = bmesh.new(); bm.from_mesh(o.data)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(o.data); bm.free()
    return o


def lathe(name, profile, material, sides=16, loc=(0, 0, 0)):
    """Solid of revolution about Z. profile [(radius, z)] bottom to top, radius > 0."""
    n = len(profile); verts = []; faces = []
    for r, z in profile:
        for s in range(sides):
            a = 2 * math.pi * s / sides
            verts.append((r * math.cos(a), r * math.sin(a), z))
    for i in range(n - 1):
        for s in range(sides):
            a = i * sides + s; b = i * sides + (s + 1) % sides
            faces.append((a, b, b + sides, a + sides))
    faces.append(tuple(reversed(range(sides)))); faces.append(tuple(range((n - 1) * sides, n * sides)))
    o = recalc(K.mesh(name, verts, faces, material)); o.location = loc
    return o


def sweep(name, pts, r, material, sides=10, r_end=None):
    """Tube along a polyline of Blender coordinates."""
    r_end = r if r_end is None else r_end
    n = len(pts); verts = []; faces = []
    for i, p in enumerate(pts):
        a = Vector(pts[max(i - 1, 0)]); b = Vector(pts[min(i + 1, n - 1)])
        t = (b - a).normalized()
        ref = Vector((0, 1, 0)) if abs(t.y) < .9 else Vector((1, 0, 0))
        u = t.cross(ref).normalized(); v = t.cross(u).normalized()
        rr = r + (r_end - r) * i / max(1, n - 1)
        for s in range(sides):
            ang = 2 * math.pi * s / sides
            verts.append(Vector(p) + u * math.cos(ang) * rr + v * math.sin(ang) * rr)
    for i in range(n - 1):
        for s in range(sides):
            a = i * sides + s; b = i * sides + (s + 1) % sides
            faces.append((a, b, b + sides, a + sides))
    faces.append(tuple(reversed(range(sides)))); faces.append(tuple(range((n - 1) * sides, n * sides)))
    return recalc(K.mesh(name, verts, faces, material))


def taper(name, w0, d0, w1, d1, h, material, z0=0.):
    a, b, c, d = w0 / 2, d0 / 2, w1 / 2, d1 / 2
    v = [(-a, -b, z0), (a, -b, z0), (a, b, z0), (-a, b, z0), (-c, -d, z0 + h), (c, -d, z0 + h), (c, d, z0 + h), (-c, d, z0 + h)]
    f = [(0, 3, 2, 1), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7)]
    return recalc(K.mesh(name, v, f, material))


def poly(n, r, rot=0.):
    return [(r * math.cos(rot + 2 * math.pi * i / n), r * math.sin(rot + 2 * math.pi * i / n)) for i in range(n)]


def plate(name, profile, y, thick, z, material, x=0.):
    """Flat sign layer in the XZ plane, front facing -Y, centred at (x, y, z)."""
    o = K.extrude_profile(name, profile, thick, material, axis='Y')
    o.location = (x, y, z)
    return o


def text(name, body, size, loc, material, extrude=.002):
    c = bpy.data.curves.new(name, 'FONT')
    c.body = body; c.size = size; c.extrude = extrude; c.align_x = 'CENTER'; c.align_y = 'CENTER'
    o = bpy.data.objects.new(name, c)
    bpy.context.scene.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    bpy.ops.object.convert(target='MESH')
    o = bpy.context.view_layer.objects.active
    o.data.materials.append(K.mat(material) if isinstance(material, str) else material)
    o.rotation_euler = (math.pi / 2, 0, 0)
    o.location = loc
    return o


def fin(o, bevel=.006, seg=2, sharp=40):
    K.finish(o, bevel=bevel, segments=seg, sharp=sharp)
    K.uv_metric(o)
    return o


def export(name, title, parts, lod=(.35, .12), status='estimated'):
    parts = [p for p in parts if p is not None]
    full = K.join(parts, name)
    levels = [[full]]
    if lod:
        for i, ratio in enumerate(lod):
            levels.append([K.decimated(full, ratio, name + '.lod%d' % (i + 1))])
    K.lods(levels)
    K.export(name, title=title, group='Ulična oprema', status=status)


# ------------------------------------------------------------------ lighting
def cobra_light():
    K.reset(); P = []
    pts = [(0, 0, 0)] + [(0.0, 0, z) for z in (1, 2, 3, 4, 5, 6, 7.0)]
    P.append(fin(sweep('pole', pts, .098, GALV, 14, .056), .004))
    P.append(fin(K.cylinder('flange', .16, .22, (0, 0, .11), GALV, 16), .01))
    P.append(fin(K.box('door', (.13, .03, .55), (0, -.13, .75), PAINT_GREY), .004))
    P.append(fin(K.cylinder('collar', .075, .06, (0, 0, 6.98), GALV, 14), .004))
    arm = [(0, 0, 6.95), (.03, 0, 7.3), (.18, 0, 7.55), (.55, 0, 7.67), (1.1, 0, 7.67), (1.6, 0, 7.6)]
    P.append(fin(sweep('arm', arm, .046, GALV, 10, .04), .003))
    prof = [(1.42, 7.43), (2.22, 7.43), (2.26, 7.50), (2.18, 7.62), (1.98, 7.70), (1.7, 7.68), (1.50, 7.60)]
    head = K.extrude_profile('head', prof, .34, 'metal_painted|#8f979b', axis='Y')
    P.append(fin(head, .018, 3))
    P.append(fin(K.box('lens', (.66, .26, .012), (1.84, 0, 7.425), 'glass_dark'), .004))
    P.append(fin(K.box('visor', (.72, .36, .02), (1.84, 0, 7.43), IRON), .006))
    P.append(fin(K.cylinder('photocell', .028, .05, (1.45, 0, 7.72), BLACK, 10), .003))
    export('prop_light_cobra', 'Rasvjeta tip kobra (M-18)', P)


def lantern():
    K.reset(); P = []
    P.append(fin(lathe('base', [(.16, 0), (.16, .08), (.11, .16), (.09, .5), (.075, .55)], IRON, 14), .004))
    P.append(fin(sweep('post', [(0, 0, .5), (0, 0, 3.5)], .066, IRON, 14, .05), .003))
    for z in (1.0, 3.4):
        P.append(fin(lathe('ring', [(.085, z), (.085, z + .05)], IRON, 14), .004))
    P.append(fin(K.box('crossarm', (.5, .03, .03), (0, 0, 3.52), IRON), .004))
    P.append(fin(lathe('seat', [(.14, 3.55), (.11, 3.6), (.2, 3.64)], IRON, 14), .005))
    P.append(fin(lathe('glass', [(.2, 3.64), (.21, 3.9), (.17, 4.15), (.12, 4.2)], 'glass|#e8e4d0', 14), .005))
    for i in range(4):
        a = i * math.pi / 2 + math.pi / 4
        P.append(fin(K.box('rib', (.012, .012, .56), (.19 * math.cos(a), .19 * math.sin(a), 3.9), IRON), .002))
    P.append(fin(lathe('cap', [(.22, 4.14), (.2, 4.22), (.08, 4.34), (.03, 4.42)], IRON, 14), .005))
    P.append(fin(lathe('finial', [(.018, 4.4), (.018, 4.5)], IRON, 8), .002))
    export('prop_light_lantern', 'Fenjer za pješačku zonu', P, lod=(.3, .1))


# ------------------------------------------------------------------ utility poles
def spools(P, x, y, zs, plate_h=None):
    """Vertical bracket with cylindrical spool insulators (LV open wire)."""
    lo, hi = min(zs) - .12, max(zs) + .12
    P.append(fin(K.box('bracket', (.02, .06, hi - lo), (x - .02, y, (lo + hi) / 2), GALV), .003))
    for z in zs:
        P.append(fin(K.cylinder('spool', .032, .08, (x + .035, y, z), CERAMIC, 10, rotation=(0, math.pi / 2, 0)), .004))
        P.append(fin(K.cylinder('spoolbolt', .009, .09, (x + .02, y, z), STEEL, 6, rotation=(0, math.pi / 2, 0)), 0))


def pin_insulator(P, x, y, z):
    P.append(fin(K.cylinder('pin', .012, .12, (x, y, z + .04), GALV, 6), 0))
    for k, (r, h) in enumerate(((.052, .018), (.046, .018), (.038, .018))):
        P.append(fin(lathe('ins', [(r, z + .02 + k * .03), (r * .85, z + .02 + k * .03 + h)], CERAMIC, 12, (x, y, 0)), .002))
    P.append(fin(lathe('inscap', [(.03, z + .115), (.02, z + .145)], CERAMIC, 10, (x, y, 0)), 0))


LV_Z = (6.9, 7.2, 7.5, 7.8)


def pole_concrete(mv=False, transformer=False):
    K.reset(); P = []
    h = 9.0
    P.append(fin(taper('pole', .23, .15, .15, .11, h, CONC), .006, 2))
    P.append(fin(K.box('foot', (.26, .2, .12), (0, 0, .06), CONC), .006))
    for z in (2.4, 3.0):
        P.append(fin(K.cylinder('hole', .018, .17, (0, 0, z), 'metal_rusty|#4a3d33', 8, rotation=(math.pi / 2, 0, 0)), 0))
    for z in (2.0, 3.8):  # climbing-arrest plate and number plate
        pass
    P.append(fin(K.box('plate', (.1, .01, .14), (0, -.085, 3.2), 'metal_painted|#d9d3b6'), .002))
    spools(P, .115, 0, LV_Z)
    if mv or transformer:
        P.append(fin(K.box('crossarm', (1.75, .07, .09), (0, 0, 8.55), GALV), .005))
        for dx in (-.72, 0, .72):
            pin_insulator(P, dx, 0, 8.6)
        for dx in (-.35, .35):
            P.append(fin(K.box('brace', (.03, .03, .55), (dx * 1.2, 0, 8.3), GALV, rotation=(0, -dx * 1.6, 0)), .003))
    if transformer:
        P.append(fin(K.box('platform', (.9, .5, .05), (0, -.32, 5.6), GALV), .004))
        P.append(fin(K.box('support', (.05, .35, .05), (-.3, -.17, 5.6), GALV), .003))
        P.append(fin(K.box('support', (.05, .35, .05), (.3, -.17, 5.6), GALV), .003))
        tank = lathe('tank', [(.3, 5.65), (.31, 5.7), (.31, 6.3), (.3, 6.38), (.24, 6.43)], 'metal_painted|#6f7c78', 16, (0, -.38, 0))
        P.append(fin(tank, .01))
        for k in range(6):
            P.append(fin(K.box('fin', (.015, .08, .55), (-.4 + .16 * k, -.38, 6.02), 'metal_painted|#6f7c78'), .002))
        for dx in (-.14, 0, .14):
            P.append(fin(lathe('bushing', [(.04, 6.4), (.032, 6.48), (.04, 6.56), (.03, 6.62), (.04, 6.7), (.025, 6.78)], CERAMIC, 10, (dx, -.38, 0)), .002))
        for dx in (-.55, 0, .55):
            P.append(fin(K.cylinder('cutout', .03, .45, (dx, -.1, 8.0), CERAMIC, 8, rotation=(0, -.3, 0)), .003))
    name = 'prop_pole_transformer' if transformer else 'prop_pole_concrete_mv' if mv else 'prop_pole_concrete'
    export(name, 'Betonski stub' + (' s transformatorom' if transformer else ' (srednji napon)' if mv else ''), P, lod=(.3, .1))


def pole_timber():
    K.reset(); P = []
    h = 8.5
    P.append(fin(sweep('pole', [(0, 0, 0), (0, 0, h / 2), (0, 0, h)], .115, TIMBER, 12, .075), .003))
    P.append(fin(lathe('creosote', [(.117, 0), (.115, 1.1)], 'wood_natural|#2f2822', 12), .002))
    P.append(fin(K.box('tag', (.06, .01, .1), (0, -.1, 3.0), 'metal_painted|#d9d3b6'), .002))
    spools(P, .1, 0, LV_Z[:3])
    P.append(fin(K.box('crossarm', (1.5, .07, .09), (0, 0, 8.1), TIMBER), .005))
    for dx in (-.6, 0, .6):
        pin_insulator(P, dx, 0, 8.15)
    P.append(fin(K.box('bolt', (.02, .12, .02), (0, 0, 8.1), STEEL), 0))
    P.append(fin(K.box('stay', (.35, .02, .02), (.2, 0, 7.6), GALV, rotation=(0, .6, 0)), .002))
    export('prop_pole_timber', 'Drveni stub s izolatorima', P, lod=(.3, .1))


def cabinet(small=False):
    K.reset(); P = []
    w, d, h = (.55, .3, .95) if small else (1.2, .38, 1.3)
    P.append(fin(K.box('plinth', (w + .06, d + .06, .22), (0, 0, .11), CONC), .008))
    P.append(fin(K.box('body', (w, d, h), (0, 0, .22 + h / 2), 'metal_painted|#8e968f'), .01, 3))
    P.append(fin(K.box('roof', (w + .04, d + .04, .04), (0, 0, .24 + h), 'metal_painted|#6e766f'), .008))
    n = 1 if small else 2
    for i in range(n):
        x = (i - (n - 1) / 2) * (w / n)
        P.append(fin(K.box('door', (w / n - .02, .012, h - .1), (x, -d / 2 - .005, .22 + h / 2), 'metal_painted|#9aa29b'), .004))
        P.append(fin(K.box('handle', (.02, .02, .09), (x + (w / n) * .35, -d / 2 - .025, .22 + h * .5), STEEL), .004))
        for k in range(5):
            P.append(fin(K.box('louvre', (w / n * .6, .014, .018), (x, -d / 2 - .012, .22 + h - .25 - k * .04), 'metal_painted|#6e766f'), .002))
    P.append(fin(K.box('label', (.14, .006, .1), (-w * .3, -d / 2 - .014, .22 + h * .62), 'metal_painted|#f2b705'), .002))
    export('prop_cabinet_small' if small else 'prop_cabinet', 'Razvodni ormar', P, lod=(.4,))


# ------------------------------------------------------------------ traffic signs
def sign_pole(P, h=3.1):
    P.append(fin(sweep('post', [(0, 0, 0), (0, 0, h)], .0305, GALV, 12), .002))
    P.append(fin(K.cylinder('cap', .033, .02, (0, 0, h + .005), GALV, 12), .002))


def clamps(P, zc, half):
    for z in (zc - half * .55, zc + half * .55):
        P.append(fin(K.box('clamp', (.07, .05, .035), (0, -.04, z), GALV), .003))
        P.append(fin(K.box('clampback', (.09, .012, .04), (0, -.0305, z), GALV), .002))


Z_SIGN = 2.55


def sign_asset(name, title, builder, half=.3):
    K.reset(); P = []
    sign_pole(P)
    clamps(P, Z_SIGN, half)
    builder(P)
    export(name, title, P, lod=(.4,))


def sign_stop(P):
    P.append(plate('back', poly(8, .335, math.pi / 8), -.05, .004, Z_SIGN, WHITE))
    P.append(plate('face', poly(8, .32, math.pi / 8), -.054, .004, Z_SIGN, RED))
    P.append(text('txt', 'STOP', .17, (0, -.062, Z_SIGN), WHITE, .003))


def sign_yield(P):
    P.append(plate('back', [(-.45 * .72 * 1.05, 0), (.45 * .72 * 1.05, 0), (0, -.78 * .72 * 1.05)], -.05, .004, Z_SIGN + .24, WHITE))
    P.append(plate('face', [(-.5 * .56, .04), (.5 * .56, .04), (0, -.7 * .56)], -.054, .004, Z_SIGN + .22, RED))
    P.append(plate('inner', [(-.5 * .33, .0), (.5 * .33, .0), (0, -.7 * .33)], -.058, .004, Z_SIGN + .22 + .09, WHITE))


def sign_priority(P):
    P.append(plate('back', poly(4, .46, math.pi / 4), -.05, .004, Z_SIGN, BLACK))
    P.append(plate('mid', poly(4, .42, math.pi / 4), -.054, .004, Z_SIGN, WHITE))
    P.append(plate('face', poly(4, .31, math.pi / 4), -.058, .004, Z_SIGN, YELLOW))


def sign_noentry(P):
    P.append(plate('back', poly(32, .33, 0), -.05, .004, Z_SIGN, WHITE))
    P.append(plate('face', poly(32, .315, 0), -.054, .004, Z_SIGN, RED))
    P.append(plate('bar', [(-.23, -.055), (.23, -.055), (.23, .055), (-.23, .055)], -.058, .004, Z_SIGN, WHITE))


def sign_speed(value):
    def b(P):
        P.append(plate('back', poly(32, .33, 0), -.05, .004, Z_SIGN, WHITE))
        P.append(plate('ring', poly(32, .315, 0), -.054, .004, Z_SIGN, RED))
        P.append(plate('face', poly(32, .225, 0), -.058, .004, Z_SIGN, WHITE))
        P.append(text('txt', str(value), .24 if len(str(value)) == 2 else .2, (0, -.064, Z_SIGN), BLACK, .003))
    return b


def sign_blue_square(P, inner):
    P.append(plate('back', [(-.31, -.31), (.31, -.31), (.31, .31), (-.31, .31)], -.05, .004, Z_SIGN, WHITE))
    P.append(plate('face', [(-.295, -.295), (.295, -.295), (.295, .295), (-.295, .295)], -.054, .004, Z_SIGN, BLUE))
    inner(P)


def sign_parking(P):
    sign_blue_square(P, lambda P: P.append(text('txt', 'P', .42, (0, -.062, Z_SIGN), WHITE, .003)))


def sign_crossing(P):
    def inner(P):
        P.append(plate('tri', [(-.21, -.2), (.21, -.2), (0, .21)], -.058, .004, Z_SIGN, WHITE))
        z0 = Z_SIGN - .2
        P.append(plate('head', poly(14, .028, 0), -.062, .004, z0 + .28, BLACK, -.005))
        P.append(plate('torso', [(-.03, 0), (.03, 0), (.04, .12), (-.02, .12)], -.062, .004, z0 + .14, BLACK, -.012))
        P.append(plate('legL', [(-.025, 0), (.01, 0), (.025, .1), (-.01, .1)], -.062, .004, z0 + .045, BLACK, -.03))
        P.append(plate('legR', [(-.01, 0), (.03, 0), (.01, .1), (-.025, .1)], -.062, .004, z0 + .045, BLACK, .02))
    sign_blue_square(P, inner)


def sign_roundabout(P):
    P.append(plate('back', poly(32, .33, 0), -.05, .004, Z_SIGN, WHITE))
    P.append(plate('face', poly(32, .315, 0), -.054, .004, Z_SIGN, BLUE))
    for k in range(3):
        a0 = k * 2 * math.pi / 3 + .35
        arc = [(.17 * math.cos(a0 + t * 1.4), .17 * math.sin(a0 + t * 1.4)) for t in [i / 6 for i in range(7)]]
        arc2 = [(.115 * math.cos(a0 + t * 1.4), .115 * math.sin(a0 + t * 1.4)) for t in [i / 6 for i in range(7)]][::-1]
        P.append(plate('arrow', arc + arc2, -.058, .004, Z_SIGN, WHITE))
        a1 = a0 + 1.4
        tip = (.1425 * math.cos(a1 + .5), .1425 * math.sin(a1 + .5))
        l = (.2 * math.cos(a1 - .02), .2 * math.sin(a1 - .02)); r_ = (.085 * math.cos(a1 - .02), .085 * math.sin(a1 - .02))
        P.append(plate('head', [l, tip, r_], -.058, .004, Z_SIGN, WHITE))


def sign_info_street(P):
    """Blue rectangular direction plate, blank face (names would be invented)."""
    P.append(plate('back', [(-.45, -.15), (.45, -.15), (.45, .15), (-.45, .15)], -.05, .004, Z_SIGN, WHITE))
    P.append(plate('face', [(-.435, -.135), (.435, -.135), (.435, .135), (-.435, .135)], -.054, .004, Z_SIGN, BLUE))
    P.append(plate('arrow', [(-.3, -.015), (.2, -.015), (.2, -.07), (.37, 0), (.2, .07), (.2, .015), (-.3, .015)], -.058, .004, Z_SIGN, WHITE))


# ------------------------------------------------------------------ signals
def signal_head(P, x=0, y=0, z=0):
    P.append(fin(K.box('housing', (.34, .24, 1.0), (x, y, z), BLACK), .02, 3))
    for i, dz in enumerate((.3, 0, -.3)):
        P.append(fin(lathe('lens', [(.1, 0), (.095, .012)], ['plastic|#5a1a16', 'plastic|#5c4410', 'plastic|#124a2a'][i], 16, (x, y - .122, z + dz)), .002))
        P[-1].rotation_euler = (math.pi / 2, 0, 0)
        v = K.cylinder('visor', .125, .2, (x, y - .2, z + dz), BLACK, 16, rotation=(math.pi / 2, 0, 0))
        P.append(fin(v, .004))
    P.append(fin(K.box('backplate', (.5, .02, 1.2), (x, y + .125, z), 'metal_painted|#e9e7d2'), .006))


def signal_mast():
    K.reset(); P = []
    P.append(fin(sweep('pole', [(0, 0, 0), (0, 0, 6.6)], .13, GALV, 14, .08), .003))
    P.append(fin(K.cylinder('flange', .2, .12, (0, 0, .06), GALV, 14), .008))
    P.append(fin(K.box('door', (.18, .03, .6), (0, -.14, 1.0), PAINT_GREY), .004))
    P.append(fin(sweep('arm', [(0, 0, 6.1), (.04, 0, 6.4), (.5, 0, 6.5), (2.2, 0, 6.5), (4.2, 0, 6.45)], .06, GALV, 10, .045), .003))
    for hx in (2.0, 4.0):
        signal_head(P, hx, 0, 5.85)
    signal_head(P, .0, -.2, 3.2)
    export('prop_signal_mast', 'Semaforski stub s konzolom', P, lod=(.35,))


def signal_pole():
    K.reset(); P = []
    P.append(fin(sweep('pole', [(0, 0, 0), (0, 0, 3.6)], .06, GALV, 12), .003))
    signal_head(P, 0, -.2, 3.0)
    P.append(fin(K.box('button', (.12, .08, .2), (0, -.09, 1.1), YELLOW), .006))
    export('prop_signal_pole', 'Semafor na stubu', P, lod=(.4,))


# ------------------------------------------------------------------ street furniture
def bus_shelter():
    K.reset(); P = []
    W, D, H = 3.2, 1.55, 2.55
    for x in (-W / 2 + .04, W / 2 - .04):
        for y in (-D / 2 + .05, D / 2 - .05):
            P.append(fin(K.box('post', (.07, .07, H), (x, y, H / 2), 'metal_painted|#3d474b'), .006))
    P.append(fin(K.box('rafter', (W + .2, D + .2, .09), (0, 0, H + .045), 'metal_painted|#3d474b'), .012, 3))
    P.append(fin(K.box('roofsheet', (W + .1, D + .1, .03), (0, 0, H + .11), 'plastic|#7d9aa3'), .005))
    P.append(fin(K.box('gutter', (W + .2, .06, .06), (0, -D / 2 - .08, H + .02), 'metal_painted|#2c3336'), .006))
    for x0 in (-W / 2 + .04 + .035, -W / 6, W / 6):
        P.append(fin(K.box('backglass', (W / 3 - .07, .01, 1.6), (x0 + W / 6 - .035 + .035, D / 2 - .05, 1.28), 'glass|#bcd0d4'), .002))
    P.append(fin(K.box('sideglass', (.01, D - .2, 1.6), (W / 2 - .04, 0, 1.28), 'glass|#bcd0d4'), .002))
    P.append(fin(K.box('rail', (W - .2, .04, .05), (0, D / 2 - .05, .45), 'metal_painted|#3d474b'), .004))
    P.append(fin(K.box('seat', (1.8, .42, .05), (-.4, D / 2 - .4, .46), 'wood_natural|#8a6a45'), .006))
    for x in (-1.2, .4):
        P.append(fin(K.box('seatleg', (.05, .38, .46), (x, D / 2 - .4, .23), 'metal_painted|#3d474b'), .004))
    P.append(fin(K.box('slab', (W + .2, D + .2, .06), (0, 0, .03), CONC), .006))
    # advertising case on the end wall (blank poster, not invented text)
    P.append(fin(K.box('adframe', (.07, 1.15, 1.85), (-W / 2 + .12, .1, 1.3), 'metal_painted|#3d474b'), .01))
    P.append(fin(K.box('adpanel', (.02, .98, 1.68), (-W / 2 + .165, .1, 1.3), 'plastic|#cfd4c2'), .003))
    export('prop_bus_shelter', 'Autobusko stajalište', P, lod=(.35, .12))


def bench():
    K.reset(); P = []
    L = 1.8
    for x in (-.78, .78):
        P.append(fin(K.box('foot', (.1, .5, .05), (x, 0, .025), IRON), .006))
        P.append(fin(K.box('leg', (.06, .06, .42), (x, .02, .24), IRON), .005))
        P.append(fin(K.box('back', (.06, .05, .46), (x, .24, .62), IRON, rotation=(-.18, 0, 0)), .005))
        P.append(fin(K.box('arm', (.05, .48, .05), (x, -.0, .5), IRON), .005))
    for i in range(3):
        P.append(fin(K.box('seat', (L, .12, .045), (0, -.17 + i * .15, .47), TIMBER), .008))
    for i in range(2):
        P.append(fin(K.box('rest', (L, .045, .12), (0, .27 - i * .0, .62 + i * .15), TIMBER, rotation=(-.18, 0, 0)), .008))
    export('prop_bench', 'Klupa', P, lod=(.4, .15))


def bin_():
    K.reset(); P = []
    P.append(fin(lathe('body', [(.205, .06), (.215, .1), (.215, .75), (.205, .78)], 'metal_painted|#2f4a3d', 20), .004))
    P.append(fin(lathe('base', [(.17, .0), (.17, .06)], STEEL, 16), .004))
    P.append(fin(lathe('rim', [(.225, .76), (.225, .82), (.2, .84)], STEEL, 20), .004))
    P.append(fin(lathe('lid', [(.2, .84), (.19, .92), (.1, .96)], 'metal_painted|#2f4a3d', 20), .006))
    P.append(fin(K.box('slot', (.18, .02, .09), (0, -.2, .9), BLACK), .003))
    for k in range(10):
        a = k * 2 * math.pi / 10
        P.append(fin(K.box('slat', (.045, .01, .62), (.222 * math.sin(a), -.222 * math.cos(a), .43), 'wood_natural|#7a5535', rotation=(0, 0, a)), .003))
    P.append(fin(K.box('ashtray', (.1, .1, .02), (0, .17, .98), STEEL), .003))
    export('prop_bin', 'Korpa za otpad', P, lod=(.4, .15))


def recycling(kind, colour, title):
    """Single 1.1 m^3 sorting bin on four castors (EN 840 style), one colour per waste stream."""
    K.reset(); P = []
    P.append(fin(taper('tub', .9, .85, 1.1, .95, .95, colour, .2), .03, 3))
    P.append(fin(K.box('lid', (1.14, .99, .06), (0, 0, 1.18), colour), .02))
    P.append(fin(K.box('slot', (.7, .04, .14), (0, -.52, 1.0), BLACK), .008))
    for sx in (-.4, .4):
        for sy in (-.34, .34):
            P.append(fin(K.cylinder('tyre', .085, .05, (sx, sy, .09), RUBBER, 14, rotation=(0, math.pi / 2, 0)), .008))
    P.append(fin(K.box('sticker', (.5, .01, .35), (0, -.545, .62), 'metal_painted|#f1f0e8'), .002))
    export('prop_recycling_' + kind, title, P, lod=(.4,))


def bollard():
    K.reset(); P = []
    P.append(fin(lathe('post', [(.075, 0), (.075, .85), (.06, .93), (.055, 1.0)], 'metal_painted|#3d474b', 16), .008))
    P.append(fin(lathe('band', [(.0765, .72), (.0765, .78)], 'metal_painted|#f2f0e0', 16), .002))
    P.append(fin(lathe('cap', [(.057, 1.0), (.04, 1.03)], STEEL, 12), .003))
    P.append(fin(K.cylinder('foot', .11, .03, (0, 0, .015), CONC, 16), .006))
    export('prop_bollard', 'Stupić', P, lod=(.4,))


def bike_rack():
    K.reset(); P = []
    P.append(fin(K.box('plate', (1.4, .45, .01), (0, 0, .005), GALV), .002))
    for i in range(3):
        x = (i - 1) * .45
        pts = [(x, -.0, 0.0), (x, 0, .6)] + [(x + .15 * math.cos(a), 0, .6 + .15 * math.sin(a)) for a in [math.pi - j * math.pi / 8 for j in range(1, 8)]] + [(x, 0, 0)]
        pts = [(x - .15, 0, 0), (x - .15, 0, .6)] + [(x + .15 * math.cos(math.pi - j * math.pi / 8), 0, .6 + .15 * math.sin(math.pi - j * math.pi / 8)) for j in range(1, 8)] + [(x + .15, 0, .6), (x + .15, 0, 0)]
        P.append(fin(sweep('hoop', pts, .018, GALV, 8), .002))
    export('prop_bike_rack', 'Stalak za bicikle', P, lod=(.4,))


def guardrail():
    """4 m section of EN 1317 W-beam on C posts every 2 m. Runs along X, face toward -Y."""
    K.reset(); P = []
    for x in (0.0, 2.0):
        P.append(fin(K.box('post', (.08, .06, 1.1), (x, .2, .55 - .15), GALV), .004))
        P.append(fin(K.box('spacer', (.1, .22, .16), (x, .08, .6), GALV), .004))
    prof = [(-.0, -.15), (-.012, -.11), (-.05, -.09), (-.06, -.04), (-.04, -.01), (-.012, -.015), (.0, .0), (-.012, .015), (-.04, .01), (-.06, .04), (-.05, .09), (-.012, .11), (.0, .15)]
    # thin W beam: outward then back, offset by 3 mm to give the sheet thickness
    shape = prof + [(y + .003, z) for y, z in reversed(prof)]
    o = K.extrude_profile('beam', shape, 4.0, GALV, axis='X')
    o.location = (2.0, -.0, .66)
    P.append(fin(o, .002, 1))
    for x in (.1, 1.9, 2.1, 3.9):
        P.append(fin(K.cylinder('bolt', .014, .02, (x, -.07, .66), STEEL, 6, rotation=(math.pi / 2, 0, 0)), 0))
    P.append(fin(K.box('reflector', (.1, .015, .05), (1.0, -.075, .72), 'metal_painted|#f2b705'), .002))
    export('prop_guardrail', 'Čelična odbojna ograda (4 m)', P, lod=(.5,))


def barrier():
    K.reset(); P = []
    L = 1.9
    for sx in (-.75, .75):
        P.append(fin(K.box('legA', (.04, .6, .06), (sx, 0, .4), 'metal_painted|#3d474b', rotation=(.5, 0, 0)), .004))
        P.append(fin(K.box('legB', (.04, .6, .06), (sx, 0, .4), 'metal_painted|#3d474b', rotation=(-.5, 0, 0)), .004))
        P.append(fin(K.box('foot', (.04, .9, .04), (sx, 0, .02), 'metal_painted|#3d474b'), .004))
    for k in range(2):
        z = .62 + k * .25
        P.append(fin(K.box('rail', (L, .03, .2), (0, 0, z), WHITE), .004))
        for i in range(8):
            P.append(fin(plate('stripe', [(-.1, -.1), (.0, -.1), (.1, .1), (.0, .1)], -.016, .004, z, RED, -L / 2 + .1 + i * .24), .001))
    export('prop_barrier', 'Građevinska ograda', P, lod=(.4,))


def adboard():
    K.reset(); P = []
    P.append(fin(K.box('base', (1.3, .5, .25), (0, 0, .125), CONC), .01))
    P.append(fin(K.box('frame', (1.25, .22, 1.95), (0, 0, 1.2), 'metal_painted|#3d474b'), .012, 3))
    for s in (-1, 1):
        P.append(fin(K.box('glass', (1.1, .01, 1.7), (0, s * .112, 1.2), 'glass|#c8d6d8'), .002))
        P.append(fin(K.box('poster', (1.08, .006, 1.66), (0, s * .104, 1.2), 'plastic|#d9d6c4'), .002))
        P.append(fin(K.box('band', (1.08, .007, .36), (0, s * .1045, 1.62), 'plastic|#b53a2f'), .002))
    P.append(fin(K.box('top', (1.32, .3, .06), (0, 0, 2.2), 'metal_painted|#3d474b'), .01))
    export('prop_adboard', 'Reklamna vitrina (city light)', P, lod=(.4,))


def manhole():
    K.reset(); P = []
    P.append(fin(lathe('frame', [(.34, 0), (.34, .016), (.29, .016)], 'iron_black', 28), .003))
    P.append(fin(lathe('lid', [(.3, .002), (.3, .014), (.29, .017)], 'iron_black|#34322e', 28), .002))
    for k in range(-3, 4):
        P.append(fin(K.box('rib', (.52, .02, .006), (0, k * .075, .018), 'iron_black|#2b2a27'), .0005))
        P[-1].rotation_euler = (0, 0, 0)
    P.append(fin(K.box('rim_a', (.09, .02, .008), (-.32, 0, .018), 'iron_black'), 0))
    export('prop_manhole', 'Šaht', P, lod=(.5,))


def drain_grate():
    K.reset(); P = []
    P.append(fin(K.box('frame', (.62, .42, .018), (0, 0, .009), 'iron_black|#33312d'), .002))
    for k in range(9):
        P.append(fin(K.box('bar', (.54, .026, .024), (0, -.16 + k * .04, .012), 'iron_black|#272624'), .001))
    P.append(fin(K.box('inlet', (.62, .06, .02), (0, -.24, .01), CONC), .002))
    export('prop_drain_grate', 'Slivnik', P, lod=None)


# ------------------------------------------------------------------ Alije Izetbegovica lamps (survey notes)
def lamp_arm(P, sx, mat, glow_x=1.79, top=7.0):
    """Arched arm to the +x side (sx=-1 mirrors) ending in a hanging luminaire whose
    light centre sits at (glow_x, 7.39) as night.js expects."""
    arm = [(0, 0, top - .05), (.05 * sx, 0, top + .55), (.42 * sx, 0, top + .92), (1.0 * sx, 0, top + .98),
           (1.5 * sx, 0, top + .78), (glow_x * sx, 0, top + .52)]
    P.append(fin(sweep('arm', arm, .05, mat, 10, .035), .003))
    P.append(fin(K.cylinder('lum', .2, .2, (glow_x * sx, 0, 7.5), mat, 12), .01))
    P.append(fin(K.cylinder('lens', .17, .03, (glow_x * sx, 0, 7.38), 'emissive_warm', 12), .002))


def lamp_pole(P, mat, h=7.0):
    pts = [(0, 0, 0)] + [(0, 0, z) for z in (1.5, 3, 4.5, 6, h)]
    P.append(fin(sweep('pole', pts, .1, mat, 14, .06), .004))
    P.append(fin(K.cylinder('foot', .17, .45, (0, 0, .22), mat, 14), .01))


def lamp_arc():
    """Black double arc pole with blue medallions (Alije, north of 650 m)."""
    K.reset(); P = []
    lamp_pole(P, BLACK)
    for sx in (1, -1):
        lamp_arm(P, sx, BLACK)
        P.append(fin(K.cylinder('medal', .13, .03, (.55 * sx, .0, 7.2), BLUE, 14), .004))
    P.append(fin(K.cylinder('ring', .14, .08, (0, 0, 6.9), BLUE, 14), .004))
    export('prop_lamp_arc', 'Svjetiljka dvokraka (Aleja)', P)


def lamp_fan():
    """Curved black pole with an openwork blue and white fan under a single arm."""
    K.reset(); P = []
    lamp_pole(P, BLACK)
    lamp_arm(P, 1, BLACK)
    for k in range(7):
        a = math.radians(-60 + k * 20)
        P.append(fin(K.box('rib', (.03, .02, .62), (.34 * math.sin(a) + .0, 0, 6.55 + .0), BLUE if k % 2 else WHITE), .002))
    P.append(fin(K.cylinder('fanhub', .1, .06, (0, 0, 6.5), BLUE, 12), .004))
    export('prop_lamp_fan', 'Svjetiljka s lepezom', P)


def lamp_banner():
    """Curved steel pole with one arm and a blue banner panel (Alije 440 to 650 m)."""
    K.reset(); P = []
    lamp_pole(P, GALV)
    lamp_arm(P, 1, GALV)
    P.append(fin(K.box('banner', (.05, .55, 1.5), (0, .38, 5.4), BLUE), .004))
    P.append(fin(K.box('bannerw', (.052, .35, .18), (0, .38, 5.6), WHITE), .002))
    P.append(fin(K.box('bracket', (.05, .38, .03), (0, .19, 6.1), GALV), .002))
    P.append(fin(K.box('bracket2', (.05, .38, .03), (0, .19, 4.7), GALV), .002))
    export('prop_lamp_banner', 'Svjetiljka sa zastavom', P)


def pole_banners():
    """Tall plain grey pole with two vertical banners (Rudarska island, no light)."""
    K.reset(); P = []
    pts = [(0, 0, 0)] + [(0, 0, z) for z in (2, 4, 6, 8, 10)]
    P.append(fin(sweep('pole', pts, .14, GALV, 16, .08), .005))
    P.append(fin(K.cylinder('foot', .22, .5, (0, 0, .25), GALV, 16), .01))
    for sx in (1, -1):
        P.append(fin(K.box('arm', (.5, .04, .04), (.28 * sx, 0, 8.9), GALV), .002))
        P.append(fin(K.box('banner', (.62, .02, 2.4), (.7 * sx + .0, 0, 7.6), BLUE if sx > 0 else 'metal_painted|#c3262b'), .003))
    export('prop_pole_banners', 'Stup sa zastavama', P)


if __name__ == '__main__':
    cobra_light(); lantern(); lamp_arc(); lamp_fan(); lamp_banner(); pole_banners()
    pole_concrete(); pole_concrete(mv=True); pole_concrete(transformer=True); pole_timber()
    cabinet(); cabinet(True)
    sign_asset('prop_sign_stop', 'Znak STOP', sign_stop, .34)
    sign_asset('prop_sign_yield', 'Znak ustupanja prvenstva', sign_yield, .45)
    sign_asset('prop_sign_priority', 'Znak glavne ceste', sign_priority, .4)
    sign_asset('prop_sign_noentry', 'Zabrana ulaska', sign_noentry)
    for v in (30, 40, 50, 60, 80):
        sign_asset('prop_sign_speed%d' % v, 'Ograničenje brzine %d' % v, sign_speed(v))
    sign_asset('prop_sign_parking', 'Znak parkirališta', sign_parking)
    sign_asset('prop_sign_crossing', 'Pješački prijelaz', sign_crossing)
    sign_asset('prop_sign_roundabout', 'Kružni tok', sign_roundabout)
    sign_asset('prop_sign_direction', 'Obavezan smjer', sign_info_street, .16)
    signal_mast(); signal_pole()
    bus_shelter(); bench(); bin_()
    recycling('paper', 'plastic|#2b5fa8', 'Reciklaža: papir'); recycling('plastic', 'plastic|#e0b81f', 'Reciklaža: plastika'); recycling('glass', 'plastic|#2f7d45', 'Reciklaža: staklo')
    bollard(); bike_rack()
    guardrail(); barrier(); adboard(); manhole(); drain_grate()
