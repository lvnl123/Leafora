'use strict';
const PRO_STANDARDS=[
 ['GB/T 30766-2014','茶叶分类','分类与加工类别','https://std.samr.gov.cn/gb/search/gbDetailed?id=71F772D7E948D3A7E05397BE0A0AB82A'],
 ['GB/T 23776-2018','茶叶感官审评方法','审评条件及方法','https://std.samr.gov.cn/gb/search/gbDetailed?id=71F772D82CD3D3A7E05397BE0A0AB82A'],
 ['GB/T 14487-2017','茶叶感官审评术语','感官审评术语','https://std.samr.gov.cn/gb/search/gbDetailed?id=71F772D8225AD3A7E05397BE0A0AB82A']
];
const PRO_PROCESS=[
 ['绿茶','摊放、杀青、揉捻或做形、干燥','以杀青抑制酶促氧化，炒青、烘青、蒸青等存在差异。'],
 ['白茶','萎凋、干燥','以萎凋和干燥为主要工序，具体制法随产品变化。'],
 ['黄茶','杀青、揉制或做形、闷黄、干燥','闷黄为关键工序，其先后顺序和条件因茶而异。'],
 ['乌龙茶','萎凋、做青、杀青、揉捻、干燥或焙火','做青调控氧化和香气形成；不同产品的焙火方式不同。'],
 ['红茶','萎凋、揉捻或揉切、氧化、干燥','揉制后酶促氧化是主要品质形成过程之一。'],
 ['黑茶','杀青、揉捻、渥堆或后发酵、干燥','湿热与微生物活动参与品质形成，具体工序依茶而异。'],
 ['普洱生茶专题','鲜叶加工、晒青毛茶、整理、可压制','生茶和熟茶不可混用工艺，存放也不等于质量必然提高。'],
 ['再加工茶','选用基础茶、窨制或拼配等再加工、整理','花茶窨制与调味茶配料不应混为一谈。']
];
const PRO_TERMS=[
 ['萎凋','加工','鲜叶失去部分水分并发生物理与生化变化。'],['杀青','加工','以加热降低鲜叶酶活性，抑制后续酶促氧化。'],['揉捻','加工','使叶片卷曲并改变组织结构，影响浸出与外形。'],['做青','加工','乌龙茶加工中摇青、晾青等相互配合的过程。'],['闷黄','加工','在适当湿热条件下促进黄茶特征形成的工序。'],['渥堆','加工','通过堆积及适当环境条件促进黑茶等后发酵品质形成。'],['焙火','加工','通过加热干燥及调节香味形成不同焙火风格。'],['窨制','加工','让茶坯吸收鲜花香气的加工方式。'],['干茶','审评','未冲泡的成品茶，可观察形状、色泽与匀整度。'],['汤色','审评','茶汤呈现的颜色、明亮度等外观特征。'],['叶底','审评','冲泡后展开的茶叶，可观察色泽、嫩度及均匀程度。'],['回甘','感官','饮茶后口腔感受到的后续甘甜，个人体验可能不同。'],['生津','感官','饮茶时或饮后口腔唾液分泌的主观感受。'],['涩感','感官','口腔收敛、干涩等触觉体验，不等于苦味。'],['鲜爽','感官','鲜味与爽口感的综合描述。'],['醇厚','感官','描述茶汤厚度与醇和感的日常品鉴用语。'],['茶水比','冲泡','投茶质量与注水体积的比例，本应用可用 g/100 ml 表示。'],['出汤','冲泡','将茶汤与茶叶分离，以控制本泡浸泡过程。']
];
let bulkMode=false,bulkIds=new Set();
function wikiTools(){
 const groups=[
  ['茶品档案','',[
   ['资料库中心','导入与导出档案','box','wikiImport'],['新增茶品','创建个人档案','plus','wikiNew'],...(native?.pickVision?[['茶图识别','读取包装和图片','spark','visionStart']]:[])]],
  ['茶叶知识','了解产区、品种与制作方式',[
   ['茶区地图','查看产地分布','globe','atlasMap'],['茶树品种','关联品种档案','leaf','atlasCultivars'],
   ['加工工艺','典型制作流程','flask','proProcesses'],['专业术语','查询茶叶术语','book','proTerms'],
   ['国家标准','官方标准索引','note','proStandards'],['百科总览','档案分布统计','chart','atlasOverview']]],
  ['个人管理','整理自己的百科与照片',[
   ['我的分类','收藏专题与分类','box','atlasGroups'],['批量管理','统一标签与收藏','settings','proBulk'],
   ['图片管理','图鉴、容量与备份','spark','proMedia']]]
 ];
 const section=(g)=>'<section class="wiki-tool-section"><div class="wiki-tool-heading"><h3>'+g[0]+'</h3>'+(g[1]?'<p>'+g[1]+'</p>':'')+'</div><div class="wiki-tool-grid">'+g[2].map(([name,desc,ic,action],i)=>'<button type="button" class="wiki-tool-card'+(g[2].length%2&&i===g[2].length-1?' wiki-tool-wide':'')+'" data-action="'+action+'">'+icon(ic)+'<span class="wiki-tool-text"><strong>'+name+'</strong><small>'+desc+'</small></span><span class="wiki-tool-arrow" aria-hidden="true">›</span></button>').join('')+'</div></section>';
 openDialog('<h2>百科工具</h2>'+groups.map(section).join(''));
}
function wikiFilters(){let scope=[['all','全部档案'],['imported','数据库导入'],['personal','个人编辑'],['custom','自定义'],['hidden','已隐藏']];openForm('筛选与排序',select('档案范围','scope',scope,wikiScope)+select('专题 / 分类','cat',cats.map(x=>[x,x]),category)+select('实际茶类','type',teaTypes.map(x=>[x,x]),wikiType)+select('排序','sort',[['default','默认顺序'],['name','茶名'],['temp','水温从低到高']],wikiSort)+'<label class="row atlas-check"><input type="checkbox" name="fav" '+(onlyFav?'checked':'')+'>仅收藏</label><label class="row atlas-check"><input type="checkbox" name="photos" '+(wikiPhotosOnly?'checked':'')+'>仅实拍</label>'+btn('重置所有筛选','proFilterReset','','ghost block'),d=>{atlasResetFilters();wikiScope=d.scope;category=d.cat;wikiType=d.type;wikiSort=d.sort;onlyFav=!!d.fav;wikiPhotosOnly=!!d.photos;wikiLimit=24;render();return true},'应用筛选')}
function resetProFilter(){atlasResetFilters();category='全部';wikiType='全部';wikiScope='all';wikiSort='default';onlyFav=false;wikiPhotosOnly=false;wikiTag='';wikiLimit=24;closeDialog();render()}
function proFilterSummary(){let out=[];if(wikiScope!=='all')out.push(({imported:'数据库导入',personal:'个人编辑',custom:'自定义',hidden:'已隐藏'})[wikiScope]||wikiScope);if(wikiType!=='全部')out.push(wikiType);if(onlyFav)out.push('收藏');if(wikiPhotosOnly)out.push('实拍');if(wikiSort!=='default')out.push(wikiSort==='name'?'茶名排序':'水温排序');let a=atlasFilterLabel();if(a)out.push(a);return out.length?'<div class="row between pro-active"><span>'+esc(out.join(' · '))+'</span>'+btn('清除','proFilterReset','','ghost small')+'</div>':''}
function processBlock(row){return '<h3>'+esc(row[0])+'</h3><div class="pro-flow">'+row[1].split('、').map((v,i)=>'<span><small>'+(i+1)+'</small>'+esc(v)+'</span>').join('')+'</div><p class="hint">'+esc(row[2])+'</p>'}
function processFor(t){return PRO_PROCESS.find(r=>r[0]===t.teaType)||PRO_PROCESS.find(r=>r[0]===t.category)}
function proProcesses(){openDialog('<h2>茶叶加工工艺</h2><p class="hint">以下为编辑整理的典型流程，不是操作规程或逐茶认证的生产参数。</p>'+PRO_PROCESS.map(r=>'<div class="card">'+processBlock(r)+btn('浏览茶品','proProcessBrowse',r[0],'secondary small')+'</div>').join('')+btn('分类标准','proStandards','','ghost block'))}
function proTerms(){openDialog('<h2>专业术语</h2><p class="hint">入门释义为编辑整理，不是国家标准逐字原文。</p><input class="search" id="proTermSearch" placeholder="搜索术语、分类或释义"><div id="proTermList">'+proTermList('')+'</div>')}
function proTermList(q){return PRO_TERMS.filter(r=>r.join(' ').toLowerCase().includes(String(q).trim().toLowerCase())).map(r=>'<div class="listitem"><b>'+esc(r[0])+'</b> '+pill(r[1])+'<p>'+esc(r[2])+'</p></div>').join('')||empty('没有匹配术语')}
function proStandards(){openDialog('<h2>国家标准索引</h2><p class="hint">首批3项推荐性国家标准，官方平台可查询状态及全文。本应用冲泡建议不等同于审评标准。</p>'+PRO_STANDARDS.map((r,i)=>'<div class="card"><b>'+esc(r[0])+'</b><h3>'+esc(r[1])+'</h3><p>'+esc(r[2])+'</p>'+btn('官方标准页面','proStandardSource',String(i),'secondary small')+'</div>').join(''))}
function proDetail(t){let row=processFor(t);return (row?'<div class="card">'+processBlock(row)+btn('全部工艺','proProcesses','','ghost small')+'</div>':'')+'<div class="row wrap">'+btn('专业术语','proTerms','','ghost small')+btn('相关标准','proStandards','','ghost small')+btn('编辑历史','proHistory',t.id,'secondary small')+'</div>'}
function historySnapshot(w,id){let custom=w.custom.find(t=>t.id===id);let row=custom||w.edits[id];if(!row)return null;let result={};for(let k of [...WIKI_FIELDS,'temp','seconds','grams','ml','times'])if(row[k]!==undefined)result[k]=row[k];return result}
function recordWikiHistory(w,id){w.history=w.history||{};let row=historySnapshot(w,id);let log=w.history[id]||[];log.unshift({date:Date.now(),row});w.history[id]=log.slice(0,5);let keys=Object.keys(w.history);while(keys.length>100){delete w.history[keys.shift()]}while(JSON.stringify(w.history).length>350000){let oldest=Object.keys(w.history).sort((a,b)=>w.history[a].at(-1).date-w.history[b].at(-1).date)[0];if(!oldest)break;w.history[oldest].pop();if(!w.history[oldest].length)delete w.history[oldest]}}
function validateProHistory(w,ids){if(w.history===undefined)return true;if(!w.history||typeof w.history!=='object'||Array.isArray(w.history)||Object.keys(w.history).length>100||JSON.stringify(w.history).length>350000)return false;for(let [id,ls] of Object.entries(w.history)){if(!ids.has(id)||!Array.isArray(ls)||ls.length>5)return false;for(let h of ls){if(!h||!Number.isFinite(h.date)||!(h.row===null||(h.row&&typeof h.row==='object'&&!Array.isArray(h.row))))return false;if(h.row){for(let [k,v] of Object.entries(h.row)){if(WIKI_FIELDS.includes(k)){if(typeof v!=='string'||v.length>8000)return false}else if(k==='times'){if(!Array.isArray(v)||v.length<1||v.length>20||v.some(x=>!Number.isInteger(x)||x<1||x>86400))return false}else if(!['temp','seconds','grams','ml'].includes(k)||!Number.isFinite(v))return false}}}}return true}
function proHistory(t){let ls=wikiData().history?.[t.id]||[];openDialog('<h2>'+esc(t.name)+' · 编辑历史</h2><p class="hint">从本版起保存最近5次文本及参数修改前的状态；不复制图片、分类或品鉴记录。</p>'+(ls.length?ls.map((h,i)=>'<div class="listitem"><b>'+esc(new Date(h.date).toLocaleString())+'</b><p>'+esc(h.row?.name||'原始内置档案')+'</p>'+btn('预览 / 恢复','proHistoryView',t.id+'|'+i,'secondary small')+'</div>').join(''):empty('尚无编辑历史')))}
function proHistoryView(arg){let [id,n]=arg.split('|'),t=teaBy(id),h=wikiData().history?.[id]?.[+n];if(!t||!h)return;let row=h.row||TEAS.find(x=>x.id===id);if(!row)return;let fields=[['名称','name'],['分类','category'],['产区','region'],['工艺','process'],['风味','flavor'],['水温','temp'],['时长','seconds'],['笔记','note'],['标签','tags']];openDialog('<h2>历史版本对照</h2>'+fields.map(([n,k])=>'<div class="listitem"><b>'+n+'</b><p class="muted">现在：'+esc(String(t[k]??'—'))+'</p><p>历史：'+esc(String(row[k]??'—'))+'</p></div>').join('')+btn('恢复此版本','proHistoryRestore',arg,'primary block')+btn('返回历史','proHistory',id,'ghost block'))}
function proRestore(arg){let [id,n]=arg.split('|'),h=wikiData().history?.[id]?.[+n],t=teaBy(id);if(!h||!t)return;confirmAction('恢复历史版本','恢复文字及冲泡参数，保留当前照片；本次恢复也记录历史。',()=>{if(atlasChange(w=>{recordWikiHistory(w,id);let custom=w.custom.find(x=>x.id===id),photo=(custom||w.edits[id])?.photo;if(custom&&h.row){let at=w.custom.findIndex(x=>x.id===id);w.custom[at]={...h.row,id,...(photo?{photo}:{})}}else if(!custom){if(h.row||photo)w.edits[id]={...(h.row||{}),...(photo?{photo}:{})};else delete w.edits[id]}})){render();toast('历史版本已恢复')}})}
function proBulk(){closeDialog();bulkMode=!bulkMode;bulkIds.clear();if(page!=='wiki')go('wiki');else render()}
function bulkBar(){return bulkMode?'<div class="pro-bulk row wrap"><b>已选 '+bulkIds.size+' 项</b>'+btn('选中当前页','proBulkAll','','ghost small')+btn('批量操作','proBulkActions','','primary small')+btn('退出','proBulk','','ghost small')+'</div>':''}
function bulkPick(id){if(bulkIds.has(id))bulkIds.delete(id);else bulkIds.add(id);render()}
function bulkActions(){if(!bulkIds.size){toast('先选择茶品');return}let gs=wikiData().groups||[];openForm('批量管理 · '+bulkIds.size+' 项',select('操作','operation',[['favorite','加入收藏'],['unfavorite','取消收藏'],['hide','隐藏档案'],['unhide','恢复显示'],['group','加入自定义分类'],['tag','添加标签']],'favorite')+select('分类（加入分类时使用）','group',[['','请选择'],...gs.map(g=>[g.id,g.name])],'')+input('标签（添加标签时使用）','tag','','text','maxlength="40"'),d=>{let ids=[...bulkIds].filter(id=>teaBy(id));let prev=db.favorites;if(d.operation==='favorite'||d.operation==='unfavorite'){db.favorites=d.operation==='favorite'?[...new Set([...prev,...ids])]:prev.filter(x=>!ids.includes(x));if(!save()){db.favorites=prev;return false}}else{if(d.operation==='group'&&!gs.some(g=>g.id===d.group)){toast('请选择已有分类');return false}if(d.operation==='tag'&&!d.tag.trim()){toast('请输入标签');return false}if(!atlasChange(w=>{if(d.operation==='hide')w.hidden=[...new Set([...w.hidden,...ids])];if(d.operation==='unhide')w.hidden=w.hidden.filter(x=>!ids.includes(x));if(d.operation==='group'){let g=w.groups.find(g=>g.id===d.group);g.ids=[...new Set([...g.ids,...ids])]}if(d.operation==='tag')for(let id of ids){recordWikiHistory(w,id);let r=w.custom.find(x=>x.id===id);if(!r)r=w.edits[id]||(w.edits[id]={});r.tags=[...new Set(String(r.tags||teaBy(id)?.tags||'').split(/[、,，]/).filter(Boolean).concat(d.tag.trim()))].join('、')}}))return false}compareIds=compareIds.filter(id=>!teaHidden(id));bulkIds.clear();render();toast('批量处理完成');return true},'执行')}
function proMedia(){let w=wikiData(),rows=allTeas().filter(t=>t.photo||galleryRows(t.id).length),size=rows.reduce((s,t)=>s+(t.photo?.length||0)+galleryRows(t.id).reduce((n,p)=>n+p.photo.length,0),0);openDialog('<h2>图片资源管理</h2><div class="grid">'+metric(TEA_PHOTO_AVAILABLE.length,'内置实拍')+metric(rows.length,'有个人图片茶品')+metric((size/1000000).toFixed(2)+' MB','个人编码体积')+metric((WIKI_TOTAL_PHOTOS/1000000).toFixed(1)+' MB','图片容量')+'</div><div class="progress"><span style="width:'+Math.min(100,size/WIKI_TOTAL_PHOTOS*100)+'%"></span></div><p class="hint">附图可选择高清模式（长边最多1440像素，JPEG压缩）；个人封面仍为标准尺寸。照片不是无损原图。完整JSON备份包含图片。</p>'+rows.map(t=>'<div class="listitem row">'+wikiPicture(t,false)+'<div class="grow"><b>'+esc(t.name)+'</b><p class="hint">'+(t.photo?1:0)+' 张封面 · '+galleryRows(t.id).length+' 张附图</p></div>'+btn('管理','tea',t.id,'secondary small')+'</div>').join('')+btn('导出完整备份','backup','','secondary block'))}
let dialogDirty=false,dialogProtected=false,backdropDown=false;
function dialogOutside(el,x,y){let r=el.getBoundingClientRect();return x<r.left||x>r.right||y<r.top||y>r.bottom}
function requestDialogDismiss(explicit=false){if(!$('dialog').open)return;if(!explicit&&(dialogDirty||dialogProtected)){toast('正在编辑或确认，请使用顶部关闭按钮');return}if(dialogDirty&&!window.confirm('尚有未保存的修改，确定关闭？'))return;closeDialog();render()}
function setupDialogDismiss(){let d=$('dialog'),layer=$('modalLayer');d.addEventListener('pointerdown',e=>{backdropDown=e.target===d&&dialogOutside(d,e.clientX,e.clientY)});d.addEventListener('click',e=>{if(backdropDown&&e.target===d&&dialogOutside(d,e.clientX,e.clientY)){e.preventDefault();requestDialogDismiss()}backdropDown=false});d.addEventListener('input',e=>{if(e.target.closest('form')&&!e.target.matches('.visual-search'))dialogDirty=true});d.addEventListener('change',e=>{if(e.target.closest('form'))dialogDirty=true});d.addEventListener('cancel',e=>{e.preventDefault();requestDialogDismiss(true)});
 // The Android compatibility layer is not a browser top-layer modal. It uses its
 // own backdrop, with exactly the same dirty/protected-form dismissal rules.
 layer?.addEventListener('pointerdown',e=>{if(e.target===layer)backdropDown=true});
 layer?.addEventListener('click',e=>{if(e.target===layer&&backdropDown){e.preventDefault();requestDialogDismiss()}backdropDown=false});
 document.addEventListener('keydown',e=>{
  if(!nativeShellEnabled()||!d.open)return;
  if(e.key==='Escape'){e.preventDefault();requestDialogDismiss(true);return}
  if(e.key!=='Tab')return;
  const items=[...d.querySelectorAll('button:not([disabled]), input:not([disabled]):not([type=hidden]), select:not([disabled]), textarea:not([disabled]), a[href], summary, [tabindex="0"]')].filter(x=>x.getClientRects().length);
  if(!items.length){e.preventDefault();return}
  if(!d.contains(document.activeElement)||(e.shiftKey&&document.activeElement===items[0])||(!e.shiftKey&&document.activeElement===items.at(-1))){
   e.preventDefault();(e.shiftKey?items.at(-1):items[0]).focus()
  }
 });
}
