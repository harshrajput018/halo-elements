import { LitElement, css, html, nothing } from "lit";
import { tokens } from "../internal/styles.js";

/**
 * `<halo-button>`: a native `<button>` in shadow DOM, so keyboard activation and
 * accessible-name-from-content come for free.
 *
 * A `<button>` inside a shadow root cannot submit the light-DOM form it sits in,
 * so the element is *form-associated*: it gets an ElementInternals handle to its
 * form and calls `requestSubmit()` / `reset()` itself.
 *
 * While `loading`, the button keeps focus (no focus loss mid-action) but is
 * `aria-disabled` + `aria-busy` and swallows clicks.
 *
 * @slot - Label.
 * @slot icon - Leading icon (hidden while loading).
 * @csspart button - The inner `<button>`.
 */
export class HaloButton extends LitElement {
  static formAssociated = true;
  static shadowRootOptions = { ...LitElement.shadowRootOptions, delegatesFocus: true };

  static properties = {
    variant: { reflect: true },
    size: { reflect: true },
    type: {},
    loading: { type: Boolean, reflect: true },
    disabled: { type: Boolean, reflect: true },
    label: {},
    expanded: { type: Boolean },
    haspopup: {},
    pressed: {},
  };

  declare variant: "solid" | "soft" | "outline" | "ghost" | "danger";
  declare size: "sm" | "md" | "lg";
  declare type: "button" | "submit" | "reset";
  declare loading: boolean;
  declare disabled: boolean;
  /** Accessible name for icon-only buttons (applied to the inner <button>). */
  declare label?: string;
  /**
   * ARIA state for the inner <button>. aria-* attributes on the host would not
   * reach the focusable element inside the shadow root, so composite widgets
   * (menu, disclosure, toggle) set these properties instead.
   */
  declare expanded?: boolean;
  declare haspopup?: string;
  declare pressed?: "true" | "false" | "mixed";

  private internals = this.attachInternals();
  private _describedBy: Element[] = [];

  /**
   * Elements that describe this button (e.g. a tooltip). Uses ARIA element
   * reflection: an id reference from inside the shadow root could not reach a
   * light-DOM element, but an element reference can.
   */
  get describedByElements(): Element[] {
    return this._describedBy;
  }
  set describedByElements(els: Element[]) {
    this._describedBy = els;
    this.applyDescribedBy();
  }

  private applyDescribedBy() {
    const button = this.renderRoot?.querySelector("button") as (HTMLButtonElement & { ariaDescribedByElements?: Element[] | null }) | null;
    if (button) button.ariaDescribedByElements = this._describedBy.length ? this._describedBy : null;
  }

  firstUpdated() {
    this.applyDescribedBy();
  }

  constructor() {
    super();
    this.variant = "solid";
    this.size = "md";
    this.type = "button";
    this.loading = false;
    this.disabled = false;
    // Swallow clicks while busy, including ones that land on the host padding.
    this.addEventListener("click", (e) => {
      if (this.loading || this.disabled) e.stopImmediatePropagation();
    }, { capture: true });
  }

  private onClick() {
    if (this.loading || this.disabled) return;
    const form = this.internals.form;
    if (!form) return;
    if (this.type === "submit") form.requestSubmit();
    else if (this.type === "reset") form.reset();
  }

  render() {
    return html`<button
      part="button"
      type="button"
      ?disabled=${this.disabled}
      aria-disabled=${this.loading ? "true" : "false"}
      aria-busy=${this.loading ? "true" : "false"}
      aria-label=${this.label || nothing}
      aria-expanded=${this.expanded === undefined ? nothing : String(this.expanded)}
      aria-haspopup=${this.haspopup || nothing}
      aria-pressed=${this.pressed || nothing}
      @click=${this.onClick}
    >
      ${this.loading ? html`<span class="spinner" aria-hidden="true"></span>` : html`<slot name="icon"></slot>`}
      <slot></slot>
    </button>`;
  }

  static styles = [
    tokens,
    css`
      :host {
        display: inline-flex;
        vertical-align: middle;
      }
      button {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 0.5em;
        width: 100%;
        height: 2.25rem;
        padding: 0 0.95rem;
        border: 1px solid transparent;
        border-radius: var(--_radius-sm);
        font: 500 0.875rem/1 var(--_font);
        cursor: pointer;
        transition: background-color 0.15s, border-color 0.15s, color 0.15s, transform 0.1s;
        background: var(--_accent);
        color: var(--_accent-fg);
      }
      button:hover {
        background: var(--_accent-hover);
      }
      button:active {
        transform: translateY(1px);
      }
      button:focus-visible {
        outline: none;
        box-shadow: var(--_ring);
      }
      button:disabled,
      button[aria-disabled="true"] {
        opacity: 0.55;
        cursor: not-allowed;
        transform: none;
      }
      :host([size="sm"]) button {
        height: 1.875rem;
        padding: 0 0.7rem;
        font-size: 0.8125rem;
      }
      :host([size="lg"]) button {
        height: 2.75rem;
        padding: 0 1.25rem;
        font-size: 0.9375rem;
      }
      :host([variant="soft"]) button {
        background: var(--_accent-soft);
        color: var(--_accent);
      }
      :host([variant="outline"]) button {
        background: transparent;
        border-color: var(--_border-strong);
        color: var(--_fg);
      }
      :host([variant="outline"]) button:hover,
      :host([variant="ghost"]) button:hover {
        background: var(--_surface-2);
      }
      :host([variant="ghost"]) button {
        background: transparent;
        color: var(--_fg);
      }
      :host([variant="danger"]) button {
        background: var(--_danger);
        color: #fff;
      }
      .spinner {
        width: 1em;
        height: 1em;
        border: 2px solid currentColor;
        border-right-color: transparent;
        border-radius: 50%;
        animation: spin 0.7s linear infinite;
      }
      @keyframes spin {
        to {
          transform: rotate(360deg);
        }
      }
    `,
  ];
}

customElements.get("halo-button") || customElements.define("halo-button", HaloButton);

declare global {
  interface HTMLElementTagNameMap {
    "halo-button": HaloButton;
  }
}
