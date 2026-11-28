# Halo Elements

[![test](https://github.com/harshrajput018/halo-elements/actions/workflows/test.yml/badge.svg)](https://github.com/harshrajput018/halo-elements/actions/workflows/test.yml)

Accessible, framework-agnostic **Web Components** built with [Lit](https://lit.dev) on the
[WAI-ARIA Authoring Practices](https://www.w3.org/WAI/ARIA/apg/). One set of `<halo-*>` tags that works
in React, Vue, Angular, Svelte or plain HTML.

It is the Web Components version of [Halo UI](https://github.com/harshrajput018/halo-ui) (React). The
behaviour is the same; the interesting part is making accessibility work **across shadow DOM boundaries**.

```bash
npm install halo-elements
```

```html
<script type="module">import "halo-elements";</script>
<link rel="stylesheet" href="node_modules/halo-elements/dist/halo-theme.css" /> <!-- optional: dark mode tokens -->

<form>
  <halo-text-field name="email" label="Work email" type="email" required></halo-text-field>
  <halo-switch name="news">Product updates</halo-switch>
  <halo-button type="submit">Create account</halo-button>
</form>
```

| Element | Pattern highlights |
|---|---|
| `<halo-button>` | 5 variants, 3 sizes; form-associated (`type="submit"` works from shadow DOM); loading keeps focus |
| `<halo-text-field>` | Label, hint and error linked by id; `error` makes the outer form invalid |
| `<halo-checkbox>`, `<halo-switch>` | Native input underneath; `indeterminate`; reset with the form |
| `<halo-combobox>` | `aria-activedescendant`, list autocomplete, live result count, Esc-to-clear, form value |
| `<halo-tabs>` | Roving tabindex, automatic or manual activation, vertical orientation |
| `<halo-menu>` | Menu-button pattern, typeahead, skips disabled items, flips above when there is no room |
| `<halo-tooltip>` | Hover delay, instant on focus, Esc dismiss, ignores touch |
| `<halo-dialog>` | Native `<dialog>` + `showModal()`, initial focus, focus restore, scroll lock, `alert` mode |
| `<halo-toaster>` | Polite `status` / assertive `alert`, pause on hover and focus, F8 to jump |

## The hard part: ARIA and shadow DOM

ARIA relationships (`for`, `aria-labelledby`, `aria-describedby`, `aria-controls`,
`aria-activedescendant`) are **id references, and ids do not cross shadow roots**. Each component picks
one of four strategies:

1. **Keep related nodes in one shadow root.** Text field, checkbox, switch and combobox render the native
   input together with its label, hint, error and listbox, so every id reference resolves locally.
   `ElementInternals` then reports value and validity to the outer `<form>`.
2. **Put roles on light-DOM hosts.** `<halo-tab>`, `<halo-tab-panel>` and `<halo-menu-item>` set `role`,
   `id`, `aria-controls` and `aria-labelledby` on themselves. They all live in the same light tree, so the
   links work, and in the flattened tree they still sit inside the shadow `role="tablist"` / `role="menu"`.
3. **Element references instead of ids.** A tooltip on a `<halo-button>` must describe the `<button>`
   *inside* its shadow root. An id cannot reach out of a shadow root, but ARIA element reflection
   (`ariaDescribedByElements`) can, so the button exposes a `describedByElements` property.
4. **Forward state through properties.** `aria-expanded` set on a `<halo-button>` host would not reach the
   focusable inner `<button>`, so the menu sets `expanded` / `haspopup` properties that the button renders
   onto its inner element.

Where a relationship genuinely cannot be expressed (a light-DOM trigger cannot `aria-controls` a menu
inside another shadow root), the component labels by value instead and the gap is documented in the source.

## Platform features used
- **Form-associated custom elements** (`static formAssociated`, `attachInternals()`, `setFormValue`,
  `setValidity`, `formResetCallback`, `formDisabledCallback`).
- **Native `<dialog>`** for the modal: real inert background, top layer and Escape handling, no portal.
- **Popover API** (`popover="manual"`) for menus, listboxes and tooltips: top-layer rendering without
  z-index wars, positioned next to the trigger and flipped when it would overflow.
- **`delegatesFocus`** so focusing a host focuses its inner control.
- **CSS custom properties** inherit through shadow roots: setting `--halo-accent` re-themes everything.
  `color-mix()` derives hover and soft tints.

## Tests
25 tests run in **Chromium, Firefox and WebKit** with Web Test Runner + Playwright and
`@open-wc/testing`, using real keyboard input (`sendKeys`) and an **axe-core** scan per component. They
cover form submission and reset through `ElementInternals`, roving focus, typeahead,
`aria-activedescendant`, focus restore into a shadow root, live regions and pausable timers.

The axe scan caught a real bug while porting: toasts had `role="status"` on the `<li>`, which breaks the
list's semantics. The live role now wraps only the message text.

```bash
npm install
npx playwright install chromium firefox webkit
npm test            # 3 browsers
npm run dev         # demo page
npm run build       # ESM bundle + .d.ts → dist/
```

Size: about **11 kB min+gzip** for all components, plus Lit (~6 kB) if your app does not already use it.

## License
MIT
