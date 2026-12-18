# 茶笺 Leafora v0.8.1

新增可选本地文本助手：我的 → 茶笺助手。模型下载后在手机上离线推理，不上传消息与记录。首版支持官方 Qwen3-0.6B-Q8_0.gguf（约 639 MB，SHA-256 校验），支持下载、取消、文档选择导入、删除及流式聊天。

运行需要 arm64-v8a 安卓手机；x86_64 用于模拟器验证。建议至少 4 GB RAM，预留 800 MB 存储。可用内存低于约 1.1 GB 时拒绝加载；不代表所有满足内存条件的设备都流畅。仅前台运行；退到后台会停止下载或推理，下载尚不支持续传。每次结束释放模型和上下文，下次回复需重新加载。无后台持续耗电。

个人饮茶记录默认不引用，独立授权后只提供程序计算的统计及最近三条记录。百科使用简单关键词检索，最多提供两条参考。引用列表表示提供给模型的资料，不保证模型逐句遵循。最近两条历史消息进入上下文，单条问题 400 字、回复最多 384 token，对话最多保留 40 条。可手动清空，随 JSON 备份导出；模型不备份。小模型回答可能有误。

首版限一个受支持、哈希校验的官方文本模型，暂不支持图片或其他 GGUF。下载源为 Hugging Face，地区网络可用性不同，可改用本地导入同一文件。CPU 两线程，暂不启用 GPU/NPU。

构建前运行 `python scripts/prepare_ai_engine.py`，下载固定 llama.cpp b6000 提交 `4762ad7316dcdec20016ab5985fb46a27902204d`；Android NDK 27.2.12479018、CMake 3.22.1。引擎 MIT 许可证随 APK 的 assets/licenses 打包；Qwen 模型 Apache 2.0，来源 https://huggingface.co/Qwen/Qwen3-0.6B-GGUF 。

<div align="center">

<img src="docs/images/leafora-cover.svg" alt="Leafora · A little ritual, every day" width="100%">

# 茶笺 · Leafora

**一盏好茶，一份自己的饮茶笔记。**

从认识茶叶、收藏茶品，到冲泡、品鉴与记录。<br>
把每一次饮茶的经验，慢慢积累成自己的茶叶知识库。

