"""Fit a scale and rigid transform from the recovered drone to BKC metres."""
from pathlib import Path
import json,runpy
import numpy as np
from scipy.spatial.transform import Rotation
from scipy.optimize import least_squares
src=Path(__file__).resolve().parents[1]
base=src.parent/'Assets/Civic/Splat01/result/drone'
data=json.loads((base/'cams.json').read_text())
survey=runpy.run_path(str(src/'park-survey.py'))
ids=[data['ids'].index(i) for i in [16,24,40,60]]
views=np.asarray(data['world_to_camera'])[ids]
cam=np.linalg.inv(views)[:,:3,3]
P=survey['P']*[1,-1,1]
obs=survey['obs']
approx=np.array([survey['fit'](i,p)[0][:3] for i,p in enumerate(survey['controls'])])*[1,-1,1]
src0=cam-cam.mean(0)
dst0=approx-approx.mean(0)
u,s,v=np.linalg.svd(dst0.T@src0)
rot=u@np.diag([1,1,np.linalg.det(u@v)])@v
scale=np.linalg.norm(dst0)/np.linalg.norm(src0)
t=approx.mean(0)-scale*rot@cam.mean(0)
K=np.asarray(data['K'])/2
def matrix(p):
    A=np.eye(4)
    A[:3,:3]=np.exp(p[0])*Rotation.from_rotvec(p[1:4]).as_matrix()
    A[:3,3]=p[4:]
    return A
def residual(p):
    err=[]
    for view,px in zip(views,obs):
        idx=[i for i,k in enumerate(px) if k]
        m=(view@np.linalg.inv(matrix(p)))[:3]
        pts=P[idx]@m[:,:3].T+m[:,3]
        uv=pts[:,:2]/pts[:,2:]
        uv*=1+data['k1']*(uv**2).sum(1,keepdims=True)
        err.extend(uv*K[0,0]+K[:2,2]-np.array([px[k] for k in idx]))
    return np.array(err).ravel()
p0=np.r_[np.log(scale),Rotation.from_matrix(rot).as_rotvec(),t]
fit=least_squares(residual,p0,loss='soft_l1',f_scale=7)
errors=np.linalg.norm(fit.fun.reshape(-1,2),axis=1)
result=dict(colmap_to_blender=matrix(fit.x).tolist(),control_frames=[16,24,40,60],median_px=float(np.median(errors)),p90_px=float(np.percentile(errors,90)),width=1280)
print(result)
if result['median_px']>25:raise ValueError('Verify survey frames before merging')
(base/'alignment.json').write_text(json.dumps(result,indent=2))
