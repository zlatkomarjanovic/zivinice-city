"""Train each camera pass independently in its native COLMAP frame."""
from pathlib import Path
import json,sys,math,random
import cv2,numpy as np,torch,pycolmap as pc,gsplat
from scipy.spatial import cKDTree
from scipy.spatial.transform import Rotation,Slerp
from torch.nn import Parameter,ParameterDict
from torch.nn.functional import avg_pool2d
key=sys.argv[1]
N=int(sys.argv[2]) if len(sys.argv)>2 else 6500
root=Path('result')/key
root.mkdir(parents=True,exist_ok=True)
random.seed(13)
torch.manual_seed(13)
def gpu(a):
    return torch.as_tensor(np.array(a),device='cuda',dtype=torch.float32)
synthetic=key=='synthetic'
if synthetic:
    views=json.loads(Path('synthetic/cameras.json').read_text())
    w,h=960,540
    K=np.array([[960*32/36,0,480],[0,960*32/36,270],[0,0,1.]])
    frames=[];poses=[]
    for view in views:
        frames.append(torch.tensor(cv2.imread(view['file'])[:,:,::-1].copy(),device='cuda'))
        poses.append(np.diag([1,-1,-1,1])@np.linalg.inv(view['camera_to_blender']))
    poses=np.stack(poses)
    imgs=views
    ids=list(range(len(views)))
    cameras=np.linalg.inv(poses)
    centres=cameras[:,:3,3]
    extent=56.
    s=np.load('synthetic/seeds.npz')
    xyz=s['xyz'];rgb=s['rgb']
    rng=np.random.default_rng(12)
    floor=rng.uniform([-160,-140,-1.37],[160,200,-1.37],(32000,3))
    xyz=np.vstack([xyz,floor])
    rgb=np.vstack([rgb,np.full_like(floor,.55)])
