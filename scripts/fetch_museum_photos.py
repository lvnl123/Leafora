"""Bundle The Met OA photos only after API confirms public-domain status."""
import io, json, pathlib, urllib.request, urllib.parse
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageOps

ASSETS=pathlib.Path(__file__).resolve().parents[1]/'app/src/main/assets'
OUT=ASSETS/'museum_photos'
OUT.mkdir(exist_ok=True)
OBJECTS={'jian':48117,'yixing':42323,'raku':62898,'seto':48115,'worcester-pot':198459,'worcester-caddy':198461}

def download(url,limit):
    req=urllib.request.Request(url,headers={'User-Agent':'Leafora (https://github.com/lvnl123/Leafora; offline museum reference)'})
    with urllib.request.urlopen(req,timeout=15) as f:
        raw=f.read(limit+1)
        if len(raw)>limit: raise ValueError('response too large')
        return raw

def photo(item):
    key,num=item
    dest=OUT/(key+'.jpg')
    try:
        data=json.loads(download(f'https://collectionapi.metmuseum.org/public/collection/v1/objects/{num}',1000000))
        url=data.get('primaryImageSmall') or data.get('primaryImage')
        if data.get('objectID')!=num or data.get('isPublicDomain') is not True or not url: raise ValueError('No verified OA photo')
        parsed=urllib.parse.urlparse(url)
        if parsed.scheme!='https' or parsed.hostname!='images.metmuseum.org': raise ValueError('Unexpected image host')
        raw=download(url,12*1024*1024)
        with Image.open(io.BytesIO(raw)) as im:
            im=ImageOps.exif_transpose(im).convert('RGB')
            im.thumbnail((900,900))
            im.save(dest,'JPEG',quality=86,optimize=True)
        return key,{'id':num,'credit':str(data.get('creditLine',''))[:350]}
    except Exception as e:
        if dest.exists(): dest.unlink()
        print(f'Museum photo skipped {key}: {e}',flush=True)
        return None

with ThreadPoolExecutor(max_workers=3) as pool:
    photos=dict(r for r in pool.map(photo,OBJECTS.items()) if r)
(ASSETS/'museum_photo_available.js').write_text('const MUSEUM_PHOTOS = '+json.dumps(photos,ensure_ascii=False)+';\n',encoding='utf-8')
print(f'Bundled museum photos: {len(photos)}/{len(OBJECTS)}',flush=True)
