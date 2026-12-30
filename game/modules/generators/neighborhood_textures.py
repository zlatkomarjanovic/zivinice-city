"""Reproducible plaster, tile, brick and fenestration textures for neighborhood.py."""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
import random
out=Path(__file__).resolve().parents[1]/'Assets'
rand=random.Random(24)
rng=np.random.default_rng(24)
def grit(size):
    arr=rng.normal(size=(size,size)).astype('float32')
    return np.asarray(Image.fromarray(arr).resize((512,512),Image.Resampling.BICUBIC))
def finish(key,c,s):
    rgb=np.clip(np.array(c)+s[...,None],0,255).astype('uint8')
    Image.fromarray(rgb).save(out/(key+'.jpg'),quality=88)
y,x=np.mgrid[0:512,0:512]
finish('kuca_stucco',(239,237,232),grit(8)*1.4+grit(128)*2+grit(512)*6)
row=y//32
col=(x+row*32)%512
s=rng.normal(size=(16,8))[row,col//64]*9+grit(512)*7+grit(19)*3
s+=35*((col%64<3)|(y%32<3))-27*((col%64==3)|(y%32==3))
finish('kuca_brick',(177,97,64),s)
row=y//64
u=x%32/32
v=y%64/64
s=rng.normal(size=(8,16))[row,x//32]*8+grit(512)*4+grit(58)*3
s+=15*np.cos(u*2*np.pi)-33*(u<.045)-51*np.exp(-v*10)+14*(v>.94)
finish('kuca_tile',(174,91,58),s)

# Eight paired casements and exterior door/garage variations in a single atlas.
im=Image.new('RGB',(1536,2048),'#483f35')
draw=ImageDraw.Draw(im,'RGBA')
for index in range(12):
    ox,oy=(index%3)*512,(index//3)*512
    def rect(x,y,w,h,c):
        draw.rectangle((ox+x,oy+y,ox+x+w-1,oy+y+h-1),fill=c)
    frame=['#e5e3d9','#e4dccb','#734739','#f6ecdf','#754635','#ece6d6'][index%6]
    rect(3,4,506,504,frame)
    rect(16,20,480,478,'#4d4339')
    if index<9:
        for a in range(2):
            l=19+a*240
            rect(l,24,233,469,frame)
            rect(l+14,39,205,438,'#353531')
            for yy in range(428):
                f=yy/428
                rect(l+18,44+yy,197,1,tuple(int(a*(1-f)+b*f) for a,b in zip((99,130,147),(31,41,44))))
            for j in range(5):
                x0=l+18+40*j
                yy=rand.randint(205,300)
                rect(x0,yy,37,398-yy,(22,24,19,65))
            for j in range(62):
                x0=l+18+j if a==0 else l+214-j
                rect(x0,45,1,426,(255,227,193,int(76+32*np.sin(j*.38))))
            for j in range(52):
                rect(l+18+j,44,197-j,1,(11,15,22,52-j))
            if index in (0,4,6,7):rect(l+3,143,225,11,frame)
            n=[0,12,0,24,5,0,1,3,0][index]+a
            for j in range(n):
                rect(l+18,44+j*13,197,11,'#c5bdac')
                rect(l+18,44+j*13,197,2,'#e4dfd3')
            rect(l+31+164*(1-a),250,6,35,'#f1e5cd')
        if index in [6,7,8]:
            rect(29,135,454,8,frame)
            rect(221,253,32,6,'#d0b698')
    elif index in (9,10):
        frame=['#85553b','#c1905c'][index-9]
        rect(21,22,470,470,frame)
        for j in range(8):
            rect(29+56*j,23,5,469,(43,25,12,48))
        for j in range(3):
            rect(69+131*j,46,113,194,'#422f21')
            for yy in range(183):
                rect(76+131*j,50+yy,99,1,(90-yy//4,119-yy//3,135-yy//3))
            rect(69+131*j,275,113,176,'#634631')
            rect(76+131*j,279,101,167,frame)
        rect(434,250,23,44,'#483d32')
        rect(371,254,77,7,'#ebd3a6')
    else:
        for j in range(19):
            rect(18,22+25*j,476,24,'#bdb4a6')
            rect(19,22+25*j,475,3,'#e4dfd3')
        rect(248,315,64,7,'#53463b')
im.save(out/'kuca_joinery.jpg',quality=91)
