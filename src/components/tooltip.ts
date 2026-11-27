import { LitElement, css, html } from "lit";
import { tokens } from "../internal/styles.js";
import { autoUpdate, place, uid, type Placement } from "../internal/utils.js";

type DescribableTrigger = HTMLElement & { describedByElements?: Element[] };

/**
 * `<halo-tooltip>`: supplementary text for a trigger that already has an
 * accessible name. Opens after a delay on mouse hover, immediately on keyboard
 * focus, never on touch; Escape dismisses it.
 *
 * Accessibility wiring across shadow boundaries:
 * - The bubble (`role="tooltip"`) is a generated *light-DOM* child, slotted into a
 *   top-layer popover, so it lives in the same tree as the trigger and a plain
 *   `aria-describedby` id reference resolves.
 * - When the trigger is a `<halo-button>`, the focusable element is the `<button>`
 *   inside its shadow root. Ids cannot reach out of a shadow root, so the tooltip
 *   hands the bubble over as an element reference (`describedByElements`, backed by
 *   ARIA element reflection).
 *
 * @slot - The trigger element.
 */
export class HaloTooltip extends LitElement {
  static properties = {
    content: {},
    placement: {},
    delay: { type: Number },
    open: { type: Boolean, reflect: true },
  };
  declare content: string;
  declare placement: Placement;
  declare delay: number;
  declare open: boolean;

  private bubble = document.createElement("span");
  private timer?: number;
  private trigger: DescribableTrigger | null = null;
  private stopAutoUpdate?: () => void;

  constructor() {
    super();
    this.content = "";
    this.placement = "top";
    this.delay = 400;
    this.open = false;
    this.bubble.id = uid("halo-tooltip");
    this.bubble.setAttribute("role", "tooltip");
    this.bubble.slot = "bubble";
  }

  connectedCallback() {
    super.connectedCallback();
    if (!this.bubble.isConnected) this.append(this.bubble);
    document.addEventListener("keydown", this.onDocKeyDown);
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    document.removeEventListener("keydown", this.onDocKeyDown);
    window.clearTimeout(this.timer);
    this.stopAutoUpdate?.();
    this.detach();
  }

  private onDocKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Escape" && this.open) this.hide();
  };

  private show(wait: number) {
    window.clearTimeout(this.timer);
    this.timer = window.setTimeout(() => (this.open = true), wait);
  }

  private hide = () => {
    window.clearTimeout(this.timer);
    this.open = false;
  };

  private onPointerEnter = (e: PointerEvent) => {
    if (e.pointerType === "mouse") this.show(this.delay);
  };
  private onFocusIn = () => this.show(0);

  private attach(trigger: DescribableTrigger) {
    this.trigger = trigger;
    trigger.addEventListener("pointerenter", this.onPointerEnter);
    trigger.addEventListener("pointerleave", this.hide);
    trigger.addEventListener("pointerdown", this.hide);
    trigger.addEventListener("focusin", this.onFocusIn);
    trigger.addEventListener("focusout", this.hide);
    if ("describedByElements" in trigger) trigger.describedByElements = [this.bubble];
    else {
      const ids = new Set((trigger.getAttribute("aria-describedby") ?? "").split(/\s+/).filter(Boolean));
      ids.add(this.bubble.id);
      trigger.setAttribute("aria-describedby", [...ids].join(" "));
    }
  }

  private detach() {
    const t = this.trigger;
    if (!t) return;
    t.removeEventListener("pointerenter", this.onPointerEnter);
    t.removeEventListener("pointerleave", this.hide);
    t.removeEventListener("pointerdown", this.hide);
    t.removeEventListener("focusin", this.onFocusIn);
    t.removeEventListener("focusout", this.hide);
    if ("describedByElements" in t) t.describedByElements = [];
    else {
      const ids = (t.getAttribute("aria-describedby") ?? "").split(/\s+/).filter((id) => id && id !== this.bubble.id);
      if (ids.length) t.setAttribute("aria-describedby", ids.join(" "));
      else t.removeAttribute("aria-describedby");
    }
    this.trigger = null;
  }

  private onSlotChange(e: Event) {
    const [el] = (e.target as HTMLSlotElement).assignedElements() as DescribableTrigger[];
    if (el === this.trigger) return;
    this.detach();
    if (el) this.attach(el);
  }

  updated() {
    this.bubble.textContent = this.content;
    const pop = this.renderRoot.querySelector<HTMLElement>("[popover]")!;
    if (this.open && this.trigger && !pop.matches(":popover-open")) {
      pop.showPopover();
      const reposition = () => {
        const side = place(this.trigger!, pop, this.placement, 8);
        pop.dataset.side = side;
      };
      reposition();
      this.stopAutoUpdate = autoUpdate(reposition);
    } else if (!this.open && pop.matches(":popover-open")) {
      pop.hidePopover();
      this.stopAutoUpdate?.();
    }
  }

  render() {
    return html`<slot @slotchange=${this.onSlotChange}></slot>
      <div popover="manual" part="tooltip"><slot name="bubble"></slot></div>`;
  }

  static styles = [
    tokens,
    css`
      :host {
        display: inline-block;
      }
      [popover] {
        position: fixed;
        inset: auto;
        margin: 0;
        max-width: 16rem;
        padding: 0.35rem 0.55rem;
        border: 0;
        border-radius: 6px;
        background: var(--_fg);
        color: var(--_bg);
        font: 500 0.75rem/1.35 var(--_font);
        pointer-events: none;
        animation: in 0.12s var(--_ease);
      }
      @keyframes in {
        from {
          opacity: 0;
          transform: translateY(2px);
        }
      }
    `,
  ];
}

customElements.get("halo-tooltip") || customElements.define("halo-tooltip", HaloTooltip);

declare global {
  interface HTMLElementTagNameMap {
    "halo-tooltip": HaloTooltip;
  }
}
