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

**[下载 v0.8.8 Preview APK](https://github.com/lvnl123/Leafora/releases/download/v0.8.8-preview/Leafora-v0.8.8-preview.apk)**　·　[识图与助手](#tea-vision)　·　[功能介绍](#features)　·　[更新日志](CHANGELOG.md)

</div>

---

<a id="tea-vision"></a>

## 新版 · 拍照识图与本地助手

从「茶仓 → 识图入库」「百科 → 更多 → 茶图识别」或「茶笺助手 → 识图」拍照、选图。茶笺会在本机读取包装文字和通用图像标签，可提取茶名、产地、年份、净含量及明确标注的冲泡参数。

| 识图后可以 | 操作 |
| --- | --- |
| 查茶品 | 从匹配候选打开百科，也可建立个人茶品草稿。 |
| 整理茶仓 | 预填入库草稿，核对净含量和实际余量后保存。 |
| 开始泡茶 | 选定茶品后，将读到的水温和时间带入冲泡草稿。 |
| 接着问助手 | 把识别文字和标签附加到本地对话，继续问「包装上说怎么泡？」或结合百科解释参数。 |

识别组件随 APK 提供。**文字助手模型单独下载或导入**，可选 Qwen3 0.6B（约 639 MB）或 1.7B（约 1.28 GB）。模型下载后可离线使用，前台连续追问会复用已加载的模型。个人茶仓和品鉴资料需单独授权引用。

识图结果和草稿都可以核对修改。通用标签只能辅助描述图片，仅凭干茶或茶汤照片无法可靠判断具体品种、等级或真伪。

## 为什么做茶笺？

茶叶百科、冲泡计时器和饮茶记录不必是三个独立的工具。茶笺希望让它们自然连接起来：认识一款茶，从自己的茶仓中选取它，找到合适的冲泡方式，记录实际口感，再把这份经验留给下一次。

<img src="docs/images/tea-journey.svg" alt="Discover · Collect · Brew · Taste · Learn" width="100%">

<div align="center">

| 172 | 10 | 20 | 6 |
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

- 172 个离线档案，支持搜索与收藏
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
- 国内与海外精选资料包，可逐条查看参考出处
- 本地 JSON / CSV 单包最多 12,000 条、18 MB，个人百科最多 12,000 条、16 MB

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

> 百科缺少本茶品实拍时显示「暂无实拍」。首页探索若使用同类照片，会标注「同类参考图」。Android 实时通知是否显示为灵动岛、胶囊或锁屏实时活动，由手机系统及厂商支持决定。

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

64 位 Android 8.0 及以上 · v0.8.8 Preview 安装包约 80 MB

</div>

1. 前往 [Releases](https://github.com/lvnl123/Leafora/releases)，选择所需版本，在 Assets 中下载后缀为 `.apk` 的安装包。
2. 首次使用可以直接浏览百科，或在「冲泡」创建茶席。需要后台提醒时，根据应用引导允许通知和精确闹钟权限。
3. 在「茶仓」加入自己的茶叶，在「我的」完善茶器、水源和个人偏好。
4. 定期在应用中导出 JSON 备份，保护个人百科、照片、库存和品鉴记录。

> [!IMPORTANT]
> 带 `-preview` 后缀的安装包是临时签名测试版，可能无法覆盖安装。更新前请先导出 JSON；如提示签名不一致，确认备份后再卸载旧版、安装新版并恢复。备份不含活动计时器。详见 [签名说明](SIGNING.md)。

## 近期更新

| 版本 | 内容 |
| --- | --- |
| **0.8.8** | 批量导入扩至 12,000 条，新增两套国内外离线资料包。 |
| **0.8.7** | 新增 40 条国内外茶品，内置百科扩至 172 条。 |
| **0.8.6** | 补充信阳毛尖独立实拍，百科缺图时明确显示「暂无实拍」。 |
| **0.8.5** | 加入离线识图，连接百科、茶仓、冲泡与本地文本助手。 |
| **0.8.4** | 精简首页和常用入口，将百科、茶仓和助手的管理功能归组。 |
| **0.8.3** | 首页加入 180 句原创「每日一句」。 |
| **0.8.2** | 加入 1.7B 常用档、连续对话及更广的应用内联动。 |
| **0.8.1** | 发布 0.6B 离线文本助手，支持引用授权的饮茶记录。 |

[完整更新日志](CHANGELOG.md) · [v0.8.5 Android 回归测试](https://github.com/lvnl123/Leafora/actions/runs/50717714321)

## 开发路线

| 阶段 | 方向 | 进度 |
| --- | --- | --- |
| **0.1.x – 0.3.x** | 基础框架、百科扩展、专业知识体系 | 已交付 |
| **0.4.x** | 智能冲泡、实验、茶器与水质联动 | 已交付 |
| **0.5.x** | 专业品鉴、风味画像与界面重构 | 已交付 |
| **0.6.x – 0.7.x** | 茶文化、专业茶仓、个人茶事与联网模式 | 已交付 |
| **0.8.x** | 智能功能与场景联动 | **当前，已发布到 0.8.8** |
| **0.9.x** | 系统整合、桌面小组件、可选同步、全面性能测试 | 规划中 |
| **1.0** | 稳定签名与正式版本 | 规划中 |

## 本地优先，资料透明

茶笺的个人记录保存在设备上，无强制登录、无广告。网络模式默认自动：非计费且已验证的网络允许在线功能，其他情况使用本地。用户可选仅离线或联网优先，自动模式可允许计费网络。默认不会自动访问网络；仅手动读取公开资料、检查更新、打开外部资料或开启自动更新检查时才会联网。公开资料缓存可以离线读取或清除；已导入茶品不受清除影响。不会自动上传个人记录。网络设置保留在本机，恢复备份不会改变当前网络策略。百科参数及智能冲泡规则是可调整的起始建议，并非逐品实测或权威审评结论。

- [数据来源与研究参考](SOURCES.md)
- [茶叶图片署名与许可](PHOTO_CREDITS.md)
- [手机系统提醒与兼容性](OEM_COMPATIBILITY.md)

## 反馈与开发

遇到问题、希望加入茶叶资料，或者有新的功能想法？欢迎通过 [Issues](https://github.com/lvnl123/Leafora/issues) 提出。反馈界面问题时，可以附上版本号、手机系统及截图（请先隐藏个人信息）。

开发者可查阅 [构建与开发指南](docs/DEVELOPMENT.md)、[固定签名](SIGNING.md) 与 [自动构建](https://github.com/lvnl123/Leafora/actions)。

<details>
<summary>本地模型与构建参数</summary>

- 模型文件下载或导入时校验 SHA-256，模型不随 JSON 备份。常用档建议从 6–8 GB 运行内存的设备开始体验。真机速度和发热随设备而异。
- 前台空闲约 5 分钟、进入后台或收到内存紧张信号时会释放模型。聊天可带入最近三轮完整对话及较早的问题摘要。
- 构建前运行 `python scripts/prepare_ai_engine.py`。项目使用 llama.cpp b6000、Android NDK 27.2.12479018 和 CMake 3.22.1。引擎 MIT 许可随 APK 打包。

</details>

本仓库目前公开源码，尚未声明独立软件许可证；第三方资料及图片依各自许可使用。

---

<div align="center">

**茶笺 · Leafora**

愿每一次饮茶，都值得被记住。<br>
<sub>Made for the quiet moments between busy days.</sub>

</div>

