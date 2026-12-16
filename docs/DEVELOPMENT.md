# Leafora · 开发与构建指南

[返回产品主页](../README.md) · [版本记录](../CHANGELOG.md)

## 技术架构

Android Java Activity + 本地 HTML/CSS/JavaScript WebView；原生 AlarmManager 提醒、SQLite 事务快照及 WebView 兼容数据迁移。个人数据与内置百科分离。Android 8.0+，minSdk 26、targetSdk 35、compileSdk 36。Android 侧仅运行本地 WebView，资料链接经外部浏览器打开。

## 本地构建

- JDK 17
- Android SDK Platform 36、Build Tools 35.0.0、platform-tools
- Gradle 8.11.1、Android Gradle Plugin 8.9.1
- Node.js（建议 22+）；Python + Pillow（准备授权照片），Playwright + Chromium（浏览器回归）

项目不包含 Gradle Wrapper 二进制。可用 Android Studio 打开包含 settings.gradle 的根目录，选择本地 Gradle 8.11.1；或在已安装 Gradle 的终端生成 wrapper。首次依赖下载需要网络。

```sh
python -m pip install Pillow
python scripts/fetch_tea_photos.py
gradle :app:assembleDebug --no-daemon
```

输出：`app/build/outputs/apk/debug/app-debug.apk`。照片构建脚本只处理许可清单中的文件，下载失败时保留占位，详见 [图片来源](../PHOTO_CREDITS.md)。

## CI 和发布

[Android APK 工作流](../.github/workflows/android.yml) 在 main 推送或手动触发时运行：JavaScript 检查 → 浏览器回归 → 照片缓存与打包 → Android 编译 → 上传产物 → 签名（如配置）→ Releases 发布。

未配置私有签名 Secrets 时发布 `vX.Y.Z-preview` 临时测试版；配置后发布固定签名 APK 和 SHA256。工作流不会覆盖已存在的同标签 APK。参见 [SIGNING.md](../SIGNING.md)。不要将签名文件、密码或个人备份提交到公开仓库。

## 测试

```sh
node --check app/src/main/assets/app.js
node tests/test_migration.js
node tests/test_live.js
node tests/test_encyclopedia.js
node tests/test_personal_wiki.js
node tests/test_wiki_plus.js
node tests/test_atlas.js
node tests/test_pro.js
node tests/test_smart_brew.js
node tests/test_brew_links.js
node tests/test_brew_lab.js
node tests/test_visual_picker.js
node tests/test_collection_plus.js
node tests/test_tasting_plus.js
python -m pip install playwright
python -m playwright install chromium
python tests/test_compact_ui.py
```

浏览器测试覆盖 320 / 390 / 430px 窄屏、弹窗关闭及编辑保护、智能冲泡、逐泡参数等流程，使用模拟 localStorage；不替代 Android 真机、厂商实时通知及 SQLite 实机测试。构建结果见 [Actions](https://github.com/lvnl123/Leafora/actions)。

## 项目结构

| 路径 | 用途 |
| --- | --- |
| `app/src/main/java/com/teanotes/app/` | 原生 Android、存储、提醒和桥接 |
| `app/src/main/assets/` | 本地页面、样式、茶叶数据库及模块逻辑 |
| `app/src/main/res/` | 原生主题与图标 |
| `scripts/` | 图片准备及签名辅助 |
| `tests/` | 逻辑和浏览器测试 |
| `.github/workflows/android.yml` | CI、APK 签名及发布 |
| `docs/images/` | README 原创品牌插画（不是实机截图） |

## 数据与兼容性

- SQLite 保存兼容 JSON 的事务快照，不是逐业务表的关系数据库。旧 WebView 记录自动迁移；完整备份包含个人百科和图片，不含活动计时器。
- 个人百科最多 3000 条自定义或导入档案、总百科文本 6 MB；个人照片编码总量 5.2 MB，高清附图最长边 1440px，非无损原图。
- 计时器以截止时间计算，实际出汤时间由用户确认；系统强制停止、重启、省电策略和权限限制都可能影响通知。
- Android 16+ 请求公开实时通知能力，旧系统回退普通通知。各家专属胶囊 SDK 未获授权接入，不保证上岛。参见 [OEM_COMPATIBILITY.md](../OEM_COMPATIBILITY.md)。
- 百科资料及智能规则非统一实验标准；来源见 [SOURCES.md](../SOURCES.md)。第三方数据和图片依其原有许可使用。

## 文档维护

README 面向饮茶用户，开发环境与工程约束在本页说明；逐版变化维护于 CHANGELOG，数据出处维护于 SOURCES 和 PHOTO_CREDITS。新增功能时同步更新对应文档，不在 README 中逐版堆叠工程日志。

个人收藏照片独立于百科图片，单张标准压缩照片最多140KB编码数据，总量2.4MB；照片不进入茶席环境快照。浏览器回归按实际 HTML 加载脚本，模拟 Android 图片回调但不替代真机相册测试。

## 原生界面迁移（v0.5.1）
Kotlin 2.1.21 + Compose compiler plugin、Compose BOM 2025.05.01、Material 3；原生首页及导航由 NativeShell.kt 实现。WebView 保持单一实例及唯一业务数据来源，native_shell.js 仅同步展示快照和有限操作。其余页面仍为兼容层。构建需下载新增 AndroidX/Kotlin 依赖；原生布局和系统交互需真机验证。

## Leafora 视觉系统（v0.5.2）
- 原生界面：Material 3 + 自定义 Compose 顶栏、导航项、信息卡和工具网格；采用 Compose Animation 的短选中态过渡。
- 第三方图片组件：[Coil](https://github.com/coil-kt/coil) 3.1.0（Apache-2.0），仅加载 `file:///android_asset/photos/teaNNN.jpg`，没有增加 Coil 网络 fetcher；参考图标签在照片成功加载后展示，失败或缺图时显示图标占位。
- 色彩、圆角、间距及状态反馈同时应用到 style.css 的兼容页面；业务与持久化仍由原 WebView / SQLite 桥接负责。
- 不混入其他主题框架，以免重复主题/导航及破坏现有组件。新的统计图原生迁移另行评估。
