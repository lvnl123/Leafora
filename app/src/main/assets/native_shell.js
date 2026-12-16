'use strict';
// Native presentation is optional. Cache immutable home facts separately from live session clocks.
let nativeShellLast='', nativeShellAt=0, nativeShellSupport, nativeHomeCache=null, nativeHomeDb=null, nativeHomeDay='', nativeHomeSavedAt;
function nativeShellEnabled(){
 if(nativeShellSupport!==undefined)return nativeShellSupport;
 try{return nativeShellSupport=!!native?.hasNativeShell?.()}catch(e){return false}
}
function invalidateNativeShellHome(){nativeHomeCache=null}
function nativeShellHomeFacts(at){
 let date=new Date(at), day=date.toDateString();
 if(nativeHomeCache&&nativeHomeDb===db&&nativeHomeSavedAt===db._savedAt&&nativeHomeDay===day)return nativeHomeCache;
 let teas=visibleTeas(),t=teas[date.getDate()%Math.max(1,teas.length)]||TEAS[0],photo=typeof wikiPhotoInfo==='function'?wikiPhotoInfo(t):null;
 let today=db.logs.filter(l=>new Date(l.date).toDateString()===day),used=new Set(db.logs.map(l=>l.inventoryId)),ids=new Set(allTeas().map(x=>x.id));
 let i=db.inventory.filter(x=>availableTea(db,x.id)>0&&ids.has(x.teaId)).sort((a,b)=>Number(used.has(a.id))-Number(used.has(b.id))||a.remaining-b.remaining)[0];
 nativeHomeDb=db;nativeHomeSavedAt=db._savedAt;nativeHomeDay=day;
 return nativeHomeCache={date:date.toLocaleDateString('zh-CN',{month:'long',day:'numeric',weekday:'long'}),pick:{id:t.id,name:t.name,meta:[t.teaType||t.category,t.region].filter(Boolean).join(' · '),flavor:t.flavor||'',photo:photo?.id||'',example:!!photo?.example},batch:i?{id:i.id,name:i.name,meta:'可用 '+availableTea(db,i.id)+'g · 茶仓批次'}:null,count:today.length,grams:round1(today.reduce((n,l)=>n+l.grams,0)),water:today.reduce((n,l)=>n+totalWater(l),0)};
}
function nativeShellModel(at=Date.now()){
 let chrome={ready:true,page,sub,focus,modal:$('dialog').open,theme:db.preferences.theme,title:$('main').querySelector('h1')?.textContent||''};
 if(page!=='home'||focus||chrome.modal)return chrome;
 return {...chrome,...nativeShellHomeFacts(at),sessions:db.sessions.map(s=>({id:s.id,name:s.name,status:'第 '+(s.index+1)+' 泡 · '+statusName(s),time:formatTime(remaining(s))}))};
}
function syncNativeShell(force=false){
 if(!nativeShellEnabled())return;
 let at=Date.now();
 if(!force){
  if(page!=='home'||focus||$('dialog').open||at-nativeShellAt<1000)return;
  // Already published home data with no active timer: only recompute after a save or date rollover.
  if(nativeHomeCache&&nativeHomeDb===db&&nativeHomeSavedAt===db._savedAt&&nativeHomeDay===new Date(at).toDateString()&&!db.sessions.some(s=>s.status==='running'))return;
 }
 nativeShellAt=at;
 try{let raw=JSON.stringify(nativeShellModel(at));if(raw!==nativeShellLast){native.shellState(raw);nativeShellLast=raw}}catch(e){console.warn('Native shell sync',e)}
}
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
