import { LitElement, css, html } from "lit";
import { tokens } from "../internal/styles.js";
import { ensureId, emit } from "../internal/utils.js";

/**
 * `<halo-tab>` and `<halo-tab-panel>` hosts carry `role`, `id`, `aria-controls` and
 * `aria-labelledby` themselves, in light DOM. That is deliberate: id references
 * cannot cross shadow roots, and every tab/panel pair lives in the same (light)
 * tree, so the references resolve.
 */
export class HaloTab extends LitElement {
  static properties = {
    value: { reflect: true },
    disabled: { type: Boolean, reflect: true },
    selected: { type: Boolean, reflect: true },
  };
  declare value: string;
  declare disabled: boolean;
  declare selected: boolean;

  constructor() {
    super();
    this.value = "";
    this.disabled = false;
    this.selected = false;
  }

  connectedCallback() {
    super.connectedCallback();
    this.slot = "tab";
    this.setAttribute("role", "tab");
    ensureId(this, "halo-tab");
  }

  updated() {
    this.setAttribute("aria-selected", String(this.selected));
    this.tabIndex = this.selected && !this.disabled ? 0 : -1;
    if (this.disabled) this.setAttribute("aria-disabled", "true");
    else this.removeAttribute("aria-disabled");
  }

  render() {
    return html`<slot></slot>`;
  }

  static styles = [
    tokens,
    css`
      :host {
        position: relative;
        display: inline-flex;
        align-items: center;
        height: 2.5rem;
        padding: 0 0.9rem;
        font-size: 0.875rem;
        font-weight: 500;
        color: var(--_muted);
        cursor: pointer;
        user-select: none;
        border-radius: var(--_radius-sm) var(--_radius-sm) 0 0;
        transition: color 0.15s;
      }
      :host(:hover) {
        color: var(--_fg);
      }
      :host([selected]) {
        color: var(--_fg);
      }
      :host([selected])::after {
        content: "";
        position: absolute;
        left: 0.5rem;
        right: 0.5rem;
        bottom: -1px;
        height: 2px;
        border-radius: 2px;
        background: var(--_accent);
      }
      :host(:focus-visible) {
        outline: none;
        box-shadow: var(--_ring);
      }
      :host([disabled]) {
        opacity: 0.45;
        cursor: not-allowed;
      }
    `,
  ];
}

export class HaloTabPanel extends LitElement {
  static properties = { value: { reflect: true } };
  declare value: string;

  constructor() {
    super();
    this.value = "";
  }

  connectedCallback() {
    super.connectedCallback();
    this.setAttribute("role", "tabpanel");
    ensureId(this, "halo-tabpanel");
    // A panel with no focusable content must itself be reachable with Tab.
    if (!this.hasAttribute("tabindex")) this.tabIndex = 0;
  }

  render() {
    return html`<slot></slot>`;
  }

  static styles = [
    tokens,
    css`
      :host {
        display: block;
        padding: 1rem 0.25rem;
      }
      :host(:focus-visible) {
        outline: none;
        box-shadow: var(--_ring);
        border-radius: var(--_radius-sm);
      }
    `,
  ];
}

/**
 * `<halo-tabs>`: WAI-ARIA tabs with roving tabindex. Only the selected tab is in
 * the Tab order; arrow keys, Home and End move between tabs, skipping disabled ones.
 *
 * `activation="manual"` makes arrows move focus only (Enter/Space selects), for
 * panels that are expensive to render.
 *
 * @fires halo-change - `detail: { value }` when the selected tab changes.
 */
export class HaloTabs extends LitElement {
  static properties = {
    value: { reflect: true },
    label: {},
    activation: {},
    orientation: { reflect: true },
  };
  declare value: string;
  declare label: string;
  declare activation: "automatic" | "manual";
  declare orientation: "horizontal" | "vertical";

