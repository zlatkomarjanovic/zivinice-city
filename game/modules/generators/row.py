"""North row seen from the tank in Zlatko Marjanovic's 10:28 shot."""
def factory_row(i,p,y,top):
    n=i-944706658
    # Align ridgelines with the street. e is along the road, f toward the yard.
    x,z=(sum(v)/4 for v in zip(*p))
    rot=.985
    e=(cos(rot),sin(rot));f=(-sin(rot),cos(rot))
    w,d=[2*max(abs((a-x)*u+(b-z)*v) for a,b in p) for u,v in (e,f)]
    def local(u,v):return x+e[0]*u+f[0]*v,z+e[1]*u+f[1]*v
    def xyz(u,v,h):return pos(local(u,v),h)
    def box(k,u,v,h,W,D,H):cube(k,*local(u,v),h,W,D,H,rot)
    q,r=w/2+.33,d/2+.39
    ridge=[3.24,2.56,1.79,2.49,2.45,2.81,3.08][n]
    material=['rowRed','rowWarm','rowBrown','rowWarm','rowWarm','rowBrown','rowWarm'][n]
    for sign in (-1,1):
        def point(u,t,dh=0):return xyz(u,sign*r*t,top+ridge*(1-t)+dh)
        def panel(k,l,h,a,b,delta):
            pts=[point(l,a,delta),point(l,b,delta),point(h,b,delta),point(h,a,delta)]
            if sign<0:pts.reverse()
            face(k,pts,[(0,0),(0,(b-a)*r/3),((h-l)/3,(b-a)*r/3),((h-l)/3,0)])
        panel(material,-q,q,0,1,0)
        box('metal',0,sign*(r-.04),top-.11,2*q,.13,.13)
        if n in [0,5,6]:
            for j in range(4 if n==0 else 1):
                u=(j-1.5)*2.5 if n==0 else .4
                panel('flat',u-.54,u+.54,.35,.62,.055)
                panel('glass',u-.43,u+.43,.37,.60,.087)
        for u in [-q+.45,q-.45]:
            box('metal',u,sign*(d/2+.065),y,.088,.09,top-y)
        face('sand' if n==2 else 'limestone',[xyz(sign*(q-.17),v,h) for v,h in [(-r,top),(0,top+ridge),(r,top)]])
    box('copper',0,0,top+ridge-.08,w+.67,.22,.13)
    box('rust',-w*.24,.37,top+ridge-.58,.44,.68,1.05)
    box('flat',-w*.24,.37,top+ridge+.46,.56,.76,.09)
    if n in (0,1):
        for j in range(2):
            box('rowAwning',0,d/2+.52,y+2.73+j*2.9,w*.94,1.25,.24)
            box('metal',0,d/2+1.09,y+2.6+j*2.9,w*.94,.11,.16)
        for u in [-w*.44,0,w*.44]:box('metal',u,d/2+1.03,y,.085,.085,2.71)
    L=5 if n else 8
    surface('yard',[local(u,v) for u,v in [(-w/2,d/2),(-w/2,d/2+L),(w/2,d/2+L),(w/2,d/2)]],.056)
    if n in (0,3,6):box('stone',-.5*w,d/2+L*.48,y-.3,.18,L,.92)
mat('rowRed','cc6869','clay_roof_tiles')
mat('rowWarm','ffbc90','clay_roof_tiles')
mat('rowBrown','905955','clay_roof_tiles')
mat('rowAwning','892935')
