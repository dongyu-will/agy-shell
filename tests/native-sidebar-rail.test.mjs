import test from 'node:test';
import assert from 'node:assert/strict';
import { createSidebarHoverRail, isSidebarHoverRailLocked } from '../lib/native-sidebar-rail.mjs';

function wait(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function createMockElement(tagName, doc) {
  const attrs = new Map();
  const children = [];
  const classes = new Set();
  const listeners = new Map();
  const styleProps = new Map();

  const matchesSimple = sel => {
    const s = sel.trim();
    if (!s) return false;
    if (/^[a-z][a-z0-9-]*$/i.test(s)) return el.tagName === s.toUpperCase();
    if (s.startsWith('.')) return classes.has(s.slice(1));
    const tagAttr = s.match(/^([a-z0-9-]+)\[([^\]=]+)(?:="([^"]*)")?\]$/i);
    if (tagAttr) {
      const [, tag, name, val] = tagAttr;
      if (el.tagName !== tag.toUpperCase()) return false;
      if (!attrs.has(name)) return false;
      return val === undefined ? true : attrs.get(name) === val;
    }
    const attrMatch = s.match(/^\[([^\]=]+)(?:="([^"]*)")?\]$/);
    if (attrMatch) {
      const [, name, val] = attrMatch;
      if (!attrs.has(name)) return false;
      return val === undefined ? true : attrs.get(name) === val;
    }
    const roleSplit = s.match(/^(\[[^\]]+\])\s+(\[[^\]]+\])$/);
    if (roleSplit) {
      return matchesSimple(roleSplit[2]) && Boolean(el.parentElement?.closest?.(roleSplit[1]));
    }
    return false;
  };

  const el = {
    tagName: tagName.toUpperCase(),
    isConnected: true,
    parentElement: null,
    parentNode: null,
    children,
    textContent: '',
    rect: { left: 0, top: 0, width: 260, height: 600, right: 260, bottom: 600 },
    computedStyle: { display: 'block', visibility: 'visible', opacity: '1' },
    style: {
      width: '',
      visibility: '',
      setProperty(k, v) { styleProps.set(k, String(v)); },
      removeProperty(k) { styleProps.delete(k); },
      getPropertyValue(k) { return styleProps.get(k) || ''; }
    },
    classList: {
      add(...names) { names.forEach(n => classes.add(n)); },
      remove(...names) { names.forEach(n => classes.delete(n)); },
      contains(n) { return classes.has(n); }
    },
    get firstElementChild() { return children[0] || null; },
    appendChild(child) {
      child.parentElement = el;
      child.parentNode = el;
      child.isConnected = el.isConnected;
      children.push(child);
      return child;
    },
    remove() {
      el.isConnected = false;
      if (el.parentElement) {
        const idx = el.parentElement.children.indexOf(el);
        if (idx >= 0) el.parentElement.children.splice(idx, 1);
        el.parentElement = null;
        el.parentNode = null;
      }
    },
    setAttribute(k, v) { attrs.set(k, String(v)); },
    getAttribute(k) { return attrs.has(k) ? attrs.get(k) : null; },
    hasAttribute(k) { return attrs.has(k); },
    removeAttribute(k) { attrs.delete(k); },
    getBoundingClientRect() { return el.rect; },
    contains(target) {
      if (!target) return false;
      let cur = target;
      while (cur) {
        if (cur === el) return true;
        cur = cur.parentElement;
      }
      return false;
    },
    matches(selector) {
      return selector.split(',').some(part => matchesSimple(part));
    },
    closest(selector) {
      let cur = el;
      while (cur) {
        if (cur.matches(selector)) return cur;
        cur = cur.parentElement;
      }
      return null;
    },
    querySelector(selector) {
      return el.querySelectorAll(selector)[0] || null;
    },
    querySelectorAll(selector) {
      const out = [];
      const walk = node => {
        for (const child of node.children) {
          if (child.matches(selector)) out.push(child);
          walk(child);
        }
      };
      walk(el);
      return out;
    },
    addEventListener(type, fn, opts) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type).add(fn);
      if (opts?.signal) {
        opts.signal.addEventListener('abort', () => listeners.get(type)?.delete(fn), { once: true });
      }
    },
    removeEventListener(type, fn) {
      listeners.get(type)?.delete(fn);
    },
    dispatchEvent(event) {
      const set = listeners.get(event.type);
      if (set) {
        for (const fn of [...set]) fn(event);
      }
    }
  };
  return el;
}

