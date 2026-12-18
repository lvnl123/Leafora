'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const d=fs.readFileSync('app/src/main/assets/data.js','utf8');
const {TEAS,TEA_REFERENCES}=new Function(d+'\nreturn {TEAS,TEA_REFERENCES}')();
assert.equal(TEAS.length,132);
assert.equal(new Set(TEAS.map(t=>t.id)).size,132);
assert.equal(TEAS[0].id,'tea001');assert.equal(TEAS[81].id,'tea082');
assert(TEAS.every(t=>t.referenceIds.every(id=>TEA_REFERENCES[id])));
const source=fs.readFileSync('app/src/main/assets/app.js','utf8');
const fn=source.slice(source.indexOf('function matchedTeas(){'),source.indexOf('function wikiList(){'));
const rawFind=new Function('allTeas','teaHidden','atlasFilter','wikiScope','wikiTag','wikiPhotosOnly','hasPackPhoto','galleryRows','category','wikiType','onlyFav','db','query','wikiSort',fn+'\nreturn matchedTeas()');
const find=(teas,...args)=>rawFind(()=>teas,()=>false,()=>true,'all','',false,()=>false,()=>[],...args);
assert.equal(find(TEAS,'全部','全部',false,{},'龙井','default').length,1);
assert(find(TEAS,'全部','全部',false,{},'gyokuro','default').some(t=>t.id==='tea067'));
assert(find(TEAS,'日本茶','绿茶',false,{},'','default').every(t=>t.category==='日本茶'&&t.teaType==='绿茶'));
assert.deepEqual(find(TEAS,'全部','全部',true,{favorites:['tea017']},'','default').map(t=>t.id),['tea017']);
console.log('PASS encyclopedia: stable IDs, references, bilingual search, combined filters, favorites');

