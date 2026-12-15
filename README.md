# 茶笺 · Leafora

**v0.3.0 Android 开发预览** — 离线个人饮茶助手。

Android 8.0+（minSdk 26，建议使用已更新的 Android System WebView）。原生 Java Activity、AlarmManager 和本地 HTML/CSS/JavaScript WebView 界面；无第三方运行时依赖、仅手动检查更新访问 GitHub、无账号、无广告。Android 个人档案使用 SQLite 原子快照，保留 WebView 兼容备份并自动迁移旧数据。百科数据独立于个人数据。

## 当前实现

- 五个主要页面：首页、冲泡、百科、茶仓、我的；六套主题及专注模式。
- 120 个离线茶品档案：名称、产区、分类、工艺、风味、建议水温及时间，全文关键字筛选、分类、收藏、心愿清单。
- 10 种冲泡模式：杯/壶泡、功夫茶、玻璃杯、英式、日式、冷藏冷泡、煮茶、抹茶、自定义审评、自定义。每个方案 1–20 泡，最多 12 个并行茶席。
- 逐泡计时、暂停、继续、提前出汤、延长缩短、保存常用方案。Android 原生闹钟通知桥；浏览器版仅保证前台逻辑。
- 茶仓批次/库存/价格/开封/储存档案；完成一整次茶席后按投茶重量扣减一次。删除历史日志不返还库存。
- 品鉴评分、10 个感官维度、16 个风味标签、逐泡实际时间与备注；统计、当月日历。
- 实验室：手动录入 A/B 对照、从既有评分日志生成对照；茶器、水质档案及冲泡选择；4 个基础调饮配方及自定义计时。
- 茶艺助手（本地规则建议，非联网 AI），知识卡、产区检索、基础自测和来源链接。
- JSON 导出、粘贴 JSON 恢复、CSV 日志导出（Android 使用系统分享，浏览器使用文件下载；备份不包括活动计时器）。

## 构建 Android APK

### Android Studio

1. 解压源码，以 Android Studio 打开 项目根目录（包含 settings.gradle）。
2. 安装 Android SDK Platform 36、Build Tools 35.0.0、JDK 17，Gradle 8.11.1。首次同步需要联网下载 Android Gradle Plugin 8.9.1。项目不包含 Gradle Wrapper 的二进制文件。
3. 选择 Gradle 8.11.1 本地发行版（或者先在有 Gradle 的终端运行 `gradle wrapper --gradle-version 8.11.1`），同步工程。
4. Build > Build Bundle(s) / APK(s) > Build APK(s)，或者使用 Gradle 8.11.1：

```sh
gradle :app:assembleDebug
```

APK 默认位置：`app/build/outputs/apk/debug/app-debug.apk`。这是调试签名版本，正式发布需要配置自己的签名和上架相关要求。

### GitHub Actions（无需在本机安装 SDK）