[![Android](https://img.shields.io/badge/Android-8.0%2B-426b56?style=flat-square&logo=android&logoColor=white)](https://github.com/lvnl123/Leafora/releases)
[![Release](https://img.shields.io/github/v/release/lvnl123/Leafora?include_prereleases&style=flat-square&color=426b56&label=Release)](https://github.com/lvnl123/Leafora/releases)
[![Build](https://github.com/lvnl123/Leafora/actions/workflows/android.yml/badge.svg)](https://github.com/lvnl123/Leafora/actions/workflows/android.yml)
![Offline first](https://img.shields.io/badge/Offline-first-8da585?style=flat-square)
![No ads](https://img.shields.io/badge/Ads-None-8da585?style=flat-square)

**[下载 Android APK](https://github.com/lvnl123/Leafora/releases)**　·　[功能介绍](#features)　·　[开始使用](#getting-started)　·　[更新日志](CHANGELOG.md)

</div>

---

## 为什么做茶笺？

茶叶百科、冲泡计时器和饮茶记录不必是三个独立的工具。茶笺希望让它们自然连接起来：认识一款茶，从自己的茶仓中选取它，找到合适的冲泡方式，记录实际口感，再把这份经验留给下一次。

<img src="docs/images/tea-journey.svg" alt="Discover · Collect · Brew · Taste · Learn" width="100%">

<div align="center">

| 132 | 10 | 20 | 6 |
| :---: | :---: | :---: | :---: |
| 内置茶品档案 | 冲泡方式 | 每席最多泡次 | 同时对比茶品 |

</div>

<a id="features"></a>

## 探索茶笺

<table>
<tr>
<td width="50%" valign="top">

### 🍃 茶叶百科

认识六大茶类及世界茶品，查询产区、工艺、风味和冲泡建议。

- 132 个离线档案，支持搜索与收藏
- 数据库一键导入、个人档案编辑
- 茶叶照片、多图图鉴、自定义分类
- 2–6 款茶品图表对比

</td>
<td width="50%" valign="top">

### ⏳ 智能冲泡

不仅是倒计时，更是可以逐泡调整的个人冲泡方案。

- 10 种冲泡方式、独立茶席
- 自定义每泡水温、水量及时间
- 茶水比例、茶器容量、口味偏好
- 出汤反馈及高评分历史方案复用

</td>
</tr>
<tr>
<td valign="top">

### 🫖 个人茶仓

知道自己有什么茶、还剩多少，以及哪一款值得今天品尝。

- 批次、开封日期、价格与储存记录
- 茶席库存预留及完成后自动扣减
- 茶品百科与品鉴记录双向关联
- 近 30 天消耗与饮茶成本估算

</td>
<td valign="top">

### 📖 品鉴与实验

让每一次泡茶留下可以回顾、比较的经验。

- 整体评分、感官维度及风味标签
- 逐泡时间、出汤反馈、个人笔记
- 感官雷达、趋势图与饮茶日历
- A/B 冲泡对照、原始参数复用

</td>
</tr>
<tr>
<td valign="top">

### 🌏 茶叶知识工具

从一杯茶延伸到背后的品种、产区与加工知识。

- 茶区点位图及在线地图入口
- 茶树品种、加工工艺、专业术语
- 国家标准索引、资料来源
- 精选资料包与 JSON / CSV 导入

</td>
<td valign="top">

### 🌙 舒适的饮茶体验

保持界面简洁，将更多空间留给真正的饮茶内容。

- 多套主题、一键深浅色切换
- 专注冲泡模式与后台计时提醒
- 支持系统实时通知请求
- 本地保存、无广告、无强制账号

</td>
</tr>
</table>

> 实拍图片仍在逐步扩充；同类参考图会单独标注。Android 实时通知是否显示为灵动岛、胶囊或锁屏实时活动，由手机系统及厂商支持决定。

## 一次茶席，连接所有记录

| 饮茶过程 | 茶笺为你做什么 |
| :--- | :--- |
| **01 · 选茶** | 从百科或茶仓挑选茶品，关联库存批次。 |
| **02 · 准备** | 选择茶器、水源及冲泡方式，计算茶水比例。 |
| **03 · 冲泡** | 逐泡计时、后台提醒，按实际口感调整下一泡。 |
| **04 · 品鉴** | 记录风味、评分、实际用时和当时的茶席环境。 |
| **05 · 回顾** | 更新库存及统计，复用满意的历史冲泡方案。 |

<a id="getting-started"></a>

## 下载与开始使用

<div align="center">

[![Download APK](https://img.shields.io/badge/下载%20Android%20APK-426b56?style=for-the-badge&logo=android&logoColor=white)](https://github.com/lvnl123/Leafora/releases)

Android 8.0 及以上 · 当前为开发预览版本

</div>

1. 前往 [Releases](https://github.com/lvnl123/Leafora/releases)，选择所需版本并下载 Assets 中的 `.apk` 安装包，而不是 Source code 源码压缩包。
2. 首次使用可以直接浏览百科，或在「冲泡」创建茶席。需要后台提醒时，根据应用引导允许通知和精确闹钟权限。
3. 在「茶仓」加入自己的茶叶，在「我的」完善茶器、水源和个人偏好。
4. 定期在应用中导出 JSON 备份，保护个人百科、照片、库存和品鉴记录。

> [!IMPORTANT]
> 带 `-preview` 后缀的安装包是临时签名测试版，可能无法覆盖安装。更新前请先导出 JSON；如提示签名不一致，确认备份后再卸载旧版、安装新版并恢复。备份不含活动计时器。详见 [签名说明](SIGNING.md)。

## 近期更新 · v0.7.1

本次加入 **自动切换 / 仅离线 / 联网优先** 网络模式、计费网络控制、公开百科资料缓存、搜索与单条导入、可选自动更新检查。上一版新增 **批次分装与位置转移、采购商家及订单归组、冲泡方案分享导入、个人排行及年度回顾**；百科增加至132条，修复照片文件名带空格时的下载路径。上一版新增 **茶席计划、茶仓选茶助手、实际品鉴记录对照**。计划与冲泡、库存预留及品鉴日志联动；支持 2–4 条实际茶席的参数、风味和感官对照。上一版新增 **茶文化年表、茶器博物馆、离线文化地图、储存观察及消费分析**，百科增至 128 个内置档案，新增授权照片候选；删除批次后保留购入快照。上一版新增 **茶文化图书馆**（离线专题、来源、收藏、阅读自测）与 **高级茶仓**（可用量、预留、盘点、低库存、自定检查日期及库存流水）。上一版修复 Preview 更新检测、系统返回、完成通知定位和异步表单覆盖问题，并扩展回归检查。上一版本修复 Android 新建茶席等弹窗显示异常、键盘及视口适配；上一阶段修复状态栏与导航栏主题适配，优化空闲轮询、活动计时和原生首页数据更新。上一阶段以 **Leafora 自有视觉系统 + Jetpack Compose / Material 3 + Coil** 重塑首页和导航：离线实拍茶品图、青玉暖白配色、分组快捷工具、今日记录、适配宽屏的布局与短过渡动画；已有六套主题和 WebView 业务页面同步视觉风格。上一阶段专业品鉴与饮茶分析：自定义感官模板、个人风味轮、雷达图、活跃度热力图、按茶品/茶器/水源/方式筛选交叉统计、月度与年度报告，以及茶叶百科个人风味画像。保留智能冲泡、收藏照片和受控实验功能。

查看全部版本记录：[CHANGELOG.md](CHANGELOG.md)。

## 接下来

| 阶段 | 开发方向 |
| :--- | :--- |
| 已有基础 | 百科、个人资料库、茶仓、冲泡与品鉴 |
| 0.4.x | 智能冲泡、专业实验室、茶具与水质联动 |
| 0.5.x | 深度品鉴、个人风味画像与数据分析 |
| 0.6.x – 0.7.x | 茶文化与历史知识、高级库存和批次管理 |
| 0.8.x – 0.9.x | 辅助识茶、智能设备、小组件与可选同步 |
| 1.0 | 正式版本 |

路线图为开发计划，未发布的功能不代表已可使用。

## 本地优先，资料透明

茶笺的个人记录保存在设备上，无强制登录、无广告。网络模式默认自动：非计费且已验证的网络允许在线功能，其他情况使用本地。用户可选仅离线或联网优先，自动模式可允许计费网络。默认不会自动访问网络；仅手动读取公开资料、检查更新、打开外部资料或开启自动更新检查时才会联网。公开资料缓存可以离线读取或清除；已导入茶品不受清除影响。不会自动上传个人记录。网络设置保留在本机，恢复备份不会改变当前网络策略。百科参数及智能冲泡规则是可调整的起始建议，并非逐品实测或权威审评结论。

- [数据来源与研究参考](SOURCES.md)
- [茶叶图片署名与许可](PHOTO_CREDITS.md)
- [手机系统提醒与兼容性](OEM_COMPATIBILITY.md)

## 反馈与开发

遇到问题、希望加入茶叶资料，或者有新的功能想法？欢迎通过 [Issues](https://github.com/lvnl123/Leafora/issues) 提出。反馈界面问题时，可以附上版本号、手机系统及截图（请先隐藏个人信息）。

开发者可查阅 [构建与开发指南](docs/DEVELOPMENT.md)、[固定签名](SIGNING.md) 与 [自动构建](https://github.com/lvnl123/Leafora/actions)。

本仓库目前公开源码，尚未声明独立软件许可证；第三方资料及图片依各自许可使用。

---

<div align="center">

**茶笺 · Leafora**

愿每一次饮茶，都值得被记住。<br>
<sub>Made for the quiet moments between busy days.</sub>

</div>

