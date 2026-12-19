import { useCallback, useSyncExternalStore } from 'react';

const THEME_STORAGE_KEY = 'theme';
const META_DARK = '#1e222b';
const META_LIGHT = '#eef2f6';

let currentTheme = (() => {
  if (typeof document === 'undefined') return 'light';
  const attr = document.documentElement.getAttribute('data-theme');
  if (attr === 'dark' || attr === 'light') return attr;
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // Ignore storage errors
  }
  return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light';
})();

const listeners = new Set();
let metaThemeEl = null;
let switchCleanupRaf1 = 0;
let switchCleanupRaf2 = 0;

function getMetaThemeColor() {
  if (metaThemeEl && metaThemeEl.isConnected) return metaThemeEl;
  metaThemeEl = document.querySelector('meta[name="theme-color"]');
  return metaThemeEl;
}

function subscribe(callback) {
  listeners.add(callback);
  return () => listeners.delete(callback);
}

function getSnapshot() {
  return currentTheme;
}

function getServerSnapshot() {
  return 'light';
}

function notifyListeners() {
  for (const cb of listeners) {
    cb();
  }
}

function disableTransitionsTemporarily(root) {
  if (switchCleanupRaf1) cancelAnimationFrame(switchCleanupRaf1);
  if (switchCleanupRaf2) cancelAnimationFrame(switchCleanupRaf2);

  root.classList.add('theme-switching');

  // Remove the guard right after the new theme frame is committed so interactive hover springs resume immediately
  switchCleanupRaf1 = requestAnimationFrame(() => {
    switchCleanupRaf1 = 0;
    switchCleanupRaf2 = requestAnimationFrame(() => {
      switchCleanupRaf2 = 0;
      root.classList.remove('theme-switching');
    });
  });
}

function applyTheme(newTheme, instant = true) {
  if (newTheme !== 'dark' && newTheme !== 'light') return;
  if (typeof document === 'undefined') return;

  const root = document.documentElement;
  const domTheme = root.getAttribute('data-theme');
  if (newTheme === currentTheme && domTheme === newTheme) return;

  currentTheme = newTheme;

  if (instant && domTheme && domTheme !== newTheme) {
    disableTransitionsTemporarily(root);
  }

  root.setAttribute('data-theme', newTheme);

  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, newTheme);
  } catch {
    // Ignore storage errors
  }

  const meta = getMetaThemeColor();
  if (meta) {
    meta.setAttribute('content', newTheme === 'dark' ? META_DARK : META_LIGHT);
  }

  notifyListeners();
}

// Keep DOM attribute synchronized once on module load without extra effect writes
if (typeof document !== 'undefined') {
  const root = document.documentElement;
  if (root.getAttribute('data-theme') !== currentTheme) {
    root.setAttribute('data-theme', currentTheme);
  }
  const meta = getMetaThemeColor();
  if (meta) {
    meta.setAttribute('content', currentTheme === 'dark' ? META_DARK : META_LIGHT);
  }
}

export function setPortfolioTheme(newTheme) {
  applyTheme(newTheme, true);
}

export function useTheme() {
  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const changeTheme = useCallback((newTheme) => {
    applyTheme(newTheme, true);
  }, []);

  const toggleTheme = useCallback(() => {
    applyTheme(currentTheme === 'dark' ? 'light' : 'dark', true);
  }, []);

  return { theme, toggleTheme, changeTheme, setTheme: changeTheme };
}
