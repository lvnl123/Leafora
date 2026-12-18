'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const read=n=>fs.readFileSync('app/src/main/assets/'+n+'.js','utf8');
new Function('assert',["const MODES=[['cup','杯泡'],['gongfu','功夫茶']];const totalWater=l=>l.rounds.reduce((n,r)=>n+r.water,0);",read('inventory_plus'),read('brew_smart'),read('brew_links'),read('warehouse'),read('profile_exchange'),read('annual_review')].join('\n')+`
let p={id:'private',name:'个人方案',teaId:'tea001',mode:'cup',grams:3.5,times:[15,20],water:120,temp:90,roundPlan:[{temp:90,water:120},{temp:85,water:130}],gear:'privateGear',waterId:'privateWater',smart:{leaf:'normal',adaptive:true},note:'private note'};
let pack=profileSharePack(p,{name:'龙井'});assert(profileShareValid(pack));assert(!JSON.stringify(pack).includes('private'));assert(!('gear' in pack));assert.equal(pack.rounds[1].temp,85);
let parsed=profileShareParse(JSON.stringify({...pack,gear:'malicious',unexpected:'ignore'}));assert(!('gear' in parsed));let local=profileShareLocal(parsed,'tea002','newid');assert.equal(local.teaId,'tea002');assert.equal(local.smart.adaptive,false);assert.equal(local.gear,'');
assert(!profileShareParse(JSON.stringify({...pack,grams:0})));assert(!profileShareParse(JSON.stringify({...pack,rounds:[{temp:101,water:120}]})));assert(!profileShareParse(JSON.stringify({...pack,times:[0,20]})));assert(!profileShareParse('not json'));assert(!profileShareParse('x'.repeat(30001)));
let ls=[{date:+new Date(2026,0,1,12),teaId:'a',name:'茶A',grams:4,rounds:[{water:120}],mode:'cup',score:0},{date:+new Date(2026,0,2,12),teaId:'a',name:'茶A',grams:5,rounds:[{water:130}],mode:'cup',score:4},{date:+new Date(2026,0,2,14),teaId:'b',name:'茶B',grams:2,rounds:[{water:120}],mode:'cup',score:5},{date:+new Date(2025,11,31,12),teaId:'a',name:'茶A',grams:3,rounds:[{water:150}],mode:'cup',score:1}];
let a=annualStats(ls,2026);assert.equal(a.count,3);assert.equal(a.days,2);assert.equal(a.streak,2);assert.equal(a.grams,11);assert.equal(a.water,370);assert.equal(a.variety,2);assert.equal(a.months[0].count,3);assert.equal(a.top[0].name,'茶A');assert.equal(a.favorite[0].name,'茶B');assert.equal(a.top[0].mean,4);assert.equal(a.top[0].rated,1);assert.equal(annualStats([],2026).streak,0);
`)(assert);
console.log('PASS profile privacy and import validation, actual ratings, calendar year, unique days and streaks');
