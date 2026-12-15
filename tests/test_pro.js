'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const d=fs.readFileSync('app/src/main/assets/data.js','utf8'),p=fs.readFileSync('app/src/main/assets/personal_wiki.js','utf8'),q=fs.readFileSync('app/src/main/assets/wiki_pro.js','utf8');
const {TEAS,validateWiki,recordWikiHistory,PRO_TERMS,PRO_PROCESS,PRO_STANDARDS,dialogOutside}=new Function(d+'\nconst window={};let db={};\n'+p+'\n'+q+'\nreturn {TEAS,validateWiki,recordWikiHistory,PRO_TERMS,PRO_PROCESS,PRO_STANDARDS,dialogOutside}')();
let w={custom:[],edits:{tea001:{name:'个人龙井',temp:85}},hidden:[]};recordWikiHistory(w,'tea001');assert.equal(w.history.tea001[0].row.name,'个人龙井');assert(validateWiki(w));for(let i=0;i<8;i++)recordWikiHistory(w,'tea001');assert.equal(w.history.tea001.length,5);assert(validateWiki(JSON.parse(JSON.stringify(w))));
w.history.tea001[0].row.photo='bad';assert(!validateWiki(w));delete w.history.tea001[0].row.photo;assert(validateWiki(w));assert.equal(PRO_TERMS.length,18);assert.equal(PRO_PROCESS.length,8);assert.equal(PRO_STANDARDS.length,3);
let el={getBoundingClientRect:()=>({left:10,right:100,top:20,bottom:200})};assert(dialogOutside(el,5,30));assert(!dialogOutside(el,15,30));
console.log('PASS professional library, bounded history, validation, backdrop hit testing');
