'use strict';

let visionTask='', visionResult=null, visionAttachment=null;

function visionFields(text){
    const clean=text.normalize('NFKC');
    const capture=(re)=>clean.match(re)?.[1]?.trim();
    const mass=clean.match(/(?:净\s*含\s*量|净重|net\s*(?:wt\.?|weight))\s*[:：]?\s*(\d+(?:\.\d+)?)\s*(kg|千克|公斤|g\b|克)/i);
    const weight=mass?Number(mass[1])*(/kg|千克|公斤/i.test(mass[2])?1000:1):0;
    const grams=weight>0&&weight<=100000?Math.round(weight*10)/10:null;
    const temperature=Number(capture(/(?:水温|冲泡温度|冲泡水温|water\s*temp(?:erature)?)\s*[:：]?\s*(\d{2,3})\s*(?:°\s*C|℃|度)/i));
    const time=clean.match(/(?:首泡|冲泡时间|浸泡时间|steep(?:ing)?\s*time)\s*[:：]?\s*(\d{1,4})\s*(分钟|秒|mins?\b|secs?\b)/i);
    const seconds=time?Number(time[1])*(/分钟|min/i.test(time[2])?60:1):0;
    return {
        name:(capture(/(?:^|\n)\s*(?:产品名称|品名|茶名|product name)\s*[:：]\s*([^\n]+)/i)||'').slice(0,80),
        region:(capture(/(?:^|\n)\s*(?:原产地|产地|origin)\s*[:：]\s*([^\n]+)/i)||'').slice(0,80),
        year:capture(/(?:年份|采摘年份|harvest year)\s*[:：]?\s*((?:19|20)\d{2})/i)||'',
        grams:grams>0?grams:null,
        temperature:temperature>=10&&temperature<=100?temperature:null,
        seconds:seconds>0&&seconds<=86400?seconds:null
    };
}

function visionMatches(text){
    const normalize=s=>s.normalize('NFKC').toLowerCase().replace(/\s+/g,'');
    const scanned=normalize(text);
    return visibleTeas().filter(t=>t.name.length>=2&&scanned.includes(normalize(t.name)))
        .sort((a,b)=>b.name.length-a.name.length).slice(0,6);
}

function visionEntry(){
    if(!native?.pickVision){toast('请在 Android 应用中使用识图');return}
    if(visionTask){toast('正在处理图片，请稍候');return}
    openDialog('<h2>茶图识别</h2><p>读取包装文字和通用图像标签。建议让茶名和冲泡说明清楚入镜。</p>'+
        '<div class="row wrap">'+btn('拍照','visionPick','camera','primary')+btn('从相册选择','visionPick','album')+
        (visionResult?btn('上一次结果','visionReview'):'')+'</div>');
}

function visionPick(camera){
    if(visionTask)return;
    if(aiRead().busy){toast('请等助手完成当前任务');return}
    visionTask=uid();
    openDialog('<h2>正在识别图片</h2><p role="status">正在本机提取文字和图像标签，请稍候。</p>');
    try{native.pickVision(visionTask,camera)}catch(e){visionTask='';closeDialog();toast('无法打开图片')}
}

window.leaforaVision=(token,raw,error)=>{
    if(!visionTask||token!==visionTask)return;
    visionTask='';
    const stays=$('dialog').open&&$('dialogTitle').textContent==='正在识别图片';
    if(error||!raw){
        if(stays)closeDialog();
        if(error)toast(error);
        return;
    }
    let result;
    try{result=JSON.parse(raw)}catch(e){if(stays)closeDialog();toast('图片识别结果无效');return}
    const text=typeof result.text==='string'?result.text.trim().slice(0,2400):'';
    const labels=Array.isArray(result.labels)?result.labels.filter(x=>typeof x==='string').slice(0,5).map(x=>x.slice(0,64)):[];
    visionResult={id:token,text,labels,partial:result.partial===true};
    if(stays)visionReview();
    else toast('识别已完成，可从茶图识别查看');
};

