"""Run with Blender 4.5 LTS in background. Every web triangle is read back from a Blender mesh."""
import bpy,os,sys,math,json,random,time,numpy as np
from math import sin,cos,pi,hypot,ceil
from pathlib import Path
from collections import defaultdict
random.seed(75270)
root=Path(__file__).resolve().parents[1]
A=root/'Assets'; out=root/'Deliverables'
D=json.loads((A/'recipe.json').read_text(encoding='utf8'))
grid=D['grid']
D['trees']+=json.loads((A/'gardens.json').read_text('utf8'))
D['trees']=[p for p in D['trees'] if not (45<p[0]<77 and -308<p[1]<-295) and not (48<p[0]<122 and -286<p[1]<-241 and abs(p[1]+247.48+.43*(p[0]-47))<5)]
D['places'][2][1:]=[49,-301,1.61]
D['places'][0][1:]=[152,-285,-1.12]
D['places'][1][1:]=[-18.4,-326.7,1.113]
D['places'][4][1:]=[-50,172.1,-2.285]
D['trees']=[p for p in D['trees'] if not (40<p[0]<152 and -331<p[1]<-268) and not (-28<p[0]<10 and -372<p[1]<-290) and not (-88<p[0]<-29 and 155<p[1]<209)]
for Z in range(-408,-168,13):
    if abs(Z+333)>15 and abs(Z+311)>7 and abs(Z+238)>9:D['trees'].append([.344*(Z+293)-5,Z,10+sin(Z)])
D['trees']+=[[33,-287,8],[36,-299,11],[55,-281,8],[63,-286,9],[57,-295,6],[80,-320,9],[27,-317,10]]

bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.unit_settings.system='METRIC'
sc.render.engine='CYCLES'
sc.cycles.samples=12
sc.render.resolution_x=1440;sc.render.resolution_y=900
sc.render.resolution_percentage=100
sc.world=bpy.data.worlds.new('Morning')
sc.world.use_nodes=True
sc.world.node_tree.nodes['Background'].inputs[0].default_value=(.63,.78,1,1)
# Procedural Nishita atmosphere. A separate sun handles the shadow pass.
sky_tree=sc.world.node_tree
sky_tex=sky_tree.nodes.new('ShaderNodeTexSky')
sky_tex.sky_type='NISHITA'
sky_tex.sun_disc=False
sky_tex.sun_elevation=.77
sky_tex.sun_rotation=2.32
sky_tex.altitude=220
sky_tex.air_density=1.1
sky_tex.dust_density=.55
sky_tree.links.new(sky_tex.outputs['Color'],sky_tree.nodes['Background'].inputs[0])
sky_tree.nodes['Background'].inputs[1].default_value=.24
sc.view_settings.look='AgX - Medium High Contrast'
mats={}; spec={}
def mat(key,color,texture=None):
    c=tuple(float(int(color[i:i+2],16)/255)**2.2 for i in (0,2,4))+(1,)
    m=bpy.data.materials.new(key);m.use_nodes=True;m.diffuse_color=c
    tree=m.node_tree; shader=tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value=c
    if texture:
        img=tree.nodes.new('ShaderNodeTexImage');img.location=(-640,220)
        img.image=bpy.data.images.load(str(A/(texture+'.jpg')),check_existing=True)
        mix=tree.nodes.new('ShaderNodeMixRGB');mix.blend_type='MULTIPLY';mix.inputs[0].default_value=1;mix.inputs[2].default_value=c;mix.location=(-300,210)
        tree.links.new(img.outputs[0],mix.inputs[1]);tree.links.new(mix.outputs[0],shader.inputs[0])
        if (A/(texture+'_nor.jpg')).exists():
            normal=tree.nodes.new('ShaderNodeTexImage');normal.location=(-660,-150)
            normal.image=bpy.data.images.load(str(A/(texture+'_nor.jpg')),check_existing=True)
            normal.image.colorspace_settings.name='Non-Color'
            bump=tree.nodes.new('ShaderNodeNormalMap');bump.location=(-320,-150);bump.inputs[0].default_value=.55
            tree.links.new(normal.outputs[0],bump.inputs['Color']);tree.links.new(bump.outputs[0],shader.inputs['Normal'])
    if key in ('glass','skyglass','blueglass','archGlass','patina','copper','crownMetal','oxidised'):
        shader.inputs['Roughness'].default_value=.48 if key=='oxidised' else .22
        shader.inputs['Metallic'].default_value=.46
    mats[key]=m; spec[key]=[color,texture]
