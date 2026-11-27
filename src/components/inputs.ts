import { LitElement, css, html, nothing, type PropertyValues } from "lit";
import { tokens } from "../internal/styles.js";

/**
 * Why the native input lives in shadow DOM together with its <label>, hint and
 * error text: ARIA id references (for=, aria-describedby=) cannot cross a shadow
 * boundary. Keeping every related node in one shadow root keeps those links valid,
 * and ElementInternals reports the value and validity to the outer <form>.
 */
abstract class FormControl extends LitElement {
  static formAssociated = true;
  static shadowRootOptions = { ...LitElement.shadowRootOptions, delegatesFocus: true };

  static properties = {
    name: { reflect: true },
    disabled: { type: Boolean, reflect: true },
    required: { type: Boolean, reflect: true },
  };

  declare name: string;
  declare disabled: boolean;
  declare required: boolean;

  protected internals = this.attachInternals();

  constructor() {
    super();
    this.name = "";
    this.disabled = false;
    this.required = false;
  }

  get form() {
    return this.internals.form;
  }
  get validity() {
    return this.internals.validity;
  }
  get validationMessage() {
    return this.internals.validationMessage;
  }
  checkValidity() {
    return this.internals.checkValidity();
  }
  reportValidity() {
    return this.internals.reportValidity();
  }

  formDisabledCallback(disabled: boolean) {
    this.disabled = disabled;
  }

  protected abstract get input(): HTMLInputElement | null;

  /** Mirror the native input's constraint validation onto the host. */
  protected syncValidity(customError?: string) {
    const input = this.input;
    if (!input) return;
    if (customError) this.internals.setValidity({ customError: true }, customError, input);
    else if (!input.validity.valid) this.internals.setValidity(input.validity, input.validationMessage, input);
    else this.internals.setValidity({});
  }
}

const choiceStyles = css`
  :host {
    display: inline-flex;
  }
  .choice {
    display: inline-flex;
    gap: 0.65rem;
    align-items: flex-start;
  }
  label {
    font-size: 0.875rem;
    font-weight: 500;
    line-height: 1.25rem;
    cursor: pointer;
  }
  .hint {
    margin: 0.15rem 0 0;
    font-size: 0.8125rem;
    color: var(--_muted);
  }
  :host([disabled]) {
    opacity: 0.55;
  }
  :host([disabled]) label {
    cursor: not-allowed;
  }
  input:focus-visible {
    outline: none;
    box-shadow: var(--_ring);
  }
`;

/**
 * `<halo-switch>`: an `<input type="checkbox" role="switch">`, so screen readers
 * announce "switch, on/off" and Space toggles it.
 *
 * @slot - Label.
 * @slot description - Help text, linked with aria-describedby.
 * @fires change - When the user toggles the switch.
 */
export class HaloSwitch extends FormControl {
  static properties = {
    ...FormControl.properties,
    checked: { type: Boolean, reflect: true },
    value: {},
    hasDescription: { state: true },
  };
  declare checked: boolean;
  declare value: string;
  declare hasDescription: boolean;
  private defaultChecked = false;

  constructor() {
    super();
    this.checked = false;
    this.value = "on";
    this.hasDescription = false;
  }

  connectedCallback() {
    super.connectedCallback();
    this.defaultChecked = this.hasAttribute("checked");
    this.hasDescription = !!this.querySelector('[slot="description"]');
  }

  protected get input() {
    return this.renderRoot?.querySelector("input") ?? null;
  }

  formResetCallback() {
    this.checked = this.defaultChecked;
  }

  updated(changed: PropertyValues<this>) {
    if (changed.has("checked") || changed.has("value") || changed.has("required")) {
      this.internals.setFormValue(this.checked ? this.value : null);
      this.syncValidity();
    }
  }

  private onChange(e: Event) {
    this.checked = (e.target as HTMLInputElement).checked;
    this.dispatchEvent(new Event("change", { bubbles: true, composed: true }));
  }

  render() {
    return html`<div class="choice">
      <input
        id="input"
        type="checkbox"
        role="switch"
        .checked=${this.checked}
        ?disabled=${this.disabled}
        ?required=${this.required}
        aria-describedby=${this.hasDescription ? "desc" : nothing}
        @change=${this.onChange}
      />
      <div>
        <label for="input"><slot></slot></label>
        <p id="desc" class="hint" ?hidden=${!this.hasDescription}>
          <slot name="description" @slotchange=${() => (this.hasDescription = !!this.querySelector('[slot="description"]'))}></slot>
        </p>
      </div>
    </div>`;
  }

