// Collapsed sidebar 48px Icon Rail & hover floating overlay for Antigravity.

export const SIDEBAR_RAIL_WIDTH = 48;
export const SIDEBAR_RAIL_DEFAULT_FLYOUT_WIDTH = 256;
const MIN_FLYOUT_WIDTH = 200;
const MAX_FLYOUT_WIDTH = 480;
const OPEN_DELAY_MS = 50;
const CLOSE_DELAY_MS = 180;
const COLLAPSE_COOLDOWN_MS = 350;
const STYLE_ATTR = 'data-agy-sidebar-rail-style';
const HTML_ATTR = 'data-agy-sidebar-rail';

const SIDEBAR_NAV_SELECTOR = '[role="navigation"][aria-label="Sidebar"]';
const PORTALED_POPUP_SELECTOR = [
  '[role="menu"]',
  '[role="listbox"]',
  '[role="dialog"]',
  '[data-radix-popper-content-wrapper]',
  '[data-base-ui-portal] [role="menu"]',
  '[data-base-ui-portal] [role="listbox"]',
  '[data-base-ui-portal] [role="dialog"]'
].join(', ');

function clampFlyoutWidth(width) {
  if (!Number.isFinite(width) || width <= 0) return SIDEBAR_RAIL_DEFAULT_FLYOUT_WIDTH;
  return Math.max(MIN_FLYOUT_WIDTH, Math.min(MAX_FLYOUT_WIDTH, Math.round(width)));
}

function querySidebarElements(doc) {
  if (!doc?.querySelector) return { split: null, slot: null, inner: null, sheet: null, nav: null };
  const split = doc.querySelector('[data-testid="sidebar-split"]');
  const slot = split?.firstElementChild || null;
  const inner = slot?.firstElementChild || null;
  const sheet = split?.querySelector?.('.agy-sheet') || doc.querySelector('.agy-sheet') || null;
  const nav = slot?.querySelector?.(SIDEBAR_NAV_SELECTOR)
    || slot?.querySelector?.('[data-testid="sidebar-navigation-items"]')?.closest?.('[role="navigation"], .bg-sidebar')
    || slot?.querySelector?.('[role="navigation"]')
    || null;
  return { split, slot, inner, sheet, nav };
}

function isSidebarNativelyCollapsed(slot, sheet) {
  if (!slot) return false;
  if (sheet?.getAttribute?.('data-sidebar-closed') === 'true') return true;
  return slot.style?.width === '0px' && slot.style?.visibility === 'hidden';
}

function isElementVisible(doc, el) {
  if (!el || !el.isConnected) return false;
  const win = doc?.defaultView;
  if (typeof win?.getComputedStyle === 'function') {
    const cs = win.getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || cs.opacity === '0') return false;
  }
  if (typeof el.getBoundingClientRect === 'function') {
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  }
  return true;
}

export function isSidebarHoverRailLocked(doc, nav) {
  if (!doc) return false;
  const active = doc.activeElement;
  if (active && nav?.contains?.(active) && active.matches?.('input, textarea, [contenteditable="true"]')) {
    return true;
  }
  if (nav?.querySelectorAll) {
    const expandedTriggers = nav.querySelectorAll('[aria-haspopup][aria-expanded="true"]');
    for (const trigger of expandedTriggers) {
      if (trigger?.getAttribute?.('data-testid') === 'project-header') continue;
      if (trigger?.isConnected) return true;
    }
  }
  if (doc.querySelectorAll) {
    const popups = doc.querySelectorAll(PORTALED_POPUP_SELECTOR);
    for (const popup of popups) {
      if (popup && (!nav || !nav.contains(popup)) && isElementVisible(doc, popup)) {
        return true;
      }
    }
  }
  return false;
}

