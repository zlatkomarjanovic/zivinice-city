"""Procedural repeating façade bays for estimated buildings."""
from PIL import Image, ImageDraw
from pathlib import Path
import random
random.seed(99)
for typ,color in [('ivory','#efdfc8'),('apricot','#ecb58d'),('cream','#ead290'),('pink','#e1a89b'),('blue','#b4c8cb'),('hall','#dadfd9'),('workshop','#afb6b1'),('white','#f2efe6')]:
    img=Image.new('RGB',(512,512),color); d=ImageDraw.Draw(img,'RGBA')
    def rect(x,y,w,h,c):d.rectangle((x,y,x+w,y+h),fill=c)
    rect(0,0,512,9,(60,45,32,40))
    for y in range(10,55):rect(0,y,512,1,(30,31,20,55-y))
    for y in range(25000):
        x=random.randrange(512); yy=random.randrange(512); rect(x,yy,1,1,(11,8,6,random.randrange(16)))
    if typ=='workshop':
        for x in range(0,512,16):rect(x,0,3,512,(35,35,30,42))
    if typ in ('pink','blue','hall','white'):
        rect(0,475,512,26,(255,255,255,115));rect(0,501,512,11,'#938e85')
        rect(0,0,35,475,(255,255,255,120))
    if typ=='hall':rect(0,100,512,286,'#567682')
    w=420 if typ in ('workshop','hall') else 246 if typ!='pink' else 310
    h=110 if typ=='workshop' else 265
    x=(512-w)//2;y=109
    rect(x-12,y-12,w+24,h+24,(252,248,233,180));rect(x,y,w,h,'#434746')
    rect(x+6,y+10,w-12,h-15,'#ece9e2')
    for j in range(2):
        X=x+14+(w//2-3)*j
        for k in range(h-33):
            a=k/(h-33)
            c=[int(u*(1-a)+v*a) for u,v in zip((113,147,164),(33,48,60))]
            if a<.08:c=[int(b*.52) for b in c]
            rect(X,y+k+19,w//2-25,1,tuple(c))
        if typ not in ('hall','workshop'):
            for ii in range(27):rect(X+(w//2-26-ii if j else ii),y+20,1,h-37,(240,228,211,random.randrange(45,155)))
            rect(X,y+60,w//2-26,5,'#dbd9d2')
    rect(x-10,y+h,w+20,9,'#f5f0dc');rect(x-7,y+h+9,w+26,11,(41,30,28,100))
    if typ in ('blue','pink'):
        rect(x-45,301,w+90,10,'#555454')
        for i in range(x-45,x+w+45,15):rect(i,311,4,116,'#575b5a')
        rect(x-47,410,w+94,22,'#f8ebdb');rect(x-40,432,w+103,21,(46,36,23,100))
    img.save(Path('../Assets')/(typ+'.jpg'),quality=92)
from PIL import ImageFont
im=Image.new('RGB',(1536,256),'#f4f0df')
d=ImageDraw.Draw(im)
for text,y in [('AUTOBUSKA  STANICA',65),('Ž I V I N I C E',186)]:
    d.text((768,y),text,fill='#135363',font=ImageFont.truetype('arialbd.ttf',119),anchor='mm')
im.save('../Assets/stanica.jpg',quality=95)
# Glass storefront module with mullions, door pulls and reflections
from PIL import ImageDraw
img=Image.new('RGB',(512,512),'#557281')
d=ImageDraw.Draw(img,'RGBA')
for i in range(512):
    v=i/512
    d.line((0,i,512,i),fill=(int(94-60*v),int(132-82*v),int(157-103*v),255))
for x in range(0,512,90):
    y=210+random.randrange(-35,30)
    d.rectangle((x,y,x+90,408),fill=(29,36,34,100))
    for j in range(3):
        for k in range(2):d.rectangle((x+12+j*25,y+15+49*k,x+25+j*25,y+40+49*k),fill=(18,33,41,130))
for x in range(12,500,24):d.rectangle((x,362,x+18,432-random.randrange(32)),fill=(random.randint(40,130),88,71,105))
for x in range(-125,420,165):d.polygon([(x,0),(x+41,0),(x+269,490),(x+228,490)],fill=(210,232,239,21))
for x in (0,165,338,503):
    d.rectangle((x,0,x+9,512),fill='#293b42');d.line((x,0,x,511),fill='#c4cbcb',width=2)
for y in (0,98,473,501):d.rectangle((0,y,511,y+9),fill='#253840')
d.rectangle((310,251,316,334),fill='#e1dfcb');d.rectangle((29,42,144,46),fill='#f1ddac');d.rectangle((352,42,488,46),fill='#f1ddac')
img.save('../Assets/vitrine.jpg',quality=92)
