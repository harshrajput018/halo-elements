import { LitElement, css, html } from "lit";
import { floating, tokens } from "../internal/styles.js";
import { Typeahead, autoUpdate, emit, place, type Placement } from "../internal/utils.js";

/**
 * `<halo-menu-item>`: the host itself is the `menuitem` (light DOM), so it sits
 * directly inside the shadow `role="menu"` in the flattened accessibility tree.
 *
 * @slot - Label.
 * @slot icon - Leading icon.
 * @slot shortcut - Keyboard hint (hidden from screen readers).
 */
export class HaloMenuItem extends LitElement {
  static properties = {
    value: { reflect: true },
    disabled: { type: Boolean, reflect: true },
    danger: { type: Boolean, reflect: true },
  };
  declare value: string;
  declare disabled: boolean;
  declare danger: boolean;

  constructor() {
    super();
    this.value = "";
    this.disabled = false;
    this.danger = false;
  }

  connectedCallback() {
    super.connectedCallback();
    this.setAttribute("role", "menuitem");
    this.tabIndex = -1;
    this.addEventListener("pointermove", () => !this.disabled && this.focus({ preventScroll: true }));
  }

  updated() {
    if (this.disabled) this.setAttribute("aria-disabled", "true");
    else this.removeAttribute("aria-disabled");
  }

  render() {
    return html`<span class="icon" aria-hidden="true"><slot name="icon"></slot></span>
      <span class="label"><slot></slot></span>
      <kbd aria-hidden="true"><slot name="shortcut"></slot></kbd>`;
  }

  static styles = [
    tokens,
    css`
      :host {
        display: flex;
        align-items: center;
        gap: 0.6rem;
        padding: 0.45rem 0.6rem;
        border-radius: var(--_radius-sm);
        font-size: 0.875rem;
        cursor: pointer;
        user-select: none;
        outline: none;
      }
      :host(:focus) {
        background: var(--_accent-soft);
      }
      :host([danger]) {
        color: var(--_danger);
      }
      :host([disabled]) {
        opacity: 0.45;
        cursor: not-allowed;
      }
      .icon {
        display: inline-flex;
      }
      .icon:not(:has(*)) {
        display: none;
      }
      .label {
        flex: 1;
      }
      kbd {
        font: 0.75rem var(--_font);
        color: var(--_muted);
      }
    `,
  ];
}

export class HaloMenuSeparator extends LitElement {
  connectedCallback() {
    super.connectedCallback();
    this.setAttribute("role", "separator");
  }
  static styles = css`
    :host {
      display: block;
      height: 1px;
      margin: 4px 0;
      background: var(--halo-border, #e3e3e8);
    }
  `;
}

type Trigger = HTMLElement & { expanded?: boolean; haspopup?: string };

/**
 * `<halo-menu>`: the WAI-ARIA menu-button pattern.
 *
 * - Trigger: Enter/Space/click toggles; ArrowDown opens on the first item, ArrowUp on the last.
 * - Menu: arrows, Home/End, typeahead; Enter/Space activates; Escape closes and returns focus;
 *   Tab closes and lets focus move on; clicking outside closes.
 * - Rendered in the top layer with the Popover API, positioned next to the trigger and
 *   flipped above it when there is no room below.
 *
 * @slot trigger - The button that opens the menu (`<halo-button>` or `<button>`).
 * @slot - `<halo-menu-item>` and `<halo-menu-separator>` elements.
 * @fires halo-select - `detail: { value, item }` when an item is activated. Cancelable.
 */
export class HaloMenu extends LitElement {
  static properties = {
    open: { type: Boolean, reflect: true },
    placement: {},
    label: {},
  };
  declare open: boolean;
  declare placement: Placement;
  declare label: string;

  private typeahead = new Typeahead();
  private stopAutoUpdate?: () => void;

  constructor() {
    super();
    this.open = false;
    this.placement = "bottom-start";
    this.label = "";
  }

  private get trigger(): Trigger | null {
    return this.querySelector<Trigger>(':scope > [slot="trigger"]');
  }
  private get popupEl() {
    return this.renderRoot.querySelector<HTMLElement>("[popover]")!;
  }
  get items() {
    return [...this.querySelectorAll<HaloMenuItem>(":scope > halo-menu-item")];
  }
  private get enabledItems() {
    return this.items.filter((i) => !i.disabled);
  }

  connectedCallback() {
    super.connectedCallback();
    document.addEventListener("pointerdown", this.onDocumentPointerDown, true);
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    document.removeEventListener("pointerdown", this.onDocumentPointerDown, true);
    this.stopAutoUpdate?.();
  }

