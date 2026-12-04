<div align="center">
  <img src="assets/logo.svg" width="72" alt="Agy Shell" />
  <h1>Agy Shell</h1>
  <p>Zero-dependency native workspace shell enhancements for <strong>Antigravity</strong>.</p>
  <p>
    <strong>English</strong> | <a href="./README.zh-CN.md">简体中文</a>
  </p>
  <p>
    <img src="https://img.shields.io/badge/node-%3E%3D22.0.0-brightgreen?style=flat-square" alt="Node >= 22" />
    <img src="https://img.shields.io/badge/dependencies-0-blue?style=flat-square" alt="Zero Dependencies" />
    <img src="https://img.shields.io/badge/license-MIT-green?style=flat-square" alt="MIT License" />
  </p>
</div>

---

**Agy Shell** is a lightweight, self-contained Antigravity plugin that polishes the native workspace shell—sidebar rail, top-bar tabs, and built-in browser viewport controls—without bloating the interface or duplicating native features.

## Features

1. **Collapsed 48px Sidebar Icon Rail & Hover Flyout** (`lib/native-sidebar-rail.mjs`)
   - Keeps a compact 48px icon rail when the left sidebar is collapsed instead of hiding it completely.
   - Automatically expands the full sidebar as a floating overlay on hover, keyboard focus, or drag-enter without squeezing the main conversation pane.
   - Respects active popups/menus, focused inputs, close cooldowns, and native browser occlusion layers (`data-browser-occluder`).

2. **Unified Top-Bar Tabs for Maximized & Collapsed Side Panel** (`lib/native-topbar-tabs.mjs`)
   - When the right auxiliary panel is maximized, displays the active **Main Chat** alongside native side-panel tabs (Files, Review, Terminal, Browser, etc.) in a unified top bar for one-click switching.
   - Clicking an overview row or opening a new tab from the main chat view automatically switches back to the corresponding auxiliary panel.
   - When the auxiliary panel is collapsed, mirrors opened auxiliary tabs inline in the main chat top bar—click any tab to maximize and jump straight to it.

3. **Built-In Browser Device Resolution & Orientation Switcher** (`lib/native-browser-toolbar.mjs`, `lib/devtools-bridge.mjs`)
   - Adds a single minimalist icon button to the right of the built-in browser URL bar (`[data-testid="browser-url-bar"]`).
   - Opens a lightweight popover (`data-browser-occluder="true"`) supporting Mobile / Tablet / Desktop presets, custom width × height, portrait/landscape orientation toggle, and viewport reset.

4. **Debug-Port Recovery & Control Panel** (`lib/debug-launcher.mjs`, `lib/web-ui.mjs`, `lib/updater.mjs`)
   - Provides a side-panel **Agy Shell** view to toggle each enhancement live, inspect CDP injection & DOM anchor health, re-inject on demand, and check/apply updates (`git pull --ff-only` with automatic hot reload).
   - If Antigravity was launched without `--remote-debugging-port=0`, offers a two-step confirmed relaunch button and copyable manual launch command.

## Requirements

- **Antigravity** desktop app
- **Node.js** `>= 22.0.0` (built-in `WebSocket` and `node:test`)
- Remote debugging port enabled on Antigravity (`--remote-debugging-port=0`)

## Installation & Uninstallation

```bash
# 1. Clone the repository
git clone https://github.com/dongyu-will/agy-shell.git
cd agy-shell

# 2. Install plugin (creates ~/.gemini/config/plugins/agy-shell symlink)
bash scripts/install.sh

# Overwrite an existing non-symlink directory with automatic backup
bash scripts/install.sh --force

# Uninstall plugin (preserves settings in ~/.gemini/antigravity/plugin_data/agy-shell)
bash scripts/uninstall.sh
```

## Launching Antigravity in Debug Mode

Native UI injection connects to Antigravity via `DevToolsActivePort`, which requires `--remote-debugging-port=0`:

```bash
# Built-in launcher (gracefully restarts Antigravity if already running without the flag)
npm run launch
```

Manual launch on macOS:

```bash
open -a Antigravity --args --remote-debugging-port=0
```

## Architecture & Hot Reload

- **Sidecar Hosting**: Managed by Antigravity's native sidecar runner via `sidecars/shell/main.mjs` (`restart_policy: "always"`).
- **CDP Injection**: Attaches to Antigravity hub windows via `DevToolsActivePort` under an isolated `globalThis.__agyShell` namespace with live settings push and clean `dispose()`.
- **Two-Tier Automatic Hot Reload**: Watches `lib/` and `sidecars/shell/`—changes to client-injected modules (`lib/native-*.mjs`, `lib/client-runtime.js`) re-inject in-place without restarting; backend changes run ESM import/syntax preflight validation (`validateBackendEntry`) before gracefully restarting the sidecar while preserving the live UI (`AGY_SHELL_HOT_RELOAD=0` to disable).
- **Persistent Configuration**: Stored at `~/.gemini/antigravity/plugin_data/agy-shell/settings.json` and editable live in the **Agy Shell** side panel.

## Project Structure

```text
agy-shell/
├── assets/logo.svg                    # Plugin icon
├── lib/
│   ├── cdp-host.mjs                   # CDP target polling, injection & bridge binding
│   ├── client-runtime.js              # Injected lifecycle & MutationObserver runtime
│   ├── debug-launcher.mjs             # --remote-debugging-port detection & relaunch
│   ├── devtools-bridge.mjs            # Browser viewport & device emulation via CDP
│   ├── hot-reload.mjs                 # Two-tier watcher & backend entry validation
│   ├── native-browser-toolbar.mjs     # URL-bar device resolution popover
│   ├── native-sidebar-rail.mjs        # 48px collapsed rail & hover flyout
│   ├── native-topbar-tabs.mjs         # Unified & mirrored top-bar tabs
│   ├── settings.mjs                   # Persistent JSON settings store
│   ├── updater.mjs                    # In-panel Git update checker & fast-forward pull
│   └── web-ui.mjs                     # Sidecar control panel HTTP server & UI
├── scripts/
│   ├── install.sh                     # Symlink installer
│   ├── uninstall.sh                   # Symlink uninstaller
│   └── launch-antigravity.sh          # Debug-mode launcher helper
├── sidecars/shell/
│   ├── main.mjs                       # Sidecar entry point
│   └── sidecar.json                   # Sidecar manifest
├── tests/                             # Node built-in test suite
├── plugin.json                        # Antigravity plugin manifest
└── package.json
```

## Development & Testing

```bash
npm test
```

## License

[MIT](./LICENSE)
