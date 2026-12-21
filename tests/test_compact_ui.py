from pathlib import Path
import shutil
import re
from playwright.sync_api import sync_playwright

assets=Path(__file__).resolve().parents[1]/'app/src/main/assets'
html=(assets/'index.html').read_text(encoding='utf-8')
html=html.replace('<link rel="stylesheet" href="style.css">','<style>'+(assets/'style.css').read_text(encoding='utf-8')+'</style>')
html=re.sub(r'<script src="([^"]+\.js)"></script>',lambda m:'<script>'+(assets/m.group(1)).read_text(encoding='utf-8')+'</script>',html)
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
        assert page.locator('#homeGreeting').inner_text()==page.evaluate('dailyGreeting().text')
        assert page.locator('#homeDate').bounding_box()['y']<page.locator('#homeGreeting').bounding_box()['y']
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+1")
        assert page.evaluate("""() => {
            const day=new Date(2026,2,1), lines=[];
            for(let i=0;i<DAILY_GREETINGS.length+1;i++){
                lines.push(dailyGreeting(day).text);
                day.setDate(day.getDate()+1);
            }
            return DAILY_GREETINGS.length>=180 && new Set(lines.slice(0,-1)).size===DAILY_GREETINGS.length
                && lines.at(-1)===lines[0];
        }""")
        page.locator('nav [data-arg="me"]').click()
        assert page.locator('#main details[open]').count()==0
        assert page.locator('#main [data-arg="me:logs"]').is_visible()
        assert page.locator('#main [data-arg="me:annual"]').is_hidden()
        page.locator('[data-panel="me-tasting"] > summary').click()
        assert page.locator('#main [data-arg="me:annual"]').is_visible()
        page.locator('#main [data-arg="me:annual"]').click()
        assert '年度' in page.locator('#main h1').inner_text()
        page.locator('nav [data-arg="me"]').click()
        assert page.locator('[data-panel="me-tasting"][open]').count()==1
        page.locator('#main [data-arg="me:ai"]').click()
        assert page.locator('#aiPrompt').count()==1
        assert page.locator('[data-action="aiTopic"]').first.is_hidden()
        page.locator('[data-panel="ai-context"] > summary').click()
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
        assert page.locator('[data-action="aiSend"]').is_disabled()
        assert not page.locator('#aiPersonal').is_checked()
        assert page.locator('[data-action="aiModel"]').count()==2
        topic_buttons=page.locator('[data-action="aiTopic"]')
        assert topic_buttons.count()==16
        assert topic_buttons.filter(has_text='茶品对比').count()==1
        page.locator('[data-action="aiTopic"][data-arg="inventory"]').click()
        assert not page.locator('#aiPersonal').is_checked()
        assert not page.locator('[data-action="aiTool"]').filter(has_text='创建茶席').count()
        page.locator('#aiPersonal').check()
        page.locator('[data-action="aiTopic"][data-arg="equipment"]').click()
        page.locator('[data-action="aiTool"]').filter(has_text='新增茶器').click()
        assert page.locator('#dialogTitle').inner_text()=='茶器档案'
        page.locator('#dialog [data-action="dialogDismiss"]').click()
        page.locator('nav [data-arg="wiki"]').click()
        page.evaluate("compareIds=TEAS.slice(0,2).map(t=>t.id);teaComparePlus()")
        page.locator('#dialog [data-action="aiAskCompare"]').click()
        assert page.locator('#aiPrompt').input_value()=='请比较这几款茶的风味和冲泡参数。'
        assert page.evaluate("!$('dialog').open && aiBuildMessages(aiDraft,false).refs.length===2")
        page.evaluate("compareIds=[]")
        page.locator('nav [data-arg="wiki"]').click()
        first=page.locator('#teaList .card').first
        first.wait_for()
        assert first.bounding_box()['y']<600, 'first tea card below the usable viewport'
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1'), 'horizontal overflow'
        assert page.locator('#main [data-action="wikiImport"]').count()==0
        assert page.locator('#main [data-action="wikiNew"]').count()==0
        page.locator('[data-action="wikiTools"]').click()
        assert page.locator('#dialog').evaluate('(d)=>d.open')
        assert page.locator('#dialogTitle').inner_text()=='百科工具'
        assert page.locator('#dialog .wiki-tool-section').count()==3
        assert page.locator('#dialog .wiki-tool-card').count()==11
        assert page.locator('#dialog [data-action="wikiImport"]').is_visible()
        assert page.locator('#dialogBody').evaluate('(el)=>el.scrollWidth <= el.clientWidth+1')
        page.locator('#dialog [data-action="proTerms"]').click()
        header_y=page.locator('.dialog-top').bounding_box()['y']
        page.locator('#dialogBody').evaluate('(el)=>el.scrollTop=el.scrollHeight')
        assert abs(page.locator('.dialog-top').bounding_box()['y']-header_y)<1, 'dialog header scrolled'
        page.locator('#dialog [data-action="dialogDismiss"]').click()
        page.locator('[data-action="wikiTools"]').click()
        page.mouse.click(1,422)
        assert not page.locator('#dialog').evaluate('(d)=>d.open'), 'ordinary dialog backdrop did not close'
        page.locator('[data-action="wikiTools"]').click()
        page.locator('#dialog [data-action="wikiNew"]').click()
        page.locator('#f_name').fill('未保存测试')
        page.mouse.click(1,422)
        assert page.locator('#dialog').evaluate('(d)=>d.open'), 'dirty form accidentally dismissed'
        page.locator('#dialog [data-action="dialogDismiss"]').click()
        assert not page.locator('#dialog').evaluate('(d)=>d.open')
        page.locator('[data-action="proFilters"]').click()
        assert page.locator('#dialog #f_scope').count()==1
        page.locator('#dialog [data-action="dialogDismiss"]').click()
        if width==390:
            page.locator('nav [data-arg="brew"]').click()
            page.locator('#main [data-action="newbrew"]').first.click()
            tea_picker=page.locator('.visual-picker').filter(has=page.locator('#f_teaId'))
            tea_picker.locator('[data-view="cards"]').click()
            assert page.locator('#f_teaId').is_hidden()
            tea_picker.locator('.visual-selected').click()
            tea_picker.locator('.visual-search').fill('碧螺春')
            tea_picker.locator('[data-choice="tea002"]').click()
            assert page.locator('#f_teaId').input_value()=='tea002'
            assert '碧螺春' in page.locator('#f_name').input_value()
            assert tea_picker.locator('.visual-selected').is_visible()
            assert page.evaluate("db.preferences.views['pick-tea']==='cards'")
            tea_picker.locator('[data-view="list"]').click()
            assert page.locator('#f_teaId').is_visible()
            page.locator('#f_teaId').select_option('tea001')
            assert page.locator('#dialogBody').evaluate('(el)=>el.scrollWidth <= el.clientWidth+1')
            print('PASS card picker: search, selection, persistence, switch and narrow width',flush=True)
            page.locator('#f_mode').select_option('gongfu')
            page.locator('#f_water').fill('100')
            page.locator('.smart-settings summary').click()
            page.locator('#f_smartRatio').fill('20')
            page.locator('#dialog [data-action="recalc"]').click()
            assert float(page.locator('#f_grams').input_value())==5
            page.locator('#f_times').fill('30,40,50')
            page.locator('input[name="smartAdaptive"]').check()
            page.locator('#dialog button[type="submit"]').click()
            page.locator('#main [data-action="timer"]').click()
            page.locator('#main [data-action="pour"]').click()
            page.locator('#f_feedback').select_option('bitter')
            page.locator('#dialog button[type="submit"]').click()
            assert '32' in page.locator('#main .rounds').inner_text()
            page.locator('#main [data-action="smartToggle"]').click()
            page.locator('#main [data-action="timer"]').click()
            page.locator('#main [data-action="pour"]').click()
            page.locator('#f_feedback').select_option('weak')
            page.locator('#dialog button[type="submit"]').click()
            assert '50' in page.locator('#main .rounds').inner_text()
            page.locator('#main [data-action="advancedRounds"]').click()
            page.locator('#f_rp2').fill('89')
            page.locator('#f_rw2').fill('125')
            page.locator('#f_rt2').fill('60')
            page.locator('#dialog button[type="submit"]').click()
            assert '89°C' in page.locator('#main').inner_text()
            assert '125ml' in page.locator('#main').inner_text()
            # The display formats exactly 60 seconds as "1分", not "60秒".
            assert page.locator('#main .rounds .chip.active').inner_text().strip()=='3 · 1分'
            assert page.evaluate("""() => {
                const s = sessBy(active);
                return s.index === 2 && s.times[2] === 60 && s.left === 60000
                    && s.roundPlan[2].temp === 89 && s.roundPlan[2].water === 125
                    && s.rounds.length === 2 && s.times[0] === 30 && s.times[1] === 32;
            }"""), 'round plan state or completed rounds changed unexpectedly'
            assert page.evaluate("""() => {
                const s = JSON.parse(localStorage.getItem('teanotes.v1')).sessions.find(x => x.id === active);
                return s.times[2] === 60 && s.roundPlan[2].temp === 89 && s.roundPlan[2].water === 125;
            }"""), 'round plan was not persisted'
            print('PASS smart brew UI: ratio, feedback, disable adaptation, independent rounds and persistence',flush=True)
            page.evaluate("""() => {db.inventory.push({id:'labstock',teaId:'tea001',name:'实验批次',initial:20,remaining:20,price:0});save()}""")
            page.locator('nav [data-arg="me"]').click()
            page.locator('[data-panel="me-brewing"] > summary').click()
            page.locator('#main [data-arg="me:experiments"]').click()
            page.locator('#main [data-action="labNew"]').click()
            page.locator('#f_teaId').select_option('tea001')
            page.locator('#f_inventoryId').select_option('labstock')
            page.locator('#f_name').fill('自动测试实验')
            page.locator('#f_seconds').fill('1')
            page.locator('#f_grams').fill('3')
            page.locator('#f_a').fill('80')
            page.locator('#f_b').fill('90')
            page.locator('#dialog button[type="submit"]').click()
            assert page.evaluate('db.labPlans.length===1')
            page.locator('#main [data-action="labDetail"]').first.click()
            page.locator('#dialog [data-action="labStart"]').first.click()
            assert page.evaluate("sessBy(active).lab.arm==='A' && sessBy(active).temp===80 && sessBy(active).times[0]===1")
            assert page.locator('#main [data-action="adjust"]').count()==0
            assert page.locator('#main [data-action="smartToggle"]').count()==0
            page.locator('#main [data-action="timer"]').click()
            page.locator('#main [data-action="pour"]').click()
            page.locator('#f_score').select_option('4')
            page.locator('#dialog button[type="submit"]').click()
            page.locator('#main [data-action="finish"]').click()
            page.locator('#f_score').select_option('5')
            page.locator('#dialog button[type="submit"]').click()
            assert page.evaluate("db.logs.some(l=>l.lab?.arm==='A' && l.score===5) && invBy('labstock').remaining===17")
            assert page.evaluate("labStats(db.labPlans[0],'A',db).mean===5")
            page.locator('#main [data-action="labDetail"]').first.click()
            page.locator('#dialog [data-action="labSave"]').first.click()
            assert page.evaluate("db.profiles.some(p=>p.sourceLabId===db.labPlans[0].id && p.temp===80)")
            assert page.evaluate("JSON.parse(localStorage.getItem(KEY)).labPlans.length===1")
            page.locator('#dialog [data-action="dialogDismiss"]').click()
            page.locator('nav [data-arg="inventory"]').click()
            page.locator('[data-action="visualPage"][data-arg="inventory|cards"]').click()
            assert page.locator('#main .visual-record-photo').count()==1
            assert page.evaluate("JSON.parse(localStorage.getItem(KEY)).preferences.views.inventory==='cards'")
            page.locator('[data-action="visualPage"][data-arg="inventory|list"]').click()
            assert page.locator('#main .visual-record-photo').count()==0
            print('PASS lab UI and inventory display modes',flush=True)
            # Simulate the Android photo-picker callback; Android device tests are still needed.
            page.evaluate("""() => {
                let r=invBy('labstock');
                collectionPending={kind:'inventory',id:r.id,token:'collection-test',owner:db,record:r};
                window.leaforaWikiPhoto('collection-test','data:image/jpeg;base64,AAAA','');
            }""")
            assert page.evaluate("invBy('labstock').photo.startsWith('data:image/jpeg;base64,')")
            page.locator('[data-action="visualPage"][data-arg="inventory|cards"]').click()
            assert page.locator('#main .collection-image').count()==1
            page.locator('nav [data-arg="me"]').click()
            page.locator('#main [data-arg="me:gear"]').click()
            page.locator('#main [data-action="collectionForm"]').first.click()
            page.locator('#f_name').fill('测试盖碗')
            page.locator('#f_shape').select_option('盖碗')
            page.locator('#f_flow').fill('5')
            page.locator('#dialog button[type="submit"]').click()
            assert page.evaluate("db.gear.some(g=>g.name==='测试盖碗' && g.shape==='盖碗' && +g.flow===5)")
            page.locator('nav [data-arg="me"]').click()
            page.locator('[data-panel="me-collection"] > summary').click()
            page.locator('#main [data-arg="me:collection"]').click()
            assert page.locator('#main .collection-grid').count()==3
            assert page.locator('#main .collection-image').count()==1
            assert page.evaluate("JSON.parse(localStorage.getItem(KEY)).inventory.find(i=>i.id==='labstock').photo.startsWith('data:image/jpeg;base64,')")
            print('PASS collection photo callback, persistence, equipment fields and gallery',flush=True)
            page.locator('nav [data-arg="me"]').click()
            page.locator('#main [data-arg="me:tasting"]').click()
            page.locator('#main [data-arg="me:tasteTemplates"]').click()
            page.locator('#main [data-action="tasteTemplateNew"]').click()
            page.locator('#f_name').fill('测试模板')
            page.locator('#f_axes').fill('香气，苦度，回甘')
            page.locator('#dialog button[type="submit"]').click()
            assert page.evaluate("db.tastingTemplates.length===1")
            page.locator('nav [data-arg="me"]').click()
            page.locator('#main [data-arg="me:logs"]').click()
            page.locator('#main [data-action="log"]').first.click()
            page.locator('#dialog [data-action="editLog"]').click()
            custom_id=page.evaluate('db.tastingTemplates[0].id')
            page.locator('#f_tasteTemplate').select_option(custom_id)
            page.locator('.taste-axis[data-axis="香气"] input').fill('8')
            page.locator('.taste-axis[data-axis="苦度"] input').fill('0')
            page.locator('input[name="tf0"]').check()
            page.locator('#dialog button[type="submit"]').click()
            assert page.evaluate("db.logs[0].dimensions['苦度']===0 && !Object.hasOwn(db.logs[0].dimensions,'回甘')")
            page.locator('#main [data-arg="me:tasting"]').click()
            assert page.locator('.taste-wheel').count()==1
            assert page.locator('.taste-heat span').count()==84
            assert page.evaluate("JSON.parse(localStorage.getItem(KEY)).tastingTemplates.length===1")
            print('PASS tasting template, recorded zero, missing axis, flavor wheel and heatmap',flush=True)
        assert not errors, errors
        print(f'PASS {width}px: compact list, no horizontal overflow, backdrop, dirty form, filters',flush=True)
        page.close()
    # Native presentation bridge: test the real JS data/command path without requiring an Android emulator.
    native_page=browser.new_page(viewport={'width':390,'height':740})
    native_errors=[]
    native_page.on('pageerror',lambda e:native_errors.append(str(e)))
    native_page.evaluate("""() => {
        let m={}; Object.defineProperty(window,'localStorage',{value:{getItem:k=>m[k]??null,setItem:(k,v)=>m[k]=String(v),removeItem:k=>delete m[k]}});
        window.shellSnapshots=[];window.wakeCalls=[];window.supportCalls=0;
        window.TeaAndroid={hasNativeShell:()=>{supportCalls++;return true},shellState:s=>shellSnapshots.push(JSON.parse(s)),shellToast:()=>{},keepAwake:on=>wakeCalls.push(on),schedule:()=>'exact',cancel:()=>{},takeLiveAction:()=>'',status:()=>JSON.stringify({exact:true,notifications:true})};
    }""")
    native_page.set_content(html)
    native_page.wait_for_function("shellSnapshots.some(s=>s.ready && s.page==='home' && s.pick.id && s.greeting===dailyGreeting().text)")
    assert native_page.locator('nav').is_hidden()
    assert native_page.evaluate("leaforaShellAction('go','wiki')")
    assert native_page.evaluate("shellSnapshots.at(-1).page==='wiki'")
    assert native_page.evaluate("leaforaShellAction('go','home')")
    # Simulate a tiny/hidden WebView opening its dialog, then expanding to the actual
    # viewport as native chrome is removed. This must never leave a one-pixel sheet.
    native_page.set_viewport_size({'width':390,'height':80})
    assert native_page.evaluate("leaforaShellAction('newbrew',shellSnapshots.at(-1).pick.id)")
    native_page.wait_for_function("shellSnapshots.at(-1).modal===true")
    assert native_page.evaluate("document.querySelector('.shell').inert && document.querySelector('#modalLayer').classList.contains('native-open')")
    assert not native_page.evaluate("leaforaShellAction('go','wiki')")
    for width,height in ((390,740),(320,568),(720,320),(390,280),(390,740)):
        native_page.set_viewport_size({'width':width,'height':height})
        native_page.wait_for_function("""() => {
            const d=document.querySelector('#dialog'),h=document.querySelector('.dialog-top'),b=document.querySelector('#dialogBody');
            const r=d.getBoundingClientRect(),hr=h.getBoundingClientRect(),br=b.getBoundingClientRect();
            return r.height>100 && r.top>=0 && r.bottom<=innerHeight+1 && r.left>=0 && r.right<=innerWidth+1
                && hr.height>=48 && br.height>=40 && b.scrollWidth<=b.clientWidth+1;
        }""")
        assert native_page.locator('#dialogTitle').inner_text()=='新建茶席'
        native_page.locator('#dialogBody').evaluate('(el)=>el.scrollTop=el.scrollHeight')
        assert native_page.locator('#dialog button[type="submit"]').is_visible()
        assert native_page.locator('#dialog button[type="submit"]').bounding_box()['y']<height
        native_page.locator('#dialogBody').evaluate('(el)=>el.scrollTop=0')
    native_page.locator('#f_name').fill('未保存茶席')
    native_page.mouse.click(1,2)
    assert native_page.evaluate("document.querySelector('#dialog').open"), 'dirty native form was dismissed'
    native_page.on('dialog',lambda d:d.accept())
    native_page.locator('#dialog .dialog-x').click()
    native_page.wait_for_function("shellSnapshots.at(-1).modal===false")
    assert native_page.evaluate("!document.querySelector('.shell').inert && !document.querySelector('#modalLayer').classList.contains('native-open')")
    print('PASS native modal: reopen, visible header and form, viewport expansion, keyboard/landscape and dirty-form protection',flush=True)
    assert native_page.evaluate("leaforaShellAction('theme')")
    assert native_page.evaluate("shellSnapshots.at(-1).theme==='dark'")
    # All native quick tools use the existing JS routing; verify those routes and
    # the new compatibility palette/layout at multiple widths and in both modes.
    for target in ('me:logs','me:experiments','me:tasting','me:collection','me:assistant','me:knowledge','me:ai'):
        assert native_page.evaluate('(target)=>leaforaShellAction("go",target)', target)
        assert native_page.evaluate('shellSnapshots.at(-1).page==="me"')
        assert native_page.evaluate('shellSnapshots.at(-1).sub')==target.split(':')[1]
    assert native_page.evaluate("leaforaShellAction('go','wiki')")
    for width in (320,390,720):
        native_page.set_viewport_size({'width':width,'height':740})
        for dark in (True,False):
            if native_page.evaluate("db.preferences.theme==='dark'")!=dark:
                assert native_page.evaluate("leaforaShellAction('theme')")
            assert native_page.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
            assert native_page.evaluate("getComputedStyle(document.body).getPropertyValue('--on-accent').trim()") in ('#fff','#203c29')
            native_page.locator('[data-action="wikiTools"]').click()
            assert native_page.locator('#dialogBody').evaluate('(el)=>el.scrollWidth <= el.clientWidth+1')
            assert native_page.locator('#dialog').bounding_box()['height']>100
            native_page.mouse.click(1,2)
            assert not native_page.evaluate("document.querySelector('#dialog').open"), 'ordinary native backdrop did not close'
    assert native_page.evaluate("leaforaShellAction('go','home')")
    assert native_page.evaluate("""() => {
        const before=shellSnapshots.length,wakeBefore=wakeCalls.length;
        const facts=nativeShellHomeFacts(Date.now());
        for(let i=0;i<8;i++){nativeShellAt=0;tick();nativeShellEnabled()}
        return supportCalls===1 && wakeCalls.length===wakeBefore && shellSnapshots.length===before
            && nativeShellHomeFacts(Date.now())===facts && nextTickDelay()===30000;
    }"""), 'idle home rebuilt a snapshot or called Android repeatedly'
    assert native_page.evaluate("""() => {
        const facts=nativeShellHomeFacts(Date.now());
        db.preferences.reminderGuideSeen=true;save();
        return nativeShellHomeFacts(Date.now())!==facts;
    }"""), 'home cache did not invalidate after save'
    assert native_page.evaluate("leaforaShellAction('newbrew',shellSnapshots.at(-1).pick.id)")
    native_page.locator('#f_times').fill('3')
    native_page.locator('#dialog button[type="submit"]').click()
    native_page.locator('#main [data-action="timer"]').click()
    assert native_page.evaluate("nextTickDelay()<=250 && wakeCalls.at(-1)===true")
    assert native_page.evaluate("leaforaShellAction('go','home')")
    assert native_page.evaluate("nextTickDelay()<=1000 && wakeCalls.at(-1)===false")
    native_page.wait_for_function("shellSnapshots.at(-1).sessions?.[0]?.status.includes('可以出汤')",timeout=8000)
    assert native_page.evaluate("sessBy(active).status==='done' && shellSnapshots.at(-1).sessions[0].time==='00:00' && nextTickDelay()===30000")
    print('PASS adaptive timer, absolute deadline, idle bridge deduplication and home cache invalidation',flush=True)
    # Widget settings use the native palette catalog. Exercise the real dialog at narrow widths.
    native_page.evaluate("""() => {
        const palette={id:'jade',name:'青瓷',start:'#FFFAEE',center:'#F0F3E6',end:'#C6DFCD',text:'#243D31',secondary:'#496154',accent:'#307054',border:'#CACFC0'};
        TeaAndroid.brewWidgetCatalog=()=>JSON.stringify({palettes:[palette,{...palette,id:'ink',name:'夜蓝'}],styles:[{id:'cup',name:'茶席'},{id:'minimal',name:'简约'}],systemTheme:'jade'});
        TeaAndroid.setBrewWidgetAppearance=(theme,mode,style)=>{window.widgetSelection=[theme,mode,style];return true};
        TeaAndroid.pinBrewWidget=()=>{};
        TeaAndroid.canPinBrewWidget=()=>false;
        go('me:settings');
    }""")
    native_page.set_viewport_size({'width':320,'height':568})
    native_page.locator('[data-action="widgetAppearance"]').click()
    assert native_page.locator('#dialogTitle').inner_text()=='小组件外观'
    native_page.locator('[data-action="widgetAppearanceChoose"][data-arg="theme|ink"]').click()
    native_page.locator('[data-action="widgetAppearanceChoose"][data-arg="style|minimal"]').click()
    assert native_page.locator('.widget-preview.centered').count()==1
    assert native_page.evaluate("widgetSelection[1]==='ink' && widgetSelection[2]==='minimal'")
    assert native_page.locator('#dialogBody').evaluate('(e)=>e.scrollWidth<=e.clientWidth+1')
    native_page.locator('#dialog [data-action="dialogDismiss"]').click()
    native_page.evaluate("""() => {
        delete TeaAndroid.brewWidgetCatalog;
        delete TeaAndroid.setBrewWidgetAppearance;
        delete TeaAndroid.pinBrewWidget;
        delete TeaAndroid.canPinBrewWidget;
        db.preferences.widgetTheme='app';
        db.preferences.widgetStyle='cup';
    }""")
    # Exercise every personal section, including internal routes.
    for target in ('brew','inventory','wiki','me','me:logs','me:stats','me:experiments','me:gear','me:water','me:recipes','me:knowledge','me:culture','me:timeline','me:museum','me:cultureMap','me:storage','me:spending','me:journey','me:teaShelf','me:journeyCompare','me:warehouse','me:purchases','me:profileExchange','me:rating','me:annual','me:sources','me:assistant','me:settings','me:calendar','me:collection','me:tasting','me:tasteTemplates'):
        native_page.evaluate('(target)=>go(target)',target)
        for width,height in ((320,568),(740,390)):
            native_page.set_viewport_size({'width':width,'height':height})
            assert native_page.locator('#main').inner_text().strip(), target
            assert native_page.evaluate('document.documentElement.scrollWidth <= innerWidth+1'), target
    native_page.evaluate("go('inventory')")
    assert native_page.locator('[data-panel="inventory-tools"] [data-arg="me:warehouse"]').is_hidden()
    native_page.locator('[data-panel="inventory-tools"] > summary').click()
    native_page.locator('[data-panel="inventory-tools"] [data-arg="me:warehouse"]').click()
    assert native_page.evaluate("page==='me' && sub==='warehouse'")
    native_page.evaluate("go('me:settings')")
    assert native_page.evaluate("appBack() && page==='me' && sub===''")
    assert native_page.evaluate("appBack() && page==='home' && appBack()===false")
    native_page.evaluate("go('brew');focus=true;render()")
    assert native_page.evaluate("appBack() && page==='brew' && !focus")
    native_page.evaluate("go('me:settings');inventoryForm()")
    native_page.locator('#f_name').fill('异步保护测试')
    native_page.evaluate("leaforaUpdate(JSON.stringify({tags:[null,'v99.0.0-preview']}))")
    assert native_page.locator('#f_name').input_value()=='异步保护测试'
    assert native_page.evaluate("appBack() && !$('dialog').open")
    native_page.evaluate("leaforaUpdate(JSON.stringify({tags:['v99.0.0-preview']}))")
    assert 'v99.0.0-preview' in native_page.locator('#dialogTitle').inner_text()
    native_page.evaluate("appBack();leaforaUpdate('null');go('wiki');wikiImportDialog();TeaAndroid.readTeaDatabase=()=>{};wikiOnline();closeDialog();inventoryForm()")
    native_page.locator('#f_name').fill('等待资料库时的草稿')
    native_page.evaluate("leaforaTeaDatabase(JSON.stringify([{name:'回归新茶',category:'绿茶'}]),'')")
    assert native_page.locator('#f_name').input_value()=='等待资料库时的草稿'
    native_page.evaluate("closeDialog();wikiImportDialog();wikiOnline()")
    assert native_page.locator('#dialogTitle').inner_text()=='导入预览'
    native_page.evaluate("closeDialog();go('inventory');inventoryForm()")
    native_page.locator('#f_name').fill('备份测试批次')
    native_page.locator('#dialog button[type=submit]').click()
    assert native_page.evaluate("db.inventory.some(x=>x.name==='备份测试批次')")
    assert native_page.evaluate("""() => {
        const backup=JSON.stringify({...db,sessions:[]}), before=db.inventory.length;
        if(!validBackup(JSON.parse(backup))||restoreBackup('{}')||db.inventory.length!==before)return false;
        db.inventory=[];save();
        return restoreBackup(backup)&&db.inventory.some(x=>x.name==='备份测试批次')
             &&db.sessions.length===0&&JSON.parse(localStorage.getItem(KEY)).inventory.length===before;
    }""")
    print('PASS all personal routes, return hierarchy, async form preservation, valid and invalid backup roundtrip',flush=True)
    native_page.evaluate("go('inventory')")
    native_page.locator('#stockSearch').fill('备份测试批次')
    assert native_page.locator('#stockList [data-action="stockDetail"]').count()==1
    native_page.locator('#stockList [data-action="stockAdjust"]').click()
    native_page.locator('#f_remaining').fill('20')
    native_page.locator('#dialog button[type=submit]').click()
    assert native_page.evaluate("db.inventory.find(i=>i.name==='备份测试批次').stockHistory[0].after===20")
    native_page.locator('#stockList [data-action="stockDetail"]').click()
    native_page.locator('[data-action="stockHistory"]').click()
    assert '100 → 20g' in native_page.locator('#dialogBody').inner_text()
    native_page.evaluate("closeDialog();go('me:culture')")
    native_page.locator('#cultureSearch').fill('茶马古道')
    assert native_page.locator('#cultureList [data-action="cultureArticle"]').count()==1
    native_page.locator('#cultureList [data-action="cultureArticle"]').click()
    native_page.locator('[data-action="cultureAnswer"][data-arg="cn-road|1"]').click()
    native_page.locator('[data-action="cultureRead"]').click()
    native_page.locator('[data-action="cultureSaveArticle"]').click()
    assert native_page.evaluate("db.cultureProgress.read.includes('cn-road') && db.cultureProgress.saved.includes('cn-road') && db.cultureProgress.answers['cn-road']===1")
    assert native_page.evaluate("validBackup(JSON.parse(JSON.stringify({...db,sessions:[]})))")
    native_page.evaluate("closeDialog()")
    print('PASS stock search, adjustment ledger, cultural reading, save and quiz',flush=True)
    # New v0.6.1 modules: check all screen sizes/themes through the route loop,
    # then exercise the actual controls rather than only calling algorithms.
    native_page.set_viewport_size({'width':320,'height':640})
    native_page.evaluate("go('me:timeline')")
    native_page.locator('[data-action="timelineArea"][data-arg="中国"]').click()
    assert native_page.locator('.timeline-entry').count()==4
    native_page.locator('[data-action="museumObject"][data-arg="jian"]').click()
    assert native_page.locator('#dialogTitle').inner_text()=='建盏'
    native_page.evaluate("closeDialog();go('me:museum')")
    native_page.locator('#museumSearch').fill('伍斯特')
    assert native_page.locator('#museumList [data-action="museumObject"]').count()==2
    native_page.locator('#museumList [data-action="museumObject"]').first.click()
    assert native_page.locator('#dialogBody [data-action="exploreSource"]').count()>0
    native_page.evaluate("closeDialog();go('me:cultureMap')")
    native_page.locator('[data-action="cultureMapView"][data-arg="world"]').click()
    native_page.locator('button[data-action="cultureMapSelect"][data-arg="worcester"]').click()
    assert native_page.locator('#main').get_by_text('英国伍斯特',exact=True).count()>=1
    assert native_page.evaluate("cultureMapSelection==='worcester'")
    assert native_page.locator('#main [data-action="cultureArticle"][data-arg="british-porcelain"]').count()==1
    native_page.locator('[data-action="cultureMapView"][data-arg="asia"]').click()
    native_page.locator('button[data-action="cultureMapSelect"][data-arg="srilanka"]').click()
    native_page.locator('#main [data-action="atlasRegion"][data-arg="srilanka"]').click()
    assert native_page.evaluate("page==='wiki' && atlasRegion==='srilanka' && matchedTeas().length===8")
    native_page.evaluate("go('me:storage')")
    native_page.locator('[data-action="storageAdd"]').first.click()
    native_page.locator('#f_temp').fill('23.5')
    native_page.locator('#f_humidity').fill('0')
    native_page.locator('#f_note').fill('检查包装密封')
    native_page.locator('#dialog button[type=submit]').click()
    assert '23.5°C' in native_page.locator('#dialogBody').inner_text()
    native_page.locator('[data-action="storageEdit"]').click()
    native_page.locator('#f_humidity').fill('')
    native_page.locator('#dialog button[type=submit]').click()
    assert native_page.evaluate("db.inventory[0].observations[0].humidity===null && db.inventory[0].observations.length===1")
    # Confirm backup preserves observations and rejects invalid ranges.
    assert native_page.evaluate("""() => {
        const backup=JSON.stringify({...db,sessions:[]}), invalid=JSON.parse(backup);
        invalid.inventory[0].observations[0].humidity=101;
        return !validBackup(invalid)&&restoreBackup(backup)&&db.inventory[0].observations.length===1;
    }""")
    native_page.evaluate("closeDialog();go('me:spending')")
    native_page.locator('[data-action="spendPeriod"][data-arg="all"]').click()
    assert '当前库存成本估算' in native_page.locator('#main').inner_text()
    # Deletion preserves purchase metadata without duplicating an active batch.
    native_page.evaluate("go('inventory');stockDetail(db.inventory[0].id)")
    native_page.locator('[data-action="deleteInventory"]').click()
    native_page.locator('[data-action="confirm"]').click()
    assert native_page.evaluate("db.inventory.length===0 && db.purchaseArchive.length===1 && validBackup({...db,sessions:[]})")
    print('PASS culture routes, map-to-encyclopedia, storage add/edit, backup validation and purchase archive',flush=True)
    # v0.6.2: plan form, no stock reservation, actual completion and comparison.
    native_page.evaluate("go('inventory');inventoryForm()")
    native_page.locator('#f_name').fill('茶席计划批次')
    native_page.locator('#dialog button[type=submit]').click()
    native_page.evaluate("go('me:teaShelf')")
    native_page.locator('#main [data-action="journeyBatch"]').click()
    native_page.locator('#f_title').fill('周末品鉴')
    native_page.locator('#f_grams').fill('5')
    native_page.locator('#dialog button[type=submit]').click()
    assert native_page.evaluate("journeyPlans().length===1 && availableTea(db,db.inventory[0].id)===db.inventory[0].remaining")
    native_page.locator('#main [data-action="journeyStart"]').click()
    assert native_page.locator('#f_grams').input_value()=='5'
    native_page.locator('#f_times').fill('1')
    native_page.locator('#dialog button[type=submit]').click()
    assert native_page.evaluate("journeyStatus(db,journeyPlans()[0])==='active' && availableTea(db,db.inventory[0].id)===db.inventory[0].remaining-5")
    native_page.locator('#main [data-action="timer"]').click()
    native_page.wait_for_function("sessBy(active).status==='done'",timeout=8000)
    # A permission guide (if needed) is an independent full-screen modal.
    # Never bypass an unknown modal or force-click an inert background.
    if native_page.evaluate("$('dialog').open"):
        title=native_page.locator('#dialogTitle').inner_text()
        if title=='让茶笺在后台提醒你':
            native_page.locator('#dialog [data-action="close"]').click()
        else:
            assert title=='第 1 泡 · 出汤记录',title
    if not native_page.evaluate("$('dialog').open"):
        native_page.locator('#main [data-action="timer"]').click()
    assert native_page.locator('#dialogTitle').inner_text()=='第 1 泡 · 出汤记录'
    native_page.locator('#dialog button[type=submit]').click()
    native_page.locator('#main [data-action="finish"]').click()
    native_page.locator('#f_score').select_option('4')
    native_page.locator('#dialog button[type=submit]').click()
    assert native_page.evaluate("sub==='journey' && journeyStatus(db,journeyPlans()[0])==='done' && db.logs[0].journeyId===journeyPlans()[0].id && db.inventory[0].remaining===db.inventory[0].initial-5")
    assert native_page.evaluate("validBackup({...db,sessions:[]})")
    native_page.evaluate("db.logs.push({...db.logs[0],id:uid(),name:'对照记录',journeyId:undefined,dimensions:{香气:0}});go('me:journeyCompare')")
    native_page.locator('#journeyLogList [data-action="journeyComparePick"]').first.click()
    native_page.locator('#journeyLogList [data-action="journeyComparePick"]').nth(1).click()
    native_page.locator('#main [data-action="journeyCompareOpen"]').click()
    assert native_page.locator('#dialogTitle').inner_text()=='实际品鉴记录对照'
    assert native_page.locator('.journey-matrix').count()>4
    assert native_page.evaluate("$('dialogBody').scrollWidth<=$('dialogBody').clientWidth+1")
    native_page.evaluate("closeDialog();go('me:journey')")
    assert native_page.evaluate("restoreBackup(JSON.stringify({...db,sessions:[]})) && journeyStatus(db,journeyPlans()[0])==='done'")
    print('PASS tea journey planning, actual reservation and completion, comparison and backup roundtrip',flush=True)
    # v0.7.0: vendor, split and move preserve cost and weight; import a share-safe profile.
    native_page.evaluate("go('me:purchases')")
    native_page.locator('#main [data-action="vendorNew"]').click()
    native_page.locator('#f_name').fill('回归茶商')
    native_page.locator('#f_contact').fill('店铺资料')
    native_page.locator('#dialog button[type=submit]').click()
    assert native_page.evaluate("warehouseVendors().length===1")
    native_page.locator('#main [data-action="addInventory"]').click()
    native_page.locator('#f_name').fill('分装原料')
    native_page.locator('#f_price').fill('123.45')
    native_page.locator('#f_vendorId').select_option(label='回归茶商')
    native_page.locator('#f_orderRef').fill('ORDER-001')
    native_page.locator('#f_place').fill('茶柜')
    native_page.locator('#dialog button[type=submit]').click()
    native_page.evaluate("stockDetail(db.inventory.find(i=>i.name==='分装原料').id)")
    native_page.locator('#dialog [data-action="warehouseSplit"]').click()
    native_page.locator('#f_grams').fill('33.3')
    native_page.locator('#f_name').fill('分装小罐')
    native_page.locator('#f_place').fill('陶罐')
    native_page.locator('#dialog button[type=submit]').click()
    assert native_page.locator('#dialogTitle').inner_text()=='分装小罐'
    assert native_page.evaluate("""() => {
        let parts=db.inventory.filter(i=>i.acquisitionId);
        return parts.length===2 && stockRound(parts.reduce((n,i)=>n+i.remaining,0))===100
            && Math.abs(parts.reduce((n,i)=>n+i.price,0)-123.45)<1e-9
            && warehouseOrderGroups(warehousePurchases(db)).some(g=>g[0].orderRef==='ORDER-001' && g.length===1 && g[0].parts===2);
    }""")
    native_page.locator('#dialog [data-action="warehouseMove"]').click()
    native_page.locator('#f_place').fill('柜二层')
    native_page.locator('#dialog button[type=submit]').click()
    assert '柜二层' in native_page.locator('#dialogBody').inner_text()
    native_page.locator('#dialog [data-action="editInventory"]').click()
    assert native_page.locator('#f_price').evaluate('(x)=>x.readOnly')
    native_page.locator('#f_note').fill('分装编辑')
    native_page.locator('#dialog button[type=submit]').click()
    assert native_page.evaluate("db.inventory.find(i=>i.name==='分装小罐').note==='分装编辑' && validBackup({...db,sessions:[]})")
    native_page.evaluate("go('me:profileExchange')")
    native_page.locator('#main [data-action="profileImport"]').click()
    native_page.locator('#f_json').fill('{"format":"leafora-brew-profile","version":1,"name":"回归方案","teaName":"西湖龙井","teaId":"tea001","mode":"cup","grams":3,"times":[30,45],"rounds":[{"temp":80,"water":120},{"temp":85,"water":130}],"leaf":"normal"}')
    native_page.locator('#dialog button[type=submit]').click()
    assert native_page.locator('#dialogTitle').inner_text()=='核对冲泡方案'
    native_page.locator('#dialog button[type=submit]').click()
    assert native_page.evaluate("db.profiles[0].name==='回归方案' && db.profiles[0].roundPlan[1].water===130")
    native_page.locator('#main [data-action="profileShare"]').first.click()
    assert native_page.evaluate("profileShareParse($('profileShareJson').value).name==='回归方案'")
    native_page.evaluate("closeDialog();go('me:rating')")
    assert native_page.locator('#main .ranking-index').count()>0
    native_page.evaluate("go('me:annual')")
    assert native_page.locator('#main .tea-chart-row').count()>=12
    assert native_page.evaluate("restoreBackup(JSON.stringify({...db,sessions:[]})) && warehouseVendors().length===1 && db.warehouseMoves.length===2")
    for target in ('me:warehouse','me:purchases','me:profileExchange','me:rating','me:annual'):
        native_page.evaluate('(t)=>go(t)',target)
        for width in (320,390,430):
            native_page.set_viewport_size({'width':width,'height':640})
            assert native_page.evaluate('document.documentElement.scrollWidth <= innerWidth+1'), target
    print('PASS warehouse split and transfer, purchase attribution, profile exchange, personal ranking, annual review and backup',flush=True)
    # v0.7.1: independent network policy, async connectivity changes and cache-only import.
    native_page.evaluate("""() => {
        window.net={connected:true,validated:true,metered:false,transport:'wifi',cache:true,cacheAt:Date.now()};
        window.netCalls=[];TeaAndroid.networkStatus=()=>JSON.stringify(net);
        TeaAndroid.setNetworkPolicy=(mode,metered)=>netCalls.push(['policy',mode,metered]);
        TeaAndroid.open=url=>netCalls.push(['open',url]);TeaAndroid.checkUpdate=()=>netCalls.push(['update']);
        TeaAndroid.readTeaDatabase=()=>netCalls.push(['remote']);
        TeaAndroid.readCachedTeaDatabase=()=>netCalls.push(['cache']);
        networkApplyPolicy();go('me:settings');
    }""")
    assert '联网可用' in native_page.locator('#main [data-network-state]').inner_text()
    native_page.evaluate("net.metered=true;net.transport='cellular';leaforaNetworkChanged(JSON.stringify(net))")
    assert '计费网络' in native_page.locator('#main [data-network-state]').inner_text()
    native_page.locator('#main [data-action="networkMode"][data-arg="offline"]').click()
    native_page.evaluate("checkUpdate();releasePage()")
    assert native_page.evaluate("!netCalls.some(c=>['update','open'].includes(c[0]))")
    native_page.evaluate("go('wiki');wikiImportDialog();wikiOnline()")
    assert native_page.evaluate("netCalls.at(-1)[0]==='cache'")
    native_page.evaluate("leaforaTeaDatabase(JSON.stringify([{name:'联网测试甲茶',category:'绿茶'},{name:'联网测试乙茶',category:'红茶'}]),'',true)")
    assert '缓存' in native_page.locator('#dialogBody').inner_text()
    native_page.locator('#wikiImportSearch').fill('乙茶')
    assert native_page.locator('#wikiImportRows [data-action="wikiImportOne"]').count()==1
    native_page.locator('#wikiImportRows [data-action="wikiImportOne"]').click()
    assert native_page.evaluate("allTeas().some(t=>t.name==='联网测试乙茶')&&!allTeas().some(t=>t.name==='联网测试甲茶')")
    native_page.evaluate("go('me:settings')")
    native_page.locator('#main [data-action="networkMode"][data-arg="auto"]').click()
    native_page.evaluate("checkUpdate()")
    assert native_page.evaluate("!netCalls.some(c=>c[0]==='update')")
    native_page.locator('#main [data-action="networkMetered"]').click()
    native_page.evaluate("checkUpdate()")
    assert native_page.evaluate("netCalls.at(-1)[0]==='update' && updatePending")
    native_page.locator('#main [data-action="networkMode"][data-arg="offline"]').click()
    native_page.evaluate("leaforaUpdate(JSON.stringify({tags:['v99.0.0-preview']}))")
    assert native_page.evaluate("!updatePending && !$('dialog').open")
    native_page.locator('#main [data-action="networkMode"][data-arg="online"]').click()
    native_page.evaluate("net.validated=false;leaforaNetworkChanged(JSON.stringify(net));checkUpdate()")
    assert native_page.evaluate("!updatePending && !networkDecision(db.preferences,networkInfo).allowed")
    native_page.evaluate("net.validated=true;leaforaNetworkChanged(JSON.stringify(net))")
    assert '联网可用' in native_page.locator('#main [data-network-state]').inner_text()
    native_page.locator('#main [data-action="networkAutoUpdate"]').click()
    assert native_page.evaluate("updatePending && netCalls.filter(c=>c[0]==='update').length===2")
    native_page.evaluate("leaforaUpdate(JSON.stringify({tags:['v0.7.1-preview']}));networkMaybeAutoUpdate()")
    assert native_page.evaluate("netCalls.filter(c=>c[0]==='update').length===2")
    native_page.locator('#main [data-action="networkAutoUpdate"]').click()
    native_page.locator('#main [data-action="networkMode"][data-arg="offline"]').click()
    assert native_page.evaluate("(()=>{let x=JSON.parse(JSON.stringify({...db,sessions:[]}));delete x.preferences.networkMode;return restoreBackup(JSON.stringify(x))&&db.preferences.networkMode==='offline'})()")
    print('PASS network mode switching, metered policy, cached selective import, stale update suppression, opt-in daily checks and backup policy',flush=True)
    assert not native_errors,native_errors
    print('PASS native presentation bridge: navigation, modal isolation, theme, home snapshot, quick tools and responsive compatibility styles',flush=True)
    native_page.close()
    browser.close()

