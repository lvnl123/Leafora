'use strict';
// Keep native selects as the only submitted fields. Cards dispatch their normal change event.
const PICKER_KINDS={teaId:'tea',inventoryId:'batch',inventoryChoice:'batch',gear:'gear',waterId:'water',mode:'mode'};
const PICKER_LABELS={tea:'茶品',batch:'茶仓批次',gear:'茶器',water:'水源',mode:'冲泡方式',log:'品鉴记录'};
const PICKER_ICONS={tea:'leaf',batch:'box',gear:'cup',water:'drop',mode:'timer',log:'note'};
const PICKER_MODE_NOTES={cup:'杯或壶中浸泡',gongfu:'小茶器、分多泡出汤',glass:'玻璃杯观叶',english:'英式壶泡',japanese:'日式急须分泡',cold:'冷藏浸泡',boil:'加热煮茶',matcha:'茶粉搅打',review:'自定义审评条件',custom:'自行设定步骤'};
const PICKER_PAGE=12;
function cleanPickerViews(v){const out={};if(v&&typeof v==='object')for(const k of ['pick-tea','pick-batch','pick-gear','pick-water','pick-mode','pick-log','inventory','logs','profiles','gear','water'])if(v[k]==='cards'||v[k]==='list')out[k]=v[k];return out}
function pickerPrefs(){let p=db.preferences;if(!p.views||typeof p.views!=='object'||Array.isArray(p.views))p.views={};return p.views}
function pickerView(key){return pickerPrefs()[key]==='cards'?'cards':'list'}
function setPickerView(key,view){let prefs=pickerPrefs(),old=prefs[key];prefs[key]=view;if(!save()){if(old===undefined)delete prefs[key];else prefs[key]=old;return false}return true}
function pickerPhoto(t){if(!t)return '';let copy=t;if(!t.photo&&typeof galleryRows==='function'){let rows=galleryRows(t.id);let p=rows.find(x=>x.kind==='干茶')||rows[0];if(p)copy={...t,photo:p.photo}}return wikiPicture(copy,false)}
function pickerInfo(kind,value,label,teas=null){
 const getTea=id=>teas?teas.get(id):teaBy(id);
 let t=null,meta='',extra='',title=label,photo='';
 if(kind==='tea'){t=getTea(value);if(t){meta=[t.teaType||t.category,t.region].filter(Boolean).join(' · ');extra=t.flavor||''}}
 if(kind==='batch'){let i=invBy(value);if(i){t=getTea(i.teaId);title=i.name;photo=i.photo||'';meta=[i.brand,i.year,i.place].filter(Boolean).join(' · ');extra='可用 '+availableTea(db,i.id)+'g · 剩余 '+i.remaining+'g'}}
 if(kind==='gear'){let g=db.gear.find(x=>x.id===value);if(g){title=g.name;photo=g.photo||'';meta=[g.ml+'ml',g.material,g.shape].filter(Boolean).join(' · ');extra=g.note||''}}
 if(kind==='water'){let w=db.water.find(x=>x.id===value);if(w){title=w.name;photo=w.photo||'';meta='TDS '+(w.tds===''||w.tds==null?'未测':w.tds)+' · 硬度 '+(w.hardness===''||w.hardness==null?'未测':w.hardness)+' mg/L';extra=w.note||''}}
 if(kind==='mode')meta=PICKER_MODE_NOTES[value]||'';
 if(kind==='log'){let l=logBy(value);if(l){t=getTea(l.teaId);title=l.name;meta=fmtDate(l.date)+' · '+modeName(l.mode);extra=(l.score?l.score+'/5分':'未评分')+' · '+l.grams+'g · '+l.rounds.length+'泡'}}
 return {title,meta,extra,t,photo,search:[label,title,meta,extra,t?.english,t?.aliases,t?.name].filter(Boolean).join(' ')};
}
function pickerMatch(info,q){return String(q||'').trim().toLowerCase().split(/\s+/).filter(Boolean).every(k=>info.search.toLowerCase().includes(k))}
function pickerVisual(kind,info){return info.photo&&collectionPhotoValid(info.photo)?'<img class="collection-image" src="'+esc(info.photo)+'" alt="个人照片" loading="lazy">':info.t?pickerPhoto(info.t):'<span class="visual-placeholder">'+icon(PICKER_ICONS[kind])+'</span>'}
function pickerContent(kind,info){return '<span class="visual-thumb">'+pickerVisual(kind,info)+'</span><span class="visual-copy"><strong>'+esc(info.title)+'</strong>'+(info.meta?'<small>'+esc(info.meta)+'</small>':'')+(info.extra?'<small>'+esc(info.extra)+'</small>':'')+'</span>'}
let visualPickers=[];
function setupVisualPickers(form,title){
 visualPickers=[];
 for(const sel of [...form.querySelectorAll('select')]){
  const kind=PICKER_KINDS[sel.name]||(title==='选取日志对照'&&['a','b'].includes(sel.name)?'log':'');if(!kind)continue;
  let wrap=document.createElement('div');wrap.className='visual-picker';
  let header=document.createElement('div');header.className='visual-switch';
  header.innerHTML='<span class="hint">'+PICKER_LABELS[kind]+'显示</span><div class="visual-segment" role="group" aria-label="'+PICKER_LABELS[kind]+'显示模式"><button type="button" data-view="list">列表</button><button type="button" data-view="cards">卡片</button></div>';
  let preview=document.createElement('button');preview.type='button';preview.className='visual-selected';preview.setAttribute('aria-expanded','false');
  let panel=document.createElement('div');panel.className='visual-panel';panel.hidden=true;
  panel.innerHTML='<input type="search" class="visual-search search" placeholder="搜索'+PICKER_LABELS[kind]+'…" aria-label="搜索'+PICKER_LABELS[kind]+'"><div class="visual-count hint" aria-live="polite"></div><div class="visual-options"></div><button type="button" class="secondary small block visual-more">显示更多</button>';
  sel.before(wrap);wrap.append(header,sel,preview,panel);
  const st={sel,wrap,kind,header,preview,panel,query:'',limit:PICKER_PAGE,expanded:false,signature:''};visualPickers.push(st);
  header.addEventListener('click',e=>{let b=e.target.closest('[data-view]');if(!b)return;if(setPickerView('pick-'+kind,b.dataset.view)){for(const item of visualPickers.filter(x=>x.kind===kind)){item.expanded=false;item.signature='';refreshVisualPicker(item)}}});
  preview.addEventListener('click',()=>{st.expanded=!st.expanded;st.query='';st.limit=PICKER_PAGE;panel.querySelector('input').value='';st.signature='';refreshVisualPicker(st)});
  panel.querySelector('input').addEventListener('input',e=>{st.query=e.target.value;st.limit=PICKER_PAGE;renderVisualOptions(st)});
  panel.querySelector('.visual-more').addEventListener('click',()=>{st.limit+=PICKER_PAGE;renderVisualOptions(st)});
  panel.querySelector('.visual-options').addEventListener('click',e=>{let b=e.target.closest('button[data-choice]');if(!b||!Array.from(sel.options).some(x=>x.value===b.dataset.choice&&!x.disabled))return;
   const changed=sel.value!==b.dataset.choice;sel.value=b.dataset.choice;st.expanded=false;st.signature='';
   if(changed){sel.dispatchEvent(new Event('input',{bubbles:true}));sel.dispatchEvent(new Event('change',{bubbles:true}))}refreshVisualPickers();preview.focus();
  });
  sel.addEventListener('change',()=>{st.signature='';refreshVisualPicker(st)});
  // Inventory selectors are regenerated when the tea changes.
  new MutationObserver(()=>{if(sel.isConnected){st.signature='';refreshVisualPicker(st)}}).observe(sel,{childList:true,subtree:true,attributes:true,attributeFilter:['disabled','label','value']});
  refreshVisualPicker(st);
 }
}
function refreshVisualPicker(st){
 if(!st.sel.isConnected)return;
 let mode=pickerView('pick-'+st.kind),opt=st.sel.selectedOptions[0],sig=JSON.stringify([mode,st.sel.value,opt?.textContent,st.expanded,st.sel.options.length]);
 if(sig===st.signature)return;st.signature=sig;
 st.sel.hidden=mode==='cards';st.preview.hidden=mode!=='cards';st.panel.hidden=mode!=='cards'||!st.expanded;
 for(const b of st.header.querySelectorAll('[data-view]'))b.setAttribute('aria-pressed',String(b.dataset.view===mode));
 st.preview.setAttribute('aria-expanded',String(st.expanded&&mode==='cards'));
 if(mode==='cards')st.preview.innerHTML=pickerContent(st.kind,pickerInfo(st.kind,st.sel.value,opt?.textContent||'请选择'))+'<span class="visual-chevron" aria-hidden="true">'+(st.expanded?'⌃':'⌄')+'</span>';
 if(st.expanded&&mode==='cards')renderVisualOptions(st);
}
function renderVisualOptions(st){
 let teas=['tea','batch','log'].includes(st.kind)?new Map(allTeas().map(t=>[t.id,t])):null;
 let rows=Array.from(st.sel.options).filter(x=>!x.disabled).map(x=>({value:x.value,info:pickerInfo(st.kind,x.value,x.textContent,teas)})).filter(x=>pickerMatch(x.info,st.query));
 st.panel.querySelector('.visual-count').textContent='找到 '+rows.length+' 项 · 显示 '+Math.min(rows.length,st.limit)+' 项';
 st.panel.querySelector('.visual-options').innerHTML=rows.slice(0,st.limit).map(x=>'<button type="button" class="visual-choice'+(x.value===st.sel.value?' selected':'')+'" data-choice="'+esc(x.value)+'" aria-pressed="'+(x.value===st.sel.value)+'">'+pickerContent(st.kind,x.info)+'</button>').join('')||(empty('没有匹配项目'));
 st.panel.querySelector('.visual-more').hidden=rows.length<=st.limit;
}
function refreshVisualPickers(){for(const st of visualPickers)refreshVisualPicker(st)}
function visualPageToggle(key){return '<div class="visual-segment visual-page-toggle" role="group" aria-label="显示方式">'+['list','cards'].map(v=>'<button type="button" data-action="visualPage" data-arg="'+key+'|'+v+'" aria-pressed="'+(pickerView(key)===v)+'">'+(v==='list'?'列表':'卡片')+'</button>').join('')+'</div>'}
function visualRecordPhoto(t){return t?'<div class="visual-record-photo">'+pickerPhoto(t)+'</div>':'<div class="visual-record-photo"><span class="visual-placeholder">'+icon('leaf')+'</span></div>'}
