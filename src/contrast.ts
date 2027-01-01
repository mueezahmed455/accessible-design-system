export interface Rgb {
  readonly r: number;
  readonly g: number;
  readonly b: number;
}

export type WcagLevel = 'AA_NORMAL' | 'AA_LARGE' | 'AAA_NORMAL' | 'AAA_LARGE';

export const WCAG_THRESHOLDS: Readonly<Record<WcagLevel, number>> = Object.freeze({
  AA_NORMAL: 4.5,
  AA_LARGE: 3.0,
  AAA_NORMAL: 7.0,
  AAA_LARGE: 4.5,
});

export interface ContrastResult {
  readonly foreground: string;
  readonly background: string;
  readonly ratio: number;
  readonly aaNormal: boolean;
  readonly aaLarge: boolean;
  readonly aaaNormal: boolean;
  readonly aaaLarge: boolean;
}

const HEX_SHORT = /^#([0-9a-f]{3})$/i;
const HEX_FULL = /^#([0-9a-f]{6})$/i;

export function parseHex(hex: string): Rgb {
  const input = hex.trim();
  const shortMatch = HEX_SHORT.exec(input);
  if (shortMatch) {
    const [r, g, b] = shortMatch[1].split('').map((ch) => parseInt(ch + ch, 16));
    return { r, g, b };
  }
  const fullMatch = HEX_FULL.exec(input);
  if (fullMatch) {
    const raw = fullMatch[1];
    return {
      r: parseInt(raw.slice(0, 2), 16),
      g: parseInt(raw.slice(2, 4), 16),
      b: parseInt(raw.slice(4, 6), 16),
    };
  }
  throw new RangeError(`Invalid hex color "${hex}". Expected #RGB or #RRGGBB.`);
}

// sRGB transfer threshold from WCAG 2.1 errata / WCAG 2.2; identical to 0.03928 for all 8-bit channels.
function linearizeChannel(channel: number): number {
  const c = channel / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

export function relativeLuminance(hex: string): number {
  const { r, g, b } = parseHex(hex);
  return (
    0.2126 * linearizeChannel(r) +
    0.7152 * linearizeChannel(g) +
    0.0722 * linearizeChannel(b)
  );
}

export function contrastRatio(foreground: string, background: string): number {
  const l1 = relativeLuminance(foreground);
  const l2 = relativeLuminance(background);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

export function checkContrast(foreground: string, background: string): ContrastResult {
  const ratio = contrastRatio(foreground, background);
  return {
    foreground,
    background,
    ratio,
    aaNormal: ratio >= WCAG_THRESHOLDS.AA_NORMAL,
    aaLarge: ratio >= WCAG_THRESHOLDS.AA_LARGE,
    aaaNormal: ratio >= WCAG_THRESHOLDS.AAA_NORMAL,
    aaaLarge: ratio >= WCAG_THRESHOLDS.AAA_LARGE,
  };
}
