"""Local landmark models derived from street photography and OSM footprints. Dimensions are estimates."""
def local(x,z,rot):
    return lambda u,v:(x+cos(rot)*u-sin(rot)*v,z+sin(rot)*u+cos(rot)*v)
layer='Landmarks';chunk='Islamski centar'
exec(compile((root/'Source'/'centre.py').read_text(encoding='utf8'),'centre.py','exec'))
# Open paved forecourt with alternating joint strips and low planters
for x,z,w,d,ang in [(113,-300,71,60,-.351),(65,-309,48,30,-.31),(40,-280,53,41,-.31),(10,-339,31,79,-.33),(-58,180,77,69,-.05)]:
    F=local(x,z,ang)
    for i in range(-3,3):
        for j in range(-4,4):
            surface('path',[F((i+a)*w/6,(j+b)*d/8) for a,b in [(0,0),(0,1),(1,1),(1,0)]],.096,3)
for j in range(3,12):
    x,z=local(138,-298,-.35)(0,j*-3.2)
    y=elevation(x,z)
    cube('stone',x,z,y+.12,2.2,2.3,.32,-.35)
    lathe('foliage',x,z,[(y+.44,.86),(y+.93,.7),(y+1.18,0)],10)
# Civic offices on Alije Izetbegovića, two wings flanking a projecting mullioned entrance
chunk='Gradska uprava'
theta=1.24
F=local(-2.18,-335.3,theta);H=elevation(-2,-335)
def civic(k,u,v,y,w,d,h):cube(k,*F(u,v),H+y,w,d,h,theta)
civic('peach',0,-6.54,-.5,57,12.9,10.55)
civic('civic',0,-.05,0,57,.16,3.4)
civic('peach',21,-18.2,-.25,13,12,10.33)
civic('tileRed',21,-18.2,10,13.6,12.8,.5)
civic('tileRed',0,-6.5,10.1,58,14,.34)
for side in (-1,1):
    for j in range(2):
        y=3.34+j*3.29
        civic('stone',16.6*side,.61,y,23.6,1.5,.2)
        civic('silver',16.6*side,1.32,y+1.11,23.6,.068,.075)
        for l in range(90):civic('silver',(5+l*.26)*side,1.32,y+.2,.034,.048,.91)
    for i in range(6):
        u=side*(6.75+i*3.91)
        for j in range(3):
            y=.91+j*3.31
            civic('trim',u,.09,y,2.39,.19,1.78)
            civic('blueglass' if (i+j)%3 else 'skyglass',u,.2,y+.08,2.2,.062,1.6)
            civic('trim',u+.29,.245,y,.058,.05,1.76)
            civic('trim',u,.245,y+1.25,2.21,.05,.057)
        civic('silver',u-1.7,1.28,3.4,.07,.07,6.74)
        civic('trim',u,-13.06,1.1,2,.11,7.84)
        for j in range(3):civic('glass',u,-13.14,1.2+j*3,1.86,.1,1.54)
civic('silver',0,.56,-.2,10,2.72,12.33)
for j in range(9):
    for l in range(9):
        if j==4 or l in (2,5):continue
        civic('blueglass' if l%3 else 'skyglass',(j-4)*1.047,1.962,.35+l*1.27,.974,.11,1.175)
civic('metal',0,2.52,3.16,9,1.72,.17)
for j in range(3):civic('stone',0,2.65-j*.18,.12+j*.13,6.6,1.5-j*.32,.135)
for j in [-3.5,3.5]:civic('metal',j,2.6,.1,.17,.17,3.07)
for j in range(55):
    x,z=F(j-27,4.49)
    cube('yellow' if j%2 else 'charcoal',x,z,elevation(x,z)+.14,.98,.22,.14,theta)
# Circular park fountain
chunk='Fountain'
X,Z=44,-289;H=elevation(X,Z)
lathe('stone',X,Z,[(H+.1,5.2),(H+.26,5.2),(H+.26,4.48),(H+.68,4.48),(H+.68,4.07),(H+.31,4.07)],48)
lathe('water',X,Z,[(H+.51,4.12),(H+.51,0)],48)
lathe('trim',X,Z,[(H+.45,.45),(H+1.6,.24),(H+1.73,1.65),(H+1.84,1.63),(H+1.85,0)],24)
# Bus station office and shelter. Text is original typesetting.
chunk='Autobuska stanica'
theta=.856;F=local(-66,186,theta);H=elevation(-66,186)
def station(k,u,v,y,w,d,h):cube(k,*F(u,v),H+y,w,d,h,theta)
station('stone',0,0,-.45,31,7.8,4.5)
station('blueglass',0,-3.95,.55,29,.14,2.85)
station('trim',0,-4.1,3.05,14,.37,2.5)
station('metal',0,-1.15,5.59,32,11.5,.25)
station('trim',0,-4.33,3.12,13.8,.08,2.3)
# Sign surface with complete UV coordinates
face('stationSign',[pos(F(u,-4.39),H+y) for u,y in [(-6.7,3.17),(6.7,3.17),(6.7,5.35),(-6.7,5.35)]],[(1,0),(0,0),(0,1),(1,1)])
for j in range(13):station('trim',-14.4+j*2.4,-4,.12,.105,.27,2.91)
station('silver',-4,-16,4.72,38,6.7,.16)
for j in range(6):
    station('charcoal',-21.5+j*7,-16,-.16,.22,.25,5)
    station('metal',-21.5+j*7,-16,4.41,.2,6.5,.29)
    station('wood',-21.5+j*7,-15,.52,3,.55,.13)
    for k in [-1,1]:station('metal',-21.5+j*7+k,-15,.1,.16,.52,.45)
