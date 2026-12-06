# LuCI Komari Agent

安装 `luci-app-komari-agent` 后，在 LuCI 的「服务 → Komari Agent」配置 Endpoint 和 Token、管理二进制及后台服务。这个包包含配置、服务脚本、下载器和简体中文界面。

首次下载和在线更新均在路由器上完成。插件选择最新稳定版中适用于设备架构的文件，按 GitHub Release 提供的 SHA-256 校验后替换。下载或校验失败会保留现有版本。[上游发布](https://github.com/komari-monitor/komari-agent/releases/latest)

## 支持的架构

下载器根据 `/etc/openwrt_release` 中的 `DISTRIB_ARCH` 选择上游文件。路由器需能通过 HTTPS 访问 GitHub API 和 GitHub Releases。更新期间需要同时容纳现有二进制和待安装文件。


## 安装

解压 Artifact，将 APK 复制到对应版本的 OpenWrt 路由器，在 APK 所在目录执行以下命令。仅对自己构建或已验证来源的 APK 使用 `--allow-untrusted`。

```sh
apk update
apk add --allow-untrusted ./luci-app-komari-agent-*.apk
```

## 使用

1. 在「服务 → Komari Agent」点击「下载二进制」，等待显示已安装版本。
2. 勾选「启用 Agent」，填写 Komari 面板的 HTTP(S) 地址及节点 Token，再点击「保存并应用」。
3. 在「服务」区启动、停止或重启 Agent。取消「启用 Agent」并应用可在重启后保持停用。
4. 点击「检查并更新」获取最新稳定版。更新会重载已运行的服务。点击「移除二进制」并确认会停止 Agent 并移除文件，Endpoint 和 Token 保留。

Token 以密码字段显示，配置存放在 `/etc/config/komari-agent`。Agent 的自更新和 Web SSH 已关闭。可用 `logread -e komari-agent` 查看日志。若要在卸载 APK 时一并释放二进制占用的空间，请先在 LuCI 中移除二进制。
