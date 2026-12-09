// i18n index — exports the active catalog and language helpers.
// No third-party deps. The active catalog is determined at module load:
// 1. window.SDINC_LANG (set by the page before device.init())
// 2. localStorage 'sdinc:lang' (user preference)
// 3. default 'ru'
import type { Catalog, Lang } from './types';
import { catalogRu } from './catalogs/ru';
import { catalogEn } from './catalogs/en';

// Extend the global Window interface so `window.SDINC_LANG` is type-checked.
declare global {
  interface Window {
    SDINC_LANG?: Lang;
  }
}

const STORE = 'sdinc:lang';

export function getLang(): Lang {
  if (typeof window === 'undefined') return 'ru';
  if (window.SDINC_LANG) return window.SDINC_LANG;
  try {
    const stored = localStorage.getItem(STORE) as Lang | null;
    if (stored === 'ru' || stored === 'en') return stored;
  } catch { /* in-memory only */ }
  return 'ru';
}

export function setLang(lang: Lang): void {
  try { localStorage.setItem(STORE, lang); } catch { /* in-memory */ }
  window.location.href = lang === 'en' ? '/en/' : '/';
}

export const t: Catalog = getLang() === 'en' ? catalogEn : catalogRu;
export const lang: Lang = getLang();
