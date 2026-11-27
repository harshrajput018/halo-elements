import { expect, fixture, html } from "@open-wc/testing";
import "../src/index.js";
import type { HaloCombobox } from "../src/index.js";
import { press, type } from "./helpers.js";

const options = [
  { value: "in", label: "India" },
  { value: "id", label: "Indonesia" },
  { value: "ie", label: "Ireland", disabled: true },
  { value: "jp", label: "Japan" },
];

describe("halo-combobox", () => {
  it("drives aria-activedescendant while DOM focus stays on the input", async () => {
    const el = await fixture<HaloCombobox>(html`<halo-combobox label="Country" .options=${options}></halo-combobox>`);
    await expect(el).to.be.accessible();
    const input = el.shadowRoot!.querySelector("input")!;
    el.focus();
    await press("ArrowDown");
    await el.updateComplete;
    expect(input.getAttribute("aria-expanded")).to.equal("true");
    expect(input.getAttribute("aria-activedescendant")).to.equal("opt-0");
    await press("ArrowDown");
    await press("ArrowDown");
    await el.updateComplete;
    // Ireland (index 2) is disabled and skipped
    expect(input.getAttribute("aria-activedescendant")).to.equal("opt-3");
    expect(el.shadowRoot!.activeElement).to.equal(input);
  });

  it("filters while typing, announces the count, and commits on Enter", async () => {
    const form = await fixture<HTMLFormElement>(html`<form><halo-combobox name="country" label="Country" .options=${options}></halo-combobox></form>`);
    const el = form.querySelector<HaloCombobox>("halo-combobox")!;
    el.focus();
    await type("ind");
    await el.updateComplete;
    expect(el.filtered.map((o) => o.value)).to.deep.equal(["in", "id"]);
    expect(el.shadowRoot!.querySelector("[aria-live]")!.textContent).to.equal("2 results available");
    await press("ArrowDown");
    await press("Enter");
    await el.updateComplete;
    expect(el.value).to.equal("id");
    expect(new FormData(form).get("country")).to.equal("id");
  });

  it("first Escape closes the list, second clears the value", async () => {
    const el = await fixture<HaloCombobox>(html`<halo-combobox label="Country" value="jp" .options=${options}></halo-combobox>`);
    el.focus();
    await press("ArrowDown");
    await el.updateComplete;
    await press("Escape");
    await el.updateComplete;
    expect(el.expanded).to.be.false;
    expect(el.value).to.equal("jp");
    await press("Escape");
    await el.updateComplete;
    expect(el.value).to.equal("");
  });
});
