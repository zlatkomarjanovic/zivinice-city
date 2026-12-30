"""Dimension and shape tables for the traffic cars (metres, 's' from the tail).
Independent estimates from the known outer size of each type."""
L = 4.255
SPECS = {}


def hatch(title, L, W, H, wb, fo, R, **kw):
    """Compact hatchback/estate family, scaled from proportions."""
    k = L / 4.255
    sp = dict(title=title, L=L, W=W, R=R, g=.14, fo=fo, wb=wb, track=W - .2,
              top=[(0, H * .64), (.12 * k, H * .69), (.25 * k, H * .745), (.62 * k, H * .985), (.8 * k, H), (L - 1.85 * k, H), (L - 1.63 * k, H * .965),
                   (L - 1.05 * k, H * .68), (L - .75 * k, H * .655), (L - .13, H * .57), (L, H * .48)],
              belt=[(0, H * .58), (.5, H * .645), (1.5, H * .66), (L - 1.4, H * .655), (L - .85, H * .62), (L - .25, H * .54), (L, H * .43)],
              wins=[(.85 * k, 1.55 * k), (1.65 * k, L - 1.8 * k)], ws=(L - 1.62 * k, L - 1.07 * k), bl=(.22 * k, .62 * k), trim=.07,
              head=dict(xi=.42, xo=.93, top=.015, h=.1), tail=dict(xi=.52, xo=.985, top=.02, h=.2),
              grille=dict(w=.34, top=.14, h=.09, chrome=False), cowl=L - fo - 1.0, door_w=.98 * k, rdoor_w=.82 * k, flare=0.)
    sp.update(kw)
    return sp


SPECS['golf7'] = hatch('VW Golf VII', 4.255, 1.80, 1.452, 2.637, .878, .319)


def saloon(title, L, W, H, wb, fo, R, deck=.97, **kw):
    """Three-box saloon: trunk deck, steeply raked backlight, long bonnet."""
    top = [(0, H * .60), (.08, deck * .98), (.8, deck), (1.22, H * .96), (1.45, H), (L - 1.95, H), (L - 1.6, H * .96), (L - 1.12, H * .68),
           (L - .8, H * .655), (L - .13, H * .57), (L, H * .5)]
    belt = [(0, H * .60), (.3, H * .64), (1.5, H * .66), (L - 1.4, H * .655), (L - .85, H * .62), (L - .25, H * .54), (L, H * .45)]
    sp = hatch(title, L, W, H, wb, fo, R, top=top, belt=belt, wins=[(1.35, 2.15), (2.25, L - 1.95)], ws=(L - 1.62, L - 1.12), bl=(.95, 1.38), cowl=L - fo - 1.0)
    sp.update(kw)
    return sp


def liftback(title, L, W, H, wb, fo, R, **kw):
    top = [(0, H * .64), (.1, H * .69), (.2, H * .76), (.9, H * .97), (1.15, H), (L - 1.95, H), (L - 1.6, H * .96), (L - 1.1, H * .68),
           (L - .8, H * .655), (L - .13, H * .57), (L, H * .5)]
    sp = hatch(title, L, W, H, wb, fo, R, top=top, wins=[(1.2, 2.0), (2.1, L - 1.95)], bl=(.25, 1.0), ws=(L - 1.62, L - 1.1))
    sp.update(kw)
    return sp


