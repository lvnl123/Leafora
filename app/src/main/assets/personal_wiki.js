'use strict';
// User encyclopedia is separate from immutable bundled TEAS.
const WIKI_FIELDS=['name','english','aliases','category','teaType','region','process','flavor','appearance','overview','history','storage','grade','cultivar','season','note','tags','sourceUrl','origin','parameterStatus'];
const WIKI_CATEGORIES=['绿茶','白茶','黄茶','乌龙茶','红茶','黑茶','普洱专题','日本茶','花茶及其他','自定义'];
const WIKI_TYPES=['绿茶','白茶','黄茶','乌龙茶','红茶','黑茶','普洱生茶专题','再加工茶','再加工茶或调饮','非茶树饮品','自定义'];
const WIKI_ENTRY_LIMIT=12000, WIKI_STORAGE_BYTES=16000000;
function wikiFitsStorage(w){return new TextEncoder().encode(JSON.stringify(w)).length<=WIKI_STORAGE_BYTES}
const WIKI_PHOTO_LIMIT=420000, WIKI_TOTAL_PHOTOS=5200000;
let wikiScope='all', wikiTag='', wikiLayout='list', photoDraft='', photoToken='', photoBusy=false;
function wikiData(){if(!db.wiki)db.wiki={custom:[],edits:{},hidden:[]};return db.wiki}
function validWikiPhoto(v){return typeof v==='string'&&v.length<=WIKI_PHOTO_LIMIT&&(v===''||/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(v))}
function validateWiki(w){
  if(w===undefined)return true;
  if(!w||!Array.isArray(w.custom)||w.custom.length>WIKI_ENTRY_LIMIT||!w.edits||typeof w.edits!=='object'||Array.isArray(w.edits)||!Array.isArray(w.hidden))return false;
  let ids=new Set(TEAS.map(t=>t.id)),size=0;
  const validRow=r=>{
    if(!r||typeof r!=='object'||Array.isArray(r))return false;
    for(const k of WIKI_FIELDS)if(r[k]!==undefined&&(typeof r[k]!=='string'||r[k].length>8000))return false;
    if(r.category!==undefined&&!WIKI_CATEGORIES.includes(r.category))return false;
    if(r.teaType!==undefined&&!WIKI_TYPES.includes(r.teaType))return false;
    if(r.temp!==undefined&&(!Number.isFinite(r.temp)||r.temp<0||r.temp>100))return false;
    if(r.seconds!==undefined&&(!Number.isInteger(r.seconds)||r.seconds<1||r.seconds>86400))return false;
    if(r.grams!==undefined&&(!Number.isFinite(r.grams)||r.grams<0.1||r.grams>500))return false;
    if(r.ml!==undefined&&(!Number.isInteger(r.ml)||r.ml<10||r.ml>5000))return false;
    if(r.times!==undefined&&(!Array.isArray(r.times)||r.times.length<1||r.times.length>20||r.times.some(n=>!Number.isInteger(n)||n<1||n>86400)))return false;
    if(r.photo!==undefined){if(!validWikiPhoto(r.photo))return false;size+=r.photo.length}
    return true;
  };
  for(const t of w.custom){if(!validRow(t)||typeof t.id!=='string'||!/^custom-[a-z0-9]+$/.test(t.id)||ids.has(t.id)||!t.name?.trim()||!t.category||!t.teaType||!Number.isFinite(t.temp)||!Number.isInteger(t.seconds))return false;ids.add(t.id)}
  if(Object.keys(w.edits).length>TEAS.length)return false;
  for(const [id,r] of Object.entries(w.edits))if(!TEAS.some(t=>t.id===id)||!validRow(r)||('name' in r&&!r.name.trim()))return false;
  if(w.groups!==undefined){
    if(!Array.isArray(w.groups)||w.groups.length>50)return false;
    let groupIds=new Set(),names=new Set();
    for(const g of w.groups){if(!g||typeof g.id!=='string'||!/^group-[a-z0-9]+$/.test(g.id)||groupIds.has(g.id)||typeof g.name!=='string'||!g.name.trim()||g.name.length>40||names.has(g.name)||!Array.isArray(g.ids)||g.ids.length>ids.size||new Set(g.ids).size!==g.ids.length||!g.ids.every(id=>ids.has(id)))return false;groupIds.add(g.id);names.add(g.name)}
  }
  if(w.gallery!==undefined){
    if(!w.gallery||typeof w.gallery!=='object'||Array.isArray(w.gallery)||Object.keys(w.gallery).length>ids.size)return false;
    for(const [id,pics] of Object.entries(w.gallery)){if(!ids.has(id)||!Array.isArray(pics)||pics.length>6)return false;for(const p of pics){if(!p||!['干茶','茶汤','叶底','包装','茶树','其他'].includes(p.kind)||!p.photo||!validWikiPhoto(p.photo))return false;size+=p.photo.length}}
  }
  if(w.history!==undefined&&!validateProHistory(w,ids))return false;
  return w.hidden.length<=ids.size&&w.hidden.every(id=>ids.has(id))&&size<=WIKI_TOTAL_PHOTOS;
}
function mergeTea(base,edit){let t={...base};if(edit){for(const k of [...WIKI_FIELDS,'temp','seconds','grams','ml','times','photo'])if(edit[k]!==undefined)t[k]=edit[k];t.personal=true}return t}
function allTeas(){const w=wikiData();return [...TEAS.map(t=>mergeTea(t,w.edits[t.id])),...w.custom.map(t=>({...t,custom:true,personal:true,referenceIds:[],reviewStatus:t.origin?'数据库导入':'个人自定义',parameterStatus:t.parameterStatus||'个人参数',source:t.origin||'个人录入'}))]}
function teaHidden(id){return wikiData().hidden.includes(id)}
function visibleTeas(){return allTeas().filter(t=>!teaHidden(t.id))}
function teaOptions(id){return allTeas().filter(t=>!teaHidden(t.id)||t.id===id).map(t=>[t.id,t.name+(teaHidden(t.id)?'（已隐藏）':'')])}
function wikiPicture(t,large=false){
  let cls=large?'wiki-photo-large':'wiki-photo-small';
  if(t.photo&&validWikiPhoto(t.photo))return '<img class="'+cls+'" src="'+esc(t.photo)+'" alt="'+esc(t.name+' · 个人照片')+'" loading="lazy">';
  let info=wikiPhotoInfo(t),p=info&&TEA_PHOTOS[info.id];
  let placeholder='<div class="'+cls+' wiki-photo-empty">'+(large?'暂无实拍图片':'暂无实拍')+'</div>';
  if(!p)return placeholder;
  return '<div class="wiki-photo-wrap"><img class="'+cls+'" src="photos/'+esc(info.id)+'.jpg" alt="'+esc(p[4])+'" loading="lazy" onerror="this.hidden=true;this.nextElementSibling.hidden=false"><div hidden class="'+cls+' wiki-photo-empty">'+(large?'离线照片未打包':'暂无实拍')+'</div>'+'</div>';
}
function wikiCredit(t){
  if(t.photo&&validWikiPhoto(t.photo))return '<p class="hint">个人照片 · 仅保存在本机及个人备份中</p>';
  let info=wikiPhotoInfo(t),p=info&&TEA_PHOTOS[info.id];if(!p)return '<p class="hint">暂缺有明确授权的实拍图，可自行添加照片。</p>';
  return '<p class="hint">'+esc(p[4])+' · '+esc(p[1])+' · '+esc(p[2])+' · 图片缩小并转码</p><div class="row wrap">'+btn('原图及署名','photoSource',info.id,'ghost small')+btn('许可','photoLicense',info.id,'ghost small')+'</div>';
}
function wikiForm(id=''){
  let t=teaBy(id),base=t||{name:'',category:'绿茶',teaType:'绿茶',temp:80,seconds:120};
  photoDraft=t?.photo||'';photoToken=uid();photoBusy=false;
  const text=(label,k)=>input(label,k,base[k]||'','text','maxlength="160"');
  const area=(label,k)=>textArea(label,k,base[k]||'');
  let html='<p class="hint">'+(t&&!t.custom?'个人修改单独保存；内置原始档案及资料出处不会被覆盖。':'自定义茶品可用于茶仓、冲泡、收藏和对比。')+'</p>'+
    '<div id="wikiPhotoPreview">'+(photoDraft?'<img class="wiki-photo-large" src="'+esc(photoDraft)+'" alt="个人照片">':wikiPicture(base,true))+'</div>'+
    '<div class="row wrap">'+btn('选择个人照片','wikiPickPhoto','','secondary')+btn('移除个人照片','wikiRemovePhoto','','ghost')+'</div>'+
    input('茶品名称','name',base.name,'text','required maxlength="80"')+
    '<div class="grid">'+select('专题 / 分类','category',WIKI_CATEGORIES.map(x=>[x,x]),base.category)+select('实际茶类','teaType',WIKI_TYPES.map(x=>[x,x]),base.teaType)+'</div>'+
    text('英文名','english')+text('别名','aliases')+text('产区','region')+text('茶树品种','cultivar')+text('采摘季节','season')+text('等级 / 规格','grade')+text('制作工艺','process')+text('外形','appearance')+text('风味','flavor')+
    '<div class="grid">'+input('参考水温 °C','temp',base.temp,'number','required min="0" max="100"')+input('杯泡时长 秒','seconds',base.seconds,'number','required min="1" max="86400"')+input('个人投茶量 g（选填）','grams',base.grams??'','number','min="0.1" max="500" step="0.1"')+input('对应水量 ml（选填）','ml',base.ml??'','number','min="10" max="5000"')+'</div>'+
    input('个人逐泡秒数（默认冲泡方式，逗号分隔）','times',base.times?.join(',')||'','text','maxlength="150"')+
    area('简介','overview')+area('历史与文化','history')+area('储存建议','storage')+area('个人品饮笔记','note')+text('个人标签（逗号分隔）','tags')+text('参考网址（HTTPS，可选）','sourceUrl');
  openForm(t?'编辑个人茶叶档案':'新建自定义茶品',html,d=>{
    if(photoBusy){toast('照片正在处理');return false}
    let row={};for(const k of WIKI_FIELDS)row[k]=String(d[k]||'').trim();if(t?.origin){row.origin=t.origin;row.parameterStatus='个人编辑参数'}
    if(!row.name){toast('请输入茶名');return false}
    if(row.sourceUrl&&!/^https:\/\/[^\s]+$/i.test(row.sourceUrl)){toast('请输入有效 HTTPS 网址');return false}
    row.temp=+d.temp;row.seconds=+d.seconds;
    if(d.grams&&d.ml){row.grams=+d.grams;row.ml=+d.ml}else if(d.grams||d.ml){toast('投茶量和对应水量请同时填写');return false}
    if(d.times.trim()){let ts=parseTimes(d.times);if(!ts)return false;row.times=ts}
    row.photo=photoDraft;
    const previous=db.wiki,w=JSON.parse(JSON.stringify(wikiData()));if(t)recordWikiHistory(w,id);
    if(t?.custom){let idx=w.custom.findIndex(x=>x.id===id);if(idx<0)return false;w.custom[idx]={...row,id}}
    else if(t){w.edits[id]=row}else{row.id='custom-'+uid();w.custom.unshift(row)}
    if(!validateWiki(w)||!wikiFitsStorage(w)){toast('档案数据或照片超出容量限制');return false}
    db.wiki=w;if(!save()){db.wiki=previous;return false}
    wikiLimit=24;go('wiki');toast('个人茶叶档案已保存');return true
  });
}
function wikiPhotoPick(){if(!native?.pickWikiPhoto){toast('请在 Android 应用中选择照片');return}if(photoBusy)return;photoBusy=true;try{native.pickWikiPhoto(photoToken)}catch(e){photoBusy=false;toast('无法打开相册')}}
window.leaforaWikiPhoto=(token,value,error)=>{
  if(token!==photoToken)return;photoBusy=false;
  if(error){toast(error);return}if(!value)return;
  if(!validWikiPhoto(value)){toast('图片格式或体积不支持');return}
  if(!$('wikiPhotoPreview'))return;dialogDirty=true;photoDraft=value;$('wikiPhotoPreview').innerHTML='<img class="wiki-photo-large" src="'+esc(value)+'" alt="个人照片预览">';
};
function wikiReset(t){
  if(t.custom)return;
  confirmAction('恢复内置档案','移除个人编辑、照片和笔记；原始百科内容不变。',()=>{atlasChange(w=>{recordWikiHistory(w,t.id);delete w.edits[t.id]});go('wiki')})
}
function wikiToggleHidden(t){const w=wikiData();w.hidden=teaHidden(t.id)?w.hidden.filter(x=>x!==t.id):[...w.hidden,t.id];compareIds=compareIds.filter(x=>x!==t.id);save();go('wiki')}
function wikiDelete(t){
  if(!t.custom)return;
  if([...db.inventory,...db.sessions,...db.logs,...db.profiles].some(x=>x.teaId===t.id)){toast('该茶品有关联记录，请使用隐藏而非删除');return}
  confirmAction('删除自定义茶品','将移除档案、照片及收藏；此操作不可撤销。',()=>{let w=wikiData();w.custom=w.custom.filter(x=>x.id!==t.id);if(w.history)delete w.history[t.id];if(w.gallery)delete w.gallery[t.id];if(w.groups)w.groups.forEach(g=>g.ids=g.ids.filter(x=>x!==t.id));w.hidden=w.hidden.filter(x=>x!==t.id);db.favorites=db.favorites.filter(x=>x!==t.id);db.wishlist=db.wishlist.filter(x=>x!==t.id);compareIds=compareIds.filter(x=>x!==t.id);save();go('wiki')})
}
function wikiExtra(t){return [['茶树品种','cultivar'],['采摘季节','season'],['等级 / 规格','grade'],['历史与文化','history'],['个人笔记','note'],['个人标签','tags']].filter(([n,k])=>t[k]).map(([n,k])=>'<h3>'+n+'</h3><p class="wiki-multiline">'+esc(t[k])+'</p>').join('')+(t.sourceUrl&&/^https:\/\//i.test(t.sourceUrl)?btn('个人参考资料','wikiPersonalSource',t.id,'secondary small'):'')}
