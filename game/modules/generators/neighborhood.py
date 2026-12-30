"""Street-facing residential details. Run after district.py and before flush()."""
def residential_streets():
    global layer,chunk
    layer='Detached home details'
    mat('joinery','ffffff','kuca_joinery')
    mat('firedBrick','ffffff','kuca_brick')
    mat('orangeTile','ffffff','kuca_tile')
    mat('olderTile','cbaca6','kuca_tile')
    mat('slateTile','6c9cc0','kuca_tile')
    paints=['f6e2c1','ffe1ac','ebc09e','e0e1dc','dfd0c8','fffefa','f6f2e3','e8dac0','c3cfd9','f2c99e','d4a4a4']
    for i,c in enumerate(paints):mat('stucco'+str(i),c,'kuca_stucco')
    # Infer the street elevation by projecting each exterior face onto nearby
    # road segments. Avoid the large sites which have dedicated models.
    exclude={198669873,198669886,198669875,238958083,198670558,238953628,
        238959778,835820898,198669879,238953781,238964237,835820095,
        944704832,238952407,238956302,198669896,944704830,944704831}
    cells=defaultdict(list)
    for k,w,path,name,bridge in D['roads']:
        if k!='road' or w<4.5 or bridge:continue
        for a,b in zip(path,path[1:]):
            dx,dz=b[0]-a[0],b[1]-a[1]
            if hypot(dx,dz)<.15:continue
            for i in range(int((min(a[0],b[0])-27)//42),1+int((max(a[0],b[0])+27)//42)):
                for j in range(int((min(a[1],b[1])-27)//42),1+int((max(a[1],b[1])+27)//42)):
                    cells[i,j].append((*a,dx,dz,w/2,name))
    candidates=[]
    for i,p,h,n,roof,k,_ in D['buildings']:
        if k!='house' or roof!='hip' or i in exclude or not 3<h<8.1:continue
        X,Z=(sum(v)/4 for v in zip(*p))
        d0=hypot(X-80,Z+300)
        if d0>1760 and hypot(X-774,Z-909)>330:continue
        sides=list(zip(p,p[1:]+p[:1]))
        sizes=[math.dist(a,b) for a,b in sides]
        if min(sizes)<6.4 or max(sizes)>16.8:continue
        if abs(sizes[0]-sizes[2])+abs(sizes[1]-sizes[3])>1.17:continue
        if min(sizes)*max(sizes)>210:continue
        if max(elevation(*a) for a in p)-min(elevation(*a) for a in p)>.82:continue
        best=None
        for j,(a,b) in enumerate(sides):
            x,z=mid(a,b)
            nx,nz=(b[1]-a[1])/sizes[j],(a[0]-b[0])/sizes[j]
            for u,v,dx,dz,r,name in cells[int(x//42),int(z//42)]:
                t=max(0,min(1,((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz)))
                rx,rz=u+t*dx-x,v+t*dz-z
                dist=hypot(rx,rz)
                if dist<r+2.35 or dist>r+16:continue
                alignment=(nx*rx+nz*rz)/dist
                if alignment<.79:continue
                score=dist-r+13*(1-alignment)+(.0 if name else 1.9)
                if best is None or score<best[0]:best=score,j,name,dist-r
        if best:
            score,front,name,setback=best
            # A little variation distributes the selected streets beyond downtown.
            priority=score+d0/86+random.Random(i).uniform(0,3)
            if hypot(X-774,Z-909)<260:priority-=11
            # Survey.mp4 shows rows of gabled homes around Sjever and the church.
            priority-=max(0,20-hypot(X+722,Z+1272)/11)
            candidates.append((priority,i,front,X,Z,sides,sizes,h,n,name,setback))
    triangles=0
    count=0
    for priority,i,front,X,Z,sides,sizes,h,n,name,setback in sorted(candidates):
        if triangles>=94800:break
        chunk=tile(X,Z)
        start={key:len(arr) for key,arr in groups.items()}
        base=elevation(X,Z)
        roofline=h+(.19 if abs(X)<420 and abs(Z+220)<610 else 0)
        choose=random.Random(i*19)
        paint='stucco'+str(choose.randrange(len(paints)))
        eaves=choose.choice(['charcoal','metal','bark'])
        tilekey=choose.choice(['orangeTile','orangeTile','orangeTile','olderTile','olderTile','slateTile'])
        trim=choose.choice(['trim','stone','charcoal','trim'])
        ridge=min(4.6,min(sizes)*choose.uniform(.318,.395))
        end=0 if sizes[0]<sizes[1] else 1
        if front%2!=end and sizes[front]/min(sizes)<1.18 and i%2:end=front%2
        peak=roofline+ridge
        # Broad projecting eaves with dark fascia and a glazed loft at each end.
        outer=[mid((X,Z),a,1.107) for a,b in sides]
        crest=[mid(outer[j],outer[(j+1)%4]) for j in range(4)]
        for j,(a,b) in enumerate(sides):
            x,z=mid(a,b)
            L=sizes[j]
            nx,nz=(b[1]-a[1])/L,(a[0]-b[0])/L
            rot=math.atan2(-nx,nz)
            def f(u,v):return x+u*nz+v*nx,z-u*nx+v*nz
            def q(u,v,y):return pos(f(u,v),base+y)
            def box(k,u,v,y,w,d,dy):cube(k,*f(u,v),base+y,w,d,dy,rot)
            def panel(key,u,v,y,w,dh,uv=None):
                face(key,[q(u-w/2,v,y),q(u+w/2,v,y),q(u+w/2,v,y+dh),q(u-w/2,v,y+dh)],
                    uv or [(0,0),(w/4,0),(w/4,dh/4),(0,dh/4)])
            def window(idx,u,y,w,dh,v=.149):
                s,t=(idx%3)/3,1-(idx//3+1)/4
                panel('joinery',u,v,y,w,dh,[(s+.002,t+.001),(s+.331,t+.001),(s+.331,t+.249),(s+.002,t+.249)])
            def beam(k,a,b,w):
                face(k,[pos(a[0],base+a[1]),pos(b[0],base+b[1]),pos(b[0],base+b[1]-w),pos(a[0],base+a[1]-w)])
            A,B=outer[j],outer[(j+1)%4]
            if j%2==end:
                for pt in (A,B):beam(eaves,(pt,roofline+.04),(crest[j],peak),.19)
                attic='firedBrick' if i%6==0 else paint
                face(attic,[q(-L/2-.09,.105,roofline-.01),q(L/2+.09,.105,roofline-.01),q(0,.105,peak-.028)],[(0,0),(L/3,0),(L/6,ridge/3)])
                if j==front and ridge>3.47 and i%2==1:
                    window(6+i%3,0,roofline+.04,1.35,2.11)
                    box('trim',0,.59,roofline-.14,3.46,1.15,.17)
                    panel('metal',0,1.15,roofline+.87,3.41,.06)
                    for d in range(-7,8):panel('metal',d*.24,1.15,roofline,.039,.88)
                    for d in (-1.68,1.68):
                        face('metal',[q(d,v,roofline+y) for v,y in [(.1,.88),(1.15,.88),(1.15,.93),(.1,.93)]])
                else:
                    window(i%6,0,roofline+.32,1.17,min(1.32,ridge*.39))
            else:
                C,E=crest[(j+1)%4],crest[(j-1)%4]
                s=L/3.2;t=math.dist(A,E)/3.2
                face(tilekey,[pos(B,base+roofline+.04),pos(A,base+roofline+.04),pos(E,base+peak),pos(C,base+peak)],[(0,0),(s,0),(s,t),(0,t)])
                beam(eaves,(A,roofline+.04),(B,roofline+.04),.19)
                # Soffit beneath the outer edge.
                face(eaves,[pos(pt,base+roofline-.15) for pt in (A,B,b,a)])
            panel(paint,0,.09,.24,L+.2,roofline-.23)
            panel('stone',0,.096,-.58,L+.22,.99)
            floor=(h-.14)/n
            bays=max(2,round(L/3.35))
            w=L/bays
            door=bays//2 if i%2 or bays==2 else (bays-1)//2
            entry=w*(door+.5)-L/2
            garage=i%7==0 and w>3 and n==2
            for col in range(bays):
                if j!=front and ((i+j)%6==0 or (col%2 and bays>2)):continue
                u=w*(col+.5)-L/2
                for level in range(n):
                    y=.14+floor*level
                    if j==front and col==door:
                        window(9+i%2 if level==0 else 6+i%3,u,y+.03,1.2 if not level else 1.64,min(2.33,floor*.8))
                    elif garage and j==front and col==0 and level==0:
                        window(11,u,y,w-.21,2.31)
                    else:
                        ww=min(w*(.55 if j==front else .44),1.67)
                        yy=y+floor*.248
                        window(choose.randrange(6),u,yy,ww,floor*.484)
                        if j==front:
                            face('trim',[q(u+d,v,yy-hh) for d,v,hh in [(-ww/2-.06,.085,0),(ww/2+.06,.085,0),(ww/2+.06,.28,.035),(-ww/2-.06,.28,.035)]])
                            panel('stone',u,.28,yy-.099,ww+.12,.067)
            if j!=front:continue
            # A low threshold connects the graded terrain to the flat floor slab.
            box('stone',entry,.41,-.22,1.62,.78,.46)
            if n==2:
                span=L*choose.uniform(.51,.88)
                c=entry*.29
                y=floor+.14
                depth=choose.uniform(1.12,1.55)
                box('trim',c,depth*.5,y-.21,span,depth,.22)
                metal='bark' if i%5==1 else trim
                for dy in [.11,.94]:
                    panel(metal,c,depth,y+dy,span,.065)
                    for u in (c-span/2,c+span/2):
                        face(metal,[q(u,v,y+dy+h1) for v,h1 in [(.08,0),(depth,0),(depth,.065),(.08,.065)]])
                bars=ceil(span/(.185 if i%3==1 else .31))
                for r in range(bars+1):
                    u=c-span/2+span*r/bars
                    panel(metal,u,depth-.02,y+.012,.069 if i%3==1 else .041,.98)
                for side in (-1,1):
                    u=c+side*span/2
                    for v in (.25,.56,.87):
                        face(metal,[q(u,v*depth+d,y+dy) for d,dy in [(-.026,0),(.026,0),(.026,.97),(-.026,.97)]])
                    if i%3:
                        box('trim',u-.14*side,depth-.19,-.39,.204,.199,y+.22)
                if i%3==0:
                    # An oblique second bar gives the welded steel railing depth.
                    panel('metal',c,depth-.03,y+.56,span,.049)
                    for side in [-1,1]:
                        face('metal',[q(c+d,depth-.06,y+v) for d,v in [(0,.14),(span/2*side,.91),(span/2*side,.95),(0,.18)]])
            else:
                # Red tiled porch with a timber ridge and two slim gate posts.
                width=choose.uniform(1.18,1.48)
                e=.14+floor*.743
                for side in (-1,1):
                    u=entry+width*side
                    face(tilekey,[q(u,.09,e),q(u,1.62,e),q(entry,1.62,e+.54),q(entry,.09,e+.54)],[(0,0),(.6,0),(.6,.55),(0,.55)])
                    beam(eaves,(f(u,1.62),e),(f(entry,1.62),e+.54),.13)
                    box(eaves,entry+(width-.23)*side,1.32,-.27,.108,.113,e+.35)
            # Short paths and front boundary walls only where there is a
            # broad grass setback. Keep the simulated carriageway clear.
            if setback>5.2 and i%3!=2:
                v=min(5.35,setback*.62)
                surface('path',[f(u,d) for u,d in [(entry-.61,.38),(entry-.61,v+.38),(entry+.61,v+.38),(entry+.61,.38)]],.109,2.3)
                for sign in (-1,1):
                    u1=entry+sign*.93
                    u2=sign*L*.42
                    w=abs(u2-u1)
                    if w<.9:continue
                    m=(u1+u2)*.5
                    y=elevation(*f(m,v))-base
                    box('stone',m,v,y-.39,w,.24,.74)
                    box('canopy' if i%2 else 'foliage',m,v-.17,y+.33,w,.51,.57)
                    box('stone',u1,v,y-.28,.245,.26,1.29)
            # A front rainwater pipe with two small brackets.
            u=(L/2-.29)*(1 if i%2 else -1)
            box(eaves,u,.16,-.23,.089,.096,roofline+.18)
            for y in [.69,roofline-.55]:panel('silver',u,.214,y,.122,.048)
        if i%8!=1:
            # Capped brick chimney slightly offset from the common ridge.
            a,b=crest[end],crest[end+2]
            u,v=mid(a,b,.31 if i%2 else .68)
            angle=math.atan2(b[1]-a[1],b[0]-a[0])
            u+=.85*sin(angle);v-=.85*cos(angle)
            y=base+peak+.47
            cube('firedBrick',u,v,y-2.14,.61,.49,2.14,angle)
            cube(eaves,u,v,y,.76,.61,.126,angle)
        triangles+=sum(sum(len(pts)-2 for pts,uv in arr[start.get(key,0):])
            for key,arr in groups.items() if key[0]==layer and key[1]==chunk)
        count+=1
    print('Residential street façades',count,'of',len(candidates),'candidates,',triangles,'triangles',flush=True)
    assert triangles<100000
residential_streets()
