"""Deterministic metric surface atlases for the municipal building."""
from pathlib import Path
import numpy as np
from PIL import Image
import sys
root=Path(sys.argv[1]);root.mkdir(exist_ok=True,parents=True)
tiles=root/'tiles';tiles.mkdir(exist_ok=True)
N=192
W,H=5*N,4*N
y,x=np.mgrid[:H,:W].astype('f')
rng=np.random.default_rng(198669886)
def noise(w,h=None):
 a=rng.standard_normal((max(2,round(H/(h or w))),max(2,round(W/w))),dtype='f')
 return np.array(Image.fromarray(np.pad(a,2,mode='wrap')).resize((W,H),Image.Resampling.BICUBIC,box=(2,2,2+a.shape[1],2+a.shape[0])))
def clip(a):return np.clip(a,0,1)
def line(t,width):
 return clip(1-abs((t+N/2)%N-N/2)/width)
for name,rough,metal in [('plaster',.84,0),('panel',.42,.28),('alloy',.37,.58),('glass',.093,.25),('granite',.69,.03)]:
 grain=noise(1);sand=noise(2.2);patch=noise(21);broad=noise(56)
 run=clip(.52*noise(6,80)+.26*noise(2,39)+.23)
 dirt=clip(.28*patch+.23*broad+.24)*run
 if name in ("plaster","panel"): dirt*=.29
 pits=clip((sand+grain*.37-1.33)*1.7)
 seam=line(x,1.75)+line(y,1.5)
 if name=='plaster':
  crack=clip(1-abs(noise(37)+.02*sand)*47)*clip(broad-.35)
  light=.93+.038*grain+.041*sand+.025*patch-.31*dirt-.094*pits-.09*crack
  z=.12*grain+.08*sand-.29*pits-.31*crack
 elif name=='panel':
  leak=run*np.exp(-(y%N)/34)
  light=.96+.012*grain-.074*dirt-.05*leak-.008*run-.21*seam
  z=.019*grain-.22*seam+.024*patch
 elif name=='alloy':
  scratch=clip(noise(18,1)-1.2)
  light=.935+.025*grain+.025*noise(2,34)-.1*dirt-.14*scratch
  z=.025*grain-.08*scratch
 elif name=='glass':
  light=.98-.022*run-.03*dirt-.02*pits
  z=.01*noise(75)+.003*noise(6,48)
 else:
  fleck=clip(noise(1.6)-.92)
  light=.84+.079*grain+.066*sand-.29*fleck-.25*seam-.18*dirt
  z=.071*grain-.13*fleck-.23*seam
 dx=np.roll(z,1,1)-np.roll(z,-1,1);dy=np.roll(z,-1,0)-np.roll(z,1,0)
 n=np.stack((dx,dy,np.ones_like(z)),2)
 n=.5+.5*n/np.linalg.norm(n,axis=2,keepdims=True)
 rgb=np.stack((light+.025*dirt,light,light-.05*dirt),2)
 arm=np.stack((1-.29*dirt,rough+.14*dirt+.019*grain,metal*(1-.3*dirt)),2)
 for key,v in [('col',rgb),('nor',n),('arm',arm)]:
  im=Image.fromarray((clip(v)*255).astype('uint8'))
  im.save(root/f'council_{name}_{key}.jpg',quality=92,subsampling=0,optimize=True)
  if key=='col':
   for i in range(20):
    a=i%5*N;b=i//5*N
    im.crop((a,b,a+N,b+N)).save(tiles/f'{name}-{i:02}.png')
