"""Original procedural finishes and typesetting for centre.py. Run with Source/.venv."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import numpy as np

dest=Path(__file__).resolve().parents[1]/'Assets'
rng=np.random.default_rng(8043)
def grain(w,h):
    raw=rng.normal(size=(h,w)).astype('float32')
    return np.asarray(Image.fromarray(raw).resize((512,512),Image.Resampling.BICUBIC))
def finish(name,color,variance):
    values=np.clip(np.asarray(color)+variance[...,None],0,255).astype('uint8')
    Image.fromarray(values).save(dest/(name+'.jpg'),quality=90)

y,x=np.mgrid[0:512,0:512]/512
seam=(x*8)%1
var=grain(9,3)*6+grain(65,5)*5+grain(240,12)*4+grain(512,512)*4
var+=8*np.cos(seam*np.pi)-22*(seam<.05)+14*((seam>.05)&(seam<.08))-27*y**4
finish('centre_copper',(121,161,148),var)
var=grain(15,5)*6+grain(150,13)*4+grain(512,512)*9
var-=35*np.abs(2*y-1)**7+18*(x<.01)
finish('centre_concrete',(165,163,148),var)

# Frontage colors and exact typesetting are estimates. No logos or photo crops.
panels=[
    ('P A R L A M E N T','#135348','#fcf9dc'),
    ('B U T I K    A M R A','#faf6ed','#604644'),
    ('I N T I M O    2','#352e32','#fae0cb'),
    ('Sema.CH','#114674','#ffffff'),
    ('CENTAR ZA BIZNIS','#e7edf1','#163a64'),
    ('ISLAMSKI CENTAR   ŽIVINICE','#184f43','#faeed8'),
    ('LILIUM  MODEST','#e9daca','#352f28'),
    ('OSLOBOĐENJA','#205999','#faf9fc'),
]
img=Image.new('RGB',(1024,1024))
draw=ImageDraw.Draw(img)
for i,(title,bg,fg) in enumerate(panels):
    draw.rectangle((0,i*128,1023,i*128+127),fill=bg)
    for size in range(90,31,-1):
        font=ImageFont.truetype('arialbd.ttf',size)
        if draw.textlength(title,font=font)<956:break
    draw.text((512,64+i*128),title,font=font,fill=fg,anchor='mm')
img.save(dest/'centre_panels.jpg',quality=95,subsampling=0)
