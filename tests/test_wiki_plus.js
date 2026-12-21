'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const p=fs.readFileSync('app/src/main/assets/personal_wiki.js','utf8'),w=fs.readFileSync('app/src/main/assets/wiki_plus.js','utf8');
const packs=fs.readFileSync('app/src/main/assets/wiki_source_packs.js','utf8');
const api=new Function('const window={};const TEAS=[];let db={};const TEA_PHOTOS={tea001:[],tea006:[]};const TEA_PHOTO_AVAILABLE=["tea001","tea006"];'+p+'\n'+packs+'\n'+w+'\nreturn {parseTeaPack,validateWiki,readCsv,wikiPhotoInfo,WIKI_SOURCE_PACKS,wikiFitsStorage}')();
let x=api.parseTeaPack(JSON.stringify({teas:[{name_zh:'龙井',category:'Green Tea'},{name_zh:'冰岛生茶',category:"Pu'er Tea",region:'云南'},{name_zh:'冰岛生茶',category:"Pu'er Tea"},{name_zh:'茉莉龙珠',category:'Scented Tea'}]}),[{name:'龙井'}],'https://chinatea.house/dataset/');
assert.equal(x.rows.length,2);assert.equal(x.duplicates,2);assert.equal(x.rows[0].teaType,'普洱生茶专题');assert.equal(x.rows[1].category,'花茶及其他');assert(x.rows[0].parameterStatus.includes('估算'));
const csv=api.parseTeaPack('name,category,region,temp,seconds\n"测试,茶",Green Tea,云南,85,90',[]);
assert.equal(csv.rows[0].name,'测试,茶');assert.equal(csv.rows[0].temp,85);
assert(api.validateWiki({custom:x.rows.map((r,i)=>({...r,id:'custom-test'+i})),edits:{},hidden:[]}));
console.log('PASS external database, CSV, dedup, estimated parameters and storage validation');

assert.deepEqual(api.wikiPhotoInfo({id:'tea006',category:'绿茶'}),{id:'tea006',exact:true});
assert.equal(api.wikiPhotoInfo({id:'tea007',category:'绿茶'}),null);
assert.deepEqual(api.wikiPhotoInfo({id:'tea007',category:'绿茶'},true),{id:'tea001',example:true});

const payload=Array.from({length:12000},(_,i)=>({name:'扩容测试茶'+i,category:'绿茶'}));
const large=api.parseTeaPack(JSON.stringify(payload),[]);
assert.equal(large.rows.length,12000);
assert.throws(()=>api.parseTeaPack(JSON.stringify([...payload,{name:'额外记录'}]),[]),/12,000/);
const personal={custom:large.rows.map((r,i)=>({...r,id:'custom-'+i})),edits:{},hidden:[]};
assert(api.validateWiki(personal));
assert(api.wikiFitsStorage(personal));
assert(!api.validateWiki({...personal,custom:[...personal.custom,{...personal.custom[0],id:'custom-extra'}]}));
for(const pack of api.WIKI_SOURCE_PACKS){
    assert.equal(pack.entries.length,8);
    const rows=pack.entries.map(([name,english,category,region,aliases,overview,sourceUrl])=>({name,english,category,region,aliases,overview,sourceUrl}));
    const parsed=api.parseTeaPack(JSON.stringify(rows),[],pack.name);
    assert.equal(parsed.rows.length,8);
    assert(parsed.rows.every(r=>r.sourceUrl.startsWith('https://')&&r.origin.includes(pack.name)));
}
console.log('PASS 12,000-record capacity, limits and offline source packs');
