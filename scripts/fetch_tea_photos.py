"""Fetch only individually licensed Commons photos; resize for offline APK."""
import hashlib, io, json, pathlib, re, time, urllib.request, urllib.parse
from PIL import Image, ImageOps
root=pathlib.Path(__file__).resolve().parents[1]
assets=root/'app/src/main/assets'
catalog=json.loads((assets/'photo_catalog.js').read_text(encoding='utf-8').split('=',1)[1].strip().rstrip(';'))
out=assets/'photos';out.mkdir(exist_ok=True)
ok=[]
for tea_id, entry in catalog.items():
    name=entry[0]; digest=hashlib.md5(name.encode()).hexdigest()
    url='https://upload.wikimedia.org/wikipedia/commons/'+digest[0]+'/'+digest[:2]+'/'+urllib.parse.quote(name)
    dest=out/(tea_id+'.jpg')
    for attempt in range(3):
        try:
            req=urllib.request.Request(url,headers={'User-Agent':'Leafora/0.3.1 (https://github.com/lvnl123/Leafora; offline tea reference photos)'})
            with urllib.request.urlopen(req,timeout=20) as response:
                raw=response.read(15*1024*1024+1)
            if len(raw)>15*1024*1024: raise ValueError('image too large')
            with Image.open(io.BytesIO(raw)) as im:
                im=ImageOps.exif_transpose(im).convert('RGB')
                im.thumbnail((900,900))
                im.save(dest,'JPEG',quality=85,optimize=True)
            ok.append(tea_id)
            print('Bundled photo:',tea_id,name,flush=True)
            break
        except Exception as exc:
            print('Photo fetch attempt failed:',tea_id,str(exc),flush=True)
            if attempt<2: time.sleep(2**attempt)
    if tea_id not in ok and dest.exists(): dest.unlink()
(out/'manifest.json').write_text(json.dumps(ok),encoding='utf-8')
(assets/'photo_available.js').write_text('const TEA_PHOTO_AVAILABLE = '+json.dumps(ok)+';\n',encoding='utf-8')
print(f'::notice::Bundled {len(ok)}/{len(catalog)} licensed tea photos')
if len(ok)<len(catalog): print('::warning::Some photos are unavailable; the app will label them as missing.')
