'use strict';
const SMART_MODES=['cup','gongfu','glass','english','japanese'];
const LEAF_FORMS=[['normal','按茶品默认'],['broken','碎叶 / 细嫩'],['rolled','紧结 / 球形'],['compressed','紧压 / 茶饼']];
const BREW_FEEDBACK=[['none','暂不调整'],['balanced','浓淡适中'],['weak','偏淡 / 浸出不足'],['strong','偏浓'],['bitter','苦涩偏重']];
const smartClamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const smartMedian=xs=>{let a=[...xs].sort((x,y)=>x-y),i=Math.floor(a.length/2);return a.length%2?a[i]:(a[i-1]+a[i])/2};
function smartEligible(mode){return SMART_MODES.includes(mode)}
function smartPlan(base,mode,ml,opts={}){
 let p={...base,times:[...base.times]},why=[];
 if(!smartEligible(mode))return {...p,why:['此方式保留原始模板，不做自动浸泡调整。']};
 let factor=opts.leaf==='broken'?.85:opts.leaf==='rolled'?1.1:opts.leaf==='compressed'?1.15:1;
 if(factor!==1){p.times=p.times.map((n,i)=>i===0?Math.round(smartClamp(n*factor,1,86400)):n);why.push('按叶形对首泡做小幅调整（编辑规则）。')}
 if(Number.isFinite(opts.ratio)&&opts.ratio>=2&&opts.ratio<=1000){p.grams=Math.round(smartClamp(ml/opts.ratio,.1,500)*10)/10;why.push('按 1:'+opts.ratio+' 茶水比计算投茶量。')}
 return {...p,why};
}
function historyPlan(logs,t,mode,ml,grams,temp,times,waterId='',gear='',leaf='normal',context=null){
 if(!t||!smartEligible(mode)||!Number.isFinite(ml)||ml<=0||grams<=0)return {count:0,times:[...times],learned:0};
 const ratio=grams/ml;
 const matched=logs.filter(l=>l.teaId===t.id&&l.mode===mode&&l.score>=4&&l.water>0&&l.grams>0&&Math.abs((l.rounds?.[0]?.water??l.water)/ml-1)<=.25&&Math.abs((l.grams/(l.rounds?.[0]?.water??l.water))/ratio-1)<=.15&&Math.abs((l.rounds?.[0]?.temp??l.temp)-temp)<=5&&String(l.waterId||'')===String(waterId||'')&&String(l.gear||'')===String(gear||'')&&String(l.smart?.leaf||'normal')===leaf&&(!context||(!context.gear&&!context.water)||l.context&&JSON.stringify(l.context.gear)===JSON.stringify(context.gear)&&JSON.stringify(l.context.water)===JSON.stringify(context.water))).sort((a,b)=>b.date-a.date).slice(0,12);
 let learned=0;
 const result=times.map((n,i)=>{
   let samples=matched.map(l=>l.rounds?.find(r=>r.round===i+1&&r.score>=4&&Math.abs(r.temp-temp)<=5&&Math.abs((r.water??l.water)/ml-1)<=.25&&Math.abs((l.grams/(r.water??l.water))/ratio-1)<=.15&&Number.isFinite(r.actualMs)&&r.actualMs>=1000&&r.actualMs<=86400000)).filter(Boolean).map(r=>r.actualMs/1000);
   if(samples.length<2)return n;
   learned++;
   return smartClamp(Math.round(smartMedian(samples)),Math.max(1,Math.ceil(n*.8)),Math.min(86400,Math.floor(n*1.2)));
 });
 return {count:matched.length,times:result,learned};
}
function feedbackPlan(base,feedback){
 let factor=({weak:1.15,strong:.85,bitter:.8})[feedback]||1;
 return smartClamp(Math.round(base*factor),1,86400)
}
function smartFormFields(saved,mode){
 let v=saved?.smart||{};
 return '<details class="smart-settings"><summary>智能冲泡选项</summary><div class="smart-settings-body">'+
 select('茶叶形态','smartLeaf',LEAF_FORMS,v.leaf||'normal')+
 input('固定茶水比 1 : N（留空使用推荐投茶量）','smartRatio',v.ratio||'','number','min="2" max="1000" step="0.1"')+
 '<label class="row atlas-check"><input type="checkbox" name="smartAdaptive" '+((v.adaptive??smartEligible(mode))?'checked':'')+'>根据出汤反馈调整下一泡</label>'+
 '<p class="hint">选择形态或比例后点重新计算。冷泡、煮茶、抹茶、审评、自定义保持原模板。</p></div></details>'+
 '<div class="smart-history" id="smartHistory"></div>';
}
function smartFormData(f){return {leaf:LEAF_FORMS.some(x=>x[0]===f.smartLeaf?.value)?f.smartLeaf.value:'normal',ratio:f.smartRatio?.value?Number(f.smartRatio.value):null,adaptive:!!f.smartAdaptive?.checked}}
function smartFormSummary(f){
 if(!f||!$('smartHistory'))return;
 let t=teaBy(f.teaId.value),ml=Number(f.water.value),g=Number(f.grams.value),temp=Number(f.temp.value),opts=smartFormData(f);
 let times=String(f.times.value).split(/[,，\s]+/).filter(Boolean).map(Number);
 let valid=times.length&&times.length<=20&&times.every(n=>Number.isInteger(n)&&n>=1&&n<=86400);
 let gear=db.gear.find(x=>x.id===f.gear.value),cap=gear&&ml>Number(gear.ml);
 let ratio=ml>0&&g>0?(ml/g).toFixed(1):'—';
 let h=valid?historyPlan(db.logs,t,f.mode.value,ml,g,temp,times,f.waterId.value,f.gear.value,opts.leaf,equipmentSnapshot({gear:f.gear.value,waterId:f.waterId.value})): {count:0,learned:0};
 $('smartHistory').innerHTML='<div class="row between"><span class="hint">当前茶水比</span><b>1 : '+esc(ratio)+'</b></div>'+
 (cap?'<p class="dangertext">注水量超过所选茶器记录容量，请检查。</p>':'')+
 '<p class="hint">'+(h.learned?'匹配 '+h.count+' 次高评分茶席，'+h.learned+' 泡有至少两次有效记录。可手动采用历史建议。':'暂未达到历史学习条件：相近参数、同茶品同方式，至少两次高评分逐泡记录。')+'</p>'+
 (h.learned?btn('采用历史时间建议','smartHistoryApply','','secondary block'):'');
}
function smartApplyHistory(){
 let f=$('dialogBody').querySelector('form');if(!f?.smartLeaf)return;
 let times=parseTimes(f.times.value);if(!times)return;
 let h=historyPlan(db.logs,teaBy(f.teaId.value),f.mode.value,+f.water.value,+f.grams.value,+f.temp.value,times,f.waterId.value,f.gear.value,smartFormData(f).leaf,equipmentSnapshot({gear:f.gear.value,waterId:f.waterId.value}));
 if(!h.learned){toast('暂无可用历史建议');return}
 f.times.value=h.times.join(',');dialogDirty=true;$('profileNote').textContent='采用个人历史高评分记录的逐泡中位数；相对当前方案最多调整20%。';smartFormSummary(f);
}
function smartSessionCard(s){
 if(!s.teaId||s.lab)return '';
 let applicable=smartEligible(s.mode),last=s.rounds.at(-1),ratio=s.water>0&&s.grams>0?(s.water/s.grams).toFixed(1):'—';
 return card('<div class="row between"><h3>智能冲泡</h3>'+(applicable?btn(s.smart?.adaptive?'反馈调整：开':'反馈调整：关','smartToggle',s.id,'chip '+(s.smart?.adaptive?'active':'')):'<span class="pill">固定模板</span>')+'</div>'+
 '<div class="row between" style="margin-top:10px"><span class="muted">当前茶水比</span><b>1 : '+esc(ratio)+'</b></div>'+
 (last?.adjustment?'<p class="note">上泡反馈：'+esc(BREW_FEEDBACK.find(x=>x[0]===last.feedback)?.[1]||'')+' · 下泡 '+last.adjustment.before+'s → '+last.adjustment.after+'s</p>':'<p class="hint">'+(applicable?'每泡出汤时可选择浓淡、苦涩反馈，开启后仅调整下一泡时长。':'该方式不自动调整浸泡时长。')+'</p>')+
 (s.status==='idle'&&s.rounds.length&&applicable?btn('调整本泡水温 / 时间','smartNext',s.id,'secondary block'):'')+
 (s.rounds.length?'<h3 style="margin-top:14px">计划与实际用时</h3>'+chartBars(s.rounds.flatMap(r=>[{label:'第 '+r.round+' 泡 · 计划',value:r.target},{label:'第 '+r.round+' 泡 · 实际',value:Math.round(r.actualMs/100)/10}]),'s')+'<p class="hint">已确认的实际时间，不代表传感器测量。</p>':''));
}
function smartEditNext(s){if(s.lab){toast('实验参数已锁定');return}
 if(s.status!=='idle'||!s.rounds.length||!smartEligible(s.mode))return;
 openForm('调整本泡参数',input('本泡水温 °C','temp',s.temp,'number','required min="0" max="100" step="1"')+input('本泡时长 秒','seconds',s.times[s.index],'number','required min="1" max="86400" step="1"')+'<p class="hint">仅调整本泡，其他泡次及已确认记录不改变。</p>',d=>{if(s.status!=='idle')return false;let p=roundPlan(s);p[s.index].temp=+d.temp;s.roundPlan=p;s.temp=+d.temp;s.times[s.index]=+d.seconds;s.left=s.times[s.index]*1000;save();render();return true});
}
function smartFeedbackFields(s){
 return smartEligible(s.mode)?select('浓淡 / 苦涩反馈','feedback',BREW_FEEDBACK,'none')+'<p class="hint">'+(s.smart?.adaptive?'已开启下一泡时长调整：偏淡 +15%，偏浓 −15%，苦涩 −20%。':'反馈仅记录，不自动改变下一泡。')+'</p>':'';
}
function applySmartFeedback(s,r,feedback){
 r.feedback=BREW_FEEDBACK.some(x=>x[0]===feedback)?feedback:'none';
 if(s.lab||!s.smart?.adaptive||!smartEligible(s.mode)||s.index+1>=s.times.length)return;
 let before=s.times[s.index+1],after=feedbackPlan(before,r.feedback);
 if(before!==after){s.times[s.index+1]=after;r.adjustment={before,after}}
}
function smartGuide(){openDialog('<h2>智能冲泡说明</h2><p>根据百科起始参数、冲泡方式、实际注水量、茶水比及茶叶形态生成方案。茶器选择仅用于填写容量，不推算保温性能。</p><h3>历史学习</h3><p>同一茶品、同方式、相近温度与用量、相同茶器及水源，至少两次整体及逐泡评分均为4–5分的记录才用于建议。仅在主动采用时修改时间。</p><h3>逐泡反馈</h3><p>偏淡 +15%，偏浓 −15%，苦涩 −20%；仅作用于下一泡，不改变已完成记录。可随时关闭或手动调整。</p><p class="hint">这是本地可解释规则，不是实验拟合模型，也不测量实际茶汤成分。以包装指引及实际口感为准。</p>')}
