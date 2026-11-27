import { LitElement, css, html, nothing, type PropertyValues } from "lit";
import { tokens } from "../internal/styles.js";
import { emit } from "../internal/utils.js";

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"]), [contenteditable="true"], halo-button:not([disabled]), halo-text-field:not([disabled]), halo-switch:not([disabled]), halo-checkbox:not([disabled])';

/** The real focused element, looking through shadow roots. */
function deepActiveElement(): HTMLElement | null {
  let el = document.activeElement as HTMLElement | null;
  while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement as HTMLElement;
  return el;
}

let openCount = 0;

/**
 * `<halo-dialog>`: built on the native `<dialog>` + `showModal()`, which gives a
 * real focus trap (everything outside becomes inert), top-layer rendering (no
 * z-index wars, no portal) and Escape handling.
 *
 * What it adds on top:
 * - Initial focus that understands slotted content: `[autofocus]` in the body,
 *   else the first focusable slotted element, else the close button.
 * - Focus restore to the exact element that opened it, even inside a shadow root.
 * - Page scroll lock without the layout shift from the disappearing scrollbar.
 * - `alert` mode (`role="alertdialog"`) that ignores outside clicks, for
 *   destructive confirmations.
 *
 * @slot - Body.
 * @slot footer - Actions.
 * @fires halo-close - After the dialog closes (Escape, outside click, close button or `open = false`).
 */
export class HaloDialog extends LitElement {
  static properties = {
    open: { type: Boolean, reflect: true },
    heading: {},
    description: {},
    alert: { type: Boolean },
    size: { reflect: true },
    hasFooter: { state: true },
  };
  declare open: boolean;
  declare heading: string;
  declare description: string;
  declare alert: boolean;
  declare size: "sm" | "md" | "lg";
  declare hasFooter: boolean;

  private returnFocus: HTMLElement | null = null;
  private prevOverflow = "";
  private prevPadding = "";

  constructor() {
    super();
    this.open = false;
    this.heading = "";
    this.description = "";
    this.alert = false;
    this.size = "md";
    this.hasFooter = false;
  }

  private get dialog() {
    return this.renderRoot.querySelector("dialog")!;
  }

  show() {
    this.open = true;
  }
  close() {
    this.open = false;
  }

  updated(changed: PropertyValues<this>) {
    if (!changed.has("open")) return;
    const dialog = this.dialog;
    if (this.open && !dialog.open) {
      this.returnFocus = deepActiveElement();
      dialog.showModal();
      this.lockScroll();
      this.focusInitial();
    } else if (!this.open && changed.get("open") === true) {
      if (dialog.open) dialog.close();
      this.afterClose();
    }
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    if (this.open) this.unlockScroll();
  }

  private focusInitial() {
    const slotted = (name?: string) => {
      const slot = this.renderRoot.querySelector<HTMLSlotElement>(name ? `slot[name="${name}"]` : "slot:not([name])");
      return (slot?.assignedElements({ flatten: true }) ?? []) as HTMLElement[];
    };
    const candidates = [...slotted(), ...slotted("footer")];
    const find = (sel: string) => {
      for (const el of candidates) {
        if (el.matches(sel)) return el;
        const inner = el.querySelector<HTMLElement>(sel);
        if (inner) return inner;
      }
      return null;
    };
    const target = find("[autofocus]") ?? find(FOCUSABLE) ?? this.renderRoot.querySelector<HTMLElement>(".close");
    target?.focus({ preventScroll: true });
  }

  private lockScroll() {
    if (openCount++ > 0) return;
    const { documentElement: root } = document;
    const gap = window.innerWidth - root.clientWidth;
    this.prevOverflow = root.style.overflow;
    this.prevPadding = root.style.paddingRight;
    root.style.overflow = "hidden";
    if (gap > 0) root.style.paddingRight = `${gap}px`;
  }

