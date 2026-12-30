"""Five city landmarks. Run from city.py after landmarks.py, before flush().
See district.md for geometry provenance and estimated parts.
"""
def build_district():
    global layer,chunk
    layer='Landmarks'
    mat('districtSign','ffffff','district')
    for k,c in [('bingoGreen','185147'),('screen','21252a'),('bronze','6f523c'),
                ('ochre','d9a146'),('ivoryStone','f3e7ce'),('greenRoof','89ae99')]:
        mat(k,c)
    footprints={i:(p,tri) for i,p,h,n,r,k,tri in D['buildings']}
    def site(i,name,x,z,rot):
        global chunk
        nonlocal X,Z,R,H,I
        X,Z,R,H,I=x,z,rot,elevation(x,z),i
        chunk=name
    X=Z=R=H=I=0
    def plan(u,v):
        return X+u*cos(R)-v*sin(R),Z+u*sin(R)+v*cos(R)
    def xyz(u,v,y):
        return pos(plan(u,v),H+y)
    def box(k,u,v,y,w,d,h):
        cube(k,*plan(u,v),H+y,w,d,h,R)
    def sheet(k,*pts):
        face(k,[xyz(*p) for p in pts],[(p[0]/3+p[1]/6,p[2]/3-p[1]/4) for p in pts])
    def shell(k,h):
        p,tri=footprints[I]
        for a,b in zip(p,p[1:]+p[:1]):
            wall(k,a,b,H-1,H+h)
        for a,b,c in tri:
            face('flat',[pos(j,H+h) for j in (a,b,c)])
    def sign(row,x,v,y,w,h):
        a,b=x-w/2,x+w/2
        top=1-row/16-.004
        bot=1-(row+1)/16+.004
        face('districtSign',[xyz(a,v,y),xyz(b,v,y),xyz(b,v,y+h),xyz(a,v,y+h)],
            [(.004,bot),(.996,bot),(.996,top),(.004,top)])
    def panel(x,v,y,w,h,k='blueglass',rim='silver'):
        box(rim,x,v,y,w,.11,h)
        box(k,x,v+.06,y+.075,w-.15,.045,h-.15)
    def rail(x,v,y,w,k='metal'):
        for dy in [0,.91]:
            box(k,x,v,y+dy,w,.06,.06)
        n=ceil(w/.27)
        for j in range(n+1):
            box(k,x+w*(j/n-.5),v,y,.032,.04,.94)
    def mast(x,v,*profile):
        lathe('bronze',*plan(x,v),[(H+h,r) for h,r in profile],16)
    # Long parking elevation and returns follow the irregular OSM mall footprint.
    site(835820898,'TC Bingo',-610.315,-920.855,-1.915)
    shell('trim',15.8)
    box('screen',0,.11,-.48,123.4,.26,5.19)
    box('screen',-32,.12,4.65,59,.25,6.35)
    for j in range(28):
        x=-60+j*4.45
        box('silver',x,.07,11,.09,.09,4.8)
        if j in [2,6,7,11,24,25,26]:
            y=11.72 if j%2 else 13.42
            panel(x+.95,.22,y,1.76,15.78-y,'skyglass','yellow' if j%2 else 'screen')
        if x>7:
            panel(x,.34,.04,4.38,3.39,'vitrine','charcoal')
            box('metal',x,.5,.05,.068,.1,3.25)
        elif x<-13:
            panel(x,.31,4.6,4.4,3.67,'glass','charcoal')
            for t in range(7):
                box('screen',x+t*.6-1.8,.56,4.5,.083,.14,6.97)
    # Projecting green portal and open-sided parking gallery.
    box('bingoGreen',-3,1.05,3.4,10.85,2.1,13.9)
    box('screen',-4.24,2.14,9.4,8.2,.2,3.91)
    box('glass',-4.25,2.26,9.49,7.8,.08,2.46)
    box('bingoGreen',-4.29,2.28,11.86,8.31,.23,1.62)
    box('screen',20,.31,8.1,35,.5,6.5)
    box('bingoGreen',20,1.43,7.37,36.1,2.78,1.61)
    box('bingoGreen',20,1.43,13.3,36.1,2.78,1.7)
    box('bingoGreen',37,1.43,8.97,2.1,2.78,4.37)
    box('skyglass',19,2.66,8.98,33.8,.08,1.05)
    box('silver',19,2.68,10.03,33.8,.09,.07)
    for i in range(18):
        box('silver',2.57+i*1.94,2.72,8.93,.052,.08,1.18)
    for j in range(26):
        u=2.74+j*1.34
        base=max(3.42,min(13.21,3.46+(u-6)*.64))
        box('screen',u,3.04,base,.12,.3,17.35-base)
        box('screen',u,3.02,base,.31,.17,max(.08,14.86-base))
    for y in [14.96,16.09,17.27]:
        box('screen',19.54,3.05,y,34,.12,.1)
    sheet('screen',(2.5,2.9,3),(7.8,2.9,3),(16.4,2.9,8.4),(2.5,2.9,8.4))
    sign(0,-3,2.45,14.26,9.84,2.6)
    sign(1,-3,2.19,8.02,9.66,1.21)
    sign(2,-5.15,2.19,5.18,2.73,2.24)
    sign(3,-1,2.19,5.18,4.42,2.24)
    for x in [-39,-3]:
        sign(4,x,2.23,3.55,6.56,.63)
        box('screen',x,.45,-.3,8.91,.32,3.78)
        for q in [-4.13,4.13]:
            box('silver',x+q,.67,-.27,.32,.29,3.89)
    sign(5,16,.71,3.17,3.8,1.55)
    sign(6,-22,.83,9.69,10.15,1.92)
    sign(7,-17,.87,3.31,6.97,1.33)
    box('screen',-75.7,16.68,-.4,27.9,.37,16.45)
    for j in range(16):
        box('charcoal',-89+j*1.73,17.09,0,.14,.33,15.8)
    # Parking markings near the east gallery.
    for j in range(19):
        u=9+j*2.75
        surface('stripe',[plan(u,6),plan(u+.09,6),plan(u+.09,10.9),plan(u,10.9)],.137)

    # St John the Baptist. Four folded gables are joined at the central high point.
    site(198670558,'Sv. Ivana Krstitelja',-722.44,-1272.56,-.327)
    box('stone',0,0,-.48,20.06,18.52,1.91)
    box('trim',0,0,1.43,19.87,18.33,1.32)
    for j in range(9):
        box('stone',0,11.67-j*.29,-.12,10,.33,(j+1)*.17+.12)
        box('trim',0,11.81-j*.29,(j+1)*.17-.04,10,.045,.04)
    for j in range(4):
        width,depth=(9.92,9.16) if j%2==0 else (9.16,9.92)
        peak=13.58 if j%2==0 else 11.82
        sheet('trim',(-width,depth,2.68),(width,depth,2.68),(0,depth,peak))
        for side in [-1,1]:
            for t in range(3):
                x=side*(t*1.32+.66)
                high=peak-(abs(x)+.65)*(peak-2.68)/width
                panel(x,depth+.06,1.48,1.34,high-1.55,'glass','bronze')
                xx=x-.615*side
                sheet('glass',(xx,depth+.091,high-.07),(x+.615*side,depth+.091,high-.07),(xx,depth+.091,peak-abs(xx)*(peak-2.68)/width-.11))
                box('trim',x,depth+.18,4.69,1.35,.12,.19)
                box('trim',x,depth+.18,7.58,1.35,.12,.16)
            a=(0,0,17.8)
            b=(0,depth+1.12,peak+.69)
            c=(side*(width+.47),depth+.47,2.45)
            sheet('greenRoof',a,b,c)
            for t in range(1,13):
                sheet('patina',*[ (u,v,h+.036) for u,v,h in [mid(a,c,t/13),mid(b,c,t/13),mid(b,c,t/13+.005),mid(a,c,t/13+.005)] ])
            sheet('trim',b,c,(c[0],c[1],c[2]-.33),(b[0],b[1],b[2]-.33))
        R+=pi/2
    R-=2*pi
    box('bronze',0,0,17.76,.2,.2,1.94)
    box('bronze',0,0,19,.99,.22,.17)
    for x,v,bottom,w,h in [(-12.32,9.24,23.9,2.32,3.05),(-6.61,11.2,1.42,3.49,8.45)]:
        k='metal' if bottom>10 else 'trim'
        box(k,x,v,bottom,.24,.27,h)
        box(k,x,v,bottom+h*.72,w,.26,.23)
    box('stone',-12.32,9.24,-.34,3.49,3.46,1.84)
    box('ivoryStone',-12.32,9.24,1.47,1.35,1.35,18.66)
    box('bronze',-12.32,9.96,1.5,.14,.13,18.52)
    for y in [20,23.29]:
        box('stone',-12.32,9.24,y,3.1,3.08,.39)
    for x in [-13.5,-11.14]:
        for v in [8.06,10.42]:
            box('ivoryStone',x,v,20.29,.41,.41,3.03)
    mast(-12.32,9.24,(20.78,.79),(21.28,.49),(22.14,.4),(22.42,.08),(23.36,.08))
    mast(-12.32,9.24,(23.65,1.74),(24.52,0))
    for x in [-9,9]:
        box('stone',x,12.7,-.4,7.78,.52,1.76)
        box('trim',x,12.7,1.36,7.99,.64,.14)
    surface('path',[plan(-4,11),plan(4,11),plan(4,26),plan(-4,26)],.13)

    # Bezistan, Alije Izetbegovića storefront. Shop names are from 2018.
    site(238959778,'Bezistan',98.75,-110.35,1.212)
    box('ochre',0,0,-.55,14.04,35.93,4.6)
    box('ivoryStone',0,0,4.05,14.19,36,6.13)
    box('stone',0,0,3.97,14.48,36.25,.21)
    for side in [-1,1]:
        sheet('tile',(0,-18.34,13.1),(0,18.34,13.1),(7.45*side,18.34,10.05),(7.45*side,-18.34,10.05))
        sheet('ivoryStone',(-7,18*side,10.18),(7,18*side,10.18),(0,18*side,13.1))
        for j in range(10):
            v=-16.2+j*3.6
            for y in [.12,4.48,7.61]:
                box('bronze',7.12*side,v,y,.14,3.09,2.74 if y<1 else 1.94)
                box('vitrine' if y<1 else 'blueglass',7.2*side,v,y+.09,.07,2.88,2.56 if y<1 else 1.76)
                box('trim',7.28*side,v,y,.08,.095,2.74 if y<1 else 1.94)
        for j in range(4):
            x=side*(j*1.66+.84)
            panel(x,18.05,.17,1.63,2.94,'glass' if j==0 else 'vitrine','trim')
            panel(x,18.09,4.21,1.62,2.39,'glass','bronze')
            panel(x,18.09,7.79,1.27,1.71,'skyglass','trim')
        box('trim',2.23*side,19.31,4.07,.39,.41,2.56)
        box('stone',2.23*side,19.31,6.43,.57,.53,.21)
        box('ochre',2.28*side,18.26,-.16,.66,.43,4.11)
        sheet('tile',(0,17.93,8.92),(0,19.98,8.92),(side*3.05,19.98,7.43),(side*3.05,17.93,7.43))
    for j in range(20):
        a,b=pi*j/20,pi*(j+1)/20
        sheet('ivoryStone',(2.08*cos(a),19.54,6.46+sin(a)),(2.08*cos(b),19.54,6.46+sin(b)),(2.45*cos(b),19.54,7.69),(2.45*cos(a),19.54,7.69))
    sheet('ivoryStone',(-2.86,19.55,7.49),(2.86,19.55,7.49),(0,19.55,8.89))
    box('stone',0,18.92,3.83,4.98,1.97,.29)
    rail(0,19.83,4.12,4.81)
    sign(8,0,19.94,3.04,4.39,.88)
    sign(9,4.69,18.4,3.02,3.82,.69)
    sign(10,.88,19.94,4.28,2.83,.64)
    sign(11,0,18.31,2.55,1.52,.43)
    box('tileRed',0,18.47,-.42,14.18,.97,.58)

    # BKC. The city gallery documents steep roofing and mast cluster.
    site(198669879,'BKC',-167.55,-683.49,.585)
    shell('trim',7.51)
    box('stone',0,.17,7.18,41.57,.42,.48)
    box('charcoal',0,.16,-.44,41.62,.35,4.03)
    for j in range(-10,11):
        x=j*1.95
        panel(x,.39,.23,1.98,3.16,'glass' if abs(j)<4 else 'vitrine','charcoal')
        panel(x,.12,4.48,1.91,1.93,'skyglass','stone')
        if j%2:
            box('ivoryStone',x+.97,.58,-.42,.23,.55,7.55)
    box('charcoal',0,1.49,3.34,17.04,3.17,.32)
    box('screen',0,3.04,3.55,17.09,.27,1.73)
    sign(12,-6.46,3.23,3.73,2.74,1.28)
    sign(13,1.77,3.23,3.95,12.07,.79)
    for j in [-1,1]:
        box('trim',j*7.69,2.49,-.42,.4,.49,3.85)
    box('ivoryStone',-19,-29,7.51,27.14,28.91,6.08)
    sheet('flat',(-32.57,-14.54,13.59),(-5.43,-14.54,13.59),(-5.43,-5.4,7.55),(-32.57,-5.4,7.55))
    for u in [-32.57,-5.43]:
        sheet('stone',(u,-14.54,13.59),(u,-14.54,7.51),(u,-5.4,7.55))
    for x in [-28,-21,-12]:
        box('metal',x,-25,13.59,.14,.14,5)
        for side in [-1,1]:
            box('silver',x+side*.43,-25,16.11,.39,.34,2.14)
            box('metal',x,-25,16.85,1.28,.07,.09)
    # Municipal hall, separate from the new AP Arena.
    site(238953628,'Sportska dvorana',-144,-755,.543)
    shell('stone',4.29)
    box('ivoryStone',-1.25,-2.21,3.88,52.81,28.57,7.32)
    for j in [-1,1]:
        v=-2.21+j*14.38
        for t in range(9):
            x=-24.84+t*5.88
            box('silver',x,v,6.33,5.17,.26,3.26)
            for k in range(-2,3):
                box('skyglass',x+k*1.01,v+j*.17,6.42,.94,.09,3.06)
            box('metal',x,v+j*.26,8.23,5.14,.12,.08)
            if t>0:
                box('trim',x-2.94,v,4.36,.43,.61,6.92)
        box('metal',-1.25,v,11.04,53.47,.65,.29)
        sheet('flat',(-28,-2.21,12.91),(25.52,-2.21,12.91),(25.52,v+j*.39,11.24),(-28,v+j*.39,11.24))
    for x in [-27.65,25.16]:
        sheet('trim',(x,-16.54,11.13),(x,12.11,11.13),(x,-2.21,12.91))
    for j in range(9):
        x=18.36+j*1.52
        v=14.43+(x-32.6)*.041
        panel(x,v+.23,.16,1.5,2.93,'glass','silver')
    box('charcoal',24.7,15,3.02,15.99,2.21,.49)
    box('charcoal',24.7,16.07,3.04,15.99,.23,.99)
    sign(14,24.7,16.25,3.16,10.92,.79)

build_district()
