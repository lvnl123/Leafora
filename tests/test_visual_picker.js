'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const s=fs.readFileSync('app/src/main/assets/visual_picker.js','utf8');
const api=new Function("let db={preferences:{},gear:[],water:[]};const teaBy=id=>({id,name:'龙井',teaType:'绿茶',region:'浙江',english:'Longjing',flavor:'豆香'});const save=()=>true;"+s+"\nreturn {pickerInfo,pickerMatch,pickerView,setPickerView}")();
let info=api.pickerInfo('tea','tea001','西湖龙井');
assert(api.pickerMatch(info,'longjing 浙江'));assert(!api.pickerMatch(info,'红茶'));assert.equal(info.meta,'绿茶 · 浙江');assert.equal(api.pickerView('pick-tea'),'list');assert(api.setPickerView('pick-tea','cards'));assert.equal(api.pickerView('pick-tea'),'cards');assert.equal(api.pickerView('pick-batch'),'list');
console.log('PASS visual picker search, descriptions, independent display preferences');
