'use strict';
// Batch-level stock records: actual grams, reserved grams, and user-defined review dates.
let stockQuery='',stockState='all',stockSort='default';
const STOCK_REASONS={count:'盘点修正',gift:'赠送 / 分享',waste:'损耗 / 弃置',brew:'冲泡消耗',edit:'批次编辑',other:'其他',splitOut:'分装转出',splitIn:'分装转入'};
function stockDate(d=new Date()){return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
function stockValidDate(v){if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v))return false;const d=new Date(v+'T12:00:00');return Number.isFinite(+d)&&stockDate(d)===v}
function stockRound(n){return Math.round(n*10)/10}
function stockReserved(store,i){return stockRound(store.sessions.filter(s=>s.inventoryId===i.id).reduce((n,s)=>n+Number(s.grams||0),0))}
function stockThreshold(i){return Number.isFinite(i.lowAt)&&i.lowAt>=0?i.lowAt:5}
function stockFacts(store,i,today=stockDate()){let reserved=stockReserved(store,i),available=Math.max(0,stockRound(i.remaining-reserved));return {reserved,available,low:available<=stockThreshold(i),empty:i.remaining===0,review:stockValidDate(i.reviewDate)&&i.reviewDate<=today&&i.remaining>0,opened:stockValidDate(i.opened)}}
function stockMatch(store,items,query='',state='all',sort='default',today=stockDate()){
 let q=query.trim().toLowerCase(),list=items.filter(i=>{let f=stockFacts(store,i,today);return (!q||[i.name,i.brand,i.year,i.place,i.currency].some(v=>String(v||'').toLowerCase().includes(q)))&&({all:true,available:f.available>0,low:f.low&&!f.empty,empty:f.empty,review:f.review,opened:f.opened,unopened:!f.opened,reserved:f.reserved>0}[state]??true)});
 if(sort==='available')list.sort((a,b)=>stockFacts(store,a).available-stockFacts(store,b).available);
 if(sort==='opened')list.sort((a,b)=>(a.opened||'9999').localeCompare(b.opened||'9999'));
 if(sort==='review')list.sort((a,b)=>(a.reviewDate||'9999').localeCompare(b.reviewDate||'9999'));
 if(sort==='name')list.sort((a,b)=>a.name.localeCompare(b.name,'zh-CN'));
 return list;
}
function stockEvent(i,before,after,reason,note='',date=Date.now()){
 if(before===after)return;
 i.stockHistory=[{date,before,after,reason,note:String(note).slice(0,300)},...(i.stockHistory||[])].slice(0,500);
}
function stockAdjust(store,i,target,reason,note='',date=Date.now()){
 const next=stockRound(target),reserved=stockReserved(store,i);
 if(!Number.isFinite(target)||next!==target||next<reserved||next<0||next>i.initial||!Object.hasOwn(STOCK_REASONS,reason)||['brew','edit','splitOut','splitIn'].includes(reason))return false;
 if(['gift','waste'].includes(reason)&&next>=i.remaining)return false;
 stockEvent(i,i.remaining,next,reason,note,date);i.remaining=next;return true;
}
function validStockBackup(x){
 return Array.isArray(x.inventory)&&x.inventory.every(i=>i&&
  (i.lowAt===undefined||(Number.isFinite(i.lowAt)&&i.lowAt>=0&&i.lowAt<=100000))&&
  (i.reviewDate===undefined||i.reviewDate===''||stockValidDate(i.reviewDate))&&
  (i.stockHistory===undefined||(Array.isArray(i.stockHistory)&&i.stockHistory.length<=500&&i.stockHistory.every(e=>e&&Number.isFinite(e.date)&&e.date>=0&&[e.before,e.after].every(n=>Number.isFinite(n)&&n>=0&&n<=100000)&&Object.hasOwn(STOCK_REASONS,e.reason)&&typeof e.note==='string'&&e.note.length<=300))));
}
function stockCosts(items){
 const value=new Map();
 for(const i of items){if(!Number.isFinite(i.price)||i.price<=0||!i.initial||!i.currency)continue;value.set(i.currency,(value.get(i.currency)||0)+i.price*i.remaining/i.initial)}
 return [...value].sort((a,b)=>a[0].localeCompare(b[0]));
}
function stockReviewFields(i){return '<div class="grid">'+input('低库存阈值 g','lowAt',i?.lowAt??5,'number','required min="0" max="100000" step="0.1"')+input('下次检查日期（选填）','reviewDate',i?.reviewDate||'','date')+'</div><p class="hint">检查日期是自定盘点计划，不代表保质期限。</p>'}
function stockFilters(){return card('<label for="stockSearch">查找批次</label><input id="stockSearch" type="search" placeholder="名称、品牌、年份、储存位置" value="'+esc(stockQuery)+'"><div class="grid"><div><label for="stockState">库存状态</label><select id="stockState">'+opt([['all','全部'],['available','可冲泡'],['low','低库存'],['empty','已用完'],['review','待检查'],['opened','已开封'],['unopened','未记录开封'],['reserved','有预留']],stockState)+'</select></div><div><label for="stockSort">排序</label><select id="stockSort">'+opt([['default','入库顺序'],['available','可用量从少到多'],['opened','最早开封'],['review','最早检查'],['name','名称']],stockSort)+'</select></div></div>')}
function stockList(){let list=stockMatch(db,db.inventory,stockQuery,stockState,stockSort);return '<p class="hint">显示 '+list.length+' / '+db.inventory.length+' 个批次</p>'+(list.length?list.map(stockCard).join(''):card(empty(db.inventory.length?'没有符合筛选的批次。':'茶仓还没有茶叶。点击入库开始。')))}
function stockCard(i){let f=stockFacts(db,i);return card(`${pickerView('inventory')==='cards'?collectionCover(i,'inventory'):''}<div class="row"><div class="teaicon">${esc(teaBy(i.teaId)?.category?.[0]||'茶')}</div><div class="grow"><h3>${esc(i.name)}</h3><div class="muted">${esc([i.brand,i.year,i.place].filter(Boolean).join(' · ')||'自定义批次')}</div></div></div><div class="stock-numbers"><div><b>${i.remaining}g</b><span>实际库存</span></div><div><b>${f.reserved}g</b><span>茶席预留</span></div><div><b>${f.available}g</b><span>可用</span></div></div><div class="progress"><span style="width:${clamp(i.remaining/i.initial*100,0,100)}%"></span></div><p class="hint">${f.empty?'已用完':f.low?'低库存':'库存充足'} · ${f.opened?'开封 '+esc(i.opened):'未记录开封'}${f.review?' · 待检查':''}</p><div class="row wrap">${f.available>0?btn('冲泡','invbrew',i.id,'primary small'):''}${btn('批次详情','stockDetail',i.id,'secondary small')}${btn('盘点','stockAdjust',i.id,'secondary small')}</div><div class="row wrap collection-photo-actions">${collectionPhotoButtons(i,'inventory')}</div>`)}
function stockOverview(){let total=db.inventory.reduce((a,i)=>a+i.remaining,0),available=db.inventory.reduce((a,i)=>a+stockFacts(db,i).available,0);return `<div class="grid grid3 section">${metric(stockRound(total)+'g','实际库存')}${metric(stockRound(total-available)+'g','已预留')}${metric(stockRound(available)+'g','可用库存')}</div>`+card(`<div class="row between"><b>库存概况</b>${btn('待检查 '+db.inventory.filter(i=>stockFacts(db,i).review).length,'stockFilterReview','','secondary small')}</div><p class="hint">低库存 ${db.inventory.filter(i=>stockFacts(db,i).low&&!stockFacts(db,i).empty).length} 批 · 已用完 ${db.inventory.filter(i=>i.remaining===0).length} 批</p>`+(stockCosts(db.inventory).length?'<p class="hint">剩余库存成本估算（按原购入价比例，不换汇）</p>'+stockCosts(db.inventory).map(([k,v])=>'<div class="row between"><span>'+esc(k)+'</span><b>'+v.toFixed(2)+'</b></div>').join(''):''))}
function stockDetail(id){let i=invBy(id);if(!i)return;let f=stockFacts(db,i);openDialog('<h2>'+esc(i.name)+'</h2>'+card('<div class="grid grid3">'+metric(i.remaining+'g','库存')+metric(f.reserved+'g','预留')+metric(f.available+'g','可用')+'</div><p>原始重量 '+i.initial+'g · '+esc(i.brand||'未记品牌')+'</p><p class="hint">储存位置：'+esc(i.place||'未设置')+'<br>购入：'+esc(i.bought||'未记录')+' · 开封：'+esc(i.opened||'未记录')+'<br>下次检查：'+esc(i.reviewDate||'未设置')+' · 低库存阈值：'+stockThreshold(i)+'g</p>'+(i.price>0?'<p>购入 '+esc(i.currency)+' '+Number(i.price).toFixed(2)+' · 每100g '+(i.price/i.initial*100).toFixed(2)+'</p>':'')+'<p>'+esc(i.note||'')+'</p>')+'<div class="row wrap">'+btn('编辑批次','editInventory',id,'secondary')+btn('盘点调整','stockAdjust',id,'primary')+(!f.opened?btn('记录今日开封','stockOpen',id,'secondary'):'')+btn('库存流水','stockHistory',id,'secondary')+btn('储存与陈化档案','storageBatch',id,'secondary')+btn('整批转移','warehouseMove',id,'secondary')+btn('分装批次','warehouseSplit',id,'secondary')+btn('删除','deleteInventory',id,'danger small')+'</div>')}
function stockAdjustForm(id){let i=invBy(id);if(!i)return;openForm('盘点 · '+i.name,'<p class="hint">实际剩余 '+i.remaining+'g，茶席已预留 '+stockReserved(db,i)+'g。修正不得超过原始重量或低于预留。</p>'+input('盘点后实际剩余 g','remaining',i.remaining,'number','required min="0" max="'+i.initial+'" step="0.1"')+select('原因','reason',Object.entries(STOCK_REASONS).filter(([k])=>!['brew','edit','splitOut','splitIn'].includes(k)),'count')+textArea('备注（选填）','note',''),d=>{let old={...i};if(!stockAdjust(db,i,+d.remaining,d.reason,d.note)){toast('数量或原因无效，请检查预留量');return false}if(!save()){if(!old.stockHistory)delete i.stockHistory;Object.assign(i,old);return false}render();toast('盘点已保存');return true},'保存盘点')}
function stockOpen(id){let i=invBy(id);if(!i||stockValidDate(i.opened))return;let old=i.opened;i.opened=stockDate();if(!save()){i.opened=old;return}render();stockDetail(id);toast('已记录开封日期')}
function stockHistory(id){let i=invBy(id);if(!i)return;let history=i.stockHistory||[];openDialog('<h2>库存流水 · '+esc(i.name)+'</h2><p class="hint">从新版开始记录库存变动；保留最近 500 条，不推算旧版本流水。删除品鉴日志不会删除对应流水。</p>'+(history.length?history.map(e=>'<div class="listitem"><div class="row between"><b>'+esc(STOCK_REASONS[e.reason])+'</b><b>'+((e.after-e.before)>0?'+':'')+stockRound(e.after-e.before)+'g</b></div><p class="hint">'+esc(fmtDate(e.date))+' · '+e.before+' → '+e.after+'g</p>'+ (e.note?'<p>'+esc(e.note)+'</p>':'')+'</div>').join(''):empty('暂无已记录的库存变动'))+btn('返回批次','stockDetail',id,'secondary block'))}
