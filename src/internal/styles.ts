import { css } from "lit";

/**
 * Custom properties inherit through shadow roots, so the public `--halo-*` tokens
 * set on :root (see halo-theme.css) theme every component. Each component reads
 * private `--_*` aliases with light-theme fallbacks, so the library also works with
 * no theme file at all.
 */
export const tokens = css`
  :host {
    --_accent: var(--halo-accent, #6d5efc);
    --_accent-fg: var(--halo-accent-fg, #ffffff);
    --_accent-hover: var(--halo-accent-hover, color-mix(in oklab, var(--_accent) 88%, black));
    --_accent-soft: var(--halo-accent-soft, color-mix(in oklab, var(--_accent) 14%, transparent));
    --_bg: var(--halo-bg, #ffffff);
    --_surface: var(--halo-surface, #ffffff);
    --_surface-2: var(--halo-surface-2, #f5f5f7);
    --_fg: var(--halo-fg, #18181b);
    --_muted: var(--halo-muted, #63636e);
    --_border: var(--halo-border, #e3e3e8);
    --_border-strong: var(--halo-border-strong, #c9c9d1);
    --_danger: var(--halo-danger, #dc2626);
    --_success: var(--halo-success, #15803d);
    --_overlay: var(--halo-overlay, rgb(10 10 15 / 0.45));
    --_ring: 0 0 0 2px var(--_bg), 0 0 0 4px var(--_accent);
    --_radius: var(--halo-radius, 10px);
    --_radius-sm: var(--halo-radius-sm, 7px);
    --_shadow: var(--halo-shadow, 0 1px 2px rgb(0 0 0 / 0.06), 0 8px 24px -6px rgb(0 0 0 / 0.16));
    --_font: var(--halo-font, Inter, ui-sans-serif, system-ui, -apple-system, sans-serif);
    --_ease: var(--halo-ease, cubic-bezier(0.2, 0.8, 0.2, 1));
    font-family: var(--_font);
    color: var(--_fg);
  }
  :host([hidden]) {
    display: none !important;
  }
  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip: rect(0 0 0 0);
    white-space: nowrap;
  }
  @media (prefers-reduced-motion: reduce) {
    *,
    *::before,
    *::after {
      animation-duration: 0.01ms !important;
      transition-duration: 0.01ms !important;
    }
  }
`;

/** Shared look for floating surfaces rendered with the Popover API (menus, listboxes). */
export const floating = css`
  [popover] {
    position: fixed;
    inset: auto;
    margin: 0;
    padding: 4px;
    min-width: 11rem;
    max-height: min(20rem, 60vh);
    overflow: auto;
    background: var(--_surface);
    color: var(--_fg);
    border: 1px solid var(--_border);
    border-radius: var(--_radius);
    box-shadow: var(--_shadow);
    font: 0.875rem/1.4 var(--_font);
  }
  [popover]:popover-open {
    animation: halo-pop 0.14s var(--_ease);
  }
  @keyframes halo-pop {
    from {
      opacity: 0;
      transform: translateY(-4px) scale(0.98);
    }
  }
`;