  static styles = [
    tokens,
    choiceStyles,
    css`
      input {
        appearance: none;
        flex: none;
        position: relative;
        width: 2.25rem;
        height: 1.25rem;
        margin: 0;
        border-radius: 999px;
        background: var(--_border-strong);
        cursor: pointer;
        transition: background-color 0.18s var(--_ease);
      }
      input::after {
        content: "";
        position: absolute;
        top: 2px;
        left: 2px;
        width: 1rem;
        height: 1rem;
        border-radius: 50%;
        background: #fff;
        box-shadow: 0 1px 2px rgb(0 0 0 / 0.25);
        transition: transform 0.18s var(--_ease);
      }
      input:checked {
        background: var(--_accent);
      }
      input:checked::after {
        transform: translateX(1rem);
      }
      input:disabled {
        cursor: not-allowed;
      }
    `,
  ];
}

/**
 * `<halo-checkbox>`: native checkbox underneath (forms, autofill and screen readers
 * just work), custom visuals on top. Supports the `indeterminate` ("mixed") state.
 *
 * @slot - Label.
 * @slot description - Help text, linked with aria-describedby.
 * @fires change - When the user toggles the checkbox.
 */
export class HaloCheckbox extends FormControl {
  static properties = {
    ...FormControl.properties,
    checked: { type: Boolean, reflect: true },
    indeterminate: { type: Boolean, reflect: true },
    value: {},
    hasDescription: { state: true },
  };
  declare checked: boolean;
  declare indeterminate: boolean;
  declare value: string;
  declare hasDescription: boolean;
  private defaultChecked = false;

  constructor() {
    super();
    this.checked = false;
    this.indeterminate = false;
    this.value = "on";
    this.hasDescription = false;
  }

  connectedCallback() {
    super.connectedCallback();
    this.defaultChecked = this.hasAttribute("checked");
    this.hasDescription = !!this.querySelector('[slot="description"]');
  }

  protected get input() {
    return this.renderRoot?.querySelector("input") ?? null;
  }

  formResetCallback() {
    this.checked = this.defaultChecked;
    this.indeterminate = false;
  }

  updated(changed: PropertyValues<this>) {
    if (changed.has("checked") || changed.has("value") || changed.has("required")) {
      this.internals.setFormValue(this.checked ? this.value : null);
      this.syncValidity();
    }
  }

  private onChange(e: Event) {
    const input = e.target as HTMLInputElement;
    this.checked = input.checked;
    this.indeterminate = false;
    this.dispatchEvent(new Event("change", { bubbles: true, composed: true }));
  }

  render() {
    return html`<div class="choice">
      <span class="box">
        <input
          id="input"
          type="checkbox"
          .checked=${this.checked}
          .indeterminate=${this.indeterminate}
          ?disabled=${this.disabled}
          ?required=${this.required}
          aria-describedby=${this.hasDescription ? "desc" : nothing}
          @change=${this.onChange}
        />
        <svg viewBox="0 0 16 16" aria-hidden="true">
          ${this.indeterminate ? html`<path d="M4 8h8" />` : html`<path d="M3.5 8.5l3 3 6-6.5" />`}
        </svg>
      </span>
      <div>
        <label for="input"><slot></slot></label>
        <p id="desc" class="hint" ?hidden=${!this.hasDescription}>
          <slot name="description" @slotchange=${() => (this.hasDescription = !!this.querySelector('[slot="description"]'))}></slot>
        </p>
      </div>
    </div>`;
  }

  static styles = [
    tokens,
    choiceStyles,
    css`
      .box {
        position: relative;
        flex: none;
        display: inline-grid;
        width: 1.125rem;
        height: 1.125rem;
        margin-top: 1px;
      }
      input {
        appearance: none;
        margin: 0;
        width: 100%;
        height: 100%;
        border: 1.5px solid var(--_border-strong);
        border-radius: 5px;
        background: var(--_surface);
        cursor: pointer;
        transition: background-color 0.12s, border-color 0.12s;
      }
      input:checked,
      input:indeterminate {
        background: var(--_accent);
        border-color: var(--_accent);
      }
      svg {
        position: absolute;
        inset: 0;
        pointer-events: none;
        fill: none;
        stroke: var(--_accent-fg);
        stroke-width: 2;
        stroke-linecap: round;
        stroke-linejoin: round;
        opacity: 0;
      }
      input:checked + svg,
      input:indeterminate + svg {
        opacity: 1;
      }
    `,
  ];
}

