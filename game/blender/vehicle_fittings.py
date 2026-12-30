"""Close vehicle fittings, in metres. Dimensions inferred from the local fleet sheets."""
from math import cos, sin, pi
from mathutils import Vector
import car_lib as C
import car_body as B
import zvkit as K

# Front surround outline across half-width, accent material and lower sill style.
# The full police body follows the Golf VII rather than a separate trim generation.
BRIGHT={'merc','passat','octavia','q5','q8','x1','x6','tiguan'}
CLADDING={'x1','x6','q5','tiguan','van','golf2','clio'}
UTILITY={'truck','bus','van'}


def run(car,name,glass):
    sp=car.sp
    geo=car.geo
    hw=geo['hw']
    skin=car.skin
    L=sp['L']
    trim=B.CHROME if name in BRIGHT else B.TRIM
    def pipe(label,points,radius,material=B.TRIM,sides=8,closed=False):
        if not points or any(p is None for p in points):return
        if any((Vector(a)-Vector(b)).length>.32 for a,b in zip(points,points[1:])):return
        car.add(C.tube(label,points,radius,material,sides,closed))
    # Sweep a rounded gasket along the actual glass boundary, not a bounding box.
    edges={}
    for face in glass.data.polygons:
        for edge in face.edge_keys:edges[edge]=edges.get(edge,0)+1
    adj={}
    for (i,j),count in edges.items():
        if count==1:
            adj.setdefault(i,set()).add(j)
            adj.setdefault(j,set()).add(i)
    while adj:
        start=next(iter(adj))
        v=start
        loop=[]
        while v in adj:
            loop.append(glass.data.vertices[v].co.copy())
            nxt=min(adj[v])
            adj[v].remove(nxt)
            if not adj[v]:del adj[v]
            adj[nxt].remove(v)
            if not adj[nxt]:del adj[nxt]
            v=nxt
            if v==start:break
        if len(loop)>4 and v==start:
            pipe('weatherstrip',loop,.014,B.TRIM,8,True)
    # Folded arch lips follow the side skin at the tyre opening, including flare.
    for axle in (geo['fy'],geo['ry']):
        for sign in (-1,1):
            pts=[]
            for k in range(41):
                a=pi*(.018+.964*k/40)
                y=axle-geo['archR']*cos(a)
                z=geo['lo'](y)+.024
                pts.append(skin.side(y,z,.004,sign))
            pipe('wheelarch',pts,.019 if name in CLADDING else .011,
                 B.TRIM if name in CLADDING else B.PAINT,10)
    # Two articulated wipers. Sample the curved screen under every blade station.
    start,stop=[u-L/2 for u in sp['ws']]
    for sign in (-1,1):
        def point(u,depth):
            return skin.top(hw*(sign*.338+(u-.5)*.557),stop-(stop-start)*(.108+.095*u),depth)
        pipe('blade',[point(k/18,.006) for k in range(19)],.009)
        pipe('arm',[point(k/16,.019) for k in range(9)],.008)
        pipe('wiper_clip',[point(.44,.013),point(.56,.013)],.015)
    if name=='m4':return
    # Lateral brightwork, door seals, fuel flap and lower return.
    rear,front=geo['ry'],geo['fy']
    for side in (-1,1):
        if name not in UTILITY:
            a,b=sp['wins'][0][0]-L/2,sp['wins'][-1][1]-L/2
            ys=[a+(b-a)*i/36 for i in range(37)]
            pipe('belt_moulding',[skin.side(y,geo['belt'](y)-.018,.006,side) for y in ys],.009,trim)
            a,b=rear+geo['archR']+.08,front-geo['archR']-.08
            pts=[skin.side(a+(b-a)*i/28,sp['g']+.073,.006,side) for i in range(29)]
            pipe('rocker',pts,.017,B.TRIM,9)
    cy=rear-.085
    cz=geo['belt'](cy)-.107
    if name not in UTILITY and cz-.074>geo['lo'](cy):
        pipe('filler',[skin.side(cy+.076*cos(i*pi/16),cz+.067*sin(i*pi/16),.003,1)
                       for i in range(32)],.0028,B.UNDER,6,True)
    # Pressed grille surround and model-specific radiator openings.
    g=sp['grille']
    half=g['w']*hw
    top=geo['top'](L/2-.05)-g['top']
    height=g['h']
    def line(x,z):return skin.front(x,top-height*z,.022)
    if name in ('q5','q8'):
        outline=[(-.74,0),(.74,0),(1,.27),(.88,.84),(.72,1),(-.72,1),(-.88,.84),(-1,.27)]
    elif name=='octavia':
        outline=[(-1,.07),(-.18,0),(0,.155),(.18,0),(1,.07),(.88,.89),(0,1),(-.88,.89)]
    else:
        outline=[(-1,0),(1,0),(.88,1),(-.88,1)]
    if name in ('x1','x6'):
        for side in [-1,1]:
            points=[line(side*half*(.522+.489*cos(pi*k/20)),.5+.508*sin(pi*k/20)) for k in range(40)]
            pipe('twin_surround',points,.012,trim,10,True)
    elif name not in ('italia','huracan'):
        points=[]
        for (x,z),(u,v) in zip(outline,outline[1:]+outline[:1]):
            points.extend(line(half*(x+(u-x)*i/8),z+(v-z)*i/8) for i in range(8))
        pipe('surround',points,.009,trim,8,True)
    # Interior equipment on the same datums as the two seat shells.
    y=min(stop-.73,L/2-.94)
    z=min(geo['belt'](y)-.38,geo['top'](y)-.75)
    def pad(tag,dim,xyz,material=B.TRIM,bevel=.005):
        car.add(K.finish(K.box(tag,dim,xyz,material),bevel=bevel,segments=2))
    for side in (-1,1):
        x=side*hw*.405
        for dx in [-.076,.076]:
            pipe('headrest_pin',[(x+dx,y-.277,z+.48),(x+dx,y-.277,z+.56)],.006,B.CHROME)
        for dx in [-.11,.11]:
            pipe('seat_seam',[(x+dx,y-.163-.064*u,z+.08+.38*u) for u in [0,.25,.5,.75,1]],.003,'plastic|#776f65')
        pad('buckle',(.039,.053,.074),(x*.51,y-.112,z+.088),'plastic|#982c24')
        for row in range(4):
            pad('air_vent',(.145,.024,.009),(side*hw*.632,stop-.34,geo['belt'](stop)-.13+row*.018))
    pad('display_frame',(.24,.037,.146),(0,stop-.34,geo['belt'](stop)-.057))
    pad('display',(.213,.012,.114),(0,stop-.36,geo['belt'](stop)-.057),'plastic|#293845')
    for x in (-.062,.062):
        pipe('cupholder',[(x+.043*cos(k*pi/12),y+.043*sin(k*pi/12),z+.133)
                           for k in range(24)],.005,trim,6,True)
    pad('selector',(.05,.068,.135),(0,y+.272,z+.18),B.TRIM,.012)
    if name=='bus':
        for row in range(9):
            for sign in (-1,1):
                for col in (.41,.85):
                    yseat=-4.84+row*.86
                    pad('passenger_seat',(.395,.411,.112),(sign*col,yseat,.784),'plastic|#294363',.025)
                    pad('passenger_back',(.391,.087,.59),(sign*col,yseat-.186,1.085),'plastic|#294363',.03)
