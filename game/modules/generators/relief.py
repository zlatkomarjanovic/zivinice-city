"""True shape of the land around the centre, as a change of the 20 m height field.

world.json has the Copernicus surface model, smoothed over 60 m: roofs and tree tops are in
it as hills, small valleys are filled. GEDTM30 (OpenLandMap, CC BY 4.0) is the bare ground.
  python relief.py --fetch    cuts the tiles around the town out of the global file
  python relief.py            writes Assets/Street/relief.json (read by relief.js)
Zero in the centre and along the M-18, where levels were set by hand from films and pictures.
Roads and rails get a calmer change than the slopes beside them, mapped water falls downstream.
"""
import io,json,sys
from pathlib import Path
import numpy as np
from scipy.ndimage import gaussian_filter,median_filter,map_coordinates
A=Path('../Assets/Street');R=Path('../Reference')
URL='https://s3.opengeohub.org/global/edtm/gedtm_rf_m_30m_s_20060101_20151231_go_epsg.4326.3855_v20250611.tif'
CENTRE=(-850,-1350,650,500)

def fetch():
    import requests,tifffile
    class Web(io.RawIOBase):
        B=1<<18
        def __init__(s):s.p=0;s.c={};s.S=requests.Session();s.n=int(s.S.head(URL,timeout=60).headers['Content-Length'])
        def seekable(s):return True
        def readable(s):return True
        def tell(s):return s.p
        def seek(s,o,w=0):s.p=o+(0,s.p,s.n)[w];return s.p
        def read(s,n=-1):
            out=b'';e=s.n if n<0 else min(s.n,s.p+n)
            while s.p<e:
                k=s.p//s.B
                if k not in s.c:s.c[k]=s.S.get(URL,headers={'Range':f'bytes={k*s.B}-{min(s.n,(k+1)*s.B)-1}'},timeout=60).content
                b=s.c[k][s.p-k*s.B:][:e-s.p];out+=b;s.p+=len(b)
            return out
    f=Web();p=tifffile.TiffFile(f).pages[0]
    sx,sy,_=p.tags[33550].value;_,_,_,X,Y,_=p.tags[33922].value;W,H=p.tilewidth,p.tilelength;across=-(-p.shape[1]//W)
    c0,c1,r0,r1=int((18.57-X)/sx),int((18.73-X)/sx),int((Y-44.51)/sy),int((Y-44.39)/sy);out=np.full((r1-r0,c1-c0),np.nan)
    for j in range(r0//H,(r1-1)//H+1):
        for i in range(c0//W,(c1-1)//W+1):
            k=j*across+i;f.seek(p.dataoffsets[k]);d=np.asarray(p.decode(f.read(p.databytecounts[k]),k)[0]).reshape(H,W)
            y,x=j*H,i*W;a,b,q,w=max(r0,y),min(r1,y+H),max(c0,x),min(c1,x+W);out[a-r0:b-r0,q-c0:w-c0]=d[a-y:b-y,q-x:w-x]
    np.savez(R/'gedtm30.npz',h=out,lon=X+(c0+.5)*sx,lat=Y-(r0+.5)*sy,sx=sx,sy=sy,source=URL)

def ease(a,b,v):t=np.clip((v-a)/(b-a),0,1);return t*t*(3-2*t)
z,x=np.mgrid[-4200:4201:20,-4200:4201:20].astype(float)
def distance(lines,most):
    """Metres from every grid point to the lines, with the place along them, up to most."""
    best=np.full(x.shape,1e9);where=np.full(x.shape,-1);n=0;pts=[]
    for line in lines:
        for (a,b),(c,d) in zip(line,line[1:]):
            L=np.hypot(c-a,d-b)
            if L<.01:continue
            i0,i1=[int(np.clip((v+4200)//20,0,420)) for v in (min(a,c)-most,max(a,c)+most+20)]
            j0,j1=[int(np.clip((v+4200)//20,0,420)) for v in (min(b,d)-most,max(b,d)+most+20)]
            s=np.s_[j0:j1+1,i0:i1+1];t=np.clip(((x[s]-a)*(c-a)+(z[s]-b)*(d-b))/L**2,0,1)
            q=np.hypot(x[s]-a-t*(c-a),z[s]-b-t*(d-b));m=q<best[s];best[s][m]=q[m]
    return best
def at(g,X,Z):return map_coordinates(g,[(np.asarray(Z)+4200)/20,(np.asarray(X)+4200)/20],order=1,mode='nearest')

def ditches(D,g):
    """Open drains of the map, which prepare.py left out. They end before every road and house."""
    from shapely.geometry import LineString,Polygon,box
    from shapely.ops import unary_union
    ways=[LineString(r[2]).buffer(r[1]/2+7) for r in D['roads'] if len(r[2])>1]
    houses=[Polygon(b[0]).buffer(3) for b in D['blocks'] if len(b[0])>3]
    out=[]
    for i,t,lines in json.loads((R/'city.json').read_text('utf8')):
        if t.get('waterway')!='drain' or t.get('tunnel'):continue
        for p in (lines if isinstance(lines[0][0],list) else [lines]):
            l=LineString(p).intersection(box(-3700,-3700,3700,3700))
            if l.is_empty:continue
            l=l.difference(unary_union([a for a in ways+houses if a.intersects(l)]))
            for s in getattr(l,'geoms',[l]):
                if s.length<20:continue
                c=[[round(a,2),round(b,2)] for a,b in s.coords];h=at(g,[c[0][0],c[-1][0]],[c[0][1],c[-1][1]])
                out.append(['river',1.8,c if h[0]>=h[1] else c[::-1],'',False])
    print('ditches',len(out),'metres',round(sum(LineString(o[2]).length for o in out)))
    return out
def main():
    D=json.loads((A/'world.json').read_text('utf8'));G=np.array(D['grid'])
    q=np.load(R/'gedtm30.npz');bare=map_coordinates(q['h']/10,[(q['lat']-44.448+z/111121)/q['sy'],(18.65+x/79598-q['lon'])/q['sx']],order=1,mode='nearest')-210
    raw=gaussian_filter(median_filter(bare,3),.7)-G
    flat=(abs(x)<800)&(abs(z)<800);raw-=np.median(raw[flat])
    calm=gaussian_filter(raw,4)
    ways=[r for r in D['roads']];net=json.loads((A/'network.json').read_text('utf8'))['rules'];main_way=set(json.loads((A/'corridor-graded.json').read_text('utf8'))['routeWays'])
    m18=[r[2] for i,r in enumerate(ways) if r[0]=='road' and net.get(str(i),{}).get('way') in main_way]
    big=[r[2] for r in ways if r[0]=='rail' or r[0]=='road' and r[1]>=5.5];small=[r[2] for r in ways if r[0]=='road' and r[1]<5.5]
    print('M-18 pieces',len(m18),'roads and rails',len(big),len(small))
    soft=np.maximum(1-ease(14,70,distance(big,90)),.6*(1-ease(8,45,distance(small,60))))
    d=raw*(1-soft)+calm*soft
    out=np.hypot(np.maximum(np.maximum(CENTRE[0]-x,x-CENTRE[2]),0),np.maximum(np.maximum(CENTRE[1]-z,z-CENTRE[3]),0))
    keep=ease(0,300,out)*ease(110,340,distance(m18,360))*(1-ease(3700,4120,np.maximum(abs(x),abs(z))))
    d*=keep
    # Water: along every mapped stream the ground may only fall.
    rivers=[r[2] for r in ways if r[0]=='river']
    def up(g):
        total=0;worst=0
        for line in rivers:
            P=np.array([[a+(c-a)*t,b+(e-b)*t] for (a,b),(c,e) in zip(line,line[1:]) for t in np.arange(0,1,10/max(10,np.hypot(c-a,e-b)))]);h=at(g,P[:,0],P[:,1]);over=h-np.minimum.accumulate(h);total+=over.sum()*10;worst=max(worst,over.max())
        return round(total),round(float(worst),2)
    print('ground above the falling water line, before',up(G),'with the bare ground',up(G+d))
    # One falling line per stream, midway between the lowest so far and the highest still to
    # come. The banks beside it come down to the line, at most three metres.
    near=np.full(x.shape,1e9);line_at=np.zeros(x.shape);g=G+d
    for line in rivers:
        P=np.array([[a+(c-a)*t,b+(e-b)*t] for (a,b),(c,e) in zip(line,line[1:]) for t in np.arange(0,1,5/max(5,np.hypot(c-a,e-b)))])
        h=at(g,P[:,0],P[:,1]);fall=(np.minimum.accumulate(h)+np.maximum.accumulate(h[::-1])[::-1])/2
        for (X,Z),y in zip(P,fall):
            i,j=int((X+4200)//20),int((Z+4200)//20)
            for a in range(max(0,i-1),min(421,i+3)):
                for b in range(max(0,j-1),min(421,j+3)):
                    q=np.hypot(x[b,a]-X,z[b,a]-Z)
                    if q<near[b,a]:near[b,a]=q;line_at[b,a]=y
    lower=np.clip(g-line_at-.1,0,3)*(1-ease(16,34,near))*keep
    d-=np.where(near<34,lower,0)
    print('after carving',up(G+d))
    cm=np.round(d*100).astype(int);cm[abs(cm)<3]=0
    print('changed',round((cm!=0).mean()*100),'% of the field, metres',np.percentile(cm[cm!=0]/100,[1,5,50,95,99]).round(1))
    (A/'relief.json').write_text(json.dumps({'source':'GEDTM30 v1.1, OpenLandMap, CC BY 4.0','ditches':ditches(D,G+cm/100),'cm':cm.ravel().tolist()},separators=(',',':')),'utf8')
    from PIL import Image
    def shade(a):gy,gx=np.gradient(a,20);return np.clip(150-(gx+gy)*420,0,255).astype('uint8')
    Image.fromarray(np.hstack([shade(G),shade(G+cm/100),np.clip(cm/100*12+128,0,255).astype('uint8')])).save('.venv/shots/relief.png')
if '--fetch' in sys.argv:fetch()
main()
