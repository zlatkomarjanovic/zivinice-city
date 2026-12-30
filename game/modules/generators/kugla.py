"""Živinička lopta and the factory's north street. Compare 10:22 and 10:28."""
def build_tank():
    global layer,chunk
    layer='Landmarks';chunk='Kugla'
    X,Z=-411.37,-452.67
    H=elevation(X,Z)
    for i,c in enumerate(('563b32','68483d','53382e','603e32','553932','523a36')):
        mat('iron'+str(i),c)
    mat('tankRib','322628');mat('tankCap','836152')
    mat('shaft','473d3c');mat('verdigris','497469')
    def cylinder(k,profile,n=32):lathe(k,X,Z,[(H+y,r) for y,r in profile],n)
    cylinder('stone',[(-.6,1.46),(.25,1.46),(.39,1.27),(.39,.81)])
    cylinder('shaft',[(.22,.82),(9.85,.74),(19.84,.70),(26.43,.66)],40)
    cylinder('verdigris',[(26.1,.67),(27.27,.71),(27.72,1.11),(27.85,1.32)])
    for y,r in [(1.18,.82),(9.63,.76),(19.3,.72),(26.13,.68),(27.33,.84)]:
        cylinder('tankRib',[(y-.08,r),(y-.055,r+.05),(y+.07,r+.05),(y+.085,r)])
        for j in range(14):
            a=j*2*pi/14
            cube('tankRib',X+r*cos(a),Z+r*sin(a),H+y-.16,.083,.079,.35,a)
    # Hand-measured proportions from two camera angles, with a ribbed steel shell.
    CY,R=31.79,4.45
    def shell(a,b,r=R):
        return X+r*cos(a)*cos(b),-Z+r*sin(a)*cos(b),H+CY+1.01*r*sin(b)
    for j in range(32):
        a=j*pi/16;c=a+pi/16
        for i in range(28):
            b=-1.353+2.68*i/28;d=b+2.68/28
            face('iron'+str((17*j+7*(i//5))%6),[shell(a,b),shell(c,b),shell(c,d),shell(a,d)])
            face('tankRib',[shell(a,b,R+.024),shell(a+.009,b,R+.024),shell(a+.009,d,R+.024),shell(a,d,R+.024)])
            if i%2==0:
                for offset in [.016,.178]:
                    face('tankRib',[shell(a+offset+u,b+v,R+.022) for u,v in [(0,0),(.014,0),(.014,.014),(0,.014)]])
    for t in [-1.13,-.59,-.13,.34,.81,1.19]:
        y=CY+R*1.01*sin(t);r=R*cos(t)
        cylinder('tankRib',[(y-.036,r+.028),(y+.036,r+.028)],64)
    cylinder('tankCap',[(36.11,1.099),(36.23,1.04),(36.32,.55),(36.33,.0)])
    cylinder('tankRib',[(36.32,.36),(36.43,.36),(36.44,0)])
    # Narrow guy lines using local tubes.
    from mathutils import Vector
    for a in [0,2.094,4.189]:
        b=Vector((X,-Z,H+26.8));t=Vector((X+9.6*cos(a),-Z+9.6*sin(a),H+.25))
        d=(t-b).normalized();u=d.cross(Vector((0,0,1))).normalized()*.017;v=u.cross(d)
        for j in range(5):
            def offset(k):return cos(k*2*pi/5)*u+sin(k*2*pi/5)*v
            face('shaft',[tuple(p+offset(k)) for p,k in [(b,j),(b,j+1),(t,j+1),(t,j)]])
    D['trees']=[p for p in D['trees'] if hypot(p[0]-X,p[1]-Z)>4]
    for t in range(19):
        a=t*2.399
        x=X+(6+3*sin(t))*cos(a);z=Z+(6+3*cos(t))*sin(a)
        if hypot(x-X,z-Z)>4.1:D['trees'].append([x,z,5.6+2.4*sin(t*13.81)])
    D['places']+=[['Živinička kugla',-389,-420,-.598],['Konjuh · kapija',-196.1,-223.3,-2.16],['Konjuh · hale',-363,-340,-1.38]]
    D['openSites']=[944706714,944706717]
    D['circles']=[[X,Z,1.25],[-366.17,-322.22,3.04]]
    D['flight']=[[622,-425.23,-396.69,49.835,.587,-.330,39.45],[628,-455.104,-421.035,45.299,1.315,-.253,39.45]]
build_tank()
