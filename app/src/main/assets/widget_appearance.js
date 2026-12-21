'use strict';

const WIDGET_THEMES=['app','system','jade','white','rock','dark','matcha','red','bamboo','amber','mist','ink'];
const WIDGET_STYLES=['cup','landscape','bamboo','minimal'];
const WIDGET_APP_THEMES=['jade','white','rock','dark','matcha','red'];

function cleanWidgetPreferences(p={}){
 return {
  widgetTheme:WIDGET_THEMES.includes(p.widgetTheme)?p.widgetTheme:'app',
  widgetStyle:WIDGET_STYLES.includes(p.widgetStyle)?p.widgetStyle:'cup'
 };
}
function syncBrewWidget(){
 if(!native?.setBrewWidgetAppearance)return true;
 const p=cleanWidgetPreferences(db.preferences);
 const theme=WIDGET_APP_THEMES.includes(db.preferences.theme)?db.preferences.theme:'jade';
 try{return native.setBrewWidgetAppearance(theme,p.widgetTheme,p.widgetStyle)===true}
 catch(e){return false}
}
function brewWidgetCatalog(){
 try{
  const catalog=JSON.parse(native?.brewWidgetCatalog?.()||'null');
  if(catalog&&Array.isArray(catalog.palettes)&&Array.isArray(catalog.styles))return catalog;
 }catch(e){}
 return null;
}
function widgetEffectiveTheme(p,catalog){
 const choice=cleanWidgetPreferences(p).widgetTheme;
 if(choice==='app')return WIDGET_APP_THEMES.includes(p.theme)?p.theme:'jade';
 if(choice==='system')return catalog.systemTheme==='dark'?'dark':'jade';
 return choice;
}
function widgetColor(value){
 return /^#[0-9a-f]{6}$/i.test(value)?value:'#426b56';
}
function widgetGradient(palette){
 return 'linear-gradient(135deg,'+[palette.start,palette.center,palette.end].map(widgetColor).join(',')+')';
}
function widgetPreview(palette,style){
 let art='';
 try{art=native?.brewWidgetPreviewArt?.(palette.id,style)||''}catch(e){}
 const image=style!=='minimal'&&/^data:image\/png;base64,[a-zA-Z0-9+/=]+$/.test(art)
  ?'<img src="'+esc(art)+'" alt="">':'';
 return '<div class="widget-preview'+(style==='minimal'?' centered':'')+'" style="background:'+widgetGradient(palette)+';--widget-ink:'+widgetColor(palette.text)+';--widget-muted:'+widgetColor(palette.secondary)+';--widget-accent:'+widgetColor(palette.accent)+';border-color:'+widgetColor(palette.border)+'"><div class="widget-preview-info"><b>西湖龙井</b><strong>00:28</strong><small>预计 19:35 出汤</small></div>'+image+'</div>';
}
function widgetChoice(type,id,label,selected,swatch=''){
 return '<button type="button" class="widget-choice'+(selected?' selected':'')+'" data-action="widgetAppearanceChoose" data-arg="'+esc(type+'|'+id)+'" aria-pressed="'+String(selected)+'">'+swatch+'<span>'+esc(label)+'</span>'+(selected?'<span class="widget-choice-check" aria-hidden="true">✓</span>':'')+'</button>';
}
function widgetAppearanceOptions(catalog){
 const p=cleanWidgetPreferences(db.preferences);
 const effective=widgetEffectiveTheme(db.preferences,catalog);
 const palette=catalog.palettes.find(x=>x.id===effective)||catalog.palettes[0];
 if(!palette)return '';
 return widgetPreview(palette,p.widgetStyle)+
 '<p class="hint widget-preview-hint">样式预览 · 以桌面实际大小为准</p>'+
 '<h3>配色</h3><div class="widget-choice-grid">'+
 widgetChoice('theme','app','跟随软件',p.widgetTheme==='app')+
 widgetChoice('theme','system','跟随系统',p.widgetTheme==='system')+
 catalog.palettes.filter(x=>WIDGET_THEMES.includes(x.id)).map(x=>widgetChoice('theme',x.id,x.name,p.widgetTheme===x.id,
 '<span class="widget-swatch" style="background:'+widgetGradient(x)+'" aria-hidden="true"></span>')).join('')+
 '</div><h3>样式</h3><div class="widget-choice-grid">'+
 catalog.styles.filter(x=>WIDGET_STYLES.includes(x.id)).map(x=>widgetChoice('style',x.id,x.name,p.widgetStyle===x.id)).join('')+
 '</div><p class="hint">选择后自动更新已添加的冲泡小组件。较小尺寸优先保留计时信息。</p>';
}
function widgetAppearanceDialog(){
 const catalog=brewWidgetCatalog();
 if(!catalog){toast('当前客户端不支持小组件外观设置');return}
 openDialog('<h2>小组件外观</h2><div id="widgetAppearanceOptions">'+widgetAppearanceOptions(catalog)+'</div>'+btn('完成','close','','primary block'));
}
function widgetAppearanceChoose(value){
 const [kind,id]=String(value).split('|');
 const key=kind==='theme'&&WIDGET_THEMES.includes(id)?'widgetTheme':
  kind==='style'&&WIDGET_STYLES.includes(id)?'widgetStyle':'';
 if(!key||!$('widgetAppearanceOptions'))return;
 const previous=db.preferences[key];
 db.preferences[key]=id;
 if(!save()){db.preferences[key]=previous;return}
 if(!syncBrewWidget())toast('已保存选择，桌面刷新失败，请重新打开茶笺');
 const catalog=brewWidgetCatalog();
 if(catalog)$('widgetAppearanceOptions').innerHTML=widgetAppearanceOptions(catalog);
}
function widgetAppearanceSettings(){
 if(!native?.pinBrewWidget)return '';
 const canPin=!!native.canPinBrewWidget?.();
 return '<h3 style="margin-top:15px">桌面小组件</h3><p class="hint">在桌面查看冲泡计时，可自选配色和样式。</p><div class="row wrap">'+
 (native.brewWidgetCatalog?btn('小组件外观','widgetAppearance','','secondary'):'')+
 (canPin?btn('添加冲泡小组件','pinBrewWidget','','secondary'):'')+
 '</div>'+(!canPin?'<p class="hint">长按手机桌面，在小组件列表中选择「茶笺 · 冲泡计时」。</p>':'');
}
