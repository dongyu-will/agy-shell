(function () {
  const boot = globalThis.__agyShellBoot || {};
  const version = typeof boot.version === 'string' ? boot.version : '0.1.0';
  const bundleHash = typeof boot.bundleHash === 'string' ? boot.bundleHash : '';
  const initial = boot.settings && typeof boot.settings === 'object' ? boot.settings : {};

  const options = {
    enabled: initial.enabled !== false,
    sidebarHoverRail: initial.sidebarHoverRail !== false,
    topBarUnifiedTabs: initial.topBarUnifiedTabs !== false,
    browserToolbar: initial.browserToolbar !== false
  };

  const controller = new AbortController();
  let disposed = false;
  let observer = null;
  let routeTimer = null;
  let syncRaf = null;
  let bridgeSeq = 0;
  const bridgePending = new Map();

  const resolveBridge = (id, payload) => {
    const entry = bridgePending.get(id);
    if (!entry) return;
    bridgePending.delete(id);
    clearTimeout(entry.timer);
    entry.resolve(payload);
  };

  const callBridge = (action, params = {}) => {
    if (disposed) return Promise.resolve({ ok: false, error: 'Disposed' });
    const binding = globalThis.__agyShellBridge;
    if (typeof binding !== 'function') {
      return Promise.resolve({ ok: false, error: 'Bridge unavailable' });
    }
    const id = ++bridgeSeq;
    return new Promise(resolve => {
      const timer = setTimeout(() => {
        if (!bridgePending.has(id)) return;
        bridgePending.delete(id);
        resolve({ ok: false, error: 'Bridge timeout' });
      }, 10000);
      bridgePending.set(id, { resolve, timer });
      try {
        binding(JSON.stringify({ id, action, params }));
      } catch (err) {
        bridgePending.delete(id);
        clearTimeout(timer);
        resolve({ ok: false, error: err?.message || String(err) });
      }
    });
  };

  const getConversationId = () => {
    const pathname = String(globalThis.location?.pathname || '');
    const match = pathname.match(/^\/c\/([^/?#]+)/);
    if (match) return match[1];
    if (pathname === '/') {
      const search = String(globalThis.location?.search || '');
      return search ? `new:${search}` : 'new';
    }
    return '';
  };

  let lastConvId = getConversationId();

  const sidebarHoverRail = typeof createSidebarHoverRail === 'function'
    ? createSidebarHoverRail(document, {
        enabled: () => Boolean(!disposed && options.enabled && options.sidebarHoverRail),
        signal: controller.signal
      })
    : null;

  const topBarUnifiedTabs = typeof createTopBarUnifiedTabs === 'function'
    ? createTopBarUnifiedTabs(document, {
        enabled: () => Boolean(!disposed && options.enabled && options.topBarUnifiedTabs),
        signal: controller.signal
      })
    : null;

  const browserToolbar = typeof createBrowserToolbar === 'function'
    ? createBrowserToolbar(document, {
        enabled: () => Boolean(!disposed && options.enabled && options.browserToolbar),
        signal: controller.signal,
        callBridge
      })
    : null;

  const syncNow = () => {
    if (disposed) return;
    const nextConvId = getConversationId();
    if (nextConvId !== lastConvId) {
      lastConvId = nextConvId;
      try { topBarUnifiedTabs?.onConversationNavigate?.(nextConvId); } catch {}
    }
    try { sidebarHoverRail?.sync?.(); } catch {}
    try { topBarUnifiedTabs?.sync?.(); } catch {}
    try { browserToolbar?.sync?.(); } catch {}
  };

  const scheduleSync = () => {
    if (disposed || syncRaf !== null) return;
    if (typeof globalThis.requestAnimationFrame === 'function') {
      syncRaf = globalThis.requestAnimationFrame(() => {
        syncRaf = null;
        syncNow();
      });
    } else {
      syncNow();
    }
  };

  globalThis.addEventListener?.('popstate', scheduleSync, { signal: controller.signal });

  const IGNORED_MUTATION_SELECTOR = [
    '[data-main-content-body]',
    '[data-side-panel-body]',
    '[data-agy-browser-popover]',
    '[data-agy-browser-toolbar]',
    '[data-agy-topbar-conv-slot]',
    '[data-agy-topbar-tabs-slot]',
    '[role="navigation"]'
  ].join(', ');

  if (typeof globalThis.MutationObserver === 'function' && document.body) {
    const getTargetEl = target => (typeof target?.closest === 'function' ? target : target?.parentElement || null);
    observer = new globalThis.MutationObserver(mutations => {
      let relevant = false;
      for (const m of mutations) {
        const el = getTargetEl(m.target);
        const isSheet = Boolean(el?.classList?.contains?.('agy-sheet'));
        if (!isSheet && el?.closest?.(IGNORED_MUTATION_SELECTOR)) {
          continue;
        }
        relevant = true;
        break;
      }
      if (relevant) scheduleSync();
    });
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: [
        'data-sidebar-closed',
        'data-side-panel-maximized',
        'data-side-panel-docked',
        'data-active-tab-id',
        'data-active'
      ]
    });
  }

  routeTimer = setInterval(syncNow, 1000);

  const inspectDom = () => ({
    sidebarSplit: Boolean(document.querySelector?.('[data-testid="sidebar-split"]')),
    nav: Boolean(document.querySelector?.('[role="navigation"]')),
    mainHeader: Boolean(document.querySelector?.('[data-main-content-header]')),
    auxPaneSplit: Boolean(document.querySelector?.('[data-testid="aux-pane-split"]')),
    sheet: Boolean(document.querySelector?.('.agy-sheet')),
    browserUrlBar: Boolean(document.querySelector?.('[data-testid="browser-url-bar"]'))
  });

  const dispose = () => {
    if (disposed) return;
    disposed = true;
    for (const entry of bridgePending.values()) {
      clearTimeout(entry.timer);
      entry.resolve({ ok: false, error: 'Disposed' });
    }
    bridgePending.clear();
    if (syncRaf !== null && typeof globalThis.cancelAnimationFrame === 'function') {
      globalThis.cancelAnimationFrame(syncRaf);
      syncRaf = null;
    }
    if (routeTimer !== null) {
      clearInterval(routeTimer);
      routeTimer = null;
    }
    observer?.disconnect?.();
    observer = null;
    controller.abort();
    try { browserToolbar?.dispose?.(); } catch {}
    try { topBarUnifiedTabs?.dispose?.(); } catch {}
    try { sidebarHoverRail?.dispose?.(); } catch {}
    delete globalThis.__agyShell;
    delete globalThis.__agyShellBoot;
  };

  globalThis.__agyShell = {
    version,
    bundleHash,
    resolveBridge,
    getOptions() {
      return { ...options };
    },
    setOptions(patch) {
      if (!patch || typeof patch !== 'object') return { ...options };
      if (typeof patch.enabled === 'boolean') options.enabled = patch.enabled;
      if (typeof patch.sidebarHoverRail === 'boolean') options.sidebarHoverRail = patch.sidebarHoverRail;
      if (typeof patch.topBarUnifiedTabs === 'boolean') options.topBarUnifiedTabs = patch.topBarUnifiedTabs;
      if (typeof patch.browserToolbar === 'boolean') options.browserToolbar = patch.browserToolbar;
      syncNow();
      return { ...options };
    },
    sync() {
      syncNow();
    },
    status() {
      return {
        healthy: !disposed,
        version,
        bundleHash,
        options: { ...options },
        domChecks: inspectDom(),
        featureStates: {
          sidebarHoverRail: sidebarHoverRail?.mode || 'native',
          topBarUnifiedTabs: topBarUnifiedTabs?.mode || 'idle',
          browserToolbar: browserToolbar?.mode || 'idle'
        }
      };
    },
    dispose
  };

  syncNow();
})();
