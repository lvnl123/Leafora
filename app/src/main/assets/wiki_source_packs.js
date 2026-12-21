'use strict';

// Each row labels the specific source the user can open from the imported item.
const WIKI_SOURCE_PACKS = [
  {
    id:'regional-china', name:'国内地方茶补充', description:'补充地方绿茶、黄茶与工夫红茶',
    entries:[
      ['鹿苑毛尖','Luyuan Maojian','黄茶','湖北宜昌远安','鹿苑茶','以远安鹿苑寺一带的制茶传统著称，是少见的湖北黄茶。','https://wlt.hubei.gov.cn/bmdt/ztzl/zshb/201912/t20191226_1799471.shtml'],
      ['莫干黄芽','Mogan Huangya','黄茶','浙江湖州德清','莫干山黄芽','德清莫干山产区的黄茶。本档案对应地理标志产品中的黄茶制法。','https://www.cnipa.gov.cn/attach/0/20250826010509.pdf#page=1239'],
      ['英山云雾茶','Yingshan Yunwu tea','绿茶','湖北黄冈英山','英山云雾','湖北英山县地方绿茶，与江西庐山云雾按产区分别建档。','https://cn.chinagate.cn/product/2013-05/13/content_28802827.htm'],
      ['随州芽茶','Suizhou bud tea','绿茶','湖北随州','随州芽茶','以嫩芽为主要原料的湖北地方茶，原料和整形依产品规格而异。','https://gjcr.moa.gov.cn/cxf/202205/t20220525_6400468.htm'],
      ['采花毛尖','Caihua Maojian','绿茶','湖北宜昌五峰','采花茶','五峰采花地区的毛尖绿茶，与五峰毛尖产区总览并列。','https://gjcr.moa.gov.cn/cxf/202205/t20220525_6400468.htm'],
      ['金坛雀舌','Jintan Queshe','绿茶','江苏常州金坛','金坛雀舌茶','以细嫩芽叶加工成较扁直的绿茶，雀舌是形态与茶品名称。','https://www.jintan.gov.cn/class/FFICAEQM'],
      ['紫阳富硒茶','Ziyang selenium-rich tea','绿茶','陕西安康紫阳','紫阳茶','紫阳地方茶档案，本条对应绿茶制品。产区名称与商品实际硒含量需要分别核对。','https://xcb.ankang.gov.cn/Content-2850759.html'],
      ['浮梁红茶','Fuliang black tea','红茶','江西景德镇浮梁','浮梁工夫','浮梁地区红茶档案。浮梁也生产绿茶，购买时可按产品工艺和包装区分。','https://www.fuliang.gov.cn/zjfl/flcy/t1092344.shtml']
    ]
  },
  {
    id:'regional-world', name:'海外产区补充', description:'补充东南亚、南亚和日本的代表产区',
    entries:[
      ['黄树皮雪山绿茶','Hoang Su Phi Shan Tuyet green tea','绿茶','越南河江黄树皮','Hoàng Su Phì、Shan Tuyết','河江黄树皮地区的雪山茶，本条对应绿茶制法。茶树树龄随茶园而异。','https://dantoc.vietnamtourism.gov.vn/en/green-tea-in-hoang-su-phi-ha-giang/'],
      ['沙巴拉瑙红茶','Sabah Ranau black tea','红茶','马来西亚沙巴拉瑙','Sabah Tea、Ranau tea','沙巴拉瑙的茶园红茶档案，独立于马来半岛金马仑高原茶区。','https://sabahtourism.com/destination/sabah-tea-garden/?locale=en'],
      ['特里普拉红茶','Tripura black tea','红茶','印度东北部特里普拉','Tripura tea','印度东北部产区档案，具体粒型及分级以产品标签为准。','https://www.teaboard.gov.in/TEABOARDCSM/MjIxNg%3D%3D'],
      ['特莱红茶','Terai black tea','红茶','印度西孟加拉邦特莱','Terai tea','印度北部低地茶区的红茶。印度茶叶局将该区与杜阿尔斯一并介绍，地区名称仍分别使用。','https://teaboard.gov.in/TEABOARDCSM/MTA%3D'],
      ['朝宫茶','Asamiya green tea','日本茶','日本滋贺县甲贺市信乐','朝宮茶、あさみやちゃ','滋贺的传统茶区，本条对应当地绿茶。','https://www.maff.go.jp/kinki/tiiki/otsu/photo/20250122.html'],
      ['挂川深蒸煎茶','Kakegawa fukamushi sencha','日本茶','日本静冈县挂川','掛川深蒸し煎茶、Kakegawa tea','以较长时间蒸制杀青的挂川煎茶，碎叶细末较常见，投茶量与时间可根据滤网调整。','https://www.maff.go.jp/j/seisan/kankyo/yuuki/attach/pdf/jichinet-210.pdf#page=6'],
      ['狭山煎茶','Sayama sencha','日本茶','日本埼玉县狭山茶产区','狭山茶、Sayama tea','日本关东的地区茶名，本条记录其煎茶产品。当地传统工艺包括末段火入。','https://www.maff.go.jp/primaff/kanko/project/attach/pdf/171115_29kyokyu2_03b.pdf#page=34'],
      ['知览煎茶','Chiran sencha','日本茶','日本鹿儿岛县南九州市','知覧茶、Chiran tea','鹿儿岛南端的区域茶品，本条记录知览煎茶。原料和蒸制程度因产品而异。','https://www.maff.go.jp/j/pr/aff/2204/spe1_02.html']
    ]
  }
];
