"""Run against a booted Android emulator and the actual debug APK."""
import base64
import json
import sys
import re
import shlex
import sqlite3
import subprocess
import tempfile
import time
import urllib.request
import xml.etree.ElementTree as ET

import websocket


def adb(*args):
    return subprocess.check_output(['adb', *args], text=True).strip()


def until(fn, seconds=35):
    end = time.monotonic() + seconds
    error = None
    while time.monotonic() < end:
        try:
            result = fn()
            if result:
                return result
        except Exception as e:
            error = e
        time.sleep(.5)
    raise AssertionError(f'Timed out: {error}')


adb('shell','wm','size','1080x1920')
adb('shell','wm','density','320')
adb('install', '-r', sys.argv[1])
if len(sys.argv) > 2:
    adb('install', '-r', sys.argv[2])
    widget_test=adb('shell','am','instrument','-w','-r','com.teanotes.app.test/com.teanotes.app.WidgetRenderingInstrumentation')
    print(widget_test,flush=True)
    assert 'PASS widget rendering' in widget_test and 'INSTRUMENTATION_CODE: -1' in widget_test, widget_test
# Supply a version-one database to verify that upgrading preserves the old snapshot.
with tempfile.TemporaryDirectory() as directory:
    old_db=directory+'/leafora-personal.db'
    with sqlite3.connect(old_db) as connection:
        connection.execute('PRAGMA user_version=1')
        connection.execute('CREATE TABLE personal_state (id INTEGER PRIMARY KEY CHECK(id=1), payload TEXT NOT NULL)')
        connection.execute('INSERT INTO personal_state VALUES (1, ?)', (json.dumps({
            'version':1,'inventory':[],'sessions':[],'logs':[],
            'wiki':{'custom':[{'id':'custom-legacy','name':'旧库迁移茶','category':'绿茶','teaType':'绿茶',
                              'temp':80,'seconds':120}],'edits':{},'hidden':[]}
        },ensure_ascii=False),))
    adb('push',old_db,'/data/local/tmp/leafora-test-legacy.db')
    adb('shell','run-as com.teanotes.app sh -c '+shlex.quote(
        'mkdir -p databases && cp /data/local/tmp/leafora-test-legacy.db databases/leafora-personal.db'))
adb('shell', 'am', 'start', '-W', '-n', 'com.teanotes.app/.MainActivity')
pid = until(lambda: adb('shell', 'pidof', 'com.teanotes.app').split()[0])
port = adb('forward', 'tcp:0', 'localabstract:webview_devtools_remote_' + pid)


def target():
    with urllib.request.urlopen(f'http://127.0.0.1:{port}/json', timeout=3) as f:
        return next((x['webSocketDebuggerUrl'] for x in json.load(f) if x.get('type') == 'page'), None)


ws = websocket.create_connection(until(target), timeout=10, suppress_origin=True)
request = 0


def js(expression):
    global request
    request += 1
    ws.send(json.dumps({'id': request, 'method': 'Runtime.evaluate', 'params': {'expression': expression, 'returnByValue': True}}))
    while True:
        response = json.loads(ws.recv())
        if response.get('id') == request:
            result = response['result']
            if 'exceptionDetails' in result:
                raise AssertionError(result['exceptionDetails'])
            return result['result'].get('value')


def wait_for_ai_answer(seconds):
    def snapshot():
        return js("""(() => {
            const status = JSON.parse(TeaAndroid.aiStatus());
            return {busy: status.busy, error: status.error, warm: status.warm,
                    loads: status.modelLoads, stage: status.inferenceStage, firstTokenMs: status.firstTokenMs,
                    freeMemory: status.memory, totalMemory: status.memoryTotal,
                    pending: Boolean(aiRequest), reply: aiMessages().at(-1)};
        })()""")

    try:
        def finished():
            state = snapshot()
            return state if not state['pending'] and not state['busy'] else None
        state = until(finished, seconds=seconds)
    except AssertionError as exc:
        raise AssertionError(f'Local AI did not finish: {snapshot()}') from exc
    assert not state['error'], state
    assert state['warm'] and state['reply']['role'] == 'assistant', state
    assert state['reply']['content'].strip() and '�' not in state['reply']['content'], state
    assert state['firstTokenMs'] > 0, state
    print('Local AI completed:', {k:state[k] for k in ('loads','firstTokenMs','freeMemory','totalMemory')},flush=True)
    return state


