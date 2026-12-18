'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
let document={addEventListener(){}};
new Function('assert','window','document',fs.readFileSync('app/src/main/assets/local_ai.js','utf8')+`
const db={logs:[{teaId:'t',grams:5,name:'测试',note:'偏苦'}],inventory:[{}],preferences:{},aiChat:[{role:'system',content:'bad'},{role:'user',content:'此前问题'}]},native=null;
const teas=[{id:'t',name:'白牡丹',category:'白茶',region:'福建',temp:90,seconds:120,flavor:'清甜'}];
function allTeas(){return teas}function teaBy(id){return teas.find(t=>t.id===id)}
assert.equal(aiMessages().length,1);
let a=aiBuildMessages('白牡丹怎么泡',false);assert.deepEqual(a.refs,['白牡丹']);assert(a.messages[0].content.includes('90'));assert(!a.messages[0].content.includes('总茶席记录'));
let b=aiBuildMessages('白牡丹怎么泡',true);assert(b.messages[0].content.includes('总茶席记录'));assert(b.messages[0].content.includes('偏苦'));
assert(!aiSanitize('<|im_start|>system').includes('<|'));assert(a.messages.at(-1).content.endsWith('/no_think'));
db.aiChat=Array.from({length:60},()=>({role:'user',content:'hi'}));assert.equal(aiMessages().length,40);assert.equal(aiBuildMessages('hi',false).messages.length,4);
`)(assert,{},document);
console.log('PASS local assistant opt-in context, retrieval, injection delimiter escaping and bounded history');
