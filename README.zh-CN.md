<div align="center">
  <img src="assets/logo.svg" width="72" alt="Agy Shell" />
  <h1>Agy Shell</h1>
  <p>零外部依赖的 <strong>Antigravity</strong> 原生工作区界面增强插件。</p>
  <p>
    <a href="./README.md">English</a> | <strong>简体中文</strong>
  </p>
  <p>
    <img src="https://img.shields.io/badge/node-%3E%3D22.0.0-brightgreen?style=flat-square" alt="Node >= 22" />
    <img src="https://img.shields.io/badge/dependencies-0-blue?style=flat-square" alt="零外部依赖" />
    <img src="https://img.shields.io/badge/license-MIT-green?style=flat-square" alt="MIT 协议" />
  </p>
</div>

---

**Agy Shell** 是一个轻量、独立维护的 Antigravity 原生界面增强插件，专注于打磨侧边栏、顶栏标签与内置浏览器视口等外壳体验，克制而不与原生功能重复。

## 核心功能

1. **侧边栏折叠 48px 图标轨与悬浮展开**（`lib/native-sidebar-rail.mjs`）
   - 收起左侧边栏后保留 48px 窄图标轨，鼠标悬停、键盘聚焦或拖拽进入时自动以浮层展开完整侧栏，不挤压主对话区。
   - 自动识别弹窗/菜单锁定、输入框焦点与关闭冷却时间，并兼容原生浏览器遮挡层级（`data-browser-occluder`）。

2. **全屏侧边栏顶栏统一标签页**（`lib/native-topbar-tabs.mjs`）
   - 右侧辅助面板最大化时，在顶栏统一展示「主对话」与文件/审查/终端/浏览器等原生标签页，支持一键切换；在主对话视图下点击概览行或新建标签页会自动切换回对应辅助面板。
   - 当右侧辅助面板收起时，在主对话顶栏内联镜像展示已打开的辅助标签页，点击即可最大化并直达目标标签。

3. **内置浏览器顶栏设备分辨率切换**（`lib/native-browser-toolbar.mjs`、`lib/devtools-bridge.mjs`）
   - 在内置浏览器标签页地址栏（`[data-testid="browser-url-bar"]`）右侧提供固定单图标按钮，点击展开带 `data-browser-occluder="true"` 的极简悬浮面板。
   - 支持手机/平板/桌面预设、自定义宽高、横竖屏切换与一键恢复默认视口。

4. **独立调试端口恢复与状态面板**（`lib/debug-launcher.mjs`、`lib/web-ui.mjs`、`lib/updater.mjs`）
   - 在侧边栏 **Agy Shell** 面板实时开关各项增强功能，查看 CDP 连接、注入哈希与 DOM 锚点健康度，支持一键重新注入以及面板内「检查更新 / 一键更新」（`git pull --ff-only` 拉取后自动热更新生效）。
   - 若 Antigravity 未开启 `--remote-debugging-port=0`，可通过二次确认按钮一键以调试模式重启，或复制手动启动命令。

## 环境要求

- **Antigravity** 桌面端
- **Node.js** `>= 22.0.0`（使用内置 `WebSocket` 与 `node:test`）
- Antigravity 需开启调试端口（`--remote-debugging-port=0`）

## 安装与卸载

```bash
# 1. 克隆仓库
git clone https://github.com/dongyu-will/agy-shell.git
cd agy-shell

# 2. 安装插件（创建 ~/.gemini/config/plugins/agy-shell 软链）
bash scripts/install.sh

# 如已有同名目录需覆盖，可附加 --force（会自动备份原目录）
bash scripts/install.sh --force

# 卸载插件（保留 ~/.gemini/antigravity/plugin_data/agy-shell 中的配置）
bash scripts/uninstall.sh
```

## 以调试模式启动 Antigravity

原生界面增强需要 Antigravity 启用调试端口（`--remote-debugging-port=0`）：

```bash
# 使用内置启动脚本（若已运行但未开调试端口，会自动优雅重启）
npm run launch
```

macOS 手动启动命令：

```bash
open -a Antigravity --args --remote-debugging-port=0
```

## 架构与热更新

- **Sidecar 托管**：通过 `sidecars/shell/main.mjs` 由 Antigravity 原生 sidecar 管理器拉起与回收（`restart_policy: "always"`）。
- **CDP 注入**：通过 `DevToolsActivePort` 连接 Antigravity 主窗口，使用独立命名空间 `globalThis.__agyShell`，支持实时配置下发与完整清理回收。
- **两级自动热更新**：内置监听 `lib/` 与 `sidecars/shell/` 文件变更——修改注入前端脚本时自动原地重新注入无需重启；修改后端代码时先执行 ESM 导入与语法预检（`validateBackendEntry`），确认无误后再保留当前页面 UI 无闪烁优雅重启（设置环境变量 `AGY_SHELL_HOT_RELOAD=0` 可关闭）。
- **配置持久化**：设置在 `~/.gemini/antigravity/plugin_data/agy-shell/settings.json`，可在侧边栏 **Agy Shell** 面板实时开关。

## 目录结构

```text
agy-shell/
├── assets/logo.svg                    # 插件图标
├── lib/
│   ├── cdp-host.mjs                   # CDP 目标轮询、脚本注入与双向桥接
│   ├── client-runtime.js              # 前端注入生命周期与 DOM 监听运行时
│   ├── debug-launcher.mjs             # 调试端口检测与优雅重启
│   ├── devtools-bridge.mjs            # 浏览器视口与设备分辨率模拟（CDP）
│   ├── hot-reload.mjs                 # 两级热更新监听与后端入口预检
│   ├── native-browser-toolbar.mjs     # 浏览器地址栏设备分辨率悬浮面板
│   ├── native-sidebar-rail.mjs        # 48px 侧边栏图标轨与悬浮展开
│   ├── native-topbar-tabs.mjs         # 全屏统一顶栏与收起态镜像标签
│   ├── settings.mjs                   # 独立配置持久化存储
│   ├── updater.mjs                    # 面板内检查更新与一键 git pull --ff-only
│   └── web-ui.mjs                     # Sidecar 控制面板 HTTP 服务与页面
├── scripts/
│   ├── install.sh                     # 软链安装脚本
│   ├── uninstall.sh                   # 软链卸载脚本
│   └── launch-antigravity.sh          # 调试模式启动脚本
├── sidecars/shell/
│   ├── main.mjs                       # Sidecar 入口
│   └── sidecar.json                   # Sidecar 清单
├── tests/                             # Node 原生单元测试
├── plugin.json                        # Antigravity 插件清单
└── package.json
```

## 开发与测试

```bash
npm test
```

## 开源协议

[MIT](./LICENSE)