def tap_text(text, *, exact=False):
    adb('shell', 'uiautomator', 'dump', '/sdcard/leafora-smoke.xml')
    root = ET.fromstring(adb('shell', 'cat', '/sdcard/leafora-smoke.xml'))
    for node in root.iter('node'):
        label = node.get('text') or ''
        description = node.get('content-desc') or ''
        matches = text == label if exact else text in label or text in description
        if matches and node.get('enabled') == 'true':
            x1, y1, x2, y2 = map(int, re.findall(r'\d+', node.get('bounds', '')))
            if x2 > x1 and y2 > y1:
                adb('shell', 'input', 'tap', str((x1+x2)//2), str((y1+y2)//2))
                return True
    # The default emulator is only 320x640 dp; the Compose LazyColumn may
    # not compose the feature's button until it has scrolled into view.
    size=adb('shell','wm','size')
    w,h=map(int,re.findall(r'(\d+)x(\d+)',size)[-1])
    adb('shell','input','swipe',str(w//2),str(int(h*.76)),str(w//2),str(int(h*.42)),'400')
    return False


try:
    until(lambda: js("typeof nativeShellEnabled==='function' && nativeShellEnabled() && page==='home'"))
    assert js("teaBy('custom-legacy')?.name==='旧库迁移茶'")
    greeting=js("dailyGreeting().text")
    assert greeting and js("nativeShellModel().greeting") == greeting
    adb('shell','uiautomator','dump','/sdcard/leafora-smoke.xml')
    home=ET.fromstring(adb('shell','cat','/sdcard/leafora-smoke.xml'))
    assert any(node.get('text')==greeting for node in home.iter('node')), 'Daily greeting missing from the native home'
    print('PASS Android daily greeting under the home date', flush=True)
    assert js("""(() => {
        go('wiki');query='信阳毛尖';render();return hasPackPhoto('tea006');
    })()"""), 'The Xinyang Maojian photo must be packaged before release'
    until(lambda: js("""(() => {
        const img=document.querySelector('#teaList img[src="photos/tea006.jpg"]');
        return img && img.complete && img.naturalWidth>0;
    })()"""))
    assert js("""(() => {
        query='庐山云雾';render();
        const card=document.querySelector('#teaList .card');
        const accurate=card?.innerText.includes('暂无实拍')&&!card.querySelector('img');
        query='';go('home');return accurate;
    })()"""), 'An encyclopedia card without a source must not show another tea photo'
    print('PASS Android exact photo and no cross-tea fallback in encyclopedia', flush=True)
    assert js("""(() => {
        go('wiki');query='Tân Cương';render();
        const match=matchedTeas().find(t=>t.name==='新岗绿茶');
        if(!match)return false;
        query='宇治抹茶';render();
        const matcha=matchedTeas().find(t=>t.name==='宇治抹茶');
        if(!matcha)return false;
        newBrew(matcha.id);
        const correct=$('f_mode').value==='matcha'&&$('f_water').value==='70';
        closeDialog();query='';go('home');
        return correct;
    })()""")
    print('PASS Android new encyclopedia bilingual search and matcha brew defaults', flush=True)
    until(lambda: tap_text('开始冲泡'))
    until(lambda: js("""(() => {
        const d=$('dialog'),r=d.getBoundingClientRect(),h=$('dialogTitle').getBoundingClientRect(),b=$('dialogBody').getBoundingClientRect();
        return d.open && $('dialogTitle').textContent==='新建茶席' && r.height>150 && h.height>12 && b.height>80
            && r.bottom<=innerHeight+2 && r.right<=innerWidth+2 && $('dialogBody').scrollWidth<=$('dialogBody').clientWidth+1;
    })()"""))
    print('PASS Android native home tap reveals usable WebView form', flush=True)
    adb('shell', 'input', 'keyevent', '4')
    until(lambda: js("!$('dialog').open && page==='home'"))
    until(lambda: tap_text('开始冲泡'))
    until(lambda: js("$('dialog').open && $('dialogBody').clientHeight>80"))
    assert js("""(() => {$('f_times').value='3';$('dataForm').requestSubmit();return true})()""")
    until(lambda: js("page==='brew' && !$('dialog').open && db.sessions.length===1"))
    adb('shell', 'input', 'keyevent', '4')
    until(lambda: js("page==='home'"))
    # Reload from the actual SQLite state, not from an injected fake bridge.
    adb('shell', 'am', 'force-stop', 'com.teanotes.app')
    adb('shell', 'am', 'start', '-W', '-n', 'com.teanotes.app/.MainActivity')
    ws.close()
    adb('forward', '--remove', 'tcp:'+port)
    pid = until(lambda: adb('shell', 'pidof', 'com.teanotes.app').split()[0])
    port = adb('forward', 'tcp:0', 'localabstract:webview_devtools_remote_'+pid)
    ws = websocket.create_connection(until(target), timeout=10, suppress_origin=True)
    until(lambda: js("typeof db!=='undefined' && db.sessions.length===1"))
    print('PASS Android system back and persisted tea session after restart', flush=True)
    assert 'com.teanotes.app.BrewWidget' in adb('shell','dumpsys','appwidget')
    assert js("go('me:settings');$('main').innerText.includes('桌面小组件') && typeof TeaAndroid.canPinBrewWidget()==='boolean'")
    assert js("""(() => {
        document.querySelector('[data-action=widgetAppearance]').click();
        const select=(arg)=>document.querySelector('[data-action=widgetAppearanceChoose][data-arg="'+arg+'"]').click();
        select('style|landscape');
        select('theme|ink');
        const fixed=JSON.parse(TeaAndroid.brewWidgetCatalog());
        if(fixed.effectiveTheme!=='ink'||fixed.style!=='landscape'||!document.querySelector('.widget-preview img'))return false;
        closeDialog();
        document.querySelector('[data-action=theme][data-arg=red]').click();
        if(JSON.parse(TeaAndroid.brewWidgetCatalog()).effectiveTheme!=='ink')return false;
        document.querySelector('[data-action=widgetAppearance]').click();
        select('theme|app');
        if(JSON.parse(TeaAndroid.brewWidgetCatalog()).effectiveTheme!=='red')return false;
        select('style|minimal');
        if(!document.querySelector('.widget-preview.centered'))return false;
        closeDialog();
        toggleAppearance();
        const dark=JSON.parse(TeaAndroid.brewWidgetCatalog());
        toggleAppearance();
        const persisted=JSON.parse(TeaAndroid.loadState()).preferences;
        return dark.effectiveTheme==='dark'&&persisted.widgetTheme==='app'&&persisted.widgetStyle==='minimal'
            &&JSON.parse(TeaAndroid.brewWidgetCatalog()).effectiveTheme==='red';
    })()""")
    print('PASS Android widget appearance selection, persistence and linked theme toggle',flush=True)
    assert js("""(() => {
        const log={id:'widget-replay-test',teaId:TEAS[0].id,name:'复泡测试',mode:'gongfu',
            date:Date.now(),grams:6,rounds:[{temp:86,water:110,actualMs:25000},{temp:91,water:120,actualMs:33000}]};
        db.logs.unshift(log);
        go('brew');
        const button=document.querySelector('[data-action=repeatRecentBrew]');
        if(!button)return false;
        button.click();
        const f=$('dataForm');
        const replayed=f?.times.value==='25,33'&&f?.grams.value==='6'&&f?._roundPlan[1].temp===91;
        closeDialog();
        db.logs.shift();
        return replayed;
    })()""")
    print('PASS Android widget registration and recent brew form',flush=True)
    assert js("go('me:cultureMap');true")
    until(lambda: js("sub==='cultureMap' && document.querySelector('.culture-map').getBoundingClientRect().height>80"))
    assert js("go('me:storage');true")
    until(lambda: js("sub==='storage' && $('main').innerText.includes('储存与陈化档案')"))
    assert js("go('me:spending');true")
    until(lambda: js("sub==='spending' && $('main').innerText.includes('茶叶消费分析')"))
    print('PASS Android new culture map, storage and spending routes',flush=True)
    assert js("go('me:journey');true")
    until(lambda: js("sub==='journey' && $('main').innerText.includes('茶席计划')"))
    assert js("journeyForm();true")
    until(lambda: js("$('dialog').open && $('dialogBody').clientHeight>80 && $('f_grams').value==='5'"))
    assert js("$('dataForm').requestSubmit();true")
    until(lambda: js("journeyPlans().length===1 && !$('dialog').open"))
    assert js("go('me:journeyCompare');true")
    until(lambda: js("sub==='journeyCompare' && $('main').innerText.includes('品鉴对照')"))
    print('PASS Android tea journey plan form and comparison page',flush=True)
    assert js("go('me:purchases');true")
    until(lambda: js("sub==='purchases' && $('main').innerText.includes('采购与商家')"))
    assert js("warehouseVendorForm();true")
    until(lambda: js("$('dialog').open && $('dialogBody').clientHeight>80"))
    assert js("$('f_name').value='模拟器茶商';$('dataForm').requestSubmit();true")
    until(lambda: js("warehouseVendors().length===1 && !$('dialog').open"))
    for route,title in [('warehouse','储存空间'),('profileExchange','冲泡方案库'),('rating','个人茶品排行'),('annual','年度饮茶回顾')]:
        assert js("go('me:"+route+"');true")
        until(lambda: js("sub==='"+route+"' && $('main').innerText.includes('"+title+"')"))
    print('PASS Android vendor form and warehouse, profiles, rankings, annual routes',flush=True)
    assert js("go('me:settings');true")
    until(lambda: js("typeof TeaAndroid.networkStatus==='function' && typeof JSON.parse(TeaAndroid.networkStatus()).validated==='boolean'"))
    assert js("networkSet('networkMode','offline')")
    until(lambda: js("!JSON.parse(TeaAndroid.networkStatus()).permitted && !networkAllowed(false) && $('main').innerText.includes('已启用仅离线')"))
    assert js("checkUpdate();!updatePending")
    assert js("go('wiki');wikiImportDialog();true")
    until(lambda: js("$('dialog').open && $('dialogBody').innerText.includes('读取上次缓存')"))
    # Seed a public-data fixture in the debug APK's own cache, then exercise the actual
    # Java file read + JavaScript import callback while offline. No external request.
    payload=json.dumps([{'name':'Android离线缓存测试茶','category':'绿茶'}],ensure_ascii=False)
    command="printf %s "+shlex.quote(payload)+" > cache/leafora-tea-database.json"
    adb('shell',"run-as com.teanotes.app sh -c "+shlex.quote(command))
    assert js("networkRefresh();wikiOnline(true);true")
    until(lambda: js("$('dialogTitle').textContent==='导入预览' && $('dialogBody').innerText.includes('缓存')"))
    assert js("wikiApplyPack(0);allTeas().some(t=>t.name==='Android离线缓存测试茶')")
    assert js("TeaAndroid.clearNetworkCache();true")
    until(lambda: js("!JSON.parse(TeaAndroid.networkStatus()).cache"))
    assert js("go('me:settings');networkSet('networkMode','auto')")
    print('PASS Android native connectivity bridge, offline policy, cached library entry and preference switch',flush=True)
    assert js("go('me:ai');true")
    until(lambda: js("sub==='ai' && JSON.parse(TeaAndroid.aiStatus()).engine"))
    assert js("TeaAndroid.aiSelect('small')")
    assert js("!JSON.parse(TeaAndroid.aiStatus()).installed && !TeaAndroid.aiGenerate('[]','invalid')")
    # Place the verified real model in app-private storage. Production installs use
    # the same SHA-256-checked downloader or Android document picker.
    adb('push','smoke-model.gguf','/data/local/tmp/leafora-model.gguf')
    adb('shell', 'run-as com.teanotes.app sh -c '+shlex.quote('mkdir -p no_backup/local-ai && cp /data/local/tmp/leafora-model.gguf no_backup/local-ai/qwen3-0.6b-q8.gguf'))
    assert js("networkSet('networkMode','offline');go('me:ai');true")
    assert js("aiDraft='用中文简单打个招呼';aiSend();!!aiRequest")
    wait_for_ai_answer(seconds=240)
    assert js("!aiMessages().at(-1).content.includes('�')")
    print('PASS Android actual Qwen3 model loads and generates Chinese text while offline',flush=True)
    fixture = js("""(() => {
        const canvas=document.createElement('canvas');
        canvas.width=1080;canvas.height=670;
        const ctx=canvas.getContext('2d');
        ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);
        ctx.font='64px sans-serif';ctx.fillStyle='#000';
        ['品名：西湖龙井','净含量：50 g','产地：浙江杭州','水温：85 °C','冲泡时间：90 秒']
          .forEach((line,i)=>ctx.fillText(line,60,110+i*110));
        return canvas.toDataURL('image/png').split(',')[1];
    })()""")
    with tempfile.NamedTemporaryFile(suffix='.png') as photo:
        photo.write(base64.b64decode(fixture))
        photo.flush()
        adb('push',photo.name,'/sdcard/Download/LeaforaVision.png')
    adb('shell','am','broadcast','-a','android.intent.action.MEDIA_SCANNER_SCAN_FILE',
        '-d','file:///sdcard/Download/LeaforaVision.png')
    assert js("visionEntry();visionPick(false);!!visionTask")
    try:
        until(lambda: tap_text('LeaforaVision'), seconds=12)
    except AssertionError:
        until(lambda: tap_text('Show roots'), seconds=12)
        until(lambda: tap_text('Downloads'), seconds=12)
        until(lambda: tap_text('LeaforaVision'), seconds=30)
    until(lambda: js("!visionTask && visionResult && $('dialogTitle').textContent==='茶图识别结果'"), seconds=60)
    recognized = js("({fields:visionFields(visionResult.text),text:visionResult.text})")
    assert recognized['fields']['grams']==50 and '龙井' in recognized['text'], recognized
    assert js("""(() => {
        const tea=visionMatches(visionResult.text).find(t=>t.name.includes('龙井'));
        if(!tea)return false;
        $('f_visionTea').value=tea.id;
        visionUse('inventory');
        return $('f_initial').value==='50' && db.inventory.length===0;
    })()""")
    assert js("""(() => {
        visionReview();
        $('f_visionTea').value=visionMatches(visionResult.text).find(t=>t.name.includes('龙井')).id;
        visionUse('brew');
        return $('f_temp').value==='85' && $('f_times').value==='90';
    })()""")
    assert js("visionReview();visionUse('assistant');true")
    assert js("aiBuildMessages('包装净含量是多少？',false).messages[0].content.includes('50')")
    assert js("aiDraft='包装标的净含量是多少？只回答数字和单位。';aiSend();!!aiRequest")
    image_answer=wait_for_ai_answer(seconds=180)
    assert '50' in image_answer['reply']['content'], image_answer
    assert js("visionAttachment=null;!aiBuildMessages('继续',false).refs.includes('茶图识别结果')")
    print('PASS Android offline recognition from a real file, editable drafts and text-model follow-up',flush=True)
    assert js("aiDraft='介绍白茶';aiSend();!!aiRequest")
    assert js("TeaAndroid.aiStop();true")
    until(lambda: js("!JSON.parse(TeaAndroid.aiStatus()).busy"),seconds=45)
    assert js("TeaAndroid.aiDelete();true")
    until(lambda: js("!JSON.parse(TeaAndroid.aiStatus()).installed"))
    print('PASS Android cancellation and model deletion after inference',flush=True)
    assert js("TeaAndroid.aiRelease();true")
    until(lambda: js("!JSON.parse(TeaAndroid.aiStatus()).warm"))
    assert js("TeaAndroid.aiSelect('medium')")
    adb('push','smoke-medium.gguf','/data/local/tmp/leafora-medium.gguf')
    adb('shell', 'run-as com.teanotes.app sh -c '+shlex.quote('cp /data/local/tmp/leafora-medium.gguf no_backup/local-ai/qwen3-1.7b-q4.gguf'))
    assert js("go('me:ai');db.preferences.aiPersonal=false;db.aiChat=[];save();aiDraft='记住我刚选的茶是龙井。请回复龙井。';aiSend();!!aiRequest")
    cold = wait_for_ai_answer(seconds=360)
    assert '龙井' in cold['reply']['content'], cold
    for follow_up in ('上一条消息里我选的茶叫什么？只回答茶名', '再重复一次刚才的茶名'):
        assert js(f"aiDraft={json.dumps(follow_up)};aiSend();!!aiRequest")
        warm = wait_for_ai_answer(seconds=240)
        assert warm['loads'] == cold['loads'] and '龙井' in warm['reply']['content'], warm
    print('PASS Android 1.7B Q4 cold and two contextual warm turns from the same model load',flush=True)

    assert js("go('inventory');document.querySelector('[data-action=askAiHere]').click();aiTopic==='inventory'")
    assert js("!aiTools.some(t=>t.kind==='inventory')")
    assert js("db.preferences.aiPersonal=true;aiTopic='brew';render();aiTools.some(t=>t.kind==='brew')")
    assert js("aiRunTool(aiTools.findIndex(t=>t.kind==='brew'));$('dialog').open && $('dialogTitle').textContent==='新建茶席'")
    assert js("closeDialog();go('wiki');compareIds=TEAS.slice(0,2).map(t=>t.id);teaComparePlus();true")
    assert js("document.querySelector('[data-action=aiAskCompare]').click();aiTopic==='compare' && aiBuildMessages(aiDraft,false).refs.length===2")
    assert js("go('me:ai');true")
    adb('shell','input','keyevent','3')
    until(lambda: js("!JSON.parse(TeaAndroid.aiStatus()).warm"),seconds=45)
    adb('shell','am','start','-W','-n','com.teanotes.app/.MainActivity')
    assert js("aiTopic='auto';aiOrigin='';aiTeaSelection=null;db.preferences.aiPersonal=false;save();aiDraft='刚才我选的茶叫什么？只回答茶名';aiSend();!!aiRequest")
    resumed = wait_for_ai_answer(seconds=360)
    assert resumed['loads'] == cold['loads'] + 1 and '龙井' in resumed['reply']['content'], resumed
    print('PASS Android consent, app links, background release and contextual response after reload',flush=True)

    assert js("networkSet('networkMode','offline');go('wiki');wikiOpenSourcePack('regional-world');importPreview.rows.length===8")
    assert js("wikiApplyPack(0);allTeas().some(t=>t.name==='黄树皮雪山绿茶'&&t.sourceUrl.includes('vietnamtourism'))")
    # Use the Android document picker with a file larger than a single WebView message chunk.
    with tempfile.NamedTemporaryFile(suffix='.csv') as pack:
        csv='name,category,description\n'+''.join(
            f'批量验证茶{n:05d},绿茶,'+('长文本档案用于验证大型数据库恢复。'*12)+'\n'
            for n in range(11997))
        pack.write(csv.encode('utf-8'))
        pack.flush()
        adb('push',pack.name,'/sdcard/Download/LeaforaBulk.csv')
    assert js("wikiImportDialog();TeaAndroid.importTeaPack();true")
    try:
        until(lambda: tap_text('LeaforaBulk.csv', exact=True), seconds=12)
    except AssertionError:
        until(lambda: tap_text('Show roots'), seconds=12)
        until(lambda: tap_text('Downloads'), seconds=12)
        until(lambda: tap_text('LeaforaBulk.csv', exact=True), seconds=30)
    until(lambda: js("importPreview?.rows.length===11997 && incomingImportChunks.length===0"), seconds=75)
    assert js("wikiImportPage(1);importPage===1 && document.querySelectorAll('#wikiImportRows [data-action=wikiImportOne]').length===50")
    assert js("wikiApplyPack();db.wiki.custom.length===12000 && JSON.parse(TeaAndroid.loadState()).wiki.custom.length===12000 && !!teaBy('custom-legacy')")
    adb('shell','am','force-stop','com.teanotes.app')
    ws.close()
    adb('forward','--remove','tcp:'+port)
    adb('shell','am','start','-W','-n','com.teanotes.app/.MainActivity')
    pid=until(lambda: adb('shell','pidof','com.teanotes.app').split()[0])
    port=adb('forward','tcp:0','localabstract:webview_devtools_remote_'+pid)
    ws=websocket.create_connection(until(target),timeout=20,suppress_origin=True)
    assert until(lambda: js("typeof db!=='undefined' && db.wiki.custom.length===12000 && !!teaBy('custom-legacy')"))
    assert js("validBackup(JSON.parse(JSON.stringify({...db,sessions:[]})))")
    assert js("db.preferences.widgetTheme==='app' && db.preferences.widgetStyle==='minimal' && JSON.parse(TeaAndroid.brewWidgetCatalog()).effectiveTheme==='red'")
    print('PASS Android legacy SQLite migration, offline pack, 12,000-entry storage and reopen',flush=True)



except Exception:
    try:
        print('UI tree:',adb('shell','cat','/sdcard/leafora-smoke.xml'),flush=True)
        print('Web state:',js("JSON.stringify({page,modal:$('dialog').open,width:innerWidth,height:innerHeight})"),flush=True)
        print('Logcat:',adb('logcat','-d','-t','150'),flush=True)
    except Exception as e:
        print('Diagnostics unavailable:',e,flush=True)
    raise
finally:
    ws.close()
    adb('forward', '--remove', 'tcp:'+port)