function createSidebarMockDoc() {
  const docListeners = new Map();
  const doc = {
    activeElement: null,
    createElement(tag) { return createMockElement(tag, doc); },
    addEventListener(type, fn, opts) {
      if (!docListeners.has(type)) docListeners.set(type, new Set());
      docListeners.get(type).add(fn);
      if (opts?.signal) {
        opts.signal.addEventListener('abort', () => docListeners.get(type)?.delete(fn), { once: true });
      }
    },
    removeEventListener(type, fn) {
      docListeners.get(type)?.delete(fn);
    },
    dispatchEvent(event) {
      const set = docListeners.get(event.type);
      if (set) {
        for (const fn of [...set]) fn(event);
      }
    },
    querySelector(sel) {
      return doc.documentElement.querySelector(sel);
    },
    querySelectorAll(sel) {
      return doc.documentElement.querySelectorAll(sel);
    }
  };

  const winListeners = new Map();
  doc.defaultView = {
    getComputedStyle(el) { return el.computedStyle; },
    addEventListener(type, fn, opts) {
      if (!winListeners.has(type)) winListeners.set(type, new Set());
      winListeners.get(type).add(fn);
      if (opts?.signal) {
        opts.signal.addEventListener('abort', () => winListeners.get(type)?.delete(fn), { once: true });
      }
    },
    removeEventListener(type, fn) {
      winListeners.get(type)?.delete(fn);
    }
  };

  doc.documentElement = createMockElement('html', doc);
  doc.head = createMockElement('head', doc);
  doc.body = createMockElement('body', doc);
  doc.documentElement.appendChild(doc.head);
  doc.documentElement.appendChild(doc.body);

  const sheet = createMockElement('div', doc);
  sheet.classList.add('agy-sheet');
  sheet.setAttribute('data-sidebar-closed', 'true');

  const split = createMockElement('div', doc);
  split.setAttribute('data-testid', 'sidebar-split');
  const slot = createMockElement('div', doc);
  slot.style.width = '0px';
  slot.style.visibility = 'hidden';
  slot.rect = { left: 0, top: 0, width: 48, height: 600, right: 48, bottom: 600 };

  const inner = createMockElement('div', doc);
  inner.rect = { left: 0, top: 0, width: 256, height: 600, right: 256, bottom: 600 };

  const nav = createMockElement('nav', doc);
  nav.setAttribute('role', 'navigation');
  nav.setAttribute('aria-label', 'Sidebar');
  const header = createMockElement('div', doc);
  header.rect = { left: 0, top: 0, width: 256, height: 40, right: 256, bottom: 40 };
  nav.appendChild(header);

  inner.appendChild(nav);
  slot.appendChild(inner);
  split.appendChild(slot);
  split.appendChild(sheet);
  doc.body.appendChild(split);

  return { doc, sheet, split, slot, inner, nav };
}

test('sidebar rail transitions collapsed -> floating -> collapsed, respects cooldown and occluder, and disposes cleanly', async () => {
  const { doc, slot, nav } = createSidebarMockDoc();
  const rail = createSidebarHoverRail(doc, { openDelayMs: 10, closeDelayMs: 10 });
  assert.equal(rail.mode, 'collapsed');
  assert.equal(doc.documentElement.getAttribute('data-agy-sidebar-rail'), 'collapsed');
  assert.ok(doc.querySelector('style[data-agy-sidebar-rail-style]'));

  // Within collapse cooldown (350ms), hover should not open immediately.
  doc.dispatchEvent({ type: 'pointermove', clientX: 20, clientY: 120, target: slot });
  await wait(30);
  assert.equal(rail.mode, 'collapsed');

  // After cooldown expires, pointermove over rail opens floating overlay and sets occluder.
  await wait(360);
  doc.dispatchEvent({ type: 'pointermove', clientX: 20, clientY: 120, target: slot });
  await wait(30);
  assert.equal(rail.mode, 'floating');
  assert.equal(doc.documentElement.getAttribute('data-agy-sidebar-rail'), 'floating');
  assert.equal(nav.getAttribute('data-browser-occluder'), 'true');

  // Leaving floating surface closes back to collapsed and restores occluder.
  doc.dispatchEvent({ type: 'pointermove', clientX: 400, clientY: 120, target: doc.body });
  await wait(30);
  assert.equal(rail.mode, 'collapsed');
  assert.equal(nav.getAttribute('data-browser-occluder'), null);

  // Escape immediately closes floating mode when unlocked.
  doc.dispatchEvent({ type: 'dragenter', target: slot });
  assert.equal(rail.mode, 'floating');
  doc.dispatchEvent({ type: 'keydown', key: 'Escape' });
  assert.equal(rail.mode, 'collapsed');

  rail.dispose();
  assert.equal(doc.documentElement.getAttribute('data-agy-sidebar-rail'), null);
  assert.equal(doc.querySelector('style[data-agy-sidebar-rail-style]'), null);
  assert.equal(doc.documentElement.style.getPropertyValue('--agy-rail-width'), '');
  assert.equal(nav.getAttribute('data-browser-occluder'), null);
});

