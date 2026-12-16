'use strict';
const LAB_VARIABLES=[['temp','水温','°C',0,100,1],['seconds','浸泡时间','s',1,86400,1],['grams','投茶量','g',.1,500,.1],['water','注水量','ml',10,5000,1]];
const LAB_MODES=['cup','gongfu','glass','english','japanese','cold','review','custom'];
function labBounds(key,n){let v=LAB_VARIABLES.find(x=>x[0]===key);return !!v&&Number.isFinite(n)&&n>=v[3]&&n<=v[4]&&Math.abs(n/v[5]-Math.round(n/v[5]))<1e-7}
function labVariant(p,arm){return {...p.baseline,[p.variable]:p.values[arm]}}
function validLabPlan(p){
 return !!p&&typeof p.id==='string'&&/^[a-z0-9]+$/.test(p.id)&&typeof p.name==='string'&&p.name.trim().length>0&&p.name.length<=80&&typeof p.teaId==='string'&&typeof p.inventoryId==='string'&&typeof p.gear==='string'&&typeof p.waterId==='string'&&LAB_MODES.includes(p.mode)&&Number.isFinite(p.date)&&typeof p.note==='string'&&p.note.length<=4000&&Number.isInteger(p.repeats)&&p.repeats>=1&&p.repeats<=5&&['AB','BA','alternate'].includes(p.order)&&!!p.baseline&&LAB_VARIABLES.every(v=>labBounds(v[0],p.baseline[v[0]]))&&!!p.values&&labBounds(p.variable,p.values.A)&&labBounds(p.variable,p.values.B)&&p.values.A!==p.values.B&&p.context&&typeof p.context==='object'&&JSON.stringify(p.context).length<=16000;
}
function validLabBackup(x){return x.labPlans===undefined||Array.isArray(x.labPlans)&&x.labPlans.length<=200&&new Set(x.labPlans.map(p=>p?.id)).size===x.labPlans.length&&x.labPlans.every(validLabPlan)}
function labSlots(p){return Array.from({length:p.repeats},(_,i)=>(p.order==='BA'||p.order==='alternate'&&i%2===1?['B','A']:['A','B']).map(arm=>({arm,repeat:i+1}))).flat()}
function labRefMatches(x,p,slot){return x.lab?.planId===p.id&&x.lab.arm===slot.arm&&x.lab.repeat===slot.repeat}
function labSlotState(p,slot,store){let log=store.logs.find(x=>labRefMatches(x,p,slot)),session=store.sessions.find(x=>labRefMatches(x,p,slot));return {log,session}}
function labDeviation(p,arm,l){
 let v=labVariant(p,arm),r=l.rounds?.[0],issues=[];
 if(l.teaId!==p.teaId||l.mode!==p.mode||l.inventoryId!==p.inventoryId||l.gear!==p.gear||l.waterId!==p.waterId)issues.push('茶品或关联档案不同');
 if(JSON.stringify(l.context)!==JSON.stringify(p.context))issues.push('茶席环境快照不同');
 if(l.grams!==v.grams||r?.temp!==v.temp||r?.water!==v.water||r?.target!==v.seconds||l.rounds?.length!==1)issues.push('实际参数或泡数与计划不同');
 let actual=Number.isFinite(r?.actualMs)?r.actualMs/1000:null;
 if(actual===null||Math.abs(actual-v.seconds)>Math.max(2,v.seconds*.1))issues.push('出汤偏差超过容差');
 return {issues,actual,delta:actual===null?null:Math.round((actual-v.seconds)*10)/10}
}
function labStats(p,arm,store){
 let logs=labSlots(p).filter(x=>x.arm===arm).map(x=>labSlotState(p,x,store).log).filter(Boolean);
 let rated=logs.filter(l=>Number.isFinite(l.score)&&l.score>=1&&l.score<=5),clean=rated.filter(l=>!labDeviation(p,arm,l).issues.length);
 const mean=ls=>ls.length?Math.round(ls.reduce((n,l)=>n+l.score,0)/ls.length*100)/100:null;
 return {logs,rated,clean,mean:mean(rated),cleanMean:mean(clean),deviations:logs.filter(l=>labDeviation(p,arm,l).issues.length).length};
}
function labPlanBy(id){return (db.labPlans||[]).find(p=>p.id===id)}
function labName(key){return LAB_VARIABLES.find(x=>x[0]===key)?.[1]||key}
function labLabel(p,arm){let v=labVariant(p,arm);return v.temp+'°C · '+v.grams+'g / '+v.water+'ml · '+timeLabel(v.seconds)}
function labForm(){
 if((db.labPlans||[]).length>=200){toast('实验计划已达200项上限');return}
 let t=visibleTeas()[0]||allTeas()[0];if(!t){toast('没有可用茶品');return}
 let m=LAB_MODES.includes(defaultMode(t))?defaultMode(t):'cup',ml=m==='gongfu'?110:150,p=profile(t,m,ml,'normal');
 openForm('新建受控变量实验',input('实验名称','name',t.name+' · 水温对照','text','required maxlength="80"')+
 select('茶品','teaId',teaOptions(t.id),t.id)+select('固定茶仓批次（可选）','inventoryId',linkedInventoryOptions(t),'')+
 select('冲泡方式','mode',MODES.filter(x=>LAB_MODES.includes(x[0])),m)+
 select('固定茶器','gear',[['','不指定'],...db.gear.map(g=>[g.id,g.name+' · '+g.ml+'ml'])],'')+
 select('固定水源','waterId',[['','不指定'],...db.water.map(w=>[w.id,w.name])],'')+
 '<h3 class="section">共同基准 · 每次只冲一泡</h3><div class="grid">'+input('水温 °C','temp',p.temp,'number','required min="0" max="100" step="1"')+input('浸泡秒数','seconds',p.times[0],'number','required min="1" max="86400" step="1"')+input('投茶量 g','grams',p.grams,'number','required min="0.1" max="500" step="0.1"')+input('注水量 ml','water',ml,'number','required min="10" max="5000" step="1"')+'</div>'+
 '<h3 class="section">唯一变化变量</h3>'+select('变量','variable',LAB_VARIABLES.map(x=>x.slice(0,2)),'temp')+
 '<div class="grid"><div>'+input('A 值','a',Math.max(0,p.temp-5),'number','required step="0.1"')+'</div><div>'+input('B 值','b',p.temp,'number','required step="0.1"')+'</div></div><p id="labValueHint" class="hint"></p>'+
 select('每组重复次数','repeats',[1,2,3,4,5],2)+select('试验顺序','order',[['alternate','交替 AB / BA'],['AB','固定 A → B'],['BA','固定 B → A']],'alternate')+textArea('实验目的与条件（选填）','note')+
 '<p class="hint">每次使用新茶叶。同批次、茶器、水源及其他参数保持一致；不自动调整下一泡。请尽量统一出汤、品饮温度和操作方式。</p>',d=>{
 let plan={id:uid(),date:now(),name:d.name.trim(),teaId:d.teaId,inventoryId:d.inventoryId,mode:d.mode,gear:d.gear,waterId:d.waterId,baseline:{temp:+d.temp,seconds:+d.seconds,grams:+d.grams,water:+d.water},variable:d.variable,values:{A:+d.a,B:+d.b},repeats:+d.repeats,order:d.order,note:d.note.trim(),context:equipmentSnapshot(d)};
 if(!validLabPlan(plan)){toast('请检查 A/B 值、基准参数及重复次数；A/B 必须不同');return false}
 let i=invBy(plan.inventoryId),g=db.gear.find(x=>x.id===plan.gear);if(plan.inventoryId&&(!i||i.teaId!==plan.teaId)){toast('批次与茶品不匹配');return false}
 if(g&&['A','B'].some(k=>labVariant(plan,k).water>g.ml)){toast('实验注水量超过茶器容量');return false}
 let old=db.labPlans;db.labPlans=[plan,...(old||[])];if(!save()){db.labPlans=old;return false}go('me:experiments');toast('实验计划已创建');return true},'创建实验');
 let f=$('dataForm');function values(){let v=LAB_VARIABLES.find(x=>x[0]===f.variable.value),n=+f[v[0]].value;for(let el of [f.a,f.b]){el.min=v[3];el.max=v[4];el.step=v[5]}f.a.value=Math.max(v[3],Math.round((n-(v[0]==='temp'?5:n*.1))/v[5])*v[5]).toFixed(v[5]===.1?1:0);f.b.value=n;$('labValueHint').textContent=v[1]+' · '+v[2]+' · A/B 仅改变此项；共同基准对应值将被替换。'}
 function rec(){let t=teaBy(f.teaId.value),m=f.mode.value,g=db.gear.find(x=>x.id===f.gear.value),ml=g?.ml|| (m==='gongfu'?110:150),p=profile(t,m,ml,'normal');f.temp.value=p.temp;f.seconds.value=p.times[0];f.grams.value=p.grams;f.water.value=ml;values()}
 f.teaId.addEventListener('change',()=>{let t=teaBy(f.teaId.value);f.inventoryId.replaceChildren(...linkedInventoryOptions(t).map(([v,n])=>new Option(n,v)));f.mode.value=LAB_MODES.includes(defaultMode(t))?defaultMode(t):'cup';rec()});f.mode.addEventListener('change',rec);f.gear.addEventListener('change',rec);f.variable.addEventListener('change',values);values();
}
function labStart(id,arm,repeat){
 let p=labPlanBy(id),slot={arm,repeat};if(!p||!labSlots(p).some(x=>x.arm===arm&&x.repeat===repeat))return;
 let state=labSlotState(p,slot,db);if(state.log){logDetail(state.log);return}if(state.session){active=state.session.id;go('brew');return}
 if(db.sessions.length>=12){toast('最多12个未结束茶席');return}if(!teaBy(p.teaId)){toast('茶品已不存在');return}
 let v=labVariant(p,arm),i=invBy(p.inventoryId),g=db.gear.find(x=>x.id===p.gear),w=db.water.find(x=>x.id===p.waterId);
 if(p.inventoryId&&(!i||i.teaId!==p.teaId||availableTea(db,i.id)<v.grams)){toast('固定批次不存在或可用库存不足');return}
 if((p.gear&&!g)||(p.waterId&&!w)||(g&&v.water>g.ml)){toast('茶器或水源不可用，或容量不足');return}
 // Compare selected environment to the plan; stock amount and reservation are not part of snapshot.
 if(JSON.stringify(equipmentSnapshot(p))!==JSON.stringify(p.context)){toast('固定环境档案已修改，请恢复原条件或创建新实验');return}
 let s={id:uid(),alarm:db.nextAlarm++,teaId:p.teaId,name:p.name+' · '+arm+repeat,mode:p.mode,water:v.water,grams:v.grams,temp:v.temp,times:[v.seconds],roundPlan:[{temp:v.temp,water:v.water}],index:0,rounds:[],status:'idle',left:v.seconds*1000,elapsed:0,end:0,created:now(),inventoryId:p.inventoryId,gear:p.gear,waterId:p.waterId,smart:{leaf:p.context.batch?.leaf||'normal',ratio:null,adaptive:false},started:0,context:equipmentSnapshot(p),lab:{planId:id,arm,repeat}};
 db.sessions.push(s);let old=active;active=s.id;if(!save()){db.sessions.pop();active=old;return}closeDialog();go('brew');
}
function labSessionCard(s){if(!s.lab)return '';let p=labPlanBy(s.lab.planId);return card('<h3>受控实验 · '+esc(s.lab.arm+String(s.lab.repeat))+'</h3><p class="hint">固定参数已锁定；可以暂停或提前出汤，实际偏差将进入报告。每次使用新茶叶。</p>'+(p?btn('实验进度','labDetail',p.id,'secondary block'):''))}
function labCards(){let plans=db.labPlans||[];return card('<h3>受控变量实验</h3><p class="muted">制定实验、执行 A/B 茶席、重复品鉴、比较结果。</p>'+btn(icon('plus')+' 新建受控实验','labNew','','primary block'))+(plans.length?plans.map(p=>{let slots=labSlots(p),done=slots.filter(x=>labSlotState(p,x,db).log).length;return card('<div class="row between"><div class="grow"><h3>'+esc(p.name)+'</h3><p class="hint">'+esc(labName(p.variable))+' · '+done+'/'+slots.length+' 已完成</p></div>'+btn('查看','labDetail',p.id,'secondary small')+'</div><div class="progress" style="margin-top:10px"><span style="width:'+done/slots.length*100+'%"></span></div>')}).join(''):empty('还没有受控实验，先创建一个计划。'))}
function labDetail(p){
 let slots=labSlots(p),stats=['A','B'].map(arm=>labStats(p,arm,db)),done=stats.reduce((n,x)=>n+x.logs.length,0),pending=slots.find(x=>{let z=labSlotState(p,x,db);return !z.log&&!z.session});
 let graph='<h3>整体评分对比 · 1–5</h3>'+ (stats.some(x=>x.rated.length)?chartBars(stats.map((x,i)=>({label:'方案 '+(i?'B':'A')+'（n='+x.rated.length+'）',value:x.mean})).filter(x=>x.value!==null),'/5',5):'<p class="hint">暂无已评分样本。</p>');
 let timeRows=slots.map(x=>{let l=labSlotState(p,x,db).log,d=l&&labDeviation(p,x.arm,l);return d&&d.actual!==null?{label:x.arm+x.repeat,value:Math.round(d.actual*10)/10}:null}).filter(Boolean);if(timeRows.length)graph+='<h3>实际出汤时长</h3>'+chartBars(timeRows,'s')+'<p class="hint">A/B 计划时长分别为 '+labVariant(p,'A').seconds+'s / '+labVariant(p,'B').seconds+'s。</p>';let clean=stats.every(x=>x.clean.length>=2);let report=clean?'<p class="note">符合计划容差的评分均值：A '+stats[0].cleanMean+' / B '+stats[1].cleanMean+'。仅描述这次个人实验，不证明因果或通用最优参数。</p>':'<p class="hint">每组至少两条评分且符合容差的记录后才展示合规均值对照；未评分样本不计入均值。</p>';
 let rows=slots.map(x=>{let z=labSlotState(p,x,db),d=z.log&&labDeviation(p,x.arm,z.log);return '<div class="listitem"><div class="row between"><b>'+x.arm+x.repeat+' · '+(z.log?'已完成':z.session?'进行中':'待执行')+'</b>'+btn(z.log?'记录':z.session?'继续':'开始','labStart',p.id+'|'+x.arm+'|'+x.repeat,'secondary small')+'</div>'+(d?'<p class="hint">实际 '+(d.actual===null?'—':round1(d.actual)+'s')+' · '+(z.log.score?z.log.score+'/5':'未评分')+' · '+(d.issues.length?esc(d.issues.join('；')):'符合计划容差')+'</p>':'<p class="hint">'+esc(labLabel(p,x.arm))+'</p>')+'</div>'}).join('');
 openDialog('<h2>'+esc(p.name)+'</h2><p class="hint">'+esc(teaBy(p.teaId)?.name||p.teaId)+' · '+esc(labName(p.variable))+' · '+done+'/'+slots.length+' 完成</p><div class="grid">'+['A','B'].map((arm,i)=>'<div class="metric"><b>'+arm+' · '+esc(String(p.values[arm]))+esc(LAB_VARIABLES.find(v=>v[0]===p.variable)[2])+'</b><small>'+esc(labLabel(p,arm))+'</small><p class="hint">'+stats[i].rated.length+' 个评分 · '+stats[i].deviations+' 次偏差</p></div>').join('')+'</div>'+
 '<p class="hint">固定：'+esc([p.context.batch?.name,p.context.gear?.name,p.context.water?.name].filter(Boolean).join(' · ')||'未指定批次、茶器和水源')+'；出汤容差为 ±max(2秒, 计划时间10%)。暂停及实际操作可能影响记录；这不是仪器测量。</p>'+
 (pending?btn('执行下一次 '+pending.arm+pending.repeat,'labStart',p.id+'|'+pending.arm+'|'+pending.repeat,'primary block'):'')+graph+report+
 '<h3>逐次记录</h3>'+rows+'<h3>保存冲泡方案</h3><p class="hint">保存固定计划而非把单次高分当成自动推荐；之后可在个人方案中继续调整。</p><div class="grid">'+btn('保存 A 方案','labSave',p.id+'|A','secondary')+btn('保存 B 方案','labSave',p.id+'|B','secondary')+'</div>'+
 '<p>'+esc(p.note)+'</p>'+btn('删除实验计划','labDelete',p.id,'danger block'))
}
function labSave(id,arm){let p=labPlanBy(id);if(!p||!['A','B'].includes(arm))return;let v=labVariant(p,arm);db.profiles.unshift({id:uid(),name:p.name+' · '+arm+' 方案',teaId:p.teaId,mode:p.mode,grams:v.grams,water:v.water,temp:v.temp,times:[v.seconds],roundPlan:[{temp:v.temp,water:v.water}],gear:p.gear,waterId:p.waterId,smart:{adaptive:false},sourceLabId:p.id});if(!save()){db.profiles.shift();return}toast('已保存到个人冲泡方案')}
function labDelete(id){if(db.sessions.some(s=>s.lab?.planId===id)){toast('请先完成或删除关联的活动茶席');return}confirmAction('删除实验计划','仅移除计划，已完成品鉴和库存消耗记录保留。',()=>{let old=db.labPlans;db.labPlans=old.filter(x=>x.id!==id);if(!save()){db.labPlans=old;return}go('me:experiments')})}
