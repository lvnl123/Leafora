'use strict';
// Shared tea-seat context. User-selected equipment and batches are never guessed.
function validRoundPlan(p,times){
 return Array.isArray(p)&&Array.isArray(times)&&p.length===times.length&&p.length>=1&&p.length<=20&&p.every(x=>x&&Number.isInteger(x.temp)&&x.temp>=0&&x.temp<=100&&Number.isInteger(x.water)&&x.water>=10&&x.water<=5000);
}
function roundPlan(s){
 return validRoundPlan(s.roundPlan,s.times)?s.roundPlan.map(x=>({...x})):s.times.map((_,i)=>({temp:s.rounds?.[i]?.temp??s.temp,water:s.rounds?.[i]?.water??s.water}));
}
function syncRound(s){if(validRoundPlan(s.roundPlan,s.times)&&s.roundPlan[s.index])Object.assign(s,s.roundPlan[s.index]);}
function equipmentSnapshot(s,store=db){
 const gear=store.gear.find(x=>x.id===s.gear),water=store.water.find(x=>x.id===s.waterId),inv=store.inventory.find(x=>x.id===s.inventoryId);
 return {gear:gear?{id:gear.id,name:gear.name,ml:gear.ml,material:gear.material||'',...(gear.shape?{shape:gear.shape}:{}),...(gear.flow?{flow:gear.flow}:{})}:null,water:water?{id:water.id,name:water.name,tds:water.tds??'',hardness:water.hardness??'',...(water.sourceType?{sourceType:water.sourceType}:{}),...(water.ph!==''&&water.ph!=null?{ph:water.ph}:{}),...(water.measured?{measured:water.measured}:{})}:null,batch:inv?{id:inv.id,name:inv.name,brand:inv.brand||'',year:inv.year||'',leaf:inv.leaf||'normal',roast:inv.roast||'',opened:inv.opened||'',price:inv.price||0,initial:inv.initial,currency:inv.currency||''}:null};
}
function availableTea(store,id,exclude=''){
 const i=store.inventory.find(x=>x.id===id);if(!i)return 0;
 return Math.max(0,Math.round((i.remaining-store.sessions.filter(s=>s.inventoryId===id&&s.id!==exclude).reduce((n,s)=>n+Number(s.grams||0),0))*10)/10);
}
function replayLog(l){
 if(!l.teaId||!Number.isFinite(l.grams)||l.grams<=0||l.grams>500)return null;
 let rounds=Array.isArray(l.rounds)?l.rounds:[];
 if(!rounds.length||rounds.length>20||!rounds.every(r=>Number.isInteger(r.temp)&&r.temp>=0&&r.temp<=100&&Number.isInteger(r.water)&&r.water>=10&&r.water<=5000&&Number.isFinite(r.actualMs)&&r.actualMs>=1000&&r.actualMs<=86400000))return null;
 return {teaId:l.teaId,name:l.name,mode:l.mode,water:rounds[0].water,temp:rounds[0].temp,grams:l.grams,times:rounds.map(r=>Math.round(r.actualMs/1000)),roundPlan:rounds.map(r=>({temp:r.temp,water:r.water})),gear:l.gear||'',waterId:l.waterId||'',smart:l.smart?{...l.smart}:undefined,sourceLogId:l.id};
}
function bestLinkedLog(logs,teaId,inventoryId='',mode=''){
 let list=logs.filter(l=>l.teaId===teaId&&(!mode||l.mode===mode)&&l.score>=4&&l.grams>0&&replayLog(l));
 return list.sort((a,b)=>Number(!!inventoryId&&b.inventoryId===inventoryId)-Number(!!inventoryId&&a.inventoryId===inventoryId)||b.score-a.score||b.date-a.date)[0]||null;
}
function linkedContextCard(s){
 if(!s.teaId)return '';
 let z=s.context||equipmentSnapshot(s),t=teaBy(s.teaId),inv=invBy(s.inventoryId);
 return card('<h3>茶席关联</h3><div class="link-context">'+
 [['百科',t?.name||s.name],['茶仓批次',z.batch?.name||'未关联'],['茶器',z.gear?z.gear.name+' · '+z.gear.ml+'ml · '+z.gear.material:'未指定'],['水源',z.water?z.water.name+' · TDS '+(z.water.tds===''?'未测':z.water.tds)+' mg/L · 硬度 '+(z.water.hardness===''?'未测':z.water.hardness)+' mg/L':'未指定']].map(([k,v])=>'<div class="row between"><span class="hint">'+k+'</span><b>'+esc(v)+'</b></div>').join('')+'</div>'+
 (inv?'<p class="hint">本批次当前 '+inv.remaining+'g · 其他茶席预留后可用 '+availableTea(db,inv.id,s.id)+'g</p>':'')+
 '<div class="row wrap">'+(t?btn('百科档案','tea',t.id,'ghost small'):'')+btn('查看同茶记录','linkedLogs',s.teaId,'ghost small')+'</div>');
}
function linkedBatches(t){
 let list=db.inventory.filter(i=>i.teaId===t.id);
 let l=bestLinkedLog(db.logs,t.id);
 return '<h3>我的饮茶关联</h3><div class="grid">'+metric(list.length,'在仓批次')+metric(round1(list.reduce((n,i)=>n+i.remaining,0))+'g','剩余库存')+'</div>'+
 list.map(i=>'<div class="listitem row between"><div class="grow"><b>'+esc(i.name)+'</b><p class="hint">'+i.remaining+'g · '+esc(i.brand||'')+'</p></div>'+btn('冲泡','invbrew',i.id,'secondary small')+'</div>').join('')+
 '<div class="row wrap">'+btn('个人品鉴记录','linkedLogs',t.id,'secondary small')+(l?btn('复用满意茶席','linkedReplay',l.id,'secondary small'):'')+'</div>';
}
function linkedLogs(id){let t=teaBy(id),ls=db.logs.filter(l=>l.teaId===id);openDialog('<h2>'+esc(t?.name||'茶品')+' · 品鉴记录</h2>'+(ls.length?ls.map(l=>'<div class="listitem"><b>'+esc(l.name)+'</b><p class="hint">'+esc(fmtDate(l.date))+' · '+esc(modeName(l.mode))+' · '+(l.score||'未评分')+'</p><div class="row wrap">'+btn('详情','log',l.id,'secondary small')+(replayLog(l)?btn('复用实际参数','linkedReplay',l.id,'ghost small'):'')+'</div></div>').join(''):empty('暂未记录此茶品')))}
function linkedReplay(id){let l=logBy(id),p=l&&replayLog(l);if(!p){toast('该记录没有完整可复用的逐泡参数');return}newBrew(p.teaId,'','',p)}
function recentBrewButton(){
 let latest=null;
 for(const log of db.logs){
  if((!latest||log.date>latest.date)&&!log.lab&&teaBy(log.teaId)&&replayLog(log))latest=log;
 }
 return latest?btn('复泡上次 · '+esc(latest.name),'repeatRecentBrew',latest.id,'secondary block'):'';
}
function repeatRecentBrew(id){
 let log=logBy(id),plan=log&&replayLog(log);
 if(!plan||!teaBy(plan.teaId)){toast('未找到可复用的茶席');return}
 let batch=invBy(log.inventoryId);
 let batchId=batch?.teaId===plan.teaId&&availableTea(db,batch.id)>=plan.grams?batch.id:'';
 newBrew(plan.teaId,batchId,'',plan);
 if(log.inventoryId&&!batchId)toast('原批次不可用，请核对茶仓批次');
}
function linkedSuggestion(f){
 if(!f||!$('linkedSummary'))return;
 let t=teaBy(f.teaId.value),id=f.inventoryChoice?.value||'',i=invBy(id),g=db.gear.find(x=>x.id===f.gear.value),w=db.water.find(x=>x.id===f.waterId.value),l=bestLinkedLog(db.logs,t?.id,id,f.mode.value);
 $('linkedSummary').innerHTML=(i?'<p class="hint">批次：'+esc(i.name)+' · 可用 '+availableTea(db,id)+'g · '+esc([i.year,i.roast].filter(Boolean).join(' / '))+'</p>':'')+
 (g?'<p class="hint">茶器：'+esc(g.material||'未记录材质')+' · 有效容量 '+g.ml+'ml；不推测保温曲线。</p>':'')+
 (w?'<p class="hint">水源：'+esc(w.name)+' · TDS '+esc(w.tds===''||w.tds==null?'未测':w.tds)+' mg/L · 硬度 '+esc(w.hardness===''||w.hardness==null?'未测':w.hardness)+' mg/L。记录供对照，不直接换算最佳水温。</p>':'')+
 (l?'<p class="hint">找到 '+(l.inventoryId===id&&id?'同批次':'同茶品')+'高评分茶席 '+esc(fmtDate(l.date))+' · '+l.score+'/5。</p>'+btn('带入历史方案','linkedUseHistory',l.id,'secondary block'):'')+experimentRecommendation(f);
}
function linkedInventoryOptions(t,id=''){return [['','不关联库存'],...db.inventory.filter(i=>i.teaId===t.id).map(i=>[i.id,i.name+' · 可用 '+availableTea(db,i.id)+'g'])]}
function linkedSetInventory(f){let t=teaBy(f.teaId.value),prior=f.inventoryChoice.value;f.inventoryChoice.replaceChildren(...linkedInventoryOptions(t).map(([v,n])=>new Option(n,v)));if([...f.inventoryChoice.options].some(x=>x.value===prior))f.inventoryChoice.value=prior;linkedSuggestion(f)}
function linkedUseHistory(id){let l=logBy(id),p=l&&replayLog(l),f=$('dataForm');if(!p||!f?.teaId||f.teaId.value!==p.teaId)return;
 if(f.inventoryChoice.value&&p.grams>availableTea(db,f.inventoryChoice.value)){toast('当前批次可用库存不足');return}
 f.mode.value=p.mode;f.grams.value=p.grams;f.water.value=p.water;f.temp.value=p.temp;f.times.value=p.times.join(',');
 f.gear.value=p.gear;if(!f.gear.value)f.gear.value='';f.waterId.value=p.waterId;if(!f.waterId.value)f.waterId.value='';f.smartLeaf.value=p.smart?.leaf||'normal';f.smartRatio.value='';f.smartAdaptive.checked=!!p.smart?.adaptive;
 f._roundPlan=p.roundPlan;f._roundSignature=linkedSignature(f);dialogDirty=true;
 $('profileNote').textContent='已带入历史实际逐泡参数；创建前请核对茶具、水源和批次。';smartFormSummary(f);linkedSuggestion(f);
}
function linkedSignature(f){return [f.teaId.value,f.mode.value,f.temp.value,f.water.value].join('|')}
function linkedPlanFromForm(f,times){return f._roundSignature===linkedSignature(f)&&validRoundPlan(f._roundPlan,times)?f._roundPlan.map(x=>({...x})):times.map(()=>({temp:+f.temp.value,water:+f.water.value}))}
function advancedRounds(s){if(s.lab){toast('实验参数已锁定');return}
 if(!s.teaId||s.status!=='idle'){toast('请在未计时状态编辑剩余泡次');return}
 let p=roundPlan(s),start=s.index,gear=db.gear.find(g=>g.id===s.gear)||s.context?.gear;
 openForm('逐泡独立参数','<p class="hint">已确认的泡次锁定。每泡可独立设置时间、水温与注水量；投茶量为整席一次性使用。</p>'+s.times.map((n,i)=>i<start?'<div class="listitem"><b>第 '+(i+1)+' 泡 · 已完成</b></div>':'<div class="round-editor"><h3>第 '+(i+1)+' 泡</h3><div class="grid grid3">'+input('秒','rt'+i,n,'number','required min="1" max="86400" step="1"')+input('°C','rp'+i,p[i].temp,'number','required min="0" max="100" step="1"')+input('ml','rw'+i,p[i].water,'number','required min="10" max="5000" step="1"')+'</div></div>').join(''),d=>{
 if(s.status!=='idle'||s.index!==start)return false;let times=[...s.times],next=p.map(x=>({...x}));for(let i=start;i<times.length;i++){times[i]=+d['rt'+i];next[i]={temp:+d['rp'+i],water:+d['rw'+i]}}
 if(!validRoundPlan(next,times)||times.some(n=>!Number.isInteger(n)||n<1||n>86400)){toast('逐泡参数不合法');return false}
 if(gear&&next.slice(start).some(x=>x.water>gear.ml)){toast('有泡次超过茶具有效容量');return false}
 let prev={times:s.times,roundPlan:s.roundPlan,temp:s.temp,water:s.water,left:s.left};Object.assign(s,{times,roundPlan:next,left:times[start]*1000});syncRound(s);if(!save()){Object.assign(s,prev);return false}render();return true});
}
function linkLogContext(l){let z=l.context;if(!z)return '<p class="hint">旧记录未保存茶具、水源和批次快照。</p>';return '<h3>茶席环境快照</h3><p>'+esc([z.batch?.name,z.gear?.name,z.gear?.material,z.water?.name].filter(Boolean).join(' · ')||'未指定')+'</p>'+(z.water?'<p class="hint">TDS '+esc(z.water.tds===''?'未测':z.water.tds)+' mg/L · 硬度 '+esc(z.water.hardness===''?'未测':z.water.hardness)+' mg/L</p>':'')}
function linkedExperiment(e){if(!e.a?.logId||!e.b?.logId)return '';let a=logBy(e.a.logId),b=logBy(e.b.logId);return '<div class="row wrap">'+(a?btn('A 记录','log',a.id,'ghost small'):'')+(b?btn('B 记录','log',b.id,'ghost small'):'')+(a&&replayLog(a)?btn('复用 A','linkedReplay',a.id,'secondary small'):'')+(b&&replayLog(b)?btn('复用 B','linkedReplay',b.id,'secondary small'):'')+'</div><p class="hint">结果仅代表个人记录；若多个变量变化，不推断单一变量因果。</p>'}
function linkedInventoryStats(){
 let list=db.inventory.filter(i=>i.initial>0),logs=db.logs.filter(l=>l.inventoryId&&l.grams>0),recent=logs.filter(l=>l.date>=Date.now()-30*86400000);
 return card('<h3>茶仓消耗 · 近30天</h3>'+ (list.length?list.map(i=>{let g=recent.filter(l=>l.inventoryId===i.id).reduce((n,l)=>n+l.grams,0),days=g>0?Math.ceil(i.remaining/g*30):null;let costs=recent.filter(l=>l.inventoryId===i.id&&l.context?.batch?.initial>0&&l.context.batch.price>0).reduce((acc,l)=>{let b=l.context.batch,k=b.currency||'未指定';acc[k]=(acc[k]||0)+l.grams*b.price/b.initial;return acc},Object.create(null));let cost=Object.entries(costs).map(([k,v])=>v.toFixed(2)+' '+k).join(' / ');return '<div class="listitem"><b>'+esc(i.name)+'</b><p class="hint">记录消耗 '+round1(g)+'g · 剩余 '+i.remaining+'g'+(days!==null?' · 按近30天速度约 '+days+' 天':' · 无法估计饮完时间')+'</p>'+(cost?'<p class="hint">有价格快照的茶席估算成本 '+esc(cost)+'</p>':'')+'</div>'}).join(''):empty('暂无库存'))+'<p class="hint">依据已保存茶席估算，不计未记录的损耗或新增入库。</p>');
}
function linkedDaily(){let i=db.inventory.filter(x=>availableTea(db,x.id)>0&&teaBy(x.teaId)).sort((a,b)=>{let ac=db.logs.some(l=>l.inventoryId===a.id),bc=db.logs.some(l=>l.inventoryId===b.id);return Number(ac)-Number(bc)||a.remaining-b.remaining})[0];return i?card('<div class="row between"><div class="grow"><h3>今日茶仓推荐</h3><p class="hint">'+esc(i.name)+' · 可用 '+availableTea(db,i.id)+'g · 优先未品鉴批次</p></div>'+btn('开始冲泡','invbrew',i.id,'primary small')+'</div>'):''}
