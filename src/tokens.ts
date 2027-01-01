import { contrastRatio, WCAG_THRESHOLDS } from './contrast.ts';
import type { WcagLevel } from './contrast.ts';

export type ThemeName = 'light' | 'dark';

export interface ColorTokens {
  readonly bg: string;
  readonly surface: string;
  readonly surfaceRaised: string;
  readonly fg: string;
  readonly fgMuted: string;
  readonly border: string;
  readonly primary: string;
  readonly primaryHover: string;
  readonly onPrimary: string;
  readonly success: string;
  readonly onSuccess: string;
  readonly warning: string;
  readonly onWarning: string;
  readonly danger: string;
  readonly onDanger: string;
  readonly focusRing: string;
}

export type ColorTokenKey = keyof ColorTokens;

export interface ContrastPairSpec {
  readonly fg: ColorTokenKey;
  readonly bg: ColorTokenKey;
  readonly level: WcagLevel;
}

export interface TokenContrastAudit {
  readonly theme: ThemeName;
  readonly pair: string;
  readonly fg: string;
  readonly bg: string;
  readonly ratio: number;
  readonly level: WcagLevel;
  readonly required: number;
  readonly pass: boolean;
}

export const THEME_TOKENS: Readonly<Record<ThemeName, ColorTokens>> = Object.freeze({
  light: Object.freeze({
    bg: '#ffffff',
    surface: '#f5f7fa',
    surfaceRaised: '#ebeff5',
    fg: '#111827',
    fgMuted: '#4b5563',
    border: '#6b7280',
    primary: '#1d4ed8',
    primaryHover: '#1e40af',
    onPrimary: '#ffffff',
    success: '#166534',
    onSuccess: '#ffffff',
    warning: '#92400e',
    onWarning: '#ffffff',
    danger: '#b91c1c',
    onDanger: '#ffffff',
    focusRing: '#1d4ed8',
  }),
  dark: Object.freeze({
    bg: '#0f172a',
    surface: '#1e293b',
    surfaceRaised: '#273549',
    fg: '#f8fafc',
    fgMuted: '#cbd5e1',
    border: '#94a3b8',
    primary: '#60a5fa',
    primaryHover: '#93c5fd',
    onPrimary: '#0f172a',
    success: '#4ade80',
    onSuccess: '#052e16',
    warning: '#fbbf24',
    onWarning: '#451a03',
    danger: '#f87171',
    onDanger: '#450a0a',
    focusRing: '#93c5fd',
  }),
});

export const SCALE_TOKENS: Readonly<Record<string, string>> = Object.freeze({
  'space-1': '0.25rem',
  'space-2': '0.5rem',
  'space-3': '0.75rem',
  'space-4': '1rem',
  'space-6': '1.5rem',
  'space-8': '2rem',
  'radius-sm': '0.25rem',
  'radius-md': '0.5rem',
  'radius-full': '9999px',
  'font-sans': 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  'font-mono': 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
  'text-sm': '0.875rem',
  'text-base': '1rem',
  'text-lg': '1.25rem',
  'focus-width': '2px',
});

export const TOKEN_CONTRAST_PAIRS: readonly ContrastPairSpec[] = Object.freeze([
  { fg: 'fg', bg: 'bg', level: 'AA_NORMAL' },
  { fg: 'fg', bg: 'surface', level: 'AA_NORMAL' },
  { fg: 'fg', bg: 'surfaceRaised', level: 'AA_NORMAL' },
  { fg: 'fgMuted', bg: 'bg', level: 'AA_NORMAL' },
  { fg: 'fgMuted', bg: 'surface', level: 'AA_NORMAL' },
  { fg: 'fgMuted', bg: 'surfaceRaised', level: 'AA_NORMAL' },
  { fg: 'onPrimary', bg: 'primary', level: 'AA_NORMAL' },
  { fg: 'onPrimary', bg: 'primaryHover', level: 'AA_NORMAL' },
  { fg: 'onSuccess', bg: 'success', level: 'AA_NORMAL' },
  { fg: 'onWarning', bg: 'warning', level: 'AA_NORMAL' },
  { fg: 'onDanger', bg: 'danger', level: 'AA_NORMAL' },
  { fg: 'primary', bg: 'bg', level: 'AA_NORMAL' },
  { fg: 'primary', bg: 'surface', level: 'AA_NORMAL' },
  { fg: 'danger', bg: 'bg', level: 'AA_NORMAL' },
  { fg: 'danger', bg: 'surface', level: 'AA_NORMAL' },
  { fg: 'success', bg: 'bg', level: 'AA_NORMAL' },
  { fg: 'border', bg: 'bg', level: 'AA_LARGE' },
  { fg: 'border', bg: 'surface', level: 'AA_LARGE' },
  { fg: 'focusRing', bg: 'bg', level: 'AA_LARGE' },
  { fg: 'focusRing', bg: 'surface', level: 'AA_LARGE' },
  { fg: 'focusRing', bg: 'surfaceRaised', level: 'AA_LARGE' },
]);

function toKebab(key: string): string {
  return key.replace(/[A-Z]/g, (ch) => `-${ch.toLowerCase()}`);
}

function formatBlock(selector: string, entries: ReadonlyArray<readonly [string, string]>): string {
  const body = entries.map(([name, value]) => `  --ds-${name}: ${value};`).join('\n');
  return `${selector} {\n${body}\n}`;
}

export function emitCssVariables(theme: ThemeName | 'all' = 'all'): string {
  const scaleEntries = Object.entries(SCALE_TOKENS);
  const colorEntries = (name: ThemeName): Array<readonly [string, string]> =>
    Object.entries(THEME_TOKENS[name]).map(([k, v]) => [`color-${toKebab(k)}`, v] as const);

  if (theme === 'light') {
    return formatBlock(':root', [...colorEntries('light'), ...scaleEntries]);
  }
  if (theme === 'dark') {
    return formatBlock('[data-theme="dark"]', colorEntries('dark'));
  }
  return [
    formatBlock(':root', [...colorEntries('light'), ...scaleEntries]),
    formatBlock('[data-theme="dark"]', colorEntries('dark')),
  ].join('\n\n');
}

export function auditTokenContrast(theme?: ThemeName): TokenContrastAudit[] {
  const themes: ThemeName[] = theme ? [theme] : ['light', 'dark'];
  const results: TokenContrastAudit[] = [];

  for (const name of themes) {
    const tokens = THEME_TOKENS[name];
    for (const spec of TOKEN_CONTRAST_PAIRS) {
      const fg = tokens[spec.fg];
      const bg = tokens[spec.bg];
      const ratio = contrastRatio(fg, bg);
      const required = WCAG_THRESHOLDS[spec.level];
      results.push({
        theme: name,
        pair: `${spec.fg} / ${spec.bg}`,
        fg,
        bg,
        ratio,
        level: spec.level,
        required,
        pass: ratio >= required,
      });
    }
  }
  return results;
}
