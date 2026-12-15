"""Recover only already licensed photo IDs from an earlier Leafora APK."""
import json, pathlib, re, sys, zipfile
root=pathlib.Path(__file__).resolve().parents[1]
assets=root/'app/src/main/assets'
catalog=json.loads((assets/'photo_catalog.js').read_text(encoding='utf-8').split('=',1)[1].strip().rstrip(';'))
out=assets/'photos';out.mkdir(exist_ok=True)
with zipfile.ZipFile(sys.argv[1]) as z:
    for f in z.infolist():
        match=re.fullmatch(r'assets/photos/(tea[0-9]{3})\.jpg',f.filename)
        if match and match[1] in catalog and f.file_size<2000000:
            (out/(match[1]+'.jpg')).write_bytes(z.read(f))
