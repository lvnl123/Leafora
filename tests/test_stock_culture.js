'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const code=fs.readFileSync('app/src/main/assets/inventory_plus.js','utf8')+'\n'+fs.readFileSync('app/src/main/assets/tea_culture.js','utf8');
new Function('assert',code+`
const i={id:'one',name:'春茶',remaining:30,initial:50,price:100,currency:'CNY',lowAt:6,reviewDate:'2026-12-18'};
const b={id:'two',name:'红茶',remaining:20,initial:20,price:5,currency:'USD',opened:'2026-12-17'};
const store={inventory:[i,b],sessions:[{inventoryId:'one',grams:24}]};
assert.deepEqual(stockFacts(store,i,'2026-12-18'),{reserved:24,available:6,low:true,empty:false,review:true,opened:false});
assert.equal(stockAdjust(store,i,23,'count'),false);
assert.equal(stockAdjust(store,i,31,'gift'),false);
assert.equal(stockAdjust(store,i,50.1,'count'),false);
assert.equal(stockAdjust(store,i,25,'gift','share',1),true);
assert.equal(i.remaining,25);
assert.deepEqual(i.stockHistory[0],{date:1,before:30,after:25,reason:'gift',note:'share'});
assert.equal(stockMatch(store,store.inventory,'春','low').length,1);
assert.equal(stockMatch(store,store.inventory,'','opened').length,1);
assert.deepEqual(stockCosts([i,b]),[['CNY',50],['USD',5]]);
assert.equal(stockValidDate('2026-02-30'),false);
assert.equal(validStockBackup(store),true);
assert.equal(validStockBackup({inventory:[{stockHistory:[null]}]}),false);
assert.equal(validCultureBackup({}),true);
assert.equal(validCultureBackup({cultureProgress:{read:['cn-road'],saved:[],answers:{'cn-road':1}}}),true);
assert.equal(validCultureBackup({cultureProgress:{read:['missing'],saved:[],answers:{}}}),false);
assert.equal(validCultureBackup({cultureProgress:{read:[],saved:[],answers:{'cn-road':9}}}),false);
assert.equal(new Set(CULTURE_ARTICLES.map(x=>x.id)).size,CULTURE_ARTICLES.length);
for(const a of CULTURE_ARTICLES){assert(a.source.length); for(const key of a.source)assert(CULTURE_SOURCES[key][1].startsWith('https://')); assert(a.question[1][a.question[2]])}
`)(assert);
console.log('PASS batch reservations, adjustment history, cost separation, review dates and culture progress/source validation');