  private unlockScroll() {
    if (--openCount > 0) return;
    const { documentElement: root } = document;
    root.style.overflow = this.prevOverflow;
    root.style.paddingRight = this.prevPadding;
  }

  private afterClose() {
    this.unlockScroll();
    const target = this.returnFocus;
    this.returnFocus = null;
    if (target?.isConnected) target.focus({ preventScroll: true });
    emit(this, "halo-close");
  }

  /** Native close (Escape → cancel → close, or form[method=dialog]). */
  private onNativeClose() {
    if (this.open) this.open = false;
  }

  private onPointerDown(e: PointerEvent) {
    // A pointerdown whose target is the <dialog> itself landed on the backdrop area.
    if (e.target === this.dialog && !this.alert) {
      const r = this.dialog.getBoundingClientRect();
      const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
      if (!inside) this.open = false;
    }
  }

  render() {
    return html`<dialog
      part="dialog"
      role=${this.alert ? "alertdialog" : nothing}
      aria-labelledby="title"
      aria-describedby=${this.description ? "desc" : nothing}
      @close=${this.onNativeClose}
      @pointerdown=${this.onPointerDown}
    >
      <h2 id="title" part="heading">${this.heading}</h2>
      ${this.description ? html`<p id="desc" class="desc">${this.description}</p>` : nothing}
      <div class="body"><slot></slot></div>
      <div class="footer" ?hidden=${!this.hasFooter}>
        <slot name="footer" @slotchange=${(e: Event) => (this.hasFooter = (e.target as HTMLSlotElement).assignedElements().length > 0)}></slot>
      </div>
      <button type="button" class="close" aria-label="Close" @click=${() => (this.open = false)}>
        <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
          <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
        </svg>
      </button>
    </dialog>`;
  }

  static styles = [
    tokens,
    css`
      dialog {
        width: min(32rem, calc(100vw - 2rem));
        max-height: calc(100dvh - 2rem);
        padding: 1.5rem;
        border: 1px solid var(--_border);
        border-radius: calc(var(--_radius) + 4px);
        background: var(--_surface);
        color: var(--_fg);
        box-shadow: var(--_shadow);
        font-family: var(--_font);
        overflow: auto;
      }
      dialog[open] {
        animation: in 0.18s var(--_ease);
      }
      dialog::backdrop {
        background: var(--_overlay);
        animation: fade 0.18s;
      }
      :host([size="sm"]) dialog {
        width: min(24rem, calc(100vw - 2rem));
      }
      :host([size="lg"]) dialog {
        width: min(44rem, calc(100vw - 2rem));
      }
      h2 {
        margin: 0 2rem 0.35rem 0;
        font-size: 1.125rem;
        font-weight: 600;
      }
      .desc {
        margin: 0 0 1rem;
        color: var(--_muted);
        font-size: 0.875rem;
        line-height: 1.5;
      }
      .body {
        font-size: 0.875rem;
        line-height: 1.5;
      }
      .footer {
        display: flex;
        justify-content: flex-end;
        gap: 0.5rem;
        margin-top: 1.25rem;
      }
      .footer[hidden] {
        display: none;
      }
      .close {
        position: absolute;
        top: 1rem;
        right: 1rem;
        display: grid;
        place-items: center;
        width: 2rem;
        height: 2rem;
        border: 0;
        border-radius: var(--_radius-sm);
        background: transparent;
        color: var(--_muted);
        cursor: pointer;
      }
      .close:hover {
        background: var(--_surface-2);
        color: var(--_fg);
      }
      .close:focus-visible {
        outline: none;
        box-shadow: var(--_ring);
      }
      @keyframes in {
        from {
          opacity: 0;
          transform: translateY(8px) scale(0.98);
        }
      }
      @keyframes fade {
        from {
          opacity: 0;
        }
      }
    `,
  ];
}

customElements.get("halo-dialog") || customElements.define("halo-dialog", HaloDialog);

declare global {
  interface HTMLElementTagNameMap {
    "halo-dialog": HaloDialog;
  }
}