  constructor() {
    super();
    this.value = "";
    this.label = "";
    this.activation = "automatic";
    this.orientation = "horizontal";
    this.addEventListener("click", (e) => {
      const tab = (e.target as Element).closest?.("halo-tab");
      if (tab && this.tabs.includes(tab) && !tab.disabled) this.select(tab.value);
    });
  }

  get tabs() {
    return [...this.querySelectorAll<HaloTab>(":scope > halo-tab")];
  }
  get panels() {
    return [...this.querySelectorAll<HaloTabPanel>(":scope > halo-tab-panel")];
  }

  /** Selects a tab by value, as if the user had picked it. */
  select(value: string) {
    if (value === this.value) return;
    this.value = value;
    emit(this, "halo-change", { value });
  }

  willUpdate() {
    // Default to the first enabled tab before rendering (not in updated(), which would re-render).
    if (!this.value) this.value = this.tabs.find((t) => !t.disabled)?.value ?? "";
  }

  private sync() {
    const tabs = this.tabs;
    if (!this.value) this.value = tabs.find((t) => !t.disabled)?.value ?? "";
    for (const tab of tabs) tab.selected = tab.value === this.value;
    for (const panel of this.panels) {
      const tab = tabs.find((t) => t.value === panel.value);
      panel.hidden = panel.value !== this.value;
      if (tab) {
        tab.setAttribute("aria-controls", panel.id);
        panel.setAttribute("aria-labelledby", tab.id);
      }
    }
  }

  updated() {
    this.sync();
  }

  private onKeyDown(e: KeyboardEvent) {
    const tabs = this.tabs.filter((t) => !t.disabled);
    const i = tabs.indexOf(e.target as HaloTab);
    if (i < 0) return;
    const [prev, next] = this.orientation === "vertical" ? ["ArrowUp", "ArrowDown"] : ["ArrowLeft", "ArrowRight"];
    let target = -1;
    if (e.key === next) target = (i + 1) % tabs.length;
    else if (e.key === prev) target = (i - 1 + tabs.length) % tabs.length;
    else if (e.key === "Home") target = 0;
    else if (e.key === "End") target = tabs.length - 1;
    else if ((e.key === "Enter" || e.key === " ") && this.activation === "manual") {
      e.preventDefault();
      this.select(tabs[i].value);
      return;
    }
    if (target < 0) return;
    e.preventDefault();
    const tab = tabs[target];
    // In manual mode focus moves without selecting, so the focused tab must be tabbable.
    for (const t of this.tabs) t.tabIndex = t === tab ? 0 : -1;
    tab.focus();
    if (this.activation === "automatic") this.select(tab.value);
  }

  render() {
    return html`<div
        role="tablist"
        part="tablist"
        aria-label=${this.label}
        aria-orientation=${this.orientation}
        @keydown=${this.onKeyDown}
      >
        <slot name="tab" @slotchange=${this.sync}></slot>
      </div>
      <slot @slotchange=${this.sync}></slot>`;
  }

  static styles = [
    tokens,
    css`
      :host {
        display: block;
      }
      [role="tablist"] {
        display: flex;
        gap: 0.25rem;
        border-bottom: 1px solid var(--_border);
      }
      :host([orientation="vertical"]) {
        display: grid;
        grid-template-columns: auto 1fr;
        gap: 1rem;
      }
      :host([orientation="vertical"]) [role="tablist"] {
        flex-direction: column;
        border-bottom: none;
        border-right: 1px solid var(--_border);
      }
    `,
  ];
}

customElements.get("halo-tab") || customElements.define("halo-tab", HaloTab);
customElements.get("halo-tab-panel") || customElements.define("halo-tab-panel", HaloTabPanel);
customElements.get("halo-tabs") || customElements.define("halo-tabs", HaloTabs);

declare global {
  interface HTMLElementTagNameMap {
    "halo-tab": HaloTab;
    "halo-tab-panel": HaloTabPanel;
    "halo-tabs": HaloTabs;
  }
}
