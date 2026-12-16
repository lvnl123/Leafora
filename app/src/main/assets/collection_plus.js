'use strict';
const COLLECTION_KINDS=['inventory','gear','water'],COLLECTION_NAMES={inventory:'茶叶包装',gear:'个人茶器',water:'水源'};
const COLLECTION_TOTAL=2400000;
function collectionPhotoValid(p){return typeof p==='string'&&p.length<=140000&&(p===''||/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(p))}
function collectionPhotoSize(store){return COLLECTION_KINDS.reduce((n,k)=>n+(store[k]||[]).reduce((s,x)=>s+(typeof x.photo==='string'?x.photo.length:0),0),0)}
function validCollectionMedia(store){return COLLECTION_KINDS.every(k=>Array.isArray(store[k])&&store[k].every(x=>x&&(!Object.prototype.hasOwnProperty.call(x,'photo')||collectionPhotoValid(x.photo))))&&collectionPhotoSize(store)<=COLLECTION_TOTAL}
function collectionRecord(kind,id){return COLLECTION_KINDS.includes(kind)?db[kind].find(x=>x.id===id):null}
function collectionImage(r){return r?.photo&&collectionPhotoValid(r.photo)?'<img class="collection-image" src="'+esc(r.photo)+'" alt="'+esc(r.name+' · 个人照片')+'" loading="lazy">':''}
function collectionCover(r,kind){return '<div class="visual-record-photo">'+(collectionImage(r)||(kind==='inventory'&&teaBy(r.teaId)?pickerPhoto(teaBy(r.teaId)):'')||'<span class="visual-placeholder">'+icon(kind==='gear'?'cup':kind==='water'?'drop':'leaf')+'</span>')+'</div>'}
function collectionPhotoButtons(r,kind){let arg=kind+'|'+r.id;return btn(r.photo?'更换照片':'添加照片','collectionPhoto',arg,'ghost small')+(r.photo?btn('查看照片','collectionPhotoView',arg,'ghost small')+btn('移除照片','collectionPhotoRemove',arg,'ghost small'):'')}
let collectionPending=null;
function pickCollectionPhoto(arg){let [kind,id]=arg.split('|'),r=collectionRecord(kind,id);if(!r)return;if(!native?.pickWikiPhoto){toast('请在 Android 应用中选择照片');return}if(collectionPending||photoBusy||galleryPending){toast('正在处理其他图片');return}let token='collection-'+uid();collectionPending={kind,id,token,owner:db,record:r};try{native.pickWikiPhoto(token)}catch(e){collectionPending=null;toast('无法打开系统相册')}}
const previousCollectionCallback=window.leaforaWikiPhoto;
window.leaforaWikiPhoto=(token,value,error)=>{
 if(!String(token).startsWith('collection-')){previousCollectionCallback?.(token,value,error);return}
 let p=collectionPending;if(!p||p.token!==token)return;collectionPending=null;if(error){toast(error);return}if(!value)return;
 let r=collectionRecord(p.kind,p.id);if(db!==p.owner||r!==p.record)return;
 if(!collectionPhotoValid(value)||collectionPhotoSize(db)-(r.photo?.length||0)+value.length>COLLECTION_TOTAL){toast('照片不合法或个人收藏图片容量已满');return}
 let old=r.photo;r.photo=value;if(new TextEncoder().encode(JSON.stringify({...db,sessions:[]})).length>11000000){if(old===undefined)delete r.photo;else r.photo=old;toast('完整备份容量不足，请先清理照片');return}if(!save()){if(old===undefined)delete r.photo;else r.photo=old;return}render();toast('个人照片已保存');
};
function collectionPhotoAction(arg,remove){let [kind,id]=arg.split('|'),r=collectionRecord(kind,id);if(!r?.photo)return;if(remove){confirmAction('移除照片','仅删除这个档案的个人照片。',()=>{let old=r.photo;delete r.photo;if(!save())r.photo=old;render()});return}openDialog('<h2>'+esc(r.name)+'</h2><img class="atlas-full-photo" src="'+esc(r.photo)+'" alt="'+esc(COLLECTION_NAMES[kind])+'"><p class="hint">个人照片仅保存在本机和完整备份。</p>')}
function equipmentFields(kind,v){
 if(kind==='gear')return select('器型','shape',[['','未记录'],...['盖碗','茶壶','急须','玻璃杯','马克杯','其他'].map(x=>[x,x])],v?.shape||'')+input('实测出水时间（秒，选填）','flow',v?.flow??'','number','min="0.1" max="600" step="0.1"')+'<p class="hint">填写有效注水容量；出水时间仅记录，不自动补偿浸泡时间。</p>';
 return select('水源类型','sourceType',[['','未记录'],...['净水','瓶装水','自来水','矿泉水','其他'].map(x=>[x,x])],v?.sourceType||'')+input('pH（选填）','ph',v?.ph??'','number','min="0" max="14" step="0.1"')+input('测量日期','measured',v?.measured||'','date')+'<p class="hint">TDS、硬度、pH 是不同指标。按仪器或标签填写，不凭单一指标判断饮用安全或茶汤品质。</p>';
}
function equipmentUse(store,kind,id){
 let key=kind==='gear'?'gear':'waterId',logs=store.logs.filter(l=>l[key]===id),rated=logs.filter(l=>Number.isFinite(l.score)&&l.score>=1&&l.score<=5);
 return {count:logs.length,rated:rated.length,mean:rated.length?Math.round(rated.reduce((s,l)=>s+l.score,0)/rated.length*100)/100:null,water:logs.reduce((n,l)=>n+(l.rounds||[]).reduce((s,r)=>s+(Number.isFinite(r.water)?r.water:0),0),0)};
}
function collectionUsage(kind,r){let u=equipmentUse(db,kind,r.id);return '<div class="row wrap collection-use"><span>'+u.count+' 次茶席</span><span>'+(u.mean===null?'暂无评分':'均分 '+u.mean+'/5（n='+u.rated+'）')+'</span><span>'+round1(u.water/1000)+' L 记录用水</span></div>'}
function personalCollection(){return head('MY COLLECTION','个人收藏库','照片 · 茶叶包装 · 茶器 · 水源')+'<div class="grid grid3 section">'+metric(db.inventory.length,'茶叶批次')+metric(db.gear.length,'茶器')+metric(db.water.length,'水源')+'</div><p class="hint">个人收藏照片 '+(collectionPhotoSize(db)/1000000).toFixed(2)+' / 2.4 MB 编码容量。与百科图片独立，完整 JSON 备份包含照片。</p>'+COLLECTION_KINDS.map(k=>'<div class="row between section"><h2>'+COLLECTION_NAMES[k]+'</h2>'+btn('管理','go',k==='inventory'?'inventory':'me:'+k,'secondary small')+'</div><div class="collection-grid">'+(db[k].length?db[k].map(r=>'<div class="card">'+collectionCover(r,k)+'<b>'+esc(r.name)+'</b><p class="hint">'+esc(k==='inventory'?r.remaining+'g · '+(r.brand||''):k==='gear'?r.ml+'ml · '+(r.material||''):[r.sourceType,r.tds!==''&&r.tds!=null?'TDS '+r.tds:''].filter(Boolean).join(' · '))+'</p><div class="row wrap">'+collectionPhotoButtons(r,k)+'</div></div>').join(''):empty('暂无档案'))+'</div>').join('')}
function experimentalSuggestion(store,query,context){
 let matches=[];
 for(const p of store.labPlans||[]){
  if(p.teaId!==query.teaId||p.mode!==query.mode||p.inventoryId!==query.inventoryId||p.gear!==query.gear||p.waterId!==query.waterId||JSON.stringify(p.context)!==JSON.stringify(context))continue;
  let a=labStats(p,'A',store),b=labStats(p,'B',store);
  if(a.clean.length<2||b.clean.length<2||a.cleanMean===b.cleanMean)continue;
  let arm=a.cleanMean>b.cleanMean?'A':'B',v=labVariant(p,arm);
  matches.push({p,arm,v,a:a.cleanMean,b:b.cleanMean,na:a.clean.length,nb:b.clean.length});
 }
 return matches.sort((a,b)=>b.p.date-a.p.date)[0]||null;
}
function formExperimentMatch(f){let q={teaId:f.teaId.value,mode:f.mode.value,inventoryId:f.inventoryChoice?.value||'',gear:f.gear.value,waterId:f.waterId.value};return experimentalSuggestion(db,q,equipmentSnapshot(q))}
function experimentRecommendation(f){let r=formExperimentMatch(f);return r?'<div class="note"><b>个人实验参考</b><p>'+esc(r.p.name)+' · A '+r.a+'/5（n='+r.na+'） / B '+r.b+'/5（n='+r.nb+'）</p><p class="hint">相同茶品、批次及茶席环境下，方案 '+r.arm+' 的合规样本平均评分较高。仅供个人参考，不是通用最优值。</p>'+btn('采用实验 '+r.arm+' 单泡方案','collectionUseLab',r.p.id+'|'+r.arm,'secondary block')+'</div>':''}
function collectionUseLab(arg){let f=$('dataForm');if(!f?.teaId||!f.inventoryChoice)return;let r=formExperimentMatch(f);if(!r||arg!==r.p.id+'|'+r.arm)return;let v=r.v;if(f.inventoryChoice.value&&availableTea(db,f.inventoryChoice.value)<v.grams){toast('批次可用库存不足');return}let g=db.gear.find(x=>x.id===f.gear.value);if(g&&v.water>g.ml){toast('超过茶器容量');return}f.grams.value=v.grams;f.water.value=v.water;f.temp.value=v.temp;f.times.value=v.seconds;f._roundPlan=[{temp:v.temp,water:v.water}];f._roundSignature=linkedSignature(f);f.smartAdaptive.checked=false;f.smartRatio.value='';dialogDirty=true;$('profileNote').textContent='采用个人实验单泡方案 '+r.arm+'；可手动调整。';smartFormSummary(f);linkedSuggestion(f);refreshVisualPickers()}
