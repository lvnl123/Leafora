# Leafora 固定签名
公开仓库不存放私钥或密码。GitHub Actions 读取私有 Secrets，构建 release APK、签名、验证、发布 APK 与 SHA256。临时密钥任务结束时删除。

## 一次性初始化（Windows）
安装 JDK 17（keytool）和 GitHub CLI（gh），登录有仓库管理权限的账号（gh auth login）。在仓库根目录执行：

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\setup-signing.ps1
```

输入强密码。脚本创建或复用用户主目录 Leafora-private-signing 中的 leafora-release.p12，验证密码及别名，将密钥和密码写入仓库 Secrets，并启动构建。不要上传该目录或发送密码。保存加密离线备份，后续必须复用相同密钥。

也可以在 Settings → Secrets and variables → Actions 配置 LEAFORA_KEYSTORE_BASE64（PKCS12 Base64）和 LEAFORA_KEYSTORE_PASSWORD（密码），别名固定 leafora。配置后手动运行 android.yml。

未配置 Secrets 时发布带 -preview 后缀的临时测试 APK。固定签名版使用正常版本标签；已发布 APK 不覆盖。

旧版使用未知临时调试密钥，首次切换固定密钥通常需导出 JSON、卸载旧版、安装新版、恢复数据。此后保持相同包名、密钥和递增 versionCode。丢失密钥通常无法覆盖更新。
