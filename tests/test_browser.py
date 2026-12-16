from pathlib import Path
from playwright.sync_api import sync_playwright
import json
ROOT=Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':390,'height':844})
    errors=[]
    page.set_default_timeout(3500)
    page.on('pageerror',lambda e: errors.append(str(e)))
    assets=ROOT/'app/src/main/assets'
    html=(assets/'index.html').read_text().replace('<link rel="stylesheet" href="style.css">','<style>'+ (assets/'style.css').read_text()+'</style>').replace('<script src="data.js"></script>','<script>'+ (assets/'data.js').read_text()+'</script>').replace('<script src="app.js"></script>','<script>'+ (assets/'app.js').read_text()+'</script>')
    for script in ('photo_catalog.js','photo_available.js','personal_wiki.js','wiki_plus.js','wiki_atlas.js','wiki_pro.js','brew_smart.js','brew_links.js','brew_lab.js','visual_picker.js'):
        html=html.replace('<script src="'+script+'"></script>','<script>'+ (assets/script).read_text()+'</script>')
    # Test DOM and application logic on about:blank with a storage adapter, because
    # the execution environment blocks normal browser navigation by policy.
    page.evaluate("""() => { let m={}; Object.defineProperty(window,'localStorage',{value:{getItem:k=>m[k]??null,setItem:(k,v)=>m[k]=String(v),removeItem:k=>delete m[k]}}); }""")
    page.set_content(html)
    page.wait_for_selector('h1')
    def action(name,arg=None):
        print(name,arg,flush=True)
        if name=='go' and arg and arg.startswith('me:') and not page.locator(f'[data-action="go"][data-arg="{arg}"]').filter(visible=True).count():
            page.locator('nav [data-arg="me"]').click()
        sel=f'[data-action="{name}"]'+(f'[data-arg="{arg}"]' if arg is not None else '')
        page.locator(sel).filter(visible=True).first.click()
    def field(name,value):page.locator(f'#f_{name}').fill(str(value))
    def submit():page.locator('#dataForm button[type="submit"]').click()
    def store():return page.evaluate('JSON.parse(localStorage.getItem("teanotes.v1"))')
    action('go','wiki');page.locator('#wikiSearch').fill('龙井');assert page.locator('#teaList .card').count()==1
    action('tea','tea001');action('favorite','tea001');action('addInventory','tea001');field('initial',100);field('remaining',100);submit()
    assert store()['inventory'][0]['remaining']==100
    inv=store()['inventory'][0]['id'];action('invbrew',inv);field('grams',3);field('water',150);field('times','1,1');submit()
    s=store()['sessions'][0]['id'];action('timer',s);page.wait_for_timeout(1300);assert store()['sessions'][0]['status']=='done';action('timer',s);page.locator('#f_score').select_option('4');submit();assert store()['sessions'][0]['index']==1
    action('timer',s);page.wait_for_timeout(1300);action('timer',s);submit();assert store()['sessions'][0]['status']=='complete';action('finish',s);page.locator('#f_score').select_option('5');field('note','清香回甘');submit()
    data=store();assert len(data['logs'])==1 and data['inventory'][0]['remaining']==97 and len(data['logs'][0]['rounds'])==2 and not data['sessions']
    lid=data['logs'][0]['id'];action('log',lid);action('editLog',lid);field('d0',8);page.locator('[name="fl0"]').check();submit();assert store()['logs'][0]['dimensions']['香气']==8
    action('go','me:stats');assert page.get_by_text('累计冲泡水量',exact=True).count()==1
    action('go','me:experiments');action('experimentForm');submit();assert len(store()['experiments'])==1
    action('go','me:gear');action('collectionForm','gear');field('name','白瓷盖碗');submit();assert store()['gear'][0]['ml']==110
    action('go','me:water');action('collectionForm','water');field('name','纯净水');submit();assert len(store()['water'])==1
    action('go','me:recipes');action('recipeForm');field('name','测试配方');submit();assert len(store()['recipes'])==1
    action('go','me:settings');action('theme','dark');assert 'theme-dark' in page.locator('body').get_attribute('class')
    backup=store();action('restore');field('json',json.dumps(backup,ensure_ascii=False));submit();assert len(store()['logs'])==1
    assert store()['inventory'][0]['remaining']==97
    action('go','brew');action('newbrew');page.locator('#f_teaId').select_option('tea026');assert page.locator('#f_mode').input_value()=='gongfu';page.locator('#f_mode').select_option('cold');assert page.locator('#f_water').input_value()=='500';assert page.locator('#f_times').input_value()=='21600';action('close')
    action('go','home');action('go','me:settings');action('theme','jade');action('go','home');page.screenshot(path='/tmp/teanotes-home.png',full_page=True)
    assert not errors, errors
    print('PASS: encyclopedia, favorite, inventory, multi-infusion timer, automatic deduction, tasting, statistics, experiments, gear, water, recipes, themes, restore, profile recalculation. No browser page errors.')
    browser.close()
