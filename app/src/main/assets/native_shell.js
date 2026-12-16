'use strict';
// Native presentation is optional: browsers and old Android builds retain the original navigation.
let nativeShellLast='', nativeShellAt=0;
function nativeShellEnabled(){try{return !!native?.hasNativeShell?.()}catch(e){return false}}
function nativeShellModel(at=Date.now()){
 if(page!=='home'||focus||$('dialog').open)return {ready:true,page,sub,focus,modal:$('dialog').open,theme:db.preferences.theme,title:$('main').querySelector('h1')?.textContent||''};
 let teas=visibleTeas(),t=teas[new Date(at).getDate()%Math.max(1,teas.length)]||TEAS[0],photo=typeof wikiPhotoInfo==='function'?wikiPhotoInfo(t):null;
 let today=db.logs.filter(l=>new Date(l.date).toDateString()===new Date(at).toDateString());
 let i=db.inventory.filter(x=>availableTea(db,x.id)>0&&teaBy(x.teaId)).sort((a,b)=>Number(db.logs.some(l=>l.inventoryId===a.id))-Number(db.logs.some(l=>l.inventoryId===b.id))||a.remaining-b.remaining)[0];
 let modal=$('dialog').open;
 return {ready:true,page,sub,focus,modal,theme:db.preferences.theme,title:$('main').querySelector('h1')?.textContent||'',date:new Date(at).toLocaleDateString('zh-CN',{month:'long',day:'numeric',weekday:'long'}),pick:{id:t.id,name:t.name,meta:[t.teaType||t.category,t.region].filter(Boolean).join(' · '),flavor:t.flavor||'',photo:photo?.id||'',example:!!photo?.example},batch:i?{id:i.id,name:i.name,meta:'可用 '+availableTea(db,i.id)+'g · 茶仓批次'}:null,count:today.length,grams:round1(today.reduce((n,l)=>n+l.grams,0)),water:today.reduce((n,l)=>n+totalWater(l),0),sessions:db.sessions.map(s=>({id:s.id,name:s.name,status:'第 '+(s.index+1)+' 泡 · '+statusName(s),time:formatTime(remaining(s))}))};
}
function syncNativeShell(force=false){if(!nativeShellEnabled())return;let at=Date.now();if(!force&&(page!=='home'||at-nativeShellAt<1000))return;nativeShellAt=at;try{let raw=JSON.stringify(nativeShellModel(at));if(raw!==nativeShellLast){native.shellState(raw);nativeShellLast=raw}}catch(e){console.warn('Native shell sync',e)}}
window.leaforaShellAction=(action,arg='')=>{
 if(!nativeShellEnabled()||$('dialog').open||focus)return false;
 if(action==='go'&&['home','brew','wiki','inventory','me','me:logs','me:experiments','me:tasting','me:collection','me:assistant','me:knowledge'].includes(arg))go(arg);
 else if(action==='theme')toggleAppearance();
 else if(action==='newbrew'&&teaBy(arg))newBrew(arg);
 else if(action==='tea'&&teaBy(arg)){go('wiki');teaDetail(teaBy(arg))}
 else if(action==='invbrew'&&invBy(arg))newBrew('',arg);
 else if(action==='session'&&sessBy(arg)){active=arg;go('brew')}
 else return false;
 syncNativeShell(true);return true;
};
function setupNativeShell(){if(!nativeShellEnabled())return;new MutationObserver(()=>syncNativeShell(true)).observe($('dialog'),{attributes:true,attributeFilter:['open']});}
