'use strict';
const GALLERY_KINDS=['干茶','茶汤','叶底','包装','茶树','其他'];
const TEA_REGIONS=[
 ['zhejiang','浙江',30.27,120.15,['浙江'],'杭州附近代表点'],['jiangsu','江苏',31.30,120.62,['江苏'],'苏州代表点'],['anhui','安徽',29.72,118.34,['安徽'],'黄山代表点'],['fujian','福建',27.76,118.04,['福建'],'武夷山代表点'],['guangdong','广东',23.66,116.62,['广东'],'潮州代表点'],['jiangxi','江西',29.25,117.85,['江西'],'婺源代表点'],['hunan','湖南',28.38,111.21,['湖南'],'安化代表点'],['hubei','湖北',30.27,109.49,['湖北'],'恩施代表点'],['henan','河南',32.15,114.09,['河南'],'信阳代表点'],['sichuan','四川',29.98,103.01,['四川'],'雅安代表点'],['guizhou','贵州',26.26,107.52,['贵州'],'都匀代表点'],['yunnan','云南',22.79,100.97,['云南'],'普洱市代表点'],['guangxi','广西',23.48,111.28,['广西'],'梧州代表点'],['shandong','山东',35.42,119.53,['山东'],'日照代表点'],['shaanxi','陕西',33.07,107.02,['陕西'],'汉中代表点'],['taiwan','台湾',23.90,120.68,['台湾','臺灣'],'南投代表点'],['japan','日本',34.89,135.80,['日本'],'宇治代表点'],['assam','印度阿萨姆',26.58,94.64,['阿萨姆'],'阿萨姆代表点'],['darjeeling','印度大吉岭',27.04,88.26,['大吉岭'],'大吉岭代表点'],['nilgiri','印度尼尔吉里',11.41,76.70,['尼尔吉里'],'尼尔吉里代表点'],['india','印度其他茶区',30.0,77.0,['印度'],'示意代表点'],['srilanka','斯里兰卡',6.97,80.77,['锡兰','斯里兰卡'],'努沃勒埃利耶代表点'],['kenya','肯尼亚',-0.37,35.29,['肯尼亚'],'凯里乔代表点'],['southafrica','南非',-32.18,18.89,['南非'],'塞德堡附近代表点'],['thailand','泰国',19.9,99.65,['泰国'],'清莱附近代表点'],['southamerica','南美',-27.36,-55.90,['南美'],'波萨达斯附近代表点']
];
const CULTIVAR_REF='https://www.tbrs.gov.tw/ws.php?id=4727', JAPAN_REF='https://www.maff.go.jp/j/seisan/tokusan/cha/mainichi.html';
const CULTIVARS=[
 ['jinxuan','金萱 · 台茶12号','Jhinshuan / TTES No.12','1981年命名，适制乌龙茶与包种茶。','https://www.tbrs.gov.tw/ws.php?id=4684',[],['金萱','台茶12号','臺茶12號','Jhinshuan','Jinxuan']],
 ['cuiyu','翠玉 · 台茶13号','Cuiyu / TTES No.13','1981年命名，适制乌龙茶与包种茶。',CULTIVAR_REF,[],['翠玉','台茶13号','臺茶13號','Cuiyu']],
 ['ruby','红玉 · 台茶18号','Ruby / TTES No.18','茶改场育成的红茶用茶树品种。',CULTIVAR_REF,[],['红玉','紅玉','台茶18号','臺茶18號','Ruby']],
 ['sijichun','四季春','Sijichun','台湾栽种的主要茶树品种之一。','https://www.tbrs.gov.tw/theme_list.php?theme=question&type=4',[],['四季春','Sijichun']],
 ['qingxin','青心乌龙','Qingxin Oolong','台湾主要栽培品种之一，不等同于所有乌龙茶。',CULTIVAR_REF,[],['青心乌龙','青心烏龍','Qingxin Oolong']],
 ['yabukita','薮北','Yabukita / やぶきた','日本农林水产省列出的单一品种茶之一。',JAPAN_REF,[],['薮北','やぶきた','Yabukita']],
 ['saemidori','冴绿','Saemidori / さえみどり','薮北与朝露杂交育成的早生煎茶品种。','https://www.hinshu2.maff.go.jp/vips/cmm/apCMM112.aspx?LANGUAGE=Japanese&TOUROKU_NO=2881',[],['冴绿','さえみどり','Saemidori']],
 ['okumidori','奥绿','Okumidori / おくみどり','日本单一品种茶资料。',JAPAN_REF,[],['奥绿','おくみどり','Okumidori']],
 ['tsuyuhikari','露光','Tsuyuhikari / つゆひかり','日本单一品种茶资料。',JAPAN_REF,[],['露光','つゆひかり','Tsuyuhikari']],
 ['okuyutaka','奥丰','Okuyutaka / おくゆたか','日本单一品种茶资料。',JAPAN_REF,[],['奥丰','おくゆたか','Okuyutaka']],
 ['kanayamidori','金谷绿','Kanayamidori / かなやみどり','日本单一品种茶资料。',JAPAN_REF,[],['金谷绿','かなやみどり','Kanayamidori']],
 ['benifuuki','红富贵','Benifuuki / べにふうき','日本农林水产省列示的单一品种茶之一；品种不等同于加工类别。',JAPAN_REF,[],['红富贵','べにふうき','Benifuuki']]
];
const ATLAS_PACKS=[
 {id:'jp-cultivar',name:'日本单一品种茶 · 入门包',source:JAPAN_REF,desc:'7种品种对应的绿茶产品模板，具体制法、风味及产地请按实物核实。',ids:['yabukita','saemidori','okumidori','tsuyuhikari','okuyutaka','kanayamidori','benifuuki']},
 {id:'tw-cultivar',name:'台湾茶树品种 · 入门包',source:CULTIVAR_REF,desc:'金萱、翠玉、青心乌龙、四季春与红玉的茶品模板，原有同名茶品会去重。',ids:['jinxuan','cuiyu','qingxin','sijichun','ruby']}
];
let atlasGroup='',atlasRegion='',atlasCultivar='',galleryPending=null;
function atlasLink(url){networkOpen(url)}
function atlasCultivars(t){return CULTIVARS.filter(c=>c[6].some(v=>[t.cultivar,t.name,t.english].some(s=>String(s||'').toLowerCase().includes(v.toLowerCase()))))}
function regionMatches(t,r){if(r[0]==='india')return String(t.region||'').includes('印度')&&!['阿萨姆','大吉岭','尼尔吉里'].some(x=>String(t.name+' '+t.region).includes(x));return r[4].some(s=>String(t.region+' '+t.name).includes(s))}
function regionTeas(r){return visibleTeas().filter(t=>regionMatches(t,r))}
function atlasFilter(t){
 const g=wikiData().groups||[],group=g.find(x=>x.id===atlasGroup),r=TEA_REGIONS.find(x=>x[0]===atlasRegion);
 return (!group||group.ids.includes(t.id))&&(!r||regionMatches(t,r))&&(!atlasCultivar||atlasCultivars(t).some(c=>c[0]===atlasCultivar))
}
function atlasResetFilters(){atlasGroup='';atlasRegion='';atlasCultivar=''}
function atlasBrowse(kind,id){atlasResetFilters();if(kind==='region')atlasRegion=id;if(kind==='cultivar')atlasCultivar=id;if(kind==='group')atlasGroup=id;category='全部';wikiType='全部';wikiScope='all';query='';onlyFav=false;wikiPhotosOnly=false;wikiTag='';wikiLimit=24;closeDialog();go('wiki')}
function atlasFilterLabel(){const g=(wikiData().groups||[]).find(x=>x.id===atlasGroup),r=TEA_REGIONS.find(x=>x[0]===atlasRegion),c=CULTIVARS.find(x=>x[0]===atlasCultivar);return g?.name||r?.[1]||c?.[1]||''}
function atlasToolbar(){let label=atlasFilterLabel();return '<div class="grid atlas-shortcuts">'+btn('茶区地图','atlasMap','','secondary block')+btn('茶树品种','atlasCultivars','','secondary block')+btn('我的分类','atlasGroups','','secondary block')+btn('百科总览','atlasOverview','','secondary block')+'</div>'+(label?'<div class="row between note"><span>当前筛选：'+esc(label)+'</span>'+btn('清除','atlasClear','','ghost small')+'</div>':'')}
function atlasMap(world=false){
 let rows=TEA_REGIONS.filter(r=>world||r[2]>=18&&r[2]<=40&&r[3]>=97&&r[3]<=146),bounds=world?[-180,180,-60,80]:[96,147,18,40];
 let [w,e,s,n]=bounds,X=lon=>25+(lon-w)/(e-w)*270,Y=lat=>18+(n-lat)/(n-s)*158;
 let svg='<svg class="atlas-map" viewBox="0 0 320 198" role="img" aria-label="茶区经纬度分布示意图">';
 for(let i=0;i<=4;i++){let x=25+i*67.5,lon=w+i*(e-w)/4;svg+='<line x1="'+x+'" x2="'+x+'" y1="18" y2="176" stroke="var(--line)"/><text x="'+x+'" y="190" text-anchor="middle" fill="var(--muted)" font-size="9">'+Math.round(lon)+'°</text>'}
 for(let i=0;i<=4;i++){let y=18+i*39.5,lat=n-i*(n-s)/4;svg+='<line x1="25" x2="295" y1="'+y+'" y2="'+y+'" stroke="var(--line)"/><text x="1" y="'+(y+3)+'" fill="var(--muted)" font-size="9">'+Math.round(lat)+'°</text>'}
 rows.forEach((r,i)=>{let count=regionTeas(r).length,x=X(r[3]),y=Y(r[2]);svg+='<circle cx="'+x+'" cy="'+y+'" r="'+(count?4.6:2.5)+'" fill="'+(count?'var(--accent)':'var(--muted)')+'" stroke="var(--card)" stroke-width="1"><title>'+esc(r[1])+' · '+count+' 条</title></circle>';});
 svg+='</svg>';
 openDialog('<h2>茶区地图</h2><div class="chips">'+btn('东亚茶区','atlasMap','','chip '+(!world?'active':''))+btn('全球茶区','atlasMap','world','chip '+(world?'active':''))+'</div>'+svg+'<p class="hint">离线经纬度点位图，无行政边界；代表城市不是茶园实际地址。点位下方可打开在线地图。</p>'+rows.map(r=>'<div class="listitem row between"><div class="grow"><b>'+esc(r[1])+'</b><p class="hint">'+esc(r[5])+' · '+regionTeas(r).length+' 条档案</p></div>'+btn('茶品','atlasRegion',r[0],'secondary small')+btn('地图','atlasExternalMap',r[0],'ghost small')+'</div>').join('')+btn('关闭','close','','primary block'))
}
function atlasCultivarPage(){openDialog('<h2>茶树品种库</h2><p class="hint">品种与成品茶不是同一个概念。只根据明确的品种名或茶品名称关联，不推定整个产区使用同一品种。</p>'+CULTIVARS.map(c=>'<div class="card"><h3>'+esc(c[1])+'</h3><p class="muted">'+esc(c[2])+'</p><p>'+esc(c[3])+'</p><div class="row wrap">'+btn('关联茶品 '+visibleTeas().filter(t=>atlasCultivars(t).some(v=>v[0]===c[0])).length,'atlasCultivar',c[0],'secondary small')+btn('官方资料','atlasCultivarSource',c[0],'ghost small')+'</div></div>').join('')+btn('关闭','close','','primary block'))}
function atlasPacks(){return '<h3>可导入的精选资料包</h3>'+ATLAS_PACKS.map(p=>'<div class="card"><h3>'+esc(p.name)+'</h3><p>'+esc(p.desc)+'</p><p class="hint">'+p.ids.length+' 个编辑模板 · 官方品种背景，不是实测冲泡参数</p><div class="row wrap">'+btn('预览并导入','atlasPack',p.id,'primary small')+btn('资料来源','atlasPackSource',p.id,'ghost small')+'</div></div>').join('')}
function atlasPack(id){let p=ATLAS_PACKS.find(x=>x.id===id);if(!p)return;let rows=p.ids.map(id=>{let cv=CULTIVARS.find(c=>c[0]===id),jp=p.id==='jp-cultivar',ruby=id==='ruby',name=cv[1].split(' · ')[0]+(jp?'单一品种绿茶':ruby?'红茶':'乌龙'),category=jp?'日本茶':ruby?'红茶':'乌龙茶';return {name,category,teaType:jp?'绿茶':category,region:jp?'日本':'台湾',cultivar:cv[1],overview:'编辑茶品模板；'+cv[3],sourceUrl:cv[4]}});
 wikiReadPack(JSON.stringify({teas:rows}));if(importPreview)for(const row of importPreview.rows){row.origin=p.name;row.parameterStatus='茶类起始估算；品种资料非冲泡标准'}
}
function atlasGroups(){let gs=wikiData().groups||[];openDialog('<h2>自定义分类</h2><p class="hint">建立自己的分类或专题；同一茶品可加入多个分类，不改变原有茶类。</p>'+btn('新建分类','atlasGroupNew','','primary block')+(gs.length?gs.map(g=>'<div class="listitem"><div class="row between"><b>'+esc(g.name)+'</b><span class="pill">'+g.ids.length+' 条</span></div><div class="row wrap">'+btn('查看','atlasGroupView',g.id,'secondary small')+btn('重命名','atlasGroupEdit',g.id,'ghost small')+btn('删除','atlasGroupDelete',g.id,'danger small')+'</div></div>').join(''):empty('还没有自定义分类'))+btn('关闭','close','','ghost block'))}
function atlasChange(mut){let prev=db.wiki,w=JSON.parse(JSON.stringify(wikiData()));mut(w);if(!validateWiki(w)||JSON.stringify(w).length>6000000){toast('个人百科超出容量或数据无效');return false}db.wiki=w;if(!save()){db.wiki=prev;return false}return true}
function atlasGroupForm(id=''){let g=(wikiData().groups||[]).find(x=>x.id===id);openForm(g?'重命名分类':'新建分类',input('分类名称','name',g?.name||'','text','required maxlength="40"'),d=>{let name=d.name.trim();if(!name||(wikiData().groups||[]).some(x=>x.id!==id&&x.name===name)){toast('分类名称为空或已存在');return false}if(!atlasChange(w=>{w.groups=w.groups||[];if(g)w.groups.find(x=>x.id===id).name=name;else w.groups.push({id:'group-'+uid(),name,ids:[]})}))return false;render();toast('分类已保存');return true})}
function atlasGroupAssign(t){let gs=wikiData().groups||[];if(!gs.length){toast('先创建一个自定义分类');atlasGroups();return}openForm('加入自定义分类',gs.map((g,i)=>'<label class="row atlas-check"><input type="checkbox" name="g'+i+'" '+(g.ids.includes(t.id)?'checked':'')+'>'+esc(g.name)+'</label>').join(''),d=>{if(!atlasChange(w=>w.groups.forEach((g,i)=>{g.ids=g.ids.filter(x=>x!==t.id);if(d['g'+i])g.ids.push(t.id)})))return false;render();toast('分类已更新');return true})}
function atlasGroupDelete(id){confirmAction('删除自定义分类','仅移除分类，不删除茶叶档案。',()=>{if(atlasChange(w=>w.groups=(w.groups||[]).filter(g=>g.id!==id))){if(atlasGroup===id)atlasGroup='';render();toast('分类已删除')}})}
function galleryRows(id){return wikiData().gallery?.[id]||[]}
function galleryHtml(t){let pics=galleryRows(t.id);return '<h3>多图图鉴</h3><p class="hint">个人图片按干茶、茶汤、叶底、包装等分类；当前 '+pics.length+'/6 张附图。</p>'+(pics.length?'<div class="atlas-gallery">'+pics.map((p,i)=>'<div><button class="atlas-image-button" data-action="galleryView" data-arg="'+esc(t.id+'|'+i)+'"><img src="'+esc(p.photo)+'" alt="'+esc(p.kind)+'" loading="lazy"></button><span class="pill">'+esc(p.kind)+'</span>'+btn('移除','galleryDelete',t.id+'|'+i,'ghost small')+'</div>').join('')+'</div>':'')+btn('添加图鉴照片','galleryAdd',t.id,'secondary block')}
function galleryAdd(t){if(galleryRows(t.id).length>=6){toast('每个茶品最多6张附图');return}if(!native?.pickWikiPhoto){toast('请在 Android 中选择图片');return}if(galleryPending||photoBusy){toast('已有照片处理任务');return}openDialog('<h2>添加 '+esc(t.name)+' 照片</h2><label>图片类型<select id="galleryKind">'+GALLERY_KINDS.map(k=>'<option>'+k+'</option>').join('')+'</select></label><label class="row atlas-check"><input type="checkbox" id="galleryHD">高清模式（最多1440像素）</label>'+btn('从系统相册选择','galleryPick',t.id,'primary block')+btn('取消','close','','ghost block'))}
function galleryPick(t){if(galleryPending||!native?.pickWikiPhoto)return;let kind=$('galleryKind')?.value;if(!GALLERY_KINDS.includes(kind))return;let token='gallery-'+uid();galleryPending={token,id:t.id,kind,owner:db};try{if($('galleryHD')?.checked&&native.pickWikiPhotoHD)native.pickWikiPhotoHD(token);else native.pickWikiPhoto(token)}catch(e){galleryPending=null;toast('无法打开相册')}}
const oldPhotoCallback=window.leaforaWikiPhoto;
window.leaforaWikiPhoto=(token,value,error)=>{if(!String(token).startsWith('gallery-')){oldPhotoCallback(token,value,error);return}let task=galleryPending;if(!task||task.token!==token)return;galleryPending=null;if(error){toast(error);return}if(!value||task.owner!==db||!teaBy(task.id))return;if(!validWikiPhoto(value)||!value){toast('照片格式不支持');return}if(atlasChange(w=>{w.gallery=w.gallery||{};w.gallery[task.id]=w.gallery[task.id]||[];w.gallery[task.id].push({kind:task.kind,photo:value})})){teaDetail(teaBy(task.id));toast('图鉴照片已添加')}};
function galleryAction(arg,remove){let [id,n]=arg.split('|'),i=Number(n),p=galleryRows(id)[i],t=teaBy(id);if(!p||!t||!Number.isInteger(i))return;if(remove){confirmAction('移除图鉴照片','只删除这张个人附图。',()=>{if(atlasChange(w=>{w.gallery[id].splice(i,1);if(!w.gallery[id].length)delete w.gallery[id]}))render()});return}openDialog('<h2>'+esc(t.name)+' · '+esc(p.kind)+'</h2><img class="atlas-full-photo" src="'+esc(p.photo)+'" alt="'+esc(p.kind)+'">'+btn('返回详情','tea',id,'primary block'))}
function atlasOverview(){let teas=visibleTeas(),counts={};for(const t of teas)counts[t.teaType]=(counts[t.teaType]||0)+1;let rows=Object.entries(counts).sort((a,b)=>b[1]-a[1]).map(([label,value])=>({label,value})),exact=teas.filter(t=>t.photo||hasPackPhoto(t.id)||galleryRows(t.id).length).length;openDialog('<h2>百科总览</h2><div class="grid">'+metric(teas.length,'可见茶品')+metric(exact,'有专属或个人照片')+metric(teas.filter(t=>t.origin).length,'数据库导入')+metric((wikiData().groups||[]).length,'个人分类')+'</div><h3>茶类构成</h3>'+chartBars(rows,'条')+'<h3>茶区档案分布</h3>'+chartBars(TEA_REGIONS.map(r=>({label:r[1],value:regionTeas(r).length})).filter(r=>r.value).sort((a,b)=>b.value-a.value).slice(0,12),'条')+'<p class="hint">统计为当前百科档案，不是茶叶产量、市场份额或真实种植面积；多产区条目可能重复计数。</p>'+btn('关闭','close','','primary block'))}
const RADAR_AXES=['香气','甜度','鲜爽','醇厚','回甘','苦度','涩度'];
function measuredRadar(list){
 let records=list.map(t=>{let ls=db.logs.filter(l=>l.teaId===t.id&&RADAR_AXES.every(k=>Number.isFinite(l.dimensions?.[k])&&l.dimensions[k]>=0&&l.dimensions[k]<=10));return {name:t.name,n:ls.length,values:ls.length?RADAR_AXES.map(k=>ls.reduce((a,l)=>a+l.dimensions[k],0)/ls.length):[]}}).filter(x=>x.n);
 if(!records.length)return '<h3>个人感官雷达</h3><p class="hint">需要在品鉴记录中填写香气、甜度、鲜爽、醇厚、回甘、苦度和涩度；缺失不以零补齐。</p>';
 let cx=160,cy=126,r=78,pt=(i,v)=>{let angle=i*2*Math.PI/RADAR_AXES.length-Math.PI/2;return [cx+Math.cos(angle)*r*v,cy+Math.sin(angle)*r*v]},poly=v=>RADAR_AXES.map((_,i)=>pt(i,v).join(',')).join(' ');
 let svg='<svg viewBox="0 0 320 250" class="tea-curve radar-chart" role="img" aria-label="个人实测感官雷达图">';
 for(let j=1;j<=5;j++)svg+='<polygon points="'+poly(j/5)+'" fill="none" stroke="var(--line)"/>';
 RADAR_AXES.forEach((k,i)=>{let [x,y]=pt(i,1),[tx,ty]=pt(i,1.28);svg+='<line x1="'+cx+'" y1="'+cy+'" x2="'+x+'" y2="'+y+'" stroke="var(--line)"/><text x="'+tx+'" y="'+(ty+3)+'" text-anchor="middle" fill="var(--ink)" font-size="10">'+k+'</text>'});
 records.forEach((p,i)=>{svg+='<polygon points="'+p.values.map((v,k)=>pt(k,v/10).join(',')).join(' ')+'" fill="var(--chart-'+i+')" fill-opacity=".12" stroke="var(--chart-'+i+')" stroke-width="2"/>'});svg+='</svg>';
 return '<h3>个人感官雷达 · 0–10</h3>'+svg+'<div class="tea-legend">'+records.map((p,i)=>'<span><i style="background:var(--chart-'+i+')"></i>'+esc(p.name)+' ('+p.n+' 次)</span>').join('')+'</div><p class="hint">来自你自己的完整感官评分均值。苦、涩表示强度，并非越高越好；不是品种标准值。</p>'
}
function atlasDetail(t){let rs=TEA_REGIONS.filter(r=>regionMatches(t,r)),cs=atlasCultivars(t),groups=(wikiData().groups||[]).filter(g=>g.ids.includes(t.id));let related=visibleTeas().filter(x=>x.id!==t.id&&(x.teaType===t.teaType||rs.some(r=>regionMatches(x,r)))).sort((x,y)=>Number(y.teaType===t.teaType)-Number(x.teaType===t.teaType)).slice(0,5);
 return galleryHtml(t)+'<h3>知识关联</h3><div class="row wrap">'+rs.map(r=>btn(esc(r[1]),'atlasRegion',r[0],'chip')).join('')+cs.map(c=>btn(esc(c[1]),'atlasCultivar',c[0],'chip')).join('')+groups.map(g=>btn(esc(g.name),'atlasGroupView',g.id,'chip')).join('')+'</div>'+btn('管理我的分类','atlasGroupAssign',t.id,'secondary block')+(related.length?'<h3>相关茶品</h3><div class="chips">'+related.map(x=>btn(esc(x.name),'tea',x.id,'chip')).join('')+'</div>':'')+measuredRadar([t])
}

