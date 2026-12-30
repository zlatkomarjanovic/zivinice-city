# Loudness, peak and spectrum of the offline mixes: .venv/Scripts/python.exe sound/measure.py
import json,os,sys
import numpy as np
from scipy.io import wavfile
from scipy.signal import welch
here=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,here)
from loudness import lufs,true_peak
d=os.path.join(here,'../.venv/scratch/sound/mix/');rows={}
EDGES=[(20,60),(60,250),(250,1000),(1000,4000),(4000,16000)]
for f in sorted(os.listdir(d)):
    if not f.endswith('.wav'):continue
    sr,x=wavfile.read(d+f);x=x.T/32768.;q,p=welch(x.mean(0),sr,nperseg=8192);t=p.sum()
    bands=[10*np.log10(p[(q>=a)&(q<b)].sum()/t+1e-12) for a,b in EDGES]
    n=sr*3;parts=[lufs(x[:,i:i+n],sr) for i in range(0,x.shape[1]-n+1,n)]
    rows[f[:-4]]={'lufs':round(lufs(x,sr),1),'peak':round(true_peak(x),1),'quietest3s':round(min(parts),1),'loudest3s':round(max(parts),1),'bands':[round(b,1) for b in bands],'sides':round(float(np.corrcoef(x)[0,1]),2)}
    print(f"{f[:-4]:14}",rows[f[:-4]])
json.dump(rows,open(d+'measure.json','w'),indent=1)