将根目录内容上传到自己的 GitHub 仓库（包括隐藏目录 `.github`），在 Actions 中运行 `Android debug APK`。工作流配置为安装 JDK 17、Android SDK、Gradle 8.11.1 并执行 `assembleDebug`，成功时上传 `Leafora-debug-apk` 并将独立 APK 发布到 [Releases](https://github.com/lvnl123/Leafora/releases)。

## Android 提醒

首次使用请在设置或冲泡界面检查并授予通知权限；Android 12+ 还需允许精确闹钟。Android 13+ 通知授权和精确闹钟授权可能需要分两次操作。如果权限未授权，则使用非精确闹钟或前台计时，通知可能延迟或不显示。系统强制停止、手机重启以及厂商省电策略可能导致闹钟失效；本版本记录活动闹钟，在设备重启解锁、应用更新后尝试恢复；强制停止、系统权限及厂商限制仍可能阻止提醒。前台计时由实际截止时间计算，不依赖每秒递减；需要用户确认出汤，记录时长会包含提醒完成至确认之间的时间（它是操作记录，不是仪器测量）。

Android 侧只允许本地 WebView，资料网站通过外部浏览器打开。个人记录仅存设备；卸载或清除应用数据可能删除记录，请自行备份。

## 茶叶数据说明

`app/src/main/assets/data.js` 是编辑整理的初始数据集。具体茶品的温度、时长和投茶量为可修改的起始估算，并未逐一进行实测或权威标准核验。原站参考地址在应用“资料来源”及 `SOURCES.md`。百科内容不等于权威审评标准；实际冲泡根据包装建议、茶器、口感调整。日式与普洱专题是交叉检索入口，不是独立的六大茶类。花草饮品并不都是茶树茶。

## 测试状态

- Node.js 对 data.js / app.js 的语法检查通过。
- Chromium 390×844 视口内执行了 `tests/test_browser.py`，主要流程通过：搜索、收藏、入库、双泡完成、库存 100→97g、评分和风味、统计、实验、茶器水质、配方、换主题、JSON 恢复与冲泡参数重算。因执行环境阻止 URL 导航，测试使用内联页面和模拟 localStorage，而非真实 Android 存储。测试脚本需要 Python Playwright 与 Chromium（可自行调整 executable_path）。
- v0.1.0 已通过 GitHub Actions 构建；v0.2.0 的新功能尚待 CI 和 Android 真机验证。

## 后续完整版本规划（未实现）

1. Android 真机测试、SQLite 数据迁移验证、锁屏操作、通知配置、稳定签名与系统小组件。
2. 茶叶知识库扩大到至少 100–500 种；逐条溯源、图片授权、完整历史与产区、标准文献及数据包增量更新。
3. 更完整的风味轮/雷达图、对照图表、年度报告、储存/适饮提醒、消费分析、二维码茶罐标签、配方用量换算。
4. OCR 包装扫描、带出处的联网 AI、照片识别（不承诺产地或真伪）、自愿的云同步、导出 PDF、蓝牙秤/温度计、地图、白噪音、多语言与 iOS。

## 项目结构

- `app/src/main/java/com/teanotes/app/`：原生应用、桥接接口及 AlarmReceiver
- `app/src/main/assets/`：应用页面、CSS、交互逻辑、初始百科数据
- `app/src/main/res/`：原生主题与应用图标
- `.github/workflows/android.yml`：APK 构建配置
- `tests/test_browser.py`：浏览器功能回归脚本

## v0.2.0 升级注意

- 安装前在旧版设置导出 JSON。旧版使用 CI 临时调试签名，新 APK 可能无法覆盖安装；如签名不一致，备份后卸载旧版，再安装并导入。备份不含活动计时器。
- 固定签名尚未配置，不将签名私钥提交到公开仓库。后续需由维护者配置私有签名凭据。
- 手动检查更新使用 GitHub Releases API（包含预发布版），无自动上传个人数据。下载仍由系统浏览器处理。
- SQLite 目前保存兼容原始 JSON 格式的事务快照，不是逐业务表关系模型。

## v0.2.1
Android 16+ 请求系统 Live Updates；其他系统使用普通倒计时通知。系统决定是否上岛，厂商专有接口未实现。快捷按钮打开对应茶席操作。设置中可关闭实时通知，不影响完成提醒。签名配置见 [SIGNING.md](SIGNING.md)，需要维护者设置私有 Secrets；未设置发布临时测试版。

## v0.2.2
首次冲泡时主动引导提醒权限；可跳过。采用 Android SDK 36 的公开实时通知 API，实际提升标记和通知频道状态在设置及冲泡页可查。可主动打开系统时钟创建独立计时（不与茶笺双向同步）。厂商专属岛仍受系统限制。

## v0.2.3
修复 SDK 36 编译失败，使用公开 EXTRA_REQUEST_PROMOTED_ONGOING，更新 AGP/Gradle。新增厂商识别与真实通知状态、兼容性说明；不是厂商专有 SDK 的授权接入。详见 [OEM_COMPATIBILITY.md](OEM_COMPATIBILITY.md)。

## v0.3.0
120 个离线茶品档案（保留原 82 个 ID），支持别名/英文关键词、茶类交叉筛选、排序、分页、两茶对比和条目级背景参考。部分档案仍只有基础数据，冲泡参数未逐品实测；未收录授权不明图片。保留既有原生通知、茶仓和个人数据格式。

## v0.3.1 个人百科与照片

- 可编辑内置百科的个人副本、新建自定义茶品、标签、笔记、隐藏及恢复原档案；自定义茶品可用于冲泡、茶仓及对比。
- 8 张明确许可的实拍照片在 CI 构建时下载并打包，失败时标记缺图。授权和出处见 [PHOTO_CREDITS.md](PHOTO_CREDITS.md)。本地构建可先运行 `python scripts/fetch_tea_photos.py`（需要 Pillow）。
- 系统文件选择器导入个人照片，无需全盘媒体权限；压缩保存于本机个人数据。照片受总体容量限制。固定签名仍需激活。

个人图片与百科随 JSON 文件导出/导入；Android 通过系统文件选择器读写，不需要全盘权限。个人逐泡参数应用于该茶品默认冲泡模式，其他模式保留各自计算方案。单图压缩及总量限制仍存在。
