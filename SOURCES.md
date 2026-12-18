# 初始茶叶资料参考

以下链接用于后续数据库审校，不表示已抓取或转载网站，也不表示每一个品种的冲泡参数均来自该网站。

- UK Tea & Infusions Association: https://tea.co.uk/make-a-perfect-brew/1000 — 通用英式杯泡温度建议。
- 日本农林水产省: https://www.maff.go.jp/e/policies/market/dento_syoku/menu/uzi_tea.html — 日本茶类别及工艺背景。
- 日本农林水产省: https://www.maff.go.jp/j/keikaku/syokubunka/culture/wagohan/articles/2303/spe15_01.html — 日本茶饮用方法、不同泡次的水温调整。
- 茶及飲料作物改良場: https://www.tbrs.gov.tw/ws.php?id=4831&print=Y — 水质水温影响茶汤成分的研究。
- 中国农业科学院茶叶研究所: https://tri.caas.cn/ — 后续专业资料核验入口。
- 中国茶叶流通协会: https://ctma.com.cn/ — 后续行业资料入口。
- 全国标准信息公共服务平台: https://std.samr.gov.cn/ — 后续适用标准检索入口。
- Android Developers: https://developer.android.com/develop/background-work/services/alarms — 原生精确闹钟及权限设计参考。

所有茶品描述为简短编辑整理，初始参数待逐条核验。正式数据库需记录每一条资料来源、审核时间、适用冲泡模式、证据质量和许可状态。

## v0.3.0 逐条背景资料索引

详见 data.js 的 TEA_REFERENCES（农业农村部蒙顶山茶、日本农林水产省日本茶类别和饮用方法、茶及饮料作物改良场特色茶及红乌龙、印度茶叶委员会产区）。仅支持所述背景范围，不表示对每条冲泡时间、投茶量或风味进行权威认证。未转载原图；其余条目待审校。

## 智能冲泡背景（v0.4.0）
- Liu et al., Food Chemistry (2018), DOI 10.1016/j.foodchem.2018.06.130，https://pubmed.ncbi.nlm.nih.gov/30100430/ — 温度、时间、茶水比及颗粒大小会影响绿茶浸出与感官表现。
- Global Japanese Tea Association, https://gjtea.org/japanese-tea-information/japanese-tea-brewing/ — 日式茶冲泡因素背景。
本应用的百分比调整和历史匹配阈值是编辑设定的可调规则，不是上述研究直接验证的参数。


## v0.6.1 茶文化、器物与百科
- 大都会艺术博物馆：陆羽与《茶经》 https://www.metmuseum.org/zh/toah/ht/06/eac.html ；宋代建盏 https://www.metmuseum.org/art/collection/search/48117 ；宜兴壶 https://www.metmuseum.org/art/collection/search/42323 ；日本黑乐茶碗 https://www.metmuseum.org/art/collection/search/62898 ；日本茶碗 https://www.metmuseum.org/art/collection/search/48115 ；伍斯特茶叶罐与茶壶 https://www.metmuseum.org/art/collection/search/198461 与 https://www.metmuseum.org/art/collection/search/198459 。
- 日本农林水产省：宇治茶及工艺史 https://www.maff.go.jp/e/policies/market/dento_syoku/menu/uzi_tea.html 。
- 联合国教科文组织：见 tea_culture.js 中传统制茶及相关社会习俗、Çay 非遗原始资料。
- 斯里兰卡茶叶局：https://srilankateaboard.lk/ceylon-tea/tea-growing-regions/ ，七个区域详情逐条列于 data.js。冲泡温度、时长仍是编辑估算。
- Natural Earth 公有领域陆地数据：https://www.naturalearthdata.com/downloads/110m-physical-vectors/110m-land/ ，来源文件 https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_110m_land.geojson ：坐标取一位小数，省略少量小型多边形，用作无行政边界的离线示意图。
- Met Open Access https://www.metmuseum.org/hubs/open-access 与 API https://metmuseum.github.io/ 。只有 API 确认 isPublicDomain 为 true 且图像下载成功的馆藏照片才打包，按 CC0 缩放转码。

## v0.7.0 茶品背景
- 印度茶叶局 [Sikkim](https://www.teaboard.gov.in/TEABOARDCSM/MjIwOQ%3D%3D)：锡金茶区。
- 土耳其文化与旅游部 [Rize Çayı](https://rize.ktb.gov.tr/TR-256613/rize-cayi.html)：里泽红茶及地理标志。
- 日本农林水产省 [佐贺产区茶业](https://www.maff.go.jp/j/seisan/tokusan/cha/attach/pdf/ocha-43.pdf#page=13)：嬉野茶。
- 日本九州农政局 [玉绿茶与釜伸び茶](https://www.maff.go.jp/kyusyu/syohianzen/attach/pdf/Heya250507-3.pdf#page=2)：工艺差别。
冲泡值是可调整的编辑起始值，未经逐批实测。
