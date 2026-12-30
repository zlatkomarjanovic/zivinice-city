"""Rear panel paths in half-width fractions and metres above road."""
import car_body as B
import car_lib as C
from math import sin,cos,pi
# (inner, outer, base height, lens thickness, height offsets along lens)
LIGHT={
 'golf2':(.465,.91,.645,.179,[0,0,0,0,0]),
 'golf4':(.626,.92,.647,.225,[0,.009,.015,.018,.012]),
 'golf6':(.413,.917,.664,.165,[.042,.006,0,.016,.038]),
 'golf7':(.422,.914,.696,.128,[.037,.009,0,.014,.049]),
 'passat':(.355,.917,.716,.121,[.026,.013,0,.015,.052]),
 'octavia':(.489,.91,.665,.176,[.062,.014,.003,0,.027]),
 'merc':(.37,.92,.688,.15,[.035,.004,.002,.021,.056]),
 'astra':(.46,.91,.712,.123,[.011,0,.032,.06,.094]),
 'clio':(.37,.92,.711,.126,[.015,0,.005,.032,.078]),
 'tiguan':(.39,.919,.783,.152,[0,.004,.009,.026,.052]),
 'q5':(.32,.915,.767,.148,[.036,.01,0,.015,.064]),
 'q8':(.0,.913,.864,.101,[0,0,0,.014,.045]),
 'x1':(.369,.91,.734,.162,[.012,.0,.021,.04,.053]),
 'x6':(.211,.914,.853,.079,[.021,0,0,.024,.074]),
 'huracan':(.204,.918,.569,.087,[.051,.03,.021,0,.011]),
 'van':(.787,.92,.575,.577,[0,0,0,0,0]),
 'truck':(.536,.853,.58,.153,[0,0,0,0,0]),
}
def rear(car,key,lod):
    if key=='police':key='golf7'
    hw=car.geo['hw']
    sp=car.sp
    skin=car.skin
    def stroke(coords,radius,mat,off=.019,loop=False):
        points=[skin.rear(x,z,off) for x,z in coords]
        if all(p is not None for p in points):
            car.add(C.tube('rear_inlay',points,radius,mat,6,loop))
    def circle(x,z,r,material,offset):
        stroke([(x+r*cos(k*pi/16),z+r*sin(k*pi/16)) for k in range(32)],.009,material,offset,True)
    for side in (-1,1):
        if key in ('italia','bus'):
            for z in ([.654] if key=='italia' else [.808,1.001,1.194]):
                x=hw*.774*side
                r=.096 if key=='italia' else .067
                def lens(i,j):
                    return skin.rear(x+cos(j*pi*2)*i*r,z+sin(j*pi*2)*i*r,.013)
                car.add(B.proj_grid(skin,lens,3,32,B.TAIL,'circle_light'))
                circle(x,z,r,B.UNDER,.02)
                circle(x,z,r*.58,B.CHROME,.024)
            continue
        a,b,base,h,rise=LIGHT[key]
        def pos(u,v,depth):
            k=min(3,int(u*4))
            y=base+C.mix(rise[k],rise[k+1],u*4-k)
            factor=1 if key in ('golf2','golf4','van','truck') else .47+.53*min(1.,u*2)
            if key=='q8':factor=.24+.76*max(0,(u-.48)*2)
            return skin.rear(side*hw*C.mix(a,b,u),y+h*((1-factor)*.65+factor*v),depth)
        def band(lo,hi,depth,material):
            for j in range(4):
                car.add(B.proj_grid(skin,lambda i,t:pos((j+t)*.25,C.mix(lo,hi,i),depth),2,5 if not lod else 2,material,'rear_lens'))
        band(0,1,.01,B.TAIL)
        if not lod:
            band(.32,.63,.016,B.UNDER)
            if key in ('golf2','golf4','van','truck'):
                band(.43,.61,.022,B.REV)
            if key in ('golf6','merc','passat','tiguan'):
                for j in (.31,.75):
                    p=pos(j,.54,.024)
                    if p is not None:circle(p.x,p.z,h*.29,B.TAIL,.024)
            if key in ('astra','clio','x1','x6','octavia','golf7'):
                car.add(B.proj_grid(skin,lambda i,t:pos(.74+.11*t,i,.023),3,3,B.TAIL,'return'))
        if key=='huracan':
            band(.4,.58,.023,B.TAIL)
    if lod:return
    if key in ('truck','bus','van'):
        for side in [-1,1]:
            x=side*hw*.66
            for z in [.84,1.18,1.53,1.8]:
                stroke([(x-.045,z),(x+.045,z)],.016,B.CHROME)
        if key!='bus':
            stroke([(0,.51),(0,sp['top'][0][1]-.12)],.009,B.TRIM)
        else:
            for k in range(9):stroke([(-.71,2.28+k*.04),(.71,2.28+k*.04)],.014,B.TRIM)
        return
    z=sp['top'][0][1]-.073
    if key in ('q5','q8'):
        for x in [-.084,-.028,.028,.084]:circle(x,z,.035,B.CHROME,.03)
    elif key not in ('italia','huracan'):
        circle(0,z,.046,B.CHROME,.019)
        if key.startswith('golf') or key in ('passat','tiguan'):
            stroke([(-.038,z+.023),(0,z-.037),(.038,z+.023)],.005,B.CHROME,.024)
    x=.68*hw
    stroke([(-x,.568),(-x+.054,.526),(0,.512),(x-.054,.526),(x,.568)],.004,B.UNDER,.01)
    lip=sp['g']+.186
    for side in [-1,1]:
        stroke([(side*hw*u,lip+.051*u**4) for u in [0,.22,.51,.72,.86]],.017,B.TRIM,.017)
        if key not in ('huracan','italia'):
            stroke([(side*hw*.62,lip+.065),(side*hw*.805,lip+.077)],.012,B.TAIL,.023)
    if key in ('italia','huracan'):
        for i in range(6):
            stroke([(-.67,.461+i*.016),(0,.466+i*.016),(.67,.461+i*.016)],.006,B.UNDER,.012)
