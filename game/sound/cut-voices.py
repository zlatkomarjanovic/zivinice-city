# Cuts the recorded roles in ../Assets/Sound/voices-src into one file per line.
#   .venv/Scripts/python.exe sound/cut-voices.py
# takes.json holds the time of every word, as the speech service returned it. The cut
# lies in the quietest place between the last word of a line and the first of the next.
# Then: silence off, every line equally loud (the game adds near, far and shouting).
import json,os,subprocess,sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from scipy.signal import butter,sosfiltfilt
here=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,here)
from loudness import lufs,true_peak
SR=44100;SND=os.path.join(here,'../../Assets/Sound/');SRC=SND+'voices-src/';OUT=SND+'voices/'
LEVEL=-20.;PEAK=-1.5
lines={l['id']:l for l in json.load(open(SND+'voices.json',encoding='utf8'))['lines']}
# The residents (sound/resident-lines.mjs) have a list of their own.
if os.path.exists(SND+'resident-voices.json'):lines.update({l['id']:l for l in json.load(open(SND+'resident-voices.json',encoding='utf8'))['lines']})
def bare(s): return ' '.join(w for w in s.split() if any(c.isalnum() for c in w))
def load(f):
    r=subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout
    return sosfiltfilt(butter(2,70,'high',fs=SR,output='sos'),np.frombuffer(r,np.float32).astype(np.float64))
def spoken(words):
    # The lines as (start,end) of their words, tags in square brackets left out.
    out=[];cur=[];inside=False;tag=''
    for t,a,b in words:
        if t.startswith('['): inside=True;tag=''
        if inside:
            tag+=t+' '
            if ']' in t:
                inside=False
                if 'pause' in tag and cur: out.append(cur);cur=[]
            continue
        cur.append((t,a,b))
    if cur: out.append(cur)
    return out
def pauses(e,quiet,texts):
    # No times came back: the longest silences are the pauses between the lines.
    runs=[];i=0;n=len(e)
    while i<n:
        j=i
        while j<n and e[j]<quiet:j+=1
        if j>i and i>0 and j<n:runs.append((j-i,i,j))
        i=max(j,i+1)
    # The pauses inside a sentence can be as long as the ones between two: what is said
    # must also take about as long as its letters need.
    count=len(texts);far=sorted(runs,reverse=True)
    if count>1 and len(far)>=count-1 and (len(far)<count or far[count-2][0]>1.3*far[count-1][0]):
        cut=sorted(far[:count-1],key=lambda r:r[1]);return [[(None,a,a),(None,b,b)] for a,b in zip([0]+[r[2]/100 for r in cut],[r[1]/100 for r in cut]+[n/100])]
    runs=[r for r in runs if r[0]>=8];need=[.28+.062*sum(c.isalnum() for c in t) for t in texts]
    m=len(runs);best=[[1e9]*(m+2) for _ in range(count+1)];back=[[0]*(m+2) for _ in range(count+1)]
    begin=[0]+[r[2] for r in runs];end=[r[1] for r in runs]+[n];best[0][0]=0
    for k in range(count):
        for i in range(m+1):
            if best[k][i]>=1e9:continue
            for j in (range(i,m) if k<count-1 else [m]):
                d=(end[j]-begin[i])/100
                if d<=0:continue
                c=best[k][i]+(np.log(d/need[k])/.3)**2+(max(0,(45-runs[j][0])/12) if j<m else 0)
                if c<best[k+1][j+1]:best[k+1][j+1]=c;back[k+1][j+1]=i
    j=m+1;spans=[]
    for k in range(count,0,-1):
        i=back[k][j];spans.append((begin[i]/100,end[j-1]/100));j=i
    assert j==0;spans.reverse()
    print('cut by silence and length:',count,'lines, cost',round(float(best[count][m+1]),1),'worst',max((abs(float(np.log((b-a)/w))),t) for (a,b),w,t in zip(spans,need,texts)))
    return [[(None,a,a),(None,b,b)] for a,b in spans]
