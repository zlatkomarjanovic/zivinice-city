import torch as t,numpy as np,json,math
from PIL import Image
t.manual_seed(42)
from gsplat import rasterization
D=json.load(open('transforms.json'))
X=lambda a:t.as_tensor(a,dtype=t.float32,device='cuda')
imgs=X(np.stack([np.array(Image.open(f['file_path']).convert('RGBA')) for f in D['frames']]))/255
V=t.linalg.inv(X([f['transform_matrix'] for f in D['frames']])*X([1,-1,-1,1]))
f=320/math.tan(D['camera_angle_x']/2)
K=X([[[f,0,320],[0,f,320],[0,0,1]]])
data=np.load('seed.npz')
p=X(data['p']);n=len(p)
q=X([[1,0,0,0]]).repeat(n,1)
s=t.full_like(p,-4.51);a=t.full_like(p[:,0],1.)
c=t.logit(X(data['c']).clamp(.01,.99)**.45)
opt=t.optim.Adam([dict(params=[x.requires_grad_()],lr=r) for x,r in zip([p,q,s,a,c],[.00025,.01,.012,.025,.035])])
def render(i):
 y,m,_=rasterization(p,q,s.exp(),a.sigmoid(),c.sigmoid(),V[i:i+1],K,640,640)
 return y[0],m[0]
def save():
 with t.no_grad():
  y,m=render(0)
  Image.fromarray(((y+.7*(1-m)).clip(0,1)*255).byte().cpu().numpy()).save('check.png')
  z=t.cat([p,t.zeros_like(p),(c.sigmoid()-.5)/.28209479,a[:,None],s,t.nn.functional.normalize(q)],1).cpu().numpy()
  np.savez('fit.npz',p=p.cpu().numpy(),c=c.sigmoid().cpu().numpy(),a=a.sigmoid().cpu().numpy())
  keys='x y z nx ny nz f_dc_0 f_dc_1 f_dc_2 opacity scale_0 scale_1 scale_2 rot_0 rot_1 rot_2 rot_3'.split()
  with open('Duhan.ply','wb') as h:
   h.write(('ply\nformat binary_little_endian 1.0\nelement vertex %d\n'%n+''.join('property float '+k+'\n' for k in keys)+'end_header\n').encode());z.astype('<f4').tofile(h)
for j in range(1601):
 i=(j*17)%48
 if i==0:continue
 y,m=render(i);im=imgs[i];al=im[:,:,3:]
 loss=(y-im[:,:,:3]*al).abs().mean()+.2*(m-al).abs().mean()
 opt.zero_grad();loss.backward();opt.step()
 if j%100==0:print(j,loss.item(),flush=True)
 if j in [100,500,1500,1600]:save()