function buildRailStylesheet() {
  return `
    html[${HTML_ATTR}] [data-testid="sidebar-split"] > :first-child {
      width: var(--agy-rail-width, ${SIDEBAR_RAIL_WIDTH}px) !important;
      min-width: var(--agy-rail-width, ${SIDEBAR_RAIL_WIDTH}px) !important;
      overflow: visible !important;
      visibility: visible !important;
      background: var(--shell-canvas, var(--sidebar, var(--background))) !important;
      z-index: 48 !important;
    }
    html[${HTML_ATTR}] .agy-layout-vars {
      --sidebar-width: var(--agy-rail-width, ${SIDEBAR_RAIL_WIDTH}px) !important;
    }
    html[${HTML_ATTR}] .agy-sheet[data-sidebar-closed] [data-main-content-body],
    html[${HTML_ATTR}] .agy-sheet[data-sidebar-closed] [data-main-content-body] .agy-layout-vars,
    html[${HTML_ATTR}] .agy-sheet[data-sidebar-closed][data-side-panel-maximized] [data-side-panel-body],
    html[${HTML_ATTR}] .agy-sheet[data-sidebar-closed][data-side-panel-maximized] [data-side-panel-body] .agy-layout-vars {
      --card-gap-left: 0px !important;
    }
    html[${HTML_ATTR}] .agy-sheet[data-sheet-inset][data-sidebar-closed] .agy-floating-composer-host {
      left: 0px !important;
    }
    html[${HTML_ATTR}] [data-testid="sidebar-split"] > :first-child [role="navigation"] {
      position: relative !important;
      width: var(--agy-rail-flyout-width, ${SIDEBAR_RAIL_DEFAULT_FLYOUT_WIDTH}px) !important;
      min-width: var(--agy-rail-flyout-width, ${SIDEBAR_RAIL_DEFAULT_FLYOUT_WIDTH}px) !important;
      contain: layout style;
      padding-bottom: calc(var(--card-gap, 8px) + 8px) !important;
    }
    html[${HTML_ATTR}] [data-testid="sidebar-split"] > :first-child [role="navigation"] > :first-child {
      pointer-events: none !important;
      background: transparent !important;
      -webkit-app-region: no-drag !important;
      app-region: no-drag !important;
    }
    html[${HTML_ATTR}] [data-testid="sidebar-split"] > :first-child [role="navigation"] > :nth-child(2) {
      padding-top: 6px;
    }

    /* Collapsed 48px Icon Rail */
    html[${HTML_ATTR}="collapsed"] [data-testid="sidebar-split"] > :first-child > :first-child {
      width: var(--agy-rail-width, ${SIDEBAR_RAIL_WIDTH}px) !important;
      left: 0 !important;
      top: 0 !important;
      height: 100% !important;
      overflow: hidden !important;
      visibility: visible !important;
      pointer-events: auto !important;
      z-index: 48 !important;
    }
    html[${HTML_ATTR}="collapsed"] [data-testid="sidebar-split"] > :first-child [data-testid="sidebar-navigation-items"] :is(a, button) {
      position: relative !important;
      flex-grow: 0 !important;
      gap: 0 !important;
      width: 32px !important;
      min-width: 32px !important;
      max-width: 32px !important;
      padding-inline: 8px !important;
      overflow: hidden !important;
    }
    html[${HTML_ATTR}="collapsed"] [data-testid="sidebar-split"] > :first-child [data-testid="sidebar-navigation-items"] :is(a, button) > span.truncate {
      opacity: 0 !important;
      width: 0 !important;
      max-width: 0 !important;
      overflow: hidden !important;
      pointer-events: none !important;
    }
    html[${HTML_ATTR}="collapsed"] [data-testid="sidebar-split"] > :first-child [role="navigation"] > .overflow-y-auto {
      opacity: 0 !important;
      pointer-events: none !important;
      overflow: hidden !important;
    }
    html[${HTML_ATTR}="collapsed"] [data-testid="sidebar-split"] > :first-child [data-testid="settings-button"] {
      flex-grow: 0 !important;
      gap: 0 !important;
      width: 32px !important;
      min-width: 32px !important;
      max-width: 32px !important;
      padding-inline: 8px !important;
      overflow: hidden !important;
    }
    html[${HTML_ATTR}="collapsed"] [data-testid="sidebar-split"] > :first-child [data-testid="settings-button"] > span.truncate {
      opacity: 0 !important;
      width: 0 !important;
      max-width: 0 !important;
      overflow: hidden !important;
      pointer-events: none !important;
    }

    /* Floating Hover Overlay */
    html[${HTML_ATTR}="floating"] [data-testid="sidebar-split"] > :first-child > :first-child {
      width: var(--agy-rail-flyout-width, ${SIDEBAR_RAIL_DEFAULT_FLYOUT_WIDTH}px) !important;
      left: 0 !important;
      top: 0 !important;
      height: 100% !important;
      overflow: visible !important;
      visibility: visible !important;
      pointer-events: none !important;
      z-index: 48 !important;
    }
    html[${HTML_ATTR}="floating"] [data-testid="sidebar-split"] > :first-child [role="navigation"] {
      background: transparent !important;
      pointer-events: auto !important;
      clip-path: inset(var(--agy-rail-top-offset, 40px) -36px var(--card-gap, 8px) 0) !important;
    }
    html[${HTML_ATTR}="floating"] [data-testid="sidebar-split"] > :first-child [role="navigation"] > :not(:first-child) {
      position: relative;
      z-index: 1;
      pointer-events: auto;
    }
    html[${HTML_ATTR}="floating"] [data-testid="sidebar-split"] > :first-child [role="navigation"]::before {
      content: "";
      position: absolute;
      top: var(--agy-rail-top-offset, 40px);
      left: 0;
      right: 0;
      bottom: var(--card-gap, 8px);
      border-radius: 0 var(--card-radius, 12px) var(--card-radius, 12px) 0;
      background: var(--sidebar, var(--shell-canvas, var(--background)));
      border: 1px solid var(--card-edge, var(--border));
      border-left: 0;
      box-shadow: var(--peek-shadow, 8px 0 28px -6px rgb(0 0 0 / 0.22));
      z-index: 0;
      pointer-events: auto;
    }
    html[${HTML_ATTR}="floating"] [data-testid="sidebar-split"] > :first-child [role="navigation"] > .overflow-y-auto {
      opacity: 1 !important;
      pointer-events: auto !important;
    }

    @keyframes agy-rail-flyout-in {
      from {
        clip-path: inset(var(--agy-rail-top-offset, 40px) calc(100% - var(--agy-rail-width, ${SIDEBAR_RAIL_WIDTH}px)) var(--card-gap, 8px) 0);
      }
      to {
        clip-path: inset(var(--agy-rail-top-offset, 40px) -36px var(--card-gap, 8px) 0);
      }
    }
    @media (prefers-reduced-motion: no-preference) {
      html[${HTML_ATTR}="floating"] [data-testid="sidebar-split"] > :first-child [role="navigation"] {
        will-change: clip-path;
        animation: agy-rail-flyout-in 150ms cubic-bezier(0.22, 1, 0.36, 1);
      }
      html[${HTML_ATTR}] [data-testid="sidebar-split"] > :first-child [role="navigation"] > .overflow-y-auto {
        transition: opacity 140ms ease;
      }
    }
    body[data-has-browser-hole="true"] [data-testid="sidebar-split"] > :first-child [role="navigation"],
    body[data-has-browser-hole="true"] [data-testid="sidebar-split"] > :first-child [role="navigation"] > .overflow-y-auto {
      animation: none !important;
      transition: none !important;
      will-change: auto !important;
    }
    html[${HTML_ATTR}] body[data-has-browser-hole="true"]:not([data-has-three-layer-browser-hole="true"]) .agy-floating-composer-host:not(:has([data-testid="aux-pane-floating-composer"][data-mode="expanded"])),
    html[${HTML_ATTR}="floating"] body:not([data-has-three-layer-browser-hole="true"]) .agy-sheet:has([data-side-panel-body] [data-browser-hole]:not([data-browser-hole="false"])) .agy-floating-composer-host:not(:has([data-testid="aux-pane-floating-composer"][data-mode="expanded"])) {
      visibility: hidden !important;
      opacity: 0 !important;
      pointer-events: none !important;
      transition: none !important;
    }
  `;
}

