# Texture layers for the surface lab, made from the scans that are already in
# ../Assets. The real library comes from the materials cook; this only gives the
# lab the same formats (see engine/cook/texpack.rs) without waiting for it.
#   .venv/Scripts/python.exe engine/surface-lab/cook.py [name ...]
# Writes .venv/surface/lab/<name>.bin and layers.json.
import numpy as np,json,subprocess,sys,os
from PIL import Image
A='../Assets/';OUT='.venv/surface/lab/';os.makedirs(OUT,exist_ok=True);N=1024
P=lambda n:(A+'PBR/'+n+'_col.jpg',A+'PBR/'+n+'_nor.jpg',A+'PBR/'+n+'_arm.jpg')
S=lambda n:(A+'Street/'+n+'.jpg',A+'Street/'+n+'_nor.jpg',A+'Street/'+n+'_rough.jpg')
# name: files, tile size in metres, units per tile (columns, rows, shift of odd rows)
L={
 'plaster':(P('plaster_white'),2.),'stucco':((A+'white_plaster_02.jpg',A+'white_plaster_02_nor.jpg',A+'Street/white_plaster_02_rough.jpg'),2.4),
 'render':(S('zvRender'),2.),'asphalt':(P('asphalt_worn'),4.04),'tar':(P('asphalt_fresh'),2.1),
 'slab':(P('paver_grey'),1.8,(6,6,0.)),'paver':((A+'concrete_pavers_02.jpg',A+'concrete_pavers_02_nor.jpg',A+'Street/concrete_pavers_02_rough.jpg'),2.),
 'cobble':(S('cobblestone_pavement'),2.),'kerb':(P('curb_concrete'),1.23),'brick':(P('brick_red'),1.),'roof_red':(P('roof_tile_red'),2.5),'roof_aged':(P('roof_tile_aged'),1.5),
 'corrugated':(P('metal_corrugated'),1.12),'planks':(P('wood_planks'),2.),'wood':(P('wood_natural'),1.5),'seam':(P('roof_metal_seam'),2.),
 'gravel':(P('gravel'),2.),'grass':(P('grass_lawn'),2.),'rust':(P('metal_rusty'),1.),'boards':(P('wood_painted'),1.8)}
STRUCTURED={'slab','paver','cobble','brick','roof_red','roof_aged','corrugated','planks','seam','boards'}
def load(f):
 return np.asarray(Image.open(f).convert('RGB').resize((N,N),Image.LANCZOS),dtype=np.float32)/255
def height(nor):
 # Integrates the normal map (Frankot and Chellappa) and flattens slow waves,
 # because a scan bends over metres and only the relief is wanted.
 x,y=nor[...,0]*2-1,nor[...,1]*2-1;z=np.sqrt(np.clip(1-x*x-y*y,.05,1));p,q=-x/z,y/z
 u=np.fft.fftfreq(N)*2*np.pi;U,V=np.meshgrid(u,u);d=U*U+V*V;d[0,0]=1
 F=(-1j*U*np.fft.fft2(p)-1j*V*np.fft.fft2(q))/d;F*=1-np.exp(-d*(N/18)**2);F[0,0]=0
 h=np.real(np.fft.ifft2(F));lo,hi=np.percentile(h,[1,99]);return np.clip((h-lo)/(hi-lo+1e-6),0,1)
want=sys.argv[1:] or list(L);info={}
old=json.load(open(OUT+"layers.json"))["layers"] if os.path.exists(OUT+"layers.json") else {}
for k,(name,v) in enumerate(L.items()):
 files,size=v[0],v[1]
 if name in want:
  c,n,r=load(files[0]),load(files[1]),load(files[2]);arm='_arm' in files[2]
  h=height(n);rough=r[...,1] if arm else r[...,0];ao=r[...,0] if arm else np.clip(.55+.45*np.clip(h*2.2,0,1),0,1)
  raw=np.zeros((N,N,8),np.uint8)
  for i,x in enumerate((c[...,0],c[...,1],c[...,2],h,n[...,0],n[...,1],rough,ao)):raw[...,i]=np.clip(x*255+.5,0,255)
  # The first row of a layer is the bottom of the picture, as in materials.mjs.
  raw[::-1].tofile(OUT+'t.raw');subprocess.check_call([os.path.abspath('.venv/cook/texpack.exe'),'material',str(N),OUT+'t.raw',OUT+name+'.bin'])
  g=np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4).reshape(-1,3).mean(0);print(name,'mean',g.round(3),'rough',rough.mean().round(2),flush=True)
 info[name]=dict(layer=k,size=size,unit=v[2] if len(v)>2 else None,structured=name in STRUCTURED,rough=float(rough.mean()) if name in want else old.get(name,{}).get("rough",.8))
json.dump(dict(size=N,layers=info),open(OUT+'layers.json','w'),indent=1)
