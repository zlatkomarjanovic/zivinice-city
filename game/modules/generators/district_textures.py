"""Generate a single original signage atlas, with no external images embedded."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import os

FONT = Path(os.environ.get("WINDIR","C:/Windows"))/"Fonts"/"arialbd.ttf"
# Ordered from the top of the sheet. Text follows historic facade photographs.
rows = [
    ("Bingo", "145045", "fcfdf8"), ("LC WAIKIKI", "175448", "96b7ff"),
    ("dm", "fffff4", "23336a"), ("D  DEICHMANN", "008458", "ffffff"),
    ("ULAZ U GARAŽU", "1d2224", "fffbf5"), ("JYSK", "203976", "ffffff"),
    ("ZLATARA  ENA", "201c23", "ecd073"), ("SKYTEC", "22282d", "5bbbee"),
    ("APOTEKA", "f4eee5", "c83249"), ("PEKARA", "fff5de", "be313e"),
    ('AUTO ŠKOLA  "ASTOR"', "fff6ee", "b52636"), ("OPTIKA", "fff7ec", "28343b"),
    ("BKC", "28303a", "f9f7e8"), ("BOSANSKI KULTURNI CENTAR ŽIVINICE", "28303a", "fff7e5"),
    ("SPORTSKA DVORANA", "37455a", "fff7ed"), ("ŽIVINICE", "37455a", "fff7ed"),
]
atlas = Image.new("RGB",(1024,2048))
for row,(label,bg,fg) in enumerate(rows):
    font = ImageFont.truetype(str(FONT),210)
    x,y,r,b=font.getbbox(label)
    strip=Image.new("RGB",(r-x+24,b-y+20),"#"+bg)
    ImageDraw.Draw(strip).text((12-x,10-y),label,font=font,fill="#"+fg)
    atlas.paste(strip.resize((1024,128),Image.Resampling.LANCZOS),(0,row*128))
atlas.save(Path(__file__).resolve().parents[1]/"Assets"/"district.jpg",subsampling=0,quality=92)
