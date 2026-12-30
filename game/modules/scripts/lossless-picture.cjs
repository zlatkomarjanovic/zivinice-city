// A PNG as lossless WebP: the same pixels, a third less to download, and without the notes
// that the drawing program left in it (paths, dates). null when nothing is won or when this
// computer has no Pillow, then the PNG goes out as before.
const fs=require('node:fs'),{createHash}=require('node:crypto'),{execFileSync}=require('node:child_process')
const dir=__dirname+'/.venv/webp/',python=__dirname+'/.venv/Scripts/python.exe'
const code=`import io,sys
from PIL import Image
b=sys.stdin.buffer.read();im=Image.open(io.BytesIO(b));raw=b
if im.format!='PNG' or im.mode not in ('RGB','RGBA') or 'transparency' in im.info or 'gamma' in im.info or 'icc_profile' in im.info: sys.exit(3)
o=io.BytesIO();im.save(o,'WEBP',lossless=True,quality=100,method=6,exact=True,exif=b'')
if Image.open(io.BytesIO(o.getvalue())).convert(im.mode).tobytes()!=im.tobytes(): sys.exit(4)
sys.stdout.buffer.write(o.getvalue())`
const isPng=b=>b.length>8&&b.readUInt32BE(0)===0x89504e47
module.exports=function webp(png){
 if(!isPng(png))return null
 const file=dir+createHash('sha256').update(png).digest('hex').slice(0,24)+'.webp'
 if(!fs.existsSync(file)){
  let out;try{out=execFileSync(python,['-c',code],{input:png,maxBuffer:1<<28,stdio:['pipe','pipe','ignore']})}catch(e){if(e.status!==3)console.warn('PNG kept, no lossless WebP: '+String(e.message).split('\n')[0].slice(0,160));return null}
  if(out.length<16)return null
  fs.mkdirSync(dir,{recursive:true});const tmp=file+'.'+process.pid;fs.writeFileSync(tmp,out);fs.renameSync(tmp,file)
 }
 const small=fs.readFileSync(file);return small.length<png.length*.97?small:null
}
