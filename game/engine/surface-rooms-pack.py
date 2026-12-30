# Packs the pictures of surface-rooms.py into one file for surface.js.
#   .venv/Scripts/python.exe engine/surface-rooms-pack.py <pictures> <out folder>
# Writes rooms.bin (BC7 with all mips, one room after the other, colour in rgb,
# distance from the window in alpha) and rooms.json. Every picture is brought to
# the same mean brightness, because the shader decides how much light a room gets.
import numpy as np,json,subprocess,sys,os,glob
from PIL import Image
src,out=sys.argv[1],sys.argv[2];os.makedirs(out,exist_ok=True);N=512
rooms=json.load(open(src+'/rooms.json'));tool=os.path.abspath('.venv/cook/texpack.exe');tmp='.venv/surface/room.raw';packed='.venv/surface/room.bin'
lin=lambda v:np.where(v<=.04045,v/12.92,((v+.055)/1.055)**2.4)
srgb=lambda v:np.where(v<=.0031308,v*12.92,1.055*np.maximum(v,1e-9)**(1/2.4)-.055)
data=b''
for n,r in enumerate(rooms):
 f=f"{src}/{n:02d}-{r['id']}"
 c=lin(np.asarray(Image.open(f+'.png').convert('RGB').resize((N,N),Image.LANCZOS),np.float32)/255)
 z=np.asarray(Image.open(f+'-z.png'),np.float32);z=z[...,0] if z.ndim>2 else z
 z=z/(65535. if z.max()>255.5 else 255.);z=np.asarray(Image.fromarray(z).resize((N,N),Image.NEAREST))
 # Middle grey for the median, highlights roll off below white.
 k=.24/max(np.median(c.mean(-1)),1e-3);c=c*k;top=c.max(-1,keepdims=True);c=c*np.where(top>.6,(.6+.4*(1-np.exp(-(top-.6)/.4)))/np.maximum(top,1e-6),1)
 a=np.concatenate([srgb(np.clip(c,0,1)),np.clip(z,0,1)[...,None]],-1)
 (a[::-1]*255+.5).astype(np.uint8).tofile(tmp);subprocess.check_call([tool,'image',str(N),str(N),tmp,packed]);data+=open(packed,'rb').read()
 print(f"{n:2d} {r['id']:16s} gain {k:.2f} depth {z.min():.2f} {z.max():.2f}",flush=True)
open(out+'/rooms.bin','wb').write(data);json.dump(dict(version=1,size=N,rooms=rooms),open(out+'/rooms.json','w'),indent=1)
print(len(data)/1e6,'MB')
