import { computed } from '@preact/signals';
import type { Lang } from '../domain/types';
import { data } from '../store/store';
import { en, type MsgKey } from './en';
import { pl } from './pl';

const dicts: Record<Lang, Record<MsgKey, string>> = { en, pl };

export const lang = computed<Lang>(() => {
  const l = data.value.settings.lang;
  if (l !== 'auto') return l;
  return typeof navigator !== 'undefined' && navigator.language?.toLowerCase().startsWith('pl') ? 'pl' : 'en';
});

/** Translate with {placeholder} interpolation. Reading `lang` makes components re-render on change. */
export function t(key: MsgKey, params?: Record<string, string | number>): string {
  let s: string = dicts[lang.value][key] ?? en[key] ?? key;
  if (params) for (const [k, v] of Object.entries(params)) s = s.replaceAll(`{${k}}`, String(v));
  return s;
}

export function fmtDate(ts: number | Date, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }): string {
  return new Intl.DateTimeFormat(lang.value, opts).format(ts);
}

export type { MsgKey };
