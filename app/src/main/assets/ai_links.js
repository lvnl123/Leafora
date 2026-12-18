'use strict';
// Read-only projections and an explicit whitelist of existing, validated app forms.
const AI_TOPICS=[['auto','自动关联'],['wiki','百科'],['compare','茶品对比'],['inventory','茶仓'],['brew','冲泡'],['logs','品鉴'],['profiles','方案'],['equipment','茶器与水'],['journey','计划'],['storage','储存采购'],['stats','统计'],['culture','文化'],['lab','实验'],['recipes','茶饮配方'],['collection','收藏'],['settings','设置备份']];
let aiTopic='auto',aiOrigin='',aiTools=[],aiTeaSelection=null;
function aiSourceKey(topic){return JSON.stringify([topic,aiTeaSelection?.ids||[],aiTeaSelection?.mode||'',topic==='brew'?active:'']);}
function aiTopicFor(question){
    if(aiTopic!=='auto')return aiTopic;
    const matches=[
        ['recipes',/配方|调饮|冷泡饮料/],['collection',/收藏|包装|照片|心愿/],
        ['settings',/备份|设置|权限|网络模式/],['journey',/茶席计划|计划|明天|安排/],
        ['profiles',/冲泡方案|方案库/],['equipment',/茶器|水质|tds|容量/i],
        ['storage',/储存|陈化|采购|商家|价格|消费/],['stats',/统计|年度|月份|喝了多少/],
        ['lab',/实验|变量|对照/],['logs',/品鉴|评分|日志|口味/],
        ['inventory',/茶仓|库存|剩余茶叶|选茶/],['compare',/对比|比较|区别/],
        ['brew',/冲泡|水温|苦|淡|计时|茶席/],['culture',/文化|历史|博物|茶俗/]
    ];
    return matches.find(([,pattern])=>pattern.test(question))?.[0]||aiOrigin||'wiki';
}
function aiCatalog(personal){
    return personal||typeof TEAS==='undefined'?allTeas():TEAS;
}
function aiCompareData(q,personal){
    const catalog=aiCatalog(personal), ids=aiTeaSelection?.ids||[];
    const requested=catalog.filter(t=>t.name&&q.includes(t.name));
    const selected=ids.length?ids.map(id=>catalog.find(t=>t.id===id)).filter(Boolean):requested;
    if(selected.length<2)return {提示:'请在百科选两款以上茶品，或在问题里写出茶名'};
    const mode=aiTeaSelection?.mode==='gongfu'?'gongfu':'cup', water=mode==='gongfu'?110:150;
    return {方式:mode==='gongfu'?'功夫茶':'杯泡',水量:water,茶品:selected.slice(0,6).map(t=>{
        const p=profile(t,mode,water,'normal');
        return {茶名:t.name,茶类:t.category,风味:String(t.flavor||'').slice(0,22),水温:p.temp,克数:p.grams,首泡秒:p.times[0]};
    })};
}
function aiOpenTea(ids,mode){
    if(aiRead().busy){toast('请等待当前模型任务完成');return}
    aiTeaSelection={ids:[...ids],mode};
    aiOrigin=ids.length>1?'compare':'wiki';
    aiTopic=aiOrigin;
    aiDraft=ids.length>1?'请比较这几款茶的风味和冲泡参数。':'请介绍这款茶的风味和冲泡建议。';
    closeDialog();
    go('me:ai');
}
function aiPick(rows,fields,limit=3){return (rows||[]).slice(0,limit).map(r=>Object.fromEntries(fields.filter(k=>r[k]!==undefined).map(k=>[k,typeof r[k]==='string'?r[k].slice(0,70):r[k]])))}
function aiLinkedData(q,personal){let topic=aiTopicFor(q),refs=[],data={},tools=[];const add=(label,kind,id='')=>tools.push({label,kind,id});
    add('浏览百科','route','wiki');
    if(!personal&&!['wiki','culture','compare'].includes(topic))return {topic,data:{提示:'未授权读取个人资料，请开启本地资料引用或只问通用知识'},refs:[],tools};
    switch(topic){
    case 'compare':data=aiCompareData(q,personal);refs=data.茶品?.map(t=>t.茶名)||[];add('打开茶品对比','compare');break;
    case 'inventory':{let rows=[...db.inventory].sort((a,b)=>(a.remaining||0)-(b.remaining||0));data={批次总数:rows.length,库存:aiPick(rows,['name','remaining','place','opened']).map((r,i)=>({...r,可用克数:stockFacts(db,rows[i]).available}))};refs=['茶仓实际库存'];add('管理茶仓','route','inventory');add('新建库存档案','inventory');for(const r of rows.slice(0,2))add('从 '+r.name+' 创建茶席','batchBrew',r.id);break}
    case 'brew':{let s=sessBy(active)||db.sessions[0];data={当前茶席:s?{name:s.name,temp:s.temp,grams:s.grams,water:s.water,当前泡:s.index+1,状态:statusName(s),剩余秒:Math.ceil(remaining(s)/1000)}:null};refs=['当前冲泡参数'];add('打开计时器','route','brew');add('新建茶席','brew');if(s)add('核对本席参数','editBrew',s.id);break}
    case 'logs':{const recent=[...db.logs].sort((a,b)=>new Date(b.date)-new Date(a.date));data={记录数:db.logs.length,最近品鉴:aiPick(recent,['name','score','grams','temp','water','note','flavors','date']).map(r=>({茶名:r.name,评分:r.score,用茶克数:r.grams,水温:r.temp,水量:r.water,备注:r.note,风味:r.flavors,日期:r.date}))};refs=['实际品鉴日志'];add('品鉴日志','route','me:logs');add('品鉴分析','route','me:tasting');add('品鉴对照','route','me:journeyCompare');if(recent[0]?.id)add('核对最近品鉴','editLog',recent[0].id);break}
    case 'profiles':data={冲泡方案:aiPick(db.profiles,['id','name','teaId','temp','grams','water','times'])};refs=['本地方案库'];add('方案库','route','me:profileExchange');for(const p of db.profiles.slice(0,2))add('用 '+p.name+' 创建茶席','profileBrew',p.id);break;
    case 'equipment':data={茶器:aiPick(db.gear,['name','ml','material']),水源:aiPick(db.water,['name','tds','hardness'])};refs=['茶器与水质档案'];add('茶器管理','route','me:gear');add('新增茶器','gear');add('水质档案','route','me:water');add('新增水源','water');break;
    case 'journey':data={茶席计划:aiPick(journeyPlans(),['id','title','date','teaId','grams','note'])};refs=['茶席计划'];add('查看计划','route','me:journey');add('创建计划','plan');add('茶仓选茶','route','me:teaShelf');break;
    case 'storage':data={储存批次:aiPick(db.inventory,['name','place','opened','remaining','price']),商家数量:(db.vendors||[]).length,采购快照数量:(db.purchaseArchive||[]).length};refs=['储存与采购档案'];for(const [label,path] of [['储存观察','storage'],['储存空间','warehouse'],['采购商家','purchases'],['消费分析','spending']])add(label,'route','me:'+path);break;
    case 'stats':{let counts={},grams=0;for(const l of db.logs){let c=teaBy(l.teaId)?.category||'未分类';counts[c]=(counts[c]||0)+1;grams+=Number(l.grams)||0}data={程序计算:{记录数:db.logs.length,记录用茶克数:round1(grams),茶类次数:counts,库存批次:db.inventory.length}};refs=['程序按日志计算的统计'];for(const [label,path] of [['饮茶统计','stats'],['年度回顾','annual'],['饮茶日历','calendar'],['个人排行','rating']])add(label,'route','me:'+path);break}
    case 'lab':data={实验数:db.experiments.length,实验:aiPick(db.experiments,['name','title','variable','note'])};refs=['实验档案'];add('冲泡实验室','route','me:experiments');add('创建实验','experiment');add('品鉴对照','route','me:journeyCompare');break;
    case 'recipes':data={配方:aiPick([...(typeof BASE_RECIPES!=='undefined'?BASE_RECIPES:[]),...db.recipes],['name','ingredients','steps','seconds'])};refs=['茶饮配方'];add('茶饮配方','route','me:recipes');add('新建配方','recipe');break;
    case 'collection':data={收藏茶品数:db.favorites.length,心愿茶品数:db.wishlist.length,茶器档案数:db.gear.length};refs=['本地收藏计数，不读取图片'];add('个人收藏库','route','me:collection');add('百科收藏','route','wiki');break;
    case 'settings':data={网络模式:db.preferences.networkMode,个人资料联动:db.preferences.aiPersonal===true,提示:'更改权限、网络及备份须在设置中手动确认'};refs=['本地设置'];add('设置与备份','route','me:settings');break;
    case 'culture':{let list=typeof CULTURE_ARTICLES!=='undefined'?CULTURE_ARTICLES:[],matches=list.filter(a=>q.includes(a.title)||a.title?.includes(q)).slice(0,2);data={文章:aiPick(matches,['title','summary','body'])};refs=matches.map(a=>a.title);for(const [label,path] of [['文化图书馆','culture'],['茶文化地图','cultureMap'],['时间线','timeline'],['茶器博物馆','museum'],['茶学知识','knowledge'],['资料来源','sources']])add(label,'route','me:'+path);break}
    default:data={提示:'百科资料按茶名、茶类和产区检索'};
    }return {topic,data,refs,tools};
}
function aiLinksMarkup(){return '<div class="row wrap">'+AI_TOPICS.map(([k,n])=>btn(n,'aiTopic',k,'chip '+(aiTopic===k?'active':''))).join('')+'</div><div id="aiLinkedActions" class="grid">'+aiTools.map((t,i)=>btn(esc(t.label),'aiTool',String(i),'secondary')).join('')+'</div>'}
function aiOpenFromPage(){aiTeaSelection=null;aiOrigin=page==='inventory'?'inventory':page==='brew'?'brew':page==='wiki'?'wiki':({logs:'logs',tasting:'logs',journeyCompare:'logs',profileExchange:'profiles',gear:'equipment',water:'equipment',journey:'journey',teaShelf:'inventory',storage:'storage',warehouse:'storage',purchases:'storage',spending:'storage',stats:'stats',annual:'stats',calendar:'stats',rating:'stats',experiments:'lab',culture:'culture',timeline:'culture',museum:'culture',cultureMap:'culture',knowledge:'culture',recipes:'recipes',collection:'collection',settings:'settings'})[sub]||'wiki';aiTopic=aiOrigin;aiDraft='请结合当前资料帮我分析，并给出下一步建议。';go('me:ai')}
function aiRunTool(index){const t=aiTools[index];if(!t)return;if(t.kind==='compare'){go('wiki');teaComparePlus();return}if(t.kind==='route'){if(['wiki','inventory','brew','me:recipes','me:collection','me:settings','me:logs','me:tasting','me:journeyCompare','me:profileExchange','me:gear','me:water','me:journey','me:teaShelf','me:storage','me:warehouse','me:purchases','me:spending','me:stats','me:annual','me:calendar','me:rating','me:experiments','me:culture','me:cultureMap','me:timeline','me:museum','me:knowledge','me:sources'].includes(t.id))go(t.id);return}
    if(!db.preferences.aiPersonal){toast('请先允许本地资料联动');return}
    // All writes stay in existing forms. A model response is never executed.
    switch(t.kind){case 'experiment':experimentForm();break;case 'recipe':recipeForm();break;case 'brew':newBrew();break;case 'batchBrew':if(invBy(t.id))newBrew('',t.id);break;case 'profileBrew':if(db.profiles.some(p=>p.id===t.id))newBrew('','',t.id);break;case 'editBrew':{let s=sessBy(t.id);if(s)editSession(s);break}case 'inventory':inventoryForm();break;case 'editLog':{const log=db.logs.find(l=>l.id===t.id);if(log)editLog(log);break}case 'gear':collectionForm('gear','');break;case 'water':collectionForm('water','');break;case 'plan':journeyForm();break;}
    if(aiLastAnswer?.source===aiSourceKey(aiTopicFor(aiLastQuestion))&&typeof $==='function'){let f=$('dataForm');if(f)f.insertAdjacentHTML('afterbegin','<div class="note"><b>上一条 AI 建议 · 请核对参数后保存</b><p style="white-space:pre-wrap">'+esc(aiLastAnswer.content.slice(0,1000))+'</p></div>')}
}
document.addEventListener('click',e=>{let b=e.target.closest('[data-action]');if(!b||b.disabled)return;switch(b.dataset.action){case 'aiAskTea':aiOpenTea([b.dataset.arg]);break;case 'aiAskCompare':aiOpenTea(compareIds,compareMode);break;case 'askAiHere':if(!aiRead().busy)aiOpenFromPage();else toast('请等待当前模型任务完成');break;case 'aiTopic':if(AI_TOPICS.some(([k])=>k===b.dataset.arg)){aiTopic=b.dataset.arg;aiTeaSelection=null;aiRefs=[];render()}break;case 'aiTool':if(/^\d+$/.test(b.dataset.arg))aiRunTool(+b.dataset.arg);break;}});
