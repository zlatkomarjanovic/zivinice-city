# Cuts the sound clips of the game out of the free recordings in
# ../Reference/Incoming/sound/ and writes them to ../Assets/Sound/clips/.
#   .venv/Scripts/python.exe sound/clips.py [name ...]
# Speech of strangers never reaches the game as speech. babble() cuts it into
# pieces of 90 to 230 ms, shuffles them and lays several talkers on top of each
# other: the melody of a street stays, no word does.
import json,os,subprocess,sys
import numpy as np
from scipy.signal import butter,sosfiltfilt,oaconvolve
here=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,here)
from loudness import lufs
SR=44100;SRC=os.path.join(here,'../../Reference/Incoming/sound/');OUT=os.path.join(here,'../../Assets/Sound/clips/')
os.makedirs(OUT,exist_ok=True)
rng=np.random.default_rng(20261224)
def load(item,a=0,b=None):
    f=SRC+(('aporee_'+item+'/audio.mp3') if item[0].isdigit() else item)
    cmd=['ffmpeg','-v','error']+(['-ss',str(a)] if a else [])+(['-t',str(b-a)] if b else [])+['-i',f,'-ac','1','-ar',str(SR),'-f','f32le','-']
    return np.frombuffer(subprocess.run(cmd,capture_output=True,check=True).stdout,np.float32).astype(np.float64)
def band(x,lo=0,hi=0,n=4):
    if lo:x=sosfiltfilt(butter(n,lo,'high',fs=SR,output='sos'),x)
    if hi:x=sosfiltfilt(butter(n,hi,'low',fs=SR,output='sos'),x)
    return x
