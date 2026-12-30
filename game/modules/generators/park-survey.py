"""Estimate park landmarks from Survey52. Run with Python and NumPy.
Pixel coordinates are manually selected. Results depend on building
heights, focal length and locally level terrain. No image files needed.
"""
import numpy as np
from numpy import sin,cos
P=np.array([[31.8,-87.64,0],[33.92,-104.74,0],[71.3,-82.86,0],[73.43,-99.96,0],[72.13,-36.2,0],[74.82,-10.55,0],[4.73,-90.24,11.8],[6.3,-61.5,11.8],[31.8,-87.64,25.75],[33.92,-104.74,25.75],[71.3,-82.86,25.75],[73.43,-99.96,25.75],[72.13,-36.2,16.4],[74.82,-10.55,16.4]])
obs=[
[[50,477],None,[249,258],None,[816,241],[1101,234],None,[546,614],None,None,None,None,[790,51],[1093,26]],
[[248,502],[44,503],[369,350],None,[766,332],[980,330],None,[594,496],[217,217],[-42,226],[347,150],[192,154],[747,219],[994,204]],
[[375,516],[241,521],[438,417],None,[737,407],[891,405],[334,516],[615,502],[367,321],[227,335],[431,278],[330,280],[723,327],[898,316]],
[[416,569],[256,587],[414,430],None,[658,400],[790,393],[488,559],[739,498],[411,355],[231,376],[365,296],[240,306],[650,320],[784,300]]]
# Ground controls, then the two sport hall roof corners and the apartment
# eaves. Coordinates in metres relative to the BKC entrance. Pixel picks
# from the 1280 by 720 drone frames, omitting occluded control points.
def proj(p,xyz=P):
 X,Z,Y,yaw,tilt,f=p
 u,v,h=(xyz-[X,Z,Y]).T
 right=v*cos(yaw)-u*sin(yaw)
 along=u*cos(yaw)+v*sin(yaw)
 depth=along*cos(tilt)-h*sin(tilt)
 return np.array([640+right*f/depth,360+(-h*cos(tilt)-along*sin(tilt))*f/depth]).T
def inv(p,uv):
 X,Z,Y,yaw,tilt,f=p
 dx,dy=((np.array(uv)-[640,360])/f).T
 depth=Y/(sin(tilt)+dy*cos(tilt))
 r=dx*depth
 a=depth*(cos(tilt)-dy*sin(tilt))
 return np.array([X+a*cos(yaw)-r*sin(yaw),Z+a*sin(yaw)+r*cos(yaw)]).T
# Robust reprojection fit with a common focal prior and zero roll.
# High-level picks carry less weight because roof heights are estimated.
def fit(ii,init):
 points=obs[ii]
 ids=[i for i in range(len(points)) if points[i]]
 def fn(p):
  diff=(proj(p)[ids]-np.array([points[i] for i in ids])).flatten()
  return np.concatenate([diff* np.repeat(np.array([1.5 if i<6 else .7 for i in ids]),2),[(p[5]-1150)*5]])
 p=np.asarray(init)
 for j in range(48):
  d=fn(p)
  J=np.array([(fn(p+v*1e-6)-d)/1e-6 for v in np.eye(len(p))]).T
  w=1/(1+(d/13)**2)**.25
  p=p-.4*np.linalg.lstsq(w[:,None]*J,w*d,rcond=None)[0]
 return p,fn(p)
controls=[[-28,-49,35,0,.47,1150],[-52,-49,44,0,.32,1150],[-69,-49,57,0,.29,1150],[-50,-15,54,-.28,.32,1150]]
frames=['a06','a10','a18','a28']
points=[
 [[637,486],[443,360],[793,344],[997,417],[1094,371]],
 [[640,476],[510,411],[740,401],[867,442],[945,416]],
 [[642,504],[550,466],[713,455],[799,484],[854,466]],
 [[675,502],[541,476],[689,457],[786,460],[807,437]]]
results=[]
for i,p in enumerate(controls):
 pose,_=fit(i,p)
 known=np.array([j for j,v in enumerate(obs[i]) if v])
 error=proj(pose)[known]-np.array([obs[i][j] for j in known])
 print(frames[i], 'RMS pixels',round(np.sqrt(np.mean(np.sum(error**2,axis=1))),2))
 results.append(inv(pose,points[i]))
for label,group in zip(['Service door','Left cheek','Right cheek','Gater','Cabin'],np.transpose(results,(1,0,2))):
 print(label, 'median',np.median(group,axis=0),'range',group.min(axis=0),group.max(axis=0))
