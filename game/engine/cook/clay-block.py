# Hollow clay block wall ("giter blok" 25 x 19 cm), the bare wall of unfinished
# houses all over the town. No free scan shows it, so this one is drawn: 8 blocks by
# 10 courses in half bond on 2.03 m, combed faces, squeezed mortar, chipped corners.
#   .venv/Scripts/python.exe -I engine/cook/clay-block.py ../Assets/PBR/scans/block_clay
import sys,os
import numpy as np
from PIL import Image
out=sys.argv[1];os.makedirs(out,exist_ok=True)
N=2048;SIZE=2.03;COLS,ROWS=8,10
rng=np.random.default_rng(19)
def noise(fx,fy):
 # Periodic value noise with quintic weights.
 g=rng.random((fy,fx));y=np.arange(N)*fy/N;x=np.arange(N)*fx/N
 i,j=y.astype(int),x.astype(int);v,u=(y-i)[:,None],(x-j)[None];v=v*v*v*(v*(v*6-15)+10);u=u*u*u*(u*(u*6-15)+10)
 a,b=g[i][:,j],g[i][:,(j+1)%fx];c,d=g[(i+1)%fy][:,j],g[(i+1)%fy][:,(j+1)%fx]
 return (a+(b-a)*u)*(1-v)+(c+(d-c)*u)*v
def fbm(f,o,ax=1,ay=1):
 s=np.zeros((N,N));w=0
 for k in range(o):s+=noise(min(N,int(f*ax*2**k)),min(N,int(f*ay*2**k)))*.5**k;w+=.5**k
 return s/w
step=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
Y,X=np.mgrid[0:N,0:N]/N;m=SIZE
wob=(fbm(6,4)-.5)*.010
v=Y*ROWS;row=np.floor(v).astype(int);u=X*COLS+.5*(row%2);col=np.floor(u).astype(int)%COLS
pw,ph=m/COLS,m/ROWS
jit=rng.normal(0,.0018,(ROWS,COLS,4))[row,col]
fx=(u-np.floor(u))*pw+wob+jit[...,0];fy=(v-row)*ph+(fbm(7,4)-.5)*.009+jit[...,1]
# Distance in metres from the block edge; joints are 10 to 12 mm wide.
edge=np.minimum(np.minimum(fx-.0052,pw-.0052-fx),np.minimum(fy-.0062,ph-.0062-fy))
edge=edge-np.clip(fbm(40,3)-.62,0,1)*.022
face=step(0,.0035,edge)
# Extrusion combing: shallow vertical ribs, 14 to a face.
rib=.5+.5*np.cos(fx/pw*2*np.pi*14);rib=step(.25,.8,rib)
comb=rib*(.55+.45*fbm(5,3,4,.6))
tone=rng.random((ROWS,COLS,3))[row,col];depth=rng.normal(0,.0016,(ROWS,COLS))[row,col]
grain=fbm(180,3);pit=step(.70,.80,fbm(90,2));blot=fbm(5,5)
chips=step(.0,.012,edge)
mortar=fbm(30,4);squeeze=step(.52,.75,fbm(14,3))
h=face*(.0085+depth+comb*.0022-(1-chips)*.0018-pit*.0012)+(1-face)*(.0018+mortar*.0036+squeeze*.0045)+grain*.0006
smear=(1-face)+face*step(.60,.80,fbm(9,5))*step(.028,.004,edge)*.75
lin=lambda c:np.where(np.array(c)/255<=.04045,np.array(c)/255/12.92,((np.array(c)/255+.055)/1.055)**2.4)
A,B,C=lin([186,98,62]),lin([158,76,49]),lin([203,128,88]);G=lin([171,165,153])
t=tone[...,0][...,None];s=tone[...,1][...,None]
clay=(A*(1-t)+B*t)*(1-.38*s)+C*.38*s
clay=clay*(.80+.30*blot[...,None])*(.90+.20*grain[...,None])*(1-.20*(1-comb)[...,None])*(1-.25*pit[...,None])
grey=G*(.62+.5*mortar[...,None])*(.9+.2*grain[...,None])
a=clay*(1-smear[...,None])+grey*smear[...,None]
a*=1-.28*step(.55,.85,fbm(4,5,2,.7))[...,None]*.6
gy,gx=(np.roll(h,1,0)-np.roll(h,-1,0)),(np.roll(h,1,1)-np.roll(h,-1,1));d=2*SIZE/N
nx,ny=gx/d,-gy/d;l=np.sqrt(nx*nx+ny*ny+1);nor=np.stack([nx/l,ny/l,1/l],-1)*.5+.5
rough=np.clip(.86+.07*(grain-.5)+.05*smear-.05*comb,0,1)
def blur(z,r):
 # Box blur on the torus, twice.
 for _ in range(2):
  for ax in (0,1):
   c=np.cumsum(np.concatenate([z.take(range(N-r,N),ax),z,z.take(range(0,r),ax)],ax),ax)
   z=(c.take(range(2*r,2*r+N),ax)-c.take(range(0,N),ax))/(2*r)
 return z
ao=np.clip(1-np.clip(blur(h,14)-h,0,1)*95,.35,1)
srgb=np.where(a<=.0031308,a*12.92,1.055*np.clip(a,0,1)**(1/2.4)-.055)
save=lambda z,k:Image.fromarray((np.clip(z,0,1)*255+.5).astype('uint8')).resize((1024,1024),Image.LANCZOS).save(f'{out}/{k}.jpg',quality=95,subsampling=0)
save(srgb,'col');save(nor,'nor');save(rough,'rough');save(ao,'ao');save((h-h.min())/(h.max()-h.min()),'hgt')
print('clay blocks',a.reshape(-1,3).mean(0))
