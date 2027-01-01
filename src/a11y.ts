export interface RovingTabindexItem {
  readonly id: string;
  readonly disabled?: boolean;
}

export type RovingOrientation = 'horizontal' | 'vertical' | 'both';

export interface RovingTabindexState {
  readonly activeIndex: number;
  readonly activeId: string | null;
  readonly tabIndexById: Readonly<Record<string, 0 | -1>>;
}

function findEnabledFrom(
  items: readonly RovingTabindexItem[],
  startIndex: number,
  direction: 1 | -1,
): number {
  const len = items.length;
  for (let offset = 0; offset < len; offset += 1) {
    const idx = (startIndex + offset * direction + len) % len;
    if (!items[idx].disabled) return idx;
  }
  return -1;
}

function buildTabIndexMap(
  items: readonly RovingTabindexItem[],
  activeIndex: number,
): Record<string, 0 | -1> {
  const map: Record<string, 0 | -1> = {};
  for (let i = 0; i < items.length; i += 1) {
    map[items[i].id] = i === activeIndex ? 0 : -1;
  }
  return map;
}

export function rovingTabindexStep(
  items: readonly RovingTabindexItem[],
  activeIndex: number,
  key: string,
  orientation: RovingOrientation = 'both',
): RovingTabindexState {
  if (items.length === 0) {
    return { activeIndex: -1, activeId: null, tabIndexById: {} };
  }

  const firstEnabled = findEnabledFrom(items, 0, 1);
  if (firstEnabled === -1) {
    return { activeIndex: -1, activeId: null, tabIndexById: buildTabIndexMap(items, -1) };
  }

  const current =
    activeIndex >= 0 && activeIndex < items.length && !items[activeIndex].disabled
      ? activeIndex
      : firstEnabled;

  const allowHorizontal = orientation === 'horizontal' || orientation === 'both';
  const allowVertical = orientation === 'vertical' || orientation === 'both';

  let next = current;
  if ((key === 'ArrowRight' && allowHorizontal) || (key === 'ArrowDown' && allowVertical)) {
    next = findEnabledFrom(items, current + 1, 1);
  } else if ((key === 'ArrowLeft' && allowHorizontal) || (key === 'ArrowUp' && allowVertical)) {
    next = findEnabledFrom(items, current - 1, -1);
  } else if (key === 'Home') {
    next = firstEnabled;
  } else if (key === 'End') {
    next = findEnabledFrom(items, items.length - 1, -1);
  }

  return {
    activeIndex: next,
    activeId: items[next].id,
    tabIndexById: buildTabIndexMap(items, next),
  };
}

export function focusTrapStep(
  focusableIds: readonly string[],
  activeId: string | null,
  key: string,
  shiftKey = false,
): string | null {
  if (focusableIds.length === 0) return null;
  if (key !== 'Tab') return activeId;

  const idx = activeId === null ? -1 : focusableIds.indexOf(activeId);
  if (idx === -1) {
    return shiftKey ? focusableIds[focusableIds.length - 1] : focusableIds[0];
  }

  const delta = shiftKey ? -1 : 1;
  const nextIdx = (idx + delta + focusableIds.length) % focusableIds.length;
  return focusableIds[nextIdx];
}

export interface AriaOptions {
  readonly ariaLabel?: string;
  readonly ariaLabelledBy?: string;
  readonly ariaDescribedBy?: string;
  readonly ariaExpanded?: boolean;
  readonly ariaDisabled?: boolean;
  readonly ariaControls?: string;
  readonly ariaModal?: boolean;
  readonly iconOnly?: boolean;
  readonly hasVisibleText?: boolean;
}

function nonEmpty(value: string | undefined): string | undefined {
  if (value === undefined) return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

export function renderAriaProps(
  role: string,
  options: AriaOptions = {},
): Record<string, string> {
  const normalizedRole = role.trim();
  if (!normalizedRole) {
    throw new TypeError('ARIA role must be a non-empty string.');
  }

  const label = nonEmpty(options.ariaLabel);
  const labelledBy = nonEmpty(options.ariaLabelledBy);
  const needsName =
    normalizedRole === 'dialog' ||
    normalizedRole === 'alertdialog' ||
    (normalizedRole === 'button' && (options.iconOnly === true || options.hasVisibleText === false));

  if (needsName && !label && !labelledBy) {
    throw new TypeError(
      `Role "${normalizedRole}" requires a non-empty ariaLabel or ariaLabelledBy accessible name.`,
    );
  }

  const attrs: Record<string, string> = { role: normalizedRole };
  if (label) attrs['aria-label'] = label;
  if (labelledBy) attrs['aria-labelledby'] = labelledBy;

  const describedBy = nonEmpty(options.ariaDescribedBy);
  if (describedBy) attrs['aria-describedby'] = describedBy;

  const controls = nonEmpty(options.ariaControls);
  if (controls) attrs['aria-controls'] = controls;

  if (options.ariaExpanded !== undefined) attrs['aria-expanded'] = String(options.ariaExpanded);
  if (options.ariaDisabled !== undefined) attrs['aria-disabled'] = String(options.ariaDisabled);

  if (normalizedRole === 'dialog' || normalizedRole === 'alertdialog') {
    attrs['aria-modal'] = String(options.ariaModal ?? true);
  }

  return attrs;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function serializeAttrs(attrs: Readonly<Record<string, string>>): string {
  return Object.entries(attrs)
    .map(([key, value]) => `${key}="${escapeHtml(value)}"`)
    .join(' ');
}

export interface ButtonHtmlOptions extends AriaOptions {
  readonly id?: string;
  readonly type?: 'button' | 'submit' | 'reset';
  readonly text?: string;
  readonly disabled?: boolean;
}

export function renderButtonHtml(options: ButtonHtmlOptions): string {
  const text = options.text ?? '';
  const hasVisibleText = text.trim().length > 0 && !options.iconOnly;
  const aria = renderAriaProps('button', {
    ...options,
    hasVisibleText,
  });
  const attrs: Record<string, string> = {
    type: options.type ?? 'button',
    ...aria,
  };
  delete attrs.role; // native <button> already has implicit role="button"
  if (options.id) attrs.id = options.id;
  if (options.disabled) attrs.disabled = 'disabled';

  const inner = options.iconOnly && text ? `<span aria-hidden="true">${escapeHtml(text)}</span>` : escapeHtml(text);
  return `<button ${serializeAttrs(attrs)}>${inner}</button>`;
}

export interface DialogHtmlOptions extends AriaOptions {
  readonly id: string;
  readonly bodyHtml: string;
  readonly alert?: boolean;
}

export function renderDialogHtml(options: DialogHtmlOptions): string {
  const role = options.alert ? 'alertdialog' : 'dialog';
  const aria = renderAriaProps(role, options);
  const attrs: Record<string, string> = {
    id: options.id,
    tabindex: '-1',
    ...aria,
  };
  return `<div ${serializeAttrs(attrs)}>${options.bodyHtml}</div>`;
}