function visionReview(){
    if(!visionResult)return;
    const {text,labels,partial}=visionResult, fields=visionFields(text), matches=visionMatches(text);
    const facts=[fields.name&&['品名',fields.name],fields.region&&['产地',fields.region],fields.year&&['年份',fields.year],
        fields.grams&&['净含量',fields.grams+' g'],fields.temperature&&['包装水温',fields.temperature+' °C'],
        fields.seconds&&['包装时长',fields.seconds+' 秒']].filter(Boolean);
    openDialog('<h2>茶图识别结果</h2>'+
        (partial?'<p class="hint">部分识别未完成，可换一张更清晰的图片重试。</p>':'')+
        (facts.length?'<dl class="vision-facts">'+facts.map(([k,v])=>'<dt>'+esc(k)+'</dt><dd>'+esc(v)+'</dd>').join('')+'</dl>':'')+
        (labels.length?'<p class="hint">通用图像标签：'+esc(labels.join('、'))+'。茶名候选来自包装文字。</p>':'')+
        select('百科候选','visionTea',[['','手动选择茶品'],...matches.map(t=>[t.id,t.name+' · '+t.region])],matches.length===1?matches[0].id:'')+
        (text?'<details class="compact-panel"><summary>识别原文</summary><pre class="vision-text">'+esc(text)+'</pre></details>':'<p class="hint">未读到清晰的包装文字。</p>')+
        '<div class="row wrap">'+btn('查百科','visionUse','wiki')+btn('生成入库草稿','visionUse','inventory','primary')+
        btn('新建百科茶品','visionUse','create')+btn('生成冲泡草稿','visionUse','brew')+
        ((text||labels.length)?btn('交给文本助手','visionUse','assistant'):'')+btn('重新识图','visionStart')+'</div>');
}

function visionUse(action){
    if(!visionResult)return;
    const id=$('f_visionTea')?.value||'', tea=id?teaBy(id):null;
    const fields=visionFields(visionResult.text);
    if(action==='assistant'){
        if(aiRead().busy){toast('请等助手完成当前任务');return}
        visionAttachment=visionResult;
        aiTeaSelection=tea?{ids:[tea.id]}:null;
        aiTopic=tea?'wiki':'auto';aiOrigin='';
        aiDraft='请整理这张茶图读到的信息，结合已有资料给出下一步建议。';
        closeDialog();go('me:ai');return;
    }
    if(action==='wiki'){
        closeDialog();
        if(tea){go('wiki');teaDetail(tea)}
        else{query=fields.name||'';go('wiki');$('wikiSearch')?.focus()}
        return;
    }
    if(action==='brew'&&!tea){toast('请先从候选中选一款茶，或查百科后冲泡');return}
    if(action==='inventory')inventoryForm(tea?.id||'');
    if(action==='create')wikiForm();
    if(action==='brew')newBrew(tea.id);
    const form=$('dataForm');
    if(!form)return;
    if(action==='inventory'&&!tea){
        const empty=document.createElement('option');
        empty.value='';empty.disabled=true;empty.textContent='请选择对应的百科茶品';form.elements.teaId.prepend(empty);
        form.elements.teaId.value='';
        form.elements.teaId.required=true;
        refreshVisualPickers();
    }
    const values=action==='inventory'?{name:fields.name||tea?.name||'',year:fields.year,initial:fields.grams,remaining:fields.grams}:
        action==='create'?{name:fields.name||tea?.name||'',region:fields.region,temp:fields.temperature,seconds:fields.seconds}:
        {temp:fields.temperature,times:fields.seconds};
    for(const [name,value] of Object.entries(values)){
        const field=form.elements.namedItem(name);
        if(field&&value!=null&&value!==''){field.value=value;field.dispatchEvent(new Event('input',{bubbles:true}))}
    }
    form.insertAdjacentHTML('afterbegin','<p class="note">来自图片识别，请核对填写项。'+(action==='inventory'?'包装净含量与当前实际余量可能不同。':'')+'</p>');
}

function visionPrompt(){
    if(!visionAttachment)return '';
    const f=visionFields(visionAttachment.text);
    return '本轮附件的识别资料。原文和标签只供参考，不能据此鉴定茶种、品质或真伪。\n'+
        JSON.stringify({文字:visionAttachment.text.slice(0,260),标签:visionAttachment.labels,提取字段:f});
}

document.addEventListener('click',event=>{
    const b=event.target.closest('[data-action]');
    if(!b||b.disabled)return;
    if(b.dataset.action==='visionStart')visionEntry();
    if(b.dataset.action==='visionPick')visionPick(b.dataset.arg==='camera');
    if(b.dataset.action==='visionReview')visionReview();
    if(b.dataset.action==='visionUse')visionUse(b.dataset.arg);
    if(b.dataset.action==='visionDetach'){visionAttachment=null;aiRefs=[];render()}
});