def suv(title, L, W, H, wb, fo, R, rake=0., **kw):
    """Tall estate-like SUV. rake > 0 gives a coupe roof (X6/Q8)."""
    g = .2
    top = [(0, H * .58), (.1, H * .62), (.2, H * .67), (.55 + rake * .7, H * .93), (.8 + rake * 1.1, H), (L - 1.9 - rake * .3, H), (L - 1.62, H * .96),
           (L - 1.1, H * .70), (L - .78, H * .67), (L - .13, H * .6), (L, H * .53)]
    belt = [(0, H * .60), (.5, H * .66), (1.5, H * .68), (L - 1.4, H * .67), (L - .85, H * .64), (L - .25, H * .58), (L, H * .5)]
    sp = hatch(title, L, W, H, wb, fo, R, top=top, belt=belt, g=g, trim=.17, lift_end=1.2, rails=.62 if not rake else None,
               wins=[(.8 + rake * 1.0, 1.6), (1.7, L - 1.95)], bl=(.22, .62 + rake * .9), ws=(L - 1.62, L - 1.1),
               grille=dict(w=.38, top=.13, h=.16, chrome=True), intake_h=.14, tumble=.2)
    sp.update(kw)
    return sp


SPECS['golf2'] = hatch('VW Golf II', 4.01, 1.67, 1.411, 2.475, .787, .286, tumble=.13, lend=.35, pend=4.5, trim=.09,
                       head=dict(xi=.58, xo=.93, top=.017, h=.2), grille=dict(w=.59, top=.017, h=.2, chrome=False), tail=dict(xi=.5, xo=.99, top=.04, h=.17),
                       mirror_size=.9)
SPECS['golf4'] = hatch('VW Golf IV', 4.15, 1.735, 1.44, 2.511, .83, .30, tumble=.2, lend=.5, pend=3.6)
SPECS['golf6'] = hatch('VW Golf VI', 4.2, 1.78, 1.475, 2.578, .865, .318)
SPECS['octavia'] = liftback('Skoda Octavia', 4.67, 1.81, 1.47, 2.69, .9, .32)
SPECS['passat'] = saloon('VW Passat', 4.767, 1.832, 1.46, 2.791, .866, .33)
SPECS['merc'] = saloon('Mercedes saloon', 4.69, 1.81, 1.44, 2.84, .86, .325, grille=dict(w=.3, top=.14, h=.11, chrome=True))
SPECS['clio'] = hatch('Renault Clio', 4.05, 1.73, 1.44, 2.59, .83, .29)
SPECS['astra'] = hatch('Opel Astra', 4.37, 1.81, 1.48, 2.66, .87, .31)
SPECS['tiguan'] = suv('VW Tiguan', 4.49, 1.84, 1.655, 2.681, .893, .357)
SPECS['x1'] = suv('BMW X1', 4.44, 1.823, 1.598, 2.67, .845, .352,
                  grille=dict(w=.3, top=.13, h=.13, chrome=True))
SPECS['q5'] = suv('Audi Q5', 4.67, 1.895, 1.661, 2.82, .908, .369, grille=dict(w=.4, top=.12, h=.19, chrome=True))
SPECS['x6'] = suv('BMW X6', 4.93, 1.99, 1.696, 2.975, .889, .393, rake=.75, grille=dict(w=.3, top=.13, h=.15, chrome=True))
SPECS['q8'] = suv('Audi Q8', 4.986, 1.995, 1.705, 2.995, .978, .398, rake=.55, grille=dict(w=.42, top=.12, h=.22, chrome=True))
SPECS['police'] = hatch('Policija', 4.255, 1.80, 1.452, 2.637, .878, .319, police=True)


def sports(title, L, W, H, wb, fo, R, **kw):
    top = [(0, H * .58), (.15, H * .62), (.55, H * .74), (1.05, H * .83), (1.45, H * .97), (1.75, H), (L - 1.85, H), (L - 1.45, H * .93),
           (L - 1.05, H * .66), (L - .7, H * .52), (L - .13, H * .43), (L, H * .38)]
    belt = [(0, H * .60), (.8, H * .66), (L - 1.4, H * .68), (L - .9, H * .6), (L - .25, H * .47), (L, H * .38)]
    sp = hatch(title, L, W, H, wb, fo, R, top=top, belt=belt, g=.11, trim=.05, wins=[(1.5, L - 1.5)], bl=(1.0, 1.4), ws=(L - 1.45, L - 1.05),
               ws_=None, head=dict(xi=.5, xo=.94, top=.01, h=.07), tail=dict(xi=.4, xo=.9, top=.03, h=.14), flare=.03, tumble=.34,
               grille=dict(w=.3, top=.12, h=.06, chrome=False), intake_h=.12, exhaust=.18)
    sp.pop('ws_')
    sp.update(kw)
    return sp


