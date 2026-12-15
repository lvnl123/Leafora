# Leafora Android 实时冲泡兼容性

## 实际接入状态

所有可运行 APK 的 Android 8+ 手机：系统通知渠道、原生 Chronometer 倒计时、AlarmManager 完成提醒、显式系统时钟 ACTION_SET_TIMER（有可处理应用时）。Android 16+ 请求公开 Live Updates，并检查用户权限、结构资格、活动通知与 FLAG_PROMOTED_ONGOING。系统是否绘制胶囊由 OEM 决定。没有使用隐藏 API、悬浮窗或伪装成时钟、电话、导航、媒体应用。

| 厂商 | 公开能力路径 | 专用能力状态 |
|---|---|---|
| Google Pixel | Android Live Updates | 无独立通道 |
| 三星 | Android Live Updates / 系统 Now Bar | One UI 是否提升需实机验证 |
| 小米 Redmi POCO | 公共 API + 普通倒计时 + 系统时钟 | 超级岛/焦点通知需审核；官方列出基础倒计时限制 |
| OPPO 一加 realme | 公共 API + 普通倒计时 + 系统时钟 | 流体云端侧意图共享需业务授权和服务配置 |
| vivo iQOO | 公共 API + 普通倒计时 + 系统时钟 | 原子岛需要获批场景、模板及配置 |
| 荣耀 | 公共 API + 普通倒计时 + 系统时钟 | YOYO 全局触达需审核 |
| 华为 | Android 兼容系统使用普通通知及系统时钟 | 实况窗需权益；HarmonyOS 5+ 不兼容 APK |
| Nothing CMF / Motorola Lenovo / ASUS / Sony / Meizu / ZTE nubia RedMagic / Transsion | 公共 API + 普通倒计时 + 系统时钟 | 无已验证可直接用于茶笺的厂商专用接口 |

## 验收
每一品牌分别验证：首次授权、前台开始、返回桌面、通知栏、锁屏、暂停/加时/出汤、拒绝授权、取消实时通知、多个茶席、重启恢复。记录真实系统版本、发送结果、结构资格、实际提升标志和截图。未实测不标记为上岛成功。

## 参考
- Android: https://developer.android.com/develop/ui/views/notifications/live-update
- Xiaomi: https://dev.mi.com/xiaomihyperos/documentation/detail?pId=2140 ; https://dev.mi.com/xiaomihyperos/documentation/detail?pId=2132
- OPPO: https://help.aliyun.com/zh/document_detail/2997310.html
- vivo: https://help.aliyun.com/zh/document_detail/3030718.html
- HONOR: https://developer.honor.com/cn/doc/guides/101455
- Huawei: https://developer.huawei.com/consumer/cn/doc/HMSCore-Guides/android-live-guide-right-0000001562619196
- Samsung: https://www.samsung.com/ie/support/mobile-devices/how-to-use-the-now-bar-on-the-lock-screen-of-your-samsung-galaxy-device/
