'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const read=n=>fs.readFileSync('app/src/main/assets/'+n+'.js','utf8');
new Function('assert',[read('data'),read('tea_culture'),read('culture_land'),read('culture_explore'),read('inventory_plus'),read('storage_insights')].join('\n')+`
const ids=new Set(TEA_OBJECTS.map(o=>o.id)),articles=new Set(CULTURE_ARTICLES.map(a=>a.id));
assert.equal(ids.size,TEA_OBJECTS.length);assert.equal(new Set(CULTURE_PLACES.map(p=>p.id)).size,CULTURE_PLACES.length);
assert(TEA_TIMELINE.every((e,i)=>!i||e.year>=TEA_TIMELINE[i-1].year));
for(const e of TEA_TIMELINE){assert(e.refs.every(k=>exploreSource(k)[1].startsWith('https://')));assert(!e.article||articles.has(e.article));assert(!e.object||ids.has(e.object))}
for(const p of CULTURE_PLACES){assert(p.articles.every(x=>articles.has(x)));assert(p.objects.every(x=>ids.has(x)));assert(Math.abs(p.lat)<=90&&Math.abs(p.lon)<=180)}
assert(cultureMapRows('asia').some(p=>p.id==='uji'));assert(!cultureMapRows('asia').some(p=>p.id==='worcester'));assert(cultureMapRows('world').some(p=>p.id==='worcester'));
assert(CULTURE_LAND.every(poly=>poly.length>3&&poly.every(([x,y])=>Number.isFinite(x)&&Number.isFinite(y))));
assert(TEAS.slice(-8).every(t=>t.referenceIds.length&&t.referenceIds.every(r=>TEA_REFERENCES[r])));
const i={id:'a',name:'生普',initial:100,remaining:40,bought:'2026-12-01',price:100,currency:'CNY'};
const data={date:'2026-12-18',temp:'',humidity:'0',condition:'normal',note:'观察'};
assert(observationRecord(i,data,'ob1','2026-12-18'));assert.equal(i.observations[0].temp,null);assert.equal(i.observations[0].humidity,0);
assert(!observationRecord(i,{...data,date:'2026-12-19'},'future','2026-12-18'));
assert(!observationRecord(i,{...data,humidity:'101'},'bad','2026-12-18'));
assert(observationRecord(i,{...data,temp:'20',humidity:''},'ob1','2026-12-18'));assert.equal(i.observations.length,1);assert.equal(i.observations[0].humidity,null);
const store={inventory:[i,{id:'b',name:'红茶',initial:50,remaining:25,bought:'2026-11-01',price:10,currency:'USD'},{id:'c',name:'无日期',initial:20,remaining:20,bought:'',price:10,currency:'CNY'}],logs:[{date:+new Date(2026,11,18,12),grams:5,context:{batch:{price:100,initial:100,currency:'CNY'}}},{date:+new Date(2026,11,18,10),grams:3},{date:+new Date(2026,10,1),grams:1}]};
assert(validStorageInsightsBackup(store));let a=spendingSummary(store,'30',new Date(2026,11,18,12));
assert.deepEqual(a.purchasesMoney,[['CNY',100]]);assert.deepEqual(a.brewMoney,[['CNY',5]]);assert.equal(a.logs,2);assert.equal(a.days,1);assert.equal(a.grams,8);assert.equal(a.unpriced,1);assert.equal(a.purchaseMissing,1);assert.equal(a.months.at(-1).grams,8);
assert(archivePurchase(store,i));assert.equal(spendingSummary(store,'30',new Date(2026,11,18)).purchases.length,1);store.inventory.shift();
assert.deepEqual(spendingSummary(store,'30',new Date(2026,11,18)).purchasesMoney,[['CNY',100]]);assert(validStorageInsightsBackup(store));assert(!validStorageInsightsBackup({inventory:[{observations:[null]}]}));assert(!validStorageInsightsBackup({...store,purchaseArchive:[null]}));
`)(assert);
console.log('PASS cultural references, map bounds, stable records, storage validation, purchase archive, period and cost calculations');