export function createSidebarHoverRail(doc, opts = {}) {
  if (!doc?.documentElement || !doc?.head) return null;
  const win = doc.defaultView || (typeof globalThis.window !== 'undefined' ? globalThis.window : null);
  const controller = new AbortController();
  const signal = controller.signal;
  if (opts.signal) {
    if (opts.signal.aborted) {
      controller.abort();
      return { sync() {}, dispose() {} };
    }
    opts.signal.addEventListener('abort', () => dispose(), { once: true });
  }

  const openDelayMs = Number.isFinite(opts.openDelayMs) && opts.openDelayMs >= 0 ? opts.openDelayMs : OPEN_DELAY_MS;
  const closeDelayMs = Number.isFinite(opts.closeDelayMs) && opts.closeDelayMs >= 0 ? opts.closeDelayMs : CLOSE_DELAY_MS;

  let disposed = false;
  let mode = ''; // '' | 'collapsed' | 'floating'
  let wasCollapsed = false;
  let lastCollapsedAt = 0;
  let lastExpandedWidth = SIDEBAR_RAIL_DEFAULT_FLYOUT_WIDTH;
  let lastTopOffset = 40;
  let openTimer = null;
  let closeTimer = null;
  const ephemeralTimers = new Set();
  let syncRaf = null;
  let styleEl = null;
  let occluderTarget = null;
  let prevOccluderAttr = null;
  let observer = null;
  let cachedEls = { split: null, slot: null, inner: null, sheet: null, nav: null };
  let appliedRootVars = { railWidth: '', flyoutWidth: '', topOffset: '' };
  let appliedHtmlAttr = '';

  const getSidebarElements = () => {
    if (cachedEls.slot?.isConnected && cachedEls.nav?.isConnected && cachedEls.sheet?.isConnected) {
      return cachedEls;
    }
    cachedEls = querySidebarElements(doc);
    return cachedEls;
  };

  const isEnabled = () => (typeof opts.enabled === 'function' ? Boolean(opts.enabled()) : opts.enabled !== false);

  const scheduleEphemeral = (fn, delayMs) => {
    const id = setTimeout(() => {
      ephemeralTimers.delete(id);
      fn();
    }, delayMs);
    ephemeralTimers.add(id);
    return id;
  };

  const cancelPendingOpen = () => {
    if (openTimer !== null) {
      clearTimeout(openTimer);
      openTimer = null;
    }
  };

  const clearTimers = () => {
    cancelPendingOpen();
    if (closeTimer !== null) {
      clearTimeout(closeTimer);
      closeTimer = null;
    }
    for (const id of ephemeralTimers) {
      clearTimeout(id);
    }
    ephemeralTimers.clear();
  };

  const ensureStyle = () => {
    if (styleEl && styleEl.isConnected) return styleEl;
    const existing = doc.querySelector?.(`style[${STYLE_ATTR}]`);
    if (existing) {
      styleEl = existing;
      return styleEl;
    }
    styleEl = doc.createElement('style');
    styleEl.setAttribute(STYLE_ATTR, '');
    styleEl.textContent = buildRailStylesheet();
    doc.head.appendChild(styleEl);
    return styleEl;
  };

  const removeStyle = () => {
    if (styleEl) {
      styleEl.remove?.();
      styleEl = null;
    }
    const leftovers = doc.querySelectorAll?.(`style[${STYLE_ATTR}]`) || [];
    for (const node of leftovers) node.remove?.();
  };

  const restoreOccluder = () => {
    if (!occluderTarget) return;
    if (prevOccluderAttr === null) occluderTarget.removeAttribute?.('data-browser-occluder');
    else occluderTarget.setAttribute?.('data-browser-occluder', prevOccluderAttr);
    occluderTarget = null;
    prevOccluderAttr = null;
  };

  const applyOccluder = target => {
    if (!target) {
      restoreOccluder();
      return;
    }
    if (occluderTarget === target) return;
    restoreOccluder();
    occluderTarget = target;
    prevOccluderAttr = target.hasAttribute?.('data-browser-occluder')
      ? target.getAttribute('data-browser-occluder')
      : null;
    target.setAttribute?.('data-browser-occluder', 'true');
  };

  const setRootVars = () => {
    const rootStyle = doc.documentElement.style;
    if (!rootStyle?.setProperty) return;
    const railWidth = `${SIDEBAR_RAIL_WIDTH}px`;
    const flyoutWidth = `${lastExpandedWidth}px`;
    const topOffset = `${lastTopOffset}px`;
    if (appliedRootVars.railWidth !== railWidth) {
      rootStyle.setProperty('--agy-rail-width', railWidth);
      appliedRootVars.railWidth = railWidth;
    }
    if (appliedRootVars.flyoutWidth !== flyoutWidth) {
      rootStyle.setProperty('--agy-rail-flyout-width', flyoutWidth);
      appliedRootVars.flyoutWidth = flyoutWidth;
    }
    if (appliedRootVars.topOffset !== topOffset) {
      rootStyle.setProperty('--agy-rail-top-offset', topOffset);
      appliedRootVars.topOffset = topOffset;
    }
  };

  const clearRootAttrs = () => {
    if (appliedHtmlAttr || doc.documentElement.hasAttribute?.(HTML_ATTR)) {
      doc.documentElement.removeAttribute?.(HTML_ATTR);
    }
    appliedHtmlAttr = '';
    const rootStyle = doc.documentElement.style;
    if (appliedRootVars.railWidth) rootStyle?.removeProperty?.('--agy-rail-width');
    if (appliedRootVars.flyoutWidth) rootStyle?.removeProperty?.('--agy-rail-flyout-width');
    if (appliedRootVars.topOffset) rootStyle?.removeProperty?.('--agy-rail-top-offset');
    appliedRootVars = { railWidth: '', flyoutWidth: '', topOffset: '' };
  };

  const applyMode = (nextMode, navEl) => {
    if (disposed) return;
    if (!nextMode) {
      mode = '';
      restoreOccluder();
      clearRootAttrs();
      return;
    }
    ensureStyle();
    setRootVars();
    mode = nextMode;
    if (appliedHtmlAttr !== nextMode) {
      doc.documentElement.setAttribute?.(HTML_ATTR, nextMode);
      appliedHtmlAttr = nextMode;
    }
    if (nextMode === 'floating') applyOccluder(navEl);
    else restoreOccluder();
  };

  const isPointerInFloatingSurface = event => {
    if (!event) return false;
    const { slot, inner, nav } = getSidebarElements();
    const target = event.target;
    if (target && (nav?.contains?.(target) || slot?.contains?.(target))) {
      return true;
    }
    if (!Number.isFinite(event.clientX) || !Number.isFinite(event.clientY)) return false;
    if (inner?.getBoundingClientRect) {
      const rect = inner.getBoundingClientRect();
      if (
        rect.width > 0 &&
        event.clientX >= rect.left - 4 &&
        event.clientX <= rect.right + 10 &&
        event.clientY >= lastTopOffset - 6 &&
        event.clientY <= rect.bottom + 4
      ) {
        return true;
      }
    }
    if (target?.closest?.(PORTALED_POPUP_SELECTOR) || target?.closest?.('[data-base-ui-portal]')) {
      return true;
    }
    return false;
  };

  const scheduleOpen = (delayMs = openDelayMs) => {
    if (disposed || mode !== 'collapsed') return;
    if (closeTimer !== null) {
      clearTimeout(closeTimer);
      closeTimer = null;
    }
    if (openTimer !== null) return;
    openTimer = setTimeout(() => {
      openTimer = null;
      if (disposed || !isEnabled() || mode !== 'collapsed') return;
      const { slot, sheet, nav } = getSidebarElements();
      if (!isSidebarNativelyCollapsed(slot, sheet)) return;
      applyMode('floating', nav);
    }, delayMs);
  };

  const scheduleClose = (delayMs = closeDelayMs) => {
    if (disposed || mode !== 'floating') return;
    cancelPendingOpen();
    if (closeTimer !== null) return;
    closeTimer = setTimeout(() => {
      closeTimer = null;
      if (disposed || mode !== 'floating') return;
      const { slot, sheet, nav } = getSidebarElements();
      if (!isSidebarNativelyCollapsed(slot, sheet)) {
        applyMode('', null);
        return;
      }
      if (isSidebarHoverRailLocked(doc, nav)) return;
      applyMode('collapsed', nav);
    }, delayMs);
  };

  const closeImmediately = () => {
    clearTimers();
    if (disposed || mode !== 'floating') return;
    const { slot, sheet, nav } = getSidebarElements();
    if (!isSidebarNativelyCollapsed(slot, sheet)) {
      applyMode('', null);
      return;
    }
    applyMode('collapsed', nav);
  };

  const sync = () => {
    if (disposed) return;
    if (!isEnabled()) {
      clearTimers();
      wasCollapsed = false;
      applyMode('', null);
      removeStyle();
      return;
    }

    const { slot, sheet, nav } = getSidebarElements();
    if (!slot || !nav) {
      clearTimers();
      wasCollapsed = false;
      applyMode('', null);
      return;
    }

    if (mode !== 'floating') {
      const headerHeight = Number(nav.firstElementChild?.getBoundingClientRect?.()?.height || 0);
      if (Number.isFinite(headerHeight) && headerHeight >= 24 && headerHeight <= 72) {
        lastTopOffset = Math.round(headerHeight);
      }
    }

    const collapsed = isSidebarNativelyCollapsed(slot, sheet);
    if (!collapsed) {
      const slotWidth = Number(slot.getBoundingClientRect?.()?.width || 0);
      if (slotWidth >= 180 && slotWidth <= 520) {
        lastExpandedWidth = clampFlyoutWidth(slotWidth);
      }
      wasCollapsed = false;
      clearTimers();
      applyMode('', null);
      return;
    }

    if (!wasCollapsed) {
      wasCollapsed = true;
      lastCollapsedAt = Date.now();
      clearTimers();
      applyMode('collapsed', nav);
      return;
    }

    if (mode !== 'floating') {
      applyMode('collapsed', nav);
    } else {
      setRootVars();
      applyOccluder(nav);
    }
  };

  const scheduleSync = () => {
    if (disposed || syncRaf !== null) return;
    if (typeof win?.requestAnimationFrame === 'function') {
      syncRaf = win.requestAnimationFrame(() => {
        syncRaf = null;
        sync();
      });
    } else {
      syncRaf = setTimeout(() => {
        syncRaf = null;
        sync();
      }, 0);
    }
  };

  const onPointerMove = event => {
    if (disposed || !isEnabled()) return;
    if (event?.pointerType === 'touch') return;
    if (mode === 'collapsed') {
      if (Date.now() - lastCollapsedAt < COLLAPSE_COOLDOWN_MS) return;
      if (
        !Number.isFinite(event.clientX) ||
        !Number.isFinite(event.clientY) ||
        event.clientX < 0 ||
        event.clientX > SIDEBAR_RAIL_WIDTH + 4 ||
        event.clientY < lastTopOffset - 4
      ) {
        cancelPendingOpen();
        return;
      }
      const { slot } = getSidebarElements();
      if (!slot || !slot.contains?.(event.target)) {
        cancelPendingOpen();
        return;
      }
      scheduleOpen(openDelayMs);
      return;
    }
    if (mode === 'floating') {
      if (isPointerInFloatingSurface(event)) {
        if (closeTimer !== null) {
          clearTimeout(closeTimer);
          closeTimer = null;
        }
      } else {
        scheduleClose(closeDelayMs);
      }
    }
  };

  const onDragEnter = event => {
    if (disposed || !isEnabled() || mode !== 'collapsed') return;
    const { slot, sheet, nav } = getSidebarElements();
    if (!slot || !slot.contains?.(event.target)) return;
    if (!isSidebarNativelyCollapsed(slot, sheet)) return;
    clearTimers();
    applyMode('floating', nav);
  };

  const onFocusIn = event => {
    if (disposed || !isEnabled() || mode !== 'collapsed') return;
    const { nav, slot, sheet } = getSidebarElements();
    if (!nav || !nav.contains?.(event.target)) return;
    if (!isSidebarNativelyCollapsed(slot, sheet)) return;
    let focusVisible = false;
    try { focusVisible = Boolean(event.target?.matches?.(':focus-visible')); } catch {}
    if (focusVisible) {
      clearTimers();
      applyMode('floating', nav);
    }
  };

  const onFocusOut = () => {
    if (disposed || mode !== 'floating') return;
    scheduleEphemeral(() => {
      if (disposed || mode !== 'floating') return;
      const { nav } = getSidebarElements();
      const active = doc.activeElement;
      if (active && nav?.contains?.(active)) return;
      if (isSidebarHoverRailLocked(doc, nav)) return;
      scheduleClose(closeDelayMs);
    }, 40);
  };

  const onKeyDown = event => {
    if (disposed || mode !== 'floating' || event?.key !== 'Escape') return;
    const { nav } = getSidebarElements();
    if (isSidebarHoverRailLocked(doc, nav)) return;
    const active = doc.activeElement;
    if (active && nav?.contains?.(active) && active.matches?.('input, textarea, [contenteditable="true"]')) return;
    closeImmediately();
  };

  const onPointerDown = event => {
    if (disposed || mode !== 'floating') return;
    if (isPointerInFloatingSurface(event)) return;
    const { nav } = getSidebarElements();
    if (isSidebarHoverRailLocked(doc, nav)) {
      scheduleEphemeral(() => {
        if (disposed || mode !== 'floating') return;
        const { nav: nextNav } = getSidebarElements();
        if (!isSidebarHoverRailLocked(doc, nextNav)) closeImmediately();
      }, 60);
      return;
    }
    closeImmediately();
  };

  const onWindowBlur = () => {
    if (disposed) return;
    cancelPendingOpen();
    if (mode !== 'floating') return;
    const { nav } = getSidebarElements();
    if (!isSidebarHoverRailLocked(doc, nav)) scheduleClose(closeDelayMs);
  };

  const onDocMouseLeave = event => {
    if (disposed) return;
    if (event?.relatedTarget) return;
    cancelPendingOpen();
    if (mode !== 'floating') return;
    const { nav } = getSidebarElements();
    if (!isSidebarHoverRailLocked(doc, nav)) scheduleClose(closeDelayMs);
  };

  doc.addEventListener('pointermove', onPointerMove, { passive: true, signal });
  doc.addEventListener('dragenter', onDragEnter, { capture: true, passive: true, signal });
  doc.addEventListener('focusin', onFocusIn, { capture: true, passive: true, signal });
  doc.addEventListener('focusout', onFocusOut, { capture: true, passive: true, signal });
  doc.addEventListener('keydown', onKeyDown, { capture: true, signal });
  doc.addEventListener('pointerdown', onPointerDown, { capture: true, passive: true, signal });
  doc.documentElement.addEventListener('mouseleave', onDocMouseLeave, { passive: true, signal });
  win?.addEventListener?.('blur', onWindowBlur, { signal });

  const IGNORED_MUTATION_SELECTOR = [
    '[data-main-content-body]',
    '[data-side-panel-body]',
    '[data-agy-browser-popover]',
    '[data-agy-browser-toolbar]',
    '[data-agy-topbar-conv-slot]',
    '[data-agy-topbar-tabs-slot]',
    '[role="navigation"]'
  ].join(', ');

  if (typeof globalThis.MutationObserver === 'function' && doc.body) {
    const getTargetEl = target => (typeof target?.closest === 'function' ? target : target?.parentElement || null);
    observer = new globalThis.MutationObserver(mutations => {
      let relevant = false;
      for (const m of mutations) {
        const el = getTargetEl(m.target);
        const isSheet = Boolean(el?.classList?.contains?.('agy-sheet'));
        if (!isSheet && el?.closest?.(IGNORED_MUTATION_SELECTOR)) {
          continue;
        }
        if (m.attributeName === 'style') {
          const isSlot = el?.parentElement?.getAttribute?.('data-testid') === 'sidebar-split' &&
            el === el?.parentElement?.firstElementChild;
          if (!isSlot && !isSheet) continue;
        }
        relevant = true;
        break;
      }
      if (relevant) scheduleSync();
    });
    observer.observe(doc.body, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['data-sidebar-closed', 'style']
    });
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    clearTimers();
    if (syncRaf !== null) {
      if (typeof win?.cancelAnimationFrame === 'function') win.cancelAnimationFrame(syncRaf);
      else clearTimeout(syncRaf);
      syncRaf = null;
    }
    observer?.disconnect?.();
    observer = null;
    cachedEls = { split: null, slot: null, inner: null, sheet: null, nav: null };
    controller.abort();
    restoreOccluder();
    clearRootAttrs();
    removeStyle();
  }

  sync();
  return {
    sync,
    dispose,
    get mode() { return mode; }
  };
}