for key,col,tex in [
 ('grass','abffbb','grass_ground'),('forest','749163','grass_ground'),('field','e2cf84','grass_ground'),('park','aaffb6','grass_ground'),('pitch','8ec785','grass_ground'),
 ('road','e5ded7','asphalt_02'),('path','eadcce','concrete_pavers_02'),('plaza','ffe5d5','brick_pavement_02'),('square','e3ddd9','concrete_pavers_02'),('yard','c1bcb2','concrete_pavers_02'),
 ('tile','fff4ee','clay_roof_tiles'),('rust','daa298','clay_roof_tiles'),('flat','9ca3a4','white_plaster_02'),('limestone','fff8eb',None),
 ('water','478887',None),('rail','756755',None),('stripe','fffae0',None),('glass','315468',None),('metal','36494c',None),('copper','508d82',None),('sand','d2b787',None),('bark','614839',None),('leaves','729746',None),('canopy','50763e',None),('wood','ab6944',None),('gold','ecb257',None)]:
    mat(key,col,tex)
for k in 'ivory apricot cream pink blue hall workshop white'.split():mat(k,'ffffff',k)
groups=defaultdict(list); collections={}
def elevation(x,z):
    u=max(0,min(419.999,x/20+210));v=max(0,min(419.999,z/20+210));i=int(u);j=int(v);a=u-i;b=v-j
    return (grid[j][i]*(1-a)+grid[j][i+1]*a)*(1-b)+(grid[j+1][i]*(1-a)+grid[j+1][i+1]*a)*b
