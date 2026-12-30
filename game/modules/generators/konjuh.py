"""Reconstruct the Konjuh industrial district after district.py. See konjuh.md."""
def build_konjuh():
    global layer,chunk
    layer='Landmarks'
    index={i:(p,t) for i,p,_,_,_,_,t in D['buildings']}
    for k,col in [('kiln','b66a49'),('kilnLight','c68865'),('kilnSoot','764835'),
                  ('dust','99958c'),('cement','cac3b3'),('soot','534e4a'),('plantGlass','474b47'),
                  ('millOrange','b74e21'),('millGreen','339556'),('millYellow','c59421')]:
        mat(k,col)
    # Local factory axes follow the rail-side halls. Local v increases southeast.
    def frame(x,z,r):
        nonlocal X,Z,R,H
        X,Z,R,H=x,z,r,elevation(x,z)
    X=Z=R=H=0
    def xy(u,v):
        return X+u*cos(R)-v*sin(R),Z+u*sin(R)+v*cos(R)
    def part(k,u,v,h,w,d,t):
        cube(k,*xy(u,v),H+h,w,d,t,R)
    def panel(k,*pts):
        face(k,[pos(xy(u,v),H+y) for u,v,y in pts])
    def shell(i,k,h):
        pts,tri=index[i]
        for a,b in zip(pts,pts[1:]+pts[:1]):
            wall(k,a,b,H-1.5,H+h)
        for t in tri:
            face('flat',[pos(a,H+h) for a in t])
    def fit(i):
        p=index[i][0]
        x,z=[sum(a)/len(a) for a in zip(*p)]
        a,b,c=p[:3]
        if math.dist(a,b)<math.dist(b,c):
            a,b,c=b,c,p[3]
        d=math.dist(a,b)
        w=math.dist(b,c)
        r=math.atan2(b[1]-a[1],b[0]-a[0])-pi/2
        if cos(r)<0:r+=pi
        frame(x,z,r)
        return w,d
    # Long shallow barrel vaults. Each end has gridded steel glazing.
    for i,n,arched,wallcol,h in [
        (944706704,1,True,'kilnLight',7.5),(944706705,2,True,'kilnLight',7.5),
        (944706706,2,True,'kilnLight',7.5),(944706707,2,True,'kilnLight',7.5),
        (944706708,1,True,'kilnLight',7.5),(944706712,1,False,'cement',6.1),
        (944706719,1,False,'dust',7.8),(944706721,1,False,'kiln',6.8)]:
        chunk='Konjuh '+str(i)
        w,d=fit(i)
        part(wallcol,0,0,-1.65,w,d,h+1.65)
        part('soot',0,0,h-.19,w+.21,d+.18,.2)
        part('cement',0,0,-1.48,w+.17,d+.17,2.34)
        for side in [-1,1]:
            x=side*(w/2+.055)
            part('plantGlass',x,0,h-3,.12,d-.85,2.04)
            part('soot',x+side*.09,0,h-2.19,.09,d,.07)
            count=ceil(d/4.5)
            for j in range(count+1):
                v=(j/count-.5)*(d-.54)
                part('dust',x+side*.07,v,-1.16,.26,.22,h+1.17)
                if j<count:
                    for t in (1,2):
                        b=v+(d-.54)/count*t/3
                        panel('metal',(x+side*.15,b,h-3),(x+side*.15,b+.065,h-3),
                              (x+side*.15,b+.065,h-.96),(x+side*.15,b,h-.96))
        for bay in range(n):
            x0=(bay+.5)*w/n-w/2
            half=w/(2*n)
            def ridge(f):
                return h+(2.42*(1-f*f) if arched else 2.65*(1-abs(f)))
            steps=16 if arched else 2
            for j in range(steps):
                f,g=2*j/steps-1,2*(j+1)/steps-1
                a,b=x0+f*half,x0+g*half
                ya,yb=ridge(f),ridge(g)
                material='silver' if arched and abs(f+1/steps)<.1 else 'dust' if arched else 'stone'
                panel(material,(a,-d/2-.33,ya),(a,d/2+.33,ya),(b,d/2+.33,yb),(b,-d/2-.33,yb))
                if arched and material!='silver':
                    for q in range(int(d//8)):
                        seed=i+11*q+7*j+bay
                        if seed%13<3:
                            v=-d/2+8*q
                            k=['stone','flat','cement'][seed%13]
                            panel(k,(a,v,ya+.02),(a,v+7.92,ya+.02),
                                  (b,v+7.92,yb+.02),(b,v,yb+.02))
                for side in [-1,1]:
                    v=side*d/2
                    panel('plantGlass' if arched else wallcol,(a,v,h-.03),(b,v,h-.03),(b,v,yb),(a,v,ya))
                    panel('soot',(a,v+side*.32,ya),(b,v+side*.32,yb),(b,v+side*.32,yb-.19),(a,v+side*.32,ya-.19))
                for m in range(1,ceil(d/9)):
                    v=(m/ceil(d/9)-.5)*d
                    panel('soot',(a,v,ya+.03),(b,v,yb+.03),(b,v+.085,yb+.03),(a,v+.085,ya+.03))
            for side in [-1,1]:
                v=side*d/2
                part('plantGlass',x0,v,h-2.44,2*half-.47,.19,2.49)
                part('dust',x0,v+side*.12,h-2.49,2*half,.14,.17)
                part('metal',x0,v+side*.11,h-1.35,2*half,.1,.06)
                for j in range(-6,7):
                    f=j/6
                    height=ridge(f) if arched else h
                    part('dust',x0+f*(half-.18),v+side*.14,h-2.41,.14,.19,height-h+2.41)
                part('soot',x0,v+side*.11,-.47,4.29,.36,4.78)
                part('plantGlass',x0,v+side*.32,-.15,3.84,.12,4.12)
                part('metal',x0,v+side*.4,-.15,.09,.11,4.12)
    # Boiler house and partially cleared industrial fabric.
    angle=-.594
    frame(-480.32,-556.46,angle)
    chunk='Konjuh boiler house'
    H=elevation(-355,-305)
    shell(944706720,'cement',6.42)
    part('cement',-37.52,279.3,6.42,15.22,21.69,6.61)
    part('dust',-37.52,279.3,13.03,15.74,22.14,.31)
    for j in range(4):
        part('soot',-43+j*3.73,268.33,7.01,1.79,.41,5.33)
    for j in range(6):
        part('plantGlass',-17-j*3.39,291.29,3.09,3.12,.27,2.58)
    chunk='Konjuh smokestack'
    x,z=xy(-36.5,258)
    D['trees']=[p for p in D['trees'] if hypot(p[0]-x,p[1]-z)>5.2]
    H=elevation(x,z)
    def band(k,*rings):
        lathe(k,x,z,[(H+y,r) for y,r in rings],20)
    def radius(y):
        return 2.83-.026*y
    band('cement',(-1,3.04),(.86,3.04),(.94,2.83))
    for j in range(20):
        lo=.94+j*2.95
        hi=lo+2.95
        band('kilnSoot' if j>17 else 'kilnLight' if j%5==0 else 'kiln',(lo,radius(lo)),(hi,radius(hi)))
        band('soot',(hi-.082,radius(hi)+.04),(hi,radius(hi)+.04))
    band('soot',(59.94,1.29),(60.31,1.43),(60.39,1.01),(59.92,.98),(59.92,0))
    # Demolition scar visible in July and August 2026 news photographs.
    rng=random.Random(2341)
    for i in [944706714,944706717]:
        chunk='Konjuh remnants '+str(i)
        p,tri=index[i]
        for t in tri:
            surface('yard',t,.106)
        for a,b in zip(p,p[1:]+p[:1]):
            ang=math.atan2(b[1]-a[1],b[0]-a[0])
            count=ceil(math.dist(a,b)/4)
            for j in range(count):
                if rng.random()<.32:continue
                x,z=mid(a,b,(j+.5)/count)
                cube('stone',x,z,elevation(x,z)+.08,math.dist(a,b)/count,.39,rng.uniform(.14,.76),ang)
        for j in range(43):
            a,b,c=rng.choice(tri)
            x,z=mid(mid(a,b,rng.random()),c,rng.uniform(.14,.84))
            cube(rng.choice(['cement','stone','dust','kilnLight']),x,z,elevation(x,z)+.115,
                 rng.uniform(.28,2.12),rng.uniform(.3,1.12),rng.uniform(.17,.59),rng.random()*pi)

    # Historical guard hut and orange steel portal on I ulica.
    chunk='Konjuh historic portal'
    frame(-214.22,-202.36,angle-pi/2)
    shell(-136348,'trim',3.01)
    part('millYellow',0,0,3.0,7.47,6.49,.61)
    part('soot',0,0,2.93,7.42,6.35,.13)
    part('plantGlass',0,2.59,1.06,5.69,.92,1.68)
    part('trim',0,2.64,-.28,5.84,.95,1.38)
    for j in range(5):
        part('cement',-2.82+j*1.41,3.09,1.03,.11,.1,1.8)
    for j in range(20):
        part('sand',-3.59+j*.38,3.26,3.06,.051,.06,.54)
    for x in [3.56,4.93,12.22,15.4]:
        part('millOrange',x,2.89,-.31,.13,.13,6.58)
    for y in [5.04,6.26]:
        part('millOrange',9.48,2.89,y,11.91,.11,.067)
    # Gate drawn open so the old iron leaves do not obstruct navigation.
    for x in [4.93,12.22]:
        for y in [.21,1.95]:
            part('millOrange',x,1.03,y,.095,3.73,.09)
        for j in range(17):
            part('millOrange',x,-.78+j*.227,.25,.068,.065,1.75)
    for x in [4.25,13.84]:
        span=1.33 if x<5 else 3.15
        for y in [.21,1.95]:
            part('millOrange',x,2.89,y,span,.084,.09)
        for j in range(ceil(span/.196)):
            part('millOrange',x-span/2+j*.196,2.9,.25,.055,.055,1.71)
    # Fine chain backing spans the orange lintel.
    for j in range(51):
        x=3.61+j*.232
        for side in [-1,1]:
            end=x+side*.63
            if 3.58<end<15.4:
                panel('dust',(x,2.896,5.08),(x+.015,2.896,5.08),
                      (end+.015,2.896,6.23),(end,2.896,6.23))
    # Raised green metal lettering modeled as stroke strips.
    letters=[
        [[(0,0),(0,1)],[(0,.43),(.79,1)],[(.28,.65),(.8,0)]],
        [[(.42+.4*cos(t*pi/8),.5+.45*sin(t*pi/8)) for t in range(17)]],
        [[(0,0),(0,1),(.78,0),(.78,1)]],
        [[(.09,.25),(.17,.09),(.38,.05),(.57,.13),(.61,.3),(.61,1)]],
        [[(0,1),(0,.22),(.12,.08),(.39,.04),(.66,.08),(.79,.22),(.79,1)]],
        [[(0,0),(0,1)],[(.79,0),(.79,1)],[(0,.49),(.79,.49)]]]
    for j,glyph in enumerate(letters):
        for line in glyph:
            for (a,b),(c,d) in zip(line,line[1:]):
                dx,dy=c-a,d-b
                t=.099/hypot(dx,dy)
                x=5.29+1.49*j
                y=5.24
                panel('millGreen',(x+a-dy*t,3.04,y+.83*b+dx*t),(x+c-dy*t,3.04,y+.83*d+dx*t),
                      (x+c+dy*t,3.04,y+.83*d-dx*t),(x+a+dy*t,3.04,y+.83*b-dx*t))
    for j in range(4):
        v=j*6.7+2.67
        surface('road',[xy(u,t) for u,t in [(4.94,v),(12.24,v),(12.24,v+6.7),(4.94,v+6.7)]],.115,4)

build_konjuh()
