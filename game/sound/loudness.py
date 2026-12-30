# Loudness after ITU-R BS.1770-4 (K weighting, 400 ms blocks, both gates).
import numpy as np
from scipy.signal import lfilter
def shelf(sr):
    # High shelf and high pass of the standard, computed for any sample rate.
    f,g,q=1681.974450955533,3.999843853973347,.7071752369554196;k=np.tan(np.pi*f/sr);vh=10**(g/20);vb=vh**.4996667741545416
    a0=1+k/q+k*k;b1=[(vh+vb*k/q+k*k)/a0,2*(k*k-vh)/a0,(vh-vb*k/q+k*k)/a0];a1=[1,2*(k*k-1)/a0,(1-k/q+k*k)/a0]
    f,q=38.13547087602444,.5003270373238773;k=np.tan(np.pi*f/sr);a0=1+k/q+k*k
    return (b1,a1),([1,-2,1],[1,2*(k*k-1)/a0,(1-k/q+k*k)/a0])
def lufs(x,sr):
    x=np.atleast_2d(x)
    for b,a in shelf(sr): x=lfilter(b,a,x,axis=1)
    n,h=int(.4*sr),int(.1*sr)
    if x.shape[1]<n: return float(-.691+10*np.log10((x**2).mean(1).sum()+1e-12))
    c=np.cumsum(np.pad(x**2,((0,0),(1,0))),axis=1);p=((c[:,n::h]-c[:,:-n:h][:,:c[:,n::h].shape[1]])/n).sum(0)
    l=-.691+10*np.log10(p+1e-12);p=p[l>-70]
    if not len(p): return -120.
    return float(-.691+10*np.log10(p[-.691+10*np.log10(p)>-.691+10*np.log10(p.mean())-10].mean()))
def true_peak(x):
    from scipy.signal import resample_poly
    return float(20*np.log10(max(np.abs(resample_poly(np.atleast_2d(x),4,1,axis=1)).max(),1e-9)))
