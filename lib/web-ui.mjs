import { existsSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { homedir } from 'node:os';
import { join } from 'node:path';

function findPreloadJs(env = process.env, home = homedir()) {
  const candidates = [
    env.ANTIGRAVITY_APP_DATA_DIR && join(env.ANTIGRAVITY_APP_DATA_DIR, 'lib', 'node_modules', 'sidecar_sdk', 'preload.js'),
    join(home, '.gemini', 'antigravity', 'lib', 'node_modules', 'sidecar_sdk', 'preload.js')
  ].filter(Boolean);
  for (const p of candidates) {
    if (existsSync(p)) {
      try { return readFileSync(p, 'utf8'); } catch {}
    }
  }
  return '';
}

function readJsonBody(req, maxBytes = 65536) {
  return new Promise((resolve, reject) => {
    let raw = '';
    let settled = false;
    const finish = (err, value) => {
      if (settled) return;
      settled = true;
      if (err) reject(err);
      else resolve(value);
    };
    req.on('data', chunk => {
      if (settled) return;
      raw += chunk;
      if (raw.length > maxBytes) {
        finish(new Error('Request body too large'));
        req.destroy();
      }
    });
    req.on('end', () => {
      if (settled) return;
      if (!raw.trim()) {
        finish(null, {});
        return;
      }
      try { finish(null, JSON.parse(raw)); }
      catch { finish(new Error('Invalid JSON body')); }
    });
    req.on('error', err => finish(err));
  });
}

function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

export function renderAuxPaneHtml({ version = '0.1.0' } = {}) {
  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Agy Shell</title>
  <script src="/preload.js"></script>
  <style>
    :root { color-scheme: light dark; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 0;
      background: var(--background, #fafafa);
      color: var(--foreground, #1f2328);
      font: 13px/1.5 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    }
    .wrap { max-width: 560px; margin: 0 auto; padding: 16px; display: flex; flex-direction: column; gap: 12px; }
    .card {
      border: 1px solid var(--border, rgba(127, 127, 127, 0.22));
      border-radius: 10px;
      padding: 14px 16px;
      background: var(--card, var(--secondary, rgba(127, 127, 127, 0.06)));
    }
    .card-warn {
      border-color: color-mix(in srgb, #f59e0b 45%, var(--border, rgba(127, 127, 127, 0.25)));
      background: color-mix(in srgb, #f59e0b 7%, var(--card, rgba(127, 127, 127, 0.06)));
    }
    .head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
    .title { font-size: 15px; font-weight: 600; margin: 0; }
    .ver { font-size: 11px; color: var(--muted-foreground, #6b7280); }
    .badge {
      display: inline-flex; align-items: center; gap: 6px; flex-shrink: 0;
      font-size: 12px; font-weight: 500; padding: 3px 9px; border-radius: 999px;
      border: 1px solid var(--border, rgba(127, 127, 127, 0.25));
    }
    .dot { width: 7px; height: 7px; border-radius: 50%; background: #9ca3af; }
    .dot.ok { background: #22c55e; }
    .dot.warn { background: #f59e0b; }
    .dot.err { background: #ef4444; }
    .muted { color: var(--muted-foreground, #6b7280); font-size: 12px; margin: 6px 0 0; }
    .row {
      display: flex; align-items: flex-start; justify-content: space-between; gap: 12px;
      padding: 10px 0; border-top: 1px solid var(--border, rgba(127, 127, 127, 0.16));
    }
    .row:first-of-type { border-top: none; padding-top: 2px; }
    .row:last-of-type { padding-bottom: 2px; }
    .row-title { font-weight: 500; font-size: 13px; }
    .row-desc { font-size: 12px; color: var(--muted-foreground, #6b7280); margin-top: 2px; }
    .switch { position: relative; display: inline-block; width: 38px; height: 22px; flex-shrink: 0; margin-top: 2px; }
    .switch input { opacity: 0; width: 0; height: 0; }
    .slider {
      position: absolute; inset: 0; border-radius: 999px; cursor: pointer;
      background: var(--muted, rgba(127, 127, 127, 0.32)); transition: background 0.16s;
    }
    .slider::before {
      content: ""; position: absolute; left: 3px; top: 3px; width: 16px; height: 16px;
      border-radius: 50%; background: #fff; transition: transform 0.16s;
      box-shadow: 0 1px 2px rgba(0, 0, 0, 0.22);
    }
    .switch input:checked + .slider { background: var(--primary, #3b82f6); }
    .switch input:checked + .slider::before { transform: translateX(16px); }
    .switch input:disabled + .slider { opacity: 0.45; cursor: not-allowed; }
    .actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    button {
      border: 1px solid var(--border, rgba(127, 127, 127, 0.3));
      background: var(--secondary, rgba(127, 127, 127, 0.1));
      color: inherit; border-radius: 7px; padding: 6px 12px; font-size: 12px;
      cursor: pointer; font-weight: 500;
    }
    button:hover { background: var(--accent, rgba(127, 127, 127, 0.2)); }
    button:disabled { opacity: 0.5; cursor: wait; }
    button.btn-primary {
      background: var(--primary, #3b82f6); color: #fff;
      border-color: transparent;
    }
    button.btn-primary:hover { filter: brightness(1.08); background: var(--primary, #3b82f6); }
    button.btn-danger {
      background: #dc2626; color: #fff; border-color: transparent;
    }
    button.btn-danger:hover { filter: brightness(1.08); background: #dc2626; }
    .diag { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11px; margin-top: 8px; opacity: 0.88; word-break: break-all; display: flex; flex-direction: column; gap: 6px; }
    .pills { display: flex; flex-wrap: wrap; gap: 5px; }
    .pill {
      display: inline-flex; align-items: center; gap: 4px;
      padding: 2px 7px; border-radius: 6px; font-size: 11px;
      border: 1px solid var(--border, rgba(127, 127, 127, 0.2));
      background: rgba(127, 127, 127, 0.08);
    }
    .pill.ok { border-color: rgba(34, 197, 94, 0.35); color: #16a34a; }
    @media (prefers-color-scheme: dark) { .pill.ok { color: #4ade80; } }
    .cmd-box {
      display: flex; align-items: center; justify-content: space-between; gap: 8px;
      margin-top: 8px; padding: 6px 8px; border-radius: 7px;
      border: 1px solid var(--border, rgba(127, 127, 127, 0.22));
      background: rgba(127, 127, 127, 0.08);
    }
    .cmd-text {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 11px; word-break: break-all; user-select: all;
    }
    .hidden { display: none !important; }
  </style>
</head>
<body>
  <div class="wrap">
    <div class="card">
      <div class="head">
        <div>
          <h1 class="title">Agy Shell <span class="ver">v${escapeHtml(version)}</span></h1>
          <p class="muted">Antigravity 原生界面增强插件</p>
        </div>
        <span class="badge"><span id="dot" class="dot"></span><span id="statusText">检测中…</span></span>
      </div>
      <div id="diag" class="diag"></div>
    </div>

    <div id="recovery-card" class="card card-warn hidden">
      <div class="row-title">需要开启 Antigravity 调试端口</div>
      <p class="muted" id="recovery-desc">原生界面注入依赖 <code>--remote-debugging-port=0</code>，请以调试模式启动或重启 Antigravity。</p>
      <div class="actions" style="margin-top:10px;">
        <button id="btn-relaunch" type="button" class="btn-primary hidden">以调试模式重启 Antigravity</button>
      </div>
      <div class="cmd-box">
        <code id="manual-cmd" class="cmd-text"></code>
        <button id="btn-copy-cmd" type="button" style="flex-shrink:0;padding:4px 9px;">复制命令</button>
      </div>
    </div>

    <div class="card">
      <div class="row">
        <div>
          <div class="row-title">启用 Agy Shell 总开关</div>
          <div class="row-desc">关闭后立即清理注入的样式与 DOM 节点，恢复 Antigravity 原始界面。</div>
        </div>
        <label class="switch"><input type="checkbox" id="opt-enabled" /><span class="slider"></span></label>
      </div>
      <div class="row">
        <div>
          <div class="row-title">侧边栏折叠 48px 图标轨与悬浮展开</div>
          <div class="row-desc">折叠左侧边栏时保留 48px 窄图标轨，鼠标悬停即以浮层展开完整侧栏。</div>
        </div>
        <label class="switch"><input type="checkbox" id="opt-rail" /><span class="slider"></span></label>
      </div>
      <div class="row">
        <div>
          <div class="row-title">全屏侧边栏顶栏统一标签页</div>
          <div class="row-desc">右侧边栏最大化时在顶栏显示主对话与文件/审查/终端等统一切换标签。</div>
        </div>
        <label class="switch"><input type="checkbox" id="opt-topbar" /><span class="slider"></span></label>
      </div>
      <div class="row">
        <div>
          <div class="row-title">内置浏览器顶栏设备分辨率切换</div>
          <div class="row-desc">在内置浏览器地址栏右侧直接显示手机/平板/桌面分辨率与横竖屏切换入口。</div>
        </div>
        <label class="switch"><input type="checkbox" id="opt-browser-toolbar" /><span class="slider"></span></label>
      </div>
    </div>

    <div class="card">
      <div class="actions">
        <button id="btn-reinject" type="button">重新注入并刷新状态</button>
        <button id="btn-check-update" type="button">检查更新</button>
        <button id="btn-apply-update" type="button" class="btn-primary hidden">立即更新</button>
        <span id="msg" class="muted" style="margin:0;"></span>
      </div>
      <div id="update-info" class="muted hidden"></div>
    </div>
  </div>
  <script>
    (function () {
      function getToken() {
        var cfg = window.__ANTIGRAVITY_SIDECAR_CONFIG__;
        if (cfg && typeof cfg.token === 'string' && cfg.token) return cfg.token;
        var q = window.__ANTIGRAVITY_SIDECAR_SEARCH__ || window.location.search || '';
        if (q && q[0] !== '?') q = '?' + q;
        return new URLSearchParams(q).get('token') || '';
      }
      function apiHeaders() {
        var t = getToken();
        var h = { 'Content-Type': 'application/json' };
        if (t) h['x-sidecar-token'] = t;
        return h;
      }
      async function copyText(text) {
        if (!text) return false;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(text);
          return true;
        }
        var ta = document.createElement('textarea');
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
        return true;
      }
      var elDot = document.getElementById('dot');
      var elStatus = document.getElementById('statusText');
      var elDiag = document.getElementById('diag');
      var elRecovery = document.getElementById('recovery-card');
      var elRecoveryDesc = document.getElementById('recovery-desc');
      var elBtnRelaunch = document.getElementById('btn-relaunch');
      var elManualCmd = document.getElementById('manual-cmd');
      var elBtnCopy = document.getElementById('btn-copy-cmd');
      var elEnabled = document.getElementById('opt-enabled');
      var elRail = document.getElementById('opt-rail');
      var elTopbar = document.getElementById('opt-topbar');
      var elBrowserToolbar = document.getElementById('opt-browser-toolbar');
      var elBtn = document.getElementById('btn-reinject');
      var elBtnCheckUpdate = document.getElementById('btn-check-update');
      var elBtnApplyUpdate = document.getElementById('btn-apply-update');
      var elUpdateInfo = document.getElementById('update-info');
      var elMsg = document.getElementById('msg');
      var msgTimer = null;
      var confirmResetTimer = null;
      var relaunchArmed = false;

      function showMsg(text) {
        if (msgTimer) { clearTimeout(msgTimer); msgTimer = null; }
        elMsg.textContent = text || '';
        if (text) {
          msgTimer = setTimeout(function () {
            elMsg.textContent = '';
            msgTimer = null;
          }, 2500);
        }
      }

      function resetRelaunchConfirm() {
        relaunchArmed = false;
        if (confirmResetTimer) { clearTimeout(confirmResetTimer); confirmResetTimer = null; }
        elBtnRelaunch.textContent = '以调试模式重启 Antigravity';
        elBtnRelaunch.className = 'btn-primary';
      }

      function makePill(text, ok) {
        var span = document.createElement('span');
        span.className = ok ? 'pill ok' : 'pill';
        span.textContent = text;
        return span;
      }

      function renderUpdateInfo(u) {
        if (!u) {
          elUpdateInfo.textContent = '';
          elUpdateInfo.classList.add('hidden');
          elBtnApplyUpdate.classList.add('hidden');
          return;
        }
        var lines = [];
        if (u.message) lines.push(u.message);
        if (u.commits && u.commits.length) {
          lines.push(u.commits.slice(0, 3).map(function (c) { return c.sha + ' ' + c.subject; }).join(' · '));
        }
        elUpdateInfo.textContent = lines.join(' — ');
        elUpdateInfo.classList.toggle('hidden', !lines.length);
        elBtnApplyUpdate.classList.toggle('hidden', !(u.hasUpdate && u.canUpdate));
      }

      function applyState(data) {
        if (!data) return;
        var s = data.settings || {};
        var h = data.health || {};
        var launch = data.launch || {};
        elEnabled.checked = s.enabled !== false;
        elRail.checked = s.sidebarHoverRail !== false;
        elTopbar.checked = s.topBarUnifiedTabs !== false;
        elBrowserToolbar.checked = s.browserToolbar !== false;
        elRail.disabled = !elEnabled.checked;
        elTopbar.disabled = !elEnabled.checked;
        elBrowserToolbar.disabled = !elEnabled.checked;

        var connState = h.connectionState || (h.connected ? 'connected' : 'port-missing');
        if (connState === 'connected') {
          if (s.enabled === false) {
            elDot.className = 'dot warn';
            elStatus.textContent = '已暂停 (' + (h.windowCount || 0) + ' 窗口)';
          } else {
            elDot.className = 'dot ok';
            elStatus.textContent = '运行正常 (' + (h.windowCount || 0) + ' 窗口)';
          }
        } else if (connState === 'waiting-window') {
          elDot.className = 'dot warn';
          elStatus.textContent = '等待主窗口';
        } else if (connState === 'port-missing' || connState === 'port-stale') {
          elDot.className = 'dot err';
          elStatus.textContent = '未开启调试端口';
        } else {
          elDot.className = 'dot err';
          elStatus.textContent = '连接异常';
        }

        var needsRecovery = connState === 'port-missing' || connState === 'port-stale';
        if (needsRecovery) {
          elRecovery.classList.remove('hidden');
          elRecoveryDesc.textContent = connState === 'port-stale'
            ? '检测到残留的 DevToolsActivePort，当前调试端口不可达，请以调试模式重启 Antigravity。'
            : '原生界面注入依赖 --remote-debugging-port=0，当前未检测到活动调试端口。';
          elManualCmd.textContent = launch.manualCommand || 'open -a Antigravity --args --remote-debugging-port=0';
          if (launch.canRelaunch) {
            elBtnRelaunch.classList.remove('hidden');
            elBtnRelaunch.disabled = Boolean(launch.relaunchInProgress);
          } else {
            elBtnRelaunch.classList.add('hidden');
          }
        } else {
          elRecovery.classList.add('hidden');
          resetRelaunchConfirm();
        }

        elDiag.textContent = '';
        var summary = [];
        if (h.debugPort) summary.push('CDP :' + h.debugPort);
        if (h.bundleHash) summary.push('hash ' + h.bundleHash);
        if (h.windows && h.windows.length) {
          summary.push('窗口: ' + h.windows.map(function (w) { return w.title || w.id; }).join(', '));
        }
        if (summary.length) {
          var line = document.createElement('div');
          line.textContent = summary.join(' | ');
          elDiag.appendChild(line);
        }

        if (h.featureStates || h.domChecks) {
          var pills = document.createElement('div');
          pills.className = 'pills';
          if (h.featureStates) {
            var railMode = h.featureStates.sidebarHoverRail || 'native';
            var tabMode = h.featureStates.topBarUnifiedTabs || 'idle';
            var btMode = h.featureStates.browserToolbar || 'idle';
            pills.appendChild(makePill('图标轨: ' + railMode, railMode === 'collapsed' || railMode === 'floating'));
            pills.appendChild(makePill('顶栏标签: ' + tabMode, tabMode === 'maximized' || tabMode === 'conversation'));
            pills.appendChild(makePill('浏览器顶栏: ' + btMode, btMode === 'mounted' || btMode === 'emulating'));
          }
          if (h.domChecks) {
            Object.keys(h.domChecks).forEach(function (k) {
              pills.appendChild(makePill(k, Boolean(h.domChecks[k])));
            });
          }
          elDiag.appendChild(pills);
        }

        if (h.lastError) {
          var errLine = document.createElement('div');
          errLine.textContent = '状态提示: ' + h.lastError;
          elDiag.appendChild(errLine);
        }

        if (data.update !== undefined) {
          renderUpdateInfo(data.update);
        }
      }

      async function refresh() {
        try {
          var res = await fetch('/api/status', { headers: apiHeaders() });
          if (res.ok) applyState(await res.json());
        } catch {}
      }

      async function patchSettings(patch) {
        elMsg.textContent = '保存中…';
        try {
          var res = await fetch('/api/settings', {
            method: 'POST',
            headers: apiHeaders(),
            body: JSON.stringify(patch)
          });
          if (res.ok) {
            applyState(await res.json());
            showMsg('已即时生效');
          } else {
            showMsg('保存失败 (' + res.status + ')');
          }
        } catch (err) {
          showMsg('保存失败: ' + err.message);
        }
      }

      elEnabled.addEventListener('change', function () { patchSettings({ enabled: elEnabled.checked }); });
      elRail.addEventListener('change', function () { patchSettings({ sidebarHoverRail: elRail.checked }); });
      elTopbar.addEventListener('change', function () { patchSettings({ topBarUnifiedTabs: elTopbar.checked }); });
      elBrowserToolbar.addEventListener('change', function () { patchSettings({ browserToolbar: elBrowserToolbar.checked }); });

      elBtnRelaunch.addEventListener('click', async function () {
        if (!relaunchArmed) {
          relaunchArmed = true;
          elBtnRelaunch.textContent = '确认立即重启 Antigravity';
          elBtnRelaunch.className = 'btn-danger';
          confirmResetTimer = setTimeout(resetRelaunchConfirm, 5000);
          return;
        }
        resetRelaunchConfirm();
        elBtnRelaunch.disabled = true;
        showMsg('正在调度重启…');
        try {
          var res = await fetch('/api/relaunch', { method: 'POST', headers: apiHeaders(), body: '{}' });
          var data = await res.json().catch(function () { return {}; });
          if (res.ok) {
            applyState(data);
            showMsg((data.relaunch && data.relaunch.message) || '已调度重启');
          } else {
            showMsg(data.error || ('重启失败 (' + res.status + ')'));
          }
        } catch (err) {
          showMsg('重启失败: ' + err.message);
        } finally {
          elBtnRelaunch.disabled = false;
        }
      });

      elBtnCopy.addEventListener('click', async function () {
        var cmd = elManualCmd.textContent || '';
        if (!cmd) return;
        try {
          await copyText(cmd);
          elBtnCopy.textContent = '已复制';
          setTimeout(function () { elBtnCopy.textContent = '复制命令'; }, 2000);
        } catch {
          showMsg('复制失败，请手动复制');
        }
      });

      elBtn.addEventListener('click', async function () {
        elBtn.disabled = true;
        elMsg.textContent = '正在重新注入…';
        try {
          var res = await fetch('/api/reinject', { method: 'POST', headers: apiHeaders(), body: '{}' });
          if (res.ok) {
            applyState(await res.json());
            showMsg('已重新注入');
          } else {
            showMsg('操作失败 (' + res.status + ')');
          }
        } catch (err) {
          showMsg('操作失败: ' + err.message);
        } finally {
          elBtn.disabled = false;
        }
      });

      elBtnCheckUpdate.addEventListener('click', async function () {
        elBtnCheckUpdate.disabled = true;
        elBtnApplyUpdate.disabled = true;
        showMsg('检查更新中…');
        try {
          var res = await fetch('/api/update/check', { method: 'POST', headers: apiHeaders(), body: '{}' });
          var data = await res.json().catch(function () { return {}; });
          if (res.ok) {
            applyState(data);
            showMsg((data.update && data.update.message) || '检查完成');
          } else {
            showMsg(data.error || ('检查失败 (' + res.status + ')'));
          }
        } catch (err) {
          showMsg('检查失败: ' + err.message);
        } finally {
          elBtnCheckUpdate.disabled = false;
          elBtnApplyUpdate.disabled = false;
        }
      });

      elBtnApplyUpdate.addEventListener('click', async function () {
        elBtnCheckUpdate.disabled = true;
        elBtnApplyUpdate.disabled = true;
        showMsg('正在拉取更新…');
        try {
          var res = await fetch('/api/update/apply', { method: 'POST', headers: apiHeaders(), body: '{}' });
          var data = await res.json().catch(function () { return {}; });
          if (res.ok) {
            applyState(data);
            showMsg((data.update && data.update.message) || '更新完成');
          } else {
            showMsg(data.error || ('更新失败 (' + res.status + ')'));
          }
        } catch (err) {
          showMsg('更新失败: ' + err.message);
        } finally {
          elBtnCheckUpdate.disabled = false;
          elBtnApplyUpdate.disabled = false;
        }
      });

      void refresh();
      setInterval(refresh, 3000);
    })();
  </script>
</body>
</html>`;
}

/**
 * Start the sidecar auxiliary pane HTTP server on 127.0.0.1.
 */
export function startSidecarWebUi({
  port = Number(process.env.ANTIGRAVITY_SIDECAR_WEB_PORT || 0),
  token = process.env.ANTIGRAVITY_SIDECAR_UI_TOKEN || '',
  version = '0.1.0',
  getState,
  onSettingsChange,
  onReinject,
  onRelaunch,
  onUpdateCheck,
  onUpdateApply,
  env = process.env
} = {}) {
  if (!Number.isInteger(port) || port < 0 || port > 65535) {
    return Promise.resolve(async () => {});
  }
  const preloadJs = findPreloadJs(env);
  const cleanToken = typeof token === 'string' ? token.trim() : '';

  const authorized = (req, url) => {
    if (!cleanToken) return true;
    const rawHeader = req.headers['x-sidecar-token'];
    const provided = String((Array.isArray(rawHeader) ? rawHeader[0] : rawHeader) || url.searchParams.get('token') || '');
    return provided === cleanToken;
  };

  const server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url || '/', 'http://127.0.0.1');

      if (req.method === 'GET' && url.pathname === '/preload.js') {
        res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8' });
        res.end(preloadJs);
        return;
      }

      if (req.method === 'GET' && url.pathname === '/') {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(renderAuxPaneHtml({ version }));
        return;
      }

      if (url.pathname.startsWith('/api/')) {
        if (!authorized(req, url)) {
          res.writeHead(401, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ error: 'unauthorized' }));
          return;
        }

        if (req.method === 'GET' && url.pathname === '/api/status') {
          const state = (await getState?.()) || {};
          res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ version, ...state }));
          return;
        }

        if (req.method === 'POST' && url.pathname === '/api/settings') {
          try {
            const body = await readJsonBody(req);
            const patch = {};
            for (const key of ['enabled', 'sidebarHoverRail', 'topBarUnifiedTabs', 'browserToolbar']) {
              if (key in body) {
                if (typeof body[key] !== 'boolean') {
                  res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
                  res.end(JSON.stringify({ error: `invalid boolean for ${key}` }));
                  return;
                }
                patch[key] = body[key];
              }
            }
            const state = await onSettingsChange?.(patch);
            res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ version, ...state }));
          } catch (err) {
            res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ error: err.message }));
          }
          return;
        }

        if (req.method === 'POST' && url.pathname === '/api/reinject') {
          try {
            await onReinject?.();
            const state = (await getState?.()) || {};
            res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ version, ...state }));
          } catch (err) {
            res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ error: err.message }));
          }
          return;
        }

        if (req.method === 'POST' && url.pathname === '/api/relaunch') {
          if (typeof onRelaunch !== 'function') {
            res.writeHead(501, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ error: 'relaunch not supported' }));
            return;
          }
          try {
            const relaunch = await onRelaunch();
            const state = (await getState?.()) || {};
            res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ version, relaunch, ...state }));
          } catch (err) {
            res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ error: err.message }));
          }
          return;
        }

        if (req.method === 'POST' && url.pathname === '/api/update/check') {
          if (typeof onUpdateCheck !== 'function') {
            res.writeHead(501, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ error: 'update check not supported' }));
            return;
          }
          try {
            const update = await onUpdateCheck();
            const state = (await getState?.()) || {};
            res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ version, update, ...state }));
          } catch (err) {
            res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ error: err.message }));
          }
          return;
        }

        if (req.method === 'POST' && url.pathname === '/api/update/apply') {
          if (typeof onUpdateApply !== 'function') {
            res.writeHead(501, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ error: 'update apply not supported' }));
            return;
          }
          try {
            const update = await onUpdateApply();
            const state = (await getState?.()) || {};
            res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ version, update, ...state }));
          } catch (err) {
            res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ error: err.message }));
          }
          return;
        }
      }

      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not found');
    } catch (err) {
      if (!res.headersSent) {
        res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ error: err?.message || 'Internal server error' }));
      } else {
        res.end();
      }
    }
  });

  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, '127.0.0.1', () => {
      const addr = server.address();
      const close = () => new Promise(done => {
        let settled = false;
        const finish = () => {
          if (settled) return;
          settled = true;
          clearTimeout(allTimer);
          clearTimeout(fallbackTimer);
          done();
        };
        const allTimer = setTimeout(() => {
          server.closeAllConnections?.();
        }, 200);
        allTimer.unref?.();
        const fallbackTimer = setTimeout(finish, 500);
        fallbackTimer.unref?.();
        server.close(finish);
        server.closeIdleConnections?.();
      });
      close.port = addr.port;
      close.origin = `http://127.0.0.1:${addr.port}`;
      resolve(close);
    });
  });
}