def one(t):
    x=load(SRC+t['file']);h=int(.01*SR);n=len(x)//h
    e=10*np.log10((x[:n*h].reshape(n,h)**2).mean(1)+1e-10);top=np.percentile(e,95);quiet=top-34
    parts=spoken(t['words']) if t['words'] else pauses(e,quiet,[lines[i]['text'] for i in t['ids']]);rows=[];bad=[]
    if len(parts)!=len(t['ids']): return t,rows,['%s: %d parts for %d lines'%(t['file'],len(parts),len(t['ids']))]
    edge=[0]
    for p,q in zip(parts,parts[1:]):
        # the longest quiet run between the middle of the last word and the first word
        a,b=max(0,int((p[-1][1]+p[-1][2])/2*100)-(0 if p[-1][0] else 2)),min(n,int((q[0][1]+q[0][2])/2*100)+1);best=(0,0);i=a
        while i<b:
            if e[i]<quiet:
                j=i
                while j<b and e[j]<quiet:j+=1
                if j-i>best[0]:best=(j-i,(i+j)//2)
                i=j
            else:i+=1
        if best[0]<25:bad.append('%s: only %d ms of silence after "%s"'%(t['file'],best[0]*10,p[-1][0]))
        edge.append(best[1] or (a+b)//2)
    edge.append(n)
    for id,p,a,b in zip(t['ids'],parts,edge,edge[1:]):
        want=lines[id]['text'];said=want if p[0][0] is None else ' '.join(w[0] for w in p)
        if bare(said)!=bare(want):bad.append('%s %s: "%s" for "%s"'%(t['file'],id,said,want))
        on=np.nonzero(e[a:b]>top-38)[0]
        if not len(on):bad.append(t['file']+' '+id+': silent');continue
        s=x[max(0,(a+on[0]-4)*h):min(len(x),(a+on[-1]+13)*h)].copy()
        k,m=int(.012*SR),int(.07*SR);s[:k]*=np.linspace(0,1,k);s[-m:]*=np.cos(np.linspace(0,np.pi/2,m))**2
        g=10**((LEVEL-lufs(s,SR))/20);s*=g
        over=10**(PEAK/20)
        if np.abs(s).max()>over: # soft knee instead of a hard cut
            y=np.abs(s);c=over*.6;s=np.where(y>c,np.sign(s)*(c+(over-c)*np.tanh((y-c)/(over-c))),s)
        name=id+t.get('suffix','')+'.m4a' if t.get('who') else '%s-%s%s.m4a'%(id,t['role'],'' if t['take']=='a' else t['take'])
        subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-c:a','aac','-b:a','72k','-movflags','+faststart',OUT+name],input=s.astype(np.float32).tobytes(),check=True)
        sec=len(s)/SR;letters=len(want)
        if not .035<sec/letters<.16:bad.append('%s: %.2f s for %d letters'%(name,sec,letters))
        rows.append(dict(name=name,id=id,role=t['role'],take=t['take'],seconds=round(sec,2),lufs=round(lufs(s,SR),1),peak=round(true_peak(s),1),bytes=os.path.getsize(OUT+name)))
    return t,rows,bad
if __name__=='__main__':
    os.makedirs(OUT,exist_ok=True);takes=[t for f in ('takes.json','takes-residents.json') if os.path.exists(SRC+f) for t in json.load(open(SRC+f,encoding='utf8'))];all=[];notes=[]
    with ThreadPoolExecutor(6) as pool:
        for t,rows,bad in pool.map(one,takes):all+=rows;notes+=bad
    json.dump(all,open(SRC+'cuts.json','w',encoding='utf8'),indent=0)
    print(len(takes),'takes,',len(all),'files,',round(sum(r['seconds'] for r in all)),'s,',round(sum(r['bytes'] for r in all)/1e6,2),'MB, loudness',min(r['lufs'] for r in all),'to',max(r['lufs'] for r in all),'peak',max(r['peak'] for r in all))
    print('\n'.join(notes) or 'nothing to complain about')