else:
    m=pc.Reconstruction(Path(key)/'0')
    print(m.summary(),flush=True)
    imgs=sorted(m.images.values(),key=lambda i:i.name)
    cam=imgs[0].camera
    K=cam.calibration_matrix()
    print(cam,flush=True)
    w,h=1280,720
    d=np.array([cam.params[3],0.,0.,0.])
    mapx,mapy=cv2.initUndistortRectifyMap(K,d,None,K,(cam.width,cam.height),cv2.CV_32FC1)
    poses=[];frames=[];ids=[]
    for im in imgs:
        a=cv2.imread(str(Path("frames")/key/im.name))
        a=cv2.remap(a,mapx,mapy,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
        frames.append(torch.tensor(cv2.resize(a,(w,h),interpolation=cv2.INTER_AREA)[:,:,::-1].copy(),device='cuda'))
        poses.append(np.vstack([im.cam_from_world().matrix(),[0,0,0,1]]))
        ids.append(int(Path(im.name).stem))
    poses=np.stack(poses)
    cameras=np.linalg.inv(poses)
    centres=cameras[:,:3,3]
    extent=np.linalg.norm(centres-centres.mean(0),axis=1).max()
    (root/'cams.json').write_text(json.dumps(dict(ids=ids,world_to_camera=poses.tolist(),K=K.tolist(),k1=float(d[0]),width=cam.width,height=cam.height)))
    pts=[p for p in m.points3D.values() if p.error<2 and p.track.length()>=2]
    xyz=np.stack([p.xyz for p in pts])
    rgb=np.stack([p.color for p in pts])/255.
    np.savez_compressed(root/'cloud.npz',xyz=xyz,rgb=rgb)
dist=cKDTree(xyz).query(xyz,k=4)[0][:,1:].mean(1).clip(1e-5,extent*.03)
count=len(xyz)
if synthetic:dist=np.clip(dist*1.6,.04,2.0)
else:K[:2]*=w/cam.width
views=gpu(poses)
intr=gpu(K)[None]
params=ParameterDict({k:Parameter(v.contiguous()) for k,v in dict(
    means=gpu(xyz),scales=gpu(np.log(dist)[:,None].repeat(3,axis=1)),
    quats=torch.randn(count,4,device="cuda"),opacities=torch.full((count,),-2.2,device="cuda"),
    sh0=(gpu(rgb)[:,None,:]-.5)/.28209479,shN=torch.zeros(count,8,3,device="cuda")).items()})
rates=dict(means=.00016*extent,scales=.005,quats=.001,opacities=.05,sh0=.0025,shN=.000125)
optim={k:torch.optim.Adam([v],lr=rates[k],eps=1e-15,fused=True) for k,v in params.items()}
strategy=gsplat.DefaultStrategy(refine_start_iter=200,refine_every=75,refine_stop_iter=int(N*.8),reset_every=int(N*.48),grow_grad2d=.00017)
state=strategy.initialize_state(scene_scale=float(extent))
strategy.check_sanity(params,optim)
def render(view,k,W,H,degree):
    return gsplat.rasterization(params['means'],params['quats'],params['scales'].exp(),params['opacities'].sigmoid(),
        torch.cat([params['sh0'],params['shN']],1),view,k,W,H,sh_degree=degree,packed=False,near_plane=.005)
def loss_fn(pred,ref):
    a=pred.permute(2,0,1)[None]
    b=ref.permute(2,0,1)[None]
    x,y,xx,yy,xy=avg_pool2d(torch.cat([a,b,a*a,b*b,a*b],1),7,2).chunk(5,1)
    ssim=((2*x*y+.0001)*(2*(xy-x*y)+.0009))/((x*x+y*y+.0001)*(xx+yy-x*x-y*y+.0009))
    return .8*(pred-ref).abs().mean()+.2*(1-ssim.mean())
def write(path,im):
    cv2.imwrite(str(path),(im.detach().clamp(0,1)*255+.5).byte().cpu().numpy()[:,:,::-1],[cv2.IMWRITE_JPEG_QUALITY,96])
hold=[int(len(imgs)*f) for f in (.27,.58,.83)]
bag=[]
for step in range(1,N+1):
    if not bag:
        bag=[i for i in range(len(imgs)) if i not in hold]
        random.shuffle(bag)
    idx=bag.pop()
    ref=frames[idx].float()/255
    optim["means"].param_groups[0]['lr']=rates['means']*.02**(step/N)
    out,_,info=render(views[idx:idx+1],intr,w,h,min(2,step//1400))
    strategy.step_pre_backward(params,optim,state,step,info)
    loss=loss_fn(out[0],ref)
    loss.backward()
    for opt in optim.values():
        opt.step()
        opt.zero_grad(set_to_none=True)
    if len(params['means'])>(850000 if synthetic else 1300000): strategy.refine_stop_iter=step
    strategy.step_post_backward(params,optim,state,step,info,packed=False)
    if step%250==0 or step==1:
        print(step,len(params["means"]),float(loss.detach()),flush=True)
    if step in (1000,N):
        with torch.no_grad():
            for i in hold:
                pred=render(views[i:i+1],intr,w,h,min(2,step//1400))[0][0].clamp(0,1)
                gt=frames[i].float()/255
                print('withheld',ids[i],float(-10*((pred-gt)**2).mean().log10()),flush=True)
                write(root/f'check-{ids[i]}.jpg',torch.cat([gt,pred],1))
with torch.no_grad():
    gsplat.export_splats(**dict(params),format='ply',save_to=str(root/'scene.ply'))
    gsplat.export_splats(**dict(params),format='splat',save_to=str(root/'scene.splat'))
    dest=root/'render';dest.mkdir(exist_ok=True)
    if synthetic:
        for j,pose in enumerate(poses):
            pred=render(gpu(pose)[None],intr,w,h,2)[0][0]
            write(dest/f'{j:04d}.jpg',pred)
    else:
        rot=Slerp(ids,Rotation.from_matrix(cameras[:,:3,:3]))
        from scipy.interpolate import CubicSpline
        pos=CubicSpline(ids,centres)
        for j,t in enumerate(np.linspace(ids[1],ids[-2],240)):
            pose=np.eye(4);pose[:3,:3]=rot(t).as_matrix();pose[:3,3]=pos(t)
            pred=render(gpu(np.linalg.inv(pose))[None],intr,w,h,2)[0][0]
            write(dest/f'{j:04d}.jpg',pred)
print('done',flush=True)
