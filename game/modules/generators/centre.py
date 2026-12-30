"""Islamic Centre. Estimated geometry, see CENTRE.md for sources and limits.
Executed from landmarks.py with city.py's Blender mesh and material helpers.
"""

def build_islamic_centre():
    global chunk
    mat('oxidised','ffffff','centre_copper')
    mat('arcadeStone','ffffff','centre_concrete')
    mat('centreType','ffffff','centre_panels')
    for key,col in [('archGlass','3c606d'),('crownMetal','414949'),('mint','a2c5b6'),('emerald','217855'),('awning','16644f')]:
        mat(key,col)
    # East/south coordinates. Axis of the arch follows the sanctuary diagonal.
    X,Z=115.63,-305.72
    H=elevation(X,Z)
    street=-.354
    theta=street-pi/4
    F=local(X,Z,theta)
    W=local(X,Z,street)
    def p(u,v,h):return pos(F(u,v),H+h)
    def box(k,u,v,y,w,d,h,rot=0):cube(k,*F(u,v),H+y,w,d,h,theta+rot)
    def turn(k,u,v,profile,n=16):lathe(k,*F(u,v),[(H+y,r) for y,r in profile],n)
    def board(i,center,rot,bottom,w,h):
        plane=local(*center,rot)
        cube('metal',*center,bottom,w+.055,.105,h,rot)
        face('centreType',[pos(plane(u,.06),bottom+y) for u,y in [(-w/2,0),(w/2,0),(w/2,h),(-w/2,h)]],
             [(.005,1-(i+.97)/8),(.995,1-(i+.97)/8),(.995,1-(i+.03)/8),(.005,1-(i+.03)/8)])
    def disk(k,u,v,y,r,n=10):
        turn(k,u,v,[(y-r,.01),(y-r*.65,.77*r),(y,r),(y+r*.65,.77*r),(y+r,0)],n)

    chunk='Centar | Roof and arch'
    # A standing seam over each of the fifty-six copper panels. A rounded
    # shoulder merges into the flared skirt above the shopping gallery.
    N=56
    def cap(t,a,extra=0):
        r=9.14*cos(t)*(1+.083*math.exp(-11*t))+extra*cos(t)
        return p(r*cos(a),r*sin(a),6.65+15.77*sin(t))
    for j in range(N):
        a=j*2*pi/N;b=(j+1)*2*pi/N
        for i in range(15):
            t=i*pi/30;q=(i+1)*pi/30
            for key,lo,hi,d in [('oxidised',a,b,0),('seam',a,a+.006,.046)]:
                pts=[cap(t,lo,d),cap(q,lo,d),cap(q,hi,d),cap(t,hi,d)]
                uv=[(j/8,i/15),(j/8,(i+1)/15),((j+1)/8,(i+1)/15),((j+1)/8,i/15)]
                if i==14:del pts[2];del uv[2]
                face(key,pts,uv)
    turn('trim',0,0,[(6.36,9.19),(6.52,10.01),(6.71,10.01),(6.73,9.81)],N)
    turn('gold',0,0,[(22.36,.16),(22.72,.07),(23.04,0)],8)
    def arch(t,s,v):return p((10.14+s)*cos(t),v,6.02+(16.58+s)*sin(t))
    for j in range(52):
        t=j*pi/52;q=(j+1)*pi/52
        for v in (-.58,.58):
            for lo,hi,key in [(0,.095,'metal'),(.095,1.54,'archGlass'),(1.54,1.65,'metal'),(1.65,2.24,'trim'),(2.24,2.33,'crownMetal')]:
                face(key,[arch(t,lo,v),arch(q,lo,v),arch(q,hi,v),arch(t,hi,v)])
            if not j%2:
                face('charcoal',[arch(t,0,v*1.02),arch(t,1.59,v*1.02),arch(t+.006,1.59,v*1.02),arch(t+.006,0,v*1.02)])
        for k,s in [('silver',2.33),('metal',0)]:
            face(k,[arch(t,s,-.58),arch(q,s,-.58),arch(q,s,.58),arch(t,s,.58)])

    chunk='Centar | Minarets'
    for side in (-1,1):
        u=side*15.55
        for key,shape in [
            ('mint',[(-.35,1.62),(6.42,1.48),(8.9,1.25),(16.15,1.14)]),
            ('trim',[(16.15,1.14),(37.6,1.03),(41.9,.93)]),
            ('trim',[(5.66,1.5),(6.1,2.54),(6.99,2.54)]),
            ('archGlass',[(6.99,2.47),(8.29,2.47)]),
            ('crownMetal',[(8.29,2.56),(9.27,2.56)]),
            ('oxidised',[(9.27,2.63),(9.74,1.24)]),
            ('emerald',[(41.99,1.43),(42.64,1.43)]),
            ('crownMetal',[(42.64,1.51),(43.1,1.37),(47.8,.39),(50.01,.12)]),
            ('gold',[(50,.11),(50.36,.11),(50.94,0)])]:
            turn(key,u,0,shape,24)
        for height in [37.32,40.46]:
            turn('crownMetal',u,0,[(height-.55,1.03),(height-.15,1.91),(height,1.99),(height+1.15,1.99),(height+1.16,1.0)],24)
            turn('silver',u,0,[(height+.03,2),(height+.08,2),(height+.08,1.98)],24)
            for j in range(14):
                a=j*pi/7
                box('silver',u+2*cos(a),2*sin(a),height,.06,.088,1.23,a)
        turn('seam',u,0,[(41.6,2.1),(42.02,1.42)],24)
        for y,size in [(50.11,.19),(50.46,.12)]:disk('gold',u,0,y,size,8)
        for i in range(16):
            a=i*pi/8
            box('metal',u+2.48*cos(a),2.48*sin(a),6.98,.09,.093,1.36,a)
        # Glazed bridge between the minaret pod and the dome.
        for k,y,w,d,h in [('trim',5.78,6.67,4.1,1.19),('archGlass',6.97,6.7,3.96,1.32),('crownMetal',8.29,6.7,4.18,1.0),('oxidised',9.29,6.7,4.23,.16)]:
            box(k,12.05*side,0,y,w,d,h)
        for i in range(6):
            for sign in (-1,1):box('metal',side*(10.02+.68*i),sign*2,6.96,.048,.092,1.36)

    chunk='Centar | Shop arcade'
    # Lower, clipped corner retail plinth. Windows are recessed behind an
    # independently modelled round concrete fascia on the pedestrian side.
    def curve(u):return 14.18-.047*u*u
    rim=[(u,curve(u)) for u in range(-16,17)]+[(18.4,0),(0,-18.4),(-18.4,0)]
    for (u,v),(s,t) in zip(rim,rim[1:]+rim[:1]):
        a,b=F(u,v),F(s,t)
        wall('trim',a,b,H-.55,H+.35)
        wall('vitrine' if v>=2 and t>=2 else 'archGlass',a,b,H+.35,H+3.49,max(1,round(math.dist(a,b)/2.95)))
        face('stone',[p(0,0,3.49),p(u,v,3.49),p(s,t,3.49)])
    for u in range(-16,17,2):
        rot=math.atan(-.094*u)
        box('trim',u,curve(u),.22,.13,.23,3.26,rot)
        if u%4==0:turn('trim',u,curve(u)+.79,[(.14,.18),(.38,.18),(.4,.145),(3.42,.145)],10)
    # Profile extrusion and joint spacing of the overhanging balcony.
    profile=[(-.46,3.32),(1.44,3.32),(1.69,3.5),(1.84,3.93),(1.77,4.55),(1.54,4.99),(1.37,5.07),(-.46,5.07)]
    for u in range(-16,16):
        def rail(x,d,h):return p(x,curve(x)+d,h)
        for (d,y),(e,h) in zip(profile,profile[1:]):
            face('arcadeStone',[rail(u,d,y),rail(u+1,d,y),rail(u+1,e,h),rail(u,e,h)],
                 [(u/3,(y-3.32)/1.75),((u+1)/3,(y-3.32)/1.75),((u+1)/3,(h-3.32)/1.75),(u/3,(h-3.32)/1.75)])
        if u%4==0:
            turn('metal',u,curve(u)+1.23,[(5,.034),(5.48,.034)],6)
            disk('trim',u,curve(u)+1.23,5.55,.12,8)
    for side in (-1,1):
        face('arcadeStone',[rail(side*16,d,h) for d,h in profile],[(d/2,(h-3.3)/2) for d,h in profile])
    turn('trim',0,0,[(3.43,9.39),(6.44,9.39)],40)
    for u in [-8,-4,0,4,8]:turn('trim',u,math.sqrt(9.31**2-u*u),[(3.42,.7),(6.44,.7)],12)

    # Green fabric café canopy above pavement furniture. Position is inferred.
    for i in range(-7,1):
        v=curve(i);t=curve(i+1)
        face('awning',[p(i,v+1.35,3.31),p(i+1,t+1.35,3.31),p(i+1,t+4.32,2.73),p(i,v+4.32,2.73)])
        wall('awning',F(i,v+4.32),F(i+1,t+4.32),H+2.53,H+2.74)
        wall('trim',F(i,v+4.34),F(i+1,t+4.34),H+2.56,H+2.59)
        if i in (-7,0):turn('metal',i,v+4.16,[(0,.036),(2.8,.036)],6)
    board(0,F(-3.5,curve(-3.5)+4.41),theta+.317,H+2.48,3.09,.38)
    for u in (-5.81,-3.47,-1.14):
        v=curve(u)+2.45
        turn('metal',u,v,[(.31,.26),(.36,.08),(.99,.055)],8)
        box('wood',u,v,.98,.76,.78,.067)
        for side in (-1,1):
            box('wood',u+.68*side,v,.7,.42,.43,.07)
            box('wood',u+.89*side,v,.75,.055,.45,.47)
            for d in (-.16,.16):box('metal',u+.68*side,v+d,.18,.35,.042,.53)
    for i,u in [(6,4.24),(3,8.2),(1,12.18),(2,-10.63)]:
        board(i,F(u,curve(u)+.3),theta+math.atan(-.094*u),H+2.65,3.03,.55)
    # Street wing. Pale render, continuous two-storey curtain wall, red hipped roof.
    chunk='Centar | Oslobodjenja wing'
    def wing(k,u,v,y,w,d,h):cube(k,*W(u,v),H+y,w,d,h,street)
    wing('peach',-23.56,7.0,-.7,21.74,14,7.14)
    wing('stone',-23.56,14,.08,21.8,.28,.46)
    for j in range(7):
        u=-32.69+3.08*j
        wing('vitrine',u,14,.47,2.93,.25,2.78)
        wing('archGlass',u,14,3.49,2.93,.25,2.61)
        wing('trim',u,14.17,3.45,.086,.11,2.64)
        wing('trim',u,14.17,4.95,3.08,.11,.1)
        wing('trim',u-1.54,14.08,.47,.14,.23,5.76)
        wing('archGlass',u,-.02,1,2.84,.18,4.88)
    wing('trim',-23.56,14.1,3.19,21.82,.27,.3)
    wing('tileRed',-23.56,7,6.38,22.52,14.72,.19)
    board(4,W(-23.5,14.24),street,H+2.7,3.9,.58)
    def wp(u,v,h=6.56):return pos(W(u,v),H+h)
    a,b,c,d=[wp(u,v) for u,v in [(-34.82,-.36),(-12.3,-.36),(-12.3,14.36),(-34.82,14.36)]]
    e=wp(-28.45,7,8.34);f=wp(-18.67,7,8.34)
    for pts in [[a,d,e],[b,a,e,f],[c,b,f],[d,c,f,e]]:
        face('tileRed',pts)

    chunk='Centar | Upper entrance'
    # The second entrance across the square is backed by a fan of small cupolas.
    for side in (-1,1):
        a,b=F(0,-18.36),F(side*18.36,0)
        wall('trim',a,b,H+3.4,H+6.03)
        face('crownMetal',[p(0,-18.36,6.03),p(side*18.36,0,6.03),p(0,0,6.03)])
    turn('trim',0,-13,[(3.3,6.5),(3.62,6.75),(3.88,6.75),(3.88,0)],32)
    turn('trim',0,-13,[(6.11,6.8),(6.38,6.8),(6.39,0)],32)
    turn('trim',0,-13,[(3.75,5.36),(6.19,5.36)],32)
    for i in range(-3,4):
        a=i*.364
        u,v=5.4*sin(a),-13-5.4*cos(a)
        box('archGlass',u,v,4.01,1.61,.16,1.37,a)
        for j in range(8):
            t=pi*j/8;d=pi*(j+1)/8
            def pane(t):return p(u+.81*cos(t)*cos(a),v+.81*cos(t)*sin(a),5.33+.61*sin(t))
            face('archGlass',[p(u,v,5.33),pane(t),pane(d)])
        turn('crownMetal',u*.9,-13+(v+13)*.9,[(6.39+.89*sin(t*pi/10),.86*cos(t*pi/10)) for t in range(5)]+[(7.28,0)],12)
        turn('trim',1.15*u,-13+(v+13)*1.15,[(.05,.21),(3.42,.21)],10)
    for i in range(21):
        box('stone',-6.7+i*.31,-18.57,.04, .317,2.03,.18+(i+1)*.171)
    box('trim',0,-19.46,3.34,4.62,.69,.57)
    board(5,F(0,-19.84),theta+pi,H+3.37,4.42,.51)
    for side in (-1,1):
        angle=side*pi/4
        for j in range(3,10):
            u=j*1.7*side
            box('trim',u,abs(u)-18.40,.29,.17,.18,3.26,angle)
        for j in range(4,9):
            u=j*1.74*side
            box('archGlass',u,abs(u)-18.40,4.06,1.71,.14,1.29,angle)
            box('trim',u,abs(u)-18.5,4.04,.054,.09,1.34,angle)
            box('silver',u,abs(u)-18.52,4.03,1.83,.16,.068,angle)

    chunk='Centar | Kiosk and forecourt'
    # Narrow metal kiosk, cobalt valance, glazed counters and louvred shutters.
    u,v=3.72,21.42
    y=elevation(*F(u,v))-H+.14
    for k,h,w,d,t in [('metal',0,3.17,2.32,.14),('silver',.14,3.22,2.38,.9),('vitrine',1.04,3.18,2.29,1.37),('trim',2.39,3.53,2.64,.08),('midnight',2.46,3.47,2.56,.32),('silver',2.78,3.53,2.62,.09)]:
        box(k,u,v,y+h,w,d,t)
    for s in (-1,1):
        for j in (-1,0,1):box('trim',u+j*1.57,v+s*1.165,y+.12,.066,.07,2.35)
        box('trim',u,v+s*1.18,y+1.01,3.2,.17,.08)
    board(7,F(u,v+1.31),theta,H+y+2.48,1.96,.28)
    # Low square aggregate planters with clipped shrubs and cone-shaped evergreens.
    for u,v in [(-13.9,10),(-9.69,14.2),(-7.7,16.3),(10.7,12.3)]:
        y=elevation(*F(u,v))-H+.09
        box('arcadeStone',u,v,y,2.58,1.08,.43,.37)
        box('earth',u,v,y+.43,2.37,.91,.04,.37)
        for i in (-1,0,1):
            a=u+i*.81;b=v+.32*i
            turn('canopy' if i else 'foliage',a,b,[(y+.45,.31),(y+.89,.46),(y+1.28,.32),(y+(2.53 if not i else 1.45),0)],9)
    for i in range(9):
        u=-12+2*i;v=20-.029*u*u
        if -8<u<1:continue
        y=elevation(*F(u,v))-H+.14
        disk('stone',u,v,y+.34,.36)
    # Paving edge at Oslobođenja. Follow the graded terrain.
    for i in range(36):
        x,z=W(-24+i,27.05)
        cube('yellow' if i%2 else 'charcoal',x,z,elevation(x,z)+.128,.99,.22,.124,street)
    # Keep the collision outline aligned with the arc, leaving the canopy walkable.
    for b in D['buildings']:
        if b[0]==198669875:
            b[1]=[W(-34.43,0),W(-13.03,0),F(0,-18.39),F(18.39,0)]+[F(u,curve(u)) for u in range(16,-16,-1)]+[W(-13.01,14),W(-34.43,14)]
            break

build_islamic_centre()
chunk='Islamski centar'
