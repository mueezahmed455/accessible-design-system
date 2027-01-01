import { checkContrast } from './contrast.ts';
import { auditTokenContrast, emitCssVariables } from './tokens.ts';
import {
  focusTrapStep,
  renderButtonHtml,
  renderDialogHtml,
  rovingTabindexStep,
} from './a11y.ts';

console.log('=== Contrast Checks ===');
for (const [fg, bg] of [
  ['#000000', '#ffffff'],
  ['#767676', '#ffffff'],
  ['#777777', '#ffffff'],
]) {
  const res = checkContrast(fg, bg);
  console.log(
    `${fg} on ${bg}: ${res.ratio.toFixed(2)}:1 (AA=${res.aaNormal}, AALarge=${res.aaLarge}, AAA=${res.aaaNormal})`,
  );
}

console.log('\n=== Semantic Token Audit ===');
const audit = auditTokenContrast();
const passed = audit.filter((row) => row.pass).length;
console.log(`${passed}/${audit.length} light+dark semantic pairs pass required WCAG level.`);
for (const row of audit) {
  if (!row.pass) {
    console.log(`FAIL [${row.theme}] ${row.pair}: ${row.ratio.toFixed(2)}:1 < ${row.required}:1`);
  }
}

console.log('\n=== CSS Custom Properties (preview) ===');
console.log(emitCssVariables('light').split('\n').slice(0, 8).join('\n'));
console.log('  ...');

console.log('\n=== Roving Tabindex ===');
const items = [
  { id: 'tab-1' },
  { id: 'tab-2', disabled: true },
  { id: 'tab-3' },
];
const step1 = rovingTabindexStep(items, 0, 'ArrowRight', 'horizontal');
const step2 = rovingTabindexStep(items, step1.activeIndex, 'ArrowRight', 'horizontal');
console.log(`0 -> ArrowRight -> ${step1.activeId} (index ${step1.activeIndex})`);
console.log(`${step1.activeIndex} -> ArrowRight -> ${step2.activeId} (index ${step2.activeIndex})`);

console.log('\n=== Dialog Focus Trap ===');
const focusables = ['close-btn', 'email-input', 'submit-btn'];
console.log(`Tab from submit-btn -> ${focusTrapStep(focusables, 'submit-btn', 'Tab', false)}`);
console.log(`Shift+Tab from close-btn -> ${focusTrapStep(focusables, 'close-btn', 'Tab', true)}`);

console.log('\n=== Accessible HTML Snippets ===');
console.log(renderButtonHtml({ iconOnly: true, text: '×', ariaLabel: 'Close dialog' }));
console.log(
  renderDialogHtml({
    id: 'confirm-modal',
    ariaLabelledBy: 'confirm-title',
    bodyHtml: '<h2 id="confirm-title">Delete item?</h2>',
  }),
);
