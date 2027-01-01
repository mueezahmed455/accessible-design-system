import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  auditTokenContrast,
  checkContrast,
  contrastRatio,
  emitCssVariables,
  focusTrapStep,
  parseHex,
  relativeLuminance,
  renderAriaProps,
  renderButtonHtml,
  renderDialogHtml,
  rovingTabindexStep,
  TOKEN_CONTRAST_PAIRS,
  WCAG_THRESHOLDS,
} from '../src/index.ts';

describe('contrast', () => {
  it('parses #RGB and #RRGGBB hex colors case-insensitively', () => {
    assert.deepEqual(parseHex('#fff'), { r: 255, g: 255, b: 255 });
    assert.deepEqual(parseHex(' #0aF '), { r: 0, g: 170, b: 255 });
    assert.deepEqual(parseHex('#1D4eD8'), { r: 29, g: 78, b: 216 });
  });

  it('rejects malformed hex strings', () => {
    assert.throws(() => parseHex(''), RangeError);
    assert.throws(() => parseHex('ffffff'), RangeError);
    assert.throws(() => parseHex('#12345'), RangeError);
    assert.throws(() => parseHex('#gggggg'), RangeError);
    assert.throws(() => parseHex('#ffffffff'), RangeError);
  });

  it('computes exact WCAG 2.1 luminance and extreme contrast ratios', () => {
    assert.equal(relativeLuminance('#000000'), 0);
    assert.equal(relativeLuminance('#ffffff'), 1);
    assert.equal(contrastRatio('#000000', '#ffffff'), 21);
    assert.equal(contrastRatio('#ffffff', '#000000'), 21);
    assert.equal(contrastRatio('#3b82f6', '#3b82f6'), 1);
  });

  it('classifies mid-gray AA/AAA boundaries accurately', () => {
    // #767676 on #ffffff is the classic WCAG AA boundary (~4.54:1)
    const passing = checkContrast('#767676', '#ffffff');
    assert.ok(passing.ratio >= WCAG_THRESHOLDS.AA_NORMAL);
    assert.ok(passing.ratio < 4.55);
    assert.equal(passing.aaNormal, true);
    assert.equal(passing.aaLarge, true);
    assert.equal(passing.aaaNormal, false);
    assert.equal(passing.aaaLarge, true);

    // #777777 on #ffffff falls just under 4.5:1 (~4.48:1)
    const failing = checkContrast('#777777', '#ffffff');
    assert.ok(failing.ratio < WCAG_THRESHOLDS.AA_NORMAL);
    assert.ok(failing.ratio > 4.4);
    assert.equal(failing.aaNormal, false);
    assert.equal(failing.aaLarge, true);
    assert.equal(failing.aaaNormal, false);
    assert.equal(failing.aaaLarge, false);

    // #595959 on #ffffff clears AAA normal (~7.00:1)
    const aaa = checkContrast('#595959', '#ffffff');
    assert.ok(aaa.ratio >= WCAG_THRESHOLDS.AAA_NORMAL);
    assert.equal(aaa.aaaNormal, true);
  });
});

