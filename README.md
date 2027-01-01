# accessible-design-system

[![CI](https://github.com/mueezahmed455/accessible-design-system/actions/workflows/ci.yml/badge.svg)](https://github.com/mueezahmed455/accessible-design-system/actions/workflows/ci.yml)

Zero-dependency design tokens, exact WCAG 2.1 contrast auditing, CSS custom-property emission, ARIA keyboard navigation state machines, and accessible HTML snippet builders.

## Scope

This package ships the framework-agnostic core:

- **Contrast engine (`src/contrast.ts`)**: `#RGB`/`#RRGGBB` parser, sRGB linearization, exact relative-luminance contrast ratio `(L1 + 0.05) / (L2 + 0.05)`, and AA/AAA checks (`4.5:1` AA normal, `3.0:1` AA large, `7.0:1` AAA normal, `4.5:1` AAA large).
- **Semantic tokens (`src/tokens.ts`)**: Light and dark color palettes, spacing/radius/typography scales, `emitCssVariables()`, and `auditTokenContrast()`.
- **Accessibility helpers (`src/a11y.ts`)**: `rovingTabindexStep()`, `focusTrapStep()`, `renderAriaProps()` (enforcing required accessible names on icon-only buttons and dialogs), plus `renderButtonHtml()` and `renderDialogHtml()`.

React, Radix, Storybook, Playwright, and axe integrations are intentionally out of scope and belong in future consumer wrappers.

## Requirements

- Node.js >= 24 (uses native erasable TypeScript and `node:test` with zero npm dependencies)

## Usage

```sh
node --test
node src/demo.ts
```

## License

MIT — Copyright (c) 2027 Mueez Ahmed
