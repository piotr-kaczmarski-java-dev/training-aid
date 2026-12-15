import { signal } from '@preact/signals';
import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { fmtNum, parseNum } from '../domain/util';

// --- Toast -------------------------------------------------------------------
export const toast = signal<string | null>(null);
let toastTimer: ReturnType<typeof setTimeout> | undefined;
export function showToast(msg: string): void {
  toast.value = msg;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (toast.value = null), 2600);
}

export function Toast() {
  if (!toast.value) return null;
  return (
    <div class="toast" role="status">
      {toast.value}
    </div>
  );
}

// --- Numeric input -------------------------------------------------------------
interface NumInputProps {
  value: number | null;
  onChange: (v: number | null) => void;
  label: string;
  class?: string;
  placeholder?: string;
}

/**
 * Text input with a decimal keyboard. Keeps its own text while focused so partial input
 * like "12." or "7," is not clobbered by re-renders; accepts comma as decimal separator.
 */
export function NumInput({ value, onChange, label, class: cls, placeholder }: NumInputProps) {
  const [text, setText] = useState(value === null ? '' : fmtNum(value));
  const focused = useRef(false);
  useEffect(() => {
    if (!focused.current) setText(value === null ? '' : fmtNum(value));
  }, [value]);
  return (
    <input
      class={`num ${cls ?? ''}`}
      type="text"
      inputMode="decimal"
      autoComplete="off"
      aria-label={label}
      placeholder={placeholder}
      value={text}
      onFocus={(e) => {
        focused.current = true;
        (e.currentTarget as HTMLInputElement).select();
      }}
      onBlur={() => {
        focused.current = false;
        setText(value === null ? '' : fmtNum(value));
      }}
      onInput={(e) => {
        const raw = (e.currentTarget as HTMLInputElement).value;
        setText(raw);
        const n = parseNum(raw);
        if (n !== null || raw.trim() === '') onChange(n);
      }}
    />
  );
}

// --- Bottom sheet / modal -------------------------------------------------------
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ComponentChildren }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div class="sheet-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div class="sheet" role="dialog" aria-modal="true" aria-label={title}>
        <div class="sheet-head">
          <h2>{title}</h2>
          <button class="icon-btn" aria-label="Close" onClick={onClose}>
            ✕
          </button>
        </div>
        <div class="sheet-body">{children}</div>
      </div>
    </div>
  );
}

export function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label class="toggle">
      <span>{label}</span>
      <input type="checkbox" checked={checked} onChange={(e) => onChange((e.currentTarget as HTMLInputElement).checked)} />
    </label>
  );
}
