import { LitElement, css, html, nothing, type PropertyValues } from "lit";
import { repeat } from "lit/directives/repeat.js";
import { floating, tokens } from "../internal/styles.js";
import { autoUpdate, place } from "../internal/utils.js";

export type ComboboxOption = { value: string; label: string; hint?: string; disabled?: boolean };

/**
 * `<halo-combobox>`: editable combobox with list autocomplete
 * (WAI-ARIA combobox pattern, `aria-activedescendant`).
 *
 * The input and the listbox share one shadow root on purpose:
 * `aria-activedescendant` and `aria-controls` are id references and only resolve
 * inside the same tree. DOM focus stays on the input the whole time; the "active"
 * option is announced through `aria-activedescendant`.
 *
 * Keyboard: ArrowDown/ArrowUp open and move (skipping disabled options), Enter commits,
 * the first Escape closes the list and a second clears the value, Tab closes.
 * A polite live region announces the result count while typing.
 *
 * Form-associated: submits `value` under `name`.
 *
 * @fires change - When the committed value changes. Read `event.target.value`.
 */
export class HaloCombobox extends LitElement {
  static formAssociated = true;
  static shadowRootOptions = { ...LitElement.shadowRootOptions, delegatesFocus: true };

  static properties = {
    label: {},
    options: { type: Array },
    value: { reflect: true },
    name: { reflect: true },
    placeholder: {},
    hint: {},
    emptyText: { attribute: "empty-text" },
    disabled: { type: Boolean, reflect: true },
    required: { type: Boolean, reflect: true },
    query: { state: true },
    expanded: { state: true },
    active: { state: true },
  };
  declare label: string;
  declare options: ComboboxOption[];
  /** The committed option's value, or "" for none. */
  declare value: string;
  declare name: string;
  declare placeholder: string;
  declare hint: string;
  declare emptyText: string;
  declare disabled: boolean;
  declare required: boolean;
  /** null = not typing, show the selected label. */
  declare query: string | null;
  declare expanded: boolean;
  declare active: number;

  private internals = this.attachInternals();
  private stopAutoUpdate?: () => void;

  constructor() {
    super();
    this.label = "";
    this.options = [];
    this.value = "";
    this.name = "";
    this.placeholder = "";
    this.hint = "";
    this.emptyText = "No results";
    this.disabled = false;
    this.required = false;
    this.query = null;
    this.expanded = false;
    this.active = -1;
  }

  get form() {
    return this.internals.form;
  }
  formResetCallback() {
    this.value = this.getAttribute("value") ?? "";
    this.query = null;
  }
  formDisabledCallback(disabled: boolean) {
    this.disabled = disabled;
  }

  get selectedOption() {
    return this.options.find((o) => o.value === this.value) ?? null;
  }

  get filtered() {
    const q = (this.query ?? "").trim().toLowerCase();
    return q ? this.options.filter((o) => o.label.toLowerCase().includes(q) || o.hint?.toLowerCase().includes(q)) : this.options;
  }

  private get input() {
    return this.renderRoot.querySelector("input")!;
  }
  private get listbox() {
    return this.renderRoot.querySelector<HTMLElement>("[popover]")!;
  }

  private enabledIndex(from: number, dir: 1 | -1) {
    const list = this.filtered;
    for (let k = 1; k <= list.length; k++) {
      const i = (((from + dir * k) % list.length) + list.length) % list.length;
      if (!list[i].disabled) return i;
    }
    return -1;
  }

  private openList(startAt: "selected" | "first" | "last" = "selected") {
    this.expanded = true;
    const sel = this.filtered.findIndex((o) => o.value === this.value);
    this.active = startAt === "last" ? this.enabledIndex(0, -1) : startAt === "selected" && sel >= 0 ? sel : this.enabledIndex(-1, 1);
  }

  private closeList() {
    this.expanded = false;
    this.query = null;
    this.active = -1;
  }

  private commit(o: ComboboxOption | null) {
    if (o?.disabled) return;
    const next = o?.value ?? "";
    this.closeList();
    if (next !== this.value) {
      this.value = next;
      this.dispatchEvent(new Event("change", { bubbles: true, composed: true }));
    }
  }

  willUpdate(changed: PropertyValues<this>) {
    if (changed.has("value") || changed.has("required")) {
      this.internals.setFormValue(this.value || null);
      if (this.required && !this.value) this.internals.setValidity({ valueMissing: true }, "Please choose an option.");
      else this.internals.setValidity({});
    }
  }

  updated(changed: PropertyValues<this>) {
    if (!changed.has("expanded")) {
      if (this.expanded && changed.has("active")) this.scrollActiveIntoView();
      return;
    }
    const pop = this.listbox;
    if (this.expanded) {
      pop.showPopover();
      const anchor = this.renderRoot.querySelector(".control")!;
      const reposition = () => place(anchor, pop, "bottom-start", 4);
      reposition();
      this.stopAutoUpdate = autoUpdate(reposition);
      this.scrollActiveIntoView();
    } else if (pop.matches(":popover-open")) {
      pop.hidePopover();
      this.stopAutoUpdate?.();
    }
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this.stopAutoUpdate?.();
  }

  private scrollActiveIntoView() {
    this.renderRoot.querySelector(`#opt-${this.active}`)?.scrollIntoView({ block: "nearest" });
  }

