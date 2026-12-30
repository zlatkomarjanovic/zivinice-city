# Free field recordings from archive.org (Radio Aporee sound map), each into its
# own folder under ../Reference/Incoming/sound/. Only items whose own metadata
# says public domain, CC0 or CC BY are taken. Nothing from there is ever run.
#   python -I sound/fetch.py <archive id> ...
import json,os,re,sys,time,urllib.parse,urllib.request
sys.stdout.reconfigure(encoding='utf8')
root=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','Reference','Incoming','sound')
def get(u):
    return urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'sound-library-fetch/1.0'}),timeout=120)
for ident in sys.argv[1:]:
    folder=os.path.join(root,ident)
    if os.path.exists(os.path.join(folder,'source.json')): print('have',ident); continue
    try:
        m=json.load(get('https://archive.org/metadata/'+ident)); d=m['metadata']; lic=d.get('licenseurl','')
        if not re.search(r'publicdomain|/licenses/by/\d',lic): print('SKIP licence',ident,lic); continue
        files=[f for f in m['files'] if f['name'].lower().endswith(('.mp3','.ogg','.flac'))]
        files.sort(key=lambda f:(f.get('source')!='original',f['name'].endswith('.ogg'),int(f.get('size',0))))
        f=files[0]
        if int(f['size'])>60e6: print('SKIP size',ident,f['size']); continue
        url='https://archive.org/download/'+ident+'/'+urllib.parse.quote(f['name'])
        data=get(url).read(); os.makedirs(folder,exist_ok=True)
        name='audio.'+f['name'].rsplit('.',1)[1].lower()
        open(os.path.join(folder,name),'wb').write(data)
        json.dump({'id':ident,'page':'https://archive.org/details/'+ident,'file':url,'title':d.get('title'),'creator':d.get('creator'),'licence':lic,'date':d.get('date'),'fetched':time.strftime('%Y-%m-%d'),'length':f.get('length')},open(os.path.join(folder,'source.json'),'w',encoding='utf8'),ensure_ascii=False,indent=1)
        print('ok',ident,len(data)//1024,'KB',f.get('length'),'|',d.get('creator'),'|',lic,'|',d.get('title'))
    except Exception as e: print('FAIL',ident,e)
    time.sleep(.5)
