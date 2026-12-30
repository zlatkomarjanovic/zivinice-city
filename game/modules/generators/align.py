"""Approximate 1080 px width camera fit. Image points hand picked from 10:22 and 10:28."""
import numpy as np
from scipy.optimize import least_squares
from math import sin,cos
def project(cam,p):
 x,z,y,a,b,f=cam
 X,Z,Y=p
 dx=X-x;dz=Z-z;dy=Y-y
 q=dx*sin(a)-dz*cos(a)
 w=q*cos(b)+dy*sin(b)
 return np.array([540+f*(dx*cos(a)+dz*sin(a))/w,304-f*(dy*cos(b)-q*sin(b))/w])
# Coordinates relative to the factory floor. Mapped footprints and estimated roof centres.
tie=[
 [(-347,-425,10),[1055,483],[716,363]],
 [(-360,-446,7),[825,457],[555,402]],
 [(-368,-457,5),[683,448],[430,418]],
 [(-377,-466,5),[554,432],[328,458]],
 [(-385,-477,6),[444,402],[182,480]],
 [(-393,-487,8),[340,366],[51,480]],
 [(-347,-425,0),[1059,575],[720,438]],
 [(-360,-446,0),[827,546],[556,486]],
 [(-377,-466,0),[558,486],[328,504]],
 [(-381,-411,8),None,[847,504]],
 [(116,-306,51),None,[969,66]]]
def residual(v):
 c1=v[0:5];c2=v[5:10];f=v[10];X,Z,Y,R=v[11:]
 err=[]
 for j,cam in enumerate([c1,c2]):
  c=[*cam,f]
  for row in tie:
   if row[j+1]:err.extend((project(c,row[0])-row[j+1])/18)
  for dy,t in [(0,[[251,295],[220,311]]),(R,[[251,231],[220,242]]),(-R,[[253,359],[226,380]])]:
   err.extend((project(c,[X,Z,Y+dy])-t[j])/6)
  err.extend([(cam[2]-39)/13,(cam[3]-[.85,1.25][j])/.45])
 err.extend([(f-724)/50,(Y-30)/8,(R-5.45)/1.2,(X+412)/10,(Z+450)/10, (.832*(X+458.67)-.555*(Z+497.19)-16)/5])
 return err
v=least_squares(residual,[-448,-434,35,.86,-.33,-449,-451,34,1.3,-.29,710,-410,-450,30,5.6],loss='soft_l1').x
print(np.round(v,3))
print('Median absolute normalized residual',np.median(np.abs(residual(v))))
for j,c in enumerate([v[:5],v[5:10]]):
 print('Camera',j)
 for row in tie:print(np.round(project([*c,v[10]],row[0])).astype(int),row[j+1])