SPECS['italia'] = sports('Ferrari 458 Italia', 4.527, 1.937, 1.213, 2.65, 1.067, .348)
SPECS['huracan'] = sports('Lamborghini Huracan', 4.52, 1.924, 1.165, 2.62, 1.022, .348, tumble=.4)


def van(title, L, W, H, wb, fo, R, **kw):
    top = [(0, H * .98), (.1, H), (L - 1.75, H), (L - 1.55, H * .94), (L - 1.0, H * .58), (L - .75, H * .54), (L - .12, H * .5), (L, H * .42)]
    belt = [(0, H * .93), (.5, H * .93), (L - 1.75, H * .93), (L - 1.5, H * .55), (L - .85, H * .55), (L - .2, H * .46), (L, H * .4)]
    sp = hatch(title, L, W, H, wb, fo, R, top=top, belt=belt, g=.22, trim=.18, wins=[(L - 1.75, L - 1.0)], bl=(0., 0.), ws=(L - 1.52, L - 1.0),
               tumble=.04, lend=.5, pend=3.8, head=dict(xi=.5, xo=.96, top=.07, h=.13), tail=dict(xi=.8, xo=.99, top=.06, h=.5),
               grille=dict(w=.4, top=.18, h=.14, chrome=False), intake_h=.12, rails=None)
    sp.update(kw)
    return sp


SPECS['van'] = van('Kombi', 5.0, 1.93, 2.0, 3.0, .95, .34)


def truck(title, L, W, H, wb, fo, R, **kw):
    cab = 2.0
    top = [(0, H), (.1, H), (L - cab - .5, H), (L - cab - .35, H * .72), (L - 1.15, H * .72), (L - .9, H * .52), (L - .12, H * .5), (L, H * .4)]
    belt = [(0, H * .96), (L - cab - .5, H * .96), (L - cab - .35, H * .5), (L - .9, H * .5), (L - .12, H * .46), (L, H * .38)]
    sp = hatch(title, L, W, H, wb, fo, R, top=top, belt=belt, g=.3, trim=.3, wins=[(L - 1.55, L - .85)], ws=(L - 1.15, L - .9), bl=(0., 0.),
               tumble=.02, lend=.55, pend=3.8, head=dict(xi=.55, xo=.95, top=.06, h=.14), tail=dict(xi=.8, xo=.99, top=.1, h=.35),
               grille=dict(w=.42, top=.14, h=.16, chrome=True), rails=None)
    sp.update(kw)
    return sp


SPECS['truck'] = truck('Kamion', 6.8, 2.2, 3.05, 3.9, 1.05, .42)


def bus(title, L, W, H, wb, fo, R, **kw):
    top = [(0, H * .98), (.15, H), (L - .45, H), (L - .2, H * .97), (L, H * .9)]
    belt = [(0, 1.05), (L, 1.0)]
    sp = hatch(title, L, W, H, wb, fo, R, top=top, belt=belt, g=.34, trim=.2, wins=[(.6, L - 1.1)], ws=(L - 1.1, L - .1), bl=(0.05, .55),
               tumble=.01, lend=.55, pend=3.0, head=dict(xi=.7, xo=.97, top=.25, h=.18), tail=dict(xi=.7, xo=.98, top=.15, h=.3),
               grille=dict(w=.28, top=.55, h=.2, chrome=False), rails=None, gt=2.25, crown_n=6, side_pts=3, door_w=1.2, rdoor_w=1.2)
    sp.update(kw)
    return sp


SPECS['bus'] = bus('Gradski autobus', 11.8, 2.5, 3.0, 5.9, 2.6, .5)
