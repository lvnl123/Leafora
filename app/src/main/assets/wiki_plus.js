'use strict';
const WIKI_MAX_COMPARE=6, TEA_FILE_BYTES=18000000, TEA_PREVIEW_PAGE=50;
const EXTERNAL_TEA_PAGE='https://chinatea.house/dataset/';
let importPreview=null, importPage=0,importBusy=false,compareMode='cup',wikiPhotosOnly=false;
function normalizedName(s){return String(s||'').normalize('NFKC').toLowerCase().replace(/[\s（）()·\-]/g,'')}
function readCsv(raw){
  const rows=[];let row=[],cell='',quoted=false;
  function addRow(){if(!row.some(x=>x.trim()))return;if(rows.length>=WIKI_ENTRY_LIMIT+1)throw Error('CSV 单包最多 12,000 条');rows.push(row)}
  for(let i=0;i<raw.length;i++){let ch=raw[i];if(quoted){if(ch==='"'&&raw[i+1]==='"'){cell+='"';i++}else if(ch==='"')quoted=false;else cell+=ch}
    else if(ch==='"'&&!cell)quoted=true;else if(ch===','){row.push(cell);cell=''}else if(ch==='\n'||ch==='\r'){if(ch==='\r'&&raw[i+1]==='\n')i++;row.push(cell);addRow();row=[];cell=''}else cell+=ch}
  if(quoted)throw Error('CSV 引号未闭合');row.push(cell);addRow();
  if(rows.length<2)return [];
  let keys=rows.shift().map(k=>k.trim());
  return rows.map(r=>{let obj=Object.create(null);keys.forEach((k,i)=>{if(k!=='__proto__'&&k!=='constructor')obj[k]=r[i]||''});return obj})
}
function importCategory(value){
  let raw=String(value||'').trim(),key=raw.toLowerCase().replace(/[\s_\-]/g,'').replace(/tea$/,'');
  const map={green:'绿茶',white:'白茶',yellow:'黄茶',oolong:'乌龙茶',black:'红茶',red:'红茶',dark:'黑茶',puer:'普洱专题',"pu'er":'普洱专题',puerh:'普洱专题','pu-erh':'普洱专题',scented:'花茶及其他',herbal:'花茶及其他',japanese:'日本茶'};
  return WIKI_CATEGORIES.includes(raw)?raw:map[key]||'自定义'
}
function parseTeaPack(raw,existing,source=''){
  if(typeof raw!=='string'||raw.length>TEA_FILE_BYTES||new TextEncoder().encode(raw).length>TEA_FILE_BYTES)throw Error('资料包超过 18 MB');
  raw=raw.replace(/^\uFEFF/,'').trim();let payload;
  if(raw.startsWith('[')||raw.startsWith('{'))payload=JSON.parse(raw);else payload=readCsv(raw);
  let rows=Array.isArray(payload)?payload:payload?.teas||payload?.records||payload?.results;
  if(!Array.isArray(rows))throw Error('需要 JSON 茶品数组、teas 字段或 CSV');
  if(rows.length>WIKI_ENTRY_LIMIT)throw Error('单包最多 12,000 条');
  let names=new Set(),out=[],invalid=0,duplicates=0;
  for(const t of existing){for(const n of [t.name,t.english,...String(t.aliases||'').split(/[、,，]/)]){if(n)names.add(normalizedName(n))}}
  const str=(v,n=8000)=>typeof v==='string'?v.trim().slice(0,n):Array.isArray(v)?v.filter(x=>typeof x==='string').join('、').slice(0,n):'';
  const defaults={'绿茶':[80,120],'白茶':[90,180],'黄茶':[85,120],'乌龙茶':[95,150],'红茶':[95,180],'黑茶':[100,180],'普洱专题':[95,120],'日本茶':[70,60],'花茶及其他':[90,180],'自定义':[85,120]};
  for(const row of rows){
    if(!row||typeof row!=='object'||Array.isArray(row)){invalid++;continue}
    let name=str(row.name_zh||row.name||row['茶名']||row['名称']||row.name_en,80),english=str(row.name_en||row.english,160);
    if(!name){invalid++;continue}if(names.has(normalizedName(name))||(english&&names.has(normalizedName(english)))){duplicates++;continue}
    let category=importCategory(row.category||row.type||row['茶类']),teaType=WIKI_TYPES.includes(row.teaType)?row.teaType:WIKI_TYPES.includes(category)?category:category==='日本茶'?'绿茶':category==='花茶及其他'?'再加工茶或调饮':'自定义';
    if(category==='普洱专题')teaType=/熟|ripe|shou/i.test(name+' '+english)?'黑茶':'普洱生茶专题';
    let [temp,seconds]=defaults[category],tv=row.temp??row.temperature,sv=row.seconds??row.steep_seconds;
    let validTemp=tv!==undefined&&tv!==null&&tv!==''&&Number.isFinite(Number(tv))&&Number(tv)>=0&&Number(tv)<=100,validSeconds=sv!==undefined&&sv!==null&&sv!==''&&Number.isInteger(Number(sv))&&Number(sv)>=1&&Number(sv)<=86400;
    let r={name,english,aliases:str(row.aliases,160),category,teaType,region:str(row.region||row.origin||row['产区'],160),process:str(row.process||row.processing,160),flavor:str(row.flavor||row.flavor_primary||row.taste,300),appearance:str(row.appearance,160),overview:str(row.overview||row.description_brief||row.description),history:str(row.history),storage:str(row.storage),grade:str(row.grade,160),cultivar:str(row.cultivar,160),season:str(row.season,160),tags:str(row.tags,160),sourceUrl:source===EXTERNAL_TEA_PAGE?source:/^https:\/\/[^\s]+$/i.test(row.sourceUrl||'')?str(row.sourceUrl,1000):'',origin:source===EXTERNAL_TEA_PAGE?'China Tea House（教育及非商业资料）':source?'茶笺资料包 · '+source:str(row.origin,160)||'导入资料包',parameterStatus:validTemp&&validSeconds?'外部资料参数，未经独立实测':'缺失参数已使用茶类起始估算',temp:validTemp?Number(tv):temp,seconds:validSeconds?Number(sv):seconds};
    if(validWikiPhoto(row.photo||''))r.photo=row.photo||'';
    // External oxidation/caffeine/body are intentionally not promoted to measurements.
    names.add(normalizedName(name));if(english)names.add(normalizedName(english));out.push(r)
  }
  return {rows:out,total:rows.length,duplicates,invalid,source}
}
function wikiImportDialog(){
  openDialog('<h2>茶叶资料库中心</h2><p class="muted">只增加百科，不替换茶仓、日志、计时或已有个人档案。</p>'+
  '<div class="card"><h3>China Tea House · 中国茶资料库</h3><p>在线 JSON，支持教育及非商业用途。来源没有逐条引用及冲泡参数；导入后标记来源并采用茶类起始参数。不把估计咖啡因或氧化度当实测数据。</p>'+'<p class="network-state" data-network-state>'+esc(networkStatusLabel())+'</p>'+btn('联网读取数据库','wikiImportOnline','','primary block')+btn('读取上次缓存','wikiImportCached','','secondary block')+'<p class="hint" data-network-cache>'+esc(networkCacheLabel())+'</p>'+btn('查看原站与许可','wikiImportSource','','ghost small')+'</div>'+
  wikiSourcePacks()+atlasPacks()+'<div class="card"><h3>从本机资料包导入</h3><p>支持 JSON / CSV；字段名 name、name_zh、name_en、category、region、temp、seconds 等。重复茶名跳过。也支持 Leafora 百科导出的 teas 格式。单包最多 12,000 条、18 MB，个人百科最多 12,000 条、16 MB。</p>'+btn('选择数据库文件','wikiImportFile','','secondary block')+btn('导出个人百科资料包','wikiExport','','secondary block')+'</div>'+btn('关闭','close','','ghost block'))
}
function wikiSourcePacks(){
  return '<h3>国内外产区资料包</h3>'+WIKI_SOURCE_PACKS.map(p=>card('<h3>'+esc(p.name)+'</h3><p class="hint">'+
    esc(p.description)+' · '+p.entries.length+' 条 · 每条可查看来源</p>'+btn('离线预览','wikiSourcePack',p.id))).join('');
}
function wikiOpenSourcePack(id){
  const pack=WIKI_SOURCE_PACKS.find(p=>p.id===id);
  if(!pack)return;
  const rows=pack.entries.map(([name,english,category,region,aliases,overview,sourceUrl])=>
    ({name,english,category,region,aliases,overview,sourceUrl}));
  wikiReadPack(JSON.stringify(rows),pack.name);
}
function wikiImportRows(query=''){
  if(!importPreview)return '';
  const key=normalizedName(query), rows=[];
  importPreview.rows.forEach((tea,index)=>{
    if(!key||[tea.name,tea.english,tea.aliases,tea.region,tea.category].some(v=>normalizedName(v).includes(key)))rows.push({tea,index});
  });
  if(!rows.length)return empty('没有匹配的新条目');
  const last=Math.ceil(rows.length/TEA_PREVIEW_PAGE)-1;
  importPage=Math.max(0,Math.min(importPage,last));
  const start=importPage*TEA_PREVIEW_PAGE;
  const results=rows.slice(start,start+TEA_PREVIEW_PAGE);
  const controls=last?'<div class="row wrap">'+
    (importPage>0?btn('上一页','wikiImportPage','-1','secondary small'):'')+
    (importPage<last?btn('下一页','wikiImportPage','1','secondary small'):'')+'</div>':'';
  return '<p class="hint">'+(start+1)+'–'+(start+results.length)+' / '+rows.length+' 条匹配记录</p>'+
    results.map(({tea,index})=>'<div class="listitem row"><div class="grow"><b>'+esc(tea.name)+
      '</b><p class="hint">'+esc(tea.category)+' · '+esc(tea.region||'产区待补')+'</p></div>'+
      btn('导入','wikiImportOne',String(index),'secondary small')+'</div>').join('')+controls;
}
function wikiImportPage(delta){
  if(delta!==-1&&delta!==1)return;
  importPage+=delta;
  const rows=$('wikiImportRows');
  if(rows)rows.innerHTML=wikiImportRows($('wikiImportSearch')?.value);
}
function wikiReadPack(raw,source='',cached=false){try{importPage=0;importPreview=parseTeaPack(raw,allTeas(),source);const p=importPreview;openDialog('<h2>导入预览</h2>'+(cached?'<p class="note">当前使用上次保存的公开资料缓存，可能不是最新版本。</p>':'')+'<div class="grid grid3">'+metric(p.rows.length,'新增')+metric(p.duplicates,'重复跳过')+metric(p.invalid,'无效')+'</div><p class="hint">共读取 '+p.total+' 条。已有条目保持原样。支持搜索并单条导入，或批量导入。</p>'+(p.rows.length?'<label for="wikiImportSearch">搜索待导入茶品</label><input id="wikiImportSearch" type="search" placeholder="茶名、英文名、产区、茶类"><div id="wikiImportRows">'+wikiImportRows()+'</div>'+btn('确认一键导入 '+p.rows.length+' 条','wikiImportApply','','primary block'):'')+btn('取消','close','','secondary block'))}catch(e){toast('读取失败：'+e.message)}}
function wikiApplyPack(index=null){if(!importPreview)return;let p=importPreview;if(index!==null&&(!Number.isInteger(index)||index<0||index>=p.rows.length))return;const current=allTeas(),known=new Set(current.map(t=>normalizedName(t.name))),w=JSON.parse(JSON.stringify(wikiData()));let count=0;for(const row of (index===null?p.rows:[p.rows[index]])){let key=normalizedName(row.name);if(known.has(key))continue;known.add(key);w.custom.push({...row,id:'custom-'+uid()});count++}
  if(!validateWiki(w)||!wikiFitsStorage(w)){toast('超出百科容量（最多 12,000 条个人档案，16 MB）');return}
  const prev=db.wiki;db.wiki=w;if(!save()){db.wiki=prev;return}importPreview=null;closeDialog();atlasResetFilters();wikiScope='imported';category='全部';wikiType='全部';query='';onlyFav=false;wikiTag='';wikiPhotosOnly=false;wikiLimit=24;go('wiki');toast('已导入 '+count+' 个茶品')
}
let importOwner=null, cachedOnlinePack=null;
function wikiOnline(cacheOnly=false){if(importBusy)return;if(cachedOnlinePack){let p=cachedOnlinePack;cachedOnlinePack=null;wikiReadPack(p.raw,EXTERNAL_TEA_PAGE,true);return}let allowed=!cacheOnly&&networkAllowed(false);if(!allowed&&!networkInfo.cache&&!cacheOnly){networkAllowed();return}let method=allowed?'readTeaDatabase':'readCachedTeaDatabase';if(!native?.[method]){toast('请在 Android 客户端读取资料或缓存');return}importBusy=true;importOwner=$('dialogBody').firstElementChild;toast(allowed?'正在读取外部资料库':'正在读取上次缓存');try{native[method]()}catch(e){importBusy=false;importOwner=null;toast('读取失败')}}
window.leaforaTeaDatabase=(raw,error,cached=false)=>{importBusy=false;let owner=importOwner;importOwner=null;networkRefresh();if(error){toast(error);return}if(raw){if($('dialog').open&&$('dialogBody').firstElementChild===owner)wikiReadPack(raw,EXTERNAL_TEA_PAGE,cached||!networkAllowed(false));else{cachedOnlinePack={raw,cached};toast('资料库读取完成，请返回资料库中心查看')}}};
window.leaforaTeaPack=(raw,error)=>{if(error){toast(error);return}if(raw)wikiReadPack(raw)};
function wikiExport(){let w=wikiData(),rows=w.custom.map(t=>({...t}));for(const [id,edit] of Object.entries(w.edits)){let t=teaBy(id);if(t)rows.push(t)}let raw=JSON.stringify({format:'leafora-teas-v1',teas:rows});if(native?.exportTeaPack)native.exportTeaPack(raw);else shareText(raw,'Leafora-teas.json','application/json')}
function hasPackPhoto(id){return !!TEA_PHOTOS[id]&&TEA_PHOTO_AVAILABLE.includes(id)}
function wikiPhotoInfo(t,allowExample=false){
  if(t.photo&&validWikiPhoto(t.photo))return {id:t.id,personal:true};
  if(hasPackPhoto(t.id))return {id:t.id,exact:true};
  if(!allowExample)return null;
  let map={'绿茶':'tea001','白茶':'tea016','黄茶':'tea023','乌龙茶':'tea026','红茶':'tea041','黑茶':'tea056','普洱生茶专题':'tea061','再加工茶':'tea073','再加工茶或调饮':'tea073','非茶树饮品':'tea078'};
  let id=map[t.teaType]||map[t.category];return id&&hasPackPhoto(id)?{id,example:true}:null
}
function chartBars(rows,unit,max){
  let scale=Math.max(1,max||0,...rows.map(r=>r.value));
  return '<div class="tea-chart">'+rows.map((r,i)=>'<div class="tea-chart-row"><span>'+esc(r.label)+'</span><div class="tea-chart-track"><i style="width:'+Math.min(100,Math.max(0,r.value/scale*100))+'%;background:var(--chart-'+(i%6)+')"></i></div><b>'+esc(String(r.value))+esc(unit)+'</b></div>').join('')+'</div>'
}
function detailVisual(t,m,p,ml){
  const flavors=String(t.flavor||'').split(/[、,，;；]/).map(x=>x.trim()).filter(Boolean).slice(0,12);
  const logs=db.logs.filter(l=>l.teaId===t.id&&l.score>0),avg=logs.length?(logs.reduce((s,l)=>s+l.score,0)/logs.length).toFixed(1):null;
  return '<div class="tea-visual"><div class="grid grid3">'+metric(p.temp+'°C','参考水温')+metric(p.grams+'g','投茶量')+metric(ml+'ml','注水量')+'</div>'+
    '<h3>水温刻度</h3><div class="tea-temp-track"><span style="left:'+Math.max(0,Math.min(100,p.temp))+'%"></span></div><div class="row between hint"><span>0°C</span><span>50°C</span><span>100°C</span></div>'+
    '<h3>逐泡时长 · '+esc(modeName(m))+'</h3>'+chartBars(p.times.map((n,i)=>({label:'第 '+(i+1)+' 泡',value:n})),'s')+
    '<h3>风味标签</h3><div class="chips">'+(flavors.length?flavors.map(f=>'<span class="pill">'+esc(f)+'</span>').join(''):'<span class="hint">暂无风味描述</span>')+'</div>'+
    '<div class="grid">'+metric(logs.length,'个人评分次数')+metric(avg===null?'—':avg+'/5','个人平均评分')+'</div><p class="hint">曲线及参数为应用建议；风味标签不代表定量感官测试。</p></div>'
}
function compareChart(list){
  const ml=compareMode==='gongfu'?110:150,profiles=list.map(t=>profile(t,compareMode,ml,'normal'));
  const rows=key=>list.map((t,i)=>({label:t.name,value:key==='ratio'?Math.round(profiles[i].grams/ml*1000)/10:key==='first'?profiles[i].times[0]:profiles[i].temp}));
  const longest=Math.max(...profiles.map(p=>p.times.length));
  const curveMax=Math.max(1,...profiles.flatMap(p=>p.times)),width=320,height=166,left=35,right=10,top=15,bottom=30,span=width-left-right;
  let x=i=>left+(longest<=1?span/2:i*span/(longest-1)),y=v=>height-bottom-v/curveMax*(height-top-bottom);
  let svg='<svg viewBox="0 0 320 166" class="tea-curve" role="img" aria-label="逐泡时长折线图">';
  for(let i=0;i<3;i++){let v=curveMax*i/2,yy=y(v);svg+='<line x1="'+left+'" y1="'+yy+'" x2="'+(width-right)+'" y2="'+yy+'" stroke="var(--line)"/><text x="2" y="'+(yy+4)+'" fill="var(--muted)" font-size="10">'+Math.round(v)+'s</text>'}
  for(let i=0;i<longest;i++)if(i===0||i===longest-1||longest<=8||i%3===0)svg+='<text x="'+x(i)+'" y="157" text-anchor="middle" fill="var(--muted)" font-size="9">'+(i+1)+'</text>';
  profiles.forEach((p,i)=>{const color='var(--chart-'+i+')',points=p.times.map((v,k)=>x(k)+','+y(v)).join(' ');svg+='<polyline points="'+points+'" stroke="'+color+'" stroke-width="2" fill="none"/>'+p.times.map((v,k)=>'<circle cx="'+x(k)+'" cy="'+y(v)+'" r="2.8" fill="'+color+'"/>').join('')});
  svg+='</svg>';
  const scoreRows=list.map(t=>{let ls=db.logs.filter(l=>l.teaId===t.id&&l.score>0);return {label:t.name,value:ls.length?Math.round(ls.reduce((s,l)=>s+l.score,0)/ls.length*10)/10:null}}).filter(r=>r.value!==null);
  return '<h3>同一冲泡方式 · '+ml+' ml</h3><div class="chips">'+[['cup','杯泡'],['gongfu','功夫茶']].map(([v,n])=>btn(n,'compareMode',v,'chip '+(compareMode===v?'active':''))).join('')+'</div>'+
    '<p class="hint">按相同水量和口味偏好计算；并非标准实验测量。</p><h3>水温对比</h3>'+chartBars(rows('temp'),'°C',100)+'<h3>首泡时间</h3>'+chartBars(rows('first'),'s')+'<h3>茶水比例（每 100 ml）</h3>'+chartBars(rows('ratio'),'g')+
    '<h3>逐泡时长曲线</h3>'+svg+'<div class="tea-legend">'+list.map((t,i)=>'<span><i style="background:var(--chart-'+i+')"></i>'+esc(t.name)+'</span>').join('')+'</div><p class="hint">横轴为泡次，纵轴为建议秒数；单泡以圆点表示。</p>'+
    '<h3>个人品鉴评分</h3>'+(scoreRows.length?chartBars(scoreRows,'/5',5):'<p class="hint">暂无已评分的个人记录，不生成虚构风味雷达分数。</p>')
}
function teaComparePlus(){let list=compareIds.map(teaBy).filter(Boolean);if(list.length<2){toast('至少选择两款茶品');return}
  let fields=[['茶类','teaType'],['产区','region'],['工艺','process'],['风味','flavor'],['资料状态','reviewStatus']];
  openDialog('<h2>'+list.length+' 款茶品对比</h2><div class="chips">'+list.map(t=>btn(esc(t.name)+' ×','compareRemove',t.id,'chip active')).join('')+'</div>'+compareChart(list)+measuredRadar(list)+btn('让助手解读对比','aiAskCompare','','secondary block')+
  '<h3>档案对照表</h3><div class="tea-table-scroll"><table class="tea-table"><thead><tr><th>项目</th>'+list.map(t=>'<th>'+wikiPicture(t,false)+'<br>'+esc(t.name)+'</th>').join('')+'</tr></thead><tbody>'+fields.map(([n,k])=>'<tr><th>'+n+'</th>'+list.map(t=>'<td>'+esc(t[k]||'待补')+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'+btn('关闭','close','','primary block'))
}
function toggleAppearance(){let p=db.preferences;if(p.theme==='dark')p.theme=['jade','white','rock','matcha','red'].includes(p.lightTheme)?p.lightTheme:'jade';else{p.lightTheme=p.theme;p.theme='dark'}save();render()}

