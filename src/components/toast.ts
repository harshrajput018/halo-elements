import { LitElement, css, html, nothing } from "lit";
import { repeat } from "lit/directives/repeat.js";
import { tokens } from "../internal/styles.js";

export type ToastOptions = {
  title: string;
  description?: string;
  variant?: "default" | "success" | "error";
  action?: { label: string; onClick: () => void };
  /** ms before auto-dismiss; 0 keeps it until closed. Errors default to 0. */
  duration?: number;
};

type ToastItem = ToastOptions & { id: number; remaining: number; started: number; timer?: number; paused: boolean };

let nextId = 1;

/**
 * `<halo-toaster>`: put one on the page and call `toaster.toast({...})`.
 *
 * - Success/default toasts are `role="status"` (polite); errors are `role="alert"`
 *   (assertive) and stay until dismissed, since an error must not vanish before it is read.
 *   The live role wraps only the message text, not the <li>: a list item must keep its
 *   listitem role, and the action/close buttons should not be read as part of the message.
 * - The countdown pauses while the pointer is over a toast or focus is inside it
 *   (WCAG 2.2.1 Timing Adjustable).
 * - F8 moves keyboard focus to the newest toast; Escape dismisses the focused one.
 * - At most `max` toasts are shown; the oldest are dropped first.
 */
export class HaloToaster extends LitElement {
  static properties = {
    max: { type: Number },
    items: { state: true },
  };
  declare max: number;
  declare items: ToastItem[];

  constructor() {
    super();
    this.max = 3;
    this.items = [];
  }

  connectedCallback() {
    super.connectedCallback();
    document.addEventListener("keydown", this.onDocKeyDown);
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    document.removeEventListener("keydown", this.onDocKeyDown);
    this.items.forEach((t) => window.clearTimeout(t.timer));
  }

  /** Shows a toast and returns its id. */
  toast(options: ToastOptions): number {
    const duration = options.duration ?? (options.variant === "error" ? 0 : 5000);
    const item: ToastItem = { ...options, duration, id: nextId++, remaining: duration, started: 0, paused: false };
    const next = [...this.items, item];
    next.slice(0, Math.max(0, next.length - this.max)).forEach((t) => window.clearTimeout(t.timer));
    this.items = next.slice(-this.max);
    this.resume(item);
    return item.id;
  }

  /** Removes a toast by id. */
  dismiss(id: number) {
    const item = this.items.find((t) => t.id === id);
    if (item) window.clearTimeout(item.timer);
    this.items = this.items.filter((t) => t.id !== id);
  }

  private resume(item: ToastItem) {
    if (!item.duration) return;
    item.paused = false;
    item.started = Date.now();
    window.clearTimeout(item.timer);
    item.timer = window.setTimeout(() => this.dismiss(item.id), item.remaining);
    this.requestUpdate();
  }

  private pause(item: ToastItem) {
    if (!item.duration || item.paused) return;
    item.paused = true;
    window.clearTimeout(item.timer);
    item.remaining -= Date.now() - item.started;
    this.requestUpdate();
  }

  private onDocKeyDown = (e: KeyboardEvent) => {
    if (e.key !== "F8") return;
    const last = this.renderRoot.querySelector<HTMLElement>("li:last-child");
    if (last) {
      e.preventDefault();
      last.focus();
    }
  };

  render() {
    return html`<section aria-label="Notifications (F8)" part="region">
      <ol>
        ${repeat(
          this.items,
          (t) => t.id,
          (t) => html`<li
            tabindex="-1"
            data-variant=${t.variant ?? "default"}
            @pointerenter=${() => this.pause(t)}
            @pointerleave=${() => !(this.renderRoot as ShadowRoot).activeElement?.closest?.("li") && this.resume(t)}
            @focusin=${() => this.pause(t)}
            @focusout=${(e: FocusEvent) => !(e.currentTarget as HTMLElement).contains(e.relatedTarget as Node) && this.resume(t)}
            @keydown=${(e: KeyboardEvent) => e.key === "Escape" && this.dismiss(t.id)}
          >
            <div class="text" role=${t.variant === "error" ? "alert" : "status"} aria-atomic="true">
              <p class="title">${t.title}</p>
              ${t.description ? html`<p class="desc">${t.description}</p>` : nothing}
            </div>
            ${t.action
              ? html`<button
                  type="button"
                  class="action"
                  @click=${() => {
                    t.action!.onClick();
                    this.dismiss(t.id);
                  }}
                >
                  ${t.action.label}
                </button>`
              : nothing}
            <button type="button" class="close" aria-label="Dismiss notification" @click=${() => this.dismiss(t.id)}>
              <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
                <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
              </svg>
            </button>
            ${t.duration
              ? html`<span
                  class="timer"
                  aria-hidden="true"
                  style="animation-duration:${t.duration}ms;animation-play-state:${t.paused ? "paused" : "running"}"
                ></span>`
              : nothing}
          </li>`,
        )}
      </ol>
    </section>`;
  }

  static styles = [
    tokens,
    css`
      section {
        position: fixed;
        right: 1rem;
        bottom: 1rem;
        z-index: 2147483000;
        width: min(22rem, calc(100vw - 2rem));
      }
      ol {
        display: grid;
        gap: 0.5rem;
        margin: 0;
        padding: 0;
        list-style: none;
      }
      li {
        position: relative;
        display: flex;
        align-items: flex-start;
        gap: 0.75rem;
        padding: 0.85rem 0.85rem 0.85rem 1rem;
        overflow: hidden;
        border: 1px solid var(--_border);
        border-radius: var(--_radius);
        background: var(--_surface);
        box-shadow: var(--_shadow);
        animation: in 0.22s var(--_ease);
      }
      li:focus-visible {
        outline: none;
        box-shadow: var(--_ring);
      }
      li[data-variant="success"] {
        border-left: 3px solid var(--_success);
      }
      li[data-variant="error"] {
        border-left: 3px solid var(--_danger);
      }
      .text {
        flex: 1;
      }
      p {
        margin: 0;
        font-size: 0.875rem;
      }
      .title {
        font-weight: 600;
      }
      .desc {
        margin-top: 0.15rem;
        color: var(--_muted);
        font-size: 0.8125rem;
      }
      button {
        border: 0;
        font: 500 0.8125rem var(--_font);
        cursor: pointer;
      }
      button:focus-visible {
        outline: none;
        box-shadow: var(--_ring);
      }
      .action {
        height: 1.875rem;
        padding: 0 0.7rem;
        border-radius: var(--_radius-sm);
        background: var(--_accent-soft);
        color: var(--_accent);
      }
      .close {
        display: grid;
        place-items: center;
        width: 1.5rem;
        height: 1.5rem;
        border-radius: 6px;
        background: transparent;
        color: var(--_muted);
      }
      .timer {
        position: absolute;
        left: 0;
        bottom: 0;
        height: 2px;
        width: 100%;
        background: var(--_accent);
        transform-origin: left;
        animation: countdown linear forwards;
      }
      @keyframes countdown {
        to {
          transform: scaleX(0);
        }
      }
      @keyframes in {
        from {
          opacity: 0;
          transform: translateY(8px);
        }
      }
    `,
  ];
}

customElements.get("halo-toaster") || customElements.define("halo-toaster", HaloToaster);

declare global {
  interface HTMLElementTagNameMap {
    "halo-toaster": HaloToaster;
  }
}
