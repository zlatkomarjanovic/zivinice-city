"""Extract per-frame luminance, sharpness and motion for a constant rate silent reference.
Usage: python measure-walk.py preview.mp4 metrics.csv [--gpu]
Requires NumPy and FFmpeg on PATH. Metrics use downscaled luma only.
"""
import csv, json, subprocess, sys
from fractions import Fraction
from pathlib import Path
import numpy as np

def scan(source, target, gpu=False):
    info = json.loads(subprocess.check_output(['ffprobe','-v','error','-select_streams','v:0','-show_entries','stream=avg_frame_rate','-of','json',source]))
    rate = float(Fraction(info['streams'][0]['avg_frame_rate']))
    stamps=subprocess.check_output(['ffprobe','-v','error','-select_streams','v:0','-show_entries','packet=pts_time','-of','csv=p=0',source],text=True)
    times=sorted(float(x) for x in stamps.splitlines() if x)
    width,height = 160,90
    options = ['-c:v','vp9_cuvid','-resize','640x360'] if gpu else []
    cmd = ['ffmpeg','-loglevel','error',*options,'-i',source,'-map','0:v:0','-an','-sn','-vf',('hwdownload,format=nv12,' if gpu else '')+'scale=160:90:flags=area,format=gray,setpts=N','-fps_mode','passthrough','-f','rawvideo','pipe:1']
    n=0
    with subprocess.Popen(cmd,stdout=subprocess.PIPE) as decoder, Path(target).open('w',newline='') as output:
        writer=csv.writer(output)
        writer.writerow(['frame','t_s','luma','mean_abs_delta','edge_energy','detail_motion_score'])
        last=None
        while True:
            data=decoder.stdout.read(width*height*96)
            if not data: break
            frames=np.frombuffer(data,dtype='uint8').reshape(-1,height,width).astype(np.int16)
            means=frames.mean(axis=(1,2))
            delta=np.abs(np.diff(frames,axis=0,prepend=last if last is not None else frames[:1])).mean(axis=(1,2))
            last=frames[-1:].copy()
            edges=np.abs(np.diff(frames,n=2,axis=2)).mean(axis=(1,2))
            for light,motion,detail in zip(means,delta,edges):
                writer.writerow([n,round(times[n],5),round(float(light),3),round(float(motion),4),round(float(detail),4),round(float(detail/(motion+2)**.35),4)])
                n+=1
        if decoder.wait(): raise RuntimeError('Video decode failed')
    if n!=len(times): raise RuntimeError('Incomplete frame scan')
    print(n,'frames. Last timestamp',times[-1],'nominal rate',rate)

if __name__=='__main__':
    scan(sys.argv[1],sys.argv[2],'--gpu' in sys.argv)