def fade(x,a=.01,b=.03):
    x=x.copy();n,m=min(len(x)//2,int(a*SR)),min(len(x)//2,int(b*SR))
    if n:x[:n]*=np.sin(np.linspace(0,np.pi/2,n))**2
    if m:x[-m:]*=np.cos(np.linspace(0,np.pi/2,m))**2
    return x
def even(x,sec=1.5):
    # Slow automatic gain, so that a loud passer-by does not stick out.
    n=int(sec*SR);e=np.sqrt(np.maximum(oaconvolve(np.pad(x*x,n,'reflect'),np.hanning(n)/np.hanning(n).sum(),'same')[n:-n],0)+1e-10)
    return x/np.maximum(e,np.median(e)*.35)
def loop(x,sec=1.5):
    # End blended into the start: the clip closes on itself.
    n=int(sec*SR);t=np.linspace(0,np.pi/2,n);y=x[:-n].copy();y[:n]=y[:n]*np.sin(t)+x[-n:]*np.cos(t);return y
def babble(pools,seconds,talkers,grain=(.09,.23),phrase=(1.2,3.6),pause=(.3,2.2),pitch=.07,far=0):
    N=int(seconds*SR);y=np.zeros(N)
    pools=[even(band(p,130,9000)) for p in pools]
    for k in range(talkers):
        t=rng.random()*seconds;end=t+seconds;level=10**(-rng.random()*9/20)
        while t<end:
            pool=pools[rng.integers(len(pools))];w=int(3.5*SR);at=rng.integers(0,len(pool)-w-1);win=pool[at:at+w]
            env=np.abs(win);thr=np.median(env)*.9;rate=1+pitch*(2*rng.random()-1);used=[];stop=min(end,t+rng.uniform(*phrase))
            while t<stop:
                g=int(rng.uniform(*grain)*SR);cand=[c for c in rng.integers(0,w-g-1,22) if all(abs(c-u)>.13*SR for u in used[-9:])][:9] or [0,1]
                s=max(cand,key=lambda c:voiced(win[c:c+g])*env[c:c+g].mean()**.5) if rng.random()<.84 else max(cand[:2],key=lambda c:env[c:c+g].mean())
                used.append(s)
                x=win[s:s+g];x=np.interp(np.arange(0,g-1,rate),np.arange(g),x);x=fade(x,.022,.03)
                i=int((t%seconds)*SR);idx=(i+np.arange(len(x)))%N;y[idx]+=x*level
                t+=len(x)/SR-.026+(rng.random()<.12)*rng.uniform(.04,.16)
            t+=rng.uniform(*pause)
    return band(y,0,far) if far else y
def quiet(x,bed,db):return x+bed*np.sqrt((x**2).mean()/(bed**2).mean())*10**(db/20)
def events(x,cuts,off=0,a=.012,b=.05):
    return [fade(x[max(0,int((p-off-a)*SR)):int((q-off+b)*SR)],a*.8,b) for p,q in cuts]
def soles(parts,n,kind,seed,cut=2600,grit=.16):
    # Feet in rubber soles out of a few recorded hard steps: heel, then the ball of the
    # foot rolls down 90 to 130 ms later, softer, over a little grit. At a run the foot
    # comes down flat in one piece. No two of them are alike.
    r=np.random.default_rng(seed);out=[]
    parts=[p/np.abs(p).max() for p in parts]
    for k in range(n):
        def one(c,lo=70):
            x=parts[r.integers(len(parts))];q=r.uniform(.8,1.02);x=np.interp(np.arange(0,len(x)-1,q),np.arange(len(x)),x)
            return fade(band(x[:int(.17*SR)],lo,c,2),.006,.09)
        y=np.zeros(int(.42*SR))
        def put(x,t,g):
            i=int(t*SR);m=min(len(x),len(y)-i);y[i:i+m]+=x[:m]*g
        if kind=='walk':
            t=r.uniform(.09,.13);put(one(cut*r.uniform(.8,1.1)),.004,1);put(one(cut*1.25,220),t,r.uniform(.34,.5));dust=(t-.01,.11,1.0)
        else:
            put(one(cut*1.15,55),.004,1);put(one(cut*1.4,300),r.uniform(.026,.04),.45);dust=(.02,.07,1.1)
        g=band(r.standard_normal(int(dust[1]*SR)),1400,6200,2)*np.hanning(int(dust[1]*SR))**1.4;put(g/np.abs(g).max(),max(0,dust[0]),grit*dust[2]*r.uniform(.6,1.2))
        out.append(fade(y,.003,.08))
    return out
def voiced(x):
    # 0 to 1: how much a piece sounds like a voice and not like steps or wind.
    d=x[::4]*np.hanning(len(x[::4]));f=np.abs(np.fft.rfft(d,4096))**2;c=np.fft.irfft(f);lo,hi=int(SR/4/380),int(SR/4/85)
    return max(0,c[lo:hi].max()/(c[0]+1e-12))
clips={}
def save(name,x,kind,sources,starts=None,level=None,rate='64k'):
    # Loops at -23 LUFS, single events by peak.
    if kind=='loop':
        x=x*10**((-23-lufs(x,SR))/20);p=np.abs(x).max()
        if p>.89:x=np.tanh(x/.89*1.0)*.89
    else:x=x*(10**(-3/20)/np.abs(x).max())
    raw=(np.clip(x,-1,1)).astype(np.float32).tobytes();f=OUT+name+'.m4a'
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-c:a','aac','-b:a',rate,'-map_metadata','-1','-fflags','+bitexact','-movflags','+faststart',f],input=raw,check=True)
    clips[name]={'kind':kind,'seconds':round(len(x)/SR,2),'lufs':round(lufs(x,SR),1),**({'cuts':starts} if starts else {}),'sources':sources}
    print(name,clips[name]['seconds'],'s',clips[name]['lufs'],'LUFS',os.path.getsize(f)//1024,'KB',len(starts or []),'cuts',flush=True)
def sprite(name,parts,sources,same=True,rate='80k'):
    y=[np.zeros(int(.08*SR))];cuts=[];n=len(y[0]);h=int(.03*SR)
    for x in parts:
        if same:x=x/max(1e-9,np.sqrt(np.maximum(oaconvolve(x*x,np.ones(h)/h,'same'),0).max()))
        cuts.append([round(n/SR,3),round(len(x)/SR,3)]);y+=[x,np.zeros(int(.12*SR))];n+=len(x)+len(y[-1])
    save(name,np.concatenate(y),'shots',sources,cuts,rate=rate)
def phrases(x,lo,hi,n,least=.7,most=4,gap=.35,db=14):
    y=band(x,lo,hi);h=int(.01*SR);e=20*np.log10(np.sqrt(np.maximum(oaconvolve(y*y,np.ones(3*h)/(3*h),'same'),0)[::h])+1e-9);on=np.where(e>np.percentile(e,25)+db)[0]
    parts=[];s=on[0];last=s
    for i in on[1:]:
        if i-last>gap*100 or i-s>most*100:parts.append((s,last));s=i
        last=i
    good=[p for p in parts if least<=(p[1]-p[0])/100<=most];good.sort(key=lambda p:-e[p[0]:p[1]].max())
    return [fade(y[max(0,(p-3)*h):(q+8)*h],.02,.07) for p,q in good[:n]]
def pack(*names):return [load('oga-sfx100v2/x/sfx100v2_'+n+'.ogg') for n in names]
def trim(x,db=-42):
    k=np.where(np.abs(x)>np.abs(x).max()*10**(db/20))[0];return fade(x[max(0,k[0]-60):k[-1]+200],.001,.02)
STREET=['72317_84452','61209_70404','14801_17263'];MARKET=['19413_22544','19414_22545'];SCHOOL=['42157_48057','65097_75189']
def street():return [load('72317_84452',8,225),load('61209_70404',4,180),load('14801_17263',28,130)]
def market():return [load('19413_22544',90,255),load('19414_22545',50,270)]
def school():return [load('42157_48057',1,57),load('65097_75189',4,235)]
make={
 'talk_few':lambda n:save(n,quiet(babble(street(),38,3,pause=(.5,3),far=7000),babble(street(),38,9,far=2600),-13),'loop',STREET),
 'talk_some':lambda n:save(n,babble(street(),41,7,far=7000),'loop',STREET),
 'talk_many':lambda n:save(n,babble(street()+market(),43,18,far=5200),'loop',STREET+MARKET),
 'market':lambda n:save(n,babble(market(),44,14,pitch=.09,far=5000),'loop',MARKET),
 'school':lambda n:save(n,babble(school(),42,13,grain=(.16,.38),phrase=(.6,2.2),pitch=.06),'loop',SCHOOL),
 'sparrows':lambda n:save(n,loop(even(band(load('16617_19306',10,48),2200,12000),4)),'loop',['16617_19306']),
 'chirps':lambda n:sprite(n,phrases(load('50743_84313',325,470),3500,9000,14,.15,1.6,.18),['50743_84313']),
 'tits':lambda n:sprite(n,phrases(load('50743_84313',5,215),5000,11000,8,.2,2,.3),['50743_84313']),
 'blackbird':lambda n:sprite(n,phrases(load('59544_68359',10,200),1500,10000,8,1.2,4.5,.6)+phrases(load('51783_73321',10,200),1500,10000,5,1.2,4,.45),['59544_68359','51783_73321']),
 'crows':lambda n:sprite(n,phrases(load('69597_81024',20,420),750,5000,12,.25,2.4,.25,12),['69597_81024']),
 'rooks':lambda n:save(n,loop(even(band(load('19749_22934',158,184),600,8000),3)),'loop',['19749_22934']),
 'crickets':lambda n:save(n,loop(band(load('51783_62256',31,42.6),3500,14000),1),'loop',['51783_62256']),
 'dogs':lambda n:sprite(n,events(band(load('54167_61923',0,41),250,6000),[(.75,2.95),(3.66,5.04),(5.93,7.81),(27.7,29.11),(31.46,32.15),(33.55,35.54)])+phrases(load('60406_69378',21,84),250,4000,4,.5,2.5,.5),['54167_61923','60406_69378']),
 'cups':lambda n:sprite(n,events(band(load('66902_77410',0,118),350),[(3.17,4.32),(8.89,9.39),(13.27,14.24),(18.26,18.68),(20.74,21.15),(22.29,22.84),(23.92,24.44),(27.89,28.97),(32.36,32.51),(36.15,36.53),(39,39.75),(42.54,42.88),(46.54,47.06),(50.92,51.26),(71.81,72.04),(78.51,78.66),(94.78,95.22)])+[trim(x) for x in pack('glass_01','glass_04')],['66902_77410','oga-sfx100v2']),
 'garage':lambda n:save(n,loop(even(band(load('23001_26714',31,57),35,3200),4)),'loop',['23001_26714']),
 'train':lambda n:save(n,loop(even(band(load('45854_52079',71.2,79),45,12000),1.5),.8),'loop',['45854_52079']),
 'trainhorn':lambda n:sprite(n,[fade(band(load('45854_52079',69.1,71),150),.02,.35)],['45854_52079']),
 'horn':lambda n:sprite(n,events(band(load('63550_73143',44,52),250,9000),[(47.79,48.33)],44),['63550_73143']),
 'step_stone':lambda n:sprite(n,[f for kind,seed in (('walk',11),('run',12)) for f in soles([trim(x) for x in [load('oga-steps/x/stone01.ogg')]+pack('footstep_01','footstep_02')],10,kind,seed)],['oga-steps','oga-sfx100v2']),
 'step_wet':lambda n:sprite(n,[f for kind,seed in (('walk',21),('run',22)) for f in soles([trim(x) for x in pack('footstep_wet_01','footstep_wet_02','footstep_wet_03')],8,kind,seed,cut=5200,grit=.08)],['oga-sfx100v2']),
 'step_wood':lambda n:sprite(n,[trim(x) for x in pack('footstep_wood_01','footstep_wood_02','footstep_wood_03','footstep_wood_04')+[load('oga-steps/x/wood0%d.ogg'%i) for i in (1,2,3)]],['oga-steps','oga-sfx100v2']),
 'step_grass':lambda n:sprite(n,soles([trim(load('oga-steps/x/'+f)) for f in ('leaves01.ogg','leaves02.ogg','mud02.ogg')],10,'walk',31,cut=5200,grit=.05),['oga-steps']),
 'step_gravel':lambda n:sprite(n,events(band(load('26730_30835',5,30),180),[(8.94,9.19),(9.53,9.9),(10.32,10.61),(11.18,11.36),(14.4,14.82),(17.54,17.86),(20.46,20.77),(22.71,23.09),(25.07,25.29),(27.31,27.67)],5),['26730_30835']),
 'step_snow':lambda n:sprite(n,events(band(load('51994_59368',19,36),160),[(21.77,22.31),(22.49,23.24),(23.72,24.11),(24.9,25.33),(25.83,26.32),(26.9,27.49),(27.66,28.35),(31.28,31.6)],19),['51994_59368']),
 'doors':lambda n:sprite(n,[trim(x) for x in pack('door_01','door_02','door_03','door_04','door_05')],['oga-sfx100v2']),
 'hits':lambda n:sprite(n,[trim(x) for x in pack('hit_01','hit_02','hit_03','metal_01','metal_02')],['oga-sfx100v2']),
 'squeal':lambda n:save(n,loop(load('oga-tire-squeal/tires_squal_loop.wav'),.3),'loop',['oga-tire-squeal']),
}
if __name__=='__main__':
    listing=OUT+'clips.json'
    if os.path.exists(listing):clips.update({k:v for k,v in json.load(open(listing,encoding='utf8')).items() if k in make})
    for n in (sys.argv[1:] or make):make[n](n)
    json.dump(dict(sorted(clips.items())),open(listing,'w',encoding='utf8'),indent=1)
    print(sum(os.path.getsize(OUT+f) for f in os.listdir(OUT))//1024,'KB in all')