describe('tokens', () => {
  it('passes WCAG requirements for every light and dark semantic token pair', () => {
    const results = auditTokenContrast();
    assert.equal(results.length, TOKEN_CONTRAST_PAIRS.length * 2);
    for (const row of results) {
      assert.equal(
        row.pass,
        true,
        `[${row.theme}] ${row.pair} (${row.fg} on ${row.bg}) ratio ${row.ratio.toFixed(2)} < ${row.required}`,
      );
    }
  });

  it('supports single-theme audits', () => {
    const light = auditTokenContrast('light');
    const dark = auditTokenContrast('dark');
    assert.ok(light.every((r) => r.theme === 'light'));
    assert.ok(dark.every((r) => r.theme === 'dark'));
    assert.equal(light.length, TOKEN_CONTRAST_PAIRS.length);
  });

  it('emits CSS custom properties for light, dark, and scale tokens', () => {
    const css = emitCssVariables();
    assert.match(css, /:root\s*\{/);
    assert.match(css, /\[data-theme="dark"\]\s*\{/);
    assert.match(css, /--ds-color-bg:\s*#ffffff;/);
    assert.match(css, /--ds-color-bg:\s*#0f172a;/);
    assert.match(css, /--ds-color-surface-raised:/);
    assert.match(css, /--ds-space-4:\s*1rem;/);
    assert.match(css, /--ds-focus-width:\s*2px;/);

    const darkOnly = emitCssVariables('dark');
    assert.doesNotMatch(darkOnly, /:root\s*\{/);
    assert.match(darkOnly, /\[data-theme="dark"\]\s*\{/);
  });
});

describe('rovingTabindexStep', () => {
  const items = [
    { id: 'a' },
    { id: 'b', disabled: true },
    { id: 'c', disabled: true },
    { id: 'd' },
    { id: 'e' },
  ];

  it('skips consecutive disabled items and wraps in both directions', () => {
    const forward = rovingTabindexStep(items, 0, 'ArrowRight', 'horizontal');
    assert.equal(forward.activeIndex, 3);
    assert.equal(forward.activeId, 'd');
    assert.deepEqual(forward.tabIndexById, { a: -1, b: -1, c: -1, d: 0, e: -1 });

    const wrapForward = rovingTabindexStep(items, 4, 'ArrowRight', 'horizontal');
    assert.equal(wrapForward.activeIndex, 0);
    assert.equal(wrapForward.activeId, 'a');

    const backward = rovingTabindexStep(items, 3, 'ArrowLeft', 'horizontal');
    assert.equal(backward.activeIndex, 0);

    const wrapBackward = rovingTabindexStep(items, 0, 'ArrowLeft', 'horizontal');
    assert.equal(wrapBackward.activeIndex, 4);
  });

  it('respects orientation and Home/End keys', () => {
    const ignored = rovingTabindexStep(items, 0, 'ArrowDown', 'horizontal');
    assert.equal(ignored.activeIndex, 0);

    const vertical = rovingTabindexStep(items, 0, 'ArrowDown', 'vertical');
    assert.equal(vertical.activeIndex, 3);

    const verticalUp = rovingTabindexStep(items, 0, 'ArrowUp', 'vertical');
    assert.equal(verticalUp.activeIndex, 4);

    const withDisabledEnd = [
      { id: 'x', disabled: true },
      { id: 'y' },
      { id: 'z', disabled: true },
    ];
    assert.equal(rovingTabindexStep(withDisabledEnd, 1, 'Home').activeId, 'y');
    assert.equal(rovingTabindexStep(withDisabledEnd, 1, 'End').activeId, 'y');
  });

  it('handles empty and all-disabled lists cleanly', () => {
    assert.deepEqual(rovingTabindexStep([], 0, 'ArrowRight'), {
      activeIndex: -1,
      activeId: null,
      tabIndexById: {},
    });

    const allDisabled = rovingTabindexStep(
      [{ id: 'a', disabled: true }, { id: 'b', disabled: true }],
      0,
      'ArrowRight',
    );
    assert.equal(allDisabled.activeIndex, -1);
    assert.equal(allDisabled.activeId, null);
    assert.deepEqual(allDisabled.tabIndexById, { a: -1, b: -1 });
  });
});

describe('focusTrapStep', () => {
  const focusables = ['close', 'input', 'submit'];

  it('cycles forward with Tab and backward with Shift+Tab', () => {
    assert.equal(focusTrapStep(focusables, 'close', 'Tab', false), 'input');
    assert.equal(focusTrapStep(focusables, 'submit', 'Tab', false), 'close');
    assert.equal(focusTrapStep(focusables, 'close', 'Tab', true), 'submit');
    assert.equal(focusTrapStep(focusables, 'input', 'Tab', true), 'close');
  });

  it('handles single item, outside focus, empty list, and non-Tab keys', () => {
    assert.equal(focusTrapStep(['only'], 'only', 'Tab', false), 'only');
    assert.equal(focusTrapStep(['only'], 'only', 'Tab', true), 'only');
    assert.equal(focusTrapStep(focusables, 'outside', 'Tab', false), 'close');
    assert.equal(focusTrapStep(focusables, null, 'Tab', true), 'submit');
    assert.equal(focusTrapStep([], 'close', 'Tab', false), null);
    assert.equal(focusTrapStep(focusables, 'input', 'Escape', false), 'input');
  });
});

describe('renderAriaProps and HTML builders', () => {
  it('validates required accessible names for icon-only buttons and dialogs', () => {
    assert.throws(() => renderAriaProps('button', { iconOnly: true }), TypeError);
    assert.throws(() => renderAriaProps('button', { hasVisibleText: false, ariaLabel: '   ' }), TypeError);
    assert.throws(() => renderAriaProps('dialog', {}), TypeError);
    assert.throws(() => renderAriaProps('alertdialog', { ariaLabelledBy: '  ' }), TypeError);
    assert.throws(() => renderAriaProps('   '), TypeError);

    assert.deepEqual(renderAriaProps('button', { iconOnly: true, ariaLabel: 'Close' }), {
      role: 'button',
      'aria-label': 'Close',
    });
    assert.deepEqual(
      renderAriaProps('dialog', { ariaLabelledBy: 'title-id', ariaDescribedBy: 'desc-id' }),
      {
        role: 'dialog',
        'aria-labelledby': 'title-id',
        'aria-describedby': 'desc-id',
        'aria-modal': 'true',
      },
    );
  });

  it('renders accessible escaped HTML snippets', () => {
    const iconBtn = renderButtonHtml({
      iconOnly: true,
      text: '<x>',
      ariaLabel: 'Close "modal"',
    });
    assert.equal(
      iconBtn,
      '<button type="button" aria-label="Close &quot;modal&quot;"><span aria-hidden="true">&lt;x&gt;</span></button>',
    );

    assert.throws(() => renderButtonHtml({ iconOnly: true, text: '×' }), TypeError);

    const dialog = renderDialogHtml({
      id: 'd1',
      ariaLabel: 'Settings',
      bodyHtml: '<p>Hi</p>',
    });
    assert.equal(
      dialog,
      '<div id="d1" tabindex="-1" role="dialog" aria-label="Settings" aria-modal="true"><p>Hi</p></div>',
    );
  });
});