  /** Opens the menu and focuses the first (or last) enabled item. */
  show(focus: "first" | "last" = "first") {
    this.open = true;
    this.updateComplete.then(() => {
      const items = this.enabledItems;
      (focus === "last" ? items[items.length - 1] : items[0])?.focus({ preventScroll: true });
    });
  }

  /** Closes the menu; by default returns focus to the trigger. */
  hide(returnFocus = true) {
    if (!this.open) return;
    this.open = false;
    if (returnFocus) this.trigger?.focus();
  }

  updated() {
    this.syncTrigger();
    const pop = this.popupEl;
    if (this.open && !pop.matches(":popover-open")) {
      pop.showPopover();
      const reposition = () => this.trigger && place(this.trigger, pop, this.placement, 6);
      reposition();
      this.stopAutoUpdate = autoUpdate(reposition);
    } else if (!this.open && pop.matches(":popover-open")) {
      pop.hidePopover();
      this.stopAutoUpdate?.();
    }
  }

  private syncTrigger() {
    const t = this.trigger;
    if (!t) return;
    if (t.localName.includes("-") && "haspopup" in t) {
      // Custom-element button: set state on its inner focusable element.
      t.haspopup = "menu";
      t.expanded = this.open;
    } else {
      t.setAttribute("aria-haspopup", "menu");
      t.setAttribute("aria-expanded", String(this.open));
    }
  }

  private onTriggerClick = () => (this.open ? this.hide() : this.show());

  private onTriggerKeyDown = (e: KeyboardEvent) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      this.show(e.key === "ArrowUp" ? "last" : "first");
    }
  };

  private onDocumentPointerDown = (e: PointerEvent) => {
    if (this.open && !e.composedPath().includes(this)) this.hide(false);
  };

  private activate(item: HaloMenuItem) {
    if (item.disabled) return;
    const proceed = emit(this, "halo-select", { value: item.value, item }, true);
    if (proceed) this.hide();
  }

  private onMenuKeyDown(e: KeyboardEvent) {
    const items = this.enabledItems;
    const current = items.indexOf(e.target as HaloMenuItem);
    const move = (to: number) => {
      e.preventDefault();
      items[(to + items.length) % items.length]?.focus();
    };
    switch (e.key) {
      case "ArrowDown":
        return move(current + 1);
      case "ArrowUp":
        return move(current - 1);
      case "Home":
        return move(0);
      case "End":
        return move(items.length - 1);
      case "Escape":
        e.preventDefault();
        e.stopPropagation();
        return this.hide();
      case "Tab":
        return this.hide(false);
      case "Enter":
      case " ":
        e.preventDefault();
        if (current >= 0) this.activate(items[current]);
        return;
    }
    const hit = this.typeahead.match(
      e.key,
      items.map((i) => i.textContent ?? ""),
      current,
    );
    if (hit >= 0) {
      e.preventDefault();
      items[hit].focus();
    }
  }

  private onMenuClick(e: MouseEvent) {
    const item = (e.target as Element).closest?.("halo-menu-item");
    if (item && this.items.includes(item)) this.activate(item);
  }

  private onTriggerSlotChange(e: Event) {
    const [t] = (e.target as HTMLSlotElement).assignedElements() as HTMLElement[];
    if (!t) return;
    t.removeEventListener("click", this.onTriggerClick);
    t.removeEventListener("keydown", this.onTriggerKeyDown);
    t.addEventListener("click", this.onTriggerClick);
    t.addEventListener("keydown", this.onTriggerKeyDown);
    this.syncTrigger();
  }

  render() {
    // The trigger lives in light DOM and the menu in shadow DOM, so
    // aria-labelledby/aria-controls cannot point across; label the menu by value instead.
    const label = this.label || this.trigger?.textContent?.trim() || "Menu";
    return html`<slot name="trigger" @slotchange=${this.onTriggerSlotChange}></slot>
      <div popover="manual" role="menu" part="menu" aria-label=${label} @keydown=${this.onMenuKeyDown} @click=${this.onMenuClick}>
        <slot></slot>
      </div>`;
  }

  static styles = [
    tokens,
    floating,
    css`
      :host {
        display: inline-block;
      }
    `,
  ];
}

customElements.get("halo-menu-item") || customElements.define("halo-menu-item", HaloMenuItem);
customElements.get("halo-menu-separator") || customElements.define("halo-menu-separator", HaloMenuSeparator);
customElements.get("halo-menu") || customElements.define("halo-menu", HaloMenu);

declare global {
  interface HTMLElementTagNameMap {
    "halo-menu": HaloMenu;
    "halo-menu-item": HaloMenuItem;
    "halo-menu-separator": HaloMenuSeparator;
  }
}
