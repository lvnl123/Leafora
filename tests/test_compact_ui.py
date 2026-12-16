from pathlib import Path
import shutil
from playwright.sync_api import sync_playwright

assets=Path(__file__).resolve().parents[1]/'app/src/main/assets'
html=(assets/'index.html').read_text(encoding='utf-8')
html=html.replace('<link rel="stylesheet" href="style.css">','<style>'+(assets/'style.css').read_text(encoding='utf-8')+'</style>')
for name in ('data.js','photo_catalog.js','photo_available.js','personal_wiki.js','wiki_plus.js','wiki_atlas.js','wiki_pro.js','app.js'):
    html=html.replace('<script src="'+name+'"></script>','<script>'+(assets/name).read_text(encoding='utf-8')+'</script>')
with sync_playwright() as pw:
    executable=shutil.which('google-chrome') or shutil.which('chromium')
    options={'args':['--no-sandbox']}
    if executable: options['executable_path']=executable
    browser=pw.chromium.launch(**options)
    for width in (320,390,430):
        page=browser.new_page(viewport={'width':width,'height':844})
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('dialog',lambda d:d.accept())
        page.evaluate("""() => { let m={}; Object.defineProperty(window,'localStorage',{value:{getItem:k=>m[k]??null,setItem:(k,v)=>m[k]=String(v),removeItem:k=>delete m[k]}}); }""")
        page.set_content(html)
        page.locator('nav [data-arg="wiki"]').click()
        first=page.locator('#teaList .card').first
        first.wait_for()
        assert first.bounding_box()['y']<600, 'first tea card below the usable viewport'
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1'), 'horizontal overflow'
        assert page.locator('#main [data-action="wikiImport"]').count()==1
        assert page.locator('#main [data-action="wikiNew"]').count()==1
        page.locator('[data-action="wikiTools"]').click()
        assert page.locator('#dialog').evaluate('(d)=>d.open')
        assert page.locator('#dialogTitle').inner_text()=='百科工具'
        assert page.locator('#dialog .wiki-tool-section').count()==2
        assert page.locator('#dialog .wiki-tool-card').count()==9
        assert page.locator('#dialog [data-action="wikiImport"]').count()==0
        assert page.locator('#dialogBody').evaluate('(el)=>el.scrollWidth <= el.clientWidth+1')
        page.locator('#dialog [data-action="proTerms"]').click()
        header_y=page.locator('.dialog-top').bounding_box()['y']
        page.locator('#dialogBody').evaluate('(el)=>el.scrollTop=el.scrollHeight')
        assert abs(page.locator('.dialog-top').bounding_box()['y']-header_y)<1, 'dialog header scrolled'
        page.locator('#dialog [data-action="dialogDismiss"]').click()
        page.locator('[data-action="wikiTools"]').click()
        page.mouse.click(1,422)
        assert not page.locator('#dialog').evaluate('(d)=>d.open'), 'ordinary dialog backdrop did not close'
        page.locator('#main [data-action="wikiNew"]').click()
        page.locator('#f_name').fill('未保存测试')
        page.mouse.click(1,422)
        assert page.locator('#dialog').evaluate('(d)=>d.open'), 'dirty form accidentally dismissed'
        page.locator('#dialog [data-action="dialogDismiss"]').click()
        assert not page.locator('#dialog').evaluate('(d)=>d.open')
        page.locator('[data-action="proFilters"]').click()
        assert page.locator('#dialog #f_scope').count()==1
        page.locator('#dialog [data-action="dialogDismiss"]').click()
        assert not errors, errors
        print(f'PASS {width}px: compact list, no horizontal overflow, backdrop, dirty form, filters',flush=True)
        page.close()
    browser.close()