/**
 * `<halo-text-field>`: label, hint and error wired up with ids so assistive tech
 * reads them together. Setting `error` marks the field `aria-invalid` and makes the
 * outer form invalid (so `form.checkValidity()` and `:invalid` work).
 *
 * @fires input - On every keystroke (native, composed).
 * @fires change - On commit (re-dispatched from the inner input).
 */
export class HaloTextField extends FormControl {
  static properties = {
    ...FormControl.properties,
    label: {},
    hint: {},
    error: {},
    value: {},
    type: {},
    placeholder: {},
    autocomplete: {},
    minlength: { type: Number },
    maxlength: { type: Number },
    pattern: {},
  };
  declare label: string;
  declare hint: string;
  declare error: string;
  declare value: string;
  declare type: string;
  declare placeholder: string;
  declare autocomplete: string;
  declare minlength?: number;
  declare maxlength?: number;
  declare pattern?: string;
  private defaultValue = "";

  constructor() {
    super();
    this.label = "";
    this.hint = "";
    this.error = "";
    this.value = "";
    this.type = "text";
    this.placeholder = "";
    this.autocomplete = "";
  }

  connectedCallback() {
    super.connectedCallback();
    this.defaultValue = this.getAttribute("value") ?? "";
  }

  protected get input() {
    return this.renderRoot?.querySelector("input") ?? null;
  }

  formResetCallback() {
    this.value = this.defaultValue;
    this.error = "";
  }

  updated(changed: PropertyValues<this>) {
    this.internals.setFormValue(this.value);
    if (changed.size) this.syncValidity(this.error || undefined);
  }

  private onInput(e: Event) {
    this.value = (e.target as HTMLInputElement).value;
  }

  render() {
    const describedBy = [this.hint && "hint", this.error && "err"].filter(Boolean).join(" ");
    return html`<div class="field">
      <label for="input" part="label">
        ${this.label}${this.required ? html`<span class="required" aria-hidden="true"> *</span>` : nothing}
      </label>
      <input
        id="input"
        part="input"
        .value=${this.value}
        type=${this.type}
        placeholder=${this.placeholder || nothing}
        autocomplete=${(this.autocomplete || nothing) as never}
        minlength=${this.minlength ?? nothing}
        maxlength=${this.maxlength ?? nothing}
        pattern=${this.pattern ?? nothing}
        ?disabled=${this.disabled}
        ?required=${this.required}
        aria-invalid=${this.error ? "true" : nothing}
        aria-describedby=${describedBy || nothing}
        @input=${this.onInput}
        @change=${() => this.dispatchEvent(new Event("change", { bubbles: true, composed: true }))}
      />
      ${this.hint ? html`<p id="hint" class="hint">${this.hint}</p>` : nothing}
      ${this.error ? html`<p id="err" class="error">${this.error}</p>` : nothing}
    </div>`;
  }

  static styles = [
    tokens,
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
      .required {
        color: var(--_danger);
      }
      input {
        height: 2.25rem;
        padding: 0 0.75rem;
        border: 1px solid var(--_border-strong);
        border-radius: var(--_radius-sm);
        background: var(--_surface);
        color: var(--_fg);
        font: 0.875rem var(--_font);
        transition: border-color 0.15s, box-shadow 0.15s;
      }
      input:focus-visible {
        outline: none;
        border-color: var(--_accent);
        box-shadow: 0 0 0 3px var(--_accent-soft);
      }
      input[aria-invalid="true"] {
        border-color: var(--_danger);
      }
      input:disabled {
        opacity: 0.55;
        cursor: not-allowed;
      }
      .hint,
      .error {
        margin: 0;
        font-size: 0.8125rem;
        color: var(--_muted);
      }
      .error {
        color: var(--_danger);
      }
    `,
  ];
}

customElements.get("halo-switch") || customElements.define("halo-switch", HaloSwitch);
customElements.get("halo-checkbox") || customElements.define("halo-checkbox", HaloCheckbox);
customElements.get("halo-text-field") || customElements.define("halo-text-field", HaloTextField);

declare global {
  interface HTMLElementTagNameMap {
    "halo-switch": HaloSwitch;
    "halo-checkbox": HaloCheckbox;
    "halo-text-field": HaloTextField;
  }
}
