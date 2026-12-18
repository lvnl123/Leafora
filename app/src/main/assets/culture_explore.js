'use strict';
const CULTURE_EXTRA_SOURCES={
 tang:['大都会艺术博物馆 · 中国500—1000年历史年表','https://www.metmuseum.org/zh/toah/ht/06/eac.html'],
 jian:['大都会艺术博物馆 · 宋代建窑茶盏','https://www.metmuseum.org/art/collection/search/48117'],
 yixing:['大都会艺术博物馆 · 宜兴梅花式茶壶','https://www.metmuseum.org/art/collection/search/42323'],
 raku:['大都会艺术博物馆 · 黑乐茶碗','https://www.metmuseum.org/art/collection/search/62898'],
 seto:['大都会艺术博物馆 · 日本茶碗','https://www.metmuseum.org/art/collection/search/48115'],
 ceylon:['斯里兰卡茶叶局 · 茶叶产区','https://srilankateaboard.lk/ceylon-tea/tea-growing-regions/'],
 natural:['Natural Earth · 1:110m 陆地（公有领域）','https://www.naturalearthdata.com/downloads/110m-physical-vectors/110m-land/']
};
const TEA_TIMELINE=[
 {year:733,era:'8世纪 · 唐代',where:'中国',title:'陆羽与《茶经》',body:'陆羽的《茶经》讨论栽培、加工和饮茶方法，是了解唐代茶文化的重要文献。',refs:['tang'],article:'cn-heritage'},
 {year:960,era:'960—1279 · 宋代',where:'中国',title:'福建建窑茶盏',body:'宋代建窑以深色釉面茶盏见长。馆藏兔毫釉器物是茶文化与陶瓷技术相结合的实物。',refs:['jian'],object:'jian'},
 {year:1500,era:'16世纪',where:'日本',title:'日本茶道逐渐定型',body:'以抹茶、茶室、礼仪与器物欣赏为核心的茶会文化在这一时期逐渐形成。',refs:['japan'],article:'jp-ceremony'},
 {year:1550,era:'16世纪 · 传统说法',where:'中国',title:'宜兴壶与散茶浸泡',body:'博物馆研究指出，宜兴制壶者常被认为在这一时期发展适于散叶浸泡的茶壶形态；起源说法不等同确定的发明日期。',refs:['yixing'],object:'yixing'},
 {year:1573,era:'1573—1615 · 桃山时代',where:'日本',title:'乐烧茶碗',body:'馆藏黑乐茶碗的年代属于桃山时期，代表日本茶会对朴素器形与手工质感的重视。',refs:['raku'],object:'raku'},
 {year:1738,era:'1738年',where:'日本',title:'宇治手揉蒸青法',body:'日本农林水产省资料记载永谷宗圆发展以蒸制、手揉和干燥为特点的制茶方法。',refs:['uji'],article:'jp-sencha'},
 {year:1765,era:'约1765—1775年',where:'英国',title:'伍斯特瓷质茶具',body:'馆藏茶壶与茶叶罐为观察18世纪英国饮茶器具及桌面服务方式提供实物依据。',refs:['ceramic','pot'],article:'british-porcelain'},
 {year:2022,era:'2022年',where:'中国',title:'中国传统制茶技艺及相关习俗入选非遗',body:'联合国教科文组织将制茶实践与相关社会习俗一并纳入代表作名录。',refs:['unesco'],article:'cn-heritage'},
 {year:2022,era:'2022年',where:'西亚',title:'Çay 茶文化入选非遗',body:'土耳其与阿塞拜疆共同申报的饮茶文化入选，体现茶在待客和社会交往中的角色。',refs:['cay'],article:'cay'}
];
const TEA_OBJECTS=[
 {id:'jian',title:'建盏',region:'中国 · 福建',era:'宋代',material:'兔毫釉炻器（馆藏实例）',use:'盛放茶汤、观察釉面与茶汤的视觉关系。',craft:'窑烧与釉面形成的条纹是此馆藏器物的特征。',refs:['jian'],tea:'',article:'cn-heritage'},
 {id:'yixing',title:'宜兴紫砂壶',region:'中国 · 江苏',era:'清代馆藏；工艺传统更早',material:'宜兴炻器',use:'用散茶浸泡后出汤；容量、流速以实际茶器测量为准。',craft:'可见模塑、雕饰及不同器形；馆藏梅花形器物展示造型设计。',refs:['yixing'],tea:'乌龙茶',article:'cn-heritage'},
 {id:'raku',title:'黑乐茶碗',region:'日本',era:'桃山时代',material:'乐烧陶器',use:'以碗为中心呈奉和饮用抹茶。',craft:'馆藏黑乐器物体现茶会审美；具体工艺及作者归属参见馆方说明。',refs:['raku'],tea:'抹茶',article:'jp-ceremony'},
 {id:'seto',title:'日本天目式茶碗',region:'日本 · 濑户等',era:'江户时代馆藏',material:'陶瓷',use:'作为茶碗使用，也用于器物鉴赏。',craft:'馆方将此类器型的谱系联系到中国宋代器物与日本本地制作传统。',refs:['seto'],tea:'抹茶',article:'jp-ceremony'},
 {id:'worcester-pot',title:'伍斯特瓷茶壶',region:'英国',era:'约1765—1775年',material:'软质瓷',use:'浸泡散茶及向杯中分茶。',craft:'历史茶具套装中的功能器件，可与糖罐、奶壶和杯碟搭配。',refs:['pot'],tea:'红茶',article:'british-porcelain'},
 {id:'worcester-caddy',title:'伍斯特茶叶罐',region:'英国',era:'约1765—1775年',material:'软质瓷',use:'储放干茶。现代储存应按实际容器密封性和茶叶包装要求。',craft:'瓷质茶罐是该时期饮茶服务组合的一部分。',refs:['ceramic'],tea:'红茶',article:'british-porcelain'},
 {id:'cay-glass',title:'梨形茶杯',region:'土耳其 / 阿塞拜疆',era:'现代非遗实践',material:'玻璃等',use:'呈奉 Çay，常用于日常交流与待客。',craft:'杯形、茶具、糕点及茶饮共享构成当地茶文化的相关实践。',refs:['cay'],tea:'红茶',article:'cay'}
];
const CULTURE_PLACES=[
 {id:'hangzhou',name:'中国茶区 · 浙江',lat:30.27,lon:120.15,type:'产区',region:'zhejiang',articles:['cn-heritage'],objects:[],description:'杭州附近代表点；绿茶与中国传统制茶实践。'},
 {id:'fujian',name:'福建茶区',lat:27.76,lon:118.04,type:'产区',region:'fujian',articles:['cn-heritage'],objects:['jian'],description:'武夷山附近代表点；闽茶产地与福建建盏专题相关。'},
 {id:'yunnan',name:'云南茶区',lat:22.79,lon:100.97,type:'产区',region:'yunnan',articles:['cn-road'],objects:[],description:'普洱市附近代表点；茶马古道与区域茶叶贸易。'},
 {id:'uji',name:'日本宇治',lat:34.89,lon:135.8,type:'产区',region:'japan',articles:['jp-uji','jp-sencha','jp-ceremony'],objects:['raku','seto'],description:'宇治代表点；日本茶的加工与茶道。'},
 {id:'srilanka',name:'斯里兰卡茶区',lat:6.97,lon:80.77,type:'产区',region:'srilanka',articles:[],objects:[],refs:['ceylon'],description:'努沃勒埃利耶附近代表点；七大产区专题可在百科中检索。'},
 {id:'assam',name:'印度阿萨姆',lat:26.58,lon:94.64,type:'产区',region:'assam',articles:[],objects:[],description:'阿萨姆代表点；关联红茶档案。'},
 {id:'yixing',name:'宜兴',lat:31.36,lon:119.82,type:'器物',articles:['cn-heritage'],objects:['yixing'],description:'宜兴制壶文化代表点。'},
 {id:'worcester',name:'英国伍斯特',lat:52.19,lon:-2.22,type:'器物',articles:['british-porcelain'],objects:['worcester-pot','worcester-caddy'],description:'英国伍斯特瓷器工厂所在地代表点。'},
 {id:'turkiye',name:'土耳其茶俗',lat:39.93,lon:32.86,type:'茶俗',articles:['cay'],objects:['cay-glass'],description:'安卡拉仅作国家茶俗索引代表点，不表示茶叶产区。'},
 {id:'azerbaijan',name:'阿塞拜疆茶俗',lat:40.41,lon:49.87,type:'茶俗',articles:['cay'],objects:['cay-glass'],description:'巴库仅作国家茶俗索引代表点，不表示茶叶产区。'}
];
let timelineArea='全部',museumSearch='',cultureMapView='asia',cultureMapSelection='uji';
function exploreSource(k){return CULTURE_EXTRA_SOURCES[k]||CULTURE_SOURCES[k]}
function exploreSources(keys){return keys.map(k=>{let s=exploreSource(k);return s?btn(s[0],'exploreSource',k,'secondary block'):''}).join('')}
function cultureExploreNav(){return '<div class="grid section">'+tile('茶文化年表','按时代回顾','note','me:timeline')+tile('茶器博物馆','器物、材质与实物来源','cup','me:museum')+tile('茶文化地图','文化与茶区联动','globe','me:cultureMap')+'</div>'}
function timelinePage(){let rows=TEA_TIMELINE.filter(e=>timelineArea==='全部'||e.where===timelineArea);return head('TEA HISTORY','茶文化年表','代表性资料节点 · 非完整通史')+card('<div class="row wrap">'+['全部','中国','日本','英国','西亚'].map(a=>btn(a,'timelineArea',a,'chip '+(a===timelineArea?'active':''))).join('')+'</div>')+'<div class="culture-timeline">'+rows.map(e=>'<section class="timeline-entry"><span class="hint">'+esc(e.era)+' · '+esc(e.where)+'</span>'+card('<h3>'+esc(e.title)+'</h3><p>'+esc(e.body)+'</p>'+exploreSources(e.refs)+(e.article?btn('相关专题','cultureArticle',e.article,'ghost small'):'')+(e.object?btn('查看器物','museumObject',e.object,'ghost small'):''))+'</section>').join('')+'</div>'}
function museumPhoto(o,detail=false){let p=MUSEUM_PHOTOS[o.id];if(!p)return '';return '<figure class="museum-photo"><img loading="lazy" src="museum_photos/'+esc(o.id)+'.jpg" alt="'+esc(o.title)+' · 馆藏实物"><figcaption class="hint">The Met · CC0'+(detail?' · '+esc(p.credit):'')+'</figcaption></figure>'}
function museumList(){let q=museumSearch.trim().toLowerCase(),rows=TEA_OBJECTS.filter(o=>[o.title,o.region,o.material,o.era,o.use,o.craft].join(' ').toLowerCase().includes(q));return rows.length?rows.map(o=>card(museumPhoto(o)+'<span class="hint">'+esc(o.region)+' · '+esc(o.era)+'</span><h3>'+esc(o.title)+'</h3><p>'+esc(o.material)+'</p><div class="row wrap">'+btn('查看器物档案','museumObject',o.id,'primary small')+btn('查看原始馆藏 / 资料','exploreSource',o.refs[0],'secondary small')+'</div>')).join(''):empty('没有匹配的器物')}
function museumPage(){return head('TEA OBJECTS','茶器博物馆','馆藏索引与器物知识')+card('<label for="museumSearch">搜索器物</label><input id="museumSearch" type="search" value="'+esc(museumSearch)+'" placeholder="紫砂、建盏、乐烧…">')+'<div id="museumList">'+museumList()+'</div>'}
function museumObject(id){let o=TEA_OBJECTS.find(x=>x.id===id);if(!o)return;openDialog('<h2>'+esc(o.title)+'</h2><p class="hint">'+esc(o.region)+' · '+esc(o.era)+'</p>'+museumPhoto(o,true)+'<h3>材质</h3><p>'+esc(o.material)+'</p><h3>工艺与历史</h3><p>'+esc(o.craft)+'</p><h3>使用方式</h3><p>'+esc(o.use)+'</p><h3>馆藏与参考</h3>'+exploreSources(o.refs)+btn('阅读相关文化专题','cultureArticle',o.article,'secondary block')+(o.tea?btn('相关茶叶百科','cultureTea',o.tea,'secondary block'):'')+btn('管理我的茶器','go','me:gear','primary block'))}
function cultureMapBounds(view){return view==='asia'?[60,150,0,56]:[-180,180,-60,85]}
function cultureMapRows(view){let [w,e,s,n]=cultureMapBounds(view);return CULTURE_PLACES.filter(p=>p.lon>=w&&p.lon<=e&&p.lat>=s&&p.lat<=n)}
function cultureMapSvg(view,id){let [w,e,s,n]=cultureMapBounds(view),X=x=>12+(x-w)/(e-w)*336,Y=y=>12+(n-y)/(n-s)*196,rows=cultureMapRows(view);
 let projection=CULTURE_LAND.map(poly=>'M'+poly.map(([x,y])=>X(x).toFixed(1)+','+Y(y).toFixed(1)).join('L')+'Z').join(' ');
 return '<svg class="culture-map" viewBox="0 0 360 220" role="img" aria-label="茶文化代表点分布图"><defs><clipPath id="cultureMapClip"><rect x="12" y="12" width="336" height="196" rx="8"/></clipPath></defs><rect x="12" y="12" width="336" height="196" rx="8" fill="var(--soft)"/><g clip-path="url(#cultureMapClip)"><path d="'+projection+'" fill="var(--card)" stroke="var(--line)" stroke-width=".8"/>'+rows.map((p,i)=>'<g data-action="cultureMapSelect" data-arg="'+p.id+'" style="cursor:pointer"><circle cx="'+X(p.lon)+'" cy="'+Y(p.lat)+'" r="12" fill="transparent"/><circle cx="'+X(p.lon)+'" cy="'+Y(p.lat)+'" r="'+(id===p.id?6:3.5)+'" fill="var(--accent)" stroke="var(--card)" stroke-width="1.5"/><title>'+esc(p.name)+'</title></g>').join('')+'</g></svg>';
}
function cultureMapPage(){let rows=cultureMapRows(cultureMapView),p=rows.find(x=>x.id===cultureMapSelection)||rows[0];return head('CULTURAL ATLAS','茶文化地图','点选地区，探索茶叶、茶具与地方文化')+card('<div class="row wrap">'+btn('亚洲','cultureMapView','asia','chip '+(cultureMapView==='asia'?'active':''))+btn('世界','cultureMapView','world','chip '+(cultureMapView==='world'?'active':''))+'</div>'+cultureMapSvg(cultureMapView,p?.id)+'<div class="row wrap">'+rows.map(x=>btn(x.name,'cultureMapSelect',x.id,'chip '+(x.id===p?.id?'active':''))).join('')+'</div><p class="hint">Natural Earth 简化陆地轮廓；无行政边界。点位为文化或产区代表，并非精确范围。</p>'+exploreSources(['natural']))+(p?card('<h3>'+esc(p.name)+'</h3><p>'+esc(p.description)+'</p>'+ (p.region?btn('查看相关产区茶品','atlasRegion',p.region,'primary block'):'')+p.articles.map(id=>btn(CULTURE_ARTICLES.find(x=>x.id===id).title,'cultureArticle',id,'secondary block')).join('')+p.objects.map(id=>btn(TEA_OBJECTS.find(x=>x.id===id).title,'museumObject',id,'secondary block')).join('')+exploreSources(p.refs||[]) +btn('在线地图','cultureMapOpen',p.id,'ghost small')):'')}
