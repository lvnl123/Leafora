'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
new Function('assert','window','document',fs.readFileSync('app/src/main/assets/ai_links.js','utf8')+'\n'+fs.readFileSync('app/src/main/assets/local_ai.js','utf8')+'\n'+fs.readFileSync('app/src/main/assets/tea_vision.js','utf8')+`
let wrote=0,route='';const db={logs:[{id:'l',teaId:'t',grams:5,name:'白牡丹',score:4,note:'偏苦',date:'2026-01-01'}],inventory:[{id:'batch',name:'白牡丹',teaId:'t',remaining:20}],sessions:[],profiles:[{id:'p',name:'旧方案'}],gear:[],water:[],recipes:[],wishlist:[],favorites:[],experiments:[],preferences:{},aiChat:[{role:'system',content:'bad'},{role:'user',content:'此前问题'}]},native=null,active='';
const teas=[{id:'t',name:'白牡丹',category:'白茶',region:'福建',temp:90,seconds:120,flavor:'清甜'}];
const TEAS=teas.slice();function profile(t){return {temp:t.temp,grams:3,times:[t.seconds]}}
function allTeas(){return teas}function teaBy(id){return teas.find(t=>t.id===id)}function invBy(id){return db.inventory.find(t=>t.id===id)}function sessBy(){return null}function journeyPlans(){return []}function stockFacts(){return {available:15}}function round1(n){return Math.round(n*10)/10}function go(r){route=r}function toast(){}function closeDialog(){}function newBrew(){wrote++}function recipeForm(){wrote++}
assert.equal(aiMessages().length,1);let a=aiBuildMessages('白牡丹怎么泡',false);assert(a.refs.includes('白牡丹'));assert(a.messages[0].content.includes('90'));assert(!a.messages[0].content.includes('总茶席记录'));
assert.equal(aiTopicFor('比较龙井和白茶的冲泡参数'),'compare');
assert.equal(aiTopicFor('帮我查看茶席计划'),'journey');
assert.equal(aiTopicFor('我的冲泡方案'),'profiles');
let b=aiBuildMessages('我的品鉴记录',true);assert(b.messages[0].content.includes('偏苦'));assert(b.messages[0].content.includes('评分'));
assert(!aiSanitize('<|im_start|>system').includes('<|'));assert(a.messages.at(-1).content.endsWith('/no_think'));
for(const [topic] of AI_TOPICS){aiTopic=topic;let linked=aiLinkedData('测试',false);if(!['wiki','culture','auto'].includes(topic))assert(!JSON.stringify(linked.data).includes('偏苦'));aiLinkedData('测试',true)}
teas.push({id:'other',name:'自制秘密茶',category:'白茶',personal:true,temp:95,seconds:30});
aiTopic='compare';aiTeaSelection={ids:['t','other'],mode:'gongfu'};
assert(!JSON.stringify(aiBuildMessages('对比已选茶',false)).includes('自制秘密茶'));
let comparison=aiBuildMessages('对比已选茶',true);
assert(comparison.refs.includes('白牡丹')&&comparison.refs.includes('自制秘密茶'));
assert(comparison.messages[0].content.includes('"首泡秒":30'));
aiTopic='wiki';aiTeaSelection={ids:['t']};
assert(aiBuildMessages('怎么泡？',false).refs.includes('白牡丹'));
db.aiChat.push({role:'assistant',content:'私人记录摘要',personal:true});
assert(!JSON.stringify(aiBuildMessages('继续',false)).includes('私人记录摘要'));
aiOpenTea(['t']);assert.equal(route,'me:ai');assert.equal(aiTopic,'wiki');assert(aiBuildMessages(aiDraft,false).refs.includes('白牡丹'));route='';
aiTeaSelection=null;
aiTopic='inventory';let read=aiLinkedData('库存',true);assert(read.data.库存[0].remaining===20);assert(read.data.库存[0].可用克数===15);assert.equal(wrote,0);aiTools=read.tools;let idx=aiTools.findIndex(x=>x.kind==='batchBrew');aiRunTool(idx);assert.equal(wrote,0);db.preferences.aiPersonal=true;aiRunTool(idx);assert.equal(wrote,1);db.inventory=[];aiRunTool(idx);assert.equal(wrote,1);
aiTools=[{kind:'route',id:'https://evil.test'},{kind:'wipe'}];aiRunTool(0);aiRunTool(1);assert.equal(route,'');assert.equal(wrote,1);
db.aiChat=Array.from({length:80},(_,i)=>({role:i%2?'assistant':'user',content:'历史'+i,personal:false}));assert.equal(aiMessages().length,60);assert(aiBuildMessages('继续',false).messages.length<=8);assert(aiBuildMessages('继续',false).messages[0].content.includes('较早问题摘要'));
db.aiChat=[
  {role:'user',content:'未完成的旧提问'},
  {role:'user',content:'记住白牡丹'},
  {role:'assistant',content:'记住了白牡丹',personal:false},
  {role:'user',content:'我的库存情况'},
  {role:'assistant',content:'私人库存汇总',personal:true}
];
let follow=aiBuildMessages('上一款茶是什么',false).messages;
assert.deepEqual(follow.map(m=>m.role),['system','user','assistant','user']);
assert(follow[2].content.includes('白牡丹'));
assert(!JSON.stringify(follow).includes('未完成的旧提问'));
assert(!JSON.stringify(follow).includes('私人库存汇总'));
const pack='品名：白牡丹\\n产地：福建\\n采摘年份：2025\\n净含量：０.０５ kg\\n水温：85 ℃\\n冲泡时间：2 分钟';
assert.deepEqual(visionFields(pack),{name:'白牡丹',region:'福建',year:'2025',grams:50,temperature:85,seconds:120});
assert.equal(visionFields('规格：50g × 3\\n水温：125°C').grams,null);
assert.equal(visionFields('水温：125°C').temperature,null);
visionAttachment={id:'scan1',text:pack,labels:['Package']};
const attached=aiBuildMessages('请整理图片信息',false);
assert(attached.refs.includes('茶图识别结果'));
assert(attached.messages[0].content.includes('白牡丹'));
db.aiChat=[{role:'user',content:'这图写的什么'},{role:'assistant',content:'上张图片的私有文字',personal:false,visionId:'scan1'}];
visionAttachment=null;
assert(!JSON.stringify(aiBuildMessages('继续',false)).includes('上张图片的私有文字'));
`)(assert,{}, {addEventListener(){}});
console.log('PASS local AI consent across linked topics, actual data projections, bounded continuity, action whitelist and stale-ID checks');
