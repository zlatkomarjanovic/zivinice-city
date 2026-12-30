"""Single file local inspection sheet for the two private camera references."""
from pathlib import Path
from base64 import b64encode

root=Path(__file__).resolve().parents[1]
out=root/'Deliverables'
def uri(path):
    ext='jpeg' if path.suffix=='.jpg' else 'png'
    return 'data:image/'+ext+';base64,'+b64encode(path.read_bytes()).decode()
html="""<!doctype html><html lang="bs"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Živinice | Dron i Blender</title>
<style>
*{box-sizing:border-box}body{margin:0 auto;padding:4vh 3vw 3vh;max-width:1200px;background:#0f191c;color:#f6faf8;font:16px/1.5 system-ui}
header,nav,footer{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px}
h1{font-size:clamp(26px,4vw,48px);margin:0;letter-spacing:-.04em}small{font-weight:700;color:#cef586;letter-spacing:.15em}
p,footer{color:#b5c8ca}a{color:#dcffaa}button{padding:10px 22px;border-radius:30px;border:1px solid #4e6669;background:none;color:white;font:inherit;cursor:pointer}
[aria-pressed=true]{background:#dcff92;color:#10201c;border-color:transparent}
figure{position:relative;aspect-ratio:1080/608;overflow:hidden;border-radius:14px;margin:1rem 0;--cut:21%}
img,figure input{position:absolute;inset:0;width:100%;height:100%;margin:0}
img+img{clip-path:inset(0 calc(100% - var(--cut)) 0 0)}
figure:after{position:absolute;left:var(--cut);top:0;bottom:0;content:"";width:2px;background:#fff;pointer-events:none;box-shadow:0 0 6px #001}
figure input{opacity:0;cursor:ew-resize}figure:focus-within{outline:2px solid #cefa97;outline-offset:4px}
b{position:absolute;bottom:10px;background:#10201ccc;font-size:13px;padding:6px 14px;border-radius:17px;pointer-events:none}
b:first-of-type{left:10px}b+b{right:10px}#bar{width:100%;accent-color:#dcff92}
footer{font-size:14px;margin-top:1em}strong{font-weight:600}
</style>
<header><div><small>ŽIVINICE / KONJUH</small><h1>Živinička kugla</h1></div>
<nav><button aria-pressed="true">10:28</button><button aria-pressed="false">10:22</button></nav></header>
<p>Povuci liniju preko vodotornja i uporedi snimak drona s prikazom iz Blendera. Ugao i visina kamere su procijenjeni.</p>
<figure><img id="model" alt="Blender prikaz"><img id="drone" alt="Snimak drona"><b>Dron</b><b>Blender</b><input type="range" aria-label="Položaj razdjelnika" value="21"></figure>
<input type="range" id="bar" aria-label="Udio snimka" value="21">
<footer><span>Izvor / <a href="https://www.youtube.com/watch?v=6q61ptRxYKU&t=628s">Zlatko Marjanović</a></span><strong>3D model / 0.4.0</strong></footer>
<p>Obrati pažnju na okomite spojeve rezervoara, sedam krovova uz fabriku i razmak do hale. Većina fasada i visina u pozadini i raspored drveća ostaju procjene.</p>
<script>
const frames=["""
for t in (628,622):
    html+='["'+uri(out/('Fit%d.png'%t))+'","'+uri(root/'Assets'/('d-%d.jpg'%t))+'"],'
html+="""];const buttons=document.querySelectorAll('button'),ranges=document.querySelectorAll('input')
function set(i){
 document.getElementById('model').src=frames[i][0]
 document.getElementById('drone').src=frames[i][1]
 buttons.forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
 document.querySelector('a').href='https://www.youtube.com/watch?v=6q61ptRxYKU&t='+(i===0?628:622)+'s'
}
ranges.forEach(r=>r.oninput=()=>{
 ranges.forEach(a=>a.value=r.value)
 document.querySelector('figure').style.setProperty('--cut',r.value+'%')
})
buttons.forEach((b,i)=>b.onclick=()=>set(i));set(0)
</script></html>"""
(out/'Poredjenje.html').write_text(html,encoding='utf8')