def pos(p,h=0):return (p[0],-p[1],h)
def mid(a,b,t=.5):return tuple(x+(y-x)*t for x,y in zip(a,b))
def tile(x,z):return (int(x//700),int(z//700))
def face(key,ps,uv=None):
    if uv is None:uv=[(p[0]/4,p[1]/4) for p in ps]
    groups[(layer,chunk,key)].append((ps,uv))
def surface(k,pts,h,scale=4):
    face(k,[pos(p,elevation(*p)+h) for p in pts],[(p[0]/scale,-p[1]/scale) for p in pts])
def wall(k,a,b,lo,hi,u=1,v=1):
    face(k,[pos(b,lo),pos(a,lo),pos(a,hi),pos(b,hi)],[(u,0),(0,0),(0,v),(u,v)])
def lathe(k,x,z,profile,n=16):
    for j in range(n):
        u,v=j*2*pi/n,(j+1)*2*pi/n
        for (a,r),(b,s) in zip(profile,profile[1:]):
            f=[(x+r*cos(u),-z+r*sin(u),a),(x+r*cos(v),-z+r*sin(v),a),(x+s*cos(v),-z+s*sin(v),b),(x+s*cos(u),-z+s*sin(u),b)]
            if s==0:f=f[:3]
            face(k,f,[(0,0),(1,0),(1,(b-a)/3),(0,(b-a)/3)][:len(f)])
def cube(k,x,z,y,w,d,h,rot=0):
    q=[(x+i*w*cos(rot)/2-j*d*sin(rot)/2,z+i*w*sin(rot)/2+j*d*cos(rot)/2) for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]]
    for a,b in zip(q,q[1:]+q[:1]):wall(k,a,b,y,y+h)
    face(k,[pos(a,y+h) for a in reversed(q)])
    face(k,[pos(a,y) for a in q])
def flush():
    global groups
    batch=defaultdict(dict)
    for (label,t,key),entries in groups.items():batch[label,t][key]=entries
    for (label,t),materials in batch.items():
        if label not in collections:
            c=bpy.data.collections.new(label);sc.collection.children.link(c);collections[label]=c
        name=label+' '+str(t)
        mesh=bpy.data.meshes.new(name);obj=bpy.data.objects.new(name,mesh)
        collections[label].objects.link(obj)
        vertices=[];faces=[];uv=[];indices=[]
        for mi,(key,entries) in enumerate(materials.items()):
            mesh.materials.append(mats[key])
            for ps,tex in entries:
                i=len(vertices);vertices.extend(ps);uv.extend(tex);faces.append(tuple(range(i,i+len(ps))));indices.append(mi)
        mesh.from_pydata(vertices,[],faces)
        mesh.polygons.foreach_set('material_index',np.array(indices,dtype=np.int32))
        mesh.uv_layers.new().data.foreach_set('uv',np.array(uv,dtype=np.float32).ravel())
        mesh.update()
        obj['layer']=label
    groups.clear()
    print('Built',len(bpy.data.objects),'objects',time.ctime(),flush=True)
for k,c in dict(patina='80a398',seam='365453',trim='f5f2e8',civic='c78c77',peach='e2c1a9',tileRed='994d45',blueglass='446b87',skyglass='7695aa',stone='999a91',charcoal='30363d',shop='208066',silver='bbc4be',yellow='f6c63a',midnight='214e82',bus='bc3431',earth='7f7458',foliage='466c2b',sunlit='92a45d').items():mat(k,c)
mat('vitrine','ffffff','vitrine')
layer='Terrain'
for step,span,grid0 in [(20,4200,grid),(120,14400,D['hills'])]:
    for j,row in enumerate(grid0[:-1]):
        z=j*step-span
        if step==20 and abs(z+10)>3240:continue
        for i,h in enumerate(row[:-1]):
            x=i*step-span
            if step==120 and abs(z+60)<3240 and abs(x+60)<4200:continue
            chunk=tile(x,z)
            pp=[(x,-z,h),(x,-z-step,grid0[j+1][i]),(x+step,-z-step,grid0[j+1][i+1]),(x+step,-z,row[i+1])]
            face('grass' if step==20 else 'forest',pp,[(a/6,b/6) for a,b,c in pp])
flush()
layer='Public space'
def triangle(k,t,h,limit):
    a,b,c=t
    if max(math.dist(a,b),math.dist(b,c),math.dist(c,a))>limit:
        m,n,o=mid(a,b),mid(b,c),mid(c,a)
        for q in [(a,m,o),(m,b,n),(o,n,c),(m,n,o)]:triangle(k,q,h,limit)
    else:surface(k,list(reversed(t)),h,3.4 if k in ['plaza','square'] else 7)
for k,tris in D['zones']:
    if k in ('field','forest','yard'):continue
    for t in tris:
        chunk=tile(*t[0])
        triangle(k,t,dict(park=.045,plaza=.08,pitch=.075,square=.065,water=.09)[k],22)
flush()
layer='Transport and rivers'
for k,w,path,name,bridge in D['roads']:
    height={'river':.085,'path':.16,'road':.135,'rail':.145}[k]+(.16 if bridge else 0)
    dense=[path[0]]
    for a,b in zip(path,path[1:]):
        N=ceil(math.dist(a,b)/9)
        dense.extend(mid(a,b,j/N) for j in range(1,N+1))
    def direction(a,b):
        length=max(.001,math.dist(a,b));return (-(b[1]-a[1])/length,(b[0]-a[0])/length)
    dirs=[direction(a,b) for a,b in zip(dense,dense[1:])]
    def offset(j,r):
        p=dense[j];u=dirs[max(0,j-1)];v=dirs[min(len(dirs)-1,j)]
        m=mid(u,v);f=r/max(.47,m[0]**2+m[1]**2)
        return (p[0]+m[0]*f,p[1]+m[1]*f)
    for j,(a,b) in enumerate(zip(dense,dense[1:])):
        chunk=tile(*a)
        def strip(key,lo,hi,y):
            surface(key,[offset(j,lo),offset(j,hi),offset(j+1,hi),offset(j+1,lo)],y)
        half=w/2
        strip('water' if k=='river' else k,-half,half,height)
        if k=='rail':
            for l in (-.72,.72):strip('metal',l-.075,l+.075,height+.025)
        if k=='road' and w>=5 and abs(a[0])<1500 and abs(a[1])<1650:
            for l in (-1,1):
                strip('path',l*half-.72+l*.72,l*half+.72+l*.72,height-.008)
                strip('stripe',l*half-.067,l*half+.067,height+.012)
        if k=='road' and w>=6.5:
            aa,bb,cc,dd=offset(j,-.075),offset(j,.075),offset(j+1,.075),offset(j+1,-.075)
            surface('stripe',[mid(aa,dd,.22),mid(bb,cc,.22),mid(bb,cc,.7),mid(aa,dd,.7)],height+.015)
flush()
def mosque(x,z,base,r,central):
    lathe('limestone',x,z,[(base-.4,r),(base+2.3,r),(base+2.4,r*1.04)],32)
    lathe('copper',x,z,[(base+2.4+r*.83*sin(t*pi/20),r*1.05*cos(t*pi/20)) for t in range(11)],40)
    lathe('gold',x,z,[(base+2+r*.83,.26),(base+4.7+r*.83,0)])
    for j in range(20):
        a=j*pi/10
        cube('glass',x+r*cos(a),z+r*sin(a),base+.25,.17,.96,1.58,a)
    for dx,dz in ([(-12,-9),(4.8,14.6)] if central else [(7,-6)]):
        a,b=x+dx,z+dz; top=base+(31 if central else 18)
        lathe('limestone',a,b,[(base-10,2.1),(base-2,2.1),(base,1.42),(top,1.03)],16)
        for e in (top-12,top-5):
            lathe('limestone',a,b,[(e-1.3,1.26),(e,2.28),(e+.95,2.28),(e+.98,1.03)])
            lathe('sand',a,b,[(e-.2,2.31),(e+.15,2.31)])
        lathe('copper',a,b,[(top,1.32),(top+8.6,0)])
        lathe('gold',a,b,[(top+7.5,.16),(top+10,0)])
exec(compile((root/'Source'/'row.py').read_text(encoding='utf8'),'row.py','exec'))
for oid,p,h,levels,roof,kind,tris in D['buildings']:
    x,z=tuple(sum(v)/len(p) for v in zip(*p)); chunk=tile(x,z)
    layer='OSM buildings' if oid>0 else 'Detected buildings'
    if kind in ('mosque','hall'):layer='Landmarks';chunk=oid
    if oid in [944706704,944706705,944706706,944706707,944706708,944706712,944706714,944706717,944706719,944706720,944706721,-136348]:continue
    if oid in [198669873,198669886,198669875,238958083,198670558,238953628,238959778,835820898,198669879]:continue
    if oid in [238953781,238964237,835820095,944704832,238952407,238956302]:kind='block';levels=7 if oid in [238964237,835820095] else 5;h=levels*3.05;roof='flat'
    if oid==198669896:kind='block';levels=2;h=6.45;roof='tile'
    if oid==944704830:kind='block';levels=2;h=6.6;roof='flat'
    if oid==238953628:kind='shed';levels=3;h=10.4;roof='flat'
    if oid==944704831:kind='hall';levels=2;h=6.3
    if oid in (944706658,944706659,944706660,944706661,944706662,944706663,944706664):
        levels=3 if oid in (944706658,944706664) else 2 if oid in (944706659,944706662,944706663) else 1
        h=levels*2.9;roof='hip';kind='house'
    base=elevation(x,z);top=base+h
    style={'hall':'hall','shed':'workshop','mosque':'limestone','block':random.choice(['blue','pink','ivory','white']),'house':random.choice(['apricot','ivory','cream','white','ivory','white'])}[kind]
    roofmat='flat' if roof=='flat' else random.choice(['tile','tile','rust'])
    if oid in (238953781,238964237,835820095,238952407,238956302):style={238953781:'apricot',238964237:'cream',835820095:'white'}.get(oid,'ivory')
    if oid in range(944706658,944706665):
        style={944706658:'pink',944706659:'white',944706662:'apricot'}.get(oid,'cream');roofmat='tile'
    bottom=min(elevation(*pt) for pt in p)-.55
    edges=list(zip(p,p[1:]+p[:1]))
    for a,b in edges:
        width=math.dist(a,b)
        wall(style,a,b,base+.14,top,max(1,round(width/3.35)),levels)
        wall('flat',a,b,bottom,base+.14)
        if kind=='mosque' and width>5:
            nx,nz=(b[1]-a[1])/width,(a[0]-b[0])/width
            def uvpos(u,v,dep=.055):
                return (a[0]+(b[0]-a[0])*u/width+nx*dep,-(a[1]+(b[1]-a[1])*u/width+nz*dep),base+v)
            num=max(1,round(width/3.45))
            for j in range(num):
                u=(j+.5)*width/num
                for radius,dep,key in [(1.22,.05,'sand'),(1.05,.09,'metal'),(.89,.11,'glass')]:
                    points=[uvpos(u-radius,1.05,dep),uvpos(u+radius,1.05,dep)]+[uvpos(u+radius*cos(pi*l/10),5.6+radius*1.6*sin(pi*l/10),dep) for l in range(11)]
                    face(key,list(reversed(points)))
                for v in [2.8,4.8,5.57]:
                    face('sand',[uvpos(u+i,v+j,.14) for i,j in [(-.94,0),(-.94,.07),(.94,.07),(.94,0)]])
                face('sand',[uvpos(u+i,v,.14) for i,v in [(-.055,1),(-.055,7),(.055,7),(.055,1)]])
            for v,key in [(.68,'sand'),(7.91,'sand'),(8.38,'copper')]:
                face(key,[uvpos(i,v+j,.09) for i,j in [(0,0),(0,.2),(width,.2),(width,0)]])
        if abs(x)<420 and abs(z+220)<610 and width>6:
            wall('metal',a,b,top,top+.19)
            if kind!='mosque':
                norm=((b[1]-a[1])/width,(a[0]-b[0])/width)
                def edge(f,d):return (a[0]+(b[0]-a[0])*f+norm[0]*d,a[1]+(b[1]-a[1])*f+norm[1]*d)
                if oid in (238953781,238964237,835820095,238952407,238956302) and width>8:
                    rot=math.atan2(b[1]-a[1],b[0]-a[0])
                    for k in range(1,levels):
                        for j in range(max(1,round(width/11))):
                            U=(j+.5)/max(1,round(width/11))
                            Y=base+.15+k*3.05
                            cube('trim',*edge(U,.59),Y,3.83,1.18,.22,rot)
                            cube('silver',*edge(U,1.13),Y+.22,3.82,.13,.78,rot)
                            cube('charcoal',*edge(U,1.13),Y+.99,3.84,.14,.059,rot)
                            for V in [-1.84,1.84]:cube('trim',*edge(U+V/width,.59),Y,.12,1.16,1.03,rot)
                            if k%2:cube('flat',*edge(U+2.7/width,.24),Y+1.12,.82,.45,.58,rot)
                aw=kind in ('block','hall') and width>10
                if aw:
                    wall('vitrine',edge(.045,.04),edge(.955,.04),base+.32,base+2.63,max(2,round(width/3)))
                    for u in range(1,round(width/2)):
                        v=u/round(width/2);wall('metal',edge(v-.04/width,.07),edge(v+.04/width,.07),base+.26,base+2.72)
                    face('sand',[pos(edge(u,d),base+y) for u,d,y in [(0,0,3.09),(1,0,3.09),(1,1.3,2.75),(0,1.3,2.75)]])
                    wall('wood',edge(0,1.3),edge(1,1.3),base+2.5,base+2.75)
                else:
                    wall('wood',edge(.5-.69/width,.04),edge(.5+.69/width,.04),base+.1,base+2.38)
                    wall('glass',edge(.5-.45/width,.06),edge(.5+.45/width,.06),base+1.12,base+2.13)
    top+=.19 if abs(x)<420 and abs(z+220)<610 and any(math.dist(a,b)>6 for a,b in edges) else 0
    if oid in range(944706658,944706665):factory_row(oid,p,base,top)
    elif roof=='hip':
        a,b,c,d=p
        if math.dist(a,b)>math.dist(b,c):a,b,c,d=b,c,d,a
        m,n=mid(a,b),mid(c,d);hh=top+min(3.8,math.dist(a,b)*.275)
        r=pos(mid(m,n,.24),hh);s=pos(mid(m,n,.76),hh)
        a,b,c,d=[pos(mid((x,z),q,1.042),top) for q in [a,b,c,d]]
        for q in [[b,a,r],[c,b,r,s],[d,c,s],[a,d,s,r]]:face(roofmat,q,[(u/3,v/3) for u,v,_ in q])
    else:
        for t in tris:face(roofmat,[pos(v,top) for v in reversed(t)])
    if kind=='mosque':
        central=oid==198669875
        mosque(115 if central else x,-302 if central else z,top,11.7 if central else 6,central)
        if central:
            for j in range(6):
                X,Z=88+j*3.5,-281-j*1.305
                lathe('limestone',X,Z,[(base, .35),(base+5.5,.35)],10)
            cube('sand',97,-286,base+5.4,22,4,.45,-.35)
    if kind=='hall':cube('flat',x,z,top,7,6,1.8,-.32)
flush()
# Furniture for the central park and crossing approaches.
layer='Park furniture';chunk='Centre'
for x1,z1,x2,z2,w in [(36,-309,73,-295,1.25),(40,-282,67,-307,1.12),(72,-289,93,-297,3.3),(65,-272,84,-279,2.2)]:
    for j in range(8):
        a=mid((x1,z1),(x2,z2),j/8);b=mid((x1,z1),(x2,z2),(j+1)/8)
        u=(b[1]-a[1])/math.dist(a,b)*w;v=(a[0]-b[0])/math.dist(a,b)*w
        surface('path',[(a[0]-u,a[1]-v),(b[0]-u,b[1]-v),(b[0]+u,b[1]+v),(a[0]+u,a[1]+v)],.105,2)
for X,Z in [(54,-302),(51,-290)]:
    H=elevation(X,Z)
    lathe('sand',X,Z,[(H,1.6),(H+.55,1.65),(H+.55,1.42)],28)
    lathe('canopy',X,Z,[(H+.48,1.48),(H+.69,1.4),(H+.94,0)],24)
    for j in range(19):
        ang=j*2.4;r=.3+.96*j/19
        lathe('gold' if j%3 else 'stripe',X+r*cos(ang),Z+r*sin(ang),[(H+.9-.14*r,.145),(H+1.05-.14*r,0)],6)
for x,z in [(35,-292),(44,-295),(51,-286),(60,-290),(45,-281)]:
    y=elevation(x,z)
    for j in range(4):cube('wood',x,z+j*.14,y+.51,2.1,.12,.08,-.32)
    for j in range(3):cube('wood',x,z+.55,y+.65+j*.14,2.1,.09,.11,-.32)
    for i in [-.75,.75]:cube('metal',x+i,z+.27-i*.33,y,.09,.46,.51)
for x,z in [(45,-267),(50,-269),(55,-271),(60,-273),(65,-275),(70,-277)]:
    y=elevation(x,z)
    lathe('metal',x,z,[(y,.12),(y+.86,.12),(y+.9,0)],10)
for x,z,ang in [(35,-243.7,-.337),(90,-262.4,-.34),(11,-266,-1.896)]:
    for j in range(-4,5):
        a,b=x-.72*j*sin(ang),z+.72*j*cos(ang);y=elevation(a,b)
        cube('stripe',a,b,y+.14,3.3,.36,.018,ang)
flush()
mat('stationSign','ffffff','stanica')
exec(compile((root/'Source'/'landmarks.py').read_text(encoding='utf8'),'landmarks.py','exec'))
flush()
exec(compile((root/'Source'/'district.py').read_text(encoding='utf8'),'district.py','exec'))
flush()
for module in ['konjuh.py','kugla.py','neighborhood.py']:
    exec(compile((root/'Source'/module).read_text(encoding='utf8'),module,'exec'))
    flush()
D['places'][0][0]='Islamski centar'
# Clear procedural vegetation from the BKC entrance.
D['trees']=[(x,z,h) for x,z,h in D['trees'] if not (-682<z<-662 and abs(x+168+.72*(z+683))<9)]
D['places'][3][1:]=[59,-101,1.43]
D['places'][6][1:]=[-127.77,-707.86,-.20]
D['places'].extend([['TC Bingo',-580,-899,-.94],['Crkva sv. Ivana Krstitelja',-721,-1231,-.04],['BKC',-183,-663,.64]])
flush()
# Shared street props use linked meshes in Blender, drawn as instances in WebGL.
layer='Templates';chunk='Tree'
lathe('bark',0,0,[(0,.025),(.56,.014)],7)
for (x,z,y,r,k) in [(0,0,.69,.31,'canopy'),(.16,.04,.59,.21,'leaves'),(-.16,-.02,.63,.23,'canopy'),(-.02,.13,.74,.21,'leaves'),(0,-.09,.83,.19,'leaves')]:
    rings=[]
    for j in range(5):
        a=pi*(j/4-.5);ring=[]
        for i in range(7):
            t=(i+j*.44)*2*pi/7;rad=cos(a)*r*random.uniform(.83,1.18)
            ring.append((x+rad*cos(t),z+rad*sin(t),y+sin(a)*r))
        rings.append(ring)
    for bot,up in zip(rings,rings[1:]):
        for i in range(7):face(k,[bot[i-1],bot[i],up[i],up[i-1]])
chunk='Lamp'
lathe('metal',0,0,[(0,.115),(1,.105),(1.02,.069),(5.4,.055)],8)
cube('metal',.32,0,5.39,.84,.24,.1);cube('stripe',.53,0,5.34,.47,.21,.065)
flush()
for name,pts in [('Tree',D['trees']),('Lamp',D['props'])]:
    obj=bpy.data.objects['Templates '+name]
    obj.hide_render=True;obj.hide_set(True)
    col=bpy.data.collections.new(name+' instances');sc.collection.children.link(col)
    # Points with geometry nodes for compact editable instancing
    me=bpy.data.meshes.new(name+' points')
    me.from_pydata([(p[0],-p[1],elevation(*p[:2])) for p in pts],[],[])
    node=bpy.data.objects.new(name+' sites',me);col.objects.link(node)
    att=me.attributes.new('size','FLOAT','POINT');att.data.foreach_set('value',np.array([p[2] if len(p)>2 else 1 for p in pts],dtype=np.float32))
    mod=node.modifiers.new('Scatter','NODES');nt=bpy.data.node_groups.new(name+' scatter','GeometryNodeTree');mod.node_group=nt
    for io in ['INPUT','OUTPUT']:nt.interface.new_socket(name='Geometry',in_out=io,socket_type='NodeSocketGeometry')
    inp=nt.nodes.new('NodeGroupInput');op=nt.nodes.new('NodeGroupOutput'); inst=nt.nodes.new('GeometryNodeInstanceOnPoints')
    attr=nt.nodes.new('GeometryNodeInputNamedAttribute');attr.data_type='FLOAT';attr.inputs['Name'].default_value='size'
    ob=nt.nodes.new('GeometryNodeObjectInfo');ob.inputs['Object'].default_value=obj
    inp.location=(-400,200);attr.location=(-400,-230);ob.location=(-400,0);op.location=(270,20)
    for a,b in [(inp.outputs[0],inst.inputs['Points']),(ob.outputs['Geometry'],inst.inputs['Instance']),(attr.outputs[0],inst.inputs['Scale']),(inst.outputs[0],op.inputs[0])]:nt.links.new(a,b)
bpy.ops.object.light_add(type='SUN',rotation=(.55,-.52,-.42));bpy.context.object.data.energy=2.45;bpy.context.object.data.angle=.07
from mathutils import Vector
bpy.ops.object.camera_add(location=(152,285,elevation(152,-285)+1.78))
cam=bpy.context.object;sc.camera=cam
cam.rotation_euler=(Vector((114,304,28))-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.lens=20;cam.data.clip_end=20000
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            area.spaces.active.clip_end=50000
            area.spaces.active.region_3d.view_perspective='CAMERA'
            area.spaces.active.overlay.show_overlays=False
sc['origin']='44.448 N, 18.650 E, approximate local metres, 210 m vertical offset'
sc['sources']='OSM contributors ODbL, Microsoft ML footprints CDLA Permissive 2, Poly Haven CC0. Illustrative heights and details.'
sc['terrain']='produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.'
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=str(A/'Zivinice.blend'),compress=True)
exec(compile((root/'Source'/'export.py').read_text(encoding='utf8'),'export.py','exec'))