  private onKeyDown(e: KeyboardEvent) {
    const list = this.filtered;
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        if (!this.expanded) return this.openList("selected");
        this.active = this.enabledIndex(this.active, 1);
        return;
      case "ArrowUp":
        e.preventDefault();
        if (!this.expanded) return this.openList("last");
        this.active = this.enabledIndex(this.active, -1);
        return;
      case "Enter":
        if (this.expanded && this.active >= 0 && list[this.active]) {
          e.preventDefault();
          this.commit(list[this.active]);
        }
        return;
      case "Escape":
        if (this.expanded) {
          e.preventDefault();
          this.closeList();
        } else if (this.value) {
          e.preventDefault();
          this.commit(null);
        }
        return;
      case "Tab":
        if (this.expanded) this.closeList();
        return;
    }
  }

  private onInput(e: Event) {
    this.query = (e.target as HTMLInputElement).value;
    this.expanded = true;
    this.active = this.query ? this.enabledIndex(-1, 1) : -1;
  }

  private onBlur(e: FocusEvent) {
    if (!this.listbox.contains(e.relatedTarget as Node)) this.closeList();
  }

  render() {
    const list = this.filtered;
    const activeId = this.expanded && this.active >= 0 && list[this.active] ? `opt-${this.active}` : undefined;
    const shown = this.query ?? this.selectedOption?.label ?? "";
    return html`<div class="field">
      <label for="input" part="label">${this.label}</label>
      <div class="control" ?data-open=${this.expanded}>
        <input
          id="input"
          part="input"
          role="combobox"
          aria-expanded=${String(this.expanded)}
          aria-controls="listbox"
          aria-autocomplete="list"
          aria-activedescendant=${activeId ?? nothing}
          aria-describedby=${this.hint ? "hint" : nothing}
          autocomplete="off"
          placeholder=${this.placeholder || nothing}
          ?disabled=${this.disabled}
          ?required=${this.required}
          .value=${shown}
          @input=${this.onInput}
          @keydown=${this.onKeyDown}
          @click=${() => (this.expanded ? this.closeList() : this.openList())}
          @blur=${this.onBlur}
        />
        <button
          type="button"
          tabindex="-1"
          aria-label=${this.expanded ? "Close options" : "Show options"}
          ?disabled=${this.disabled}
          @click=${() => {
            if (this.expanded) this.closeList();
            else {
              this.openList();
              this.input.focus();
            }
          }}
        >
          <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
            <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </button>
      </div>
      ${this.hint ? html`<p id="hint" class="hint">${this.hint}</p>` : nothing}
      <ul id="listbox" role="listbox" aria-label=${this.label} popover="manual" part="listbox">
        ${list.length
          ? repeat(
              list,
              (o) => o.value,
              (o, i) => html`<li
                id="opt-${i}"
                role="option"
                aria-selected=${String(o.value === this.value)}
                aria-disabled=${o.disabled ? "true" : nothing}
                ?data-active=${i === this.active}
                @pointerdown=${(e: Event) => e.preventDefault()}
                @pointermove=${() => !o.disabled && (this.active = i)}
                @click=${() => this.commit(o)}
              >
                <span>${o.label}</span>
                ${o.hint ? html`<span class="opt-hint">${o.hint}</span>` : nothing}
                ${o.value === this.value
                  ? html`<svg class="check" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
                      <path d="M3 8.5l3 3 7-7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
                    </svg>`
                  : nothing}
              </li>`,
            )
          : html`<li class="empty" role="presentation">${this.emptyText}</li>`}
      </ul>
      <span class="sr-only" aria-live="polite">${this.expanded && this.query !== null ? `${list.length} result${list.length === 1 ? "" : "s"} available` : ""}</span>
    </div>`;
  }

  static styles = [
    tokens,
    floating,
    css`
      :host {
        display: block;
      }
      .field {
        display: grid;
        gap: 0.375rem;
      }
      label {
        font-size: 0.875rem;
        font-weight: 500;
      }
      .control {
        position: relative;
        display: flex;
      }
      input {
        flex: 1;
        height: 2.25rem;
        padding: 0 2.25rem 0 0.75rem;
        border: 1px solid var(--_border-strong);
        border-radius: var(--_radius-sm);
        background: var(--_surface);
        color: var(--_fg);
        font: 0.875rem var(--_font);
      }
      input:focus-visible {
        outline: none;
        border-color: var(--_accent);
        box-shadow: 0 0 0 3px var(--_accent-soft);
      }
      button {
        position: absolute;
        right: 0.25rem;
        top: 50%;
        translate: 0 -50%;
        display: grid;
        place-items: center;
        width: 1.75rem;
        height: 1.75rem;
        border: 0;
        border-radius: 6px;
        background: transparent;
        color: var(--_muted);
        cursor: pointer;
        transition: rotate 0.15s;
      }
      .control[data-open] button svg {
        rotate: 180deg;
      }
      .hint {
        margin: 0;
        font-size: 0.8125rem;
        color: var(--_muted);
      }
      ul {
        list-style: none;
      }
      li[role="option"] {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        padding: 0.45rem 0.6rem;
        border-radius: var(--_radius-sm);
        cursor: pointer;
      }
      li[data-active] {
        background: var(--_accent-soft);
      }
      li[aria-disabled="true"] {
        opacity: 0.45;
        cursor: not-allowed;
      }
      .opt-hint {
        color: var(--_muted);
        font-size: 0.8125rem;
      }
      .check {
        margin-left: auto;
        color: var(--_accent);
      }
      .empty {
        padding: 0.6rem;
        color: var(--_muted);
      }
    `,
  ];
}

customElements.get("halo-combobox") || customElements.define("halo-combobox", HaloCombobox);

declare global {
  interface HTMLElementTagNameMap {
    "halo-combobox": HaloCombobox;
  }
}