test('isSidebarHoverRailLocked prevents closing when input is focused or portaled menu is visible', async () => {
  const { doc, slot, nav } = createSidebarMockDoc();
  const rail = createSidebarHoverRail(doc, { openDelayMs: 10, closeDelayMs: 10 });

  doc.dispatchEvent({ type: 'dragenter', target: slot });
  assert.equal(rail.mode, 'floating');

  const input = doc.createElement('input');
  nav.appendChild(input);
  doc.activeElement = input;
  assert.equal(isSidebarHoverRailLocked(doc, nav), true);

  doc.dispatchEvent({ type: 'pointermove', clientX: 400, clientY: 120, target: doc.body });
  await wait(30);
  assert.equal(rail.mode, 'floating');

  doc.activeElement = null;
  const menu = doc.createElement('div');
  menu.setAttribute('role', 'menu');
  doc.body.appendChild(menu);
  assert.equal(isSidebarHoverRailLocked(doc, nav), true);

  doc.dispatchEvent({ type: 'keydown', key: 'Escape' });
  assert.equal(rail.mode, 'floating');

  menu.remove();
  assert.equal(isSidebarHoverRailLocked(doc, nav), false);
  doc.dispatchEvent({ type: 'keydown', key: 'Escape' });
  assert.equal(rail.mode, 'collapsed');

  rail.dispose();
});

test('pointerdown inside nav during floating width transition does not collapse rail', () => {
  const { doc, slot, inner, nav } = createSidebarMockDoc();
  const rail = createSidebarHoverRail(doc, { openDelayMs: 10, closeDelayMs: 10 });

  doc.dispatchEvent({ type: 'dragenter', target: slot });
  assert.equal(rail.mode, 'floating');

  // Simulate mid-transition rect narrower than pointer clientX while target is inside nav
  inner.rect = { left: 0, top: 0, width: 100, height: 600, right: 100, bottom: 600 };
  const item = doc.createElement('button');
  nav.appendChild(item);

  doc.dispatchEvent({ type: 'pointerdown', clientX: 180, clientY: 120, target: item });
  assert.equal(rail.mode, 'floating');

  rail.dispose();
});

test('repeated sidebar rail sync in collapsed mode avoids redundant root style and attr writes', () => {
  const { doc } = createSidebarMockDoc();
  const rail = createSidebarHoverRail(doc, { openDelayMs: 10, closeDelayMs: 10 });
  assert.equal(rail.mode, 'collapsed');

  let attrWrites = 0;
  let styleWrites = 0;
  const origSetAttr = doc.documentElement.setAttribute.bind(doc.documentElement);
  const origSetProp = doc.documentElement.style.setProperty.bind(doc.documentElement.style);
  doc.documentElement.setAttribute = (k, v) => {
    attrWrites += 1;
    origSetAttr(k, v);
  };
  doc.documentElement.style.setProperty = (k, v) => {
    styleWrites += 1;
    origSetProp(k, v);
  };

  rail.sync();
  rail.sync();
  rail.sync();

  assert.equal(attrWrites, 0);
  assert.equal(styleWrites, 0);

  const railCss = doc.querySelector('style[data-agy-sidebar-rail-style]')?.textContent || '';
  assert.match(railCss, /\[role="navigation"\] > :first-child[\s\S]*app-region:\s*no-drag\s*!important/);

  rail.dispose();
});
